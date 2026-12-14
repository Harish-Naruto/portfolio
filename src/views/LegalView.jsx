import Seo from "../components/Seo";
import { Printout, Line, Blank, View } from "../components/Printout";
import { person } from "../data/site";

const COPY = {
  privacy: {
    title: "privacy",
    path: "/privacy",
    description:
      "This site sets no cookies, but it does count visits and recognise returning browsers. Exactly what is measured, what is stored and what is not.",
    lines: [
      ["head", "PRIVACY"],
      ["blank"],
      ["body", "This site sets no cookies and has no accounts and no sign-up. It"],
      ["body", "does measure its own traffic, and the next section says how."],
      ["blank"],
      ["dim", "HOW VISITS ARE COUNTED"],
      ["body", "There is no cookie and no advertising network. Instead the page"],
      ["body", "reads properties your browser already exposes to every site: the"],
      ["body", "screen size, the time zone, the language list, the graphics card"],
      ["body", "name, the installed fonts, and how this machine draws a test image."],
      ["body", "Together those are distinctive enough to recognise the same"],
      ["body", "browser on a later visit, so a return reads as a return rather"],
      ["body", "than a stranger. That is the whole purpose."],
      ["blank"],
      ["body", "The combination is hashed into one opaque id. It is not linked to"],
      ["body", "a name, an email or an account, because I hold none of those."],
      ["body", "Clearing your site data will not reset it; changing browser,"],
      ["body", "machine or screen will."],
      ["blank"],
      ["dim", "WHAT IS RECORDED WITH IT"],
      ["body", "The pages opened and in what order, the time spent on each, the"],
      ["body", "site that linked you here, and the city and country your network"],
      ["body", "resolves to. Your IP address is hashed on arrival and the address"],
      ["body", "itself is never written down."],
      ["blank"],
      ["dim", "WHAT IS NOT COLLECTED"],
      ["body", "No keystrokes, no mouse recording, no screen capture, no reading"],
      ["body", "of anything you type. Nothing is sold, shared or sent to a third"],
      ["body", "party. The data sits in one small database that only I open."],
      ["blank"],
      ["dim", "OPTING OUT"],
      ["body", "Any content blocker that blocks third-party requests stops it,"],
      ["body", "and the site works exactly the same without it. You can also"],
      ["body", "email me and I will delete every row matching your visit."],
      ["blank"],
      ["dim", "WHAT IS STORED IN YOUR BROWSER"],
      ["body", "A session id, so one visit is not counted as several, and the"],
      ["body", "accent colour you pick with the theme command. Both are gone"],
      ["body", "when you close the tab."],
      ["blank"],
      ["dim", "WHAT THE HOST SEES"],
      ["body", "The service hosting these files keeps ordinary server logs, which"],
      ["body", "typically include an IP address, a timestamp and the page requested."],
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
