-- Visitor analytics for harish.dev. One row per distinct browser fingerprint,
-- one row per page view. D1 is SQLite, so everything here is plain SQLite.

-- Safe to run more than once. To wipe everything, use reset.sql instead.

-- ---------------------------------------------------------------------------
-- visitors: one row per fingerprint. Updated in place on every return visit.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS visitors (
  id            TEXT PRIMARY KEY,   -- SHA-256 of the stable fingerprint signals
  first_seen    INTEGER NOT NULL,   -- unix ms
  last_seen     INTEGER NOT NULL,
  visits        INTEGER NOT NULL DEFAULT 1,  -- distinct sessions
  views         INTEGER NOT NULL DEFAULT 1,  -- page views, all time

  -- Network, resolved server side. The raw IP is never stored.
  ip_hash       TEXT,
  country       TEXT,
  region        TEXT,
  city          TEXT,
  timezone_ip   TEXT,
  asn           INTEGER,
  as_org        TEXT,

  -- Client identity
  ua            TEXT,
  browser       TEXT,
  browser_ver   TEXT,
  os            TEXT,
  device        TEXT,               -- desktop | mobile | tablet | bot

  -- Fingerprint surface
  screen        TEXT,               -- "2560x1440x24@2"
  viewport      TEXT,
  timezone      TEXT,
  languages     TEXT,
  platform      TEXT,
  cores         INTEGER,
  memory        REAL,               -- deviceMemory, GB
  touch         INTEGER,
  gpu_vendor    TEXT,
  gpu_renderer  TEXT,
  canvas_hash   TEXT,
  webgl_hash    TEXT,
  audio_hash    TEXT,
  font_count    INTEGER,
  fonts         TEXT,
  color_scheme  TEXT,
  reduced_motion INTEGER,
  cookies       INTEGER,
  dnt           INTEGER,
  incognito     INTEGER,
  entropy       REAL,               -- bits of entropy in the signal set

  signals       TEXT,               -- full JSON blob, for anything added later
  label         TEXT                -- a name you can attach by hand later
);

CREATE INDEX IF NOT EXISTS idx_visitors_last_seen ON visitors(last_seen DESC);
CREATE INDEX IF NOT EXISTS idx_visitors_country   ON visitors(country);
CREATE INDEX IF NOT EXISTS idx_visitors_ip_hash   ON visitors(ip_hash);

-- ---------------------------------------------------------------------------
-- events: one row per page view.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS events (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  visitor_id  TEXT NOT NULL,
  session_id  TEXT NOT NULL,
  ts          INTEGER NOT NULL,
  kind        TEXT NOT NULL DEFAULT 'view',  -- view | leave | event
  path        TEXT,
  title       TEXT,
  referrer    TEXT,
  ref_host    TEXT,
  utm_source  TEXT,
  utm_medium  TEXT,
  utm_campaign TEXT,
  dwell_ms    INTEGER,
  ip_hash     TEXT,
  country     TEXT,
  city        TEXT,
  device      TEXT,
  browser     TEXT,
  os          TEXT,
  FOREIGN KEY (visitor_id) REFERENCES visitors(id)
);

CREATE INDEX IF NOT EXISTS idx_events_ts         ON events(ts DESC);
CREATE INDEX IF NOT EXISTS idx_events_visitor    ON events(visitor_id, ts DESC);
CREATE INDEX IF NOT EXISTS idx_events_session    ON events(session_id, dwell_ms, ts);
CREATE INDEX IF NOT EXISTS idx_events_path       ON events(path);
