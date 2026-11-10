import { projects } from "../data/site";
import github from "../data/github.json";

/* ---------------------------------------------------------------------------
   THE DESKTOP

   What the terminal is running on. Until now the shell was the page: a flat
   canvas with panels drawn on it, and a translucent panel over a flat canvas
   is just a slightly different flat canvas. Blur needs something behind it
   to be worth paying for.

   So this is the something. Three layers, all flat fills from B4's list, so
   nothing here is a gradient and nothing invents a colour:

     1. the canvas itself
     2. a dot grid, drawn as an SVG pattern rather than a radial-gradient,
        because B4 forbids a gradient in a background and a repeating
        <circle> is the same picture without breaking the rule
     3. the silhouette and the ghost log, which is where the texture a
        reader actually notices comes from

   It is fixed and inert: it never scrolls, never takes a click, and is
   hidden from assistive technology, because every fact printed on it is
   already printed somewhere a screen reader can reach.

   The silhouette is stroked in the accent rather than filled with it, so
   `theme` re-tints the wallpaper along with everything else and the sweep
   has something to cross.
   --------------------------------------------------------------------------- */

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const shortDate = (iso) => {
  const [y, m] = iso.split("-");
  return `${MONTHS[Number(m) - 1]} ${y}`;
};

/* Every number below is read from the same data the rail and the boot log
   read. A wallpaper that lies is a wallpaper that has to be maintained. */
const UNIT = `$ systemctl --user status portfolio.service
  ● portfolio.service — ${github.name}
     Loaded: loaded (/etc/systemd/user/portfolio.service)
     Active: active (running) since ${shortDate(github.joined)}
   Main PID: 1 (zsh)
      Tasks: ${projects.length} (limit: ${projects.length})
     Memory: ${github.publicRepos} repos, ${github.stars} stars`;

const DMESG = `[    0.004012 ] reached target basic system
[    0.118370 ] started session 1 of guest
[    0.302881 ] mounted ~/work (${projects.length} projects)
[    0.414006 ] ${github.languages[0].name} ${github.languages[0].share}% of tree`;

const UNAME = `$ uname -a
harish.dev 6.1.0 #1 SMP x86_64 GNU/Linux`;

export default function Desktop() {
  return (
    <div className="desktop desktop-in" aria-hidden="true">
      <div className="desktop-dots" />

      {/* The mountain, as a flat solid with a lit edge. Nothing about it is
          a logo: it is three strokes that read as a distro wallpaper from
          across the room and as a chevron up close. */}
      <svg className="desktop-sil" viewBox="0 0 400 240" preserveAspectRatio="xMidYMax meet">
        <path d="M200 8 L336 232 L268 232 L200 116 L132 232 L64 232 Z" />
        <path className="desktop-sil-lit" d="M200 8 L336 232" />
      </svg>

      <pre className="desktop-ghost" style={{ left: "3%", top: "14%" }}>
        {UNIT}
      </pre>
      <pre className="desktop-ghost" style={{ left: "52%", top: "58%" }}>
        {DMESG}
      </pre>
      <pre className="desktop-ghost" style={{ left: "8%", top: "68%" }}>
        {UNAME}
      </pre>
    </div>
  );
}
