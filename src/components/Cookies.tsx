import { consentKey } from "../lib/analytics";
import { useEffect, useRef } from "react";

type Choice = "accepted" | "rejected";

export default function Cookies({
  choice,
  setChoice,
  settings,
  close,
  sticky,
}: {
  choice: Choice | null;
  setChoice: (value: Choice) => void;
  settings: boolean;
  close: () => void;
  sticky: boolean;
}) {
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    if (settings) panel.current?.focus();
  }, [settings]);
  function choose(value: Choice) {
    try {
      localStorage.setItem(consentKey, value);
      localStorage.removeItem("views");
      localStorage.removeItem("consent");
    } catch {
      // Never start analytics without stored consent.
      setChoice("rejected");
      close();
      return;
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
        Allow cookieless Vercel Web Analytics to count pageviews, fault
        activations, exports, calculator use and theme changes?{" "}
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
