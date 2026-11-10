import { useCallback, useEffect, useRef, useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { ArrowElbowDownLeft } from "@phosphor-icons/react";
import { person, projects } from "../data/site";
import {
  announceForPath,
  commandForPath,
  complete,
  resolveCommand,
  SUGGESTED,
} from "../lib/commands";
import { useTypewriter, prefersReducedMotion } from "../hooks/useTyped";
import StatusRail, { useSessionClock } from "./StatusRail";
import BootSequence, { shouldBoot } from "./BootSequence";
import Desktop from "./Desktop";
import Guide from "./Guide";
import Notifications from "./Notifications";
import Scratchpad from "./Scratchpad";
import Waybar from "./Waybar";
import { readStatic, readNetwork, watchBattery } from "../lib/machine";
import github from "../data/github.json";

/* Shown in the status strip. The terminal teaches its own keyboard rather
   than putting a legend on a drawn machine around it. */
const KEY_HINTS = "↵ run · ⇥ complete · ↑↓ history · alt+w window · alt+` scratchpad";

/* The terminal plus the three panes in the rail. Alt+W cycles this range. */
const WINDOW_COUNT = 4;

/* How much of it is kept. zsh defaults to a thousand lines; the rail shows
   four and the up arrow walks the rest, so this is about what is worth
   carrying rather than what is worth showing. */
const HISTORY_KEY = "harish.history";
const HISTORY_MAX = 40;

function readHistory() {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    /* Anything could be in local storage, including something another tab or
       an older version of this site wrote. Take it only if it is a list of
       strings, and take nothing from it otherwise. */
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((entry) => typeof entry === "string").slice(0, HISTORY_MAX);
  } catch {
    /* private mode, or storage disabled: the session simply starts empty */
    return [];
  }
}

function writeHistory(entries) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(HISTORY_KEY, JSON.stringify(entries.slice(0, HISTORY_MAX)));
  } catch {
    /* quota or private mode: losing the history is not worth an error */
  }
}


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

/* `compact` drops the user and host below sm, leaving just the tail. A zsh
   prompt does the same thing in a narrow pane, and here it is not cosmetic:
   on a 390px screen "guest@harish.dev ~ $" ate 34px of the only text field
   on the page, leaving about 75px to type a command into. The full prompt is
   still printed above every result, so nothing about where you are is lost. */
