import { useState, useEffect } from "react";
import type { Snapshot } from "../engine/simulator";

type Metric = Exclude<keyof Snapshot, "breaker" | "timeMs">;
type Series = [Metric, string];
function Chart({
  rows,
  index,
  title,
  series,
  select,
}: {
  rows: Snapshot[];
  index: number;
  title: string;
  series: Series[];
  select: (i: number) => void;
}) {
  const peak = Math.max(
    1,
    ...series.flatMap(([key]) => rows.map((r) => r[key])),
  );
  const max = series[0][0] === "errorRatePct" ? 100 : Math.ceil(peak);
  const x = (i: number) => (100 * i) / (rows.length - 1);
  const y = (value: number) => 97 - (94 * value) / max;
  return (
    <section className="panel plot">
      <div className="flex justify-between gap-2 flex-wrap items-center">
        <h2>{title}</h2>
        <div className="flex gap-4 flex-wrap">
          {series.map(([key, label], n) => (
            <div key={key} className={n ? "text-fault" : "text-accent"}>
              <span>{label} </span>
              <strong className="font-mono">{rows[index][key]}</strong>
            </div>
          ))}
        </div>
      </div>
      <div className="plotarea">
        <span>{max}</span>
        <span>0</span>
        <svg
          width="640"
          height="130"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          role="img"
          aria-label={title + " over 30 seconds"}
          onClick={(e) => {
            const box = e.currentTarget.getBoundingClientRect();
            select(
              Math.round(
                ((e.clientX - box.left) / box.width) * (rows.length - 1),
              ),
            );
          }}
        >
          {[3, 26.5, 50, 73.5, 97].map((v) => (
            <path key={v} d={"M0 " + v + "h100"} stroke="var(--line)" />
          ))}
          {series.map(([key], n) => (
            <polyline
              key={key}
              fill="none"
              stroke={n ? "var(--fault)" : "var(--accent)"}
              strokeDasharray={n ? "5 3" : undefined}
              strokeWidth="2"
              points={rows.map((row, i) => x(i) + "," + y(row[key])).join(" ")}
            />
          ))}
          <path
            d={"M" + x(index) + " 0v100"}
            stroke="var(--ink)"
            strokeWidth="1.5"
          />
        </svg>
        <div className="flex justify-between">
          <span>0.5s</span>
          <span>15s</span>
          <span>30s</span>
        </div>
      </div>
    </section>
  );
}

export function Telemetry({ rows }: { rows: Snapshot[] }) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  useEffect(() => {
    if (!playing || index === rows.length - 1) return;
    const id = setTimeout(() => setIndex((i) => i + 1), 250);
    return () => clearTimeout(id);
  }, [playing, index, rows]);
  const last = index === rows.length - 1;
  function select(i: number) {
    setIndex(i);
    setPlaying(false);
  }
  const props = { rows, index, select };
  const row = rows[index];
  const state = row.breaker;
  return (
    <div className="telemetry">
      <section className="panel p-4">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <h2>Simulation timeline</h2>
          <div>
            Circuit Breaker{" "}
            <strong
              role="status"
              className={
                "state " +
                (state === "Open"
                  ? "text-fault"
                  : state === "Half-Open"
                    ? "text-warning"
                    : state === "Off"
                      ? "text-muted"
                      : "text-healthy")
              }
            >
              {state}
            </strong>
          </div>
        </div>
        <div className="flex items-center gap-4 my-4">
          <button
            className="btn secondary"
            onClick={() => {
              if (last) {
                setIndex(0);
                setPlaying(true);
              } else setPlaying(!playing);
            }}
          >
            {last ? "Replay" : playing ? "Pause" : "Play"}
          </button>
          <input
            className="mt-0 min-w-0"
            aria-label="Simulation time"
            type="range"
            min="0"
            max={rows.length - 1}
            value={index}
            onChange={(e) => select(+e.target.value)}
          />
          <span className="font-mono whitespace-nowrap">
            {(row.timeMs / 1000).toFixed(1)} / 30s
          </span>
        </div>
        <div className="flex flex-wrap justify-between gap-2 text-muted">
          <span>Per 500 ms · 2× speed</span>
          <span>
            DB reads <strong>{row.originReads}</strong>
          </span>
          <span>
            Retries <strong>{row.retries}</strong>
          </span>
          <span>
            Neighbor <strong>{row.neighbor}</strong>
          </span>
        </div>
      </section>
      <Chart
        {...props}
        title="Requests / tick"
        series={[
          ["allowed", "Allowed"],
          ["dropped", "Dropped"],
        ]}
      />
      <Chart
        {...props}
        title="Latency (ms)"
        series={[
          ["p95LatencyMs", "p95"],
          ["p99LatencyMs", "p99"],
        ]}
      />
      <div className="grid lg:grid-cols-2 gap-4">
        <Chart
          {...props}
          title="Queue depth"
          series={[["queueDepth", "Pending"]]}
        />
        <Chart {...props} title="Error rate" series={[["errorRatePct", "%"]]} />
      </div>
      <details className="panel p-4">
        <summary className="font-medium">How to read the simulation</summary>
        <p className="mt-2">
          Click a chart or move the timeline to inspect a tick. Latency includes
          queue time for completed attempts. Zero means no completions. Errors
          include drops and responses taking at least one second at the origin.
          Queue depth includes in-flight requests.
        </p>
        <p className="mt-2">
          The origin starts 1,000 reads/s. Hot keys expire for one second every
          four seconds from 6s through 18s. Retry Storm runs from 6s to 22s.
          Backoff spreads retries over 2s then 4s. After five consecutive slow
          responses the breaker opens for 3s before testing one request.
        </p>
      </details>
    </div>
  );
}
