import { consent, consentKey, loadAnalytics } from "../lib/analytics";
import { useEffect, useState, useRef } from "react";

export default function Cookies({
  settings,
  close,
  sticky,
}: {
  settings: boolean;
  close: () => void;
  sticky: boolean;
}) {
  const [choice, setChoice] = useState(consent);
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    if (choice === "accepted") void loadAnalytics();
  }, [choice]);
  useEffect(() => {
    const sync = () => setChoice(consent());
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  useEffect(() => {
    if (settings) panel.current?.focus();
  }, [settings]);
  function choose(value: "accepted" | "rejected") {
    try {
      localStorage.setItem(consentKey, value);
      localStorage.removeItem("views");
      localStorage.removeItem("consent");
    } catch {
      /* Session only when storage is blocked */
    }
    setChoice(value);
    close();
  }
  if (!settings && (choice === "accepted" || choice === "rejected"))
    return null;
  return (
    <aside
      ref={panel}
      tabIndex={-1}
      aria-label="Cookie preferences"
      className={"panel consent " + (sticky ? "bottom-20" : "bottom-3")}
    >
      <strong>Cookie preferences</strong>
      <p className="my-2">
        Allow Plausible to count fault activations, exports, calculator use and
        theme changes?{" "}
        <a className="underline" href="/privacy">
          Privacy policy
        </a>
      </p>
      <div className="flex gap-3">
        <button className="btn" onClick={() => choose("accepted")}>
          Accept
        </button>
        <button className="btn secondary" onClick={() => choose("rejected")}>
          Reject
        </button>
      </div>
    </aside>
  );
}
