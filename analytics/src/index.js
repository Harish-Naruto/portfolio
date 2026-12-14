/* Visitor analytics for harish.dev.
 *
 * Two surfaces:
 *   POST /collect   open to the allowlisted site origins, writes one page view
 *   GET  /api/*     bearer-token protected, reads aggregates for the dashboard
 *
 * The raw IP address is never written to the database. It is hashed with a
 * server-side secret, which gives a stable per-visitor key without keeping
 * the address itself.
 */

import { parseUA } from "./ua.js";
import { stats, visitors, visitorDetail, live, deleteVisitor, purge } from "./stats.js";

const MAX_BODY = 16 * 1024;            // a fingerprint payload is ~2 KB
const SESSION_GAP_MS = 30 * 60 * 1000; // 30 min of silence starts a new session

/* ------------------------------------------------------------------ utils */

const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", ...headers },
  });

async function sha256(input) {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/* Constant-time compare, so a wrong token cannot be found a byte at a time. */
function tokenMatches(given, expected) {
  if (typeof given !== "string" || typeof expected !== "string") return false;
  if (given.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < given.length; i++) diff |= given.charCodeAt(i) ^ expected.charCodeAt(i);
  return diff === 0;
}

function allowedOrigins(env) {
  return String(env.ALLOWED_ORIGINS || "")
    .split(",")
    .map((s) => s.trim().replace(/\/$/, ""))
    .filter(Boolean);
}

function corsHeaders(request, env) {
  const origin = request.headers.get("origin") || "";
  const list = allowedOrigins(env);
  const local =
    env.ALLOW_LOCALHOST === "1" &&
    /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
  const ok = (!!origin && list.includes(origin.replace(/\/$/, ""))) || local;

  if (!ok) return null;
  return {
    "access-control-allow-origin": origin,
    "access-control-allow-methods": "GET,POST,DELETE,OPTIONS",
    "access-control-allow-headers": "content-type,authorization",
    "access-control-max-age": "86400",
    vary: "origin",
  };
}

const str = (v, max = 512) => (v == null ? null : String(v).slice(0, max));
const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : null);
const bool = (v) => (v == null ? null : v ? 1 : 0);

function hostOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}

const SESSION_RE = /^[A-Za-z0-9-]{8,64}$/;

const clientIp = (request) => request.headers.get("cf-connecting-ip") || "";

/* Rate limit bindings are optional, so local dev works without them. */
async function limited(binding, key) {
  if (!binding) return false;
  try {
    const { success } = await binding.limit({ key });
    return !success;
  } catch {
    return false;
  }
}

/* ------------------------------------------------------------- collection */

