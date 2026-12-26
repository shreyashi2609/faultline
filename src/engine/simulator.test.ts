import { it, expect } from "vitest";
import {
  TokenBucket,
  LeakyBucket,
  FixedWindowCounter,
  SlidingWindowLog,
  CircuitBreaker,
  simulate,
  defaults,
  algorithms,
  type Config,
  type Snapshot,
} from "./simulator";

it("limits simultaneous requests even after long idle periods", () => {
  const limiter = new TokenBucket(7, 2);
  for (const now of [0, 100000]) {
    expect(
      Array.from({ length: 100 }, () => limiter.allow(now)).filter(Boolean),
    ).toHaveLength(7);
  }
  expect(limiter.allow(100499)).toBe(false);
  expect(limiter.allow(100500)).toBe(true);
});
it("drains a leaky queue at a constant rate", () => {
  const bucket = new LeakyBucket(2, 4);
  expect(bucket.allow(0)).toBe(true);
  expect(bucket.allow(0)).toBe(true);
  expect(bucket.delayMs).toBe(500);
  expect(bucket.allow(249)).toBe(false);
  expect(bucket.allow(250)).toBe(true);
});
it("resets fixed counts precisely at aligned boundaries", () => {
  const bucket = new FixedWindowCounter(1000, 1);
  expect(
    [987, 999, 1000, 1000, 1999, 2000].map((t) => bucket.allow(t)),
  ).toEqual([true, false, true, false, false, true]);
});
it("expires sliding timestamps individually", () => {
  const bucket = new SlidingWindowLog(1000, 2);
  expect(
    [900, 950, 1000, 1899, 1900, 1901, 1950].map((t) => bucket.allow(t)),
  ).toEqual([true, true, false, false, true, false, true]);
});
it("opens at threshold, rejects stale responses and permits a single recovery probe", () => {
  const b = new CircuitBreaker(2, 500);
  const ticket = b.enter(0)!;
  b.record(10, false, ticket);
  expect(b.stateAt(10)).toBe("Closed");
  b.record(20, false, b.enter(11)!);
  expect(b.stateAt(20)).toBe("Open");
  expect(b.enter(519)).toBeNull();
  expect(b.stateAt(520)).toBe("Half-Open");
  const probe = b.enter(520)!;
  expect(b.enter(521)).toBeNull();
  b.record(522, true, ticket);
  expect(b.stateAt(522)).toBe("Half-Open");
  b.record(530, false, probe);
  expect(b.stateAt(530)).toBe("Open");
  b.record(1050, true, b.enter(1030)!);
  expect(b.stateAt(1050)).toBe("Closed");
});
const run = (opts: Partial<Config>) => simulate({ ...defaults, ...opts });
const total = (
  rows: Snapshot[],
  key: "allowed" | "neighbor" | "originReads" | "retries",
) => rows.reduce((sum, row) => sum + row[key], 0);
it("reproduces byte-identical snapshots with seeded arrivals and retry jitter", () => {
  for (const algorithm of Object.keys(algorithms) as Config["algorithm"][]) {
    const options = { algorithm, storm: true, backoff: true, stampede: true };
    const baseline = JSON.stringify(run(options));
    expect(JSON.stringify(run(options))).toBe(baseline);
    expect(JSON.stringify(run({ ...options, seed: 43 }))).not.toBe(baseline);
  }
});
it("coalesces the 10x surge into shared reads", () => {
  const fault = run({ stampede: true });
  expect(fault[12].originReads).toBe(10 * fault[12].allowed);
  expect(
    total(run({ stampede: true, coalesce: true }), "originReads"),
  ).toBeLessThan(total(fault, "originReads"));
});
it("reserves seven in ten admissions for the neighbor", () => {
  const rows = run({ noisy: true });
  const n = total(rows, "neighbor");
  expect(n / (n + total(rows, "allowed"))).toBeCloseTo(0.7, 2);
});
it("limits retries with backoff and recovers after the storm", () => {
  const storm = run({ storm: true });
  expect(total(storm, "retries")).toBeGreaterThan(0);
  expect(run({ storm: true, backoff: true })).not.toEqual(storm);
  const protectedRun = run({ storm: true, breaker: true });
  expect(protectedRun.map((r) => r.breaker)).toEqual(
    expect.arrayContaining(["Open", "Half-Open"]),
  );
  expect(protectedRun.at(-1)?.breaker).toBe("Closed");
  expect(total(protectedRun, "originReads")).toBeLessThan(
    total(storm, "originReads"),
  );
});
