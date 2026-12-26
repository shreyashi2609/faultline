import { Link } from "react-router-dom";
import { Architecture } from "../components/Architecture";

const specifications = [
  [
    "Deterministic Engine",
    "Replay the same 30 seconds with a fixed seed. Inspect admissions and tail latency at 500 ms intervals.",
  ],
  [
    "Chaos Injection",
    "Expire hot keys, trigger a retry storm or give one tenant 70% of the quota. Compare runs with and without a circuit breaker.",
  ],
  [
    "Config Exports",
    "Copy Nginx directives or a Redis Lua script with matching FastAPI middleware. Download each run as Markdown.",
  ],
  [
    "Zero Backend",
    "The simulator runs in your browser. It sends no requests to your services and requires no Redis connection.",
  ],
];
export function Home() {
  return (
    <>
      <section className="hero grid md:grid-cols-2 items-center gap-8">
        <div>
          <h1>
            Break rate limiters{" "}
            <span className="text-accent">before production does.</span>
          </h1>
          <p className="max-w-[490px]">
            Faultline is a system design simulator for testing rate limits under
            load. Compare four algorithms and see how retries change p99 latency
            and dropped requests.
          </p>
          <div className="flex flex-wrap gap-x-6 gap-y-4 mt-7 items-center">
            <Link className="btn" to="/lab">
              Launch Chaos Lab <span aria-hidden="true">→</span>
            </Link>
            <Link
              className="font-medium underline underline-offset-4"
              to="/calculator"
            >
              Capacity Calculator
            </Link>
          </div>
        </div>
        <Architecture />
      </section>
      <dl className="specs panel grid md:grid-cols-2">
        {specifications.map(([title, body], i) => (
          <div key={title} className="p-6 md:p-8">
            <dt className="flex gap-4 items-center text-xl font-semibold">
              <span className="font-mono font-medium text-accent">
                0{i + 1}
              </span>
              {title}
            </dt>
            <dd className="mt-2 text-muted">{body}</dd>
          </div>
        ))}
      </dl>
      <section className="coverage" aria-labelledby="coverage-title">
        <h2 id="coverage-title">HLD &amp; LLD Coverage</h2>
        <p className="mt-3">
          In distributed systems, a rate limit is both a decision about where to
          control traffic and a rule for how each request spends quota.
        </p>
        <table
          className="panel"
          aria-label="System design concepts and experiments"
        >
          <tbody>
            <tr>
              <th scope="row">
                <span>HLD</span>High-level design
              </th>
              <td>
                <p>
                  Start capacity planning with peak traffic. Size Redis for the
                  expected load, then test how caching, backpressure and circuit
                  breakers protect the database during traffic spikes.
                </p>
              </td>
            </tr>
            <tr>
              <th scope="row">
                <span>LLD</span>Low-level design
              </th>
              <td>
                <p>
                  Compare Token Bucket, Leaky Bucket and Sliding Window Log.
                  Inspect the atomic Redis Lua scripts to see how they enforce
                  concurrency invariants, such as preventing two clients from
                  spending the same token.
                </p>
              </td>
            </tr>
          </tbody>
        </table>
      </section>
      <nav aria-label="Faultline tools" className="mt-10">
        {[
          ["/lab", "Chaos Lab", "Compare rate limiters under load"],
          ["/calculator", "Capacity Calculator", "Size a Redis workload"],
          ["/faq", "Technical FAQ", "Check the model assumptions"],
        ].map(([url, label, desc]) => (
          <Link
            key={url}
            to={url}
            className="flex gap-3 justify-between items-center border-b border-line py-4"
          >
            <strong className="sm:w-60">{label}</strong>
            <span className="hidden sm:block text-muted flex-1">{desc}</span>
            <span aria-hidden="true" className="text-accent text-xl">
              →
            </span>
          </Link>
        ))}
      </nav>
    </>
  );
}
