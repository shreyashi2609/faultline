import { expect, it } from "vitest";
import { defaults, simulate, maxTicks, type Config } from "./simulator";
import { queryOptions } from "./limits";
import { report, snippets } from "./exports";
import { estimate } from "./capacity";

it("accepts only known, unambiguous URL values", () => {
  const parse = (query: string) => queryOptions(new URLSearchParams(query));
  expect(parse("rps=999999999&algo=fixed&fault=1")).toEqual({
    rps: 10000, algorithm: "fixed", stampede: true,
  });
  expect(parse("rps=0")).toEqual({ rps: 1 });
  for (const value of ["1e9", "1.5", "Infinity", "0x20", "-1", "%3Ctag%3E"]) {
    expect(parse("rps=" + value + "&algo=constructor&fault=4")).toEqual({});
  }
  expect(parse("rps=1&rps=2&algo=token&algo=leaky&unknown=1")).toEqual({});
});

it("rejects unsafe inputs before computation or export", () => {
  for (const patch of [
    { capacity: 1001 }, { windowMs: 0 }, { seed: NaN }, { seed: 2 ** 32 },
    { rps: 10001 }, { algorithm: "<tag>" }, { rps: "1|2" },
  ]) {
    const c = { ...defaults, ...patch } as Config;
    expect(() => simulate(c)).toThrow(RangeError);
    expect(() => snippets(c)).toThrow(RangeError);
    expect(() => report(c, [])).toThrow(RangeError);
  }
  const rows = simulate(defaults);
  expect(rows).toHaveLength(maxTicks);
  expect(() => report(defaults, [...rows, rows[0]])).toThrow();
  expect(() => report(defaults, [{...rows[0], breaker: "invalid" as never}])).toThrow();
  expect(() => estimate(1_000_000_001, 20, 1, 60, 100, "token")).toThrow();
});
