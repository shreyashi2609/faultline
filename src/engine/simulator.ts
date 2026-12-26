import { checkConfig } from "./limits";
export const algorithms = {
  token: "Token Bucket",
  leaky: "Leaky Bucket",
  fixed: "Fixed Window Counter",
  sliding: "Sliding Window Log",
};
export type Algorithm = keyof typeof algorithms;
export interface Config {
  algorithm: Algorithm;
  rps: number;
  capacity: number;
  windowMs: number;
  seed: number;
  stampede: boolean;
  storm: boolean;
  noisy: boolean;
  backoff: boolean;
  breaker: boolean;
  coalesce: boolean;
}
export const defaults: Config = {
  algorithm: "token",
  rps: 120,
  capacity: 150,
  windowMs: 1000,
  seed: 42,
  stampede: false,
  storm: false,
  noisy: false,
  backoff: false,
  breaker: false,
  coalesce: false,
};

export function mulberry32(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function positive(n: number) {
  if (!Number.isFinite(n) || n <= 0)
    throw new RangeError("Expected a positive number");
}
abstract class Limiter {
  private last = 0;
  constructor(protected readonly capacity: number) {
    positive(capacity);
    if (!Number.isSafeInteger(capacity))
      throw new RangeError("Expected integer capacity");
  }
  allow(now: number) {
    if (!Number.isFinite(now) || now < this.last)
      throw new RangeError("Time must be monotonic");
    const elapsed = now - this.last;
    this.last = now;
    return this.admit(now, elapsed);
  }
  protected abstract admit(now: number, elapsed: number): boolean;
  get delayMs() {
    return 0;
  }
}

export class TokenBucket extends Limiter {
  private tokens: number;
  constructor(
    capacity: number,
    readonly refillRate: number,
  ) {
    super(capacity);
    positive(refillRate);
    this.tokens = capacity;
  }
  protected admit(_: number, elapsed: number) {
    this.tokens = Math.min(
      this.capacity,
      this.tokens + (elapsed * this.refillRate) / 1000,
    );
    if (this.tokens < 1 - 1e-9) return false;
    this.tokens = Math.max(0, this.tokens - 1);
    return true;
  }
}

export class LeakyBucket extends Limiter {
  private level = 0;
  constructor(
    capacity: number,
    readonly leakRate: number,
  ) {
    super(capacity);
    positive(leakRate);
  }
  protected admit(_: number, elapsed: number) {
    this.level = Math.max(0, this.level - (elapsed * this.leakRate) / 1000);
    if (this.level + 1 > this.capacity + 1e-9) return false;
    this.level = Math.min(this.capacity, this.level + 1);
    return true;
  }
  get delayMs() {
    return Math.ceil((this.level * 1000) / this.leakRate - 1e-9);
  }
}

export class FixedWindowCounter extends Limiter {
  private count = 0;
  private window = -1;
  constructor(
    readonly windowMs: number,
    maxRequests: number,
  ) {
    super(maxRequests);
    positive(windowMs);
  }
  protected admit(now: number) {
    const index = Math.floor(now / this.windowMs);
    if (index !== this.window) {
      this.window = index;
      this.count = 0;
    }
    if (this.count === this.capacity) return false;
    this.count++;
    return true;
  }
}

export class SlidingWindowLog extends Limiter {
  private timestamps: number[] = [];
  private head = 0;
  constructor(
    readonly windowMs: number,
    maxRequests: number,
  ) {
    super(maxRequests);
    positive(windowMs);
  }
  protected admit(now: number) {
    // Only the oldest of the last N admissions can block the next one.
    if (this.timestamps.length < this.capacity) this.timestamps.push(now);
    else {
      if (this.timestamps[this.head] > now - this.windowMs) return false;
      this.timestamps[this.head] = now;
      this.head = (this.head + 1) % this.capacity;
    }
    return true;
  }
}

export function createLimiter({
  algorithm,
  capacity,
  windowMs,
}: Pick<Config, "algorithm" | "capacity" | "windowMs">) {
  const rate = (capacity * 1000) / windowMs;
  switch (algorithm) {
    case "token":
      return new TokenBucket(capacity, rate);
    case "leaky":
      return new LeakyBucket(capacity, rate);
    case "fixed":
      return new FixedWindowCounter(windowMs, capacity);
    case "sliding":
      return new SlidingWindowLog(windowMs, capacity);
  }
}

export type State = "Closed" | "Open" | "Half-Open";
export class CircuitBreaker {
  private phase: State = "Closed";
  private failures = 0;
  private resume = 0;
  private probing = false;
  private generation = 0;
  constructor(
    readonly threshold = 5,
    readonly cooldownMs = 3000,
  ) {
    positive(threshold);
    positive(cooldownMs);
  }
  stateAt(now: number) {
    if (this.phase === "Open" && now >= this.resume) this.phase = "Half-Open";
    return this.phase;
  }
  // Each admission carries its generation so late completions cannot close a new circuit.
  enter(now: number) {
    if (this.stateAt(now) === "Open" || this.probing) return null;
    this.probing = this.phase === "Half-Open";
    return this.generation;
  }
  record(now: number, success: boolean, ticket: number) {
    if (ticket !== this.generation || this.phase === "Open") return;
    if (success) {
      this.failures = 0;
      this.phase = "Closed";
      this.probing = false;
    } else if (++this.failures >= this.threshold || this.probing) {
      this.phase = "Open";
      this.resume = now + this.cooldownMs;
      this.probing = false;
      this.generation++;
    }
  }
}

export const tickMs = 500;
export const maxTicks = 60;
export const durationMs = tickMs * maxTicks;
export interface Snapshot {
  timeMs: number;
  allowed: number;
  dropped: number;
  p95LatencyMs: number;
  p99LatencyMs: number;
  queueDepth: number;
  errorRatePct: number;
  originReads: number;
  retries: number;
  neighbor: number;
  breaker: State | "Off";
}

export function simulate(config: Config): Snapshot[] {
  const c = config;
  checkConfig(c);
  const random = mulberry32(c.seed),
    jitter = mulberry32(c.seed ^ 0x8421);
  const limiter = createLimiter(c);
  const breaker = new CircuitBreaker();
  // Stable millisecond calendar. Ties run FIFO, including zero-delay events.
  const events = new Map<number, Array<() => void>>();
  function schedule(at: number, action: () => void) {
    if (at >= durationMs) return;
    const list = events.get(at);
    if (list) list.push(action);
    else events.set(at, [action]);
  }
  let now = 0,
    queued = 0,
    flightEnd = 0,
    nextRead = 0;
  let allowed = 0,
    dropped = 0,
    errors = 0,
    reads = 0,
    retries = 0,
    neighbor = 0,
    admissions = 0;
  const latencies: number[] = [];
  const result: Snapshot[] = [];
  const impaired = () => now >= 6000 && now < 22000;

  function origin(start: number, attempt: number, ticket: number) {
    const expired = c.stampede && impaired() && (now - 6000) % 4000 < 1000;
    const slow = c.storm && impaired();
    let end = flightEnd;
    if (!expired || !c.coalesce || flightEnd <= now) {
      const batch = expired && !c.coalesce ? 10 : 1;
      reads += batch;
      // FIFO origin can start 1000 reads/s. A batch completes with its last read.
      nextRead = Math.max(nextRead, now) + batch;
      end = nextRead - 1 + (slow ? 2000 : 50);
      if (expired && c.coalesce) flightEnd = end;
    }
    const failed = end - now >= 1000;
    if (failed && attempt < 2) {
      const wait = c.backoff ? Math.floor(jitter() * 2000 * 2 ** attempt) : 0;
      schedule(now + 1000 + wait, () => request(attempt + 1));
    }
    schedule(end, () => {
      queued--;
      latencies.push(end - start);
      if (failed) errors++;
      if (c.breaker) breaker.record(end, !failed, ticket);
    });
  }

  function request(attempt: number) {
    if (attempt) retries++;
    // Weighted scheduling on a single saturated limiter. Seven out of every
    // ten admitted slots are taken by the competing tenant before our turn.
    if (c.noisy) {
      while ((admissions * 7) % 10 < 7) {
        if (!limiter.allow(now)) {
          dropped++;
          return;
        }
        admissions++;
        neighbor++;
      }
    }
    if (!limiter.allow(now)) {
      dropped++;
      return;
    }
    admissions++;
    const ticket = c.breaker ? breaker.enter(now) : 0;
    if (ticket === null) {
      dropped++;
      return;
    }
    allowed++;
    queued++;
    const start = now;
    schedule(now + limiter.delayMs, () => origin(start, attempt, ticket));
  }

  for (let second = 0; second < durationMs; second += 1000) {
    for (let i = 0; i < c.rps; i++)
      schedule(second + Math.floor(random() * 1000), () => request(0));
  }
  for (; now < durationMs; now++) {
    const pending = events.get(now);
    if (pending) for (const action of pending) action();
    events.delete(now);
    if ((now + 1) % tickMs !== 0) continue;
    latencies.sort((a, b) => a - b);
    const percentile = (p: number) =>
      latencies[Math.ceil(latencies.length * p) - 1] ?? 0;
    const outcomes = latencies.length + dropped;
    result.push({
      timeMs: now + 1,
      allowed,
      dropped,
      p95LatencyMs: percentile(0.95),
      p99LatencyMs: percentile(0.99),
      queueDepth: queued,
      errorRatePct: outcomes
        ? Math.round((10000 * (errors + dropped)) / outcomes) / 100
        : 0,
      originReads: reads,
      retries,
      neighbor,
      breaker: c.breaker ? breaker.stateAt(now) : "Off",
    });
    allowed =
      dropped =
      errors =
      reads =
      retries =
      neighbor =
      latencies.length =
        0;
  }
  return result;
}
