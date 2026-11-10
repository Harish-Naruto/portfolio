/* ===========================================================================
   SINGLE SOURCE OF TRUTH

   Facts come from three places and nowhere else:
     - resume.md
     - github.md, the profile README
     - the public GitHub account Harish-Naruto, read on 9 November 2026
       (repository READMEs, languages, homepage links, push dates)

   >>> FILL THESE IN <<<
   Values written as {{like_this}} are facts no source could supply. Search
   for "{{". Until a value is replaced the UI hides or disables whatever
   depends on it, so the page never ships a dead link or a made up claim.
   =========================================================================== */

export const PLACEHOLDER = /^\{\{.*\}\}$/;
export const isUnset = (v) => typeof v === "string" && PLACEHOLDER.test(v);

export const person = {
  name: "Harish Narote",
  handle: "mr_forgotten",
  role: "Backend and distributed systems developer",
  location: "Pune, India",
  email: "harishnarote7@gmail.com",
  phone: "+91 8668673365",
  github: "https://github.com/Harish-Naruto",
  githubUser: "Harish-Naruto",
  linkedin: "https://linkedin.com/in/harish-narote-600717339",
  codechef: "https://www.codechef.com/users/mr_forgotten",
  leetcode: "https://leetcode.com/u/leandraw005/",
  leetcodeUser: "leandraw005",

  /* The shell prompt host. Not a live domain, just the identity string the
     terminal prints. */
  host: "harish.dev",

  /* Drop a PDF at public/harish-narote-resume.pdf and set this to
     "/harish-narote-resume.pdf". Until then the control renders disabled
     and the resume view offers email instead. */
  resumePdf: "/harish_s_Resume.pdf",

  /* Drop a clear, well lit headshot at public/harish-narote.jpg and set this
     to "/harish-narote.jpg". While it holds the placeholder the entry screen
     renders the name and availability without a portrait, rather than a
     broken image. The GitHub avatar is deliberately not the fallback: it is
     a backlit silhouette, which is fine as a profile picture and useless as
     the first picture of you a stranger sees. */
  photo: "{{headshot_path}}",

  /* Shown by the `contact` command, the status panel and the FAQ. */
  availability: "Open to backend and distributed systems work.",
  openTo: "backend and distributed systems work",

  /* Stated on the entry screen. This used to live only in FAQ answer 01,
     behind a command and an accordion, which is three decisions deep for
     the two facts every recruiter needs first: what you want, and when you
     are free. Both lines go stale on a known date, so they name it. */
  availabilityNow: "Available for backend internships and part time roles",
  availabilityNext: "Full time from 2027, when the B.E. completes",

  /* The about page opens with this. Two short paragraphs in the first
     person, because every other block on that page is a readout, and a
     reader should meet a person somewhere before meeting a process table. */
  bio: [
    "I am Harish, a Computer Engineering student in Pune and an intern at PTC. The work I reach for is the kind with more than one thing happening at once: a service several callers write to, a pipeline that has to keep its promises while one dependency is slow.",
    "Most of what I build is Go, most of what I compete in is C++, and the part I enjoy most comes before either of them, deciding where the boundary goes and what it is allowed to let through. Outside the degree I run the algorithms track for my college coding club, which has taught me more about explaining a design than building one ever did.",
  ],
};

/* ---------------------------------------------------------------------------
   WHAT IS HAPPENING NOW
   The `now` command. Everything here has a date attached, because a page
   that says "currently" without one is a page that was true once.
   --------------------------------------------------------------------------- */
export const current = {
  org: "PTC",
  title: "Intern",
  since: "July 2026",
  summary:
    "Test automation and AI tooling at PTC: a unified MCP setup the team now writes its tests with, a context server isolated from the runner, and Allure reporting wired through GitLab CI.",
  bullets: [
    "Engineered a unified MCP setup for AI assisted test generation that drives both Claude and GitHub Copilot from one configuration. The team adopted it as its standard workflow for writing new tests.",
    "Isolated the MCP context server from the Playwright runner, so generating a test can never interfere with a live run.",
    "Automated onboarding with a one command Bash script that builds the whole environment from scratch.",
    "Added an Allure reporting stage to the GitLab CI/CD pipeline, so every run produces a visual report instead of a wall of console output.",
  ],
};

