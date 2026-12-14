/* Minimal user-agent parsing. Not exhaustive, and not meant to be: it covers
   the browsers and crawlers that actually show up, and labels the rest
   honestly rather than guessing. */

const BOTS = [
  /bot\b/i, /crawler/i, /spider/i, /slurp/i, /headless/i, /lighthouse/i,
  /curl\//i, /wget/i, /python-requests/i, /axios/i, /node-fetch/i, /go-http-client/i,
  /facebookexternalhit/i, /embedly/i, /preview/i, /monitor/i, /pingdom/i, /uptime/i,
];

/* Order matters: Edge claims Chrome, Chrome claims Safari, and so on down. */
const BROWSERS = [
  ["Edge",     /Edg(?:e|A|iOS)?\/([\d.]+)/],
  ["Opera",    /OPR\/([\d.]+)/],
  ["Vivaldi",  /Vivaldi\/([\d.]+)/],
  ["Brave",    /Brave\/([\d.]+)/],
  ["Samsung",  /SamsungBrowser\/([\d.]+)/],
  ["Firefox",  /(?:Firefox|FxiOS)\/([\d.]+)/],
  ["Chrome",   /(?:Chrome|CriOS)\/([\d.]+)/],
  ["Safari",   /Version\/([\d.]+).*Safari/],
];

const SYSTEMS = [
  ["Android",  /Android\s([\d.]+)/],
  ["iOS",      /(?:iPhone )?OS ([\d_]+) like Mac/],
  ["iPadOS",   /iPad.*OS ([\d_]+)/],
  ["Windows",  /Windows NT ([\d.]+)/],
  ["macOS",    /Mac OS X ([\d_.]+)/],
  ["ChromeOS", /CrOS \w+ ([\d.]+)/],
  ["Linux",    /Linux/],
];

const WINDOWS_NAMES = { "10.0": "10/11", "6.3": "8.1", "6.2": "8", "6.1": "7" };

export function parseUA(ua = "") {
  if (!ua) return { browser: "unknown", browserVer: "", os: "unknown", device: "unknown" };

  if (BOTS.some((re) => re.test(ua))) {
    const named = /([a-z0-9_-]+bot|[a-z0-9_-]*(?:crawler|spider))/i.exec(ua);
    return {
      browser: named ? named[1] : "bot",
      browserVer: "",
      os: "—",
      device: "bot",
    };
  }

  let browser = "unknown";
  let browserVer = "";
  for (const [name, re] of BROWSERS) {
    const m = re.exec(ua);
    if (m) {
      browser = name;
      browserVer = (m[1] || "").split(".")[0];
      break;
    }
  }

  let os = "unknown";
  for (const [name, re] of SYSTEMS) {
    const m = re.exec(ua);
    if (m) {
      const raw = (m[1] || "").replace(/_/g, ".");
      if (name === "Windows") os = `Windows ${WINDOWS_NAMES[raw] || raw}`;
      else if (raw) os = `${name} ${raw.split(".").slice(0, 2).join(".")}`;
      else os = name;
      break;
    }
  }

  let device = "desktop";
  if (/iPad|Tablet|PlayBook|Silk/i.test(ua)) device = "tablet";
  else if (/Mobi|Android.*Mobile|iPhone|iPod|Windows Phone/i.test(ua)) device = "mobile";

  return { browser, browserVer, os, device };
}
