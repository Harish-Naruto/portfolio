import { useEffect, useRef } from "react";
import { projects } from "../data/site";
import github from "../data/github.json";
import { prefersReducedMotion } from "../hooks/useTyped";
import { CELL, Life, Pipes, SKINS } from "../lib/wallpaper";

/* ---------------------------------------------------------------------------
   THE DESKTOP

   What the terminal is running on. Blur over a flat canvas is a slightly
   different flat canvas, so this is the something that makes the glass worth
   paying for.

   Four layers, all flat fills from B4's list, so nothing here is a gradient:

     1. the canvas itself
     2. Conway's Life, on the grid the static dots used to draw. The
        wallpaper is a computation rather than a picture of one, which is the
        same standard every number on this site already meets.
     3. the silhouette and the ghost log, the texture a reader notices
     4. pipes, but only once nobody has touched anything for three minutes

   Fixed and inert: never scrolls, never takes a click, hidden from assistive
   technology, and unselectable, because every fact printed on it is already
   printed somewhere a screen reader can reach.
   --------------------------------------------------------------------------- */

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const shortDate = (iso) => {
  const [y, m] = iso.split("-");
  return `${MONTHS[Number(m) - 1]} ${y}`;
};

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

/* The seed. A real number, so the opening pattern is the same every time
   rather than different noise on every reload. */
const SEED = github.publicRepos * 7919 + projects.length * 104729;

const STEP_MS = 240;      // one generation
const IDLE_MS = 180000;   // three minutes before the pipes come out
const PIPE_MS = 90;       // one cell of pipe

/* Straight off B4's dark list, which the static dot grid this replaces was
   not: that used #383838, a value I had invented. A dead cell is the quiet
   surface, a live one the top of the list, and nothing here is ever the
   accent. Reading the accent off the document would put a saturated colour
   behind running text at whatever opacity the glass happened to be. */
const DEAD = "#272727";
const LIVE = "#313131";
const PIPE = "#313131";

