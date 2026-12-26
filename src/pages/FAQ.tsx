import { Link } from "react-router-dom";

export const questions = [
  [
    "What is the difference between HLD and LLD in system design interviews?",
    "High-level design (HLD) describes how services share traffic and handle failures. Low-level design (LLD) specifies the data structures and rules inside a component. For a rate limiter, placing it at the gateway is HLD. Defining an atomic token update is LLD.",
  ],
  [
    "How can I use a system design simulator for interview preparation?",
    "Estimate peak RPS in the calculator, then send it to the lab. Predict which requests will fail during a retry storm. Run the same seed with a circuit breaker and explain the difference in database reads and dropped requests.",
  ],
  [
    "When should I use Token Bucket instead of Leaky Bucket?",
    "Choose Token Bucket to admit short bursts immediately. Choose Leaky Bucket to smooth departures when the downstream service needs steady traffic. Both use constant accounting space per key, but buffering queued work requires additional memory.",
  ],
  [
    "How does request coalescing mitigate a cache stampede?",
    "A cache stampede happens when many requests miss the same expired key at once. Coalescing lets one request refresh the key while others share its result. In the lab, enable Request Coalescing during a Cache Stampede and compare database reads.",
  ],
  [
    "Why can a Fixed Window allow twice the limit?",
    "A counter resets at the window boundary. With a limit of 100 requests per minute, 100 can arrive at 59.9 seconds and another 100 at 60.1 seconds. A sliding log checks the preceding 60 seconds on every arrival and rejects that second burst.",
  ],
  [
    "When should I use a Sliding Window Log?",
    "Use it when the limit must hold over every rolling interval. Each accepted request adds a timestamp, so a busy key can retain up to the full request limit in entries. A fixed counter needs only one count and a window identifier.",
  ],
  [
    "How does the circuit breaker state machine recover?",
    "In Faultline, five consecutive slow responses move the breaker from Closed to Open. After three seconds, Half-Open allows one probe. A response under one second closes the breaker. A slower response starts another cooldown.",
  ],
  [
    "How does a Redis Lua script prevent a race?",
    "Two clients can read the same remaining token before either writes the new count. Redis runs the script atomically, so a second client cannot interleave commands between the check and the update. Keep scripts short because other clients wait for them to finish.",
  ],
  [
    "How does Faultline make latency repeatable?",
    "Mulberry32 places arrivals within each second from the seed. A separate seeded stream controls retry jitter. Events at the same millisecond run in insertion order. Origin service takes 50 ms normally and 2,000 ms during a retry storm. Queueing adds to both times.",
  ],
  [
    "What does the error rate include?",
    "Every 500 ms, the lab divides drops plus slow origin completions by drops plus all completions. Slow means at least one second at the origin. A retry counts as a separate attempt. Latency percentiles include only completed attempts.",
  ],
  [
    "What does local-first privacy mean in Faultline?",
    "The lab runs locally and sends no simulation traffic to your infrastructure. The lab URL can reveal peak RPS and algorithm to anyone with the link and to the host on reload. With consent, Vercel Web Analytics counts pageviews and four actions. Faultline excludes query parameters and configuration values from analytics.",
  ],
];
export function FAQ() {
  return (
    <article className="max-w-[880px]">
      <h1>System design FAQ</h1>
      <div className="faq panel mt-8">
        {questions.map(([q, a], i) => (
          <details key={q}>
            <summary>
              <span aria-hidden="true" className="font-mono text-accent">
                {String(i + 1).padStart(2, "0")}
              </span>
              {q}
            </summary>
            <p>{a}</p>
          </details>
        ))}
      </div>
      <Link className="btn mt-8" to="/lab">
        Launch Chaos Lab
      </Link>
    </article>
  );
}
