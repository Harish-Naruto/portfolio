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

          <Module icon={Clock} label="time" value={clock} />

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
