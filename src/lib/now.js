import { current, experience, learning } from "../data/site";
import github from "../data/github.json";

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
