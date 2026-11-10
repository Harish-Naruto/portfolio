import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowCounterClockwise, CaretDown, CaretUp } from "@phosphor-icons/react";
import { prefersReducedMotion } from "../hooks/useTyped";

const PLAY_DELAY = 420; /* before the walkthrough starts */
const PLAY_STEP = 820; /* between one stage and the next */

const round = (n) => Math.round(n * 10) / 10;
const pad = (n) => String(n).padStart(2, "0");
const average = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;

/* A stage is one node unless it declares parallel members. */
const nodesOf = (stage) =>
  Array.isArray(stage.parallel) && stage.parallel.length ? stage.parallel : [stage.label];

/* One cubic between two points, with the control handles pulled along the
   direction of travel so the curve leaves and arrives vertically. */
function curve(a, b) {
  const pull = Math.max(14, Math.abs(b.y - a.y) * 0.45);
  return (
    `M ${round(a.x)} ${round(a.y)} ` +
    `C ${round(a.x)} ${round(a.y + pull)}, ` +
    `${round(b.x)} ${round(b.y - pull)}, ` +
    `${round(b.x)} ${round(b.y)}`
  );
}

const DEPTH = 7;

function measure(wrap, refs, stages) {
  if (!wrap) return null;

  const base = wrap.getBoundingClientRect();
  if (!base.width) return null;

  const anchor = (i, j, edge) => {
    const el = refs.get(`${i}-${j}`);
    if (!el) return null;
    const box = el.getBoundingClientRect();
    return {
      x: box.left - base.left + box.width / 2,
      y: (edge === "bottom" ? box.bottom : box.top - DEPTH) - base.top,
    };
  };

  const pointsFor = (index, edge) =>
    nodesOf(stages[index])
      .map((_, j) => anchor(index, j, edge))
      .filter(Boolean);

  const edges = [];

  for (let i = 0; i < stages.length - 1; i += 1) {
    const from = pointsFor(i, "bottom");
    const to = pointsFor(i + 1, "top");
    if (!from.length || !to.length) continue;

    const stage = i + 1;

    if (from.length > 1 && to.length > 1) {
      /* Both sides plural. Every pair would be n by m crossing lines, so
         the curves gather at a single waist and fan out again. */
      const waist = {
        x: (average(from.map((p) => p.x)) + average(to.map((p) => p.x))) / 2,
        y:
          (Math.max(...from.map((p) => p.y)) + Math.min(...to.map((p) => p.y))) /
          2,
      };
      from.forEach((p, k) =>
        edges.push({ key: `${i}-in-${k}`, stage, leg: 0, head: false, d: curve(p, waist) })
      );
      to.forEach((p, k) =>
        edges.push({ key: `${i}-out-${k}`, stage, leg: 1, head: true, d: curve(waist, p) })
      );
    } else {
      from.forEach((a, k) =>
        to.forEach((b, l) =>
          edges.push({ key: `${i}-${k}-${l}`, stage, leg: 0, head: true, d: curve(a, b) })
        )
      );
    }
  }

  return { edges, width: base.width, height: base.height };
}

