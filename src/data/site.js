/* ===========================================================================
   SINGLE SOURCE OF TRUTH

   Facts come from two places and nowhere else:
     - resume.md
     - the public GitHub account Harish-Naruto, read on 7 November 2026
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
  role: "Backend and systems developer",
  location: "Pune, India",
  email: "harishnarote7@gmail.com",
  phone: "+91 8668673365",
  github: "https://github.com/Harish-Naruto",
  githubUser: "Harish-Naruto",
  linkedin: "https://linkedin.com/in/harish-narote-600717339",
  codechef: "https://www.codechef.com/users/mr_forgotten",

  /* The shell prompt host. Not a live domain, just the identity string the
     terminal prints. */
  host: "harish.dev",

  /* Resume states LeetCode 1500+ but gives no handle, so the stat shows
     without a link until this is filled in. */
  leetcodeUser: "{{leetcode_handle}}",

  /* Drop a PDF at public/harish-narote-resume.pdf and set this to
     "/harish-narote-resume.pdf". Until then the control renders disabled. */
  resumePdf: "{{resume_pdf_path}}",

  /* Shown by the `contact` command and the status panel. */
  availability: "{{availability}}",
  openTo: "{{target_roles}}",
};

/* ---------------------------------------------------------------------------
   HERO
   B5: the heading breaks where the thought breaks, and is capped at 680px.
   A4: exactly one primary action above the fold. GitHub lives in the nav and
   in the terminal, so it never competes with it.
   --------------------------------------------------------------------------- */
export const hero = {
  headingLines: ["Backends that hold", "under concurrent load"],
  sub: "Computer Engineering at PVPIT Pune, 9.1 SGPA. Go and C++ where the concurrency lives. Six public projects built around hard state problems: mutex guarded game loops, a DAG workflow engine over gRPC streams, event driven queues, and CRDT text sync.",
  primary: { label: "Email Harish", href: "mailto:harishnarote7@gmail.com" },
  proof: "CodeChef 1450+ · LeetCode 1500+ · SGPA 9.1 of 10",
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
  { key: "codechef", label: "CodeChef", value: "1450+", note: "mr_forgotten", href: "https://www.codechef.com/users/mr_forgotten" },
  { key: "leetcode", label: "LeetCode", value: "1500+", note: "rating", href: null },
  { key: "sgpa", label: "SGPA", value: "9.1", note: "out of 10.0", href: null },
  { key: "repos", label: "Public repos", value: "26", note: "on GitHub", href: "https://github.com/Harish-Naruto" },
];

/* ---------------------------------------------------------------------------
   BENEFITS
   Each one names the outcome first, then the project that proves it.
   --------------------------------------------------------------------------- */
export const benefits = [
  {
    icon: "lock",
    title: "Concurrency that does not corrupt",
    body: "Space Striker guards shared world state with mutex locks across per connection goroutines, so two players striking the same tile in one tick cannot interleave.",
    project: "space-striker",
  },
  {
    icon: "graph",
    title: "Pipelines that know what can run next",
    body: "The workflow engine parses a DAG from YAML, rejects cycles before anything executes, and streams ready tasks to workers over bidirectional gRPC.",
    project: "distributed-workflow-engine",
  },
  {
    icon: "queue",
    title: "Work that survives a slow dependency",
    body: "GrievanceHub pushes model calls onto Redis and BullMQ, so a slow or failing provider degrades enrichment rather than stopping intake.",
    project: "grievance-hub",
  },
  {
    icon: "merge",
    title: "Edits that merge without a lock",
    body: "CodeCollab resolves concurrent typing through Yjs CRDTs, so a shared buffer converges without locking the document or dropping keystrokes.",
    project: "code-collab",
  },
  {
    icon: "id",
    title: "Identifiers that stay unique across machines",
    body: "A Snowflake style generator packs a millisecond timestamp, a worker identity and a per millisecond counter into 64 bits, with no coordination at request time.",
    project: "uuid-generator",
  },
];

