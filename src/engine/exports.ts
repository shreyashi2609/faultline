import { checkConfig } from "./limits";
import {
  algorithms,
  tickMs,
  maxTicks,
  type Config,
  type Snapshot,
} from "./simulator";

export function snippets(c: Config) {
  checkConfig(c);
  const { capacity, windowMs, algorithm } = c;
  const rate = (capacity * 1000) / windowMs;
  const header = `${algorithms[algorithm]} | ${capacity} per ${windowMs} ms | input ${c.rps} req/s`;
  const nginx = `# ${header}
# Shared leaky bucket. Average rate rounded to whole requests/minute.
# Place in http context and replace the upstream address.
limit_req_zone $server_name zone=faultline:10m rate=${Math.round(rate * 60)}r/m;

server {
    listen 8080;
    server_name localhost;
    location / {
        limit_req zone=faultline burst=${capacity - 1}${algorithm === "leaky" ? "" : " nodelay"};
        limit_req_status 429;
        proxy_pass http://127.0.0.1:8000;
    }
}`;
  const scripts = {
    sliding: `redis.call('ZREMRANGEBYSCORE', key, '-inf', now - window)
if redis.call('ZCARD', key) >= cap then return {0, 0} end
redis.call('ZADD', key, now, ARGV[1])
redis.call('PEXPIRE', key, window)
return {1, 0}`,
    fixed: `local epoch = math.floor(now / window)
local count = tonumber(redis.call('HGET', key, 'count')) or 0
if tonumber(redis.call('HGET', key, 'epoch')) ~= epoch then count = 0 end
if count >= cap then return {0, 0} end
redis.call('HSET', key, 'epoch', epoch, 'count', count + 1)
redis.call('PEXPIRE', key, window)
return {1, 0}`,
    bucket: `-- Track unused space in units of 1/window requests.
local previous = redis.call('HMGET', key, 'space', 'last')
local last = tonumber(previous[2]) or now
now = math.max(now, last)
local space = tonumber(previous[1]) or cap * window
space = math.min(cap * window, space + (now - last) * cap)
if space < window then return {0, 0} end
space = space - window
redis.call('HSET', key, 'space', space, 'last', now)
redis.call('PEXPIRE', key, window)
return {1, ${algorithm === "leaky" ? "math.ceil((cap * window - space) / cap)" : "0"}}`,
  };
  const lua = `-- ${header}
-- Save as limiter.lua. KEYS[1] = shared quota key.
-- ARGV[1] = unique request ID. Returns {allowed, delay_ms}.
local key = KEYS[1]
local cap, window = ${capacity}, ${windowMs}
local clock = redis.call('TIME')
local now = tonumber(clock[1]) * 1000 + math.floor(clock[2] / 1000)
${algorithm === "sliding" ? scripts.sliding : algorithm === "fixed" ? scripts.fixed : scripts.bucket}`;
  const python = `# ${header}
# Requires redis-py and the matching limiter.lua from the Redis tab.
import asyncio
import os
from pathlib import Path
from uuid import uuid4

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from redis.asyncio import Redis

app = FastAPI()
redis = Redis.from_url(os.environ["REDIS_URL"])
limit = redis.register_script(Path(__file__).with_name("limiter.lua").read_text())
key = "faultline:${algorithm}:${capacity}:${windowMs}"

@app.middleware("http")
async def rate_limit(request: Request, call_next):
    allowed, delay_ms = await limit(keys=[key], args=[uuid4().hex])
    if not allowed:
        return JSONResponse({"detail": "Rate limit exceeded"}, status_code=429)
    if delay_ms:
        await asyncio.sleep(delay_ms / 1000)
    return await call_next(request)`;
  return { Nginx: nginx, "Redis + Lua": lua, FastAPI: python };
}

export function report(c: Config, rows: Snapshot[]) {
  checkConfig(c);
  if (rows.length > maxTicks) throw new RangeError("Too many snapshots");
  for (const row of rows) {
    const { breaker, ...metrics } = row;
    if (
      !["Off", "Closed", "Open", "Half-Open"].includes(breaker) ||
      Object.values(metrics).some((value) => !Number.isFinite(value))
    )
      throw new RangeError("Invalid snapshot");
  }
  const sum = (
    field: "allowed" | "dropped" | "originReads" | "retries" | "neighbor",
  ) => rows.reduce((n, r) => n + r[field], 0);
  const enabled = (pairs: [boolean, string][]) =>
    pairs
      .filter(([v]) => v)
      .map(([, s]) => s)
      .join(", ") || "None";
  return `# Faultline simulation

- Algorithm: ${algorithms[c.algorithm]}
- Input: ${c.rps} req/s
- Capacity: ${c.capacity} requests per ${c.windowMs} ms
- Seed: ${c.seed}
- Faults: ${enabled([
    [c.stampede, "Cache Stampede"],
    [c.storm, "Retry Storm"],
    [c.noisy, "Noisy Neighbor"],
  ])}
- Remediation: ${enabled([
    [c.coalesce, "Request Coalescing"],
    [c.backoff, "Jittered Exponential Backoff"],
    [c.breaker, "Circuit Breaker"],
  ])}

## Run totals

${sum("allowed")} allowed, ${sum("dropped")} dropped, ${sum("retries")} retries, ${sum("originReads")} database reads and ${sum("neighbor")} competing tenant admissions.

## Timeline

Each row covers ${tickMs} ms. Latencies describe completed attempts. Zero denotes no completions. Errors include rejected attempts and slow origin responses (at least 1 s). Pending work at the end is not drained.

| End (s) | Allowed | Dropped | p95 (ms) | p99 (ms) | Queue | Error % | Reads | Retries | Neighbor | Breaker |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|:---|
${rows
  .map((r) =>
    [
      r.timeMs / 1000,
      r.allowed,
      r.dropped,
      r.p95LatencyMs,
      r.p99LatencyMs,
      r.queueDepth,
      r.errorRatePct,
      r.originReads,
      r.retries,
      r.neighbor,
      r.breaker,
    ].join(" | "),
  )
  .map((s) => "| " + s + " |")
  .join("\n")}
`;
}