export default function ArchFlow({
  arch,
  label = "Architecture",
  compact = false,
  autoplay = true,
}) {
  const normalised = Array.isArray(arch) ? { stages: arch.map((s) => ({ ...s, label: s.node })) } : arch;
  const stages = normalised?.stages || [];
  const total = stages.length;

  const wrapRef = useRef(null);
  const nodeRefs = useRef(new Map());
  const [geometry, setGeometry] = useState(null);

  const [reached, setReached] = useState(() => (prefersReducedMotion() ? total : 0));
  const [selected, setSelected] = useState(null);

  /* Which hop the pulse is crossing, and a counter bumped on every move so
     the animation restarts even when the same stage is picked twice. */
  const [pulseStage, setPulseStage] = useState(-1);
  const [pulse, setPulse] = useState(0);

  /* Changing this re-runs the walkthrough, which is what `replay` does. */
  const [runKey, setRunKey] = useState(0);

  const setNodeRef = useCallback((key) => (el) => {
    if (el) nodeRefs.current.set(key, el);
    else nodeRefs.current.delete(key);
  }, []);

  /* ---- geometry, measured after layout and on every resize ---- */
  useLayoutEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap || !total) return undefined;

    let frame = 0;
    const read = () => {
      frame = 0;
      const next = measure(wrap, nodeRefs.current, stages);
      if (next) setGeometry(next);
    };

    read();

    const schedule = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(read);
    };

    const observer = new ResizeObserver(schedule);
    observer.observe(wrap);
    nodeRefs.current.forEach((el) => observer.observe(el));

    /* Web fonts land after first paint and change every box height with
       them, so the curves are read again once they are in. */
    if (document.fonts?.ready) document.fonts.ready.then(schedule).catch(() => {});

    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      observer.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [total, normalised]);

  /* ---- the walkthrough, once on arrival ---- */
  useEffect(() => {
    if (!total) return undefined;
    if (!autoplay || prefersReducedMotion()) {
      setReached(total);
      setPulseStage(-1);
      return undefined;
    }

    setReached(0);
    setPulseStage(-1);

    const timers = [];
    for (let i = 0; i < total; i += 1) {
      timers.push(
        window.setTimeout(() => {
          setReached(i + 1);
          setPulseStage(i);
          setPulse((n) => n + 1);
        }, PLAY_DELAY + i * PLAY_STEP)
      );
    }
    return () => timers.forEach(window.clearTimeout);
  }, [total, autoplay, normalised, runKey]);

  /* Picking a stage lights everything up to it, so scrubbing backwards never
     un-draws a path the pulse has already been down. */
  const select = useCallback((index) => {
    setSelected(index);
    setReached((r) => Math.max(r, index + 1));
    setPulseStage(index);
    setPulse((n) => n + 1);
  }, []);

  const replay = useCallback(() => {
    setSelected(null);
    setRunKey((n) => n + 1);
  }, []);

  const step = useCallback(
    (delta) => {
      /* With nothing selected yet, stepping starts from wherever the pulse
         got to rather than jumping back to the top. */
      const from = selected === null ? Math.max(0, reached - 1) : selected;
      select(Math.min(total - 1, Math.max(0, from + delta)));
    },
    [selected, reached, total, select]
  );

  const onKeyDown = (event) => {
    if (event.key === "ArrowDown" || event.key === "ArrowRight") {
      event.preventDefault();
      step(1);
    } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
      event.preventDefault();
      step(-1);
    } else if (event.key === "Home") {
      event.preventDefault();
      select(0);
    } else if (event.key === "End") {
      event.preventDefault();
      select(total - 1);
    }
  };

  if (!total) return null;

  const current = selected === null ? null : stages[selected];

  return (
    <figure className="m-0 flex flex-col gap-200">
      <div className="flex flex-col gap-100">
        <figcaption className="flex flex-wrap items-baseline justify-between gap-100">
          <span className="caption-4 font-mono uppercase tracking-[0.14em] text-ink-dim">
            {label}
          </span>
          <span className="caption-5 font-mono tabular-nums text-ink-dim">
            {pad(selected === null ? reached : selected + 1)} / {pad(total)}
          </span>
        </figcaption>

        {!compact ? (
          <div className="flex flex-wrap items-center gap-50">
            <ArchControl
              onClick={() => step(-1)}
              disabled={selected === 0}
              label="Previous stage"
            >
              <CaretUp size={13} weight="bold" aria-hidden="true" />
            </ArchControl>
            <ArchControl
              onClick={() => step(1)}
              disabled={selected === total - 1}
              label="Next stage"
            >
              <CaretDown size={13} weight="bold" aria-hidden="true" />
            </ArchControl>
            <ArchControl onClick={replay} label="Replay the whole path">
              <ArrowCounterClockwise size={13} weight="bold" aria-hidden="true" />
            </ArchControl>

            <span className="ml-50 flex items-center gap-25" aria-hidden="true">
              {stages.map((stage, i) => (
                <button
                  key={stage.id || stage.label}
                  type="button"
                  tabIndex={-1}
                  onClick={() => select(i)}
                  aria-label={`Stage ${i + 1}, ${stage.label}`}
                  aria-current={i === selected ? "true" : undefined}
                  data-state={
                    i === selected ? "active" : i < reached ? "lit" : "idle"
                  }
                  className="arch-dot size-[8px] rounded-full"
                />
              ))}
            </span>
          </div>
        ) : null}

        <p aria-live="polite" className="m-0 min-h-[60px] body-6 text-ink-muted">
          {current ? (
            <>
              <span className="font-mono text-accent">{pad(selected + 1)} </span>
              {current.detail}
            </>
          ) : (
            <span className="text-ink-dim">{normalised.caption || ""}</span>
          )}
        </p>
      </div>

      {/* ---------- the graph ---------- */}
      <div
        ref={wrapRef}
        role="group"
        aria-label={`${label}. ${total} stages. Use the up and down arrow keys to step through them.`}
        tabIndex={0}
        onKeyDown={onKeyDown}
        className={
          "arch-canvas relative rounded-xl border border-line bg-canvas px-200 " +
          (compact ? "py-200" : "py-300")
        }
      >
        {geometry ? (
          <svg
            aria-hidden="true"
            focusable="false"
            className="pointer-events-none absolute inset-0 h-full w-full"
            width={geometry.width}
            height={geometry.height}
            viewBox={`0 0 ${round(geometry.width)} ${round(geometry.height)}`}
            preserveAspectRatio="none"
          >
            <defs>
              <marker
                id="arch-head"
                viewBox="0 0 8 8"
                refX="6.4"
                refY="4"
                markerWidth="5"
                markerHeight="5"
                orient="auto-start-reverse"
              >
                <path d="M 1 1 L 7 4 L 1 7 z" className="arch-head" />
              </marker>
            </defs>

            {geometry.edges.map((edge) => {
              /* An edge delivers into stage `edge.stage`, so it has been
                 crossed once the pulse has reached that stage. */
              const live = edge.stage < reached;
              return (
                <g key={edge.key}>
                  <path
                    d={edge.d}
                    className="arch-edge"
                    data-live={live ? "true" : "false"}
                    markerEnd={edge.head ? "url(#arch-head)" : undefined}
                  />
                  {edge.stage === pulseStage ? (
                    <path
                      /* Keyed on the pulse so picking the same stage twice
                         restarts the travel rather than doing nothing. */
                      key={`${edge.key}-${pulse}`}
                      d={edge.d}
                      pathLength="100"
                      className="arch-comet"
                      style={{ animationDelay: `${edge.leg * 240}ms` }}
                    />
                  ) : null}
                </g>
              );
            })}
          </svg>
        ) : null}

        <ol
          className={
            "relative m-0 flex list-none flex-col p-0 " + (compact ? "gap-300" : "gap-400")
          }
        >
          {stages.map((stage, i) => {
            const members = nodesOf(stage);
            const state = i === selected ? "active" : i < reached ? "lit" : "idle";

            return (
              <li key={stage.id || stage.label} className="flex flex-col gap-75">
                <div className="flex flex-wrap justify-center gap-75">
                  {members.map((member, j) => (
                    <button
                      key={`${stage.id || stage.label}-${member}-${j}`}
                      ref={setNodeRef(`${i}-${j}`)}
                      type="button"
                      onClick={() => select(i)}
                      aria-current={i === selected ? "step" : undefined}
                      data-state={state}
                      className={
                        "arch-node min-w-0 flex-1 border py-75 text-center " +
                        "font-mono text-ink transition duration-300 ease-base " +
                        (members.length > 1
                          ? "basis-[88px] px-50 caption-4 "
                          : "basis-full px-100 body-6 md:body-5 ")
                      }
                    >
                      <span className="block truncate">{member}</span>
                    </button>
                  ))}
                </div>

                <p className="m-0 flex justify-center">
                  <span
                    className={
                      "inline-flex flex-wrap items-baseline justify-center gap-x-50 rounded " +
                      "bg-canvas px-75 text-center caption-5 font-mono"
                    }
                  >
                    <span data-state={state} className="arch-index tabular-nums">
                      {pad(i + 1)}
                    </span>
                    {members.length > 1 ? (
                      <>
                        <span className="text-ink-muted">{stage.label}</span>
                        <span className="text-ink-dim" aria-hidden="true">
                          ·
                        </span>
                      </>
                    ) : null}
                    <span className="text-ink-dim">{stage.role}</span>
                  </span>
                </p>
              </li>
            );
          })}
        </ol>
      </div>

      {!compact && selected === null && reached >= total ? (
        <p className="m-0 border-t border-line-soft pt-100 caption-5 text-ink-dim">
          Pick any stage, or use ↑ and ↓, to read what that hop is for.
        </p>
      ) : null}
    </figure>
  );
}

function ArchControl({ onClick, disabled = false, label, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={
        "flex size-[28px] items-center justify-center rounded-lg border border-line " +
        "bg-surface text-ink-muted transition duration-300 ease-base " +
        "hover:border-line-strong hover:text-ink " +
        "active:scale-[0.98] active:duration-200 " +
        "disabled:pointer-events-none disabled:text-ink-dim disabled:opacity-40"
      }
    >
      {children}
    </button>
  );
}