export const method = [
  {
    step: "01",
    title: "Find the state that moves",
    body: "Map what is shared, who writes it, and when. The contention points decide the architecture. The framework is a detail that follows.",
  },
  {
    step: "02",
    title: "Pick the smallest primitive that holds",
    body: "A mutex, a queue, a CRDT, a TTL key, a bit layout. Reach for the simplest thing that makes the race impossible rather than merely unlikely.",
  },
  {
    step: "03",
    title: "Make the boundaries explicit",
    body: "Split the control plane from the data plane, put a queue or a stream between them, and let each side fail without taking the other down.",
  },
];

/* ---------------------------------------------------------------------------
   PROJECTS
   Ordered newest first by last push. Summary bullets come from the resume
   and from each repository README. No metric appears here that is not
   stated in one of those two sources.
   --------------------------------------------------------------------------- */
export const projects = [
  {
    slug: "distributed-workflow-engine",
    id: "01",
    name: "Distributed Workflow Engine",
    tagline: "DAG orchestration over bidirectional gRPC streams",
    year: "2026",
    role: "Solo build",
    summary:
      "A workflow orchestrator that runs dependency ordered tasks across a cluster of workers. Pipelines are declared as a DAG in YAML, validated for cycles, then dispatched over long lived gRPC streams.",
    stack: ["Go", "gRPC", "Protocol Buffers", "YAML", "Makefile"],
    repo: "https://github.com/Harish-Naruto/Distributed-Workflow-Engin",
    demo: null,
    problem:
      "Task runners usually couple the thing that decides what runs next to the thing that runs it. Once those share a process, one slow user workload stalls scheduling for everybody, and scaling execution means scaling the scheduler with it.",
    bullets: [
      "Separated the control plane from the data plane: a coordinator parses, validates and dispatches, while stateless workers only execute.",
      "Defined workflows as directed acyclic graphs in YAML or JSON, so a pipeline is declared rather than written as deployment specific code.",
      "Validated DAG logic with cycle detection before execution, so a malformed pipeline fails at parse time instead of halfway through a run.",
      "Connected coordinator and workers over bidirectional gRPC streams, keeping dispatch and progress on one long lived connection per worker.",
      "Persisted workflow state in the coordinator database, so progress survives a worker dropping out.",
    ],
    decisions: [
      {
        title: "Streams rather than request and response",
        body: "Polling for work costs a round trip per task and a decision about how often to poll. A bidirectional stream lets the coordinator push a task the moment its dependencies clear, and lets the worker report progress on the same connection.",
      },
      {
        title: "Cycle detection before any execution",
        body: "A cycle in a pipeline is not a runtime error, it is a definition error. Detecting it during parse means the failure arrives with the file that caused it rather than as a hung run at three in the morning.",
      },
      {
        title: "Stateless workers",
        body: "Workers hold no schedule and no graph. That makes adding capacity a matter of starting another process, and makes losing one a matter of redispatching its tasks.",
      },
    ],
    arch: [
      { node: "workflow.yaml", role: "DAG definition" },
      { node: "Coordinator", role: "parse, validate, persist, dispatch" },
      { node: "gRPC stream", role: "bidirectional, one per worker" },
      { node: "Worker pool", role: "stateless execution" },
    ],
  },
  {
    slug: "uuid-generator",
    id: "02",
    name: "Snowflake ID Service",
    tagline: "Sortable 64 bit identifiers, generated without coordination",
    year: "2026",
    role: "Solo build",
    summary:
      "A gRPC service that hands out unique 64 bit identifiers in a Snowflake style layout. Each call returns a batch, and no call needs to ask any other machine for permission.",
    stack: ["Go", "gRPC", "Protocol Buffers", "buf", "Makefile"],
    repo: "https://github.com/Harish-Naruto/UUID_Generator",
    demo: null,
    problem:
      "A database sequence is a single point of contention, and a random UUID destroys index locality because consecutive inserts land in unrelated pages. The useful identifier is unique, roughly time ordered, and produced locally.",
    bullets: [
      "Packed each identifier as a 41 bit millisecond timestamp, a 10 bit worker identity built from data centre and machine IDs, and a 12 bit per millisecond sequence.",
      "Set a custom epoch of 1420070400000 milliseconds, which is 1 January 2015, so the timestamp field covers a useful range instead of wasting bits on history.",
      "Kept the per millisecond counter concurrency safe, so parallel callers inside one process cannot collide.",
      "Exposed a single GetIDs call that returns a batch, so a caller inserting many rows pays one round trip.",
      "Generated the Go server stubs from the protobuf definition with buf, keeping the contract and the code in step.",
    ],
    decisions: [
      {
        title: "Time in the high bits",
        body: "Putting the timestamp above the worker and sequence fields makes the integers sort in roughly the order they were created. B tree inserts stay near the right edge of the index instead of scattering.",
      },
        {
        title: "Identity split into data centre and machine",
        body: "Ten bits of worker identity is a flat namespace until you have to assign it by hand across regions. Splitting it into data centre and machine means the two halves can be handed out by different people without a central registry.",
      },
      {
        title: "A batch call rather than one per identifier",
        body: "The sequence field already allows many identifiers inside a single millisecond. Returning a list turns that headroom into one network round trip instead of several.",
      },
    ],
    arch: [
      { node: "proto/Id.proto", role: "service contract" },
      { node: "grpcHandler", role: "request handling" },
      { node: "Generator engine", role: "timestamp, worker, sequence" },
      { node: "64 bit ID batch", role: "returned to caller" },
    ],
  },
  {
    slug: "url-shortener",
    id: "03",
    name: "URL Shortener",
    tagline: "Short links on Go, Gin and Postgres",
    year: "2026",
    role: "Solo build",
    summary:
      "A small link shortener with an HTTP API and a plain browser page. Long URLs hash down to compact tokens, the mapping lives in Postgres through GORM, and visitors get redirected back out.",
    stack: ["Go", "Gin", "GORM", "PostgreSQL", "HTML"],
    repo: "https://github.com/Harish-Naruto/URL-Shortener",
    demo: null,
    problem:
      "Shortening is the easy half. The real questions are how to keep tokens short while staying collision free, and how to make the redirect path cheap enough that it never becomes the slow part of someone else's page.",
    bullets: [
      "Generated short tokens with base62 style hash encoding, keeping links readable and easy to pass around by voice.",
      "Persisted the token to URL mapping in PostgreSQL through GORM, so the mapping survives a restart.",
      "Served both a programmatic API and a minimal landing page at the root, so the service is usable without a client.",
      "Kept the redirect a single lookup, so the hot path stays one query and one header.",
    ],
    decisions: [
      {
        title: "Base62 over base64",
        body: "Base64 includes characters that need escaping in a URL and a pair that look alike in a sans serif font. Base62 keeps the alphabet to letters and digits, which survives being read aloud or typed from a slide.",
      },
      {
        title: "Relational storage for a key value problem",
        body: "The mapping is small and the access pattern is a point lookup, which suits almost anything. Postgres wins on the parts that come later: unique constraints, click counts, and expiry, all without adding a second store.",
      },
    ],
    arch: [
      { node: "POST /", role: "accept long URL" },
      { node: "Hash encoder", role: "base62 style token" },
      { node: "PostgreSQL", role: "token to URL mapping" },
      { node: "GET /:token", role: "redirect" },
    ],
  },
  {
    slug: "space-striker",
    id: "04",
    name: "Space Striker",
    tagline: "Real time multiplayer strategy, with the game loop in Go",
    year: "2026",
    role: "Backend and client",
    summary:
      "A Battleship inspired tactical game on a 5 by 5 grid, two players, 30 seconds a turn. Every connected player mutates the same world state, so Go handles the concurrency and Redis handles the lifetime of a session.",
    stack: ["Go", "Gin", "Gorilla WebSocket", "Redis", "React", "TypeScript", "Docker"],
    repo: "https://github.com/Harish-Naruto/Space-Striker-Server",
    clientRepo: "https://github.com/Harish-Naruto/space-striker-client",
    demo: "https://space-striker-client.harishnarote7.workers.dev/",
    shot: "/shots/space-striker.png",
    shotAlt:
      "The deployed Space Striker client: a neon arcade title screen over a starfield, with a generated player ID, a room code field, and a start button.",
    problem:
      "In a real time strategy game two players can act on the same tile in the same tick. Without a guard the writes interleave and the world diverges from what either player saw. The quieter problem is abandonment: players close the tab mid match and the dead game holds memory forever.",
    bullets: [
      "Built the backend on clean architecture: Gin handles room creation over HTTP, then the connection upgrades to a Gorilla WebSocket for gameplay events.",
      "Used mutex locks across per connection goroutines for thread safe state management, preventing race conditions during simultaneous player actions.",
      "Drove turn timeouts through Redis Pub/Sub, so the 30 second clock is enforced by the store rather than by a timer in one process.",
      "Expired abandoned matches with Redis TTL keys, so dead games release memory with no sweeper job to maintain.",
      "Applied object oriented design to the game entities, keeping the system modular and straightforward to extend.",
      "Shipped the React and TypeScript client as a separate repository, deployed and playable.",
    ],
    decisions: [
      {
        title: "Mutex over channels for world state",
        body: "A channel serialises access through one owner goroutine, which is elegant until every read has to round trip through it. A mutex around the world struct keeps reads cheap and makes the critical section visible at the call site.",
      },
      {
        title: "Goroutine per connection",
        body: "Each WebSocket connection gets its own goroutine. Go schedules those against OS threads, so an idle player costs a few kilobytes of stack rather than a thread.",
      },
      {
        title: "Redis TTL instead of a reaper",
        body: "A background job that scans for stale sessions is one more thing to deploy, monitor and get wrong. A TTL key hands expiry to Redis, which already does it correctly.",
      },
    ],
    arch: [
      { node: "Gin HTTP", role: "create and join a room" },
      { node: "WebSocket", role: "gameplay events" },
      { node: "Mutex guarded state", role: "one world per match" },
      { node: "Redis", role: "state, Pub/Sub timeouts, TTL expiry" },
    ],
  },
  {
    slug: "grievance-hub",
    id: "05",
    name: "GrievanceHub",
    tagline: "Event driven grievance routing with a model in the pipeline",
    year: "2026",
    role: "Hackathon build, 24 hours",
    summary:
      "Citizens file grievances in their own language as free text. A queue backed pipeline translates, categorises and scores each one, then routes it by severity to the desk that can act on it.",
    stack: ["Next.js", "Node.js", "Redis", "BullMQ", "PostgreSQL", "Gemini API"],
    repo: "https://github.com/Harish-Naruto/GrievanceHub",
    demo: null,
    problem:
      "Public bodies receive thousands of complaints a day as unstructured free text in mixed languages, reviewed and routed by hand. A model call takes seconds and sometimes fails, so doing that work inside the request would make a provider outage into a submission outage.",
    bullets: [
      "Built prediction flows on Google Gemini for multilingual translation, semantic categorisation and entity extraction.",
      "Designed an event driven pipeline on Redis and BullMQ to analyse, score and route grievances asynchronously with severity based prioritisation.",
      "Built role based dashboards on PostgreSQL with live status updates and explainable insights, so a citizen can follow a case through to resolution.",
    ],
    decisions: [
      {
        title: "Accept first, analyse after",
        body: "The write path does one thing: persist the grievance and return. Everything the model touches happens in a BullMQ job, so a slow provider degrades enrichment rather than intake.",
      },
      {
        title: "Severity as queue priority",
        body: "BullMQ supports a priority on each job. Scoring severity during analysis and feeding it back as priority moves urgent cases ahead of the backlog without a second queue to keep in sync.",
      },
      {
        title: "Postgres for the relational truth",
        body: "Grievances, desks, roles and the audit trail of status changes are relational data with real constraints. The queue carries work, Postgres carries the record.",
      },
    ],
    arch: [
      { node: "Submit", role: "persist and return" },
      { node: "BullMQ queue", role: "priority by severity" },
      { node: "Gemini worker", role: "translate, categorise, score" },
      { node: "Role dashboards", role: "status and insight" },
    ],
  },
  {
    slug: "code-collab",
    id: "06",
    name: "CodeCollab",
    tagline: "Collaborative editing that converges without a lock",
    year: "2026",
    role: "Solo build",
    summary:
      "A shared code editor where several people type into the same buffer at once, with live cursors, rooms and chat. Yjs resolves the text, while Redis Pub/Sub and MinIO keep chat and storage out of the editing path.",
    stack: ["TypeScript", "Node.js", "Yjs", "Monaco", "Supabase", "Redis", "MinIO", "Docker"],
    repo: "https://github.com/Harish-Naruto/code-collab",
    demo: null,
    problem:
      "Two people typing on the same line is the normal case, not the edge case. Locking the document kills the experience, and last write wins loses keystrokes. The data structure itself has to make concurrent edits commute.",
    bullets: [
      "Served concurrent editors with CRDTs through Yjs, giving conflict free text synchronisation and live cursor tracking.",
      "Built distributed storage and inter service communication inside a multi tiered architecture on Redis Pub/Sub and MinIO, decoupling the chat service from the core editing engine.",
      "Integrated the Monaco editor for syntax highlighting, so the surface matches what people already use.",
      "Added room based collaboration and authentication through Supabase, so a session is something you can share by link.",
    ],
    decisions: [
      {
        title: "CRDT rather than operational transform",
        body: "Operational transform needs a central server to order and rewrite operations. A CRDT makes merges commutative and associative, so the order updates arrive in stops mattering and the server stops being a correctness dependency.",
      },
      {
        title: "Pub/Sub between the tiers",
        body: "Chat and editing are different failure domains with different latency budgets. Redis Pub/Sub between them means a chat problem never reaches the editing engine.",
      },
      {
        title: "MinIO for anything that is not a keystroke",
        body: "Snapshots and uploads do not belong in the document stream. MinIO speaks the S3 API, so the same code runs against a bucket in production and a container locally.",
      },
    ],
    arch: [
      { node: "Monaco", role: "editing surface" },
      { node: "Yjs CRDT", role: "conflict free merge" },
      { node: "Redis Pub/Sub", role: "chat and fan out" },
      { node: "MinIO", role: "snapshots and uploads" },
    ],
  },
];

