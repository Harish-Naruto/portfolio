import { useCallback, useEffect, useState } from "react";
import Seo from "../components/Seo";
import { View } from "../components/Printout";
import { Button } from "../components/primitives";
import {
  Stat, Panel, TrafficChart, Ranked, Empty, Fact,
  n, ago, when,
} from "../components/AdminCharts";

const ENDPOINT = (import.meta.env.VITE_ANALYTICS_URL || "").replace(/\/$/, "");
const TOKEN_KEY = "harish.admin";

const WINDOWS = [
  ["24h", "24 hours"],
  ["7d", "7 days"],
  ["30d", "30 days"],
  ["90d", "90 days"],
  ["all", "all time"],
];

const TABS = [
  ["overview", "overview"],
  ["visitors", "visitors"],
  ["live", "live"],
];

/* ------------------------------------------------------------------ api */

function useApi(token) {
  return useCallback(
    async (path, params = {}) => {
      const url = new URL(ENDPOINT + path);
      for (const [k, v] of Object.entries(params)) {
        if (v != null && v !== "") url.searchParams.set(k, v);
      }
      const res = await fetch(url, { headers: { authorization: `Bearer ${token}` } });
      if (res.status === 401) throw new Error("unauthorized");
      if (!res.ok) throw new Error(`request failed: ${res.status}`);
      return res.json();
    },
    [token]
  );
}

/* ---------------------------------------------------------------- login */

function Gate({ onToken, error }) {
  const [value, setValue] = useState("");

  return (
    <View title="admin">
      <div className="mx-auto max-w-[520px] pt-400">
        <h1 className="m-0 font-mono body-4 text-accent">ANALYTICS</h1>
        <p className="mt-100 font-mono body-6 text-ink-muted">
          This panel is private. Paste the admin token to open it.
        </p>

        <form
          className="mt-200 flex flex-col gap-100"
          onSubmit={(e) => {
            e.preventDefault();
            if (value.trim()) onToken(value.trim());
          }}
        >
          <label className="font-mono caption-5 uppercase tracking-wide text-ink-dim" htmlFor="tok">
            admin token
          </label>
          <input
            id="tok"
            type="password"
            autoComplete="off"
            spellCheck="false"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className="rounded-lg border border-line bg-surface px-100 py-75 font-mono body-6 text-ink outline-none focus:border-accent"
            placeholder="•••••••••••••••••"
          />
          {error ? <p className="m-0 font-mono caption-5 text-danger">{error}</p> : null}
          <div className="mt-100 flex gap-100">
            <button
              type="submit"
              className="inline-flex items-center rounded-lg bg-accent px-200 py-75 button-sm text-canvas transition hover:bg-ink"
            >
              Open
            </button>
            <Button variant="quiet" to="/">
              Back to the site
            </Button>
          </div>
        </form>

        {!ENDPOINT ? (
          <p className="mt-300 rounded-lg border border-line bg-surface px-200 py-100 font-mono caption-5 text-ink-dim">
            VITE_ANALYTICS_URL is not set, so there is nothing to talk to. Point it
            at the deployed worker and rebuild.
          </p>
        ) : null}
      </div>
    </View>
  );
}

/* -------------------------------------------------------------- overview */

