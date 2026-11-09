import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { person } from "../data/site";
import github from "../data/github.json";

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

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const shortDate = (iso) => {
  const [y, m] = iso.split("-");
  return `${MONTHS[Number(m) - 1]} ${y}`;
};

function Field({ label, children }) {
  return (
    <div className="flex items-baseline justify-between gap-200">
      <dt className="shrink-0 font-mono caption-5 uppercase tracking-[0.14em] text-ink-dim">
        {label}
      </dt>
      <dd className="m-0 min-w-0 truncate font-mono caption-4 text-ink">{children}</dd>
    </div>
  );
}

function Block({ title, children }) {
  return (
    <div className="flex flex-col gap-100 border-t border-line pt-300">
      {title ? (
        <p className="m-0 font-mono caption-5 uppercase tracking-[0.14em] text-accent">{title}</p>
      ) : null}
      {children}
    </div>
  );
}

/* ---------------------------------------------------------------------------
   STATUS RAIL
   The right hand furniture. Everything on it is either live (the session
   clock, the accent in use, what you have run) or a dated snapshot of the
   public GitHub profile, and the snapshot prints its own capture date so a
   stale number is never passed off as live.
   --------------------------------------------------------------------------- */
export default function StatusRail({ uptime, accentName, history }) {
  const recent = history.slice(0, 4);

  return (
    <aside
      aria-label="Session status"
      data-accent-band
      style={{ "--accent-delay": "70ms", "--accent-dur": "450ms" }}
      /* No left border any more: the terminal beside it has an edge of its
         own, and the gap between them does the separating. */
      className="hidden w-[292px] shrink-0 flex-col gap-300 overflow-y-auto px-200 py-200 xl:flex"
    >
      {/* ---------- who ---------- */}
      <div className="flex items-center gap-200">
        <img
          src={github.avatar}
          alt={`${person.name}, from his GitHub profile`}
          width="52"
          height="52"
          className="size-[52px] shrink-0 rounded-lg border border-line object-cover"
        />
        <div className="flex min-w-0 flex-col">
          <p className="m-0 truncate font-mono body-5 text-ink">{person.name}</p>
          <a
            href={person.github}
            target="_blank"
            rel="noreferrer noopener"
            className="truncate font-mono caption-4 text-ink-dim transition duration-300 ease-base hover:text-accent"
          >
            @{github.user}
          </a>
        </div>
      </div>

      {/* ---------- the session ---------- */}
      <Block title="session">
        <dl className="m-0 flex flex-col gap-50">
          <Field label="Host">{person.host}</Field>
          <Field label="User">guest</Field>
          <Field label="Uptime">{uptime}</Field>
          <Field label="Shell">zsh</Field>
          <Field label="Theme">{accentName}</Field>
        </dl>
      </Block>

      {/* ---------- the profile ---------- */}
      <Block title="github">
        <dl className="m-0 flex flex-col gap-50">
          <Field label="Repos">{github.publicRepos}</Field>
          <Field label="Own">{github.ownedRepos}</Field>
          <Field label="Stars">{github.stars}</Field>
          <Field label="Followers">{github.followers}</Field>
          <Field label="Since">{shortDate(github.joined)}</Field>
          <Field label="Pushed">{shortDate(github.lastPush)}</Field>
        </dl>
        <p className="m-0 font-mono caption-5 text-ink-dim">read {github.capturedAt}</p>
      </Block>

      {/* ---------- what you have run ---------- */}
      <Block title="history">
        {recent.length === 0 ? (
          <p className="m-0 font-mono caption-4 text-ink-dim">nothing yet</p>
        ) : (
          <ol className="m-0 flex list-none flex-col gap-25 p-0">
            {/* Keyed by how many commands had run when the entry arrived,
                not by its position. The key then stays with the entry as it
                slides down the list, so only the command just run mounts
                fresh and only that one prints. Keying by index would remount
                the lot and the whole list would animate every time. */}
            {recent.map((entry, i) => (
              <li
                key={`${history.length - i}-${entry}`}
                className="rail-entry flex gap-75 font-mono caption-4"
              >
                <span className="text-ink-dim" aria-hidden="true">
                  $
                </span>
                <span className="min-w-0 truncate text-ink-muted">{entry}</span>
              </li>
            ))}
          </ol>
        )}
      </Block>

      <p className="mt-auto m-0 border-t border-line pt-300 font-mono caption-5 text-ink-dim">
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
    </aside>
  );
}
