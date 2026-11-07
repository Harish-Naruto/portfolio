# Harish Narote — portfolio

A single page portfolio plus three project deep dives, built to the rules in
[`skills/SKILL.md`](skills/SKILL.md).

Vite + React + Tailwind v4. No backend, no cookies, no analytics.

---

## Before you publish: five things only you can fill in

The site deliberately refuses to invent facts about you. Anything I could not
source from `resume.md` is a marked placeholder. Three of them render a visible
"Needs your answer" panel in the FAQ, so you cannot ship them by accident.

Run `npm run audit` at any time to list what is still unfilled.

| # | Where | What to do |
|---|---|---|
| 1 | `src/data/site.js` → `faq[0].a` | Replace `{{target_roles}}` with the roles you actually want |
| 2 | `src/data/site.js` → `faq[8].a` | Replace `{{relocation}}` with where you are and whether you would move |
| 3 | `src/data/site.js` → `faq[9].a` | Replace `{{availability}}` with when you can start |
| 4 | `src/data/site.js` → `person.leetcodeUser` | Your LeetCode handle. Until it is set, the 1500+ stat shows as plain text instead of a link, so there is no dead link |
| 5 | `public/harish-narote-resume.pdf` + `person.resumePdf` | Drop the PDF in and point the field at `/harish-narote-resume.pdf`. Until then the download button renders visibly disabled |

Also update `seo.url` in `src/data/site.js` and the `Sitemap:` line in
`public/robots.txt` once you know the real domain.

---

## Running it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # -> dist/, plus 404.html, _redirects, sitemap.xml
npm run preview    # serves the production build on :4173
```

## Checking it

Four independent passes. All four pass on the current tree.

```bash
npm run audit                  # design system rules, static
npm run shots                  # layout, dead links, console errors, screenshots
npm run inspect                # drives the terminal and the explorer for real
node scripts/verify-motion.mjs # scroll, reveal and menu behaviour
npm run capture                # re-shoots the deployed demos in site.js
```

The three browser passes need a server: `npm run preview`, then pass the URL
(`npm run inspect http://localhost:4173`) if it landed on another port.

`audit.mjs` mechanically enforces what the skill says can be enforced: every
spacing value is one of the thirteen tokens, no banned typeface, no italics, no
ultra bold, no background gradients, no browser default easing curves, no
arbitrary font sizes, no banned filler words, no hyphens inside copy, and the
tagline reveal is present with at least two lines.

`shots.mjs` drives real Chromium over every page at 1440px and 390px. It fails
on horizontal overflow, elements past the viewport, links pointing nowhere,
images without alt text, text clipped inside a control, and console errors. It
writes `screenshots/` and regenerates `public/og.png` from the live headline.

`inspect.mjs` is the one that matters most, because the interface is the
terminal. It types commands and reads the result back out of the DOM, and it
checks the geometry of the core idea: that the command really is pinned above
the result, that a new result starts at the top rather than keeping the last
scroll position, and that the document itself never scrolls. It catches the
flight in mid air and reads the transform off it, so "the command moves to the
top" is measured rather than asserted. It also covers tab completion, history,
the unknown command error, `theme` moving `--color-accent`, `clear` returning
home, the explorer's tree and filter, the captured demo image loading, the
rail and strip carrying live values, the numbered gutter, the block cursor,
and 390px with no sideways overflow.

`verify-motion.mjs` checks the things a screenshot cannot: that text types in
rather than appearing whole, that the caret leaves when the typing is done,
that printed output arrives progressively, that the tagline lights one word at
a time in reading order, that only `transform` and `opacity` are on the
transition, and that reduced motion shows all of it at once with no movement.

---

## Deploying

The build output works as is on either host.

**Vercel** — import the repo. `vercel.json` rewrites all paths to
`index.html` so `/projects/space-striker` resolves on a cold load.

**GitHub Pages** — push `dist/`. The build copies `index.html` to `404.html`,
which Pages serves for unresolved paths; the client router then renders the
right page with the URL intact. Set `SITE_ORIGIN` before building so the
sitemap carries the right host:

