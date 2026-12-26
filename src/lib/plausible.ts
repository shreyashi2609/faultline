import type { Action } from "./analytics";

// Manual Plausible Events API adapter. Never send the query, referrer or user inputs.
export function send(domain: string, name: Action, path: string) {
  void fetch("https://plausible.io/api/event", {
    method: "POST",
    keepalive: true,
    credentials: "omit",
    referrerPolicy: "no-referrer",
    headers: { "Content-Type": "text/plain" },
    body: JSON.stringify({ domain, name, url: "https://" + domain + path }),
  }).catch(() => {
    /* Analytics failures never block the app. */
  });
}
