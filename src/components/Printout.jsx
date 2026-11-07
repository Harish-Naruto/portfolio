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
   Brings its children in one after another, the way a shell prints. Each
   child is wrapped once and moved with transform and opacity only, so a long
   output costs nothing to composite.
   --------------------------------------------------------------------------- */
export function Printout({ children, step = 34, delay = 120, className = "" }) {
  const items = Children.toArray(children);
  const lit = useStagger(items.length, { step, delay });

  return (
    <div className={`flex flex-col ${className}`}>
      {items.map((child, i) => (
        // eslint-disable-next-line react/no-array-index-key
        <div key={i} className="printed" data-printed={i < lit}>
          {child}
        </div>
      ))}
    </div>
  );
}

/* One line of output. `pre` keeps padded columns aligned; the parent view
   gives those a scrolling box so the page itself never overflows. */
export function Line({ tone = "body", pre = false, className = "", children }) {
  return (
    <p
      className={
        `m-0 min-h-[20px] font-mono body-6 ${TONE[tone] || TONE.body} ` +
        /* Padded columns must not wrap or the alignment is lost, so the line
           carries its own sideways scroll. That keeps the page itself clear
           of horizontal overflow at 390px. */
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

/* A heading inside printed output. Still a real heading for a screen reader. */
export function Head({ as: Tag = "h2", children, className = "" }) {
  return (
    <Tag className={`m-0 font-mono body-5 uppercase tracking-[0.14em] text-accent ${className}`}>
      {children}
    </Tag>
  );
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

/* The standard padding every view sits in. */
export function View({ children, className = "" }) {
  return (
    <div className={`mx-auto w-full max-w-page px-200 py-400 md:px-300 md:py-500 ${className}`}>
      {children}
    </div>
  );
}