export default function Desktop({ skin = "amber", generation = 0 }) {
  const lifeCanvas = useRef(null);
  const pipeCanvas = useRef(null);
  const pointer = useRef({ x: -9999, y: -9999, on: false });

  /* `generation` is a counter the shell increments whenever it wants the
     field stirred: a command run, a theme change. Held in a ref so the
     effect below does not tear the simulation down to read it. */
  const stir = useRef(generation);
  stir.current = generation;

  const skinRef = useRef(skin);
  skinRef.current = skin;

  useEffect(() => {
    const canvas = lifeCanvas.current;
    const pipeEl = pipeCanvas.current;
    if (!canvas || !pipeEl) return undefined;

    /* Below md the glass goes opaque, so the only wallpaper anyone sees is
       the 16px gutter around the windows. Running a simulation to fill it
       would be work done to be invisible. */
    const small = window.matchMedia("(max-width: 767px)");
    const reduced = prefersReducedMotion();

    const ctx = canvas.getContext("2d");
    const pipeCtx = pipeEl.getContext("2d");

    let life = null;
    let pipes = null;
    let raf = 0;
    let lastStep = 0;
    let lastPipe = 0;
    let lastStir = stir.current;
    let idleSince = performance.now();
    let piping = false;
    let dpr = 1;

    const fit = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      for (const el of [canvas, pipeEl]) {
        el.width = Math.floor(w * dpr);
        el.height = Math.floor(h * dpr);
        el.style.width = `${w}px`;
        el.style.height = `${h}px`;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      pipeCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const cols = Math.ceil(w / CELL) + 1;
      const rows = Math.ceil(h / CELL) + 1;
      life = new Life(cols, rows, SEED);
      pipes = new Pipes(cols, rows);
      pipeCtx.clearRect(0, 0, w, h);
      draw();
    };

    const draw = () => {
      if (!life) return;
      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.clearRect(0, 0, w, h);

      const shape = SKINS[skinRef.current] || SKINS.amber;
      const { cols, rows, cur, age } = life;
      const p = pointer.current;

      ctx.lineWidth = 1;

      for (let y = 0; y < rows; y++) {
        const py = y * CELL + CELL / 2;
        for (let x = 0; x < cols; x++) {
          const px = x * CELL + CELL / 2;
          const i = y * cols + x;
          const alive = cur[i] === 1;

          /* The pointer lights the cells under it. This is the only part of
             the wallpaper that moves independently of the simulation, and it
             is what makes the glass read as glass: the thing behind the
             window reacts to you while the thing in front of it does not. */
          let lift = 0;
          if (p.on) {
            const d = Math.hypot(px - p.x, py - p.y);
            if (d < 130) lift = (1 - d / 130) ** 2;
          }

          if (!alive && lift < 0.04) {
            /* A dead cell is the dot grid the wallpaper used to be. */
            ctx.fillStyle = DEAD;
            ctx.strokeStyle = DEAD;
            shape(ctx, px, py, 0);
            continue;
          }

          const r = alive ? Math.min(age[i] / 8, 1) * 0.75 + lift * 0.25 : lift * 0.6;
          ctx.fillStyle = alive || lift > 0.35 ? LIVE : DEAD;
          ctx.strokeStyle = ctx.fillStyle;
          shape(ctx, px, py, r);
        }
      }
    };

    const drawPipes = () => {
      const segments = pipes.advance();
      pipeCtx.strokeStyle = PIPE;
      pipeCtx.lineWidth = 2.5;
      pipeCtx.lineCap = "round";
      for (const s of segments) {
        const x1 = s.from.x * CELL + CELL / 2;
        const y1 = s.from.y * CELL + CELL / 2;
        const x2 = s.to.x * CELL + CELL / 2;
        const y2 = s.to.y * CELL + CELL / 2;
        pipeCtx.beginPath();
        if (s.turned) {
          /* A corner, drawn as a quarter turn through the cell it pivots in
             rather than a mitre. This is the whole look of pipes.sh. */
          pipeCtx.moveTo(x1, y1);
          pipeCtx.quadraticCurveTo(x1, y2, x2, y2);
        } else {
          pipeCtx.moveTo(x1, y1);
          pipeCtx.lineTo(x2, y2);
        }
        pipeCtx.stroke();
      }
    };

    const stopPiping = () => {
      if (!piping) return;
      piping = false;
      pipeEl.dataset.on = "false";
      pipeCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    };

    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      if (small.matches) return;

      /* Nothing to draw for, so draw nothing. A hidden tab still gets a
         throttled frame about once a second, and stepping a two thousand
         cell simulation on each of those is work nobody is looking at and
         battery somebody is paying for. The idle clock is pushed forward
         too, so coming back to a tab does not land straight on the pipes. */
      if (document.hidden) {
        idleSince = now;
        return;
      }

      /* A stir request: the shell ran a command or changed the theme. */
      if (stir.current !== lastStir) {
        lastStir = stir.current;
        life.seed(SEED + lastStir * 2654435761);
        draw();
      }

      if (reduced) return;

      if (now - lastStep >= STEP_MS) {
        lastStep = now;
        life.step();
        /* Life settles into still lifes and blinkers and stops saying
           anything. When it does, reseed rather than leave a dead field. */
        if (life.generation > 24 && life.churn() < 0.004) {
          life.seed(SEED + life.generation * 2654435761);
        }
        draw();
      }

      if (now - idleSince > IDLE_MS) {
        if (!piping) {
          piping = true;
          pipeEl.dataset.on = "true";
        }
        if (now - lastPipe >= PIPE_MS) {
          lastPipe = now;
          drawPipes();
        }
      }
    };

    const wake = (event) => {
      idleSince = performance.now();
      stopPiping();
      if (event && event.type === "pointermove") {
        pointer.current = { x: event.clientX, y: event.clientY, on: true };
      }
    };
    const leave = () => {
      pointer.current = { ...pointer.current, on: false };
    };

    fit();
    raf = requestAnimationFrame(frame);

    window.addEventListener("resize", fit);
    window.addEventListener("pointermove", wake, { passive: true });
    window.addEventListener("pointerleave", leave);
    window.addEventListener("keydown", wake);
    window.addEventListener("pointerdown", wake);
    window.addEventListener("wheel", wake, { passive: true });
    window.addEventListener("touchstart", wake, { passive: true });

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", fit);
      window.removeEventListener("pointermove", wake);
      window.removeEventListener("pointerleave", leave);
      window.removeEventListener("keydown", wake);
      window.removeEventListener("pointerdown", wake);
      window.removeEventListener("wheel", wake);
      window.removeEventListener("touchstart", wake);
    };
  }, []);

  return (
    <div className="desktop desktop-in" aria-hidden="true">
      <canvas ref={lifeCanvas} className="desktop-canvas" />
      <canvas ref={pipeCanvas} className="desktop-pipes" data-on="false" />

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
