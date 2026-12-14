/* Read queries behind the dashboard. Everything here is aggregate except
   /api/visitor, which opens one fingerprint in full. */

const DAY = 86_400_000;

const WINDOWS = {
  "24h": DAY,
  "7d": 7 * DAY,
  "30d": 30 * DAY,
  "90d": 90 * DAY,
  all: null,
};

function since(q) {
  const key = q.get("window") || "7d";
  const span = key in WINDOWS ? WINDOWS[key] : WINDOWS["7d"];
  return { key: key in WINDOWS ? key : "7d", from: span == null ? 0 : Date.now() - span };
}

const rows = async (env, sql, ...binds) =>
  (await env.DB.prepare(sql).bind(...binds).all()).results || [];

const one = (env, sql, ...binds) => env.DB.prepare(sql).bind(...binds).first();

/* How many buckets to draw the traffic series in, and how wide each is. */
function series(windowKey) {
  if (windowKey === "24h") return { buckets: 24, width: 3_600_000, label: "hour" };
  if (windowKey === "7d") return { buckets: 7, width: DAY, label: "day" };
  if (windowKey === "30d") return { buckets: 30, width: DAY, label: "day" };
  if (windowKey === "90d") return { buckets: 90, width: DAY, label: "day" };
  return { buckets: 30, width: DAY, label: "day" };
}

/* --------------------------------------------------------------- summary */

export async function stats(env, q) {
  const { key, from } = since(q);
  const { buckets, width, label } = series(key);
  const botFilter = q.get("bots") === "1" ? "" : " AND device != 'bot' ";

  const totals = await one(
    env,
    `SELECT
       COUNT(*)                        AS views,
       COUNT(DISTINCT visitor_id)      AS visitors,
       COUNT(DISTINCT session_id)      AS sessions
     FROM events WHERE ts >= ?1 ${botFilter}`,
    from
  );

  const returning = await one(
    env,
    `SELECT COUNT(*) AS n FROM visitors
     WHERE last_seen >= ?1 AND visits > 1 AND device != 'bot'`,
    from
  );

  const newOnes = await one(
    env,
    `SELECT COUNT(*) AS n FROM visitors
     WHERE first_seen >= ?1 AND device != 'bot'`,
    from
  );

  const bots = await one(
    env,
    `SELECT COUNT(*) AS n FROM events WHERE ts >= ?1 AND device = 'bot'`,
    from
  );

  /* Pages per session, as a crude depth signal. */
  const depth = await one(
    env,
    `SELECT ROUND(AVG(n), 2) AS avg FROM (
       SELECT COUNT(*) AS n FROM events
       WHERE ts >= ?1 ${botFilter}
       GROUP BY session_id
     )`,
    from
  );

  /* Traffic over time. Bucketing in SQL keeps it to one round trip. */
  const start = Date.now() - buckets * width;
  const raw = await rows(
    env,
    `SELECT CAST((ts - ?1) / ?2 AS INTEGER) AS bucket,
            COUNT(*) AS views,
            COUNT(DISTINCT visitor_id) AS visitors
     FROM events
     WHERE ts >= ?1 ${botFilter}
     GROUP BY bucket ORDER BY bucket`,
    start,
    width
  );

  const byBucket = new Map(raw.map((r) => [r.bucket, r]));
  const traffic = Array.from({ length: buckets }, (_, i) => ({
    t: start + i * width,
    views: byBucket.get(i)?.views || 0,
    visitors: byBucket.get(i)?.visitors || 0,
  }));

  const top = (column, table = "events", extra = "") =>
    rows(
      env,
      `SELECT ${column} AS name, COUNT(*) AS n
       FROM ${table}
       WHERE ${table === "events" ? "ts" : "last_seen"} >= ?1
         AND ${column} IS NOT NULL AND ${column} != ''
         ${extra}
       GROUP BY ${column} ORDER BY n DESC LIMIT 12`,
      from
    );

  const [pages, referrers, countries, browsers, systems, devices, gpus, screens] =
    await Promise.all([
      top("path", "events", botFilter),
      top("ref_host", "events", botFilter),
      top("country", "events", botFilter),
      top("browser", "events", botFilter),
      top("os", "events", botFilter),
      top("device", "events", botFilter),
      top("gpu_renderer", "visitors", " AND device != 'bot' "),
      top("screen", "visitors", " AND device != 'bot' "),
    ]);

  return {
    window: key,
    label,
    generated: Date.now(),
    totals: {
      views: totals?.views || 0,
      visitors: totals?.visitors || 0,
      sessions: totals?.sessions || 0,
      newVisitors: newOnes?.n || 0,
      returning: returning?.n || 0,
      bots: bots?.n || 0,
      depth: depth?.avg || 0,
    },
    traffic,
    pages,
    referrers,
    countries,
    browsers,
    systems,
    devices,
    gpus,
    screens,
  };
}

