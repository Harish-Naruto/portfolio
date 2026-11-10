import { Link, useLocation } from "react-router-dom";
import { ArrowRight } from "@phosphor-icons/react";
import Seo from "../components/Seo";
import { Printout, Line, Blank, View } from "../components/Printout";
import { projects } from "../data/site";
import { COMMANDS } from "../lib/commands";

/* B10 a custom, branded 404, and a way back from it. The shell register does
   the work: a path that does not resolve prints what a shell would print,
   then lists what does resolve. */
export default function NotFoundView() {
  const { pathname } = useLocation();
  const routable = COMMANDS.filter((c) => c.path);

  return (
    <>
      <Seo
        title="not found"
        description="That path does not resolve. The commands and projects that do are listed here."
        path={pathname}
        noindex
      />
      <View title="not found" className="flex flex-col gap-400">
        <Printout className="gap-0">
          <Line tone="bad">{`cat: ${pathname}: No such file or directory`}</Line>
          <Blank />
          <Line tone="dim">These do resolve:</Line>
        </Printout>

        <Printout start={4} step={44} delay={260} className="max-w-hero gap-25">
          {routable.map((command) => (
            <Link
              key={command.name}
              to={command.path}
              className="group flex items-baseline gap-200 rounded-lg px-100 py-75 transition duration-300 ease-base hover:bg-surface"
            >
              <span className="w-[96px] shrink-0 font-mono body-6 text-accent">{command.name}</span>
              <span className="min-w-0 flex-1 body-6 text-ink-muted">{command.blurb}</span>
              <ArrowRight
                size={13}
                weight="bold"
                aria-hidden="true"
                className="shrink-0 text-transparent transition duration-300 ease-base group-hover:translate-x-25 group-hover:text-accent"
              />
            </Link>
          ))}
        </Printout>

        <Printout start={4 + routable.length} step={44} delay={600} className="max-w-hero gap-25">
          {projects.map((project) => (
            <Link
              key={project.slug}
              to={`/projects/${project.slug}`}
              className="group flex items-baseline gap-200 rounded-lg px-100 py-75 transition duration-300 ease-base hover:bg-surface"
            >
              <span className="w-[96px] shrink-0 font-mono body-6 text-accent">
                open {project.id}
              </span>
              <span className="min-w-0 flex-1 body-6 text-ink">{project.name}</span>
              <ArrowRight
                size={13}
                weight="bold"
                aria-hidden="true"
                className="shrink-0 text-transparent transition duration-300 ease-base group-hover:translate-x-25 group-hover:text-accent"
              />
            </Link>
          ))}
        </Printout>
      </View>
    </>
  );
}
