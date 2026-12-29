import { defineConfig } from "tsdown";

/**
 * Builds what npm gets: each source file on its own, so its "use client"
 * line stays with it, their types, and the stylesheet.
 */
export default defineConfig({
  entry: ["src/index.ts", "src/{engine,popup,page,search}/index.ts"],
  unbundle: true,
  format: "esm",
  platform: "neutral",
  target: "es2022",
  dts: true,
  sourcemap: true,
  clean: true,
  copy: [{ from: "src/styles.css", to: "dist" }],
});