```bash
SITE_ORIGIN=https://yourdomain.com npm run build
```

---

## How it is put together

This is not a landing page with a terminal on it. The terminal is the whole
interface.

**No frame.** The terminal fills the window. An earlier pass drew a monitor
around it, with a bezel, a chin and a stand, and it was wrong on three
counts: at that fidelity it reads as rounded boxes rather than a machine,
the chin filled up with furniture that did no work, and the case took space
from the only thing anyone came for. The character belongs in the content,
which is where it was already working: the boot log, the ASCII, the prompt,
the typography.

A photograph of a real monitor was considered and rejected too. The licence
on anything worth using is a real risk on a page that represents a person,
and a photographed screen aperture has one fixed aspect ratio, which would
letterbox the site on a wide display and need a second image for the phone.

**No screen effect.** No scanlines, no vignette, no glow, so **B4 holds with
no exceptions**: `verify-motion.mjs` walks every element and pseudo element
on the page and fails on any background gradient except the white to grey
clipped to the hero heading, which B5 asks for.

**Surfaces that separate.** The dark list in B4 is narrow and its middle is
crowded, so an earlier palette ran canvas, `#181818`, `#1f1f1f`, `#272727`,
four values close enough in luminance that panels dissolved into the page and
the screen read as one murky slab. Every surface moved up a step and the
default border became the lighter of the two. Nothing outside the approved
list was invented; the range is simply used across its whole width instead of
bunched in the middle. `inspect.mjs` measures the luminance of the page
against the bars and fails if they are not clearly apart.

**The guide.** A dialogue box in the register of a game tutorial: four panels,
text typing itself out, the same key finishing the line and turning the page.
It follows the boot on a first visit so arrival is one sequence rather than
two interruptions, then never opens unasked again. `guide`, a typed `?`, or
the `?` key on the housing reopen it.

**The boot.** Landing on `/` plays a kernel log on the way up, the way a
Linux box does. The numbers in it are real: the repository count and language
share come from the GitHub snapshot, and the timestamps are the actual
milliseconds since the component mounted, so the log is a record of the page
loading rather than a prop. It plays once per session, never under reduced
motion, and any key or click skips it.

**The interaction model.** One screen, which never scrolls as a document.
You type a command into the bar at the bottom. On Enter the text lifts out of
the input and flies up to the bar pinned at the top, lands, types itself out,
and the result prints underneath it line after line. Running another command
replaces the result and returns it to the top.

The flight is a measured transform: the shell reads where the text is and
where it is going, then moves a copy of it with one `translate3d`. Nothing
reflows. Under `prefers-reduced-motion` it never runs at all, and the command
simply appears in the bar.

**The furniture.** A line number gutter down the left of every printed block,
a status rail on the right, and a status strip along the bottom with the shell
path, the run count and a clock. The rail carries the avatar, live session
facts (host, uptime, the accent in use, what you have run) and the GitHub
snapshot. It shows from 1280px up; below that the content takes the full
width.

`about` is laid out the way `neofetch` prints: the picture on the left, the
machine's specification on the right, the palette strip underneath, then the
language share.

## GitHub data

`npm run github` reads the public profile and writes `src/data/github.json`
plus `public/avatar.png`. A build time snapshot rather than a runtime fetch:
the page then needs no network, cannot be rate limited in front of a visitor,
and cannot show a spinner where a number should be. The snapshot carries the
date it was taken and the UI prints that date, so a stale number is never
passed off as live. Re-run it whenever the numbers matter.

The avatar is downloaded rather than hotlinked, so opening the page tells
GitHub nothing about who is reading it.

One honest note the UI makes itself: by bytes, the languages read TypeScript
50.1% and Go 5%. That is true and it is also misleading, because a React app
is simply more characters than a Go service doing more work. The `about` view
says so next to the figures rather than quietly picking a flattering metric.

Commands are routes, so every destination is still a shareable URL and the
back button still means something. Nothing needs typing either: every command
is also a link, the entry screen lists them all, and the chips under the input
run them on a tap.

