import { useCallback, useEffect, useRef, useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { ArrowElbowDownLeft, GithubLogo } from "@phosphor-icons/react";
import { person, projects } from "../data/site";
import {
  announceForPath,
  commandForPath,
  complete,
  resolveCommand,
  SUGGESTED,
  WORKSPACES,
} from "../lib/commands";
import { useTypewriter, prefersReducedMotion } from "../hooks/useTyped";
import StatusRail, { useSessionClock } from "./StatusRail";
import BootSequence, { shouldBoot } from "./BootSequence";
import Desktop from "./Desktop";
import Guide from "./Guide";
import github from "../data/github.json";

/* Shown in the status strip. The terminal teaches its own keyboard rather
   than putting a legend on a drawn machine around it. */
const KEY_HINTS = "↵ run · ⇥ complete · ↑↓ history · alt+1..4 workspace";

/* The workspaces come from the command registry, so the pills in the bar,
   alt+1..4, and typing `workspace 2` can never disagree about where 2 is.
   Alt is the modifier because Super belongs to the visitor's own window
   manager and Ctrl belongs to the browser. */

/* The flight, in milliseconds. Slow enough to read the word travelling,
   short enough that it never delays the result. */
const FLIGHT_MS = 620;
const FLIGHT_FADE_DELAY = 440;
const BAR_DELAY = 480;

/* The `theme` ring. Every stop clears 7:1 on the canvas, so no state of the
   interface drops below the contrast floor. The weakest is violet at 8.0:1.

   A stop also has to stay clear of the two colours it will be sitting next
   to, because those never move: good at hue 173 and danger at hue 1. Two
   stops used to fail that outright. `mint` was #6fd3c7, which is the same
   value as --color-good, so on that theme the accent and "ok" were one
   colour. `paper` was #ffffff, the same value as --color-ink, so the accent
   stopped being an accent and became body text.

   What replaced them is spaced around the wheel instead: the six hues below
   sit roughly 50 degrees apart, and the arcs around good and danger are
   left empty. Only one of them is ever on screen at a time, so they only
   have to be distinct from the reserved pair, never from each other.

     amber     30   9.3:1
     lime      80  12.1:1
     phosphor 125  12.2:1
     azure    218   9.0:1
     violet   257   8.0:1
     rose     334   8.0:1

   Nearest approach to a reserved colour is 27 degrees, rose to danger,
   which is the gap amber has always had on the other side of it. */
const ACCENTS = [
  { hex: "#f2a65a", name: "amber" },
  { hex: "#a6e22e", name: "lime" },
  { hex: "#7ee787", name: "phosphor" },
  { hex: "#8ab4ff", name: "azure" },
  { hex: "#b49bf2", name: "violet" },
  { hex: "#ff7eb6", name: "rose" },
];

const SHELL_WIDTH = "mx-auto w-full max-w-[1600px]";

export function Prompt({ tail = "~ $", muted = false }) {
  return (
    <span className="whitespace-pre" aria-hidden="true">
      <span className={muted ? "text-ink-dim" : "text-good"}>guest@</span>
      <span className={muted ? "text-ink-dim" : "text-accent"}>{person.host}</span>
      <span className="text-ink-dim"> {tail}</span>
    </span>
  );
}

/* The path shown in the status strip, in shell terms rather than URL terms. */
function pathLabel(pathname) {
  if (pathname === "/") return "~";
  const project = pathname.match(/^\/projects\/([^/]+)$/);
  if (project) {
    const hit = projects.find((p) => p.slug === project[1]);
    return hit ? `~/work/${hit.id}` : "~/work";
  }
  return `~${pathname}`;
}

function useWallClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 10000);
    return () => window.clearInterval(id);
  }, []);
  return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
}

/* ---- how much of the result is still below the fold ----
   The page itself never scrolls, so the browser's own scrollbar never
   appears and the only hint that a result runs past the window is a thin
   bar inside the terminal, in the one colour B4 leaves for it. On the entry
   screen that hides the command list, and on a case study it hides most of
   the writing. A shell solves this in its status line rather than by
   drawing on the text, so this does too: `less` and `vi` both park the
   position at the end of the bar, and that is what goes here.

   B7 forbids hanging work off an unthrottled scroll listener, so the
   reading is taken once per frame. A ResizeObserver covers the case where
   the result itself changes height under a pane that has not moved. */