async function collect(request, env) {
  if (!env.IP_SALT) return json({ error: "server not configured" }, 500);

  if (Number(request.headers.get("content-length")) > MAX_BODY) {
    return json({ error: "payload too large" }, 413);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "bad json" }, 400);
  }

  const fp = body?.fp || {};
  const page = body?.page || {};
  const now = Date.now();

  /* --- identity ---------------------------------------------------- */

  /* The client computes its own fingerprint hash. Recomputing it here from
     the same signals would be better, but the canvas and audio hashes can
     only be produced in a browser, so the value the client sends is what
     we have to work with. */
  const visitorId = str(fp.id, 64);
  if (!visitorId || !/^[a-f0-9]{16,64}$/.test(visitorId)) {
    return json({ error: "bad fingerprint" }, 400);
  }

  const ua = str(request.headers.get("user-agent") || fp.ua, 512) || "";
  const { browser, browserVer, os, device } = parseUA(ua);

  const ip = clientIp(request);
  const ipHash = ip ? (await sha256(ip + "|" + env.IP_SALT)).slice(0, 32) : null;

  /* Cloudflare resolves geography at the edge, for free, on every request. */
  const cf = request.cf || {};
  const geo = {
    country: str(cf.country, 8),
    region: str(cf.region, 64),
    city: str(cf.city, 64),
    timezone: str(cf.timezone, 64),
    asn: num(cf.asn),
    asOrg: str(cf.asOrganization, 128),
  };

  /* --- session ----------------------------------------------------- */

  const prior = await env.DB.prepare("SELECT last_seen, visits FROM visitors WHERE id = ?")
    .bind(visitorId)
    .first();

  const isNewVisitor = !prior;
  const isNewSession = !prior || now - prior.last_seen > SESSION_GAP_MS;
  const sessionId = SESSION_RE.test(body.sessionId || "")
    ? body.sessionId
    : (await sha256(visitorId + "|" + now)).slice(0, 16);

  /* --- page -------------------------------------------------------- */

  const referrer = str(page.referrer, 512) || null;
  const refHost = referrer ? hostOf(referrer) : null;
  const selfReferral = refHost && hostOf(page.url || "") === refHost;

  let utm = {};
  try {
    const q = new URL(page.url || "https://x/").searchParams;
    utm = {
      source: str(q.get("utm_source"), 64),
      medium: str(q.get("utm_medium"), 64),
      campaign: str(q.get("utm_campaign"), 64),
    };
  } catch {
    utm = {};
  }

  /* --- write ------------------------------------------------------- */

  const upsert = env.DB.prepare(`
    INSERT INTO visitors (
      id, first_seen, last_seen, visits, views,
      ip_hash, country, region, city, timezone_ip, asn, as_org,
      ua, browser, browser_ver, os, device,
      screen, viewport, timezone, languages, platform, cores, memory, touch,
      gpu_vendor, gpu_renderer, canvas_hash, webgl_hash, audio_hash,
      font_count, fonts, color_scheme, reduced_motion, cookies, dnt, incognito,
      entropy, signals
    ) VALUES (
      ?1, ?2, ?2, 1, 1,
      ?3, ?4, ?5, ?6, ?7, ?8, ?9,
      ?10, ?11, ?12, ?13, ?14,
      ?15, ?16, ?17, ?18, ?19, ?20, ?21, ?22,
      ?23, ?24, ?25, ?26, ?27,
      ?28, ?29, ?30, ?31, ?32, ?33, ?34,
      ?35, ?36
    )
    ON CONFLICT(id) DO UPDATE SET
      last_seen   = ?2,
      visits      = visits + ?37,
      views       = views + 1,
      ip_hash     = ?3,
      country     = COALESCE(?4, country),
      region      = COALESCE(?5, region),
      city        = COALESCE(?6, city),
      asn         = COALESCE(?8, asn),
      as_org      = COALESCE(?9, as_org),
      ua          = ?10,
      browser     = ?11,
      browser_ver = ?12,
      os          = ?13,
      device      = ?14,
      viewport    = ?16,
      signals     = ?36
  `);

  const insertEvent = env.DB.prepare(`
    INSERT INTO events (
      visitor_id, session_id, ts, kind, path, title,
      referrer, ref_host, utm_source, utm_medium, utm_campaign,
      ip_hash, country, city, device, browser, os
    ) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14,?15,?16,?17)
  `);

  /* Time on page belongs to the page being left, not the one being opened,
     so a dwell closes out the newest open row in this session rather than
     riding along on the new one. */
  const closeDwell = env.DB.prepare(`
    UPDATE events SET dwell_ms = ?2
    WHERE id = (
      SELECT id FROM events
      WHERE session_id = ?1 AND dwell_ms IS NULL
      ORDER BY ts DESC LIMIT 1
    )
  `);

  const dwell = num(page.dwellPrevious);
  const statements = [];

  /* A leave is not a page view. It only closes the row already there. */
  const isLeave = str(page.kind, 16) === "leave";

  if (dwell != null && dwell > 0 && dwell < 6 * 60 * 60 * 1000) {
    statements.push(closeDwell.bind(sessionId, Math.round(dwell)));
  }

  if (isLeave) {
    if (!statements.length) return json({ ok: true, sessionId, noop: true });
    await env.DB.batch(statements);
    return json({ ok: true, sessionId, kind: "leave" });
  }

  statements.push(
    upsert.bind(
      visitorId, now,
      ipHash, geo.country, geo.region, geo.city, geo.timezone, geo.asn, geo.asOrg,
      ua, browser, browserVer, os, device,
      str(fp.screen, 64), str(fp.viewport, 64), str(fp.timezone, 64),
      str(fp.languages, 128), str(fp.platform, 64), num(fp.cores), num(fp.memory), bool(fp.touch),
      str(fp.gpuVendor, 128), str(fp.gpuRenderer, 256),
      str(fp.canvas, 32), str(fp.webgl, 32), str(fp.audio, 32),
      num(fp.fontCount), str(fp.fonts, 1024), str(fp.colorScheme, 16),
      bool(fp.reducedMotion), bool(fp.cookies), bool(fp.dnt), bool(fp.incognito),
      num(fp.entropy), JSON.stringify(fp).slice(0, 8192),
      isNewSession ? 1 : 0
    ),
    insertEvent.bind(
      visitorId, sessionId, now, "view",
      str(page.path, 256), str(page.title, 256),
      selfReferral ? null : referrer, selfReferral ? null : refHost,
      utm.source, utm.medium, utm.campaign,
      ipHash, geo.country, geo.city, device, browser, os
    )
  );

  await env.DB.batch(statements);

  return json({ ok: true, sessionId, newVisitor: isNewVisitor, newSession: isNewSession });
}