export const experience = [
  {
    org: "Call of Code",
    role: "Coding Club, DSA Head",
    period: "March 2025 to present",
    bullets: [
      "Articulated technical challenges and solutions to peer groups, guiding them through advanced algorithms, complexity analysis and optimisation techniques.",
      "Collaborated with peers to organise hackathons, planning scalable solutions under real deadlines.",
      "Ran monthly coding contests on HackerRank to drive participation and track community progress.",
    ],
  },
];

export const education = {
  school: "Padmabhooshan Vasantdada Patil Institute of Technology",
  shortSchool: "PVPIT",
  degree: "B.E. in Computer Engineering",
  grade: "SGPA 9.1 / 10.0",
  location: "Pune, India",
  period: "Aug 2023 to Aug 2027",
  /* The start, machine readable, so the about readout can count the time
     since rather than carrying a number that goes stale. */
  started: "2023-08",
};

export const skills = [
  { group: "Languages", items: ["C++", "Go", "TypeScript", "JavaScript", "SQL"] },
  { group: "CS fundamentals", items: ["Object oriented design", "Data structures", "Algorithms", "Operating systems", "DBMS"] },
  { group: "Backend and systems", items: ["Node.js", "Express", "Gin", "REST APIs", "WebSockets", "gRPC", "Protocol Buffers"] },
  { group: "Frontend", items: ["React", "Next.js", "Tailwind CSS", "Zustand", "TanStack Query"] },
  { group: "Data and infrastructure", items: ["PostgreSQL", "MySQL", "Redis", "BullMQ", "MinIO", "Docker", "Git", "CI/CD"] },
];

