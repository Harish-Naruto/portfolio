import { useEffect, useMemo, useState } from "react";
import Seo from "../components/Seo";
import { View } from "../components/Printout";
import { prefersReducedMotion } from "../hooks/useTyped";
import { buildTimeline } from "../lib/timeline";

const START = 220;
const STEP = 650;
const DWELL = 520;
const BAR_MS = 900;

function Field({ label, grow = false, children }) {
  return (
    <p className="m-0 flex">
      <span className="w-[72px] shrink-0 whitespace-pre text-right text-ink-dim">
        {label}
      </span>
      <span className={"min-w-0 pl-100 " + (grow ? "flex-1" : "")}>{children}</span>
    </p>
  );
}

function Unit({ entry, phase }) {
  const up = phase === "active";

  return (
    <div
      className={
        "flex flex-col border-l-2 pl-200 transition-[opacity,border-color] duration-700 ease-base " +
        (phase === "pending"
          ? "border-line opacity-0"
          : up
            ? "border-accent-dim opacity-100"
            : "border-line opacity-60")
      }
    >
      <p className="m-0 flex flex-wrap items-baseline gap-x-75">
        <span className={up ? "text-good" : "text-ink-dim"}>{up ? "●" : "○"}</span>
        <span className="text-accent">{entry.unit}</span>
        <span className="text-ink-dim">—</span>
        <span className="text-ink">
          {entry.kind === "role" ? `${entry.role} · ${entry.title}` : entry.title}
        </span>
        {up ? (
          <span className="ml-auto shrink-0 whitespace-pre text-good">[  OK  ]</span>
        ) : null}
      </p>

      <Field label="Loaded:">
        <span className="text-ink-muted">
          {`loaded (/etc/harish/${entry.unit}); enabled`}
        </span>
      </Field>

      <Field label="Active:">
        {up ? (
          <>
            <span className="text-good">active (running)</span>
            <span className="text-ink-muted">{` since ${entry.at}; ${entry.ago}`}</span>
          </>
        ) : (
          <span className="text-ink-dim">activating…</span>
        )}
      </Field>

      <Field label="Uptime:" grow>
        <span className="flex min-w-0 max-w-[420px] items-center gap-100">
          <span
            aria-hidden="true"
            className="relative h-[6px] min-w-0 flex-1 overflow-hidden rounded-sm bg-surface-2"
          >
            <span
              className="absolute inset-y-0 left-0 rounded-sm bg-accent transition-[width] ease-base"
              style={{
                width: up ? `${Math.round(entry.share * 100)}%` : "0%",
                transitionDuration: `${BAR_MS}ms`,
              }}
            />
          </span>
          <span className="shrink-0 tabular-nums text-ink-muted">
            {`${entry.months}mo`}
          </span>
        </span>
      </Field>

      <Field label="Status:">
        <span className="text-ink-muted">{entry.summary}</span>
      </Field>

      {entry.tasks.length ? (
        <Field label="Tasks:">
          <span className="text-accent tabular-nums">{entry.tasks.length}</span>
          <span className="text-ink-dim">{` · ${entry.tasks.join(" · ")}`}</span>
        </Field>
      ) : null}
    </div>
  );
}

export default function TimelineView() {
  const entries = useMemo(() => buildTimeline(), []);

  /* One phase per unit, advanced by timers rather than by CSS, because a
     unit has three states and the middle one has different text in it. */
  const [phases, setPhases] = useState(() =>
    entries.map(() => (prefersReducedMotion() ? "active" : "pending"))
  );

  useEffect(() => {
    if (prefersReducedMotion()) {
      setPhases(entries.map(() => "active"));
      return undefined;
    }

    const set = (i, phase) =>
      setPhases((current) => current.map((p, j) => (j === i ? phase : p)));

    const timers = entries.flatMap((_, i) => [
      window.setTimeout(() => set(i, "activating"), START + i * STEP),
      window.setTimeout(() => set(i, "active"), START + i * STEP + DWELL),
    ]);

    return () => timers.forEach(window.clearTimeout);
  }, [entries]);

  const running = phases.filter((p) => p === "active").length;
  const allUp = running === entries.length;

  return (
    <>
      <Seo
        title="timeline"
        description="B.E. Computer Engineering in Pune, August 2023 to 2027. Test automation intern at PTC since July 2026, and DSA Head at Call of Code since March 2025."
        path="/timeline"
      />

      <View title="timeline — study and club work" className="flex flex-col gap-300 font-mono caption-5 leading-[1.3rem]">
        <p className="m-0 text-ink-dim">
          guest@harish.dev ~ $ systemctl status --user harish.*
        </p>

        <div className="flex flex-col gap-300">
          {entries.map((entry, i) => (
            <Unit key={entry.key} entry={entry} phase={phases[i]} />
          ))}
        </div>

        <p
          className={
            "m-0 text-ink-dim transition-opacity duration-700 ease-base " +
            (allUp ? "opacity-100" : "opacity-0")
          }
        >
          <span className="text-good">{running}</span>
          {` units active · running concurrently since ${entries[0].at}`}
        </p>
      </View>
    </>
  );
}
