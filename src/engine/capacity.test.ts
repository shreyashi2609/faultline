import { expect, it } from "vitest";
import { estimate } from "./capacity";

it("separates average cost from peak throughput and rounds up peak RPS", () => {
  const result = estimate(100000, 20, 5, 3600, 160, "token");
  expect(result.average).toBeCloseTo(23.148);
  expect(result.peak).toBe(116);
  expect(result.ops).toBe(348);
  expect(result.memory).toBe(16000000);
  expect(result.mbps).toBeCloseTo(0.237568);
  expect(result.monthly).toBeCloseTo(6.55175);
  expect(estimate(100000, 20, 2, 3600, 160, "token").monthly).toBe(
    result.monthly,
  );
});

it("adds a log entry for each peak request retained within the TTL", () => {
  const log = estimate(86400, 1, 2, 60, 100, "sliding");
  const counter = estimate(86400, 1, 2, 60, 100, "fixed");
  expect(counter.memory).toBe(12000);
  expect(log.memory).toBe(12000 + 120 * 64);
  expect(log.ops).toBe(8);
  expect(counter.ops).toBe(4);
});
