import { useEffect, useRef, useState } from "react";
import { CaretRight } from "@phosphor-icons/react";
import { useTypewriter, prefersReducedMotion } from "../hooks/useTyped";

const STORAGE_KEY = "harish.guided";

export function shouldGuide() {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(STORAGE_KEY) !== "1";
  } catch {
    return true;
  }
}

function markGuided() {
  try {
    window.localStorage.setItem(STORAGE_KEY, "1");
  } catch {
    /* private mode: the guide offers itself again next time */
  }
}

/* Four panels, each a couple of lines. Short enough that nobody is reading a
   manual before they are allowed to look at the work. */
const PANELS = [
  [
    "* Welcome. This is a terminal, and it is the whole site.",
    "* Type a command, press Enter, and the result prints above.",
  ],
  [
    "* Try work to see every project.",
    "* Then open 03 to read one of them in full.",
    "* about is me. contact reaches me.",
  ],
  [
    "* Tab finishes a command you have started typing.",
    "* Up and down walk back through what you have run.",
  ],
  [
    "* Not a typist? Every command is a button along the bottom.",
    "* theme changes the colour. crt turns the screen effect off.",
    "* Type ? or press the ? key below to read this again.",
  ],
];

/* ---------------------------------------------------------------------------
   GUIDE
   A dialogue box in the register of a game tutorial: text types itself out,
   and the same key both finishes the line and moves to the next panel.
   Shown once, then only on request.
   --------------------------------------------------------------------------- */
export default function Guide({ onClose }) {
  const [panel, setPanel] = useState(0);
  const [instant, setInstant] = useState(false);
  const nextRef = useRef(null);

  const lines = PANELS[panel];
  const full = lines.join("\n");
  const { shown, done } = useTypewriter(instant ? "" : full, { cps: 56 });
  const text = instant || prefersReducedMotion() ? full : shown;
  const finished = instant || done;
  const last = panel === PANELS.length - 1;

  const advance = () => {
    if (!finished) {
      setInstant(true);
      return;
    }
    if (last) {
      markGuided();
      onClose?.();
      return;
    }
    setInstant(false);
    setPanel((p) => p + 1);
  };

  /* A modal owns the keyboard while it is open. */
  useEffect(() => {
    const onKey = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        markGuided();
        onClose?.();
        return;
      }
      if (event.key === "Enter" || event.key === " " || event.key === "ArrowRight") {
        event.preventDefault();
        advance();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  useEffect(() => {
    nextRef.current?.focus();
  }, [panel]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="How this works"
      data-guide="true"
      className="fixed inset-0 z-[80] flex items-end justify-center bg-canvas/75 px-200 pb-300 backdrop-blur-[2px] sm:items-center sm:pb-200"
    >
      {/* Undertale's box: flat black, a thick light border, nothing else. */}
      <div className="w-full max-w-[640px] rounded-lg border-[3px] border-ink bg-black px-300 py-300">
        <p className="m-0 min-h-[108px] whitespace-pre-wrap font-mono body-4 text-ink sm:min-h-[96px]">
          {text.split("\n").map((line, i) => (
            // eslint-disable-next-line react/no-array-index-key
            <span key={i} className="block">
              {line.startsWith("*") ? (
                <>
                  <span className="text-accent">*</span>
                  {line.slice(1)}
                </>
              ) : (
                line
              )}
            </span>
          ))}
          {finished ? null : <span className="type-caret" aria-hidden="true" />}
        </p>

        <div className="mt-300 flex items-center gap-200">
          <span className="font-mono caption-5 text-ink-dim">
            {panel + 1} / {PANELS.length}
          </span>

          <button
            type="button"
            onClick={() => {
              markGuided();
              onClose?.();
            }}
            className="font-mono caption-4 text-ink-dim transition duration-300 ease-base hover:text-ink"
          >
            skip
          </button>

          <button
            ref={nextRef}
            type="button"
            onClick={advance}
            className={
              "ml-auto flex items-center gap-50 rounded border-[2px] border-ink bg-black " +
              "px-200 py-75 font-mono button-sm uppercase tracking-[0.1em] text-ink " +
              "transition duration-300 ease-base hover:bg-surface-2 " +
              "active:scale-[0.98] active:duration-200"
            }
          >
            {/* The label never changes. Pressing it while the text is still
                arriving finishes the line, exactly as the first press does in
                the games this borrows from. */}
            {last ? "got it" : "next"}
            {last ? null : <CaretRight size={13} weight="bold" aria-hidden="true" />}
          </button>
        </div>
      </div>
    </div>
  );
}
