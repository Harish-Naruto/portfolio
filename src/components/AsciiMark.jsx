/* ---------------------------------------------------------------------------
   ASCII marks.
   Drawn with block characters in the monospace face, so they are text rather
   than an image: they take the accent colour, they survive a zoom, and they
   cost nothing to load. Both carry a text alternative, because a screen
   reader would otherwise read a wall of block glyphs.

   The size is an on scale step. The leading is tightened past what that step
   carries, which is a deliberate exception: these are pictures made of text,
   and at the step's own line height the block rows separate and the letters
   stop reading as letters.
   --------------------------------------------------------------------------- */

const BANNER = [
  "██   ██  █████  ██████  ██ ███████ ██   ██",
  "██   ██ ██   ██ ██   ██ ██ ██      ██   ██",
  "███████ ███████ ██████  ██ ███████ ███████",
  "██   ██ ██   ██ ██   ██ ██      ██ ██   ██",
  "██   ██ ██   ██ ██   ██ ██ ███████ ██   ██",
];

export function AsciiBanner({ className = "" }) {
  return (
    <pre
      role="img"
      aria-label="Harish"
      className={
        "term-scroll m-0 overflow-x-auto font-mono caption-5 leading-[0.82] text-accent " +
        className
      }
    >
      {BANNER.join("\n")}
    </pre>
  );
}

/* The small mark at the foot of the status rail. */
export function AsciiBadge({ className = "" }) {
  return (
    <pre
      role="img"
      aria-label="A small terminal window with a prompt"
      className={`m-0 font-mono caption-5 leading-[1.25] text-ink-dim ${className}`}
    >
      {"╭──────────────╮\n│ ~/harish     │\n│ $            │\n╰──────────────╯"}
    </pre>
  );
}