function useScrollPosition(ref, deps) {
  const [position, setPosition] = useState(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;

    let frame = 0;

    const measure = () => {
      frame = 0;
      const hidden = el.scrollHeight - el.clientHeight;
      if (hidden <= 4) {
        setPosition(null);
        return;
      }
      if (el.scrollTop <= 4) {
        setPosition("more ↓");
        return;
      }
      if (el.scrollTop >= hidden - 4) {
        setPosition("end");
        return;
      }
      setPosition(`${Math.round((el.scrollTop / hidden) * 100)}%`);
    };

    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(measure);
    };

    measure();
    el.addEventListener("scroll", onScroll, { passive: true });

    const observer = new ResizeObserver(onScroll);
    observer.observe(el);
    if (el.firstElementChild) observer.observe(el.firstElementChild);

    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      el.removeEventListener("scroll", onScroll);
      observer.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return position;
}

/* ---------------------------------------------------------------------------
   THE SHELL
   One screen. Run a command and it lifts out of the input, flies to the bar
   at the top, and the result prints underneath it. Commands resolve to
   routes, so every view stays a shareable URL and the back button still
   means something.
   --------------------------------------------------------------------------- */
export default function Shell() {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const [draft, setDraft] = useState("");
  const [focused, setFocused] = useState(false);
  const [history, setHistory] = useState([]);
  const [cursor, setCursor] = useState(-1);
  const [error, setError] = useState(null);
  const [accent, setAccent] = useState(0);
  const [resync, setResync] = useState(0);
  const [barDelay, setBarDelay] = useState(0);
  const [ghost, setGhost] = useState(null);
  const [booting, setBooting] = useState(shouldBoot);
  const [guideOpen, setGuideOpen] = useState(false);

  const viewportRef = useRef(null);
  const inputRef = useRef(null);
  const inputWrapRef = useRef(null);
  const commandTextRef = useRef(null);
  const ghostId = useRef(0);

  const uptime = useSessionClock().label;
  const clock = useWallClock();
  const scrollPosition = useScrollPosition(viewportRef, [pathname]);

  /* ---- the screen repainting between results ----
     Counted rather than flagged, because the first visit is an arrival and
     not a result: landing on a page should not look like a command was run
     on your behalf. Every route change after that gets the repaint, whether
     it came from the input, a chip or a link in the output. */
  const routeCount = useRef(0);
  const [repaint, setRepaint] = useState(0);
  useEffect(() => {
    routeCount.current += 1;
    if (routeCount.current > 1) setRepaint((n) => n + 1);
  }, [pathname]);

  const command = commandForPath(pathname);
  const { shown, done } = useTypewriter(command, { cps: 68, delay: barDelay });

  /* The result starts at the top every time, which is the whole point of
     pinning the command above it. */
  useEffect(() => {
    if (viewportRef.current) viewportRef.current.scrollTop = 0;
    setError(null);
  }, [pathname]);

  /* The accent, written to the root and then to each band on its own clock.
     The bands used to be left to inherit it and transition the inherited
     value, which does not work: a transition needs the element's own
     computed value to change, and an inherited custom property arriving
     from an ancestor did not reliably start one. The symptom was a band
     stuck a whole theme behind, so `main` would still be showing azure
     while the root had already moved to violet, and it only caught up on
     the next press.

     Giving every band its own declaration removes the ambiguity. Each one
     is set at its --accent-delay, which is where the sweep line will be
     when it reaches that band, and the short CSS transition then runs
     between two values the element actually holds. */
  useEffect(() => {
    const hex = ACCENTS[accent].hex;
    /* The root first, so the sweep line and anything outside a band are
       already the new colour while the page behind them is still turning. */
    document.documentElement.style.setProperty("--color-accent", hex);

    const reduced = prefersReducedMotion();
    const timers = [];

    document.querySelectorAll("[data-accent-band]").forEach((band) => {
      const delay = reduced
        ? 0
        : parseFloat(band.style.getPropertyValue("--accent-delay")) || 0;

      if (!delay) {
        band.style.setProperty("--color-accent", hex);
        return;
      }
      timers.push(
        window.setTimeout(() => band.style.setProperty("--color-accent", hex), delay)
      );
    });

    return () => timers.forEach(window.clearTimeout);
  }, [accent]);

  /* The guide no longer opens itself. A first time visitor used to meet a
     four panel modal over a dimmed page before seeing any of the work, and
     the interface it was explaining is already on screen: every command is
     a labelled button along the bottom, and the entry screen lists them all
     with a line of prose each. The tour is now opt in, through the `guide`
     button, the `guide` command, or `?`. */

  /* ---- the flight ----
     Measure where the text is now and where it is going, then move it with
     one transform. Nothing reflows, and under reduced motion it never runs:
     the command simply appears in the bar. */
  const flyToTop = useCallback((text, sourceEl) => {
    if (prefersReducedMotion()) return false;
    const from = (sourceEl || inputWrapRef.current)?.getBoundingClientRect();
    const to = commandTextRef.current?.getBoundingClientRect();
    if (!from || !to) return false;

    const id = ghostId.current + 1;
    ghostId.current = id;

    setGhost({
      id,
      text,
      x: from.left,
      y: from.top,
      dx: Math.round(to.left - from.left),
      dy: Math.round(to.top - from.top),
      moving: false,
    });

    requestAnimationFrame(() =>
      requestAnimationFrame(() =>
        setGhost((g) => (g && g.id === id ? { ...g, moving: true } : g))
      )
    );
    window.setTimeout(
      () => setGhost((g) => (g && g.id === id ? null : g)),
      FLIGHT_MS + 180
    );
    return true;
  }, []);

  const run = useCallback(
    (raw, sourceEl) => {
      const text = String(raw || "").trim();
      if (!text) return;

      setHistory((h) => [text, ...h]);
      setCursor(-1);
      setDraft("");

      const result = resolveCommand(text);

      if (result.kind === "action") {
        setError(null);
        if (result.action === "theme") {
          setAccent((i) => (i + 1) % ACCENTS.length);
          /* Counts the changes rather than tracking a boolean, so holding
             `theme` down restarts the sweep instead of doing nothing while
             one is still running: the key below changes every time. */
          setResync((n) => n + 1);
        }
        if (result.action === "guide") setGuideOpen(true);
        return;
      }
      if (result.kind === "route") {
        setError(null);
        const flew = flyToTop(result.command, sourceEl);
        setBarDelay(flew ? BAR_DELAY : 0);
        navigate(result.to);
        return;
      }
      setError({ message: result.message, hint: result.hint });
    },
    [navigate, flyToTop]
  );

  /* ---- alt+1..4 ----
     Bound on the window rather than the input, because the point of a
     workspace key is that it works wherever you are: reading a case study,
     halfway down the stack table, or with nothing focused at all. Alt is
     free in a browser in a way Ctrl and Super are not, and the binding is
     printed in the status strip so it is discoverable rather than folklore.

     Any modifier beyond Alt is left alone: alt+shift+1 and alt+ctrl+1 are
     the visitor's own, not ours. */
  useEffect(() => {
    const onWindowKey = (event) => {
      if (!event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const slot = WORKSPACES.find((w) => String(w.n) === event.key);
      if (!slot) return;
      event.preventDefault();
      navigate(slot.to);
      setBarDelay(0);
    };
    window.addEventListener("keydown", onWindowKey);
    return () => window.removeEventListener("keydown", onWindowKey);
  }, [navigate]);

  const onKeyDown = (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      run(draft);
      return;
    }
    if (event.key === "Tab") {
      const filled = complete(draft);
      if (filled) {
        event.preventDefault();
        setDraft(filled);
      }
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      if (!history.length) return;
      const next = Math.min(cursor + 1, history.length - 1);
      setCursor(next);
      setDraft(history[next]);
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      const next = cursor - 1;
      setCursor(next);
      setDraft(next >= 0 ? history[next] : "");
    }
  };

  return (
    <>
        {/* The thing the terminal is running on. Fixed, inert, and behind
            everything: it exists so the glass above it has something to be
            glass over.

            The boot log already ends on "Reached target Graphical
            Interface", which until now was a line about nothing. It is the
            handoff: while the log is still printing there is no desktop, and
            when it finishes the wallpaper fades up under the windows as they
            settle in. The one state the log was describing now exists. */}
        {booting ? null : <Desktop />}

        <div
          data-shell="true"
          className="relative z-10 flex h-[100dvh] flex-col overflow-hidden"
        >
      {/* The windows sit in a padded column so the wallpaper shows as a gap
          around them, the way a tiling manager leaves one. The status strip
          below is deliberately outside it: a bottom bar runs edge to edge. */}
      <div className={`${SHELL_WIDTH} flex min-h-0 flex-1 flex-col gap-200 p-200 md:p-300`}>

      {/* ---------- the bar ----------
          Each band below carries its own --accent-delay. `theme` writes one
          variable on the root, and because it is a registered colour the
          bands interpolate it on their own schedule, so the new accent
          travels down the screen in reading order instead of the whole page
          flipping in a single frame. */}
      <header
        data-accent-band
        style={{ "--accent-delay": "0ms", "--accent-dur": "120ms" }}
        className="window window-in glass-bar shrink-0 rounded-lg border border-line"
      >
        {/* Three columns, so the window title sits in the true centre of the
            bar rather than wherever the two groups beside it happen to end.
            The row sets no vertical padding of its own: each control carries
            it, so the thing you tap is the whole height of the bar rather
            than the glyph inside it. */}
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-200 px-200">
          <div className="flex min-w-0 items-center gap-100">
            <nav aria-label="Workspaces" className="flex items-center gap-50">
              {WORKSPACES.map((w) => {
                const here = pathname === w.to;
                return (
                  <Link
                    key={w.n}
                    to={w.to}
                    aria-label={`Workspace ${w.n}, ${w.label}`}
                    aria-current={here ? "page" : undefined}
                    title={`alt+${w.n} · ${w.label}`}
                    className={
                      "ws-pill flex min-w-[26px] items-center justify-center rounded-md " +
                      "px-75 py-50 font-mono caption-3 " +
                      (here
                        ? "bg-accent text-canvas"
                        : "border border-line text-ink-dim hover:border-line-strong hover:text-ink")
                    }
                  >
                    {w.n}
                  </Link>
                );
              })}
            </nav>

            {/* shrink-0, because this is the way back to the entry screen
                and at 390px the grid was happy to collapse it to nothing
                between the pills and the clock. */}
            <Link
              to="/"
              className="shrink-0 py-100 font-mono caption-4 text-ink transition duration-300 ease-base hover:text-accent"
            >
              <span aria-hidden="true" className="text-accent">
                ~/
              </span>
              harish
            </Link>
          </div>

          {/* The window title, in the form an X11 terminal actually sets it.
              The strip along the bottom says where you are in shell terms;
              this says what the window is, which is not the same sentence. */}
          <span className="hidden truncate font-mono caption-5 text-ink-muted lg:block">
            guest@{person.host}: {pathLabel(pathname)}
          </span>

          {/* The modules. A bar on a real desktop carries what the machine is
              doing, so these are read from the same data the rail reads
              rather than being decoration with numbers on it. */}
          <span className="flex items-center justify-self-end gap-100">
            <span className="hidden font-mono caption-5 text-ink-dim md:inline">
              {github.publicRepos} repos
            </span>
            <span className="hidden font-mono caption-5 text-accent md:inline">
              {ACCENTS[accent].name}
            </span>
            <span className="font-mono caption-5 text-ink-dim">{clock}</span>
            <Link
              to="/privacy"
              className="hidden px-75 py-100 font-mono caption-5 text-ink-dim transition duration-300 ease-base hover:text-accent sm:inline-block"
            >
              privacy
            </Link>
            <Link
              to="/terms"
              className="hidden px-75 py-100 font-mono caption-5 text-ink-dim transition duration-300 ease-base hover:text-accent sm:inline-block"
            >
              terms
            </Link>
            <a
              href={person.github}
              target="_blank"
              rel="noreferrer noopener"
              aria-label="Harish Narote on GitHub, opens in a new tab"
              className="flex items-center px-75 py-100 text-ink-dim transition duration-300 ease-base hover:text-accent"
            >
              <GithubLogo size={16} weight="fill" aria-hidden="true" />
            </a>
          </span>
        </div>
      </header>

      {/* ---------- command, result, and the status rail ---------- */}
      <div className="flex min-h-0 flex-1 gap-200">
        {/* The terminal is a window on the desktop rather than the page
            itself. It is the one holding keys, so it takes the accent on its
            border the way a tiling manager marks the focused client. */}
        <div
          data-terminal="true"
          data-focus="true"
          className="window window-in glass flex min-w-0 flex-1 flex-col overflow-hidden rounded-xl border border-line"
        >
          {/* The title bar. The three dots moved here from the page header,
              which is where they belonged: they are a window's controls, and
              until now they were sitting on a bar that was not a window. */}
          <div className="flex shrink-0 items-center gap-100 border-b border-line-soft px-200 py-50">
            <span className="flex gap-50" aria-hidden="true">
              <span className="size-[10px] rounded-full bg-accent" />
              <span className="size-[10px] rounded-full bg-line-strong" />
              <span className="size-[10px] rounded-full bg-line-strong" />
            </span>
            <span className="truncate font-mono caption-5 text-ink-dim">
              {pathLabel(pathname)} — zsh
            </span>
            <span className="ml-auto font-mono caption-5 text-accent">[1]</span>
          </div>

          <div
            id="command-bar"
            data-accent-band
            style={{ "--accent-delay": "70ms", "--accent-dur": "430ms" }}
            className="shrink-0 border-b border-line"
          >
            <p className="flex flex-wrap items-baseline gap-75 px-200 py-100 font-mono body-6 md:px-300">
              <Prompt />
              <span ref={commandTextRef} className="inline-block min-h-[20px] text-ink">
                {shown}
                {done ? null : <span className="type-caret" aria-hidden="true" />}
              </span>
            </p>
          </div>

          {/* The repaint covers the result and nothing else. The command
              pinned above it has to stay readable while the pane below is
              being redrawn, which is the whole point of pinning it. */}
          <div
            data-accent-band
            style={{ "--accent-delay": "110ms", "--accent-dur": "420ms" }}
            className="relative flex min-h-0 flex-1 flex-col"
          >
            {/* The reading pane. Deliberately the least transparent surface
                on the page: this is where the case studies are, and a
                wallpaper behind running text is a contrast cost paid on
                every line of it. What comes through here is texture. */}
            <main
              id="main"
              ref={viewportRef}
              className="glass-deep term-scroll min-h-0 flex-1 overflow-y-auto"
            >
              <Outlet />
            </main>

            {repaint > 0 ? (
              <span key={repaint} aria-hidden="true" data-wipe="true" className="screen-wipe" />
            ) : null}
          </div>

          {/* Nothing here moves focus when a command lands, because the
              input has to keep it for the next one. Without this the
              result prints in silence for anyone not watching it. Kept out
              of the error's own role="status" so the two never collide. */}
          <p aria-live="polite" className="sr-only">
            {booting ? "" : announceForPath(pathname)}
          </p>
        </div>

        <StatusRail uptime={uptime} accentName={ACCENTS[accent].name} history={history} />
      </div>

      {/* ---------- the input ----------
          A window of its own now, floating clear of the terminal with the
          wallpaper in the gap between them, rather than a band welded to the
          bottom of the page. */}
      <div
        data-accent-band
        style={{ "--accent-delay": "520ms", "--accent-dur": "110ms" }}
        className="window window-in glass-bar shrink-0 rounded-lg border border-line"
      >
        {error?.message ? (
          <p
            role="status"
            className="flex flex-wrap items-baseline gap-100 px-200 pt-100 font-mono body-6 text-danger md:px-300"
          >
            {error.message}
            {error.hint ? <span className="text-ink-dim">{error.hint}</span> : null}
          </p>
        ) : null}

        <div className="flex items-center gap-100 px-200 py-75 md:px-300">
          <Prompt />
          <label htmlFor="shell-input" className="sr-only">
            Type a command, then press Enter
          </label>

          {/* The block caret. Monospace means one character is exactly 1ch, so
              the block can sit at the cursor without measuring anything. */}
          <span
            ref={inputWrapRef}
            className="relative flex min-w-0 flex-1 items-center font-mono body-6"
          >
            <input
              id="shell-input"
              ref={inputRef}
              type="text"
              value={draft}
              autoComplete="off"
              spellCheck="false"
              placeholder={focused ? "" : "type help and press Enter"}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={onKeyDown}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              className="w-full min-w-0 bg-transparent py-75 font-mono body-6 text-ink caret-transparent placeholder:text-ink-dim focus:outline-none"
            />
            {focused && draft.length <= 44 ? (
              <span
                aria-hidden="true"
                className="caret-block pointer-events-none absolute top-1/2 h-[17px] w-[8px] -translate-y-1/2 bg-accent"
                style={{ left: `${draft.length}ch` }}
              />
            ) : null}
          </span>

          <button
            type="button"
            onClick={(e) => run(draft, e.currentTarget)}
            aria-label="Run command"
            className={
              "flex shrink-0 items-center gap-50 rounded-lg border border-line bg-surface-2 " +
              "px-100 py-75 button-sm font-mono text-ink-muted " +
              "transition duration-300 ease-base hover:border-line-strong hover:text-ink " +
              "active:scale-[0.98] active:duration-200"
            }
          >
            run
            <ArrowElbowDownLeft size={13} weight="bold" aria-hidden="true" />
          </button>
        </div>

        <div className="rail-scroll flex gap-75 overflow-x-auto px-200 pb-100 md:px-300">
          {SUGGESTED.map((cmd) => (
            <button
              key={cmd}
              type="button"
              onClick={(e) => {
                run(cmd, e.currentTarget);
                inputRef.current?.focus();
              }}
              className={
                /* On a phone this rail is the navigation, because nobody
                   types `timeline` on a touch keyboard. At 26px tall it
                   was a link pretending to be a button. Full size below
                   md, unchanged on a pointer. */
                "flex min-h-[44px] shrink-0 items-center rounded-full border border-line " +
                "bg-canvas px-200 button-xsm font-mono text-ink-muted md:min-h-0 md:px-100 md:py-50 " +
                "transition duration-300 ease-base hover:border-line-strong hover:text-ink " +
                "active:scale-[0.98] active:duration-200"
              }
            >
              {cmd}
            </button>
          ))}
        </div>
      </div>

      </div>

      {/* ---------- status strip ----------
          Outside the padded column on purpose. The windows float with the
          wallpaper showing around them; a bottom bar runs edge to edge, and
          one that stopped short of the corners would read as a fourth
          floating window rather than as the strip under all of them.

          The clock moved up to the bar, where a desktop keeps it. What is
          left here is what the terminal itself knows: where you are, what it
          takes, how far down the result you have got. */}
      <div
        id="status-strip"
        data-accent-band
        style={{ "--accent-delay": "600ms", "--accent-dur": "80ms" }}
        className="glass-bar shrink-0 border-t border-line-soft"
      >
        <div
          className={`${SHELL_WIDTH} flex items-center gap-300 px-200 py-50 font-mono caption-5 md:px-300`}
        >
          <span className="text-accent">{pathLabel(pathname)}</span>
          <span className="hidden text-ink-dim lg:inline">{KEY_HINTS}</span>
          <span className="ml-auto flex items-center gap-200 text-ink-dim">
            {/* Only present while there is something to say. An indicator
                that reads "end" against a result that fits the window is
                furniture, and the strip has no room for furniture. */}
            {scrollPosition ? (
              <span className="whitespace-pre text-accent">{scrollPosition}</span>
            ) : null}
            <span>{history.length} run</span>
            <span>{uptime}</span>
          </span>
        </div>
      </div>
        </div>

      {/* ---------- the re-sync sweep ----------
          `theme` writes one colour on the root and the bands interpolate it
          on a stagger, but a 420ms fade across thin monospace text is not
          something an eye reads as movement: it reads as a page that was
          always that colour. This is the line that makes it legible. It
          crosses the whole shell once, and each band is timed to turn as it
          passes, so the sweep looks like it is carrying the colour rather
          than running next to it.

          Keyed on the count so a second `theme` restarts the pass. Fixed
          and inert, so it never affects layout or takes a click. */}
      {resync > 0 ? (
        <span key={resync} aria-hidden="true" className="theme-sweep" />
      ) : null}

      {/* ---------- the command in flight ---------- */}
      {ghost ? (
        <span
          aria-hidden="true"
          data-ghost="true"
          className="pointer-events-none fixed z-50 whitespace-pre font-mono body-6 text-accent"
          style={{
            left: ghost.x,
            top: ghost.y,
            transform: ghost.moving
              ? `translate3d(${ghost.dx}px, ${ghost.dy}px, 0)`
              : "translate3d(0, 0, 0)",
            opacity: ghost.moving ? 0 : 1,
            transition:
              `transform ${FLIGHT_MS}ms var(--ease-base), ` +
              `opacity 200ms var(--ease-base) ${FLIGHT_FADE_DELAY}ms`,
          }}
        >
          {ghost.text}
        </span>
      ) : null}

      {/* ---------- the boot log, once per session ---------- */}
      {booting ? <BootSequence onDone={() => setBooting(false)} /> : null}

      {/* ---------- the guide, once ever ---------- */}
      {guideOpen ? <Guide onClose={() => setGuideOpen(false)} /> : null}
    </>
  );
}
