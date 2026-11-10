import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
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
   A WINDOW IN THE RAIL

   The rail used to be one column of headings beside the terminal. Now that
   there is a desktop under it, a heading floating on a wallpaper is not a
   panel, it is text lying on a picture: the silhouette ran straight through
   "history" and the dot grid through everything else.

   So each block becomes a window with a title bar, the way a tiling manager
   would hold three small clients in a stacked column. The number in the bar
   is the same numbering the terminal uses, which is why the terminal says
   [1] and the first of these says [2].
   --------------------------------------------------------------------------- */
function Pane({ n, title, children }) {
  return (
    <section
      aria-label={title}
      className="window window-in glass flex shrink-0 flex-col overflow-hidden rounded-lg border border-line"
    >
      <div className="flex shrink-0 items-center gap-100 border-b border-line-soft px-200 py-50">
        <span className="font-mono caption-5 text-ink-dim" aria-hidden="true">
          [{n}]
        </span>
        <span className="font-mono caption-5 text-ink-muted">{title}</span>
      </div>
      <div className="flex flex-col gap-300 px-200 py-200">{children}</div>
    </section>
  );
}

/* ---- the language table, as a process monitor would print it ----
   Twelve cells, filled from the real byte share of the public tree. The
   share is the number GitHub reports, the cells are that number rounded to
   the nearest twelfth, and the percentage is printed beside the bar so the
   rounding never has to be trusted. */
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

/* ---------------------------------------------------------------------------
   STATUS RAIL
   The right hand furniture. Everything on it is either live (the session
   clock, the accent in use, what you have run) or a dated snapshot of the
   public GitHub profile, and the snapshot prints its own capture date so a
   stale number is never passed off as live.
   --------------------------------------------------------------------------- */
export default function StatusRail({ uptime, accentName, history }) {
  const recent = history.slice(0, 4);
  const { pathname } = useLocation();

  /* The stack page is itself a process table, printing these same five
     language shares from these same bytes. Showing the little one beside it
     put the identical numbers on screen twice, in two different sets of
     glyphs, which reads as two sources disagreeing about nothing. A window
     manager does not open the same program twice either: on /stack, [3] is
     already the pane you are looking at. */
  const showHtop = pathname !== "/stack";

  return (
    <aside
      aria-label="Session status"
      data-accent-band
      style={{ "--accent-delay": "70ms", "--accent-dur": "450ms" }}
      /* Three stacked windows rather than one scrolling column. The gaps
         between them are the wallpaper, which is what makes them read as
         separate clients instead of three headings on one surface. */
      className="term-scroll hidden w-[300px] min-h-0 shrink-0 flex-col gap-200 overflow-y-auto xl:flex"
    >
      {/* Every pane is its own height and the column scrolls, rather than
          each pane scrolling inside a share of the column. Three small
          scroll areas stacked on each other hid the github block behind a
          bar nobody would look for; one scrolling column does not. On a tall
          screen nothing scrolls at all and the wallpaper shows below. */}
      <Pane n={2} title="neofetch">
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
      </Pane>

      {/* ---------- the language table ----------
          A process monitor is the honest shape for this: the shares are
          real bytes in the public tree, not a self assessment, and a bar
          per row says so more plainly than a number in a list would. */}
      {showHtop ? (
        <Pane n={3} title="htop">
          <div className="flex flex-col gap-50">
            {github.languages.slice(0, 5).map((lang) => (
              <Meter key={lang.name} name={lang.name} share={lang.share} />
            ))}
            <p className="m-0 pt-100 font-mono caption-5 text-ink-dim">
              by bytes across {github.publicRepos} public repos
            </p>
          </div>
        </Pane>
      ) : null}

      {/* ---------- what you have run ---------- */}
      <Pane n={4} title="history">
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
