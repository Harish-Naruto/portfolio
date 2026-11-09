import { Link } from "react-router-dom";
import { ArrowRight } from "@phosphor-icons/react";
import Seo from "../components/Seo";
import { AsciiBanner } from "../components/AsciiMark";
import { Printout, Line, Blank, View } from "../components/Printout";
import { useTypewriter, useStagger, useCounter } from "../hooks/useTyped";
import { person, hero, stats, projects, education, current, seo, isUnset } from "../data/site";
import { COMMANDS } from "../lib/commands";

/* One figure in the row under the headline. The number rolls up to its real
   value rather than arriving whole, which is the register the rest of the
   screen is already in: the boot log counts, the headline types, nothing on
   this page simply appears.

   It is timed to finish inside the arrival the page already has, between the
   headline typing itself and the command list staggering in, so it adds a
   different way of showing the numbers rather than another thing to wait
   for. Under reduced motion useCounter returns the final figure on the
   first render. */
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

/* ---------------------------------------------------------------------------
   BOOT  "/"
   The entry. Boots, states who this is, then hands over the command list.
   The headline types itself, because the first thing a visitor should learn
   is that this surface responds to typing.
   --------------------------------------------------------------------------- */
export default function BootView() {
  const headline = hero.headingLines.join(" ");
  /* 52 rather than 42 characters a second. The headline is 54 characters
     now, half again as long as the one this was tuned for, and at the old
     rate it was still being typed after the command list underneath it had
     finished arriving. The whole entry is one sequence, so the rate follows
     the length rather than the other way round. */
  const { shown, done } = useTypewriter(headline, { cps: 52, delay: 420 });

  /* The headshot slot stays empty until a real file is behind it, so the
     entry screen never renders a broken portrait. See person.photo. */
  const hasPhoto = Boolean(person.photo) && !isUnset(person.photo);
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
          {/* The current role belongs in the boot log rather than buried in
              the timeline. It is the first thing a stranger wants to know
              and the only line here that goes stale, so it names its own
              start date instead of saying "currently". */}
          <Line tone="good">{`[ ok ]  now/       ${current.org}, ${current.title.split(" · ")[1] || current.title}, since ${current.since}`}</Line>
          <Line tone="good">{`[ ok ]  contact`}</Line>
        </Printout>

        {/* B5: the heading is capped at 680px and breaks where the thought
            breaks. Here it arrives a character at a time instead. */}
        <h1 className="heading-4 md:heading-2 max-w-hero">
          <span className="hero-gradient-text">{shown}</span>
          {done ? null : <span className="type-caret" aria-hidden="true" />}
        </h1>

        <p className="max-w-hero body-3 text-ink-muted">{hero.sub}</p>

        {/* Who, and when. Above the stats because a recruiter decides whether
            to keep reading on these two facts, and they were previously only
            reachable through the FAQ. The portrait is omitted rather than
            faked while person.photo holds its placeholder. */}
        <div className="flex max-w-hero items-center gap-300 rounded-lg border border-line bg-surface px-300 py-200">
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
            {/* The separators are decoration, and at 390px each one was
                wrapping onto a line of its own between the facts. They are
                dropped below sm, where the facts already stack. */}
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

        <dl className="grid max-w-hero grid-cols-2 gap-300 sm:grid-cols-4">
          {stats.map((stat, i) => (
            <Stat key={stat.key} stat={stat} index={i} />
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

        {/* Six, because the boot log above it ends at five. The banner, the
            headline, the stats and the command list all sit outside the
            numbered column and so do not advance it. Adding a line to that
            log is the one edit that has to be mirrored here. */}
        <Printout start={6} step={60} delay={2200}>
          <Blank />
          <Line tone="dim">Tab completes. Up and down walk your history.</Line>
        </Printout>
      </View>
    </>
  );
}
