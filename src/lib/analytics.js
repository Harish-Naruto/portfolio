/* The client half of the analytics. Computes the fingerprint once per page
   load, then reports a view on every route change.

   Everything here fails quietly. A blocked request, a worker that is down,
   an ad blocker eating the beacon: none of it should ever surface to a
   visitor reading the site. */

import { fingerprint } from "./fingerprint";

const ENDPOINT = import.meta.env.VITE_ANALYTICS_URL || "";
const SESSION_KEY = "harish.sid";

/* The fingerprint runs canvas, WebGL, audio and ~100 font measurements.
   Holding it until the browser is idle keeps it off the first paint. */
function whenIdle(fn) {
  if (typeof window === "undefined") return;
  if ("requestIdleCallback" in window) window.requestIdleCallback(fn, { timeout: 3000 });
  else setTimeout(fn, 1200);
}

function readSession() {
  try {
    return sessionStorage.getItem(SESSION_KEY) || null;
  } catch {
    return null;
  }
}

function writeSession(id) {
  try {
    if (id) sessionStorage.setItem(SESSION_KEY, id);
  } catch {
    /* private mode: the server will mint a new session id instead */
  }
}

let ready = null;
let enteredAt = Date.now();
let lastPath = null;

/* One shared promise, so parallel route changes do not fingerprint twice. */
function prepare() {
  if (!ready) ready = fingerprint().catch(() => null);
  return ready;
}

async function send(payload, { beacon = false } = {}) {
  if (!ENDPOINT) return;
  const url = `${ENDPOINT.replace(/\/$/, "")}/collect`;
  const body = JSON.stringify(payload);

  /* On the way out the tab may die before fetch resolves; sendBeacon
     survives that. It cannot read the response, which is fine for a leave. */
  if (beacon && navigator.sendBeacon) {
    try {
      navigator.sendBeacon(url, new Blob([body], { type: "application/json" }));
      return;
    } catch {
      /* fall through to fetch */
    }
  }

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body,
      keepalive: true,
      mode: "cors",
      credentials: "omit",
    });
    const data = await res.json().catch(() => null);
    if (data?.sessionId) writeSession(data.sessionId);
  } catch {
    /* offline, blocked, or the worker is down. Not the visitor's problem. */
  }
}

/** Record one page view. Called on mount and on every route change. */
export function trackView(path, title) {
  if (!ENDPOINT || typeof window === "undefined") return;
  if (path === lastPath) return; // React strict mode double-renders
  const previous = lastPath;
  const dwell = previous ? Date.now() - enteredAt : null;
  lastPath = path;
  enteredAt = Date.now();

  whenIdle(async () => {
    const fp = await prepare();
    if (!fp) return;
    send({
      fp,
      sessionId: readSession(),
      page: {
        kind: "view",
        path,
        title: title || document.title,
        url: window.location.href,
        referrer: document.referrer || null,
        dwellPrevious: dwell,
      },
    });
  });
}

/** Record the time spent on the last page when the tab goes away. */
export function trackLeave() {
  if (!ENDPOINT || !lastPath || !ready) return;
  ready.then((fp) => {
    if (!fp) return;
    send(
      {
        fp,
        sessionId: readSession(),
        page: {
          kind: "leave",
          path: lastPath,
          title: document.title,
          url: window.location.href,
          referrer: document.referrer || null,
          dwellPrevious: Date.now() - enteredAt,
        },
      },
      { beacon: true }
    );
  });
}

export const analyticsEnabled = Boolean(ENDPOINT);
