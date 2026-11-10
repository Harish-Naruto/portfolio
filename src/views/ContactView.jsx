import {
  ArrowUpRight,
  Code,
  EnvelopeSimple,
  GithubLogo,
  LinkedinLogo,
  Trophy,
} from "@phosphor-icons/react";
import Seo from "../components/Seo";
import { Printout, Line, Blank, View } from "../components/Printout";
import { person, isUnset } from "../data/site";

const LINKS = [
  {
    key: "email",
    Icon: EnvelopeSimple,
    label: "email",
    value: person.email,
    href: `mailto:${person.email}`,
  },
  {
    key: "github",
    Icon: GithubLogo,
    label: "github",
    value: `github.com/${person.githubUser}`,
    href: person.github,
  },
  {
    key: "linkedin",
    Icon: LinkedinLogo,
    label: "linkedin",
    value: "linkedin.com/in/harish narote",
    href: person.linkedin,
  },
  {
    key: "codechef",
    Icon: Trophy,
    label: "codechef",
    value: `codechef.com/users/${person.handle}`,
    href: person.codechef,
  },
  {
    key: "leetcode",
    Icon: Code,
    label: "leetcode",
    value: `leetcode.com/u/${person.leetcodeUser}`,
    href: person.leetcode,
  },
];

export default function ContactView() {
  return (
    <>
      <Seo
        title="contact"
        description={`Reach Harish Narote by email at ${person.email}, or on GitHub, LinkedIn and CodeChef.`}
        path="/contact"
      />
      <View title="contact — how to reach me" className="flex flex-col gap-400">
        <Printout className="gap-0">
          <Line tone="head">Tell me what you are building,</Line>
          <Line tone="head">and which part of it keeps breaking.</Line>
          <Blank />
          {/* The availability line is a fact from site.js; the sentence
              after it is the same either way, because "email me" does not
              stop being true when the first half is unset. */}
          <Line tone="dim">
            {isUnset(person.openTo) ? "" : `Open to ${person.openTo}. `}
            Email is the fastest way to reach me, and anything that arrives
            with a real question in it gets a real answer.
          </Line>
        </Printout>

        <Printout start={5} step={60} delay={300} className="max-w-hero gap-50">
          {LINKS.map(({ key, Icon, label, value, href }) => (
            <a
              key={key}
              href={href}
              {...(href.startsWith("http") ? { target: "_blank", rel: "noreferrer noopener" } : {})}
              className={
                "group flex items-center gap-200 rounded-xl border border-line bg-surface px-200 py-100 " +
                "transition duration-300 ease-base hover:bg-surface-2 " +
                "active:scale-[0.98] active:duration-200"
              }
            >
              <Icon size={18} weight="fill" aria-hidden="true" className="shrink-0 text-accent" />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="font-mono caption-5 uppercase tracking-[0.14em] text-ink-dim">
                  {label}
                </span>
                {/* break-all rather than truncate. The card is unchanged in
                    every other respect; this is the one value on the page
                    that has to survive a 390px screen intact, and `truncate`
                    was cutting it off mid address:

                      harishnarote7@gmail.com -> harishnarote7@gmai...

                    The whole page exists to hand over that address. It wraps
                    to a second line on a narrow screen now, which costs the
                    card a few pixels of height and nothing else. */}
                <span className="break-all font-mono body-6 text-ink">{value}</span>
              </span>
              {/* Up and to the right, because that is where the link goes */}
              <ArrowUpRight
                size={14}
                weight="bold"
                aria-hidden="true"
                className={
                  "shrink-0 text-ink-dim transition duration-300 ease-base " +
                  "group-hover:-translate-y-25 group-hover:translate-x-25 group-hover:text-accent"
                }
              />
            </a>
          ))}
        </Printout>

        <Printout start={5 + LINKS.length} delay={700}>
          <Line tone="dim">{`${person.location} · ${person.phone}`}</Line>
        </Printout>
      </View>
    </>
  );
}