function Overview({ data }) {
  const t = data.totals;
  const share = t.visitors ? Math.round((t.returning / t.visitors) * 100) : 0;

  return (
    <div className="flex flex-col gap-200">
      <div className="grid grid-cols-2 gap-100 sm:grid-cols-3 xl:grid-cols-6">
        <Stat label="views" value={n(t.views)} tone="accent" />
        <Stat label="visitors" value={n(t.visitors)} hint="distinct fingerprints" />
        <Stat label="sessions" value={n(t.sessions)} />
        <Stat label="new" value={n(t.newVisitors)} hint="first seen in window" />
        <Stat label="returning" value={n(t.returning)} hint={`${share}% of visitors`} />
        <Stat label="bots" value={n(t.bots)} tone="dim" hint="excluded above" />
      </div>

      <Panel title="Traffic" subtitle={`pages per session: ${t.depth || 0}`}>
        <TrafficChart data={data.traffic} label={data.label} />
      </Panel>

      <div className="grid gap-200 lg:grid-cols-2 xl:grid-cols-3">
        <Panel title="Pages" subtitle="most opened">
          <Ranked rows={data.pages} empty="No page views yet." />
        </Panel>
        <Panel title="Referrers" subtitle="where they came from">
          <Ranked rows={data.referrers} empty="All direct so far." />
        </Panel>
        <Panel title="Countries" subtitle="by request origin">
          <Ranked rows={data.countries} empty="No geography resolved." />
        </Panel>
        <Panel title="Browsers" subtitle="engine family">
          <Ranked rows={data.browsers} />
        </Panel>
        <Panel title="Operating systems" subtitle="reported platform">
          <Ranked rows={data.systems} />
        </Panel>
        <Panel title="Devices" subtitle="form factor">
          <Ranked rows={data.devices} />
        </Panel>
        <Panel title="Graphics" subtitle="unmasked WebGL renderer" className="xl:col-span-2">
          <Ranked rows={data.gpus} empty="No GPU reported." />
        </Panel>
        <Panel title="Screens" subtitle="width x height x depth @ dpr">
          <Ranked rows={data.screens} />
        </Panel>
      </div>
    </div>
  );
}

/* -------------------------------------------------------- visitor drawer */

