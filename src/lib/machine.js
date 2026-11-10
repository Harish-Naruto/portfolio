/* ===========================================================================
   THE MACHINE

   A waybar reports the box it is running on. Until now this one reported a
   repository count, which is a fact about a GitHub account rather than about
   the machine anybody is sitting at.

   Everything below is read from the visitor's own browser and shown only to
   them. Nothing is sent anywhere: there is no request in this file and no
   storage. Where a reading is unavailable, and most of these are unavailable
   in Firefox and Safari, the module returns null and the bar simply does not
   print it. A bar that invents a battery level is worse than one with no
   battery on it.
   =========================================================================== */

/* ---- cores and memory ----
   hardwareConcurrency is everywhere. deviceMemory is Chromium only, and is
   deliberately coarse: the spec rounds it to a power of two, so 8 means
   "somewhere around 8". Printed as GB because that is what it means. */
export function readStatic() {
  if (typeof navigator === "undefined") return {};
  const cores = navigator.hardwareConcurrency || null;
  const memory = navigator.deviceMemory || null;
  const res =
    typeof screen !== "undefined" && screen.width
      ? `${screen.width}x${screen.height}`
      : null;
  return { cores, memory, res, ...readZone() };
}

/* ---- the timezone ----
   The one module here that works in every browser. Battery, connection and
   deviceMemory are all Chromium only, so on Firefox and Safari the whole
   left half of the bar was empty; this fills it, and it reads exactly like a
   real bar module because a real bar has a timezone on it.

   Intl is the right source rather than getTimezoneOffset: an offset is a
   number that two unrelated places share, while the IANA zone is the name of
   somewhere. `zone` is the full identifier for the tooltip and `city` is the
   last segment, which is what fits in a bar. Underscores become spaces
   because the identifier spells it "New_York". */
/* Several zones still resolve to the name they were given decades ago.
   Windows reports Asia/Calcutta, not Asia/Kolkata, and the browser passes
   that straight through: the city was renamed in 2001 and the tz database
   keeps the old spelling as an alias forever so old data stays readable.

   A bar printing "Calcutta" is not reporting a timezone, it is reporting a
   name nobody there uses. These are the renames common enough to meet, with
   the current spelling on the right. */
const RENAMED = {
  Calcutta: "Kolkata",
  Saigon: "Ho Chi Minh",
  Rangoon: "Yangon",
  Katmandu: "Kathmandu",
  Kiev: "Kyiv",
  Ulan_Bator: "Ulaanbaatar",
  Asmera: "Asmara",
  Dacca: "Dhaka",
};

export function readZone() {
  try {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (!zone) return { zone: null, city: null };
    const last = zone.split("/").pop();
    const city = (RENAMED[last] || last).replace(/_/g, " ");
    return { zone, city };
  } catch {
    /* Intl is everywhere, but a locked down environment can still throw. */
    return { zone: null, city: null };
  }
}

/* ---- the network ----
   effectiveType is the honest one: it is the connection's measured quality
   rather than its advertised type, so a throttled 4G reads as "3g". Chromium
   only. navigator.onLine works everywhere and is the fallback, though all it
   really promises is that a network interface exists. */
export function readNetwork() {
  if (typeof navigator === "undefined") return { label: null, online: true };
  const online = navigator.onLine !== false;
  const c = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  if (!online) return { label: "offline", online: false };
  if (!c || !c.effectiveType) return { label: null, online };
  return { label: c.effectiveType, online };
}

/* ---- the battery ----
   getBattery resolves to a live object that fires events as the state
   changes, so this subscribes rather than polling. Chromium only, and only
   over https or localhost. Returns an unsubscribe function in every case, so
   the caller never has to know whether it worked.

   `onChange` is called with { percent, charging } or with null when the API
   is not there, which is what tells the bar to leave the module out. */
export function watchBattery(onChange) {
  if (typeof navigator === "undefined" || !navigator.getBattery) {
    onChange(null);
    return () => {};
  }

  let battery = null;
  let cancelled = false;

  const publish = () => {
    if (!battery || cancelled) return;
    onChange({
      percent: Math.round(battery.level * 100),
      charging: battery.charging === true,
    });
  };

  navigator
    .getBattery()
    .then((b) => {
      if (cancelled) return;
      battery = b;
      b.addEventListener("levelchange", publish);
      b.addEventListener("chargingchange", publish);
      publish();
    })
    .catch(() => onChange(null));

  return () => {
    cancelled = true;
    if (!battery) return;
    battery.removeEventListener("levelchange", publish);
    battery.removeEventListener("chargingchange", publish);
  };
}

/* ---- the page, as a process ----
   What htop would report about this tab. The heap is Chromium only and is
   the one number here that is genuinely about the site rather than the
   machine, which is why it belongs in htop and not in the bar.

   Frames are counted over a window rather than taken from the gap between
   two of them: a single frame time is noise, and a reader watching a number
   flicker between 58 and 61 learns nothing. */
export function startMonitor(onSample, intervalMs = 1000) {
  if (typeof window === "undefined") return () => {};

  let frames = 0;
  let raf = 0;
  let last = performance.now();
  let stopped = false;

  const tick = () => {
    if (stopped) return;
    frames++;
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);

  /* A hidden tab is not a slow tab. Browsers throttle requestAnimationFrame
     to about once a second when the page is in the background, so a monitor
     that reports whatever rAF did would print "FPS 1" to anyone who switched
     tabs and came back, and read as a site that had fallen over.

     So the counter is discarded across a visibility change rather than
     averaged through it, and no sample is taken while hidden: the pane keeps
     showing the last real reading until there is a new real one. */
  const onVisibility = () => {
    frames = 0;
    last = performance.now();
  };
  document.addEventListener("visibilitychange", onVisibility);

  const timer = window.setInterval(() => {
    if (document.hidden) {
      frames = 0;
      last = performance.now();
      return;
    }

    const now = performance.now();
    const elapsed = now - last;
    const fps = elapsed > 0 ? Math.round((frames * 1000) / elapsed) : null;
    frames = 0;
    last = now;

    const mem = performance.memory
      ? Math.round(performance.memory.usedJSHeapSize / 1048576)
      : null;

    onSample({
      fps,
      heapMb: mem,
      nodes: document.getElementsByTagName("*").length,
    });
  }, intervalMs);

  return () => {
    stopped = true;
    cancelAnimationFrame(raf);
    window.clearInterval(timer);
    document.removeEventListener("visibilitychange", onVisibility);
  };
}
