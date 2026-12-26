export type Method = "fixed" | "sliding" | "token";
export const maxima = [
  1_000_000_000, 1_000_000, 1000, 31_536_000, 1_048_576,
] as const;
export function isMethod(v: string): v is Method {
  return v === "token" || v === "fixed" || v === "sliding";
}
export function validWorkload(values: number[]) {
  return (
    values.length === 5 &&
    values.every(
      (n, i) =>
        Number.isFinite(n) &&
        n > 0 &&
        n <= maxima[i] &&
        (i === 1 || i === 2 || Number.isInteger(n)) &&
        (i !== 2 || n >= 1),
    )
  );
}
export function estimate(
  dau: number,
  requests: number,
  multiplier: number,
  ttl: number,
  bytes: number,
  method: Method,
) {
  if (
    !isMethod(method) ||
    !validWorkload([dau, requests, multiplier, ttl, bytes])
  )
    throw new RangeError("Invalid workload");
  const average = (dau * requests) / 86400;
  const peak = Math.ceil(average * multiplier);
  // One active key per user, plus a sorted-set member per retained request.
  const footprint = (rate: number) =>
    Math.min(dau, Math.ceil(rate * ttl)) * bytes +
    (method === "sliding" ? Math.ceil(rate * ttl) * 64 : 0);
  const commands = { fixed: 2, sliding: 4, token: 3 }[method];
  const memory = footprint(peak);
  const ops = commands * peak;
  const mbps = (peak * 256 * 8) / 1e6;
  // US East (N. Virginia), ElastiCache Serverless for Valkey, 730 hours.
  const monthly =
    730 *
    (Math.max(0.1, footprint(average) / 1e9) * 0.084 +
      (average * 3600 * commands * 0.0023) / 1e6);
  return { average, peak, memory, ops, mbps, monthly };
}
