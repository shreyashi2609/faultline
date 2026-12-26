import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";

export default defineConfig(({ command, mode }) => {
  if (command === "build") {
    if (mode !== "production" || process.env.NODE_ENV !== "production")
      throw new Error("Production builds require production mode");
    const env = loadEnv(mode, process.cwd(), "VITE_");
    if (Object.keys(env).some((key) => key !== "VITE_ANALYTICS_DOMAIN"))
      throw new Error("Unexpected public environment variable");
    const domain = env.VITE_ANALYTICS_DOMAIN?.trim();
    if (
      domain &&
      (domain.length > 253 ||
        !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i.test(
          domain,
        ))
    )
      throw new Error("Expected a bare analytics site domain");
  }
  return {
    build: { manifest: true, sourcemap: false },
    plugins: [react(), tailwind()],
  };
});
