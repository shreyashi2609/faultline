export const consentKey = "faultline_cookie_consent";
const domain = import.meta.env.VITE_ANALYTICS_DOMAIN?.trim();
export function consent() {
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
export function loadAnalytics() {
  if (domain && consent() === "accepted")
    return import("./plausible").catch(() => undefined);
}
export async function track(name: Action) {
  if (!domain || consent() !== "accepted") return;
  // Capture the action's route before a navigation can change it.
  const route = location.pathname.toLowerCase().replace(/\/+$/, "");
  const path = /^\/(lab|calculator|faq|privacy|terms)$/.test(route)
    ? route
    : route
      ? "/404"
      : "/";
  const client = await loadAnalytics();
  if (client && consent() === "accepted") client.send(domain, name, path);
}
