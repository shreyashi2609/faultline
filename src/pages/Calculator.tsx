import { consent, track } from "../lib/analytics";
import { useState, useRef } from "react";
import { Link } from "react-router-dom";
import {
  estimate,
  validWorkload,
  maxima,
  isMethod,
  type Method,
} from "../engine/capacity";
import { algorithms } from "../engine/simulator";
const fields = [
  ["Daily active users (DAU)", 100000],
  ["Avg requests per user per day", 20],
  ["Peak multiplier", 5],
  ["Key TTL (seconds)", 3600],
  ["Bytes per key", 160],
] as const;
const format = (value: number) =>
  value.toLocaleString("en-US", { maximumSignificantDigits: 5 });
export default function Calculator() {
  const used = useRef(false);
  function onUse() {
    if (!used.current && consent() === "accepted") {
      used.current = true;
      void track("calculator_used");
    }
  }
  const [values, set] = useState(fields.map(([, n]) => String(n)));
  const [method, setMethod] = useState<Method>("token");
  const numbers = values.map((v) =>
    v.length <= 24 && /^(?:\d+(?:\.\d*)?|\.\d+)$/.test(v) ? Number(v) : NaN,
  );
  const valid = validWorkload(numbers);
  const [users, requests, peakFactor, ttl, bytes] = numbers;
  const { average, peak, memory, ops, mbps, monthly } = valid
    ? estimate(users, requests, peakFactor, ttl, bytes, method)
    : { average: 0, peak: 0, memory: 0, ops: 0, mbps: 0, monthly: 0 };
  const ready =
    valid &&
    Number.isSafeInteger(ops) &&
    Number.isFinite(monthly) &&
    Number.isFinite(memory) &&
    peak > 0;
  return (
    <>
      <h1>Redis capacity calculator</h1>
      <p>
        Capacity planning starts with average requests per second (RPS). Use the
        peak multiplier to size a per-user rate limiter for busy periods.
      </p>
      <div className="grid lg:grid-cols-[2fr_3fr] gap-6 mt-8 items-start">
        <section className="panel p-5 space-y-4" onChange={onUse}>
          <h2>Workload</h2>
          {fields.map(([title], i) => (
            <label className="block " key={title}>
              {title}
              <input
                type="number"
                min={i === 1 ? 0 : 1}
                max={maxima[i]}
                step={i === 1 || i === 2 ? "any" : 1}
                required
                value={values[i]}
                onChange={(e) =>
                  set(
                    values.map((v, j) =>
                      i === j ? e.target.value.slice(0, 25) : v,
                    ),
                  )
                }
              />
            </label>
          ))}
          <label className="block ">
            Algorithm type
            <select
              className="block w-full mt-2 p-3 border border-muted rounded-[2px]"
              value={method}
              onChange={(e) =>
                isMethod(e.target.value) && setMethod(e.target.value)
              }
            >
              <option value="fixed">Fixed Window</option>
              <option value="sliding">{algorithms.sliding}</option>
              <option value="token">{algorithms.token}</option>
            </select>
          </label>
        </section>
        <section className="panel" aria-live="polite">
          <h2 className="p-5">Capacity estimate</h2>
          {ready ? (
            <>
              <table
                className="estimate"
                aria-label="Redis capacity and traffic estimates"
              >
                <tbody>
                  {[
                    ["Avg RPS", format(average)],
                    ["Peak RPS", peak.toLocaleString("en-US")],
                    [
                      "Redis memory needed",
                      format(memory / 1e6) +
                        " MB / " +
                        format(memory / 1e9) +
                        " GB",
                    ],
                    ["Network bandwidth", format(mbps) + " Mbps"],
                    ["Redis ops/sec", ops.toLocaleString("en-US")],
                    ["AWS ElastiCache tier", "Serverless for Valkey"],
                    [
                      "Estimated monthly cost",
                      monthly.toLocaleString("en-US", {
                        style: "currency",
                        currency: "USD",
                      }) + " USD",
                    ],
                  ].map(([k, v]) => (
                    <tr key={k}>
                      <th scope="row">{k}</th>
                      <td>{v}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="p-5">
                <Link
                  onClick={onUse}
                  className="btn"
                  to={"/lab?rps=" + peak + "&algo=" + method}
                >
                  Send Parameters to Lab
                </Link>
                {peak > 10000 && (
                  <p className="mt-3 text-warning">
                    The lab will cap this workload at 10,000 RPS.
                  </p>
                )}
              </div>
            </>
          ) : (
            <p className="p-5 text-fault" role="alert">
              Enter positive values. Use whole numbers for users, TTL and bytes,
              and a peak multiplier of at least 1. Maximums are 1 billion users,
              1 million requests per user, a 1,000? peak, 365 days of TTL and 1
              MiB per key.
            </p>
          )}
        </section>
      </div>
      <section className="mt-9 model">
        <h2>How the calculator estimates load</h2>
        <dl>
          <dt>Traffic</dt>
          <dd>
            Average RPS equals daily active users times requests per user
            divided by 86,400. Multiply by the peak factor and round up for peak
            RPS. Budget 256 bytes per network round trip at peak.
          </dd>
          <dt>Memory</dt>
          <dd>
            Assume distinct users until DAU is reached. Multiply peak RPS by
            TTL, cap at DAU and multiply by bytes per key including overhead.
            Sliding logs add 64 bytes per request over the TTL. Units are
            decimal and exclude replicas.
          </dd>
          <dt>Redis operations</dt>
          <dd>
            Budget two commands per fixed counter update, three per token bucket
            update and four per sliding log update. A Lua script can group them
            into one network call.
          </dd>
          <dt>Monthly cost</dt>
          <dd>
            US East (N. Virginia), 730 hours. Apply{" "}
            <a
              className="underline"
              href="https://aws.amazon.com/elasticache/pricing/"
            >
              AWS example rates
            </a>{" "}
            of $0.084 per GB-hour to memory at average traffic (100 MB minimum)
            and $0.0023 per million ECPUs. Assume one ECPU per command. Script
            complexity can change actual usage. Excludes transfer and backups.
          </dd>
        </dl>
      </section>
    </>
  );
}
