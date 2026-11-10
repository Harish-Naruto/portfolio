import { Children } from "react";
import { useStagger } from "../hooks/useTyped";

const TONE = {
  head: "text-accent",
  body: "text-ink-muted",
  bright: "text-ink",
  dim: "text-ink-dim",
  good: "text-good",
  bad: "text-danger",
};

/* ---------------------------------------------------------------------------
   PRINTOUT
   Brings its children in one after another, the way a shell prints, with a
   line number in a gutter down the left. Each child is wrapped once and moved
   with transform and opacity only, so a long output costs nothing to
   composite.

   `start` lets a view whose output is split across several blocks keep one
   continuous count instead of restarting at 1.
   --------------------------------------------------------------------------- */
export function Printout({
  children,
  step = 34,
  delay = 120,
  start = 1,
  numbered = true,
  className = "",
}) {
  const items = Children.toArray(children);
  const lit = useStagger(items.length, { step, delay });

  return (
    <div className={`flex flex-col ${className}`}>
      {items.map((child, i) => (
        <div
          // eslint-disable-next-line react/no-array-index-key
          key={i}
          className={
            "printed " +
            (numbered
              ? "grid grid-cols-[24px_minmax(0,1fr)] gap-100 md:grid-cols-[36px_minmax(0,1fr)] md:gap-200"
              : "")
          }
          data-printed={i < lit}
        >
          {numbered ? (
            <span
              aria-hidden="true"
              data-line={start + i}
              className="select-none pt-25 text-right font-mono caption-5 text-ink-dim"
            >
              {start + i}
            </span>
          ) : null}
          <div className="min-w-0">{child}</div>
        </div>
      ))}
    </div>
  );
}

/* One line of output. `pre` keeps padded columns aligned; the line carries its
   own sideways scroll so the page itself never overflows at 390px. */
export function Line({ tone = "body", pre = false, className = "", children }) {
  return (
    <p
      className={
        `m-0 min-h-[20px] font-mono body-6 ${TONE[tone] || TONE.body} ` +
        (pre ? "term-scroll overflow-x-auto whitespace-pre " : "whitespace-pre-wrap ") +
        className
      }
    >
      {children}
    </p>
  );
}

export function Blank() {
  return <p className="m-0 h-200" aria-hidden="true" />;
}

/* label on the left, value on the right, aligned without a table */
export function Row({ label, children, labelWidth = "w-[112px]" }) {
  return (
    <p className="m-0 flex flex-wrap items-baseline gap-100 font-mono body-6">
      <span className={`shrink-0 text-ink-dim ${labelWidth}`}>{label}</span>
      <span className="min-w-0 flex-1 text-ink-muted">{children}</span>
    </p>
  );
}

/* The standard padding every view sits in. The shell supplies the outer
   width, so this only sets the rhythm. */
/* ---------------------------------------------------------------------------
   VIEW
   The padded block a command's output is printed into.

   `title` is the page's h1, and it is always screen reader only. A terminal
   prints the result of what you asked for; it does not stamp a title across
   the top of it, and adding a visible heading to every view would be a web
   page's habit imposed on a shell.

   But a document still needs a name. Eleven of these views had no h1 at all,
   so anyone navigating by heading landed in the middle of a page with
   nothing saying what it was, and three of them opened on an h2 with no h1
   above it. This is the name, available to everything that reads structure
   and invisible to everything that reads pixels.
   --------------------------------------------------------------------------- */
export function View({ children, className = "", title }) {
  return (
    <div className={`w-full px-200 py-300 md:px-300 md:py-400 ${className}`}>
      {title ? <h1 className="sr-only">{title}</h1> : null}
      {children}
    </div>
  );
}
