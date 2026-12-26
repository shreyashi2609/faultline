import { track as vercelTrack } from "@vercel/analytics";
import type { BeforeSend } from "@vercel/analytics/react";

export const consentKey = "faultline_cookie_consent";
export function consent(): "accepted" | "rejected" | null {
  try {
    const value = localStorage.getItem(consentKey);
    return value === "accepted" || value === "rejected" ? value : null;
  } catch {
    return null;
  }
}
export type Action =
  | "lab_chaos_triggered"
  | "config_exported"
  | "calculator_used"
  | "theme_toggled";

// The injected script can outlive the component after consent is withdrawn.
export const beforeSend: BeforeSend = (event) => {
  if (consent() !== "accepted") return null;
  const url = new URL(event.url, location.origin);
  const path = url.pathname.toLowerCase().replace(/\/+$/, "") || "/";
  if (
    url.origin !== location.origin ||
    !/^\/(lab|calculator|faq|privacy|terms)?$/.test(path)
  )
    return null;
  return { ...event, url: location.origin + path };
};

export function track(name: Action) {
  if (import.meta.env.PROD && consent() === "accepted") vercelTrack(name);
}
