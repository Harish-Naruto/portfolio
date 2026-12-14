/* Browser fingerprinting.
 *
 * Collects the signals a browser exposes without asking permission, hashes
 * them into one stable id, and reports roughly how distinguishing the set
 * turned out to be. No cookies, no localStorage key: the id is derived
 * fresh on every visit from the machine itself, so clearing site data does
 * not reset it.
 *
 * Every probe is wrapped. A browser that blocks one of them (Brave shields,
 * Firefox resistFingerprinting, an old Safari) returns a marker instead of
 * throwing, and that refusal is itself a signal.
 */

const BLOCKED = "blocked";
const ABSENT = "none";

/* Each signal is worth roughly this many bits of entropy in the wild. Rough
   numbers from the public fingerprinting literature, used only to show how
   identifying a given visitor is. */
const ENTROPY_WEIGHTS = {
  canvas: 8.6,
  webgl: 7.2,
  audio: 5.4,
  fonts: 6.1,
  screen: 4.8,
  timezone: 3.0,
  languages: 2.3,
  cores: 2.0,
  memory: 1.4,
  platform: 1.6,
  gpuRenderer: 6.8,
  ua: 4.5,
};

/* ------------------------------------------------------------------ hash */

/* SHA-256 where it is available, a cheap FNV-1a fallback where it is not
   (plain http on a LAN, mainly). The fallback is shorter, and the server
   accepts any hex id of 16 characters or more. */
async function hash(text) {
  try {
    if (globalThis.crypto?.subtle) {
      const bytes = new TextEncoder().encode(text);
      const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);
      return [...new Uint8Array(digest)]
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
    }
  } catch {
    /* fall through */
  }
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < text.length; i++) {
    h1 ^= text.charCodeAt(i);
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ text.charCodeAt(i), 0x85ebca6b) >>> 0;
  }
  return (h1.toString(16).padStart(8, "0") + h2.toString(16).padStart(8, "0")).repeat(2);
}

const short = (h) => String(h).slice(0, 16);

/* ---------------------------------------------------------------- canvas */

/* Text and shape rasterisation differs by GPU, driver, font stack and
   anti-aliasing settings. Same browser version on two machines, two
   different images. */
async function canvasHash() {
  try {
    const canvas = document.createElement("canvas");
    canvas.width = 280;
    canvas.height = 60;
    const ctx = canvas.getContext("2d");
    if (!ctx) return ABSENT;

    ctx.textBaseline = "top";
    ctx.font = "14px 'Arial'";
    ctx.fillStyle = "#f60";
    ctx.fillRect(10, 1, 62, 20);
    ctx.fillStyle = "#069";
    ctx.fillText("harish.dev \u{1F512} 0123", 2, 15);
    ctx.fillStyle = "rgba(102, 204, 0, 0.7)";
    ctx.fillText("harish.dev \u{1F512} 0123", 4, 25);

    /* Composite and curve work widens the gap between renderers. */
    ctx.globalCompositeOperation = "multiply";
    for (const [color, x] of [["#f0f", 50], ["#0ff", 100], ["#ff0", 75]]) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, 30, 24, 0, Math.PI * 2, true);
      ctx.closePath();
      ctx.fill();
    }

    const data = canvas.toDataURL();
    /* An all-white or empty image means the canvas was spoofed or blocked. */
    if (data.length < 128) return BLOCKED;
    return short(await hash(data));
  } catch {
    return BLOCKED;
  }
}

/* ----------------------------------------------------------------- webgl */