/* ------------------------------------------------------------- the router */

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";
    const cors = corsHeaders(request, env);

    if (request.method === "OPTIONS") {
      return cors
        ? new Response(null, { status: 204, headers: cors })
        : new Response(null, { status: 403 });
    }

    if (path === "/" || path === "/health") {
      return json({ ok: true, service: "portfolio-analytics" }, 200, cors || {});
    }

    /* ---- write path ---- */
    if (path === "/collect") {
      if (request.method !== "POST") return json({ error: "use POST" }, 405, cors || {});
      if (!cors) return json({ error: "origin not allowed" }, 403);
      if (await limited(env.COLLECT_LIMITER, clientIp(request) || "anon")) {
        return json({ error: "slow down" }, 429, cors);
      }
      try {
        const res = await collect(request, env);
        for (const [k, v] of Object.entries(cors)) res.headers.set(k, v);
        return res;
      } catch (err) {
        return json({ error: "collect failed", detail: String(err?.message || err) }, 500, cors);
      }
    }

    /* ---- read path, token required ---- */
    if (path.startsWith("/api/")) {
      if (!cors) return json({ error: "origin not allowed" }, 403);
      const head = cors;
      if (await limited(env.ADMIN_LIMITER, clientIp(request) || "anon")) {
        return json({ error: "too many attempts" }, 429, head);
      }
      const given = (request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
      if (!env.ADMIN_TOKEN || !tokenMatches(given, env.ADMIN_TOKEN)) {
        return json({ error: "unauthorized" }, 401, head);
      }

      const q = url.searchParams;
      try {
        if (path === "/api/visitor" && request.method === "DELETE") {
          return json(await deleteVisitor(env, q), 200, head);
        }
        if (path === "/api/stats") return json(await stats(env, q), 200, head);
        if (path === "/api/visitors") return json(await visitors(env, q), 200, head);
        if (path === "/api/visitor") return json(await visitorDetail(env, q), 200, head);
        if (path === "/api/live") return json(await live(env, q), 200, head);
      } catch (err) {
        return json({ error: "query failed", detail: String(err?.message || err) }, 500, head);
      }
    }

    return json({ error: "not found" }, 404, cors || {});
  },

  /* Daily cron: drop data older than RETENTION_DAYS (default 180). */
  async scheduled(_event, env) {
    await purge(env, Number(env.RETENTION_DAYS) || 180);
  },
};
