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

const HISTORY_KEY = "harish.history";
const HISTORY_MAX = 40;

function readHistory() {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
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

const ACCENTS = [
  { hex: "#f2a65a", name: "amber" },
  { hex: "#a6e22e", name: "lime" },
  { hex: "#7ee787", name: "phosphor" },
  { hex: "#8ab4ff", name: "azure" },
  { hex: "#b49bf2", name: "violet" },
  { hex: "#ff7eb6", name: "rose" },
];

const SHELL_WIDTH = "mx-auto w-full max-w-[1600px]";

export function Prompt({ tail = "~ $", muted = false, compact = false }) {
  return (
    <span className="whitespace-pre" aria-hidden="true">
      <span className={`${compact ? "hidden sm:inline" : ""} ${muted ? "text-ink-dim" : "text-good"}`}>
        guest@
      </span>
      <span className={`${compact ? "hidden sm:inline" : ""} ${muted ? "text-ink-dim" : "text-accent"}`}>
        {person.host}
      </span>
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

export default function Shell() {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const [draft, setDraft] = useState("");
  const [focused, setFocused] = useState(false);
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
  const [stir, setStir] = useState(0);
  const noticeId = useRef(0);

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

  const notify = useCallback((title, body) => {
    noticeId.current += 1;
    const id = noticeId.current;
    setNotices((list) => [...list, { id, title, body }].slice(-3));
  }, []);

  const dismiss = useCallback((id) => {
    setNotices((list) => list.filter((n) => n.id !== id));
  }, []);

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

      setStir((n) => n + 1);

      if (result.kind === "action") {
        setError(null);
        if (result.action === "theme") {
          const next = (accent + 1) % ACCENTS.length;
          setAccent(next);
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
        {booting ? null : <Desktop skin={ACCENTS[accent].name} generation={stir} />}

        <div
          data-shell="true"
          className="relative z-10 flex h-[100dvh] flex-col overflow-hidden"
        >
      <div className={`${SHELL_WIDTH} flex min-h-0 flex-1 flex-col gap-100 p-100 md:gap-200 md:p-300`}>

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
        onCycleTheme={() => run("theme")}
        onShowLoad={() => setFocusWin(3)}
      />

      {/* ---------- command, result, and the status rail ---------- */}
      <div className="flex min-h-0 flex-1 gap-100 md:gap-200">
        <div
          data-terminal="true"
          data-focus={focusWin === 1}
          className="window window-in glass flex min-w-0 flex-1 flex-col overflow-hidden rounded-xl border border-line"
        >
          <div className="hidden shrink-0 items-center gap-100 border-b border-line-soft px-200 py-50 md:flex">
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
            <p className="flex flex-wrap items-baseline gap-75 px-200 py-50 font-mono body-6 md:px-300 md:py-100">
              <Prompt />
              <span ref={commandTextRef} className="inline-block min-h-[20px] text-ink">
                {shown}
                {done ? null : <span className="type-caret" aria-hidden="true" />}
              </span>
              {scrollPosition ? (
                <span className="ml-auto shrink-0 whitespace-pre font-mono caption-5 text-accent md:hidden">
                  {scrollPosition}
                </span>
              ) : null}
            </p>
          </div>

          <div
            data-accent-band
            style={{ "--accent-delay": "110ms", "--accent-dur": "420ms" }}
            className="relative flex min-h-0 flex-1 flex-col"
          >
            <main
              id="main"
              ref={viewportRef}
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

          <p aria-live="polite" className="sr-only">
            {booting ? "" : announceForPath(pathname)}
          </p>
        </div>

        <StatusRail history={history} focusWin={focusWin} onFocusWin={setFocusWin} />
      </div>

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

        <div className="flex items-center gap-100 px-200 py-50 md:px-300 md:py-75">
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

        <div className="rail-scroll input-rail flex gap-75 overflow-x-auto px-200 pb-75 md:px-300 md:pb-100">
          {SUGGESTED.map((cmd) => (
            <button
              key={cmd}
              type="button"
              onClick={(e) => {
                run(cmd, e.currentTarget);
                inputRef.current?.focus();
              }}
              className={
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

      <div
        id="status-strip"
        data-accent-band
        style={{ "--accent-delay": "600ms", "--accent-dur": "80ms" }}
        className="hidden glass-bar shrink-0 border-t border-line-soft md:block"
      >
        <div
          className={`${SHELL_WIDTH} flex items-center gap-300 px-200 py-50 font-mono caption-5 md:px-300`}
        >
          <span className="text-accent">{pathLabel(pathname)}</span>
          <span className="hidden text-ink-dim lg:inline">{KEY_HINTS}</span>
          <span className="ml-auto flex items-center gap-200 text-ink-dim">
            {scrollPosition ? (
              <span className="whitespace-pre text-accent">{scrollPosition}</span>
            ) : null}
            <span>{history.length} run</span>
            <span>{uptime}</span>
          </span>
        </div>
      </div>
        </div>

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
