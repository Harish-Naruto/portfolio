import { useMemo, useState } from "react";
import { ArrowRight, ArrowUpRight, MagnifyingGlass } from "@phosphor-icons/react";
import ArchFlow from "./ArchFlow";
import { Button, Chip } from "./primitives";
import { projects } from "../data/site";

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

  const shown = entries.filter((e) =>
    e.label.toLowerCase().includes(query.trim().toLowerCase())
  );
  const active = entries.find((e) => e.key === activeKey) || entries[0];
  const project = active.project;

  return (
    <section className="overflow-hidden rounded-xl border border-line bg-surface">
      <div className="grid lg:grid-cols-[304px_1fr]">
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

          <div className="px-75 pb-200">
            <p className="m-0 px-100 py-50 font-mono caption-5 uppercase tracking-[0.14em] text-ink-dim">
              ~/work
            </p>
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
                  <span
                    className={`h-[14px] w-[2px] shrink-0 rounded-full ${on ? "bg-accent" : "bg-transparent"}`}
                    aria-hidden="true"
                  />
                  <span className="shrink-0 text-ink-dim" aria-hidden="true">
                    {i === shown.length - 1 ? "└──" : "├──"}
                  </span>
                  <span className="truncate">{entry.label}</span>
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
        <article className="flex min-w-0 flex-col gap-300 px-200 py-300 md:px-300">
          <div className="flex flex-col gap-75">
            <p className="m-0 font-mono caption-5 text-ink-dim">
              ~/work/{project.id}-{project.slug}/README.md
            </p>
            <h2 className="m-0 heading-6 md:heading-5 text-ink">{project.name}</h2>
            <p className="m-0 font-mono body-6 text-accent">
              {project.year} · {project.role}
            </p>
          </div>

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
            <ArchFlow steps={project.arch} />
          )}

          <p className="m-0 body-6 text-ink-muted">{project.summary}</p>

          <div className="flex flex-wrap gap-50">
            {project.stack.map((item) => (
              <Chip key={item}>{item}</Chip>
            ))}
          </div>

          <div className="flex flex-wrap gap-100">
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
      </div>
    </section>
  );
}
