import { afterEach, expect, it, vi } from "vitest";
import { track as send } from "@vercel/analytics";
import { beforeSend, consentKey, track } from "./analytics";

vi.mock("@vercel/analytics", () => ({ track: vi.fn() }));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

it("only sends action names after consent and stops on withdrawal", () => {
  vi.stubEnv("PROD", true);
  const values = new Map<string, string>();
  vi.stubGlobal("localStorage", { getItem: (key: string) => values.get(key) });
  track("calculator_used");
  expect(send).not.toHaveBeenCalled();
  values.set(consentKey, "accepted");
  track("theme_toggled");
  expect(send).toHaveBeenCalledWith("theme_toggled");
  values.set(consentKey, "rejected");
  track("config_exported");
  expect(send).toHaveBeenCalledTimes(1);
  expect(beforeSend({ type: "pageview", url: "/lab" })).toBeNull();
});

it("only reports public paths without query parameters or fragments", () => {
  vi.stubGlobal("localStorage", { getItem: () => "accepted" });
  vi.stubGlobal("location", { origin: "https://example.org" });
  for (const type of ["pageview", "event"] as const) {
    expect(beforeSend({ type, url: "/lab?rps=116#details" })).toEqual({
      type,
      url: "https://example.org/lab",
    });
    expect(beforeSend({ type, url: "/unknown" })).toBeNull();
    expect(beforeSend({ type, url: "https://other.example/" })).toBeNull();
  }
});
