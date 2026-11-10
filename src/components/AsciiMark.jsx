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
