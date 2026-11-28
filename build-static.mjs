/* Copies only public site files into dist/ for Netlify.
   Keeps .env, server.mjs, api/, netlify/, supabase/ and helper scripts out of the
   published site, so the AI key is never downloadable as a static file. */
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const out = join(root, "dist");
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

for (const name of readdirSync(root)) {
  if (name.endsWith(".html") || name === "manifest.webmanifest" || name === "sw.js" || name === "README.md") {
    cpSync(join(root, name), join(out, name));
  }
}
for (const dir of ["css", "js", "images", "data"]) {
  const from = join(root, dir);
  if (existsSync(from)) cpSync(from, join(out, dir), { recursive: true });
}
console.log("Static site built in dist/ (no secrets included).");
