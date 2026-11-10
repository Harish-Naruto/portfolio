import { Link } from "react-router-dom";
import Seo from "../components/Seo";
import { Printout, Line, Blank, View } from "../components/Printout";
import { useStagger } from "../hooks/useTyped";
import { person, education, experience, current, tagline, method, stats } from "../data/site";
import github from "../data/github.json";

/* Months between the start of the degree and now, as a terminal uptime. */
function studyUptime() {
  const [y, m] = education.started.split("-").map(Number);
  const now = new Date();
  const months = (now.getFullYear() - y) * 12 + (now.getMonth() + 1 - m);
  const years = Math.floor(months / 12);
  const rest = months % 12;
  return `${years} years, ${rest} months`;
}

/* The palette strip neofetch prints at the foot of its output. Decorative,
   so it is hidden from the accessibility tree. */
const SWATCHES = [
  "bg-ink",
  "bg-ink-muted",
  "bg-ink-dim",
  "bg-accent",
  "bg-good",
  "bg-danger",
  "bg-line-strong",
  "bg-surface-3",
];

function Spec({ label, children }) {
  return (
    <div className="flex flex-wrap gap-x-200 gap-y-0">
      <dt className="w-[96px] shrink-0 font-mono body-6 text-accent">{label}</dt>
      <dd className="m-0 min-w-0 flex-1 font-mono body-6 text-ink-muted">{children}</dd>
    </div>
  );
}

/* ---------------------------------------------------------------------------
   ABOUT  "/about"
   Laid out the way neofetch prints: the picture on the left, the machine's
   specification on the right, the palette underneath. Every row is a real
   fact read from site.js or from the dated GitHub snapshot.
   --------------------------------------------------------------------------- */