/* ---------------------------------------------------------------------------
   FAQ
   Grounded in the resume and the public repositories. Three depend on facts
   only Harish can supply and are marked. The schema generator skips them.
   --------------------------------------------------------------------------- */
export const faq = [
  { q: "What kind of roles are you looking for?", a: "{{target_roles}}" },
  {
    q: "When do you graduate?",
    a: "August 2027. I am in the B.E. Computer Engineering programme at Padmabhooshan Vasantdada Patil Institute of Technology in Pune, currently at 9.1 SGPA out of 10.",
  },
  {
    q: "Which languages do you actually write day to day?",
    a: "Go carries most of the backend work: the workflow engine, the ID service, the shortener and the Space Striker server are all Go. C++ carries the competitive programming. TypeScript covers the frontend and the Node services, and SQL covers PostgreSQL and MySQL.",
  },
  {
    q: "Have you shipped anything with real concurrency?",
    a: "Space Striker is a Go game server where every connected player writes to shared world state, guarded by mutex locks across goroutines, with turn timeouts driven through Redis Pub/Sub. The workflow engine runs a coordinator and a pool of workers over bidirectional gRPC streams. CodeCollab merges concurrent edits through Yjs CRDTs. All three repositories are public.",
  },
  {
    q: "Which project should I look at first?",
    a: "The Distributed Workflow Engine, if you care about systems design: it separates a control plane from a data plane, validates a DAG for cycles before running anything, and streams work to stateless workers. Space Striker, if you would rather play something: the client is deployed and takes two players.",
  },
  {
    q: "What is your competitive programming record?",
    a: "CodeChef 1450+ under the handle mr_forgotten, and LeetCode 1500+. I also run monthly contests on HackerRank for my college coding club.",
  },
  {
    q: "Do you have team or leadership experience?",
    a: "I have been DSA Head at Call of Code since March 2025. The role is mostly teaching: walking peers through advanced algorithms, complexity analysis and optimisation, organising hackathons, and running monthly contests.",
  },
  {
    q: "How do you approach a system you have not built before?",
    a: "I start by finding the state that several actors touch, because that decides the architecture. Then I pick the smallest primitive that makes the race impossible rather than unlikely: a mutex, a queue, a CRDT, a TTL key, a bit layout. Framework choices come last.",
  },
  {
    q: "What is your experience with databases and infrastructure?",
    a: "PostgreSQL and MySQL for relational work, Redis for queues, Pub/Sub, caching and TTL based expiry, MinIO for S3 compatible object storage, and Docker for packaging services. CI/CD through Git.",
  },
  { q: "Where are you based, and would you relocate?", a: "{{relocation}}" },
  { q: "Are you available right now?", a: "{{availability}}" },
];

export const seo = {
  title: "Harish Narote · Backend and systems developer",
  description:
    "Computer Engineering student in Pune writing Go and C++. A DAG workflow engine over gRPC, a Snowflake ID service, a mutex guarded game server, and CRDT collaboration. Explore it from a terminal.",
  url: "https://harish-naruto.github.io/portfolio/",
};

export const nav = [
  { label: "work", href: "/work" },
  { label: "approach", href: "/#approach" },
  { label: "about", href: "/#about" },
  { label: "faq", href: "/#faq" },
];
