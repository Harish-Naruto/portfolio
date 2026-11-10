import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { person } from "../data/site";
import { startMonitor } from "../lib/machine";
import github from "../data/github.json";
import { asset } from "../lib/asset";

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

function Pane({ n, title, children, focused, onFocus }) {
  return (
    <section
      aria-label={title}
      data-win={n}
      tabIndex={-1}
      data-focus={focused}
      onFocus={onFocus}
      className="window window-in glass flex shrink-0 flex-col overflow-hidden rounded-lg border border-line focus:outline-none"
    >
      <div className="flex shrink-0 items-center gap-100 border-b border-line-soft px-200 py-50">
        <span className={focused ? "font-mono caption-5 text-accent" : "font-mono caption-5 text-ink-dim"} aria-hidden="true">
          [{n}]
        </span>
        <span className="font-mono caption-5 text-ink-muted">{title}</span>
      </div>
      <div className="flex flex-col gap-300 px-200 py-200">{children}</div>
    </section>
  );
}

const CELLS = 12;

function Meter({ name, share }) {
  const filled = Math.max(1, Math.round((share / 100) * CELLS));
  return (
    <div className="flex items-baseline gap-100">
      <span className="w-[76px] shrink-0 truncate font-mono caption-5 text-ink-muted">{name}</span>
      <span className="font-mono caption-5 text-accent-dim" aria-hidden="true">
        {"█".repeat(filled)}
        <span className="text-line-strong">{"░".repeat(CELLS - filled)}</span>
      </span>
      <span className="ml-auto font-mono caption-5 text-ink">{share}%</span>
    </div>
  );
}

export default function StatusRail({ history, focusWin = 1, onFocusWin }) {
  const recent = history.slice(0, 4);
  const { pathname } = useLocation();

  const [load, setLoad] = useState({ fps: null, heapMb: null, nodes: null });
  useEffect(() => startMonitor(setLoad), []);

  const DUPLICATES_LANGUAGES = ["/stack", "/about"];
  const showLanguages = !DUPLICATES_LANGUAGES.includes(pathname);

  return (
    <aside
      aria-label="Session status"
      data-accent-band
      style={{ "--accent-delay": "70ms", "--accent-dur": "450ms" }}
      className="term-scroll hidden w-[300px] min-h-0 shrink-0 flex-col gap-200 overflow-y-auto xl:flex"
    >
      <Pane n={2} title="gh" focused={focusWin === 2} onFocus={() => onFocusWin?.(2)}>
      {/* ---------- who ---------- */}
      <div className="flex items-center gap-200">
        <img
          src={asset(github.avatar)}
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
      </Pane>

      <Pane n={3} title="htop" focused={focusWin === 3} onFocus={() => onFocusWin?.(3)}>
        <dl className="m-0 flex flex-col gap-50">
          {load.fps != null ? <Field label="FPS">{load.fps}</Field> : null}
          {load.heapMb != null ? <Field label="Heap">{load.heapMb} MB</Field> : null}
          {load.nodes != null ? <Field label="Nodes">{load.nodes}</Field> : null}
        </dl>

        {showLanguages ? (
          <div className="flex flex-col gap-50 border-t border-line pt-300">
            {github.languages.slice(0, 5).map((lang) => (
              <Meter key={lang.name} name={lang.name} share={lang.share} />
            ))}
            <p className="m-0 pt-100 font-mono caption-5 text-ink-dim">
              by bytes across {github.publicRepos} public repos
            </p>
          </div>
        ) : null}
      </Pane>

      {/* ---------- what you have run ---------- */}
      <Pane n={4} title="history" focused={focusWin === 4} onFocus={() => onFocusWin?.(4)}>
        {recent.length === 0 ? (
          <p className="m-0 font-mono caption-4 text-ink-dim">nothing yet</p>
        ) : (
          <ol className="m-0 flex list-none flex-col gap-25 p-0">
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
      </Pane>
    </aside>
  );
}