/* github.md, Currently Learning. Read 9 November 2026. */
export const learning = [
  {
    title: "Distributed systems",
    body: "Consensus, fault tolerance, and what execution actually means under partial failure.",
  },
  {
    title: "Retries and idempotency",
    body: "Where a retry is free, where it is a duplicate, and what “exactly once” really costs to claim.",
  },
  {
    title: "Production concerns",
    body: "Backpressure, observability, and degrading gracefully instead of falling over.",
  },
  {
    title: "Go in depth",
    body: "Concurrency patterns, context propagation, and testing discipline.",
  },
];

/* ---------------------------------------------------------------------------
   HERO
   B5: the heading breaks where the thought breaks, and is capped at 680px.
   A4: exactly one primary action above the fold. GitHub lives in the nav and
   in the terminal, so it never competes with it.
   --------------------------------------------------------------------------- */
export const hero = {
  headingLines: ["Systems that stay correct", "when everyone writes at once"],
  sub: "I am a Computer Engineering student in Pune, interning at PTC since July 2026. Go and gRPC carry most of what I build: a DAG workflow engine that streams work to stateless workers, a Snowflake ID service, a mutex guarded game server, a CRDT editor. C++ is where I compete.",
  primary: { label: "Email Harish", href: "mailto:harishnarote7@gmail.com" },
};

/* B11 tagline reveal. Lines are short enough to hold their shape at 390px,
   so the word by word activation never fights a rewrap. */
export const tagline = [
  "The bugs that hurt are",
  "rarely logic errors.",
  "They are two things",
  "touching one state",
  "at the same moment.",
];

export const stats = [
  {
    key: "codechef",
    label: "CodeChef",
    value: "1516",
    note: "2★ max · mr_forgotten",
    href: "https://www.codechef.com/users/mr_forgotten",
  },
  {
    key: "repos",
    label: "Public repos",
    value: "26",
    note: "on GitHub",
    href: "https://github.com/Harish-Naruto",
  },
];

export const method = [
  {
    step: "01",
    title: "Find the state that moves",
    body: "Map what is shared, who writes to it, and when. The contention points decide the architecture; the framework is a detail that follows.",
  },
  {
    step: "02",
    title: "Pick the smallest primitive that holds",
    body: "A mutex, a queue, a CRDT, a TTL key, a bit layout. The one worth having is the simplest thing that makes the race impossible rather than merely unlikely.",
  },
  {
    step: "03",
    title: "Make the boundaries explicit",
    body: "Split the control plane from the data plane, put a queue or a stream between them, and let each side fail without taking the other down.",
  },
];

/* The project list lives in its own module because it is long and has a
   shape of its own. Re-exported here so every view keeps one import. */
export { projects } from "./projects.js";

/* ---------------------------------------------------------------------------
   EXPERIENCE
   Newest first. The PTC internship is industry work in a different register
   from the rest of this site, so it says plainly what it was.
   --------------------------------------------------------------------------- */
export const experience = [
  {
    org: "PTC",
    role: "Intern",
    period: "July 2026 to present",
    /* Machine readable, so the timeline can work out how long this has
       been running instead of carrying a number that goes stale. */
    started: "2026-07",
    unit: "ptc.service",
    /* The bullets, as short as they go without becoming untrue. The
       timeline prints these; the now page keeps the full sentences. A page
       about shape should not also be the page about detail. */
    tasks: [
      "MCP test generation",
      "context server isolation",
      "one command onboarding",
      "Allure in GitLab CI",
    ],
    summary: "Making the team’s tests quicker to write and easier to trust.",
    bullets: [
      "Engineered a unified MCP setup for AI assisted test generation that drives both Claude and GitHub Copilot from one configuration. The team adopted it as its standard workflow for writing new tests.",
      "Isolated the MCP context server from the Playwright runner, so generating a test can never interfere with a live run.",
      "Automated onboarding with a one command Bash script that builds the whole environment from scratch.",
      "Added an Allure reporting stage to the GitLab CI/CD pipeline, giving the team a visual report for every pipeline run.",
    ],
  },
  {
    org: "Call of Code",
    role: "DSA Head · official coding club",
    period: "March 2025 to present",
    started: "2025-03",
    unit: "callofcode.service",
    tasks: ["DSA sessions", "monthly contests", "club hackathons", "the club platform"],
    summary: "Teaching the algorithms track, and running the software the club depends on.",
    bullets: [
      "Lead DSA sessions on algorithms, complexity analysis and optimisation, walking peer groups through the reasoning rather than the answer.",
      "Run monthly contests on HackerRank to drive participation and track how the community is actually progressing.",
      "Organise the club hackathons alongside the rest of the committee, and ship the platform the club itself runs on.",
    ],
  },
];

