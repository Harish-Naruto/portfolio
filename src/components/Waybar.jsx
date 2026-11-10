import { Link } from "react-router-dom";
import {
  BatteryCharging,
  BatteryFull,
  BatteryHigh,
  BatteryLow,
  BatteryMedium,
  BatteryWarning,
  Clock,
  Cpu,
  GithubLogo,
  Globe,
  Memory,
  Monitor,
  Palette,
  TerminalWindow,
  WifiHigh,
  WifiLow,
  WifiMedium,
  WifiSlash,
} from "@phosphor-icons/react";
import PowerMenu from "./PowerMenu";

/* ---------------------------------------------------------------------------
   THE BAR

   Every module is a glyph and a number, which is what a status bar on a
   tiling desktop has always been: nobody writes "battery" next to the
   battery. The glyph is not decoration either, it carries the state the
   number cannot. A battery at 84% and a battery at 84% on mains are
   different facts, and the icon is where that difference lives.

   Accessibility is why each module is a little more than an icon. The glyph
   is hidden from assistive technology and the word it stands for is there in
   text, so a screen reader hears "battery 84 percent" rather than "84
   percent" with no idea of what. Sighted visitors get the same sentence
   through `title` on hover.
   --------------------------------------------------------------------------- */

/* A module is a readout until you give it an `onClick`, and then it is a
   button. That is how a real bar works: every module on a waybar has a
   click action, and a status bar you can only look at is a screenshot.

   The element changes with the role rather than a span pretending to be a
   button, so keyboard and assistive technology get the real thing. An
   actionable module says what it does in its accessible name, because
   "battery 84%" tells a screen reader the value but not that pressing it
   goes anywhere. */