function webglInfo() {
  try {
    const canvas = document.createElement("canvas");
    const gl =
      canvas.getContext("webgl2") ||
      canvas.getContext("webgl") ||
      canvas.getContext("experimental-webgl");
    if (!gl) return { vendor: ABSENT, renderer: ABSENT, params: ABSENT };

    const dbg = gl.getExtension("WEBGL_debug_renderer_info");
    const vendor = dbg ? gl.getParameter(dbg.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR);
    const renderer = dbg
      ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)
      : gl.getParameter(gl.RENDERER);

    /* Driver limits vary by GPU and are stable across sessions. */
    const limits = [
      gl.MAX_TEXTURE_SIZE,
      gl.MAX_RENDERBUFFER_SIZE,
      gl.MAX_VIEWPORT_DIMS,
      gl.MAX_VERTEX_ATTRIBS,
      gl.MAX_VARYING_VECTORS,
      gl.MAX_VERTEX_UNIFORM_VECTORS,
      gl.MAX_FRAGMENT_UNIFORM_VECTORS,
      gl.MAX_COMBINED_TEXTURE_IMAGE_UNITS,
      gl.ALIASED_LINE_WIDTH_RANGE,
      gl.ALIASED_POINT_SIZE_RANGE,
    ].map((p) => {
      try {
        const v = gl.getParameter(p);
        return v?.length ? [...v].join(",") : String(v);
      } catch {
        return "?";
      }
    });

    let extensions = "";
    try {
      extensions = (gl.getSupportedExtensions() || []).sort().join(",");
    } catch {
      extensions = "";
    }

    return {
      vendor: String(vendor || ABSENT),
      renderer: String(renderer || ABSENT),
      params: limits.join("|") + "#" + extensions,
    };
  } catch {
    return { vendor: BLOCKED, renderer: BLOCKED, params: BLOCKED };
  }
}

/* ----------------------------------------------------------------- audio */

/* The same oscillator through the same compressor produces slightly
   different floats on different audio stacks. Offline, so nothing is heard
   and no permission is needed. */
function audioHash() {
  return new Promise((resolve) => {
    try {
      const Ctx = window.OfflineAudioContext || window.webkitOfflineAudioContext;
      if (!Ctx) return resolve(ABSENT);

      const ctx = new Ctx(1, 44100, 44100);
      const oscillator = ctx.createOscillator();
      oscillator.type = "triangle";
      oscillator.frequency.setValueAtTime(10000, ctx.currentTime);

      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-50, ctx.currentTime);
      compressor.knee.setValueAtTime(40, ctx.currentTime);
      compressor.ratio.setValueAtTime(12, ctx.currentTime);
      compressor.attack.setValueAtTime(0, ctx.currentTime);
      compressor.release.setValueAtTime(0.25, ctx.currentTime);

      oscillator.connect(compressor);
      compressor.connect(ctx.destination);
      oscillator.start(0);

      /* Never leave the promise open if rendering stalls. */
      const bail = setTimeout(() => resolve(BLOCKED), 1200);

      ctx.oncomplete = (event) => {
        clearTimeout(bail);
        try {
          const channel = event.renderedBuffer.getChannelData(0);
          let sum = 0;
          for (let i = 4500; i < 5000; i++) sum += Math.abs(channel[i]);
          resolve(sum ? sum.toString().slice(0, 18) : BLOCKED);
        } catch {
          resolve(BLOCKED);
        }
        try {
          oscillator.disconnect();
          compressor.disconnect();
        } catch {
          /* already torn down */
        }
      };

      ctx.startRendering();
    } catch {
      resolve(BLOCKED);
    }
  });
}

/* ----------------------------------------------------------------- fonts */

/* Which fonts are installed says a lot about the machine: an Office install,
   a design suite, a Linux distro's default set. Detected by measuring a
   string against each font with a known fallback behind it. */