export default function AboutView() {
  const words = tagline.flatMap((line) => line.split(" "));
  const lit = useStagger(words.length, { step: 90, delay: 1100, cap: 40 });

  let cursor = -1;

  return (
    <>
      <Seo
        title="about"
        description={`${person.name}, ${person.role} in ${person.location}. Computer Engineering, writing Go and C++.`}
        path="/about"
      />
      <View title="about — who I am" className="flex flex-col gap-500">
        {/* ---------- the neofetch block ---------- */}
        <Printout step={60}>
          <div className="flex flex-col gap-300 sm:flex-row sm:gap-400">
            <img
              src={github.avatar}
              alt={`${person.name}, from his GitHub profile`}
              width="160"
              height="160"
              className="size-[136px] shrink-0 rounded-xl border border-line object-cover sm:size-[168px]"
            />

            <div className="flex min-w-0 flex-col gap-100">
              <p className="m-0 font-mono body-5">
                <span className="text-good">guest</span>
                <span className="text-ink-dim">@</span>
                <span className="text-accent">{person.host}</span>
              </p>
              <p className="m-0 font-mono body-6 text-ink-dim" aria-hidden="true">
                ────────────────────────
              </p>

              <dl className="m-0 flex flex-col gap-25">
                <Spec label="OS">{education.degree}</Spec>
                <Spec label="Host">{education.location}</Spec>
                <Spec label="Kernel">Go · C++ · TypeScript</Spec>
                <Spec label="Uptime">{studyUptime()}</Spec>
                <Spec label="Packages">{`${github.publicRepos} public, ${github.ownedRepos} own`}</Spec>
                <Spec label="Shell">zsh</Spec>
                <Spec label="Terminal">{person.host}</Spec>
                <Spec label="CPU">{person.role}</Spec>
                {/* Read from stats rather than written out again, so the
                    rating has one place to change when it moves. */}
                <Spec label="Rated">
                  {`CodeChef ${stats[0].value} · ${stats[0].note.split(" · ")[0]} · LeetCode @${person.leetcodeUser}`}
                </Spec>
                <Spec label="Role">{`${current.org} · ${current.title.split(" · ")[1] || current.title}, since ${current.since}`}</Spec>
                <Spec label="Also">{`${experience[1].role.split(" · ")[0]}, ${experience[1].org}`}</Spec>
              </dl>

              <div className="mt-100 flex gap-25" aria-hidden="true">
                {SWATCHES.map((tone) => (
                  <span key={tone} className={`h-[14px] w-[26px] ${tone}`} />
                ))}
              </div>
            </div>
          </div>
        </Printout>

        {/* ---------- who that is, in the first person ----------
            Everything else on this page is a readout: a specification, a
            byte count, a process. None of them says what the person behind
            them is like to work with, and a page headed "about" that never
            uses the word I is a page that answered the wrong question. */}
        <Printout numbered={false} step={90} delay={260} className="max-w-prose gap-200">
          {person.bio.map((paragraph) => (
            <p key={paragraph} className="m-0 body-3 text-ink-muted">
              {paragraph}
            </p>
          ))}
        </Printout>

        {/* ---------- languages, by bytes ---------- */}
        <Printout start={2} delay={320}>
          <Line tone="head">{`$ cloc --github ${github.user}`}</Line>
          {github.languages.map((lang) => (
            <p key={lang.name} className="m-0 flex flex-wrap gap-x-200 font-mono body-6">
              <span className="w-[112px] shrink-0 text-ink-muted">{lang.name}</span>
              <span className="text-ink">{`${lang.share}%`}</span>
            </p>
          ))}
          <Blank />
          <Line tone="dim">
            Share of bytes across {github.ownedRepos} own repositories, read{" "}
            {github.capturedAt}. Bytes flatter the front end: a React app is
            simply more characters than a Go service doing more work.
          </Line>
        </Printout>

        {/* ---------- the one large type moment ---------- */}
        <section aria-labelledby="tagline-heading" className="max-w-hero">
          <h2 id="tagline-heading" className="sr-only">
            Why concurrency is the part worth getting right
          </h2>
          <p className="heading-5 md:heading-3">
            {tagline.map((line, lineIndex) => (
              <span key={line} className="block">
                {line.split(" ").map((word) => {
                  cursor += 1;
                  return (
                    <span
                      key={`${lineIndex}-${word}-${cursor}`}
                      className="tagline-word"
                      data-lit={cursor < lit}
                    >
                      {word}{" "}
                    </span>
                  );
                })}
              </span>
            ))}
          </p>
        </section>

        {/* ---------- method ---------- */}
        <div className="flex flex-col gap-200">
          <h2 className="m-0 font-mono caption-4 uppercase tracking-[0.14em] text-ink-dim">
            How I start, every time
          </h2>
          <ol className="m-0 grid list-none grid-cols-1 gap-200 p-0 md:grid-cols-3">
            {method.map((step) => (
              <li
                key={step.step}
                className="flex flex-col gap-100 rounded-xl border border-line bg-surface px-200 py-200"
              >
                <span className="font-mono body-5 text-accent">{step.step}</span>
                <h3 className="m-0 title-3 text-ink">{step.title}</h3>
                <p className="m-0 body-6 text-ink-muted">{step.body}</p>
              </li>
            ))}
          </ol>
        </div>

        {/* Derived, not counted by hand. The block above prints a heading,
            one row per language and two closing lines, so a language
            appearing or leaving the GitHub snapshot used to collide this
            number with the one before it. */}
        <Printout start={5 + github.languages.length} delay={400}>
          <Line tone="dim">
            {"Next: "}
            <Link to="/now" className="text-accent underline decoration-line-strong underline-offset-4">
              now
            </Link>
            {" for what I am doing this month, "}
            <Link to="/work" className="text-accent underline decoration-line-strong underline-offset-4">
              work
            </Link>
            {" for the projects, or "}
            <Link to="/contact" className="text-accent underline decoration-line-strong underline-offset-4">
              contact
            </Link>
            {" to reach me."}
          </Line>
        </Printout>
      </View>
    </>
  );
}
