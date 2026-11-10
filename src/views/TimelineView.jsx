import { useEffect, useMemo, useState } from "react";
import Seo from "../components/Seo";
import { View } from "../components/Printout";
import { prefersReducedMotion } from "../hooks/useTyped";
import { buildTimeline } from "../lib/timeline";

/* ===========================================================================
   TIMELINE  "/timeline"

   `systemctl status`. Three units, none of them stopped.

   This replaced three blocks of prose that printed every bullet in full and
   stacked the entries top to bottom, which made a degree and two roles that
   have all been running at once look like three things that happened one
   after another. The short form lives here and the full sentences live on
   `now`: a page about shape should not also be the page about detail.

   ---------------------------------------------------------------------------
   WHAT IS ALLOWED TO BE GREEN

   Only the thing that means running. In a real status readout green is a
   state, not decoration, so the dot, the word `active` and the [  OK  ] are
   --color-good in every theme. Everything that is identity rather than
   state follows the accent: the unit name, the count, the rail, the bar.
   Before that split the view used no accent at all and `theme` appeared to
   do nothing here.

   ---------------------------------------------------------------------------
   ARRIVAL

   The units come up rather than fade in. Each one shows a dim dot and
   `activating` for a beat, then resolves to green with an [  OK  ] and
   draws its uptime bar. The bar is the point of the sequence: its length
   is months running, measured, so by the time the three have landed the
   page has said the thing the old list could not, which is that the long
   one never stopped while the other two started.
   =========================================================================== */

/* The pace of the start up.

   The first pass ran the whole sequence in about 1.3 seconds, which is long
   enough for the states to be technically correct and too short for anyone
   to watch: `activating` was on screen for 300ms, which reads as a flicker
   rather than as a unit coming up. These are roughly doubled.

     START   before the first unit stirs, so the page has settled
     DWELL   how long a unit sits at `activating` before it lands. The one
             beat a reader has to actually see, so it is the longest.
     STEP    between one unit starting and the next, which is what makes
             them arrive in sequence instead of together.

   Last unit lands at START + 2×STEP + DWELL, and its bar finishes BAR_MS
   after that: about 3 seconds end to end. Long for an animation, but this
   one is carrying the only measurement on the page, so it is worth the
   wait. Nothing is hidden while it runs: every line is already on screen
   and readable, it is only the dot, the verdict and the bar that move. */
const START = 220;
const STEP = 650;
const DWELL = 520;
const BAR_MS = 900;

/* `grow` is for the uptime row only. Without it the value span is sized by
   its content, so the bar inside it — which asks for the space that is
   left — is given none and collapses to nothing. */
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

      {/* The uptime bar. Width is months running against the longest unit
          here, and it is drawn only once the unit is up, so the growth is
          the last beat of that unit starting rather than a thing that
          happens while it is still coming alive. */}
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
        description="B.E. Computer Engineering in Pune, August 2023 to 2027, 9.1 SGPA. Test automation intern at PTC since July 2026, and DSA Head at Call of Code since March 2025."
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

        {/* The one thing a list of three start dates does not say on its
            own. All of these are still running, which means they have been
            running together, and that is the only fact on this page a
            reader would otherwise have to assemble themselves. It waits
            for the last unit, because it is the summary of them. */}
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
