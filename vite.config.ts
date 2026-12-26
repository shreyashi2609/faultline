import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";

export default defineConfig(({ command, mode }) => {
  if (command === "build") {
    if (mode !== "production" || process.env.NODE_ENV !== "production")
      throw new Error("Production builds require production mode");
  }
  return {
    // The client needs no public environment variables.
    envPrefix: [],
    build: { manifest: true, sourcemap: false },
    plugins: [react(), tailwind()],
  };
});