export function Prompt({ tail = "~ $", muted = false, compact = false }) {
  return (
    <span className="whitespace-pre" aria-hidden="true">
      <span className={`${compact ? "hidden sm:inline" : ""} ${muted ? "text-ink-dim" : "text-good"}`}>
        guest@
      </span>
      <span className={`${compact ? "hidden sm:inline" : ""} ${muted ? "text-ink-dim" : "text-accent"}`}>
        {person.host}
      </span>
      {/* The space belongs to the host, not to the tail. Hanging it off the
          tail printed "guest@harish.dev~ $" the moment the host came back at
          sm, because the tail cannot know whether anything precedes it. */}
      <span className={compact ? "hidden sm:inline" : ""}> </span>
      <span className="text-ink-dim">{tail}</span>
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
  /* ---- ~/.zsh_history ----
     The history pane used to say "nothing yet" to everyone, forever, because
     it started empty on every load. A real shell does not: zsh writes what
     you ran to a file and reads it back next time, which is why opening a
     terminal on a machine you use shows a machine you have used.

     Seeding it with invented commands was the obvious shortcut and is the
     wrong one. Every number on this site is real, and three commands a
     visitor never typed would be the only thing on the page that was not.
     This persists what they actually ran instead, which is the honest
     version of the same idea and the thing zsh is really doing. */
  const [history, setHistory] = useState(readHistory);

  useEffect(() => {
    writeHistory(history);
  }, [history]);
  const [cursor, setCursor] = useState(-1);
  const [error, setError] = useState(null);
  const [accent, setAccent] = useState(0);
  const [resync, setResync] = useState(0);
  const [barDelay, setBarDelay] = useState(0);
  const [ghost, setGhost] = useState(null);
  const [booting, setBooting] = useState(shouldBoot);
  const [guideOpen, setGuideOpen] = useState(false);

  /* ---- the desktop session ---- */
  const [notices, setNotices] = useState([]);
  const [focusWin, setFocusWin] = useState(1);
  const [powered, setPowered] = useState(true);
  const [scratchOpen, setScratchOpen] = useState(false);
  /* Bumped whenever the wallpaper should be stirred: a command run, a theme
     change. Life settles on its own, but a field that reseeds when you act
     makes the desktop feel attached to what you are doing. */
  const [stir, setStir] = useState(0);
  const noticeId = useRef(0);

  /* ---- what the visitor is sitting at ----
     Read once on mount, because none of it changes while the page is open,
     and left as an empty object on the server where navigator is not there. */
  const [machine] = useState(readStatic);
  const [network, setNetwork] = useState(readNetwork);
  const [battery, setBattery] = useState(null);

  const viewportRef = useRef(null);
  const inputRef = useRef(null);
  const inputWrapRef = useRef(null);
  const commandTextRef = useRef(null);
  const ghostId = useRef(0);

  const uptime = useSessionClock().label;
  const clock = useWallClock();
  const scrollPosition = useScrollPosition(viewportRef, [pathname]);

  /* ---- dunst ----
     Held here rather than in a context, because the shell is the only thing
     that raises one and the list is never more than a few entries. */
  const notify = useCallback((title, body) => {
    noticeId.current += 1;
    const id = noticeId.current;
    setNotices((list) => [...list, { id, title, body }].slice(-3));
  }, []);

  const dismiss = useCallback((id) => {
    setNotices((list) => list.filter((n) => n.id !== id));
  }, []);

  /* The battery and the connection are the two readings that change while
     the page is open, so both are subscribed rather than sampled once.

     The warning fires on the crossing, not on the level, so a visitor who
     arrives already at 9% is not greeted by it: a notification about a
     state that was true before you got here is an interruption, not news.
     `warned` latches so it cannot repeat as the level wobbles across the
     line, and unlatches on a charger, which is the event that makes the
     warning worth giving again. */
  const batteryWarned = useRef(false);

  useEffect(
    () =>
      watchBattery((next) => {
        setBattery((prev) => {
          if (next && next.charging) batteryWarned.current = false;
          const crossed =
            next && prev && !next.charging && prev.percent > 15 && next.percent <= 15;
          if (crossed && !batteryWarned.current) {
            batteryWarned.current = true;
            notify("battery low", `${next.percent}% and not charging`);
          }
          return next;
        });
      }),
    [notify]
  );

  useEffect(() => {
    const sync = () => setNetwork(readNetwork());
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    const c = navigator.connection;
    c?.addEventListener?.("change", sync);
    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
      c?.removeEventListener?.("change", sync);
    };
  }, []);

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

      /* Every command stirs the wallpaper. Life goes on by itself, but a
         field that turns over when you act makes the desktop feel attached
         to the session rather than playing beside it. */
      setStir((n) => n + 1);

      if (result.kind === "action") {
        setError(null);
        if (result.action === "theme") {
          const next = (accent + 1) % ACCENTS.length;
          setAccent(next);
          /* Counts the changes rather than tracking a boolean, so holding
             `theme` down restarts the sweep instead of doing nothing while
             one is still running: the key below changes every time. */
          setResync((n) => n + 1);
          /* `theme` changes six things at once and used to say nothing about
             any of them. The accent has a name; this is where it gets said. */
          notify("theme", `${ACCENTS[next].name} · wallpaper and accent`);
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
      notify(result.message, result.hint);
    },
    [navigate, flyToTop, accent, notify]
  );

  /* ---- the bindings ----
     Both on the window rather than the input, because the point of them is
     that they work wherever you are: reading a case study, halfway down the
     stack table, or with nothing focused at all. Alt is free in a browser in
     a way Ctrl and Super are not, and both are printed in the status strip
     so neither is folklore.

     Alt+Tab is deliberately not among them. It belongs to the window
     switcher of the machine the visitor is actually sitting at, and a page
     that tried to take it would either fail silently or, worse, succeed.

     Workspaces are gone entirely. Numbering four of the pages as desktops
     described a thing the interface did not have: there was one screen, the
     numbers were a second name for four buttons already on the bar along the
     bottom, and alt+1..4 was a shortcut to pages a visitor reaches by
     typing. What is left are the two bindings that act on real objects. */
  useEffect(() => {
    const onWindowKey = (event) => {
      if (!event.altKey || event.ctrlKey || event.metaKey) return;

      /* alt+w cycles the focused window, alt+shift+w goes back. */
      if (event.key === "w" || event.key === "W") {
        event.preventDefault();
        setFocusWin((n) => {
          const next = event.shiftKey ? n - 1 : n + 1;
          return next > WINDOW_COUNT ? 1 : next < 1 ? WINDOW_COUNT : next;
        });
        return;
      }

      /* alt+` drops the scratchpad. */
      if (event.key === "`" || event.code === "Backquote") {
        event.preventDefault();
        setScratchOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onWindowKey);
    return () => window.removeEventListener("keydown", onWindowKey);
  }, []);

  /* Focus follows the cycle. Moving the border without moving the keyboard
     leaves a sighted visitor looking at one window while typing into
     another, so the real focus goes with it. */
  useEffect(() => {
    if (focusWin === 1) {
      inputRef.current?.focus();
      return;
    }
    const pane = document.querySelector(`[data-win="${focusWin}"]`);
    pane?.focus();
    notify(`window ${focusWin}`, pane?.getAttribute("aria-label") || "");
  }, [focusWin, notify]);

  /* ---- the power menu ---- */
  const onPower = useCallback(
    (action) => {
      if (action === "logout") {
        try {
          window.sessionStorage.removeItem("harish.booted");
        } catch {
          /* private mode: the boot replays anyway */
        }
        setBooting(true);
        navigate("/");
        return;
      }
      if (action === "reboot") {
        window.location.reload();
        return;
      }
      setPowered(false);
    },
    [navigate]
  );

  /* Anything at all brings the screen back. Bound only while it is off, so
     this costs nothing the rest of the time. */
  useEffect(() => {
    if (powered) return undefined;
    const wake = () => setPowered(true);
    window.addEventListener("keydown", wake);
    window.addEventListener("pointerdown", wake);
    return () => {
      window.removeEventListener("keydown", wake);
      window.removeEventListener("pointerdown", wake);
    };
  }, [powered]);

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
        {booting ? null : <Desktop skin={ACCENTS[accent].name} generation={stir} />}

        <div
          data-shell="true"
          className="relative z-10 flex h-[100dvh] flex-col overflow-hidden"
        >
      {/* The windows sit in a padded column so the wallpaper shows as a gap
          around them, the way a tiling manager leaves one. The status strip
          below is deliberately outside it: a bottom bar runs edge to edge. */}
      <div className={`${SHELL_WIDTH} flex min-h-0 flex-1 flex-col gap-200 p-200 md:p-300`}>

      {/* ---------- the bar ----------
          Carries its own --accent-delay. `theme` writes one variable on the
          root, and because it is a registered colour each band interpolates
          it on its own schedule, so the new accent travels down the screen
          in reading order instead of the page flipping in a single frame. */}
      <Waybar
        person={person}
        github={github}
        title={pathLabel(pathname)}
        accentName={ACCENTS[accent].name}
        clock={clock}
        machine={machine}
        network={network}
        battery={battery}
        onPower={onPower}
        /* The palette module runs the same command the input runs, rather
           than reaching for setAccent itself: one path through `theme`
           means the sweep, the notification, the wallpaper stir and the
           history entry all happen whichever way it was asked for. */
        onCycleTheme={() => run("theme")}
        onShowLoad={() => setFocusWin(3)}
      />

      {/* ---------- command, result, and the status rail ---------- */}
      <div className="flex min-h-0 flex-1 gap-200">
        {/* The terminal is a window on the desktop rather than the page
            itself. It is the one holding keys, so it takes the accent on its
            border the way a tiling manager marks the focused client. */}
        <div
          data-terminal="true"
          data-focus={focusWin === 1}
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
              /* tabIndex 0, and it is not decoration. This element scrolls,
                 and on pages whose output contains nothing focusable at all
                 (the faq at both sizes, the timeline on a phone) a keyboard
                 visitor had no way to reach the scrollbar: Tab found nothing
                 inside, so the arrow keys had nothing to scroll. Making the
                 region itself focusable is the documented fix, and it needs
                 a name, because a focusable region announcing nothing is a
                 stop on the tab order that explains nothing.

                 The focus ring is suppressed here specifically. Landing on
                 the whole output pane draws a two pixel accent rectangle
                 around two thirds of the screen, which reads as an error
                 rather than as a cursor; the scroll position indicator in
                 the status strip is what tells you where you are. */
              tabIndex={0}
              aria-label="Command output"
              className="glass-deep term-scroll min-h-0 flex-1 overflow-y-auto focus:outline-none"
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

        <StatusRail history={history} focusWin={focusWin} onFocusWin={setFocusWin} />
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
          <Prompt compact />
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

      {/* ---------- the scratchpad, on alt+` ---------- */}
      {scratchOpen ? (
        <Scratchpad onRun={(text) => run(text)} onClose={() => setScratchOpen(false)} />
      ) : null}

      {/* ---------- dunst ---------- */}
      <Notifications notices={notices} onDismiss={dismiss} />

      {/* ---------- the screen, off ---------- */}
      {powered ? null : (
        <div className="screen-off">
          <p className="m-0 font-mono caption-4 text-ink-dim">
            press any key
          </p>
        </div>
      )}
    </>
  );
}