function VisitorDetail({ detail, onClose }) {
  if (!detail) return null;
  const v = detail.visitor;
  const s = v.signals || {};

  return (
    <div className="mt-200 rounded-lg border border-accent bg-surface-2 p-200">
      <div className="flex items-start justify-between gap-100">
        <div>
          <div className="font-mono caption-4 text-accent">{v.id}</div>
          <div className="font-mono caption-5 text-ink-dim">
            {v.visits} visits · {v.views} views · first seen {when(v.first_seen)}
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="shrink-0 font-mono caption-5 text-ink-dim hover:text-ink"
        >
          close ✕
        </button>
      </div>

      <div className="mt-200 grid gap-300 lg:grid-cols-2">
        <div>
          <h3 className="m-0 mb-75 font-mono caption-5 uppercase tracking-wide text-ink">
            Machine
          </h3>
          <Fact label="entropy">{v.entropy ? `${v.entropy} bits` : "—"}</Fact>
          <Fact label="platform">{s.platform}</Fact>
          <Fact label="screen">{v.screen}</Fact>
          <Fact label="viewport">{v.viewport}</Fact>
          <Fact label="cores">{v.cores ?? "—"}</Fact>
          <Fact label="memory">{v.memory ? `${v.memory} GB` : "—"}</Fact>
          <Fact label="gpu">{v.gpu_renderer}</Fact>
          <Fact label="gpu vendor">{v.gpu_vendor}</Fact>
          <Fact label="touch">{v.touch ? "yes" : "no"}</Fact>

          <h3 className="m-0 mt-200 mb-75 font-mono caption-5 uppercase tracking-wide text-ink">
            Hashes
          </h3>
          <Fact label="canvas">{v.canvas_hash}</Fact>
          <Fact label="webgl">{v.webgl_hash}</Fact>
          <Fact label="audio">{v.audio_hash}</Fact>
        </div>

        <div>
          <h3 className="m-0 mb-75 font-mono caption-5 uppercase tracking-wide text-ink">
            Network &amp; locale
          </h3>
          <Fact label="location">
            {[v.city, v.region, v.country].filter(Boolean).join(", ") || "—"}
          </Fact>
          <Fact label="network">{v.as_org ? `${v.as_org} (AS${v.asn})` : "—"}</Fact>
          <Fact label="timezone">{v.timezone}</Fact>
          <Fact label="languages">{v.languages}</Fact>
          <Fact label="browser">{`${v.browser} ${v.browser_ver || ""}`.trim()}</Fact>
          <Fact label="os">{v.os}</Fact>
          <Fact label="dnt / gpc">{v.dnt ? "requested" : "no"}</Fact>
          <Fact label="private win">
            {v.incognito == null ? "unknown" : v.incognito ? "likely" : "no"}
          </Fact>
          <Fact label="automation">{s.automation}</Fact>
          <Fact label="user agent">{v.ua}</Fact>

          <h3 className="m-0 mt-200 mb-75 font-mono caption-5 uppercase tracking-wide text-ink">
            Fonts ({v.font_count || 0})
          </h3>
          <p className="m-0 max-h-[120px] overflow-y-auto font-mono caption-5 text-ink-dim">
            {s.fonts || "—"}
          </p>
        </div>
      </div>

      {detail.neighbours?.length ? (
        <div className="mt-200 border-t border-line pt-200">
          <h3 className="m-0 mb-75 font-mono caption-5 uppercase tracking-wide text-ink">
            Same network ({detail.neighbours.length})
          </h3>
          <p className="m-0 mb-75 font-mono caption-5 text-ink-dim">
            Other fingerprints behind the same hashed IP. The same person on a
            second browser, or a stranger behind the same router.
          </p>
          {detail.neighbours.map((other) => (
            <div key={other.id} className="font-mono caption-5 text-ink-muted">
              {other.id.slice(0, 16)}… · {other.browser} / {other.os} · {ago(other.last_seen)} ago
            </div>
          ))}
        </div>
      ) : null}

      <div className="mt-200 border-t border-line pt-200">
        <h3 className="m-0 mb-75 font-mono caption-5 uppercase tracking-wide text-ink">
          Recent pages
        </h3>
        <div className="max-h-[260px] overflow-y-auto">
          {detail.events.map((e, i) => (
            <div
              key={`${e.ts}-${i}`}
              className="flex items-baseline justify-between gap-100 border-b border-line-soft py-50 font-mono caption-5 last:border-0"
            >
              <span className="min-w-0 truncate text-ink-muted">{e.path}</span>
              <span className="shrink-0 text-ink-dim">
                {e.ref_host ? `← ${e.ref_host} · ` : ""}
                {when(e.ts)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------- visitor table */

function Visitors({ api }) {
  const [list, setList] = useState(null);
  const [open, setOpen] = useState(null);
  const [detail, setDetail] = useState(null);
  const [sort, setSort] = useState("recent");
  const [bots, setBots] = useState(false);

  useEffect(() => {
    let live = true;
    api("/api/visitors", { limit: 100, sort, bots: bots ? 1 : 0 })
      .then((d) => live && setList(d))
      .catch(() => live && setList({ results: [], total: 0 }));
    return () => {
      live = false;
    };
  }, [api, sort, bots]);

  const select = async (id) => {
    if (open === id) {
      setOpen(null);
      setDetail(null);
      return;
    }
    setOpen(id);
    setDetail(null);
    try {
      setDetail(await api("/api/visitor", { id }));
    } catch {
      setDetail(null);
    }
  };

  if (!list) return <Empty>Loading…</Empty>;

  return (
    <Panel
      title="Visitors"
      subtitle={`${n(list.total)} distinct fingerprints · click one to open it`}
      right={
        <div className="flex flex-wrap gap-75">
          <button
            type="button"
            onClick={() => setSort(sort === "recent" ? "visits" : "recent")}
            className="rounded-md border border-line px-75 py-25 transition hover:border-line-strong hover:text-ink"
          >
            sort: {sort}
          </button>
          <button
            type="button"
            onClick={() => setBots(!bots)}
            className="rounded-md border border-line px-75 py-25 transition hover:border-line-strong hover:text-ink"
          >
            bots: {bots ? "shown" : "hidden"}
          </button>
        </div>
      }
    >
      {!list.results.length ? (
        <Empty>No visitors recorded yet.</Empty>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse font-mono caption-5">
            <thead>
              <tr className="border-b border-line text-left text-ink-dim">
                <th className="py-75 pr-100 font-normal">fingerprint</th>
                <th className="py-75 pr-100 font-normal">last seen</th>
                <th className="py-75 pr-100 font-normal">visits</th>
                <th className="py-75 pr-100 font-normal">location</th>
                <th className="py-75 pr-100 font-normal">browser</th>
                <th className="py-75 pr-100 font-normal">system</th>
                <th className="py-75 pr-100 font-normal">screen</th>
                <th className="py-75 font-normal">bits</th>
              </tr>
            </thead>
            <tbody>
              {list.results.map((v) => (
                <tr
                  key={v.id}
                  onClick={() => select(v.id)}
                  className={
                    "cursor-pointer border-b border-line-soft transition hover:bg-surface-2 " +
                    (open === v.id ? "bg-surface-2 text-ink" : "text-ink-muted")
                  }
                >
                  <td className="py-75 pr-100 text-accent">{v.id.slice(0, 12)}…</td>
                  <td className="py-75 pr-100 whitespace-nowrap">{ago(v.last_seen)} ago</td>
                  <td className="py-75 pr-100 tabular-nums">
                    {v.visits}
                    <span className="text-ink-dim"> / {v.views}</span>
                  </td>
                  <td className="py-75 pr-100 whitespace-nowrap">
                    {[v.city, v.country].filter(Boolean).join(", ") || "—"}
                  </td>
                  <td className="py-75 pr-100 whitespace-nowrap">
                    {v.browser} {v.browser_ver}
                  </td>
                  <td className="py-75 pr-100 whitespace-nowrap">{v.os}</td>
                  <td className="py-75 pr-100 whitespace-nowrap">{v.screen || "—"}</td>
                  <td className="py-75 tabular-nums">{v.entropy ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {open ? (
        detail ? (
          <VisitorDetail
            detail={detail}
            onClose={() => {
              setOpen(null);
              setDetail(null);
            }}
          />
        ) : (
          <Empty>Opening fingerprint…</Empty>
        )
      ) : null}
    </Panel>
  );
}

/* ----------------------------------------------------------------- live */

function Live({ api }) {
  const [feed, setFeed] = useState(null);

  useEffect(() => {
    let live = true;
    const pull = () =>
      api("/api/live", { limit: 60 })
        .then((d) => live && setFeed(d))
        .catch(() => {});
    pull();
    const timer = setInterval(pull, 15000);
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, [api]);

  if (!feed) return <Empty>Loading…</Empty>;

  return (
    <Panel
      title="Live"
      subtitle="every page view, newest first · refreshes every 15s"
      right={
        <span className="text-good">
          ● {feed.online} active in the last 5 min
        </span>
      }
    >
      {!feed.results.length ? (
        <Empty>Nothing yet.</Empty>
      ) : (
        <div className="flex flex-col">
          {feed.results.map((e, i) => (
            <div
              key={`${e.ts}-${i}`}
              className="flex flex-wrap items-baseline gap-100 border-b border-line-soft py-75 font-mono caption-5 last:border-0"
            >
              <span className="w-[52px] shrink-0 text-ink-dim">{ago(e.ts)}</span>
              <span className="text-accent">{e.visitor_id.slice(0, 8)}</span>
              <span className="min-w-0 basis-full truncate text-ink sm:flex-1 sm:basis-0">{e.path}</span>
              <span className="text-ink-muted">
                {[e.city, e.country].filter(Boolean).join(", ") || "—"}
              </span>
              <span className="text-ink-dim">
                {e.browser} / {e.os}
              </span>
              <span className={e.visits > 1 ? "text-good" : "text-ink-dim"}>
                {e.visits > 1 ? `return ×${e.visits}` : "new"}
              </span>
              {e.ref_host ? <span className="text-ink-dim">← {e.ref_host}</span> : null}
            </div>
          ))}
        </div>
      )}
    </Panel>
  );
}

/* ------------------------------------------------------------- the view */

export default function AdminView() {
  const [token, setToken] = useState(() => {
    try {
      return sessionStorage.getItem(TOKEN_KEY) || "";
    } catch {
      return "";
    }
  });
  const [authError, setAuthError] = useState("");
  const [tab, setTab] = useState("overview");
  const [range, setRange] = useState("7d");
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  const api = useApi(token);

  const saveToken = (value) => {
    try {
      sessionStorage.setItem(TOKEN_KEY, value);
    } catch {
      /* private mode: it stays in memory for this view only */
    }
    setAuthError("");
    setToken(value);
  };

  const signOut = () => {
    try {
      sessionStorage.removeItem(TOKEN_KEY);
    } catch {
      /* nothing to clear */
    }
    setToken("");
    setData(null);
  };

  useEffect(() => {
    if (!token || tab !== "overview") return undefined;
    let live = true;
    setError("");
    api("/api/stats", { window: range })
      .then((d) => live && setData(d))
      .catch((err) => {
        if (!live) return;
        if (err.message === "unauthorized") {
          setAuthError("That token was not accepted.");
          signOut();
        } else setError(err.message);
      });
    return () => {
      live = false;
    };
  }, [api, token, range, tab]);

  if (!token) return <Gate onToken={saveToken} error={authError} />;

  return (
    <>
      <Seo
        title="admin"
        description="Private analytics panel."
        path="/admin"
        noindex
      />
      <View title="analytics">
        <div className="sticky top-0 z-20 -mx-200 -mt-200 border-b border-line bg-canvas/90 px-200 py-100 backdrop-blur md:-mx-300 md:-mt-400 md:px-300">
          <header className="flex flex-wrap items-center justify-between gap-x-200 gap-y-100">
            <div>
              <h1 className="m-0 font-mono body-5 text-accent">ANALYTICS</h1>
              <p className="m-0 font-mono caption-5 text-ink-dim">
                {data ? `updated ${when(data.generated)}` : "loading…"}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-x-200 gap-y-75 font-mono caption-5">
              <nav className="flex gap-75" aria-label="sections">
                {TABS.map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setTab(key)}
                    aria-pressed={tab === key}
                    className={
                      "rounded-md px-100 py-50 transition " +
                      (tab === key
                        ? "bg-accent text-canvas"
                        : "border border-line text-ink-muted hover:border-line-strong hover:text-ink")
                    }
                  >
                    {label}
                  </button>
                ))}
              </nav>
              <button type="button" onClick={signOut} className="text-ink-dim hover:text-ink">
                sign out
              </button>
            </div>
          </header>
        </div>

        {tab === "overview" ? (
          <div className="mt-200 flex flex-wrap gap-75 font-mono caption-5">
            {WINDOWS.map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setRange(key)}
                aria-pressed={range === key}
                className={
                  "rounded-md px-100 py-50 transition " +
                  (range === key
                    ? "border border-accent text-accent"
                    : "border border-line text-ink-dim hover:border-line-strong hover:text-ink")
                }
              >
                {label}
              </button>
            ))}
          </div>
        ) : null}

        <div className="mt-200">
          {error ? (
            <p className="rounded-lg border border-danger bg-surface px-200 py-100 font-mono caption-4 text-danger">
              {error}
            </p>
          ) : tab === "overview" ? (
            data ? (
              <Overview data={data} />
            ) : (
              <Empty>Loading…</Empty>
            )
          ) : tab === "visitors" ? (
            <Visitors api={api} />
          ) : (
            <Live api={api} />
          )}
        </div>

        <p className="mt-300 font-mono caption-5 text-ink-dim">
          Fingerprints are derived from the browser, not from a cookie. Clearing
          site data does not reset one.
        </p>
      </View>
    </>
  );
}
