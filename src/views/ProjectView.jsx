import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "@phosphor-icons/react";
import Seo from "../components/Seo";
import ArchFlow from "../components/ArchFlow";
import NotFoundView from "./NotFoundView";
import { Printout, Line, View } from "../components/Printout";
import { Button, Chip, Rule, Wip } from "../components/primitives";
import { projects, person, seo } from "../data/site";

export default function ProjectView() {
  const { slug } = useParams();
  const index = projects.findIndex((p) => p.slug === slug);
  const project = projects[index];

  if (!project) return <NotFoundView />;

  const previous = projects[(index - 1 + projects.length) % projects.length];
  const next = projects[(index + 1) % projects.length];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareSourceCode",
    name: project.name,
    description: project.summary,
    codeRepository: project.repo,
    programmingLanguage: project.stack,
    author: { "@type": "Person", name: person.name, url: seo.url },
  };

  return (
    <>
      <Seo
        title={project.name}
        description={project.summary}
        path={`/projects/${project.slug}`}
        jsonLd={jsonLd}
      />

      <View className="flex flex-col gap-500">
        {/* ---------- masthead ---------- */}
        <Printout className="gap-100">
          <Line tone="dim">
            {`~/work/${project.id}-${project.slug}/README.md`}
          </Line>
          <h1 className="heading-4 md:heading-2 max-w-hero text-ink">{project.name}</h1>
          {/* Beside the tagline rather than beside the title, so the heading
              stays the heading and a reader meets the state while they are
              still reading what the thing is. */}
          <p className="m-0 flex max-w-hero flex-wrap items-baseline gap-200 body-3 text-ink-muted">
            {project.tagline}
            {project.wip ? <Wip /> : null}
          </p>
          <div className="flex flex-wrap gap-50 pt-100">
            {project.stack.map((item) => (
              <Chip key={item}>{item}</Chip>
            ))}
          </div>
        </Printout>

        {/* ---------- the one picture, where there is a real one ---------- */}
        {project.shot ? (
          <figure className="printed m-0 flex flex-col gap-75" data-printed="true">
            <img
              src={project.shot}
              alt={project.shotAlt}
              width="1280"
              height="720"
              className="w-full rounded-xl border border-line"
            />
            <figcaption className="caption-5 text-ink-dim">
              The deployed client, captured from {project.demo}
            </figcaption>
          </figure>
        ) : null}

        <div className="flex flex-col gap-500 lg:flex-row lg:gap-700">
          <article className="flex min-w-0 max-w-prose flex-1 flex-col gap-500">
            <Printout start={5} delay={220} className="gap-200">
              <h2 className="m-0 heading-6 text-accent">
                <span aria-hidden="true"># </span>The brief
              </h2>
              <p className="m-0 body-3 text-ink-muted">{project.problem}</p>
            </Printout>

            <Printout start={7} delay={320} className="gap-100">
              <h2 className="m-0 heading-6 text-accent">
                <span aria-hidden="true"># </span>What I built
              </h2>
              <p className="m-0 pb-100 body-3 text-ink-muted">{project.summary}</p>
              {project.bullets.map((bullet) => (
                <p key={bullet} className="m-0 flex gap-100 py-25">
                  <span className="shrink-0 font-mono body-6 text-accent" aria-hidden="true">
                    →
                  </span>
                  <span className="body-6 text-ink-muted">{bullet}</span>
                </p>
              ))}
            </Printout>


            <Printout start={9 + project.bullets.length} delay={420} className="gap-300">
              <h2 className="m-0 heading-6 text-accent">
                <span aria-hidden="true"># </span>Decisions
              </h2>
              {project.decisions.map((decision) => (
                <div key={decision.title} className="flex flex-col gap-50">
                  <h3 className="m-0 title-2 text-ink">{decision.title}</h3>
                  <p className="m-0 body-6 text-ink-muted">{decision.body}</p>
                </div>
              ))}
            </Printout>

            <div className="flex flex-wrap gap-100">
              <Button href={project.repo}>
                Read the source
                <ArrowUpRight size={16} weight="bold" aria-hidden="true" />
              </Button>
              {project.demo ? (
                <Button variant="ghost" href={project.demo}>
                  Open the live build
                  <ArrowUpRight size={16} weight="bold" aria-hidden="true" />
                </Button>
              ) : null}
              {project.clientRepo ? (
                <Button variant="ghost" href={project.clientRepo}>
                  Client repository
                  <ArrowUpRight size={16} weight="bold" aria-hidden="true" />
                </Button>
              ) : null}
            </div>
          </article>

          <aside className="flex shrink-0 flex-col gap-300 lg:w-[360px]">
            {/* Keyed so walking from one case study to the next runs the
                walkthrough again. Projects tend to have the same number of
                stages, so without it React reuses the component and the
                next diagram arrives already finished. */}
            <ArchFlow
              key={project.slug}
              arch={project.arch}
              label="Data path"
            />

            <dl className="m-0 flex flex-col gap-100">
              <div className="flex justify-between gap-200 font-mono body-6">
                <dt className="text-ink-dim">Year</dt>
                <dd className="m-0 text-ink">{project.year}</dd>
              </div>
              <div className="flex justify-between gap-200 font-mono body-6">
                <dt className="text-ink-dim">Role</dt>
                <dd className="m-0 text-ink">{project.role}</dd>
              </div>
              {/* Spelled out here. The bracket in the masthead is the glance;
                  this is the row someone scanning the facts will read. */}
              {project.wip ? (
                <div className="flex justify-between gap-200 font-mono body-6">
                  <dt className="text-ink-dim">Status</dt>
                  <dd className="m-0 text-accent">in progress</dd>
                </div>
              ) : null}
              <div className="flex justify-between gap-200 font-mono body-6">
                <dt className="text-ink-dim">Index</dt>
                <dd className="m-0 text-ink">
                  {project.id} of {String(projects.length).padStart(2, "0")}
                </dd>
              </div>
            </dl>
          </aside>
        </div>

        {/* ---------- a way back from every page ---------- */}
        <div>
          <Rule className="mb-300" />
          <nav aria-label="Other projects" className="grid gap-100 md:grid-cols-3">
            <Link
              to={`/projects/${previous.slug}`}
              className="group flex flex-col gap-50 rounded-xl border border-line bg-surface px-200 py-200 transition duration-300 ease-base hover:bg-surface-2"
            >
              <span className="flex items-center gap-50 font-mono caption-5 uppercase tracking-[0.14em] text-ink-dim">
                <ArrowLeft
                  size={12}
                  weight="bold"
                  aria-hidden="true"
                  className="transition duration-300 ease-base group-hover:-translate-x-25 group-hover:text-accent"
                />
                open {previous.id}
              </span>
              <span className="title-3 text-ink">{previous.name}</span>
            </Link>

            <Link
              to={`/projects/${next.slug}`}
              className="group flex flex-col gap-50 rounded-xl border border-line bg-surface px-200 py-200 transition duration-300 ease-base hover:bg-surface-2"
            >
              <span className="flex items-center gap-50 font-mono caption-5 uppercase tracking-[0.14em] text-ink-dim">
                open {next.id}
                <ArrowRight
                  size={12}
                  weight="bold"
                  aria-hidden="true"
                  className="transition duration-300 ease-base group-hover:translate-x-25 group-hover:text-accent"
                />
              </span>
              <span className="title-3 text-ink">{next.name}</span>
            </Link>

            <Link
              to="/work"
              className="flex flex-col gap-50 rounded-xl border border-line bg-surface px-200 py-200 transition duration-300 ease-base hover:bg-surface-2"
            >
              <span className="font-mono caption-5 uppercase tracking-[0.14em] text-ink-dim">
                Or type
              </span>
              <span className="title-3 font-mono text-accent">work</span>
            </Link>
          </nav>
        </div>
      </View>
    </>
  );
}
