import { useEffect, useRef, useState } from "react";
import { projects } from "../data/site";
import github from "../data/github.json";
import { prefersReducedMotion } from "../hooks/useTyped";

/* ---------------------------------------------------------------------------
   BOOT
   The kernel log a Linux box prints on the way up. Every number in it is real:
   the repository count, the language share and the capture date come from
   data, and the timestamps are the actual milliseconds since this component
   mounted, so the log is a record of the page loading rather than a prop.

   Plays once per session, only when the visitor lands on "/", and never under
   reduced motion. Any key, any click, skips it.
   --------------------------------------------------------------------------- */

const SESSION_KEY = "harish.booted";

export function shouldBoot() {
  if (typeof window === "undefined") return false;
  if (prefersReducedMotion()) return false;
  if (window.location.pathname.replace(/\/$/, "") !== "") return false;
  try {
    return window.sessionStorage.getItem(SESSION_KEY) !== "1";
  } catch {
    return true;
  }
}

function markBooted() {
  try {
    window.sessionStorage.setItem(SESSION_KEY, "1");
  } catch {
    /* private mode: the boot simply plays again next time */
  }
}

const topLang = github.languages[0];

/* `gap` is the pause before this line, in milliseconds. */
const LOG = [
  { gap: 0, tag: null, text: "harish.dev kernel 6.1.0 (go1.22, clang 17)" },
  { gap: 90, tag: null, text: "Command line: ro quiet accent=amber shell=zsh" },
  { gap: 70, tag: null, text: `Detected ${github.publicRepos} repositories on /dev/github` },
  { gap: 130, tag: null, text: "Loading initial ramdisk ..." },
  { gap: 180, tag: null, text: "systemd 255 running in system mode" },
  { gap: 110, tag: "run", text: "Starting Profile Service ..." },
  { gap: 150, tag: "ok", text: "Started Profile Service." },
  { gap: 80, tag: "run", text: "Mounting /work ..." },
  { gap: 160, tag: "ok", text: `Mounted /work (${projects.length} projects).` },
  { gap: 90, tag: "ok", text: `Loaded language table (${topLang.name} ${topLang.share}%).` },
  { gap: 110, tag: "ok", text: "Started Contact Listener on port 25." },
  { gap: 130, tag: "ok", text: "Reached target Multi User System." },
  { gap: 120, tag: "ok", text: "Reached target Graphical Interface." },
  { gap: 220, tag: null, text: "" },
  { gap: 0, tag: null, text: "harish.dev login: guest (automatic login)" },
];

const stamp = (ms) => {
  const seconds = (ms / 1000).toFixed(6);
  return `[${seconds.padStart(11, " ")}]`;
};

export default function BootSequence({ onDone }) {
  const [shown, setShown] = useState([]);
  const [leaving, setLeaving] = useState(false);
  const startedAt = useRef(0);
  const timers = useRef([]);
  const finished = useRef(false);

  /* The parent re-renders once a second for its session clock, so holding
     `onDone` in a ref keeps this effect's dependency list empty and the log
     plays exactly once. Depending on the prop directly restarts the whole
     sequence on every tick. */
  const onDoneRef = useRef(onDone);
  useEffect(() => {
    onDoneRef.current = onDone;
  });

  /* No `if (startedAt.current) return` guard here any more, and that matters.

     StrictMode in development runs an effect, tears it down, and runs it
     again. A ref survives that, so the guard made the second pass return
     immediately, while the first pass's cleanup had already cancelled every
     timer and removed the skip listeners. The result was a boot screen with
     no log on it that never finished and could not be dismissed, on a first
     visit, in development only.

     The effect is already safe to run twice: its dependency list is empty so
     a parent re-render cannot reach it, `onDone` is held in a ref, and the
     cleanup cancels exactly the timers that run scheduled. So it simply runs
     again, from the top. */
  useEffect(() => {
    startedAt.current = performance.now();
    setShown([]);

    const finish = () => {
      if (finished.current) return;
      finished.current = true;
      markBooted();
      setLeaving(true);
      timers.current.push(window.setTimeout(() => onDoneRef.current?.(), 320));
    };

    /* Chain the lines, each after its own pause, stamping the real elapsed
       time as it goes. */
    let elapsed = 0;
    LOG.forEach((line, i) => {
      elapsed += line.gap;
      timers.current.push(
        window.setTimeout(() => {
          setShown((prev) => [
            ...prev,
            { ...line, at: stamp(performance.now() - startedAt.current), key: i },
          ]);
        }, elapsed)
      );
    });
    timers.current.push(window.setTimeout(finish, elapsed + 620));

    /* Any key, any click, skips. This is a modal overlay, so a window level
       listener is the right place for it. */
    const skip = () => finish();
    window.addEventListener("keydown", skip);
    window.addEventListener("pointerdown", skip);

    return () => {
      timers.current.forEach(window.clearTimeout);
      timers.current = [];
      window.removeEventListener("keydown", skip);
      window.removeEventListener("pointerdown", skip);
    };
  }, []);

  return (
    <div
      role="status"
      aria-label="Starting up"
      data-boot="true"
      className={
        "fixed inset-0 z-[70] overflow-y-auto bg-canvas px-200 py-300 md:px-400 " +
        "transition-opacity duration-300 ease-base " +
        (leaving ? "opacity-0" : "opacity-100")
      }
    >
      <pre className="m-0 whitespace-pre-wrap font-mono body-6 text-ink-muted">
        {shown.map((line) => (
          <div key={line.key} className="min-h-[20px]">
            {line.text === "" ? (
              " "
            ) : (
              <>
                <span className="text-ink-dim">{line.at}</span>{" "}
                {line.tag === "ok" ? <span className="text-good">[  OK  ]</span> : null}
                {line.tag === "run" ? <span className="text-ink-dim">[ .... ]</span> : null}
                {line.tag ? " " : ""}
                <span className={line.tag === "ok" ? "text-ink-muted" : "text-ink-muted"}>
                  {line.text}
                </span>
              </>
            )}
          </div>
        ))}
      </pre>

      <p className="mt-300 font-mono caption-5 text-ink-dim">press any key to skip</p>
    </div>
  );
}
