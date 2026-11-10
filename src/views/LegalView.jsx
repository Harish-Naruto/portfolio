import Seo from "../components/Seo";
import { Printout, Line, Blank, View } from "../components/Printout";
import { person } from "../data/site";

/* ---------------------------------------------------------------------------
   B10 legal pages. Short, true, and specific to what this site actually does,
   which is almost nothing: it is static, it sets no cookies, and it runs no
   analytics. Saying so plainly is more useful than a generic template.
   --------------------------------------------------------------------------- */
const COPY = {
  privacy: {
    title: "privacy",
    path: "/privacy",
    description:
      "This site is static, sets no cookies and runs no analytics. What the browser stores and what the host logs, in plain terms.",
    lines: [
      ["head", "PRIVACY"],
      ["blank"],
      ["body", "This site is a static page. It sets no cookies, runs no analytics,"],
      ["body", "and has no accounts, no forms and no database."],
      ["blank"],
      ["dim", "WHAT IS STORED IN YOUR BROWSER"],
      ["body", "Nothing. The accent colour you pick with the theme command lives in"],
      ["body", "memory for the length of the visit and is gone when you close the tab."],
      ["blank"],
      ["dim", "WHAT THE HOST SEES"],
      ["body", "The service hosting these files keeps ordinary server logs, which"],
      ["body", "typically include an IP address, a timestamp and the page requested."],
      ["body", "I do not read them and I cannot connect them to a person."],
      ["blank"],
      ["dim", "WHAT LEAVES THIS PAGE"],
      ["body", "Fonts load from Google Fonts, so a visit tells Google a font was"],
      ["body", "requested. Links out to GitHub, LinkedIn and CodeChef are ordinary"],
      ["body", "links, and those sites apply their own policies once you arrive."],
      ["blank"],
      ["dim", "GETTING IN TOUCH"],
      ["body", "If you email me, I keep that email in my inbox. Ask me to delete it"],
      ["body", "and I will."],
    ],
  },
  terms: {
    title: "terms",
    path: "/terms",
    description:
      "Terms of use for a personal portfolio: the content is mine, the code behind the projects is on GitHub under its own licences, and nothing here is a warranty.",
    lines: [
      ["head", "TERMS"],
      ["blank"],
      ["body", "This is a personal portfolio. Read it, link to it, quote it."],
      ["blank"],
      ["dim", "THE CONTENT"],
      ["body", "The writing and the design on this site are mine. The source code for"],
      ["body", "each project lives in its own public repository on GitHub, under"],
      ["body", "whatever licence that repository states. The repository wins."],
      ["blank"],
      ["dim", "ACCURACY"],
      ["body", "Everything here traces to my CV or to a public repository, and I keep"],
      ["body", "it current. Dates, ratings and project details can still go stale."],
      ["body", "Nothing on this page is a warranty, and nothing here is an offer."],
      ["blank"],
      ["dim", "LINKS OUT"],
      ["body", "Links to GitHub, LinkedIn, CodeChef and deployed demos point at"],
      ["body", "services I do not control. I am not responsible for what they do."],
      ["blank"],
      ["dim", "CORRECTIONS"],
      ["body", "Found something wrong? Tell me and I will fix it."],
    ],
  },
};

export default function LegalView({ kind = "privacy" }) {
  const doc = COPY[kind] || COPY.privacy;

  return (
    <>
      <Seo title={doc.title} description={doc.description} path={doc.path} />
      <View title={doc.title} className="max-w-prose">
        <Printout step={26} className="gap-0">
          {doc.lines.map(([tone, text], i) =>
            tone === "blank" ? (
              // eslint-disable-next-line react/no-array-index-key
              <Blank key={i} />
            ) : (
              // eslint-disable-next-line react/no-array-index-key
              <Line key={i} tone={tone}>
                {text}
              </Line>
            )
          )}
          <Blank />
          <Line tone="dim">
            {"Questions about either: "}
            <a
              href={`mailto:${person.email}`}
              className="text-accent underline decoration-line-strong underline-offset-4"
            >
              {person.email}
            </a>
          </Line>
        </Printout>
      </View>
    </>
  );
}