/* The institution is deliberately absent, and should stay absent. This site
   is meant to outlast the degree: naming a college dates the whole page to
   one chapter, and a reader who wants it can ask. The qualification, the
   grade and the dates are the parts that keep their meaning afterwards.

   There is no `school` or `shortSchool` field, so nothing can print one by
   accident. The Person schema on the entry screen carries no alumniOf for
   the same reason. */
export const education = {
  degree: "B.E. in Computer Engineering",
  location: "Pune, India",
  period: "Aug 2023 to 2027, expected",
  /* The start, machine readable, so the about readout can count the time
     since rather than carrying a number that goes stale. */
  started: "2023-08",
};

/* ---------------------------------------------------------------------------
   SKILLS

   Twenty five, down from forty seven, on one rule: every row has to be
   backed by a project on this site, by the PTC internship, or by the
   contests. Nothing here is listed because it was once installed.

   What went, and why it was costing more than it earned:

     Git, Linux, pnpm, Turborepo    every engineer has these. Listing them
                                    invites the reader to assume the rest of
                                    the list is padded to the same standard.
     the CS fundamentals group      data structures and operating systems are
                                    coursework, not a stack. On a page headed
                                    `stack` they read as a student filling
                                    space. The C++ and contests row says the
                                    same thing and says it with a rating.
     JavaScript, SQL, REST APIs     subsumed by TypeScript, PostgreSQL and
                                    the services already listed.
     MySQL, GORM, Cloudflare,       no project here is built on them, so a
     Vite, Tailwind, TanStack,      reader has nothing to check them against.
     Zustand, Node.js, MinIO, Make

   A shorter list that every line can defend is a stronger claim than a long
   one where the reader has to guess which half is real.
   --------------------------------------------------------------------------- */
export const skills = [
  { group: "Languages", items: ["Go", "C++", "TypeScript", "Bash"] },
  {
    group: "Backend and services",
    items: ["gRPC", "Protocol Buffers", "buf", "Gin", "WebSockets", "Bun", "Express"],
  },
  {
    group: "Data and storage",
    items: ["PostgreSQL", "Redis", "BullMQ", "Prisma", "Supabase"],
  },
  {
    group: "Tooling and infrastructure",
    items: ["Docker", "GitHub Actions", "GitLab CI/CD"],
  },
  { group: "Testing and AI tooling", items: ["Playwright", "Allure", "MCP", "Gemini API"] },
  { group: "Frontend", items: ["React", "Next.js"] },
];

/* ---------------------------------------------------------------------------
   STACK EVIDENCE

   The `stack` view is a process table, and a process table is only worth
   reading if every row can say where it came from. Most rows answer that on
   their own: lib/stack.js reads projects[].stack, so "used in 01, 02 and 03"
   is computed rather than claimed.

   Two kinds of evidence are not in any project's stack array and cannot be
   derived, so they are stated here instead of being guessed at:

     dayJob    the PTC internship, which is the only thing on this site
               happening right now. These come from current.bullets.
     contests  the competitive programming, which lives on CodeChef and
               LeetCode rather than in a repository.

   A technology in neither list and in no project simply reads as idle. That
   is the honest answer for something known but not shown, and it is better
   than a bar chart implying an even spread across forty seven items.

   `alias` reconciles the two vocabularies: a project names the exact library
   it imports, while the skills list names the category a reader is scanning
   for. Without it Gorilla WebSocket and Makefile would read as idle.
   --------------------------------------------------------------------------- */
export const stackEvidence = {
  dayJob: ["Playwright", "Allure", "GitLab CI/CD", "MCP", "Bash", "TypeScript"],
  contests: ["C++"],
  alias: {
    "Gorilla WebSocket": "WebSockets",
  },
};

/* ---------------------------------------------------------------------------
   FAQ
   Grounded in the resume, github.md and the public repositories. Anything
   that cannot be answered honestly is left out rather than published with a
   placeholder showing, and the schema generator skips unanswered entries.
   --------------------------------------------------------------------------- */
