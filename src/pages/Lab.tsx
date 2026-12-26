import {
  clampInteger,
  isAlgorithm,
  limits,
  queryOptions,
} from "../engine/limits";
import { track } from "../lib/analytics";
import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import {
  algorithms,
  defaults,
  type Config,
  type Snapshot,
} from "../engine/simulator";
import { Telemetry } from "../components/Telemetry";
import { Exports } from "../components/Exports";
import "./lab.css";

const faults = [
  ["stampede", "Cache Stampede", "10× reads at hot-key expiry"],
  ["storm", "Retry Storm", "2,000 ms latency, up to two retries"],
  ["noisy", "Noisy Neighbor", "70% of shared quota"],
] as const;
const fixes = [
  ["backoff", "Jittered Exponential Backoff"],
  ["breaker", "Circuit Breaker"],
  ["coalesce", "Request Coalescing"],
] as const;

export default function Lab() {
  const [params, setParams] = useSearchParams();
  const [config, setConfig] = useState<Config>(defaults);
  const [run, setRun] = useState<{ config: Config; rows: Snapshot[] }>();
  useEffect(() => {
    setConfig({ ...defaults, ...queryOptions(params) });
  }, [params]);
  useEffect(() => {
    let worker: Worker | undefined;
    const timer = setTimeout(() => {
      worker = new Worker(
        new URL("../engine/simulation.worker.ts", import.meta.url),
        { type: "module" },
      );
      worker.onmessage = ({ data }: MessageEvent<Snapshot[]>) => {
        setRun({ config, rows: data });
        worker?.terminate();
      };
      worker.onerror = () => {
        setRun({ config, rows: [] });
        worker?.terminate();
      };
      worker.postMessage(config);
    }, 180);
    return () => {
      clearTimeout(timer);
      worker?.terminate();
    };
  }, [config]);
  const failed = run?.config === config && !run.rows.length;
  const rows = run?.config === config && !failed ? run.rows : undefined;
  function change(patch: Partial<Config>) {
    setConfig({ ...config, ...patch });
  }
  return (
    <div className="lab">
      <div className="flex justify-between flex-wrap gap-3 items-center mb-6">
        <h1 className="m-0 text-3xl">Rate limiter simulator</h1>
        <button
          className="underline underline-offset-4"
          onClick={() => {
            setParams({});
            setConfig(defaults);
          }}
        >
          Reset simulation
        </button>
      </div>
      <p className="mb-8">
        This interactive system design lab replays 30 seconds of traffic. Keep
        the seed fixed to compare how each limiter handles the same arrivals.
      </p>
      <div className="workbench">
        <section className="panel controls">
          <div className="space-y-4">
            <label>
              Algorithm
              <select
                value={config.algorithm}
                onChange={(e) =>
                  isAlgorithm(e.target.value) &&
                  change({ algorithm: e.target.value })
                }
              >
                {Object.entries(algorithms).map(([key, name]) => (
                  <option value={key} key={key}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            {(
              [
                ["rps", "Incoming RPS", ...limits.rps, 1],
                ["capacity", "Burst capacity", ...limits.capacity, 10],
                ["windowMs", "Window size (ms)", ...limits.windowMs, 250],
              ] as const
            ).map(([field, name, min, max, step]) => (
              <label key={field}>
                {name}
                <output>{config[field]}</output>
                <input
                  type="range"
                  aria-label={name}
                  min={min}
                  max={max}
                  step={step}
                  value={config[field]}
                  onChange={(e) =>
                    change({
                      [field]: clampInteger(field, e.target.valueAsNumber),
                    })
                  }
                />
              </label>
            ))}
            <div className="flex justify-between items-end gap-3">
              <label className="w-1/2">
                Seed
                <input
                  type="number"
                  min={0}
                  max={limits.seed[1]}
                  value={config.seed}
                  onFocus={(e) => e.target.select()}
                  onChange={(e) =>
                    change({
                      seed: clampInteger("seed", e.target.valueAsNumber),
                    })
                  }
                />
              </label>
              <div className="text-right text-muted">
                Quota
                <div className="font-mono text-accent">
                  {+((config.capacity * 1000) / config.windowMs).toFixed(2)}{" "}
                  req/s
                </div>
              </div>
            </div>
          </div>
          <div>
            <h2>Chaos Mode</h2>
            {faults.map(([field, title, desc]) => (
              <button
                key={field}
                className="option"
                aria-pressed={config[field]}
                onClick={() => {
                  if (!config[field]) void track("lab_chaos_triggered");
                  change({ [field]: !config[field] });
                }}
              >
                <span className="float-right font-mono ">
                  {config[field] ? "ON" : "OFF"}
                </span>
                {title}
                <small className="block text-muted font-normal">{desc}</small>
              </button>
            ))}
          </div>
          <div>
            <h2>Remediation</h2>
            {fixes.map(([field, title]) => (
              <label className="fix" key={field}>
                <input
                  type="checkbox"
                  checked={config[field]}
                  onChange={() => change({ [field]: !config[field] })}
                />
                {title}
              </label>
            ))}
          </div>
        </section>
        {failed ? (
          <p className="text-fault" role="alert">
            Could not start the simulation. Reset or reload to retry.
          </p>
        ) : rows ? (
          <Telemetry rows={rows} />
        ) : (
          <div className="panel loading" role="status">
            Computing simulation…
          </div>
        )}
      </div>
      <Exports config={config} rows={rows} />
      <section className="lab-guide">
        <h2>Rate limiter trade-offs</h2>
        <ul className="list-disc pl-6">
          <li>
            <strong>Token Bucket</strong> saves unused capacity for short
            bursts. The refill rate limits sustained traffic.
          </li>
          <li>
            <strong>Leaky Bucket</strong> releases queued requests at a steady
            rate. Smoothing a burst adds waiting time.
          </li>
          <li>
            <strong>Fixed Window Counter</strong> uses one count per key.
            Adjacent windows can admit two bursts in quick succession.
          </li>
          <li>
            <strong>Sliding Window Log</strong> checks a rolling interval. Each
            retained admission costs a timestamp.
          </li>
        </ul>
      </section>
    </div>
  );
}
