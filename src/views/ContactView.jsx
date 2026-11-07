import {
  ArrowUpRight,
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
];

export default function ContactView() {
  return (
    <>
      <Seo
        title="contact"
        description={`Reach Harish Narote by email at ${person.email}, or on GitHub, LinkedIn and CodeChef.`}
        path="/contact"
      />
      <View className="flex flex-col gap-400">
        <Printout className="gap-0">
          <Line tone="head">Tell me what you are building,</Line>
          <Line tone="head">and which part of it keeps breaking.</Line>
          <Blank />
          <Line tone="dim">
            {isUnset(person.openTo)
              ? "Email is the fastest way to reach me. I read everything that arrives with a real question in it."
              : `Open to ${person.openTo}.`}
          </Line>
        </Printout>

        <Printout step={60} delay={300} className="max-w-hero gap-50">
          {LINKS.map(({ key, Icon, label, value, href }) => (
            <a
              key={key}
              href={href}
              {...(href.startsWith("http") ? { target: "_blank", rel: "noreferrer noopener" } : {})}
              className={
                "flex items-center gap-200 rounded-xl border border-line bg-surface px-200 py-100 " +
                "transition duration-300 ease-base hover:bg-surface-2 " +
                "active:scale-[0.98] active:duration-200"
              }
            >
              <Icon size={18} weight="fill" aria-hidden="true" className="shrink-0 text-accent" />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="font-mono caption-5 uppercase tracking-[0.14em] text-ink-dim">
                  {label}
                </span>
                <span className="truncate font-mono body-6 text-ink">{value}</span>
              </span>
              <ArrowUpRight
                size={14}
                weight="bold"
                aria-hidden="true"
                className="shrink-0 text-ink-dim"
              />
            </a>
          ))}
        </Printout>

        <Printout delay={700}>
          <Line tone="dim">{`${person.location} · ${person.phone}`}</Line>
        </Printout>
      </View>
    </>
  );
}
