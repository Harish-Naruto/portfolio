import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AsciiBadge } from "./AsciiMark";
import { person, projects, stats } from "../data/site";

/* Counts up from the moment the shell mounted. A real session timer rather
   than a decorative number. */
export function useSessionClock() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, []);

  const mm = String(Math.floor(seconds / 60)).padStart(2, "0");
  const ss = String(seconds % 60).padStart(2, "0");
  return { seconds, label: `${mm}:${ss}` };
}

function Field({ label, children }) {
  return (
    <div className="flex items-baseline justify-between gap-200">
      <dt className="font-mono caption-5 uppercase tracking-[0.14em] text-ink-dim">{label}</dt>
      <dd className="m-0 min-w-0 truncate font-mono caption-4 text-ink">{children}</dd>
    </div>
  );
}

/* ---------------------------------------------------------------------------
   STATUS RAIL
   The right hand furniture. Everything on it is either live (the session
   clock, the accent in use, what you have run) or read from site.js, so it
   stays honest while it fills the width.
   --------------------------------------------------------------------------- */
export default function StatusRail({ uptime, accentName, history }) {
  const goCount = projects.filter((p) => p.stack.includes("Go")).length;
  const recent = history.slice(0, 5);

  return (
    <aside
      aria-label="Session status"
      className="hidden w-[272px] shrink-0 flex-col gap-400 border-l border-line px-300 py-300 xl:flex"
    >
      <dl className="m-0 flex flex-col gap-100">
        <Field label="Host">{person.host}</Field>
        <Field label="User">guest</Field>
        <Field label="Uptime">{uptime}</Field>
        <Field label="Shell">zsh</Field>
      </dl>

      <dl className="m-0 flex flex-col gap-100 border-t border-line pt-300">
        <Field label="Repos">{projects.length}</Field>
        <Field label="Go">{`${goCount} of ${projects.length}`}</Field>
        <Field label="Rated">{stats[0].value}</Field>
        <Field label="Theme">{accentName}</Field>
      </dl>

      <div className="flex flex-col gap-100 border-t border-line pt-300">
        <p className="m-0 font-mono caption-5 uppercase tracking-[0.14em] text-ink-dim">History</p>
        {recent.length === 0 ? (
          <p className="m-0 font-mono caption-4 text-ink-dim">nothing yet</p>
        ) : (
          <ol className="m-0 flex list-none flex-col gap-25 p-0">
            {recent.map((entry, i) => (
              // eslint-disable-next-line react/no-array-index-key
              <li key={`${entry}-${i}`} className="flex gap-75 font-mono caption-4">
                <span className="text-ink-dim" aria-hidden="true">
                  $
                </span>
                <span className="min-w-0 truncate text-ink-muted">{entry}</span>
              </li>
            ))}
          </ol>
        )}
      </div>

      <div className="mt-auto flex flex-col gap-200">
        <AsciiBadge />
        <p className="m-0 font-mono caption-5 text-ink-dim">
          <Link to="/help" className="transition duration-300 ease-base hover:text-accent">
            help
          </Link>
          {" · "}
          <Link to="/work" className="transition duration-300 ease-base hover:text-accent">
            work
          </Link>
          {" · "}
          <Link to="/contact" className="transition duration-300 ease-base hover:text-accent">
            contact
          </Link>
        </p>
      </div>
    </aside>
  );
}
