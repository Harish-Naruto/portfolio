/* ===========================================================================
   PROJECTS

   Split out of site.js because this is the longest thing in the data layer
   and it has its own shape. site.js re-exports it, so every existing import
   of `projects` from "../data/site" keeps working.

   Ordered by how much systems work is in them rather than by last push, so
   the Go and distributed systems pieces lead. Bullets come from the resume
   and from each repository README. No metric appears here that is not
   stated in one of those two sources.


   --------------------------------------------------------------------------
   ARCHITECTURE GRAPHS

   `arch.stages` is read top to bottom. A stage is one node, unless it
   carries `parallel`, in which case it renders that many boxes side by side
   and the edge above it fans out to each of them. The stage after a parallel
   one converges them back into a single node, which is usually the point
   the whole diagram is making.

   `detail` is the sentence the diagram prints when that stage is selected,
   so it explains the hop rather than restating the label. Every stage needs
   one: the diagram is scrubbable, and a stage with nothing to say when you
   reach it is a stage that should not be in the graph.
   =========================================================================== */

export const projects = [
  {
    slug: "distributed-workflow-engine",
    id: "01",
    name: "Distributed Workflow Engine",
    tagline: "DAG orchestration over bidirectional gRPC streams",
    year: "2026",
    role: "Solo build",
    /* Still being built. Every other project here is finished, and a reader
       deciding what to open is owed the difference: the architecture below
       describes what the thing is, not a tour of something already running.
       Any project can carry this; the views read the flag rather than the
       slug, so marking the next one is a line of data. */
    wip: true,
    summary:
      "A workflow orchestrator that runs dependency ordered tasks across a cluster of workers. Pipelines are declared as a DAG in YAML, validated for cycles, then dispatched over long lived gRPC streams to workers that hold no state of their own.",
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
    arch: {
      caption:
        "The split that matters is between stage 02 and stage 04: one process decides, many processes execute, and a stream is all that joins them.",
      stages: [
        {
          id: "yaml",
          label: "workflow.yaml",
          role: "DAG definition",
          detail:
            "A pipeline arrives as YAML or JSON: the tasks, and which tasks each one waits on. Nothing in the file says where any of it will run.",
        },
        {
          id: "coordinator",
          label: "Coordinator",
          role: "parse · cycle check · persist",
          detail:
            "The control plane. It reads the graph, rejects cycles before a single task executes, writes the run to its database, then works out which tasks have no unmet dependencies left.",
        },
        {
          id: "stream",
          label: "gRPC stream",
          role: "bidirectional, one per worker",
          detail:
            "One long lived connection per worker carries both directions at once: a task pushed down the moment its dependencies clear, progress reported back on the same stream. No polling interval to tune.",
        },
        {
          id: "workers",
          label: "Worker pool",
          role: "stateless execution",
          parallel: ["worker 1", "worker 2", "worker 3"],
          detail:
            "Workers hold no graph and no schedule. Adding capacity is starting another process. Losing one is redispatching the tasks it had in flight, and nothing else.",
        },
        {
          id: "state",
          label: "Run state",
          role: "persisted by the coordinator",
          detail:
            "Progress lives with the control plane rather than with whoever is executing, which is what makes a worker disappearing survivable.",
        },
      ],
    },
  },

  {
    slug: "space-striker",
    id: "02",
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
    arch: {
      caption:
        "Two players enter at the top and converge on one struct at stage 04. That convergence is the whole game, and the mutex is what stops it corrupting.",
      stages: [
        {
          id: "clients",
          label: "Two clients",
          role: "React and TypeScript, deployed",
          parallel: ["player A", "player B"],
          detail:
            "Two browsers, one match. Each holds a WebSocket open for the length of the game, and each behaves as though it were the only one acting right now.",
        },
        {
          id: "gin",
          label: "Gin HTTP",
          role: "create and join a room",
          detail:
            "Room creation is a plain request and answer. Only once a player is actually in a room does the connection upgrade, so the cheap path stays cheap.",
        },
        {
          id: "ws",
          label: "WebSocket",
          role: "one goroutine per connection",
          detail:
            "Each connection gets its own goroutine. Go schedules those onto OS threads, so an idle player costs a few kilobytes of stack rather than a whole thread parked on a socket.",
        },
        {
          id: "world",
          label: "Mutex guarded world",
          role: "one state per match",
          detail:
            "The convergence point. Two players striking the same tile in one tick serialise through a mutex around the world struct, so the writes cannot interleave and neither player sees a board the other never saw.",
        },
        {
          id: "redis",
          label: "Redis",
          role: "Pub/Sub timeouts · TTL expiry",
          detail:
            "The 30 second turn clock is enforced by Redis Pub/Sub rather than a timer inside one process, and an abandoned match expires on a TTL key with no sweeper job to maintain.",
        },
      ],
    },
  },

  {
    slug: "uuid-generator",
    id: "03",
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
      "Kept the per millisecond counter concurrency safe with a lock that blocks until the next millisecond on exhaustion, so parallel callers inside one process cannot collide.",
      "Verified ID uniqueness under concurrent load with goroutine based tests.",
      "Exposed a single GetIDs call that returns a batch, so a caller inserting many rows pays one round trip.",
      "Managed the Protobuf contract and code generation with buf, keeping the wire format and the Go stubs in step.",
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
    arch: {
      caption:
        "Stage 04 is the whole design. Three fields, 64 bits, and not one of them needs another machine's permission to fill in.",
      stages: [
        {
          id: "proto",
          label: "proto/Id.proto",
          role: "the service contract",
          detail:
            "The Protobuf definition is the contract. buf generates the Go stubs from it, so the wire format and the code cannot drift apart by hand.",
        },
        {
          id: "handler",
          label: "grpcHandler",
          role: "GetIDs(count)",
          detail:
            "One call, one batch. A caller inserting two hundred rows asks once rather than two hundred times, because the sequence field already has the headroom for it.",
        },
        {
          id: "engine",
          label: "Generator engine",
          role: "lock protected sequence",
          detail:
            "The counter is guarded, and when a millisecond runs out of sequence space the generator blocks until the clock moves rather than handing back a duplicate.",
        },
        {
          id: "layout",
          label: "64 bit layout",
          role: "time in the high bits",
          parallel: ["41b time", "10b worker", "12b seq"],
          detail:
            "Timestamp above worker above sequence. That ordering is what makes the integers sort roughly by creation time, so B tree inserts stay near the right edge of the index instead of scattering across pages.",
        },
        {
          id: "batch",
          label: "ID batch",
          role: "returned in one round trip",
          detail:
            "Unique, roughly time ordered, and produced locally. No database sequence to contend on, and no coordination at the moment of asking.",
        },
      ],
    },
  },

  {
    slug: "placement-hub",
    id: "04",
    name: "PlacementHub",
    tagline: "Campus placement matching on verified skills, not keywords",
    year: "2026",
    role: "Backend architect · hackathon finalist, 24 hours",
    summary:
      "A placement platform that corroborates what a student claims. Resumes are parsed into normalised skills, each skill is checked against a generated assessment and public GitHub evidence, and the resulting score drives matching for students, recruiters and placement teams.",
    stack: ["Bun", "Express", "TypeScript", "PostgreSQL", "Prisma", "Gemini API", "Docker"],
    repo: "https://github.com/Harish-Naruto/PlacementHub",
    demo: null,
    problem:
      "Resumes claim skills; they rarely prove them. Keyword matching rewards whoever wrote the longest list, so placement teams end up shortlisting on vocabulary. The hard part is not the matching, it is deciding which claims are worth matching on at all.",
    bullets: [
      "Architected the full backend for a campus placement platform that matches students to openings on verified skills. Built in 24 hours, and a hackathon finalist.",
      "Developed the skill verification pipeline, which checks a student's claimed skills against evidence pulled from their public repositories through the GitHub REST API.",
      "Built the scoring workflow that ranks student to job fit using Gemini parsed resumes and job descriptions.",
      "Kept scoring as deterministic TypeScript with unit tests rather than a model call, so the same evidence always produces the same number.",
      "Secured the API with JWT access tokens, refresh sessions, Argon2 hashing and role based access across three portals.",
      "Containerised the stack with Docker Compose, and made both integrations degrade gracefully when no key is configured.",
    ],

    decisions: [
      {
        title: "The model parses, it does not judge",
        body: "Gemini turns unstructured resumes and job descriptions into normalised skills. The score that follows is plain TypeScript with tests. A model is good at reading a PDF and bad at being reproducible, so it only does the first job.",
      },
      {
        title: "GitHub is evidence, not proof",
        body: "Repository analysis supports a claim but cannot establish authorship, so it only ever raises a score. A student with private or missing repositories is never penalised for it, which is what keeps the signal honest.",
      },
      {
        title: "Three portals, one data model",
        body: "Students, recruiters and placement staff see different surfaces over the same verified records. Roles are enforced in the API rather than in the interface, so a portal is a view and never a security boundary.",
      },
    ],
    arch: {
      caption:
        "Stage 03 is the point of the system: two independent sources of evidence, neither of them the student's own word for it.",
      stages: [
        {
          id: "upload",
          label: "Resume upload",
          role: "PDF or DOCX",
          detail:
            "A student uploads the document they already have. Nothing is typed into a form, because a form is just another place to claim a skill.",
        },
        {
          id: "parse",
          label: "Gemini parse",
          role: "skills · projects · experience",
          detail:
            "The model does the one job it is reliable at: turning unstructured text into normalised skills and aliases. Its output is input for the next stage, never a verdict.",
        },
        {
          id: "evidence",
          label: "Two evidence sources",
          role: "neither is the student's own claim",
          parallel: ["assessment", "GitHub repos"],
          detail:
            "The assessment is the primary signal of demonstrated knowledge. Public repository analysis is supporting evidence only: it can raise a score, and a missing or private repository can never lower one.",
        },
        {
          id: "score",
          label: "Deterministic scorer",
          role: "plain TypeScript, with tests",
          detail:
            "Scoring is ordinary code with unit tests rather than a model call, so the same evidence always produces the same number and a recruiter can be told exactly why.",
        },
        {
          id: "match",
          label: "Ranked match",
          role: "student to opening",
          parallel: ["student", "recruiter", "placement"],
          detail:
            "Three portals read the same verified records. Roles are enforced in the API, so which surface you are looking at never decides what you are allowed to see.",
        },
      ],
    },
  },

  {
    slug: "code-collab",
    id: "05",
    name: "CodeCollab",
    tagline: "Collaborative editing that converges without a lock",
    year: "2025 to 2026",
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
    arch: {
      caption:
        "Nothing between stage 02 and stage 05 is allowed to be a correctness dependency. The CRDT at stage 03 is what buys that.",
      stages: [
        {
          id: "auth",
          label: "Supabase",
          role: "rooms and identity",
          detail:
            "A session is a link you can send someone. Authentication and room membership sit outside the editing path entirely, so neither can slow a keystroke down.",
        },
        {
          id: "editors",
          label: "Monaco clients",
          role: "syntax highlighting, live cursors",
          parallel: ["editor A", "editor B"],
          detail:
            "Several people in the same buffer, each typing as though they were alone in it. Two of them on the same line is the normal case, not the edge case.",
        },
        {
          id: "crdt",
          label: "Yjs CRDT",
          role: "merge without a lock",
          detail:
            "Merges are commutative and associative, so the order updates arrive in stops mattering. That is what removes the server from the correctness story: it relays, it does not arbitrate.",
        },
        {
          id: "pubsub",
          label: "Redis Pub/Sub",
          role: "fan out between tiers",
          detail:
            "The seam between failure domains. Editing and chat have different latency budgets, and a problem in one should never arrive in the other.",
        },
        {
          id: "tiers",
          label: "Separate tiers",
          role: "off the editing path",
          parallel: ["chat service", "MinIO"],
          detail:
            "Chat and object storage live behind the seam. MinIO speaks the S3 API, so the same code runs against a bucket in production and a container on a laptop.",
        },
      ],
    },
  },

  {
    slug: "grievance-hub",
    id: "06",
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
      "Public bodies receive thousands of complaints a day as unstructured free text in mixed languages, reviewed and routed by hand. A model call takes seconds and sometimes fails, so doing that work inside the request would turn a provider outage into a submission outage.",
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
    arch: {
      caption:
        "The queue at stage 02 is the whole argument: everything slow or failable lives below it, and intake never waits for any of it.",
      stages: [
        {
          id: "submit",
          label: "Submit",
          role: "persist and return",
          detail:
            "The write path does exactly one thing. A citizen gets an acknowledgement in milliseconds whether or not a model provider is having a bad afternoon.",
        },
        {
          id: "queue",
          label: "BullMQ queue",
          role: "priority by severity",
          detail:
            "Severity scored during analysis is fed back as job priority, so an urgent case moves ahead of the backlog without a second queue to keep in sync with the first.",
        },
        {
          id: "worker",
          label: "Gemini worker",
          role: "off the request path",
          parallel: ["translate", "categorise", "score"],
          detail:
            "Mixed language free text becomes a structured, categorised, scored record. Slow and occasionally failing, which is exactly why it sits on this side of the queue.",
        },
        {
          id: "db",
          label: "PostgreSQL",
          role: "the record and the audit trail",
          detail:
            "Grievances, desks, roles and every status change. The queue carries the work; Postgres carries the thing a citizen can later be shown.",
        },
        {
          id: "desks",
          label: "Role dashboards",
          role: "routed by severity",
          parallel: ["citizen", "desk", "oversight"],
          detail:
            "Each role sees the same case from its own angle, with the status live, so following a grievance through to resolution does not require phoning anybody.",
        },
      ],
    },
  },

  {
    slug: "call-of-code-platform",
    id: "07",
    name: "Call of Code Platform",
    tagline: "Three front ends, one shared API, tests on every pull request",
    year: "2025 to 2026",
    role: "Platform contributor",
    summary:
      "The coding club's whole platform: a public site, a members application and an admin dashboard, all reading one shared Express API on Bun. Used by every member of the club, and deployed at callofcode.in.",
    stack: ["TypeScript", "Bun", "Express", "Prisma", "PostgreSQL", "Supabase", "Next.js", "GitHub Actions"],
    repo: "https://github.com/call-0f-code",
    demo: "https://callofcode.in",
    problem:
      "Three separate front ends grown by different people will each invent their own backend, and the club's data ends up living in three incompatible shapes. The fix is boring and structural: one API, one schema, and a test suite that runs before anything merges.",
    bullets: [
      "Shipped the club's full platform, a public site, an admin dashboard and a shared REST API, used by all members.",
      "Designed a layered API on PostgreSQL through Prisma: routes mount under one versioned prefix, controllers orchestrate, services hold the queries.",
      "Kept image upload and object storage on Supabase behind a helper, so no route handler talks to storage directly.",
      "Ran the test suite through GitHub Actions on every pull request to main, so a regression is caught before review rather than after deploy.",
      "Containerised the whole stack with Docker Compose and watch mode, so a new member runs three services with one command.",
    ],

    decisions: [
      {
        title: "One API behind three surfaces",
        body: "A public site, a members application and an admin dashboard want the same records presented differently. Giving each one its own backend would have tripled the schema and guaranteed drift, so they share one versioned API instead.",
      },
      {
        title: "Routes, controllers, services, in that order",
        body: "Every request walks the same three steps, and Prisma queries only ever live in the last of them. It is unfashionable, and it is the reason a new contributor can find anything.",
      },
      {
        title: "CI before review, not after merge",
        body: "A club platform is maintained by people with coursework. The suite running automatically on every pull request is what makes that sustainable, because nobody has to remember to run it.",
      },
    ],
    arch: {
      caption:
        "Stage 03 is the convention the whole repository rests on: a request always walks routes, then controllers, then services, and Prisma appears only in the last of them.",
      stages: [
        {
          id: "surfaces",
          label: "Three front ends",
          role: "one API behind all of them",
          parallel: ["public site", "members", "admin"],
          detail:
            "A public Next.js site, a React and Vite members application, and an admin dashboard. Different audiences, different surfaces, the same records underneath.",
        },
        {
          id: "api",
          label: "COC API",
          role: "Express on Bun, versioned",
          detail:
            "Everything mounts under one versioned prefix. Three front ends sharing one contract is what stops the club's data growing three incompatible shapes.",
        },
        {
          id: "layers",
          label: "Layered request path",
          role: "always in this order",
          parallel: ["routes", "controllers", "services"],
          detail:
            "Routes declare, controllers orchestrate, services hold the Prisma queries. Boring on purpose: it is the reason a new contributor can find where anything actually happens.",
        },
        {
          id: "stores",
          label: "Stores",
          role: "records and images",
          parallel: ["PostgreSQL", "Supabase"],
          detail:
            "Prisma owns the schema and the migrations in the repository. Object storage sits behind a helper, so no route handler ever talks to a bucket directly.",
        },
        {
          id: "ci",
          label: "GitHub Actions",
          role: "the suite, on every pull request",
          detail:
            "Tests run before review rather than after deploy. On a platform maintained by people with coursework, that is the difference between a test suite and a test suite nobody runs.",
        },
      ],
    },
  },
];
