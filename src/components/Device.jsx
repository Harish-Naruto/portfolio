import { Link, useLocation } from "react-router-dom";
import { Question, House, Keyboard } from "@phosphor-icons/react";

/* The labels down the right edge of the housing, the way a Pip-Boy repeats
   its sections beside the screen. Each one is a real destination. */
const SECTIONS = [
  { label: "HELP", to: "/help" },
  { label: "WORK", to: "/work" },
  { label: "ABOUT", to: "/about" },
  { label: "STACK", to: "/stack" },
  { label: "FAQ", to: "/faq" },
  { label: "MAIL", to: "/contact" },
];

const KEYS = [
  ["↵", "run"],
  ["⇥", "complete"],
  ["↑ ↓", "history"],
  ["?", "guide"],
];

/* ---------------------------------------------------------------------------
   DEVICE
   The housing the screen is set into. On a desktop it is a console: bezel,
   section labels down the right edge, a legend of keys along the bottom. On a
   phone it is a pocket terminal: a speaker grille above the screen and three
   soft keys below it.

   The CRT layers live on the screen element, so turning them off with the
   `crt` command leaves the housing intact.
   --------------------------------------------------------------------------- */
export default function Device({ children, crt = true, onGuide, onFocusInput }) {
  const { pathname } = useLocation();

  return (
    <div className="flex h-[100dvh] w-full flex-col bg-shell">
      {/* ---------- speaker grille, phone only ---------- */}
      <div className="flex shrink-0 items-center gap-100 px-200 py-75 lg:hidden">
        <span className="flex gap-25" aria-hidden="true">
          {Array.from({ length: 7 }).map((_, i) => (
            // eslint-disable-next-line react/no-array-index-key
            <span key={i} className="h-[3px] w-[10px] rounded-full bg-line-strong" />
          ))}
        </span>
        <span className="font-mono caption-5 text-ink-dim">harish.dev</span>
        <span className="ml-auto size-[7px] rounded-full bg-good" aria-hidden="true" />
      </div>

      <div className="flex min-h-0 flex-1 gap-200 px-100 pb-100 lg:px-300 lg:pt-300">
        {/* ---------- the tube ---------- */}
        <div
          data-crt={crt ? "on" : "off"}
          className={
            "relative min-w-0 flex-1 overflow-hidden rounded-xl border border-line-strong " +
            "bg-canvas shadow-[inset_0_0_60px_rgba(0,0,0,0.55)] lg:rounded-2xl " +
            (crt ? "crt crt-glow" : "")
          }
        >
          {children}
        </div>

        {/* ---------- section labels, desktop ---------- */}
        <nav
          aria-label="Sections"
          className="hidden w-[92px] shrink-0 flex-col gap-25 lg:flex"
        >
          {SECTIONS.map((section) => {
            const on = pathname === section.to;
            return (
              <Link
                key={section.to}
                to={section.to}
                aria-current={on ? "page" : undefined}
                className={
                  "rounded-md px-100 py-75 text-right font-mono caption-3 tracking-[0.14em] " +
                  "transition duration-300 ease-base " +
                  (on ? "bg-surface-2 text-accent" : "text-ink-dim hover:text-ink")
                }
              >
                {section.label}
              </Link>
            );
          })}

          {/* decorative console furniture */}
          <div className="mt-auto flex flex-col items-end gap-100" aria-hidden="true">
            <span className="relative block size-[52px] rounded-full border border-line-strong bg-surface-2">
              <span className="absolute left-1/2 top-100 h-[14px] w-[2px] -translate-x-1/2 rounded-full bg-accent" />
            </span>
            <span className="flex gap-25">
              <span className="size-[6px] rounded-full bg-good" />
              <span className="size-[6px] rounded-full bg-line-strong" />
              <span className="size-[6px] rounded-full bg-line-strong" />
            </span>
          </div>
        </nav>
      </div>

      {/* ---------- key legend, desktop ---------- */}
      <div className="hidden shrink-0 items-center gap-300 px-300 py-100 lg:flex">
        {KEYS.map(([key, action]) => (
          <span key={action} className="flex items-center gap-75">
            <kbd className="rounded border border-line-strong bg-surface-2 px-50 py-25 font-mono caption-5 text-ink">
              {key}
            </kbd>
            <span className="font-mono caption-5 uppercase tracking-[0.14em] text-ink-dim">
              {action}
            </span>
          </span>
        ))}
        <button
          type="button"
          onClick={onGuide}
          className="ml-auto flex items-center gap-50 rounded-md border border-line-strong bg-surface-2 px-100 py-50 font-mono caption-4 text-ink-muted transition duration-300 ease-base hover:text-accent active:scale-[0.98] active:duration-200"
        >
          <Question size={13} weight="bold" aria-hidden="true" />
          how this works
        </button>
      </div>

      {/* ---------- soft keys, phone ---------- */}
      <div className="flex shrink-0 items-stretch gap-100 px-100 pb-100 pt-50 lg:hidden">
        <Link
          to="/"
          aria-label="Home"
          className="flex flex-1 items-center justify-center rounded-lg border border-line-strong bg-surface-2 py-100 text-ink-muted transition duration-300 ease-base active:scale-[0.98] active:duration-200"
        >
          <House size={16} weight="bold" aria-hidden="true" />
        </Link>
        <button
          type="button"
          onClick={onFocusInput}
          aria-label="Type a command"
          className="flex flex-[2] items-center justify-center gap-75 rounded-lg border border-line-strong bg-surface-2 py-100 font-mono caption-3 uppercase tracking-[0.14em] text-ink-muted transition duration-300 ease-base active:scale-[0.98] active:duration-200"
        >
          <Keyboard size={16} weight="bold" aria-hidden="true" />
          command
        </button>
        <button
          type="button"
          onClick={onGuide}
          aria-label="How this works"
          className="flex flex-1 items-center justify-center rounded-lg border border-line-strong bg-surface-2 py-100 text-ink-muted transition duration-300 ease-base active:scale-[0.98] active:duration-200"
        >
          <Question size={16} weight="bold" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
