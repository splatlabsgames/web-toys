/**
 * The example page.
 *
 *   pnpm example                     shows it, and again after each change
 *   node scripts/example.mjs         only builds it, into example/dist
 */
import { copyFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { context } from "esbuild";

const EXAMPLE = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../example",
);
const outdir = path.join(EXAMPLE, "dist");

const page = await context({
  entryPoints: [path.join(EXAMPLE, "main.tsx")],
  outdir,
  bundle: true,
  format: "esm",
  jsx: "automatic",
  minify: true,
  define: { "process.env.NODE_ENV": '"production"' },
  logLevel: "warning",
});
await page.rebuild();
await copyFile(
  path.join(EXAMPLE, "index.html"),
  path.join(outdir, "index.html"),
);
if (process.argv.includes("--open")) {
  await page.watch();
  const { port } = await page.serve({ servedir: outdir, host: "127.0.0.1" });
  console.log(`The example is at http://localhost:${port} (Ctrl+C stops it).`);
} else {
  await page.dispose();
  console.log(`Built in ${outdir}.`);
}
