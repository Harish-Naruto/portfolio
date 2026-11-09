import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, ArrowUpRight, MagnifyingGlass } from "@phosphor-icons/react";
import ArchFlow from "./ArchFlow";
import { Button, Chip } from "./primitives";
import { useStagger } from "../hooks/useTyped";
import { projects } from "../data/site";

/* The preview is its own component so a `key` can remount it. Picking a file
   then has to print the result, the way running a command does, instead of
   swapping one page of text for another in a single frame. */
function Preview({ project }) {
  const lit = useStagger(5, { step: 70, delay: 40 });

  return (
    <article className="flex min-w-0 flex-col gap-300 px-200 py-300 md:px-300">
      <div className="printed flex flex-col gap-75" data-printed={lit > 0}>
        <p className="m-0 font-mono caption-5 text-ink-dim">
          ~/work/{project.id}-{project.slug}/README.md
        </p>
        <h2 className="m-0 heading-6 md:heading-5 text-ink">{project.name}</h2>
        <p className="m-0 font-mono body-6 text-accent">
          {project.year} · {project.role}
        </p>
      </div>

      <div className="printed" data-printed={lit > 1}>
        {project.shot ? (
          <img
            src={project.shot}
            alt={project.shotAlt}
            width="1280"
            height="720"
            loading="lazy"
            className="w-full rounded-lg border border-line"
          />
        ) : (
          /* Compact: the walkthrough runs, but the controls and the closing
             caption stay on the case study. A preview should make you want
             to open the thing, not replace it. */
          <ArchFlow key={project.slug} arch={project.arch} label="Data path" compact />
        )}
      </div>

      <p className="printed m-0 body-6 text-ink-muted" data-printed={lit > 2}>
        {project.summary}
      </p>

      <div className="printed flex flex-wrap gap-50" data-printed={lit > 3}>
        {project.stack.map((item) => (
          <Chip key={item}>{item}</Chip>
        ))}
      </div>

      <div className="printed flex flex-wrap gap-100" data-printed={lit > 4}>
        <Button to={`/projects/${project.slug}`}>
          Read the case study
          <ArrowRight size={16} weight="bold" aria-hidden="true" />
        </Button>
        {project.demo ? (
          <Button variant="ghost" href={project.demo}>
            Play the live build
            <ArrowUpRight size={16} weight="bold" aria-hidden="true" />
          </Button>
        ) : null}
        <Button variant="ghost" href={project.repo}>
          Source
          <ArrowUpRight size={16} weight="bold" aria-hidden="true" />
        </Button>
      </div>
    </article>
  );
}

/* ---------------------------------------------------------------------------
   THE EXPLORER
   Two ways into the same place: click a file here, or type `open 03` in the
   shell below. The panes flow rather than scrolling internally, so the one
   scrolling surface on screen stays the shell's own viewport.
   --------------------------------------------------------------------------- */
export default function Explorer() {
  const entries = useMemo(
    () =>
      projects.map((p) => ({
        key: p.slug,
        label: `${p.id}-${p.slug}/`,
        project: p,
      })),
    []
  );

  const [activeKey, setActiveKey] = useState(entries[0].key);
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(null);
  const listRef = useRef(null);

  const shown = entries.filter((e) =>
    e.label.toLowerCase().includes(query.trim().toLowerCase())
  );
  const active = entries.find((e) => e.key === activeKey) || entries[0];
  const project = active.project;

  /* One cursor for the list, placed where the selected row's slot is, rather
     than a marker per row switching on and off. Measured after layout for
     the same reason the command flight is measured: the row heights come
     from the type, not from a number kept in sync by hand. */
  useLayoutEffect(() => {
    const list = listRef.current;
    const slot = list?.querySelector('[data-cursor-slot][data-on="true"]');
    if (!slot) {
      setCursor(null);
      return;
    }
    setCursor({ x: slot.offsetLeft, y: slot.offsetTop });
  }, [activeKey, query, shown.length]);

  return (
    <section className="overflow-hidden rounded-xl border border-line bg-surface">
      {/* grid-cols-1 rather than the implicit track. An implicit column is
          auto sized, so below lg the tree took the width of its longest
          file name and the panel clipped the overhang: names were cut mid
          word and the match counter disappeared off the edge. A
          minmax(0, 1fr) track is what lets the truncation below do its
          job. */}
      <div className="grid grid-cols-1 lg:grid-cols-[304px_1fr]">
        {/* ---------- tree ---------- */}
        <nav aria-label="Project files" className="flex flex-col bg-canvas">
          <div className="flex items-center gap-75 px-200 py-75">
            <MagnifyingGlass size={14} className="shrink-0 text-ink-dim" aria-hidden="true" />
            <label htmlFor="explorer-filter" className="sr-only">
              Filter project files
            </label>
            <input
              id="explorer-filter"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="filter"
              autoComplete="off"
              spellCheck="false"
              className="min-w-0 flex-1 bg-transparent py-50 font-mono body-6 text-ink placeholder:text-ink-dim focus:outline-none"
            />
            <span className="shrink-0 font-mono caption-5 text-ink-dim">
              {shown.length}/{entries.length}
            </span>
          </div>

          <div ref={listRef} className="relative px-75 pb-200">
            <p className="m-0 px-100 py-50 font-mono caption-5 uppercase tracking-[0.14em] text-ink-dim">
              ~/work
            </p>

            {cursor ? (
              <span
                aria-hidden="true"
                data-tree-cursor="true"
                className="tree-cursor"
                style={{ transform: `translate3d(${cursor.x}px, ${cursor.y}px, 0)` }}
              />
            ) : null}

            {shown.map((entry, i) => {
              const on = entry.key === active.key;
              return (
                <button
                  key={entry.key}
                  type="button"
                  aria-current={on ? "true" : undefined}
                  onClick={() => setActiveKey(entry.key)}
                  className={
                    "flex w-full items-center gap-75 rounded-lg px-100 py-75 text-left " +
                    "font-mono body-6 transition duration-300 ease-base " +
                    (on
                      ? "bg-surface-2 text-ink"
                      : "text-ink-muted hover:bg-surface hover:text-ink")
                  }
                >
                  {/* Holds the cursor's place in the row. The cursor itself
                      is one element for the whole list, so it can travel
                      between rows rather than blink from one to the next. */}
                  <span
                    data-cursor-slot="true"
                    data-on={on ? "true" : "false"}
                    className="h-[14px] w-[2px] shrink-0"
                    aria-hidden="true"
                  />
                  <span className="shrink-0 text-ink-dim" aria-hidden="true">
                    {i === shown.length - 1 ? "└──" : "├──"}
                  </span>
                  {/* min-w-0: a flex item will not shrink below its own
                      content without it, and truncate needs the shrink. */}
                  <span className="min-w-0 truncate">{entry.label}</span>
                </button>
              );
            })}

            {shown.length === 0 ? (
              <p className="m-0 px-100 py-200 font-mono body-6 text-danger">
                no match. clear the filter.
              </p>
            ) : null}
          </div>
        </nav>

        {/* ---------- preview ---------- */}
        <Preview key={project.slug} project={project} />
      </div>
    </section>
  );
}
