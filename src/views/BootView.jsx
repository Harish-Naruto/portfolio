import { Link } from "react-router-dom";
import { ArrowRight } from "@phosphor-icons/react";
import Seo from "../components/Seo";
import { AsciiBanner } from "../components/AsciiMark";
import { Printout, Line, Blank, View } from "../components/Printout";
import { useTypewriter, useStagger } from "../hooks/useTyped";
import { person, hero, stats, projects, education, seo } from "../data/site";
import { COMMANDS } from "../lib/commands";

/* ---------------------------------------------------------------------------
   BOOT  "/"
   The entry. Boots, states who this is, then hands over the command list.
   The headline types itself, because the first thing a visitor should learn
   is that this surface responds to typing.
   --------------------------------------------------------------------------- */
export default function BootView() {
  const headline = hero.headingLines.join(" ");
  const { shown, done } = useTypewriter(headline, { cps: 42, delay: 420 });
  const litCommands = useStagger(COMMANDS.length, { step: 40, delay: 1500 });

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: person.name,
    url: seo.url,
    email: `mailto:${person.email}`,
    jobTitle: person.role,
    address: { "@type": "PostalAddress", addressLocality: "Pune", addressCountry: "IN" },
    alumniOf: { "@type": "CollegeOrUniversity", name: education.school },
    sameAs: [person.github, person.linkedin, person.codechef],
  };

  return (
    <>
      <Seo path="/" jsonLd={jsonLd} />
      <View className="flex flex-col gap-400">
        <Printout step={90} delay={60} className="gap-0">
          <Line tone="dim">{`booting ${person.host}`}</Line>
        </Printout>

        {/* The banner sits outside the numbered column. At 390px the gutter
            is the difference between the wordmark fitting and being cut in
            half, and a line number on a picture earns nothing. */}
        <Printout numbered={false} delay={180}>
          <AsciiBanner className="py-100" />
        </Printout>

        <Printout start={2} step={90} delay={320} className="gap-0">
          <Line tone="good">{`[ ok ]  profile`}</Line>
          <Line tone="good">{`[ ok ]  work/      ${projects.length} projects`}</Line>
          <Line tone="good">{`[ ok ]  contact`}</Line>
        </Printout>

        {/* B5: the heading is capped at 680px and breaks where the thought
            breaks. Here it arrives a character at a time instead. */}
        <h1 className="heading-4 md:heading-2 max-w-hero">
          <span className="hero-gradient-text">{shown}</span>
          {done ? null : <span className="type-caret" aria-hidden="true" />}
        </h1>

        <p className="max-w-hero body-3 text-ink-muted">{hero.sub}</p>

        <dl className="grid max-w-hero grid-cols-2 gap-300 sm:grid-cols-4">
          {stats.map((stat) => (
            <div key={stat.key} className="flex flex-col gap-25">
              <dt className="caption-5 font-mono text-ink-dim">{stat.label}</dt>
              <dd className="title-2 font-mono text-ink">
                {stat.href ? (
                  <a
                    href={stat.href}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="transition duration-300 ease-base hover:text-accent"
                  >
                    {stat.value}
                  </a>
                ) : (
                  stat.value
                )}
              </dd>
              <p className="caption-5 text-ink-dim">{stat.note}</p>
            </div>
          ))}
        </dl>

        {/* The command list is the navigation, so it is the main content of
            the entry screen rather than a footnote under a hero. */}
        <nav aria-label="Commands" className="flex max-w-[920px] flex-col gap-100">
          <h2 className="font-mono caption-4 uppercase tracking-[0.14em] text-ink-dim">
            Type one of these, or press it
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
                      className="shrink-0 text-transparent transition duration-300 ease-base group-hover:text-accent"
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

        <Printout step={60} delay={2200}>
          <Blank />
          <Line tone="dim">Tab completes. Up and down walk your history.</Line>
        </Printout>
      </View>
    </>
  );
}
