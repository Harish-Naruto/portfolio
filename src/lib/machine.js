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

export function readNetwork() {
  if (typeof navigator === "undefined") return { label: null, online: true };
  const online = navigator.onLine !== false;
  const c = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  if (!online) return { label: "offline", online: false };
  if (!c || !c.effectiveType) return { label: null, online };
  return { label: c.effectiveType, online };
}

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
