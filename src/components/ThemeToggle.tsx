import { useState } from "react";
import { track } from "../lib/analytics";

export function ThemeToggle() {
  const [dark, setDark] = useState(
    () =>
      typeof document !== "undefined" &&
      document.documentElement.dataset.theme === "dark",
  );
  function toggle() {
    const theme = dark ? "light" : "dark";
    document.documentElement.dataset.theme = theme;
    setDark(!dark);
    void track("theme_toggled");
    try {
      localStorage.setItem("faultline_theme", theme);
    } catch {
      /* Keep the in-memory choice. */
    }
  }
  return (
    <button
      type="button"
      className="theme-toggle"
      aria-label="Toggle dark mode"
      aria-pressed={dark}
      onClick={toggle}
    >
      <svg
        role="img"
        aria-label="Sun and moon theme switch"
        width="21"
        height="21"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path
          className="moon"
          d="M21 14A9.3 9.3 0 0 1 10 3a9.3 9.3 0 1 0 11 11Z"
        />
        <g className="sun">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4L19 5" />
        </g>
      </svg>
    </button>
  );
}
