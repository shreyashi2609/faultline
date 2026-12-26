import { track } from "../lib/analytics";
import { useState, useRef } from "react";
import { snippets, report } from "../engine/exports";
import type { Config, Snapshot } from "../engine/simulator";
export function Exports({
  config,
  rows,
}: {
  config: Config;
  rows?: Snapshot[];
}) {
  const blocks = snippets(config);
  const [tab, setTab] = useState<keyof typeof blocks>("Nginx");
  const [message, setMessage] = useState("");
  const code = useRef<HTMLElement>(null);
  async function copy() {
    try {
      await navigator.clipboard.writeText(blocks[tab]);
      setMessage("Copied");
      void track("config_exported");
    } catch {
      if (code.current) window.getSelection()?.selectAllChildren(code.current);
      setMessage("Selected. Use your device’s copy command.");
    }
    setTimeout(() => setMessage(""), 2500);
  }
  function download() {
    if (!rows) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([report(config, rows)], { type: "text/markdown;charset=utf-8" }),
    );
    a.download = "faultline-" + config.algorithm + "-" + config.seed + ".md";
    a.click();
    void track("config_exported");
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  return (
    <section className="panel exports mt-6 p-5">
      <div className="flex flex-wrap gap-3 items-center justify-between">
        <h2>Export configuration</h2>
        <button className="btn" disabled={!rows} onClick={download}>
          Download Snapshot (.md)
        </button>
      </div>
      <p className="mt-3">
        Capacity and window set the quota. Input RPS describes the test load.
        Nginx approximates the quota with a leaky bucket. FastAPI uses the
        matching Redis script.
      </p>
      <div className="flex flex-wrap gap-4 items-center my-3">
        {(Object.keys(blocks) as (keyof typeof blocks)[]).map((name) => (
          <button
            key={name}
            aria-pressed={tab === name}
            onClick={() => {
              setTab(name);
              setMessage("");
            }}
          >
            {name}
          </button>
        ))}
        <span role="status" className="ml-auto text-accent">
          {message}
        </span>
        <button className="btn secondary" onClick={copy}>
          Copy
        </button>
      </div>
      <pre tabIndex={0}>
        <code ref={code}>{blocks[tab]}</code>
      </pre>
    </section>
  );
}
