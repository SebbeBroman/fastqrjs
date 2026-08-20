/**
 * After `vite build`, the turnkey Solid SSR bundle exports `handleRequest`.
 * Hit each static route and write HTML into dist/client for static hosting.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const siteRoot = path.resolve(root, "..");
const outDir = path.join(siteRoot, "dist", "client");
const serverEntry = pathToFileURL(
  path.join(siteRoot, "dist", "server", "server.js"),
).href;

const routes = ["/", "/bench", "/docs"];

const { handleRequest } = await import(serverEntry);

for (const route of routes) {
  const response = await handleRequest(
    new Request(new URL(route, "http://fastqrjs.local")),
  );

  if (!response.ok) {
    throw new Error(`Prerender failed for ${route}: ${response.status}`);
  }

  const html = await response.text();

  const filePath =
    route === "/"
      ? path.join(outDir, "index.html")
      : path.join(outDir, route.slice(1), "index.html");

  mkdirSync(path.dirname(filePath), { recursive: true });
  writeFileSync(filePath, html);
  console.log(`prerendered ${route} -> ${path.relative(siteRoot, filePath)}`);
}

console.log("prerender complete");
