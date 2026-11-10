import { useEffect, useRef, useState } from "react";
import { complete } from "../lib/commands";

/* ---------------------------------------------------------------------------
   THE SCRATCHPAD

   Hyprland's special workspace, and the quake terminal before it: one window
   that is not on any desktop until you call it, and goes away again the
   moment you are done. Alt+` both ways.

   It is the same command engine as the bar at the bottom, so this is not a
   second way to do something, it is the same way without crossing the
   screen to reach it. Running something closes it, because a scratchpad that
   stays open after it has done its job is just a window.
   --------------------------------------------------------------------------- */

export default function Scratchpad({ onRun, onClose }) {
  const [draft, setDraft] = useState("");
  const inputRef = useRef(null);
  const returnTo = useRef(null);

  useEffect(() => {
    /* Remember where focus was so closing puts it back, rather than dropping
       a keyboard visitor at the top of the document. */
    returnTo.current = document.activeElement;
    inputRef.current?.focus();
    return () => {
      const el = returnTo.current;
      if (el && typeof el.focus === "function" && document.contains(el)) el.focus();
    };
  }, []);

  const onKeyDown = (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      const text = draft.trim();
      if (!text) return;
      onRun(text);
      onClose();
      return;
    }
    if (event.key === "Tab") {
      const filled = complete(draft);
      if (filled) {
        event.preventDefault();
        setDraft(filled);
      }
    }
  };

  return (
    <div className="scratchpad-layer" role="dialog" aria-modal="true" aria-label="Scratchpad">
      {/* The backdrop is a click target rather than decoration: clicking off
          a dropped terminal is how every one of them closes. */}
      <button
        type="button"
        aria-label="Close the scratchpad"
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-canvas/50"
      />

      <div className="scratchpad window glass border border-line">
        <div className="flex items-center gap-100 border-b border-line-soft px-200 py-50">
          <span className="font-mono caption-5 text-accent" aria-hidden="true">
            [0]
          </span>
          <span className="font-mono caption-5 text-ink-muted">scratchpad</span>
          <span className="ml-auto font-mono caption-5 text-ink-dim">esc to close</span>
        </div>

        <div className="flex items-center gap-100 px-200 py-100">
          <span className="whitespace-pre font-mono body-6" aria-hidden="true">
            <span className="text-good">guest@</span>
            <span className="text-accent">scratch</span>
            <span className="text-ink-dim"> ~ $ </span>
          </span>
          <label htmlFor="scratch-input" className="sr-only">
            Type a command, then press Enter
          </label>
          <input
            id="scratch-input"
            ref={inputRef}
            type="text"
            value={draft}
            autoComplete="off"
            spellCheck="false"
            placeholder="run something without leaving the page"
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={onKeyDown}
            className="w-full min-w-0 bg-transparent font-mono body-6 text-ink placeholder:text-ink-dim focus:outline-none"
          />
        </div>
      </div>
    </div>
  );
}
