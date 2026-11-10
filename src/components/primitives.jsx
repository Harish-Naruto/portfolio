import { Link } from "react-router-dom";

/* ---------------------------------------------------------------------------
   Button.
   B2: main buttons take 8px vertical and 12px horizontal padding.
   B9: hover, active, focus and disabled states all ship. A disabled button is
   never a link to nowhere.
   --------------------------------------------------------------------------- */
const base =
  "inline-flex items-center justify-center gap-75 rounded-lg " +
  "px-100 py-75 whitespace-nowrap " +
  "transition duration-300 ease-base " +
  "active:scale-[0.98] active:duration-200 " +
  "disabled:pointer-events-none";

const variants = {
  primary:
    "button-sm bg-accent text-canvas hover:bg-ink " +
    "aria-disabled:bg-surface-3 aria-disabled:text-ink-dim aria-disabled:pointer-events-none",
  ghost:
    "button-sm border border-line text-ink bg-surface hover:bg-surface-3 hover:border-line-strong " +
    "aria-disabled:text-ink-dim aria-disabled:pointer-events-none",
  quiet:
    "button-sm text-ink-muted hover:text-ink " +
    "aria-disabled:text-ink-dim aria-disabled:pointer-events-none",
};

export function Button({
  variant = "primary",
  href,
  to,
  disabled = false,
  disabledReason,
  className = "",
  children,
  ...rest
}) {
  const classes = `${base} ${variants[variant]} ${className}`;

  if (disabled) {
    return (
      <span
        role="link"
        aria-disabled="true"
        title={disabledReason}
        className={`${classes} cursor-not-allowed select-none`}
      >
        {children}
      </span>
    );
  }

  if (to) {
    return (
      <Link to={to} className={classes} {...rest}>
        {children}
      </Link>
    );
  }

  if (href) {
    const external = href.startsWith("http");
    return (
      <a
        href={href}
        className={classes}
        {...(external ? { target: "_blank", rel: "noreferrer noopener" } : {})}
        {...rest}
      >
        {children}
      </a>
    );
  }

  return (
    <button type="button" className={classes} {...rest}>
      {children}
    </button>
  );
}

/* A small monospace tag used for stack chips and metadata. */
export function Chip({ children, className = "" }) {
  return (
    <span
      className={
        "inline-flex items-center rounded-md border border-line bg-surface-2 " +
        "px-75 py-25 caption-4 font-mono text-ink-muted " +
        className
      }
    >
      {children}
    </span>
  );
}

/* ---------------------------------------------------------------------------
   WIP

   The marker on a project that is not finished. Written in the bracket form
   the timeline already uses for [  OK  ], because this site has one way of
   printing a state and inventing a second one for this would be a pill on a
   page of program output.

   The accent rather than good or danger: unfinished is not a failure and it
   is not a pass, it is the thing currently being worked on, and the accent is
   already what this interface uses for the thing in hand.

   The bracket is hidden from assistive technology and the word behind it is
   spelled out, so a screen reader hears "work in progress" rather than
   "left bracket W I P right bracket".
   --------------------------------------------------------------------------- */
export function Wip({ className = "" }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center whitespace-pre font-mono caption-4 text-accent ${className}`}
      title="Still being built"
    >
      <span aria-hidden="true">[ WIP ]</span>
      <span className="sr-only">work in progress</span>
    </span>
  );
}

export function Rule({ className = "" }) {
  return <div className={`h-px w-full bg-line ${className}`} aria-hidden="true" />;
}
