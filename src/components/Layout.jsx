import { Link } from "react-router-dom";
import { useTheme } from "../lib/theme.jsx";
import { Sun, Moon, Monitor } from "./Icons.jsx";

export function Logo({ className = "" }) {
  return (
    <span className={`logo ${className}`}>
      <img src="/brand/logo-black.svg" alt="Coder" className="logo-on-light" />
      <img src="/brand/logo-white.svg" alt="Coder" className="logo-on-dark" />
    </span>
  );
}

export function ThemeToggle() {
  const order = ["system", "light", "dark"];
  const { pref, setPref } = useTheme();
  const opts = [
    ["light", Sun, "Light"],
    ["system", Monitor, "System"],
    ["dark", Moon, "Dark"],
  ];
  const current = opts.find((o) => o[0] === pref) || opts[1];
  const CurrentIcon = current[1];
  return (
    <>
    <div className="theme-toggle full" role="radiogroup" aria-label="Color theme">
      {opts.map(([v, Icon, label]) => (
        <button key={v} role="radio" aria-checked={pref === v} title={label} aria-label={label} className={pref === v ? "on" : ""} onClick={() => setPref(v)}>
          <Icon size={15} />
        </button>
      ))}
    </div>
    <button className="icon-btn theme-cycle" onClick={() => setPref(order[(order.indexOf(pref) + 1) % 3])} title={`Theme: ${current[2]}`} aria-label={`Theme: ${current[2]}. Tap to change`}>
      <CurrentIcon size={16} />
    </button>
    </>
  );
}

export function Header({ right }) {
  return (
    <header className={right ? "topbar has-right" : "topbar"}>
      <Link to="/" className="brand" aria-label="Builders Night home">
        <Logo />
        <span className="brand-divider" />
        <span className="brand-name mono">Builders Night</span>
      </Link>
      <div className="topbar-right">
        {right}
        <ThemeToggle />
      </div>
    </header>
  );
}

export function Page({ children, right, wide = false }) {
  return (
    <div className="app">
      <div className="glow" aria-hidden="true" />
      <Header right={right} />
      <main className={wide ? "container wide" : "container"}>{children}</main>
      <footer className="footer mono">
        <span>
          Builders Night · Powered by{" "}
          <a href="https://coder.com" target="_blank" rel="noreferrer">
            Coder
          </a>
        </span>
      </footer>
    </div>
  );
}

export function Cursor() {
  return <span className="cursor" aria-hidden="true" />;
}

export function StatusChip({ status }) {
  const label = { upcoming: "Upcoming", live: "Live", ended: "Ended" }[status] || status;
  return (
    <span className={`chip chip-${status}`}>
      {status === "live" && <span className="dot" />}
      {label}
    </span>
  );
}

export function Spinner({ label = "Loading" }) {
  return (
    <div className="loading mono">
      {label}
      <Cursor />
    </div>
  );
}

export function ErrorBox({ error, children }) {
  if (!error && !children) return null;
  return <div className="error">{children || error.message}</div>;
}

export function FormatChip({ format }) {
  const label = { in_person: "In person", virtual: "Virtual", hybrid: "Hybrid" }[format || "in_person"];
  return <span className={`chip chip-format chip-${format || "in_person"}`}>{label}</span>;
}