const FONT_PROBES = [
  "Arial", "Arial Black", "Arial Narrow", "Bahnschrift", "Calibri", "Cambria",
  "Candara", "Comic Sans MS", "Consolas", "Constantia", "Corbel", "Courier New",
  "Ebrima", "Franklin Gothic", "Gabriola", "Gadugi", "Georgia", "Impact",
  "Ink Free", "Javanese Text", "Leelawadee UI", "Lucida Console", "Lucida Sans",
  "Malgun Gothic", "Marlett", "Microsoft Himalaya", "Microsoft JhengHei",
  "Microsoft New Tai Lue", "Microsoft PhagsPa", "Microsoft Sans Serif",
  "Microsoft Tai Le", "Microsoft YaHei", "MingLiU", "Mongolian Baiti",
  "MS Gothic", "MV Boli", "Myanmar Text", "Nirmala UI", "Palatino Linotype",
  "Segoe Print", "Segoe Script", "Segoe UI", "SimSun", "Sitka", "Sylfaen",
  "Symbol", "Tahoma", "Times New Roman", "Trebuchet MS", "Verdana", "Webdings",
  "Wingdings", "Yu Gothic",
  "Helvetica", "Helvetica Neue", "Menlo", "Monaco", "Geneva", "Optima",
  "Futura", "Baskerville", "Didot", "Papyrus", "Zapfino", "American Typewriter",
  "Andale Mono", "Apple Chancery", "Avenir", "Chalkboard", "Copperplate",
  "Gill Sans", "Hoefler Text", "Lucida Grande", "Marker Felt", "Noteworthy",
  "SF Mono", "Skia", "Snell Roundhand",
  "DejaVu Sans", "DejaVu Serif", "DejaVu Sans Mono", "Liberation Sans",
  "Liberation Serif", "Liberation Mono", "Ubuntu", "Ubuntu Mono", "Cantarell",
  "FreeSans", "Nimbus Sans", "Noto Sans", "Noto Serif", "Droid Sans",
  "Roboto", "Open Sans", "Lato", "Source Code Pro", "Fira Code", "JetBrains Mono",
  "Cascadia Code", "Inconsolata", "Hack", "IBM Plex Mono",
];

function detectFonts() {
  try {
    const BASES = ["monospace", "sans-serif", "serif"];
    const TEXT = "mmmmmmmmmmlli WiJ@#";
    const SIZE = "72px";

    const span = document.createElement("span");
    span.style.cssText =
      "position:absolute;left:-9999px;top:-9999px;visibility:hidden;" +
      `font-size:${SIZE};line-height:normal;white-space:nowrap;`;
    span.textContent = TEXT;
    document.body.appendChild(span);

    /* Baseline width of the fallback families on their own. */
    const baseline = {};
    for (const base of BASES) {
      span.style.fontFamily = base;
      baseline[base] = [span.offsetWidth, span.offsetHeight];
    }

    const found = [];
    for (const font of FONT_PROBES) {
      /* A font that is not installed falls through to the base family and
         measures identically. Any difference against any base means it
         rendered. */
      const hit = BASES.some((base) => {
        span.style.fontFamily = `'${font}',${base}`;
        return (
          span.offsetWidth !== baseline[base][0] || span.offsetHeight !== baseline[base][1]
        );
      });
      if (hit) found.push(font);
    }

    document.body.removeChild(span);
    return found;
  } catch {
    return [];
  }
}

/* --------------------------------------------------------------- the rest */

function screenInfo() {
  try {
    const s = window.screen || {};
    return {
      screen: `${s.width || 0}x${s.height || 0}x${s.colorDepth || 0}@${
        window.devicePixelRatio || 1
      }`,
      /* The chrome around the viewport: toolbars, docks, taskbars. */
      avail: `${s.availWidth || 0}x${s.availHeight || 0}`,
      viewport: `${window.innerWidth || 0}x${window.innerHeight || 0}`,
      orientation: s.orientation?.type || ABSENT,
    };
  } catch {
    return { screen: ABSENT, avail: ABSENT, viewport: ABSENT, orientation: ABSENT };
  }
}

/* A private window has a much smaller storage quota than a normal one.
   Not conclusive, so it is reported as a guess, not a fact. */
async function guessIncognito() {
  try {
    if (!navigator.storage?.estimate) return null;
    const { quota } = await navigator.storage.estimate();
    if (!quota) return null;
    return quota < 150_000_000 ? 1 : 0;
  } catch {
    return null;
  }
}

function mediaFlags() {
  const ask = (query) => {
    try {
      return window.matchMedia(query).matches;
    } catch {
      return false;
    }
  };
  return {
    colorScheme: ask("(prefers-color-scheme: dark)") ? "dark" : "light",
    reducedMotion: ask("(prefers-reduced-motion: reduce)"),
    contrast: ask("(prefers-contrast: more)") ? "more" : "normal",
    hover: ask("(hover: hover)"),
    pointer: ask("(pointer: coarse)") ? "coarse" : "fine",
    hdr: ask("(dynamic-range: high)"),
  };
}

