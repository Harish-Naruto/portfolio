import { useCallback, useEffect, useRef, useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { ArrowElbowDownLeft, GithubLogo } from "@phosphor-icons/react";
import { person } from "../data/site";
import { commandForPath, complete, resolveCommand, SUGGESTED } from "../lib/commands";
import { useTypewriter } from "../hooks/useTyped";

/* The `theme` ring. Every stop clears 7:1 on the canvas, so no state of the
   interface drops below the contrast floor. */
const ACCENTS = ["#f2a65a", "#6fd3c7", "#b49bf2", "#ffffff"];

export function Prompt({ tail = "~ $", muted = false }) {
  return (
    <span className="whitespace-pre" aria-hidden="true">
      <span className={muted ? "text-ink-dim" : "text-good"}>guest@</span>
      <span className={muted ? "text-ink-dim" : "text-accent"}>{person.host}</span>
      <span className="text-ink-dim"> {tail}</span>
    </span>
  );
}

/* ---------------------------------------------------------------------------
   THE SHELL
   One screen. The command you ran is pinned at the top, typed out character
   by character, and its result prints underneath. Commands resolve to routes,
   so every view stays a shareable URL and the back button still means
   something.
   --------------------------------------------------------------------------- */
export default function Shell() {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const [draft, setDraft] = useState("");
  const [history, setHistory] = useState([]);
  const [cursor, setCursor] = useState(-1);
  const [error, setError] = useState(null);
  const [accent, setAccent] = useState(0);

  const viewportRef = useRef(null);
  const inputRef = useRef(null);

  const command = commandForPath(pathname);
  const { shown, done } = useTypewriter(command, { cps: 68 });

  /* The result starts at the top every time, which is the whole point of
     pinning the command above it. */
  useEffect(() => {
    if (viewportRef.current) viewportRef.current.scrollTop = 0;
    setError(null);
  }, [pathname]);

  useEffect(() => {
    document.documentElement.style.setProperty("--color-accent", ACCENTS[accent]);
  }, [accent]);

  const run = useCallback(
    (raw) => {
      const text = String(raw || "").trim();
      if (!text) return;

      setHistory((h) => [text, ...h]);
      setCursor(-1);
      setDraft("");

      const result = resolveCommand(text);

      if (result.kind === "action" && result.action === "theme") {
        setAccent((i) => (i + 1) % ACCENTS.length);
        setError(null);
        return;
      }
      if (result.kind === "route") {
        setError(null);
        navigate(result.to);
        return;
      }
      setError({ message: result.message, hint: result.hint });
    },
    [navigate]
  );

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
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-canvas">
      {/* ---------- window chrome ---------- */}
      <header className="shrink-0 bg-surface-2">
        <div className="mx-auto flex w-full max-w-page items-center gap-100 px-200 py-75 md:px-300">
        <span className="flex gap-50" aria-hidden="true">
          <span className="size-[10px] rounded-full bg-line-strong" />
          <span className="size-[10px] rounded-full bg-line-strong" />
          <span className="size-[10px] rounded-full bg-line-strong" />
        </span>

        <Link
          to="/"
          className="font-mono caption-4 text-ink transition duration-300 ease-base hover:text-accent"
        >
          <span aria-hidden="true" className="text-accent">
            ~/
          </span>
          harish
        </Link>

        <span className="ml-auto flex items-center gap-200">
          <Link
            to="/privacy"
            className="hidden font-mono caption-5 text-ink-dim transition duration-300 ease-base hover:text-accent sm:inline"
          >
            privacy
          </Link>
          <Link
            to="/terms"
            className="hidden font-mono caption-5 text-ink-dim transition duration-300 ease-base hover:text-accent sm:inline"
          >
            terms
          </Link>
          <a
            href={person.github}
            target="_blank"
            rel="noreferrer noopener"
            aria-label="Harish Narote on GitHub, opens in a new tab"
            className="text-ink-dim transition duration-300 ease-base hover:text-accent"
          >
            <GithubLogo size={16} weight="fill" aria-hidden="true" />
          </a>
        </span>
        </div>
      </header>

      {/* ---------- the command, pinned at the top ---------- */}
      <div className="shrink-0 border-b border-line bg-canvas">
        <p className="mx-auto flex w-full max-w-page flex-wrap items-baseline gap-75 px-200 py-100 font-mono body-6 md:px-300">
          <Prompt />
          <span className="text-ink">
            {shown}
            {done ? null : <span className="type-caret" aria-hidden="true" />}
          </span>
        </p>
      </div>

      {/* ---------- the result ---------- */}
      <main
        id="main"
        ref={viewportRef}
        className="term-scroll min-h-0 flex-1 overflow-y-auto"
      >
        <Outlet />
      </main>

      {/* ---------- the input ---------- */}
      <div className="shrink-0 border-t border-line bg-surface">
        {error?.message ? (
          <p
            role="status"
            className="mx-auto flex w-full max-w-page flex-wrap items-baseline gap-100 px-200 pt-100 font-mono body-6 text-danger md:px-300"
          >
            {error.message}
            {error.hint ? <span className="text-ink-dim">{error.hint}</span> : null}
          </p>
        ) : null}

        <div className="mx-auto flex w-full max-w-page items-center gap-100 px-200 py-75 md:px-300">
          <Prompt />
          <label htmlFor="shell-input" className="sr-only">
            Type a command, then press Enter
          </label>
          <input
            id="shell-input"
            ref={inputRef}
            type="text"
            value={draft}
            autoComplete="off"
            spellCheck="false"
            placeholder="type help and press Enter"
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={onKeyDown}
            className="min-w-0 flex-1 bg-transparent py-75 font-mono body-6 text-ink placeholder:text-ink-dim focus:outline-none"
          />
          <button
            type="button"
            onClick={() => run(draft)}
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

        <div className="term-scroll mx-auto flex w-full max-w-page gap-75 overflow-x-auto px-200 pb-100 md:px-300">
          {SUGGESTED.map((cmd) => (
            <button
              key={cmd}
              type="button"
              onClick={() => {
                run(cmd);
                inputRef.current?.focus();
              }}
              className={
                "shrink-0 rounded-full border border-line bg-canvas px-100 py-50 " +
                "button-xsm font-mono text-ink-muted " +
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
  );
}
