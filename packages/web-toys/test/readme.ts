import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import type { ComponentType } from "react";

const HERE = path.dirname(fileURLToPath(import.meta.url));

/** What a file gives: a component, and anything else by its name. */
export type Block = { default: ComponentType } & Record<string, unknown>;

/**
 * The files in a README or a guide: each `tsx` block in it is a whole one.
 * They are written inside the package, so that they find it by its name.
 */
export async function blocksIn(file: string): Promise<Block[]> {
  const written = fs.readFileSync(path.join(HERE, "..", file), "utf8");
  const folder = fs.mkdtempSync(path.join(HERE, "blocks-"));
  try {
    const found: Block[] = [];
    for (const [index, [, block]] of [
      ...written.matchAll(/```tsx\n([\s\S]*?)```/g),
    ].entries()) {
      const at = path.join(folder, `block-${index + 1}.tsx`);
      // A bundler takes stylesheets, and Node doesn't.
      fs.writeFileSync(at, block!.replace(/^import ".*\.css";$/gm, ""));
      found.push((await import(pathToFileURL(at).href)) as Block);
    }
    return found;
  } finally {
    fs.rmSync(folder, { recursive: true, force: true });
  }
}
