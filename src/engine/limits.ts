import type { Config, Algorithm } from "./simulator";

export const limits = {
  rps: [1, 10000],
  capacity: [10, 1000],
  windowMs: [250, 5000],
  seed: [0, 4294967295],
} as const;
export function isAlgorithm(value: unknown): value is Algorithm {
  return (
    value === "token" ||
    value === "leaky" ||
    value === "fixed" ||
    value === "sliding"
  );
}

export function clampInteger(key: keyof typeof limits, value: number) {
  const [lo, hi] = limits[key];
  if (!Number.isFinite(value)) return lo;
  return Math.min(hi, Math.max(lo, Math.trunc(value)));
}

export function checkConfig(c: Config) {
  if (!isAlgorithm(c.algorithm)) throw new RangeError("Unknown algorithm");
  for (const field of Object.keys(limits) as (keyof typeof limits)[]) {
    if (clampInteger(field, c[field]) !== c[field])
      throw new RangeError("Invalid " + field);
  }
}

export function queryOptions(params: URLSearchParams): Partial<Config> {
  const patch: Partial<Config> = {};
  const one = (key: string) => {
    const values = params.getAll(key);
    return values.length === 1 ? values[0] : null;
  };
  const algo = one("algo");
  if (isAlgorithm(algo)) patch.algorithm = algo;
  const rate = one("rps");
  if (rate && /^\d{1,15}$/.test(rate))
    patch.rps = clampInteger("rps", Number(rate));
  const fault = one("fault");
  if (fault === "1") patch.stampede = true;
  if (fault === "2") patch.storm = true;
  if (fault === "3") patch.noisy = true;
  return patch;
}