function Module({ icon: Icon, label, value, tone = "text-ink-muted", title, onClick, action }) {
  const body = (
    <>
      <Icon size={13} weight="bold" aria-hidden="true" />
      <span className="sr-only">{label}</span>
      <span>{value}</span>
    </>
  );

  const base = `flex shrink-0 items-center gap-50 font-mono caption-5 ${tone}`;

  if (!onClick) {
    return (
      <span className={base} title={title || `${label} ${value}`}>
        {body}
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      title={title || `${label} ${value}`}
      aria-label={`${label} ${value}. ${action}`}
      className={`${base} rounded-md transition duration-300 ease-base hover:text-ink active:scale-[0.97] active:duration-200`}
    >
      {body}
    </button>
  );
}

/* The glyph carries what the number cannot: charging is not a percentage. */
function batteryIcon({ percent, charging }) {
  if (charging) return BatteryCharging;
  if (percent >= 90) return BatteryFull;
  if (percent >= 60) return BatteryHigh;
  if (percent >= 35) return BatteryMedium;
  if (percent >= 15) return BatteryLow;
  return BatteryWarning;
}

/* effectiveType is the connection's measured quality rather than its
   advertised type, so a throttled 4G reads as 3g and the bars drop with it. */
function wifiIcon(label, online) {
  if (!online) return WifiSlash;
  if (label === "2g" || label === "slow-2g") return WifiLow;
  if (label === "3g") return WifiMedium;
  return WifiHigh;
}

export default function Waybar({
  person,
  github,
  title,
  accentName,
  clock,
  machine,
  network,
  battery,
  onPower,
  onCycleTheme,
  onShowLoad,
}) {
  const low = battery && !battery.charging && battery.percent <= 15;

  return (
    /* Three columns, so the window title sits in the true centre of the bar
       rather than wherever the two groups beside it happen to end.

       relative z-30 is load bearing: backdrop-filter makes this bar its own
       stacking context, so the power menu's z-50 is measured inside the bar
       rather than against the page. Without a z-index here the terminal
       window, a later sibling, paints straight over the open menu. */
    <header
      data-accent-band
      style={{ "--accent-delay": "0ms", "--accent-dur": "120ms" }}
      className="window window-in glass-bar relative z-30 shrink-0 rounded-lg border border-line"
    >
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-200 px-200">
        {/* ---- left: who, then the machine ---- */}
        <div className="flex min-w-0 items-center gap-200">
          <Link
            to="/"
            className="shrink-0 py-100 font-mono caption-4 text-ink transition duration-300 ease-base hover:text-accent"
          >
            <span aria-hidden="true" className="text-accent">
              ~/
            </span>
            harish
          </Link>

          {/* Read from the visitor's own browser, shown only to them, sent
              nowhere. Each is absent rather than invented where the browser
              does not expose it, which in Firefox and Safari is most of
              them: a bar that makes up a battery level is worse than a bar
              with no battery on it. */}
          <span className="hidden min-w-0 items-center gap-200 lg:flex">
            {battery ? (
              <Module
                icon={batteryIcon(battery)}
                label="battery"
                value={`${battery.percent}%`}
                tone={low ? "text-danger" : "text-ink-muted"}
                title={`battery ${battery.percent}%, ${battery.charging ? "charging" : "on battery"}`}
              />
            ) : null}
            {network.label ? (
              <Module
                icon={wifiIcon(network.label, network.online)}
                label="network"
                value={network.label}
                tone={network.online ? "text-ink-muted" : "text-danger"}
              />
            ) : null}
            {/* Both of these open the process monitor, the way clicking a
                cpu or memory module on a real bar launches htop. */}
            {machine.cores ? (
              <Module
                icon={Cpu}
                label="cores"
                value={machine.cores}
                onClick={onShowLoad}
                action="Show the process monitor"
              />
            ) : null}
            {machine.memory ? (
              <Module
                icon={Memory}
                label="memory"
                value={`${machine.memory}G`}
                onClick={onShowLoad}
                action="Show the process monitor"
              />
            ) : null}
            {machine.res ? (
              <Module icon={Monitor} label="display" value={machine.res} />
            ) : null}
            {/* The only module here that works in every browser. Battery,
                connection and memory are Chromium only, so without this the
                whole left side of the bar is empty on Firefox and Safari. */}
            {machine.city ? (
              <Module
                icon={Globe}
                label="timezone"
                value={machine.city}
                title={machine.zone}
              />
            ) : null}
          </span>
        </div>

        {/* ---- centre: the window title, in the form an X11 terminal sets
                it. The strip along the bottom says where you are in shell
                terms; this says what the window is. ---- */}
        <span
          className="hidden min-w-0 items-center gap-50 font-mono caption-5 text-ink-muted lg:flex"
          title={`${person.host} terminal`}
        >
          <TerminalWindow size={13} weight="bold" aria-hidden="true" />
          <span className="truncate">
            guest@{person.host}: {title}
          </span>
        </span>

        {/* ---- right: the session ---- */}
        <span className="flex items-center justify-self-end gap-200">
          <span className="hidden items-center gap-200 md:flex">
            {/* `26 repos` used to sit here. It is a fact about a GitHub
                account rather than about the machine this bar reports on,
                and it was printed again in neofetch three inches below.
                It now lives only there, beside the numbers it qualifies. */}
            <Module
              icon={Palette}
              label="theme"
              value={accentName}
              tone="text-accent"
              title={`theme ${accentName}, click to cycle`}
              onClick={onCycleTheme}
              action="Cycle the accent and wallpaper"
            />
          </span>

          {/* The clock is outside the breakpoint group on purpose. Every
              other module can fall away on a narrow screen, but a status bar
              without a clock is not a status bar, and at 390px there is room
              for it beside the wordmark. */}
          <Module icon={Clock} label="time" value={clock} />

          {/* Legal links stay as words. An icon for "privacy" is a guess at
              best, and these are the two links on the page where a visitor
              being certain what they are about actually matters. */}
          <span className="hidden items-center gap-100 sm:flex">
            <Link
              to="/privacy"
              className="font-mono caption-5 text-ink-dim transition duration-300 ease-base hover:text-accent"
            >
              privacy
            </Link>
            <Link
              to="/terms"
              className="font-mono caption-5 text-ink-dim transition duration-300 ease-base hover:text-accent"
            >
              terms
            </Link>
          </span>

          <a
            href={person.github}
            target="_blank"
            rel="noreferrer noopener"
            aria-label={`${person.name} on GitHub, opens in a new tab`}
            title={`@${github.user} on GitHub`}
            /* px-75 is not spacing for looks. Without it this link measures
               15px wide, which is under the 24px minimum a pointer target
               has to clear, and on a phone the bar is the only place this
               link appears: the neofetch pane that also carries it is
               desktop only. */
            className="flex items-center px-75 py-100 text-ink-dim transition duration-300 ease-base hover:text-accent"
          >
            <GithubLogo size={15} weight="fill" aria-hidden="true" />
          </a>

          <PowerMenu onChoose={onPower} />
        </span>
      </div>
    </header>
  );
}
