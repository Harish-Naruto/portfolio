::: center
**[Harish Narote]{.smallcaps}**\
+91 8668673365 $|$
[[harishnarote7@gmail.com]{.underline}](mailto:harishnarote7@gmail.com)
$|$
[[linkedin.com/in/harish-narote]{.underline}](https://linkedin.com/in/harish-narote-600717339)
$|$
[[github.com/Harish-Naruto]{.underline}](https://github.com/Harish-Naruto)
:::

# Education

- ------------------------------------------------------------ ------------------------------
    **Padmabhooshan Vasantdada Patil Institute of Technology**                      Pune, India
    *B.E. in Computer Engineering **-- SGPA: 9.1/10.0***           *Aug. 2023 -- Expected 2027*
    ------------------------------------------------------------ ------------------------------

# Experience

- ---------------------------------------------- ----------------------
    **PTC**                                          July 2026 -- Present
    *Intern -- ProductView Web, Test Automation*   
    ---------------------------------------------- ----------------------

  -  Engineered a unified **MCP (Model Context Protocol)** setup for
    AI-assisted test generation that works with both Claude and GitHub
    Copilot from one configuration; **adopted by the entire team** as
    its standard workflow for writing new tests.

  -  Isolated the MCP context server from the **Playwright** test runner
    so AI test generation never interferes with live runs; automated
    onboarding with a one-command **Bash** script that sets up the full
    environment from scratch.

  -  Authored **32+ end-to-end tests** across 2 new features and
    refactored existing test scripts.

  -  Integrated an **Allure** reporting stage into the **GitLab CI/CD**
    pipeline, giving the team visual test reports for every pipeline
    run.

- ------------------------------------------------- -----------------------
    **Call of Code -- Official Coding Club, PVPIT**     March 2025 -- Present
    *DSA Head*                                        
    ------------------------------------------------- -----------------------

  -  Lead DSA sessions on algorithms and complexity analysis, run
    monthly HackerRank contests, and co-organize club hackathons.

# Projects

- ------------------------------------------------------------------ -----------------------------------------------------------------
    **Space Striker** $|$ *Go, WebSockets, Redis, React, TypeScript*     [GitHub](https://github.com/Harish-Naruto/Space-Striker-Server)
    ------------------------------------------------------------------ -----------------------------------------------------------------

  -  Developed the **Go** backend for a real-time multiplayer strategy
    game, managing concurrent game sessions and real-time player updates
    over **WebSockets**.

  -  Protected shared game state with **goroutines** and **mutex locks**
    under simultaneous player actions, and expired idle sessions
    automatically via **Redis** TTL keys.

- ------------------------------------------------------------------ -----------------------------------------------------------
    **Snowflake ID Generator** $|$ *Go, gRPC, Protocol Buffers, buf*     [GitHub](https://github.com/Harish-Naruto/UUID_Generator)
    ------------------------------------------------------------------ -----------------------------------------------------------

  -  Implemented a **gRPC** ID-generation service in **Go** using the
    Snowflake scheme (timestamp $|$ worker ID $|$ sequence), with a
    lock-protected sequence counter that blocks until the next
    millisecond on exhaustion.

  -  Verified ID uniqueness under concurrent load with goroutine-based
    tests; managed Protobuf contracts and code generation with **buf**.

- ----------------------------------------------------------------------------- ---------------------------------------------------------
    **PlacementHub** $|$ *Bun, Express, PostgreSQL, Prisma, Gemini API, Docker*     [GitHub](https://github.com/Harish-Naruto/PlacementHub)
    ----------------------------------------------------------------------------- ---------------------------------------------------------

  -  Architected the full backend for a campus placement platform that
    matches students to openings on **verified** skills; **hackathon
    finalist** (built in 24 hours).

  -  Developed the **skill-verification pipeline**, which checks
    students' claimed skills against evidence from their repositories
    via the **GitHub REST API**, and the **scoring workflow** that ranks
    student--job fit using **Gemini**-parsed resumes and job
    descriptions.

  -  Secured the API with JWT + refresh sessions, Argon2 hashing, and
    role-based access; containerized with **Docker Compose**.

- -------------------------------------------------------------------------------------------------------- -------------------------------------------
    **Call of Code Platform** $|$ *TypeScript, Bun, Express, Prisma, PostgreSQL, Supabase, GitHub Actions*     [GitHub](https://github.com/call-0f-code)
    -------------------------------------------------------------------------------------------------------- -------------------------------------------

  -  Shipped the club's full platform (public site, admin dashboard,
    shared REST API), **used by all members**.

  -  Designed a layered API on **PostgreSQL** via **Prisma**, with
    **GitHub Actions** CI running the test suite on every pull request
    to main.

# Skills & Achievements

-  **Languages:** Go, TypeScript, JavaScript, C++, SQL, Bash

-  **Backend & Frontend:** Node.js, Bun, Express, REST APIs, gRPC,
  Protobuf, WebSockets, Prisma, React

-  **Data & Infra:** PostgreSQL, Redis, Supabase, Docker, GitHub
  Actions, GitLab CI/CD

-  **Testing & AI Tooling:** Playwright, Allure, MCP, Gemini API

-  **Achievements:**
  [[CodeChef]{.underline}](https://www.codechef.com/users/mr_forgotten)
  2$\star$ (Max rating: 1516)
