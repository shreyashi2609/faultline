import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_ANALYTICS_DOMAIN");
  const domain = env.VITE_ANALYTICS_DOMAIN?.trim() ?? "";
  if (command === "build") {
    if (mode !== "production" || process.env.NODE_ENV !== "production")
      throw new Error("Production builds require production mode");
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
    // Hosting providers can add VITE_* variables. Expose only this site's setting.
    envPrefix: [],
    define: { "import.meta.env.VITE_ANALYTICS_DOMAIN": JSON.stringify(domain) },
    build: { manifest: true, sourcemap: false },
    plugins: [react(), tailwind()],
  };
});
