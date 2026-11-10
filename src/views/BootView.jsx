import { Link } from "react-router-dom";
import { ArrowRight, EnvelopeSimple } from "@phosphor-icons/react";
import Seo from "../components/Seo";
import { AsciiBanner } from "../components/AsciiMark";
import { Button } from "../components/primitives";
import { Printout, Line, Blank, View } from "../components/Printout";
import { useTypewriter, useStagger, useCounter } from "../hooks/useTyped";
import { person, hero, stats, projects, education, current, seo, isUnset } from "../data/site";
import { COMMANDS } from "../lib/commands";
import { asset } from "../lib/asset";

function Stat({ stat, index }) {
  const value = useCounter(stat.value, { duration: 820, delay: 260 + index * 70 });

  return (
    <div className="flex flex-col gap-25">
      <dt className="caption-5 font-mono text-ink-dim">{stat.label}</dt>
      <dd className="title-2 font-mono tabular-nums text-ink">
        {stat.href ? (
          <a
            href={stat.href}
            target="_blank"
            rel="noreferrer noopener"
            className="transition duration-300 ease-base hover:text-accent"
          >
            {value}
          </a>
        ) : (
          value
        )}
      </dd>
      <p className="caption-5 text-ink-dim">{stat.note}</p>
    </div>
  );
}

export default function BootView() {
  const headline = hero.headingLines.join(" ");
  const { shown, done } = useTypewriter(headline, { cps: 52, delay: 420 });

  /* The headshot slot stays empty until a real file is behind it, so the
     entry screen never renders a broken portrait. See person.photo. */
  const hasPhoto = Boolean(person.photo) && !isUnset(person.photo);

  const hasResume = Boolean(person.resumePdf) && !isUnset(person.resumePdf);
  const litCommands = useStagger(COMMANDS.length, { step: 40, delay: 1500 });

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: person.name,
    url: seo.url,
    email: `mailto:${person.email}`,
    jobTitle: person.role,
    address: { "@type": "PostalAddress", addressLocality: "Pune", addressCountry: "IN" },
    sameAs: [person.github, person.linkedin, person.codechef],
  };

  return (
    <>
      <Seo path="/" jsonLd={jsonLd} />
      <View className="flex flex-col gap-300 md:gap-400">
        <Printout step={90} delay={60} className="gap-0">
          <Line tone="dim">{`booting ${person.host}`}</Line>
        </Printout>

        <Printout numbered={false} delay={180}>
          <AsciiBanner className="py-50 md:py-100" />
        </Printout>

        <Printout start={2} step={90} delay={320} className="gap-0">
          <Line tone="good">{`[ ok ]  profile`}</Line>
          <Line tone="good">{`[ ok ]  work/ ${projects.length} projects`}</Line>
          <Line tone="good">{`[ ok ]  now/  ${current.org} ${current.title.split(" · ")[1] || current.title}, ${current.since.split(" ").pop()}`}</Line>
          <Line tone="good">{`[ ok ]  contact`}</Line>
        </Printout>

        {/* B5: the heading is capped at 680px and breaks where the thought
            breaks. Here it arrives a character at a time instead. */}
        <h1 className="heading-4 md:heading-2 max-w-hero">
          <span className="hero-gradient-text">{shown}</span>
          {done ? null : <span className="type-caret" aria-hidden="true" />}
        </h1>

        <div className="flex max-w-hero flex-wrap items-center gap-100">
          <Button
            href={hero.primary.href}
            className="min-h-[44px] px-200 md:min-h-0 md:px-100"
          >
            <EnvelopeSimple size={14} weight="fill" aria-hidden="true" />
            {hero.primary.label}
          </Button>

          <Button
            variant="ghost"
            to="/work"
            className="min-h-[44px] px-200 md:min-h-0 md:px-100"
          >
            See the work
            <ArrowRight size={13} weight="bold" aria-hidden="true" />
          </Button>

          <Button
            variant="ghost"
            href={asset(person.resumePdf)}
            disabled={!hasResume}
            disabledReason="No PDF published yet. Ask for a copy by email."
            className="min-h-[44px] px-200 md:min-h-0 md:px-100"
          >
            Résumé
          </Button>
        </div>

        <div className="flex max-w-hero items-center gap-300 rounded-lg border border-line bg-surface px-200 py-100 sm:px-300 sm:py-200">
          {hasPhoto ? (
            <img
              src={person.photo}
              alt={`${person.name}, portrait`}
              width={64}
              height={64}
              loading="lazy"
              decoding="async"
              className="h-[64px] w-[64px] shrink-0 rounded-lg object-cover"
            />
          ) : null}
          <div className="flex min-w-0 flex-col gap-25">
            <p className="m-0 title-2 text-ink">{person.name}</p>
            <p className="m-0 body-6 text-ink-muted">{person.role}</p>
            <p className="m-0 flex flex-wrap items-center gap-x-100 gap-y-0 font-mono caption-4 text-ink-dim">
              <span
                className="mr-50 h-[7px] w-[7px] shrink-0 rounded-full bg-good"
                aria-hidden="true"
              />
              <span className="text-good">{person.availabilityNow}</span>
              <span aria-hidden="true" className="hidden sm:inline">
                ·
              </span>
              <span className="basis-full sm:basis-auto">
                {person.availabilityNext}
              </span>
              <span aria-hidden="true" className="hidden sm:inline">
                ·
              </span>
              <span className="basis-full sm:basis-auto">
                {person.location}
              </span>
            </p>
          </div>
        </div>

        <p className="max-w-hero body-3 text-ink-muted">{hero.sub}</p>

        <dl className="grid max-w-hero grid-cols-2 gap-300 sm:grid-cols-4">
          {stats.map((stat, i) => (
            <Stat key={stat.key} stat={stat} index={i} />
          ))}
        </dl>

        {/* The command list is the navigation, so it is the main content of
            the entry screen rather than a footnote under a hero. */}
        <nav aria-label="Commands" className="flex max-w-[920px] flex-col gap-100">
          <h2 className="font-mono caption-4 uppercase tracking-[0.14em] text-ink-dim">
            Type a command, or click one
          </h2>
          <ul className="grid list-none grid-cols-1 gap-50 p-0 md:grid-cols-2">
            {COMMANDS.map((command, i) => (
              <li
                key={command.name}
                className="printed"
                data-printed={i < litCommands}
              >
                {command.path ? (
                  <Link
                    to={command.path}
                    className="group flex items-baseline gap-200 rounded-lg px-100 py-75 transition duration-300 ease-base hover:bg-surface"
                  >
                    <span className="w-[108px] shrink-0 font-mono body-6 text-accent">
                      {command.usage}
                    </span>
                    <span className="min-w-0 flex-1 body-6 text-ink-muted">
                      {command.blurb}
                    </span>
                    <ArrowRight
                      size={13}
                      weight="bold"
                      aria-hidden="true"
                      className="shrink-0 text-transparent transition duration-300 ease-base group-hover:translate-x-25 group-hover:text-accent"
                    />
                  </Link>
                ) : (
                  <p className="m-0 flex items-baseline gap-200 px-100 py-75">
                    <span className="w-[108px] shrink-0 font-mono body-6 text-accent">
                      {command.usage}
                    </span>
                    <span className="min-w-0 flex-1 body-6 text-ink-muted">
                      {command.blurb}
                    </span>
                  </p>
                )}
              </li>
            ))}
          </ul>
        </nav>

        <Printout start={6} step={60} delay={2200}>
          <Blank />
          <Line tone="dim">Tab completes a command. Up and down walk your history.</Line>
        </Printout>
      </View>
    </>
  );
}
