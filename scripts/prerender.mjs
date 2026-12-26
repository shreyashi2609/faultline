import { build, loadEnv } from "vite";
import { createHash } from "node:crypto";
import { unlink, rmdir, readdir } from "node:fs/promises";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { join } from "node:path";

const outDir = "node_modules/.vite/faultline-static";
await build({
  logLevel: "warn",
  build: {
    ssr: "scripts/render.jsx",
    outDir,
    emptyOutDir: true,
    copyPublicDir: false,
    rollupOptions: { output: { entryFileNames: "render.mjs" } },
  },
});
const { render, routes } =
  await import("../node_modules/.vite/faultline-static/render.mjs");
const template = await readFile("dist/index.html", "utf8");
// Include the route stylesheet on first paint, before the lazy JS entry runs.
const manifest = JSON.parse(await readFile("dist/.vite/manifest.json", "utf8"));
await unlink("dist/.vite/manifest.json");
await rmdir("dist/.vite");
// Netlify reads the published _headers file. Bind hashes to the exact HTML
// emitted by Vite, including whitespace in the pre-paint theme bootstrap.
function hash(pattern) {
  const source = template.match(pattern)[1].replaceAll("\r\n", "\n");
  return (
    "'sha256-" + createHash("sha256").update(source).digest("base64") + "'"
  );
}
const env = loadEnv("production", process.cwd(), "VITE_ANALYTICS_DOMAIN");
let headers = (await readFile("public/_headers", "utf8"))
  .replace(
    /(script-src 'self' )'sha256-[^']+'/,
    "$1" + hash(/<script>([\s\S]*?)<\/script>/),
  )
  .replace(
    /(style-src 'self' )'sha256-[^']+'/,
    "$1" + hash(/<style>([\s\S]*?)<\/style>/),
  );
if (env.VITE_ANALYTICS_DOMAIN?.trim()) {
  headers = headers.replace(
    "connect-src 'self';",
    "connect-src 'self' https://plausible.io;",
  );
}
await writeFile("dist/_headers", headers);
for (const path of routes) {
  const css = path === "/lab" ? (manifest["src/pages/Lab.tsx"].css ?? []) : [];
  const { head, body } = render(path);
  const tags = head.replace(
    /<(title|meta|link|script)\b/g,
    '<$1 data-static-meta=""',
  );
  const html = template
    .replace(
      "</head>",
      () =>
        tags +
        css
          .map((file) => '<link rel="stylesheet" href="/' + file + '">')
          .join("") +
        "</head>",
    )
    .replace(
      '<div id="root"></div>',
      () => '<div id="root">' + body + "</div>",
    );
  const target =
    path === "/404" ? "dist/404.html" : join("dist", path, "index.html");
  await mkdir(join(target, ".."), { recursive: true });
  await writeFile(target, html);
}
const allowed = new Set([
  "_headers",
  "favicon.svg",
  "apple-touch-icon.png",
  "favicon-16x16.png",
  "favicon-32x32.png",
  "icon-192.png",
  "icon-512.png",
  "og-image.png",
  "site.webmanifest",
  "robots.txt",
  "sitemap.xml",
  "llms.txt",
  "llms-full.txt",
  "404.html",
  ...routes
    .filter((p) => p !== "/404")
    .map((p) => join(p.slice(1), "index.html")),
]);
for (const path of await readdir("dist", { recursive: true })) {
  const file = path.replaceAll("\\", "/");
  if (
    !allowed.has(path) &&
    file !== "assets" &&
    !routes.includes("/" + file) &&
    !/^assets\/[\w.-]+-[\w-]{8}\.(js|css)$/.test(file)
  )
    throw new Error("Unexpected deployment file: " + file);
}
console.log("Generated", routes.length, "static HTML pages");
