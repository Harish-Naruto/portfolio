import { ArrowDown } from "@phosphor-icons/react";

/* ---------------------------------------------------------------------------
   ARCHITECTURE FLOW
   Built from separate placed elements rather than one SVG, so it stays
   selectable, reflows at 390px, and reads correctly to a screen reader as
   an ordered list of stages.
   --------------------------------------------------------------------------- */
export default function ArchFlow({ steps, label = "Architecture" }) {
  if (!steps?.length) return null;

  return (
    <figure className="m-0 flex flex-col gap-100">
      <figcaption className="caption-4 font-mono uppercase tracking-[0.14em] text-ink-dim">
        {label}
      </figcaption>
      <ol className="flex list-none flex-col gap-0 p-0">
        {steps.map((step, i) => (
          <li key={step.node} className="flex flex-col gap-0">
            <div className="flex flex-wrap items-baseline gap-x-200 gap-y-25 rounded-xl border border-line bg-surface px-200 py-100">
              <span className="caption-5 font-mono text-accent">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="body-5 font-mono text-ink">{step.node}</span>
              <span className="caption-5 text-ink-dim">{step.role}</span>
            </div>
            {i < steps.length - 1 ? (
              <span
                className="flex h-[20px] items-center justify-center text-line-strong"
                aria-hidden="true"
              >
                <ArrowDown size={14} weight="bold" />
              </span>
            ) : null}
          </li>
        ))}
      </ol>
    </figure>
  );
}