/* ------------------------------------------------------- visitor listing */

export async function visitors(env, q) {
  const limit = Math.min(Number(q.get("limit")) || 50, 200);
  const offset = Math.max(Number(q.get("offset")) || 0, 0);
  const order = q.get("sort") === "visits" ? "visits DESC" : "last_seen DESC";
  const bots = q.get("bots") === "1" ? "" : " WHERE device != 'bot' ";

  const results = await rows(
    env,
    `SELECT id, first_seen, last_seen, visits, views,
            country, region, city, as_org,
            browser, browser_ver, os, device,
            screen, timezone, languages, cores, memory,
            gpu_renderer, font_count, entropy, label
     FROM visitors ${bots}
     ORDER BY ${order} LIMIT ?1 OFFSET ?2`,
    limit,
    offset
  );

  const total = await one(env, `SELECT COUNT(*) AS n FROM visitors ${bots}`);
  return { results, total: total?.n || 0, limit, offset };
}

/* ------------------------------------------------------ one visitor, full */

export async function visitorDetail(env, q) {
  const id = q.get("id");
  if (!id) return { error: "id required" };

  const visitor = await one(env, "SELECT * FROM visitors WHERE id = ?1", id);
  if (!visitor) return { error: "not found" };

  const events = await rows(
    env,
    `SELECT ts, kind, path, title, referrer, ref_host, session_id, country, city
     FROM events WHERE visitor_id = ?1 ORDER BY ts DESC LIMIT 200`,
    id
  );

  /* Other fingerprints sharing this IP hash: the same person on another
     browser, or another person behind the same NAT. */
  const neighbours = visitor.ip_hash
    ? await rows(
        env,
        `SELECT id, browser, os, device, last_seen FROM visitors
         WHERE ip_hash = ?1 AND id != ?2 ORDER BY last_seen DESC LIMIT 10`,
        visitor.ip_hash,
        id
      )
    : [];

  let signals = null;
  try {
    signals = visitor.signals ? JSON.parse(visitor.signals) : null;
  } catch {
    signals = null;
  }

  return { visitor: { ...visitor, signals }, events, neighbours };
}

/* -------------------------------------------------------------- live feed */

export async function live(env, q) {
  const limit = Math.min(Number(q.get("limit")) || 40, 100);
  const results = await rows(
    env,
    `SELECT e.ts, e.path, e.visitor_id, e.ref_host, e.country, e.city,
            e.browser, e.os, e.device,
            v.visits, v.first_seen
     FROM events e LEFT JOIN visitors v ON v.id = e.visitor_id
     ORDER BY e.ts DESC LIMIT ?1`,
    limit
  );

  const onlineRow = await one(
    env,
    `SELECT COUNT(DISTINCT visitor_id) AS n FROM events WHERE ts >= ?1`,
    Date.now() - 5 * 60 * 1000
  );

  return { results, online: onlineRow?.n || 0, generated: Date.now() };
}

/* ------------------------------------------------------------ housekeeping */

export async function deleteVisitor(env, q) {
  const id = q.get("id");
  if (!id) return { error: "id required" };
  const [ev] = await env.DB.batch([
    env.DB.prepare("DELETE FROM events WHERE visitor_id = ?1").bind(id),
    env.DB.prepare("DELETE FROM visitors WHERE id = ?1").bind(id),
  ]);
  return { ok: true, events: ev.meta?.changes ?? 0 };
}

export async function purge(env, days) {
  const cutoff = Date.now() - days * DAY;
  await env.DB.batch([
    env.DB.prepare("DELETE FROM events WHERE ts < ?1").bind(cutoff),
    env.DB.prepare(
      "DELETE FROM events WHERE visitor_id IN (SELECT id FROM visitors WHERE last_seen < ?1)"
    ).bind(cutoff),
    env.DB.prepare("DELETE FROM visitors WHERE last_seen < ?1").bind(cutoff),
  ]);
}