function plugins() {
  try {
    return [...(navigator.plugins || [])]
      .map((p) => p.name)
      .sort()
      .join(",")
      .slice(0, 256);
  } catch {
    return ABSENT;
  }
}

/* Automation leaves traces. Worth knowing which visits are a person. */
function automationFlags() {
  try {
    const marks = [];
    if (navigator.webdriver) marks.push("webdriver");
    if (window.callPhantom || window._phantom) marks.push("phantom");
    if (window.__nightmare) marks.push("nightmare");
    if (navigator.userAgent.includes("Headless")) marks.push("headless-ua");
    if (window.chrome && !window.chrome.runtime && /Chrome/.test(navigator.userAgent)) {
      marks.push("no-runtime");
    }
    /* A real browser has at least one language. */
    if (!navigator.languages?.length) marks.push("no-languages");
    return marks.join(",") || ABSENT;
  } catch {
    return ABSENT;
  }
}

/* ------------------------------------------------------------- the whole */

let cached = null;

/** Collect every signal and derive the visitor id. Cached per page load. */
export async function fingerprint() {
  if (cached) return cached;

  const nav = navigator || {};
  const [canvas, audio, incognito] = await Promise.all([
    canvasHash(),
    audioHash(),
    guessIncognito(),
  ]);

  const gl = webglInfo();
  const fonts = detectFonts();
  const view = screenInfo();
  const media = mediaFlags();

  const webgl = short(await hash(gl.params));

  const signals = {
    /* identity surface */
    canvas,
    webgl,
    audio: short(audio),
    gpuVendor: gl.vendor,
    gpuRenderer: gl.renderer,
    fonts: fonts.join(","),
    fontCount: fonts.length,

    /* machine */
    screen: view.screen,
    avail: view.avail,
    viewport: view.viewport,
    orientation: view.orientation,
    cores: nav.hardwareConcurrency ?? null,
    memory: nav.deviceMemory ?? null,
    touch: (nav.maxTouchPoints ?? 0) > 0,
    platform: nav.userAgentData?.platform || nav.platform || ABSENT,

    /* locale */
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || ABSENT,
    tzOffset: new Date().getTimezoneOffset(),
    languages: (nav.languages || [nav.language]).filter(Boolean).join(","),

    /* preferences */
    colorScheme: media.colorScheme,
    reducedMotion: media.reducedMotion,
    contrast: media.contrast,
    hover: media.hover,
    pointer: media.pointer,
    hdr: media.hdr,

    /* browser */
    ua: nav.userAgent || ABSENT,
    uaBrands: nav.userAgentData?.brands?.map((b) => `${b.brand} ${b.version}`).join(",") || ABSENT,
    mobile: nav.userAgentData?.mobile ?? null,
    plugins: plugins(),
    pdfViewer: nav.pdfViewerEnabled ?? null,
    cookies: nav.cookieEnabled ?? null,
    dnt: nav.doNotTrack === "1" || window.doNotTrack === "1" || nav.globalPrivacyControl === true,
    incognito,
    automation: automationFlags(),
  };

  /* Only the stable signals go into the id. Viewport, orientation and the
     colour scheme change within a single visit, so including them would
     split one person into several. */
  const stable = [
    signals.canvas,
    signals.webgl,
    signals.audio,
    signals.gpuVendor,
    signals.gpuRenderer,
    signals.fonts,
    signals.screen,
    signals.cores,
    signals.memory,
    signals.platform,
    signals.timezone,
    signals.languages,
    signals.ua,
    signals.touch,
  ].join("::");

  signals.id = await hash(stable);

  /* How identifying this particular set turned out to be. A probe that was
     blocked or absent contributes nothing. */
  let bits = 0;
  for (const [key, weight] of Object.entries(ENTROPY_WEIGHTS)) {
    const value = key === "fonts" ? signals.fontCount : signals[key];
    const dead = value === BLOCKED || value === ABSENT || value == null || value === 0;
    if (!dead) bits += weight;
  }
  signals.entropy = Math.round(bits * 10) / 10;

  cached = signals;
  return signals;
}

export { BLOCKED, ABSENT };
