import { current, experience, learning } from "../data/site";
import github from "../data/github.json";

/* ===========================================================================
   NOW

   Two panes: what pays, and what is being read. Built from the short forms
   rather than the full sentences, because this page is read standing up.
   The paragraphs still live on the project pages, where someone has already
   decided to spend the time.

   The one date is github.capturedAt, printed in the status line. A now page
   is a claim about the present, and that stamp is the only thing on it that
   lets a reader test the claim, which is what made the old version of this
   page weaker than no page at all.
   =========================================================================== */

/* The day job only. The club is still running and still on `timeline`,
   where the uptime bars put it next to everything else; this pane is the
   one thing being worked on most days, and a second heading under it made
   the page a list of roles again rather than a picture of a week. */
function roles() {
  return experience
    .filter((job) => job.org === current.org)
    .map((job) => ({
      key: job.org,
      head: `${job.org} · ${job.role.split(" · ")[0]}`,
      sub: `since ${job.period.replace(/ to present$/, "")}`,
      items: job.tasks || [],
    }));
}

export function panes() {
  return [
    {
      id: 0,
      name: "work",
      active: true,
      groups: roles(),
    },
    {
      id: 1,
      name: "learning",
      active: false,
      /* Titles carry the subject, the body says what about it is actually
         interesting. Kept, because dropping them left four bare nouns that
         could have been anybody's reading list. */
      groups: [
        {
          key: "reading",
          head: "reading into",
          sub: "outside work",
          items: learning.map((item) => item.title),
          notes: learning.map((item) => item.body),
        },
      ],
    },
  ];
}

export const session = "now";
export const readOn = github.capturedAt;