```
src/
  index.css              design tokens and the named text styles
  data/site.js           every fact on the site, in one file
  lib/commands.js        command to route resolution: pure, no DOM, no React
  hooks/useTyped.js      the typewriter and the line by line stagger
  components/
    Shell.jsx            chrome, the pinned command, the flight, the input
    BootSequence.jsx     the kernel log, once per session
    Guide.jsx            the tutorial box, once ever
    StatusRail.jsx       the right hand rail and the session clock
    AsciiMark.jsx        the boot banner and the rail badge, drawn in text
    Printout.jsx         Printout, Line, Row, View: numbered output that prints
    Explorer.jsx         the file tree and preview pane behind `work`
    ArchFlow.jsx         the data path of a project, as placed elements
    primitives.jsx       Button, Chip, Rule
    Seo.jsx              per view title, meta, canonical, JSON-LD
  views/
    BootView.jsx         "/" the entry: boots, types the headline, lists commands
    HelpView.jsx AboutView.jsx WorkView.jsx ProjectView.jsx
    StackView.jsx TimelineView.jsx FaqView.jsx ContactView.jsx
    ResumeView.jsx LegalView.jsx NotFoundView.jsx
scripts/
  audit.mjs postbuild.mjs shots.mjs inspect.mjs sections.mjs
  verify-motion.mjs capture-demo.mjs
```

`lib/commands.js` holds the whole command set and reads only from
`data/site.js`, so the terminal can never drift from the rest of the site. It
also runs in reverse: `commandForPath` turns a cold load on `/work` back into
the word `work` in the bar, so a deep link looks like something you typed.

### Editing content

Almost everything you will want to change lives in `src/data/site.js`. The
components read from it; none of them hardcode copy. Changing a project
summary, adding a skill, or rewording the tagline is a one file edit.

That includes the terminal. Adding a project to the `projects` array gives you
a row in `work`, an id for `open`, a file in the explorer tree, a case study
page, and an entry in the sitemap, with no other edit.

Two exceptions. A new command is a row in the `COMMANDS` table in
`src/lib/commands.js`, a route in `App.jsx` and a view in `src/views/`. The
accent ring the `theme` command walks is the `ACCENTS` array at the top of
`Shell.jsx`; every stop in it clears 7:1 on the canvas, so adding one means
checking its contrast first.

Deployed builds: set `demo` to the live URL and `shot` to `/shots/<slug>.png`
on a project, then run `npm run capture`. It drives Chromium over the real
deployment and writes the image. A project without a `shot` falls back to its
architecture flow, so nothing ever renders an empty placeholder.

### The design system

`src/index.css` is the only place sizes and colours are defined.

- **Type.** Geist, with Geist Mono for numerics and code. Every text element
  uses a named style (`heading-1`, `title-3`, `body-6`, `button-md`,
  `caption-4`), declared once with `@utility` so they take responsive variants.
  Never set a loose size and weight on an element.
- **Spacing.** Thirteen tokens, `0` through `900`. Use `p-300`, `gap-200`.
  Never `p-4` or `gap-6`; the audit fails the build on those.
- **Colour.** Flat backgrounds only, from the approved dark list, on the warm
  near black `#131209`. The accent is phosphor amber `#f2a65a`, 9.1:1 on that
  canvas: a terminal, not a green one. `theme` rewrites `--color-accent` at
  runtime, so one variable restyles the whole page rather than the shell
  alone. The single gradient on the site is the white to grey on hero
  headings.
- **Motion.** One curve, `ease-base`. Only `transform` and `opacity` animate.

A note on one trap: the page background token is `--color-canvas`, not
`--color-base`. Naming it `base` generates a `text-base` utility that collides
with Tailwind's own `text-base` font size, which silently breaks text colour on
accent buttons.

### Accessibility and ship details

Skip to content link, visible focus rings, semantic landmarks, alt text and an
ordered text description behind every diagram, `aria-current` on the live nav
item, inline form validation with specific error messages, a branded 404,
privacy and terms pages, favicon, and full social tags. No cookie banner,
because the site sets no cookies and runs no analytics.
