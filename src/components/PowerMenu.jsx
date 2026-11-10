import { useEffect, useRef, useState } from "react";
import { Power } from "@phosphor-icons/react";

/* ---------------------------------------------------------------------------
   THE POWER MENU

   The corner of the bar every desktop keeps for leaving. Three entries, and
   all three do what they say rather than printing a joke about it:

     logout    clears the session flag and replays the boot. Until now the
               only way to see the boot log a second time was devtools.
     reboot    reloads the page.
     poweroff  blanks the screen. Anything at all brings it back, and it is
               never the first thing a visitor meets, so nobody can be
               stranded by it.

   Closes on Escape, on a click outside, and on choosing something. Focus
   returns to the button, because a menu that drops focus on the body leaves
   a keyboard visitor at the top of the document.
   --------------------------------------------------------------------------- */

const ITEMS = [
  { id: "logout", label: "logout", hint: "replay the boot" },
  { id: "reboot", label: "reboot", hint: "reload the page" },
  { id: "poweroff", label: "poweroff", hint: "blank the screen" },
];

export default function PowerMenu({ onChoose }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const buttonRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    const onKey = (e) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    const onDown = (e) => {
      if (wrapRef.current?.contains(e.target)) return;
      setOpen(false);
    };

    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  return (
    <span ref={wrapRef} className="relative flex items-center">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Session"
        onClick={() => setOpen((v) => !v)}
        className={
          "flex items-center px-75 py-100 transition duration-300 ease-base " +
          (open ? "text-accent" : "text-ink-dim hover:text-accent")
        }
      >
        <Power size={15} weight="bold" aria-hidden="true" />
      </button>

      {/* The menu is opaque, not glass. It is six words of small text over
          whatever happens to be under it, and through a blurred panel the
          rail's name and handle read straight through the entries. Glass is
          for surfaces you look past; this is one you read. */}
      {open ? (
        <div
          role="menu"
          className="window absolute right-0 top-full z-50 mt-50 flex min-w-[168px] flex-col overflow-hidden rounded-lg border border-line bg-surface-2"
        >
          {ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onChoose(item.id);
              }}
              className={
                "flex flex-col items-start gap-0 px-200 py-100 text-left " +
                "transition duration-300 ease-base hover:bg-surface-3"
              }
            >
              <span className="font-mono caption-3 text-ink">{item.label}</span>
              {/* ink-muted rather than ink-dim: on surface-2 the dim grey is
                  3.8:1, which is under the floor for text this size. */}
              <span className="font-mono caption-5 text-ink-muted">{item.hint}</span>
            </button>
          ))}
        </div>
      ) : null}
    </span>
  );
}
