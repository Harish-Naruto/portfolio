import { useId, useState } from "react";

/* Chart pieces for the dashboard.
 *
 * Every chart here plots one measure, so there is one hue and no legend:
 * identity is carried by the row label or the axis, never by colour alone.
 * The hue is the live accent, so these follow the theme command like
 * everything else on the site. */

const fmt = new Intl.NumberFormat("en-US");
export const n = (v) => fmt.format(Number(v) || 0);

export function ago(ts) {
  const s = Math.max(0, Math.round((Date.now() - ts) / 1000));
  if (s < 60) return `${s}s`;
  if (s < 3600) return `${Math.round(s / 60)}m`;
  if (s < 86400) return `${Math.round(s / 3600)}h`;
  return `${Math.round(s / 86400)}d`;
}

export function when(ts) {
  if (!ts) return "—";
  return new Date(ts).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function duration(ms) {
  if (!ms) return "—";
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  return `${m}m ${String(s % 60).padStart(2, "0")}s`;
}

/* ----------------------------------------------------------------- tiles */

/* A headline number is not a chart. It gets a tile. */
export function Stat({ label, value, hint, tone = "ink" }) {
  const tones = { ink: "text-ink", accent: "text-accent", dim: "text-ink-dim" };
  return (
    <div className="rounded-lg border border-line bg-surface px-150 py-125">
      <div className="font-mono caption-5 uppercase tracking-wide text-ink-dim">{label}</div>
      <div className={`mt-50 font-mono text-[1.6rem] leading-none ${tones[tone]}`}>{value}</div>
      {hint ? <div className="mt-50 font-mono caption-5 text-ink-dim">{hint}</div> : null}
    </div>
  );
}

export function Panel({ title, subtitle, right, children, className = "" }) {
  return (
    <section className={`rounded-lg border border-line bg-surface ${className}`}>
      <header className="flex items-baseline justify-between gap-100 border-b border-line-soft px-150 py-100">
        <div className="min-w-0">
          <h2 className="font-mono caption-4 uppercase tracking-wide text-ink">{title}</h2>
          {subtitle ? (
            <p className="m-0 font-mono caption-5 text-ink-dim">{subtitle}</p>
          ) : null}
        </div>
        {right ? <div className="shrink-0 font-mono caption-5 text-ink-dim">{right}</div> : null}
      </header>
      <div className="px-150 py-125">{children}</div>
    </section>
  );
}

/* ------------------------------------------------------- traffic over time */

/* One measure (views) over time. Visitors ride along in the tooltip rather
   than becoming a second axis. */
export function TrafficChart({ data = [], label = "day" }) {
  const [hover, setHover] = useState(null);
  const titleId = useId();

  if (!data.length) return <Empty>No traffic in this window.</Empty>;

  const peak = Math.max(1, ...data.map((d) => d.views));
  const total = data.reduce((sum, d) => sum + d.views, 0);

  const tick = (t) =>
    label === "hour"
      ? new Date(t).toLocaleTimeString(undefined, { hour: "numeric" })
      : new Date(t).toLocaleDateString(undefined, { month: "short", day: "numeric" });

  /* Label the ends and the peak only. A number over every bar is noise. */
  const peakIndex = data.findIndex((d) => d.views === peak);
  const labelled = new Set([0, data.length - 1, peakIndex]);

  return (
    <div>
      <div className="flex items-baseline justify-between font-mono caption-5 text-ink-dim">
        <span id={titleId}>views per {label}</span>
        <span>
          peak {n(peak)} · total {n(total)}
        </span>
      </div>

      <div
        className="relative mt-100 flex h-[140px] items-end gap-[2px]"
        role="img"
        aria-labelledby={titleId}
        onMouseLeave={() => setHover(null)}
      >
        {/* A recessive baseline, and one quiet midline for scale. */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-line" />
        <div className="pointer-events-none absolute inset-x-0 bottom-1/2 h-px bg-line-soft opacity-60" />

        {data.map((d, i) => {
          const height = d.views ? Math.max(3, (d.views / peak) * 100) : 1;
          const active = hover === i;
          return (
            <button
              type="button"
              key={d.t}
              className="group relative flex h-full flex-1 cursor-default items-end"
              onMouseEnter={() => setHover(i)}
              onFocus={() => setHover(i)}
              onBlur={() => setHover(null)}
              aria-label={`${tick(d.t)}: ${d.views} views, ${d.visitors} visitors`}
            >
              <span
                className="w-full rounded-t-[4px] transition-[background-color] duration-200"
                style={{
                  height: `${height}%`,
                  background: d.views
                    ? active
                      ? "var(--color-accent)"
                      : "var(--color-accent-dim)"
                    : "var(--color-line)",
                }}
              />
              {labelled.has(i) && d.views ? (
                <span className="pointer-events-none absolute inset-x-0 -top-[14px] text-center font-mono caption-5 text-ink-dim">
                  {d.views}
                </span>
              ) : null}
            </button>
          );
        })}

        {hover != null ? (
          <div
            className="pointer-events-none absolute -top-[6px] z-10 -translate-y-full rounded-md border border-line-strong bg-surface-2 px-100 py-75 font-mono caption-5 whitespace-nowrap text-ink shadow-lg"
            style={{
              left: `${((hover + 0.5) / data.length) * 100}%`,
              transform: "translate(-50%, -100%)",
            }}
          >
            <div className="text-ink-dim">{tick(data[hover].t)}</div>
            <div>{n(data[hover].views)} views</div>
            <div className="text-ink-muted">{n(data[hover].visitors)} visitors</div>
          </div>
        ) : null}
      </div>

      <div className="mt-75 flex justify-between font-mono caption-5 text-ink-dim">
        <span>{tick(data[0].t)}</span>
        <span>{tick(data[data.length - 1].t)}</span>
      </div>
    </div>
  );
}

/* --------------------------------------------------------- ranked lists */

/* Magnitude by category, sorted. The bar sits behind the label, which keeps
   long paths readable without a separate axis column. */
export function Ranked({ rows = [], empty = "Nothing yet.", format = (s) => s, max }) {
  if (!rows.length) return <Empty>{empty}</Empty>;
  const peak = max || Math.max(1, ...rows.map((r) => r.n));
  const total = rows.reduce((sum, r) => sum + r.n, 0);

  return (
    <ol className="m-0 flex list-none flex-col gap-[3px] p-0">
      {rows.map((row) => {
        const share = Math.round((row.n / total) * 100);
        return (
          <li key={row.name} className="relative">
            <div
              className="absolute inset-y-0 left-0 rounded-[3px]"
              style={{
                width: `${(row.n / peak) * 100}%`,
                background: "color-mix(in srgb, var(--color-accent) 22%, transparent)",
              }}
              aria-hidden="true"
            />
            <div className="relative flex items-baseline justify-between gap-100 px-75 py-50">
              <span className="min-w-0 truncate font-mono body-6 text-ink-muted" title={row.name}>
                {format(row.name)}
              </span>
              <span className="shrink-0 font-mono caption-5 tabular-nums text-ink">
                {n(row.n)}
                <span className="ml-75 text-ink-dim">{share}%</span>
              </span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function Empty({ children }) {
  return <p className="m-0 py-100 font-mono caption-5 text-ink-dim">{children}</p>;
}

/* A small labelled fact inside the fingerprint drawer. */
export function Fact({ label, children, mono = true }) {
  return (
    <div className="flex items-baseline gap-100 border-b border-line-soft py-50 last:border-0">
      <span className="w-[116px] shrink-0 font-mono caption-5 uppercase tracking-wide text-ink-dim">
        {label}
      </span>
      <span
        className={`min-w-0 flex-1 break-all ${mono ? "font-mono" : ""} caption-4 text-ink-muted`}
      >
        {children ?? "—"}
      </span>
    </div>
  );
}