export const faq = [
  {
    q: "What kind of roles are you looking for?",
    a: "Backend and distributed systems work. The problems I want handed to me are the ones with shared state in them: a service that has to stay correct while several callers write to it, a pipeline that has to survive one dependency being slow. I am in my B.E. until 2027, so internships and part time work fit alongside it.",
  },
  {
    q: "What are you working on right now?",
    a: "I have been interning at PTC since July 2026 on test automation. The piece I am most pleased with is a unified MCP setup for AI assisted test generation that drives both Claude and GitHub Copilot from one configuration, with the context server isolated from the Playwright runner so generating a test cannot disturb a live one. The team adopted it as its standard workflow. Outside work I am reading into consensus, fault tolerance, and what exactly once actually costs.",
  },
  {
    q: "Your internship is test automation but your projects are distributed systems. Which one are you?",
    a: "Both, and they are closer than they look. Isolating an MCP context server from a live test runner is the same instinct as splitting a control plane from a data plane: decide where the boundary goes, then make sure one side failing does not take the other down. The internship is where I learned what a CI pipeline costs a real team. The projects are where I go deeper on concurrency.",
  },
  {
    q: "When do you graduate?",
    a: "In 2027. I am partway through a B.E. in Computer Engineering in Pune, and interning alongside it.",
  },
  {
    q: "Which languages do you actually write day to day?",
    a: "Go carries the backend work: the workflow engine, the ID service and the Space Striker server are all Go. C++ carries the competitive programming. TypeScript covers the frontend and the Node and Bun services, SQL covers PostgreSQL, and Bash covers the automation at work.",
  },
  {
    q: "Have you shipped anything with real concurrency?",
    a: "Space Striker is a Go game server where every connected player writes to shared world state, guarded by mutex locks across per connection goroutines, with turn timeouts driven through Redis Pub/Sub. The workflow engine runs a coordinator and a pool of stateless workers over bidirectional gRPC streams. CodeCollab merges concurrent edits through Yjs CRDTs. All three repositories are public.",
  },
  {
    q: "Which project should I look at first?",
    a: "The Distributed Workflow Engine, if you care about systems design: it separates a control plane from a data plane, validates a DAG for cycles before running anything, and streams work to stateless workers. Space Striker, if you would rather play something, because the client is deployed and takes two players. PlacementHub, if you want to see me design a pipeline under a 24 hour deadline.",
  },
  {
    q: "What is your competitive programming record?",
    a: "CodeChef 2★, with a maximum rating of 1516, under the handle mr_forgotten. I also solve on LeetCode as leandraw005, and I run monthly contests on HackerRank for my college coding club.",
  },
  {
    q: "Do you have team or leadership experience?",
    a: "I have been DSA Head at Call of Code, my college coding club, since March 2025. The role is mostly teaching: walking peers through advanced algorithms, complexity analysis and optimisation, organising hackathons and running monthly contests. I also build the platform the club itself runs on, which is the seventh project here.",
  },
  {
    q: "How do you approach a system you have not built before?",
    a: "I start by finding the state that several actors touch, because that decides the architecture. Then I pick the smallest primitive that makes the race impossible rather than unlikely: a mutex, a queue, a CRDT, a TTL key, a bit layout. Framework choices come last, and usually matter least.",
  },
  {
    q: "What is your experience with databases and infrastructure?",
    a: "PostgreSQL and MySQL for relational work, usually through Prisma or GORM. Redis for queues, Pub/Sub, caching and TTL based expiry, with BullMQ on top of it. MinIO and Supabase for object storage, and Docker for packaging services. CI through GitHub Actions on my own projects, and GitLab CI/CD at PTC.",
  },
  {
    q: "Where are you based?",
    a: "Pune, India. I am in the B.E. Computer Engineering programme and interning at PTC.",
  },
];

export const seo = {
  title: "Harish Narote · Backend and distributed systems developer",
  description:
    "Computer Engineering student in Pune writing Go and C++, interning at PTC since July 2026. A DAG workflow engine over gRPC, a Snowflake ID service, a mutex guarded game server, CRDT collaboration. The whole site is a terminal: type a command to read it.",
  /* ---- the one origin ----
     Every canonical tag, every og:url and every entry in dist/sitemap.xml is
     built from this. It used to be written out twice, here and again in
     scripts/postbuild.mjs, and the two had already drifted: the sitemap said
     /portfolio/work while the canonical said /work. Both read this now, so
     when the site lands somewhere real this is the only line to change.

     Two things to know when that happens:

       A deploy under a path, like a GitHub Pages project site at
       /portfolio/, also needs `base: "/portfolio/"` in vite.config.js. There
       is no base set today, so the built assets are referenced from the root
       and would 404 one directory up. A root domain on Vercel or Netlify,
       which is what vercel.json is set up for, needs nothing but this line.

       SITE_ORIGIN overrides it at build time for preview deployments, where
       the address is genuinely different and should not be committed. */
  url: "https://harish-naruto.github.io/portfolio/",
};

export const nav = [
  { label: "work", href: "/work" },
  { label: "now", href: "/now" },
  { label: "about", href: "/about" },
  { label: "faq", href: "/faq" },
];
