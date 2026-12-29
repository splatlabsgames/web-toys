/**
 * Tries what npm would get, not what this repository uses: packs a package,
 * installs it in an empty project in a temp folder, and uses it there as a
 * customer would. This repository reads `src`, so only this catches a build
 * or an `exports` map that doesn't work once published.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";

const step = (label) => console.log(`smoke: ${label}`);

// twin-guard-ignore -- each package has its own public repository, so its own copy
function run(command, args, cwd) {
  try {
    return execFileSync(command, args, {
      cwd,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
  } catch (error) {
    process.stderr.write(`${error.stdout ?? ""}${error.stderr ?? ""}`);
    throw new Error(`${command} ${args.join(" ")} failed`);
  }
}

// twin-guard-ignore -- each package has its own public repository, so its own copy
const manifest = (dir) =>
  JSON.parse(fs.readFileSync(path.join(dir, "package.json"), "utf8"));

/** Packs a package, which builds it first, and gives the file's path. */
// twin-guard-ignore -- each package has its own public repository, so its own copy
function pack(packageDir, into) {
  const before = new Set(fs.readdirSync(into));
  run("pnpm", ["pack", "--pack-destination", into], packageDir);
  const made = fs
    .readdirSync(into)
    .find((file) => file.endsWith(".tgz") && !before.has(file));
  if (!made) throw new Error(`pnpm pack made nothing in ${packageDir}`);
  return path.join(into, made);
}

const problem = (message) => {
  throw new Error(message);
};

/**
 * - `packageDir`: the package.
 * - `beside`: folders of packages it needs that may not be on npm yet.
 * - `documents`: files of its own, such as its README. Each `tsx` block in
 *   them is a whole file: its types are checked, and its default export is
 *   drawn on a server.
 * - `check`: an ES module to run there.
 */
// twin-guard-ignore -- each package has its own public repository, so its own copy
export function smokePacked({ packageDir, beside = [], documents, check }) {
  const { name, devDependencies } = manifest(packageDir);
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), "splat-smoke-"));
  try {
    step("packing (this builds dist first)");
    const packed = [...beside, packageDir].map((dir) => pack(dir, temp));

    const customer = path.join(temp, "customer");
    fs.mkdirSync(customer);
    fs.writeFileSync(
      path.join(customer, "package.json"),
      JSON.stringify({ name: "customer", private: true, type: "module" }),
    );
    step(`installing ${path.basename(packed.at(-1))} in an empty project`);
    const theirs = ["react", "react-dom", "@types/react", "@types/react-dom"];
    run(
      "npm",
      [
        "install",
        "--no-audit",
        "--no-fund",
        "--ignore-scripts",
        "--prefer-offline",
        ...theirs.map((each) => `${each}@${devDependencies[each]}`),
        ...packed,
      ],
      customer,
    );

    const installed = path.join(customer, "node_modules", ...name.split("/"));
    const published = manifest(installed);
    const files = fs
      .readdirSync(installed, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) =>
        path
          .relative(installed, path.join(entry.parentPath, entry.name))
          .split(path.sep)
          .join("/"),
      );
    step(`published files: ${files.length}`);
    const own = ["package.json", "README.md", "LICENSE", "CHANGELOG.md"];
    for (const file of own)
      if (!files.includes(file)) problem(`${file} wasn't published`);
    const stray = files.filter(
      (file) => !file.startsWith("dist/") && !own.includes(file),
    );
    if (stray.length) problem(`these shouldn't be published: ${stray}`);
    for (const target of Object.values(published.exports).flatMap((entry) =>
      typeof entry === "string" ? entry : Object.values(entry),
    ))
      if (!files.includes(target.replace("./", "")))
        problem(`the exports name ${target}, which isn't there`);
    if (JSON.stringify(published.dependencies ?? {}).includes("workspace:"))
      problem("a dependency still points at this repository");

    const tsPath = createRequire(path.join(packageDir, "package.json")).resolve(
      "typescript",
    );
    const ts = createRequire(tsPath)(tsPath);
    const blocks = documents.flatMap((file) =>
      [
        ...fs
          .readFileSync(path.join(packageDir, file), "utf8")
          .matchAll(/```tsx\n([\s\S]*?)```/g),
      ].map((match) => match[1]),
    );
    if (!blocks.length) problem("there are no tsx blocks to try");
    fs.writeFileSync(
      path.join(customer, "styles.d.ts"),
      'declare module "*.css";\n',
    );
    blocks.forEach((block, index) =>
      fs.writeFileSync(path.join(customer, `block-${index + 1}.tsx`), block),
    );
    for (const [module, moduleResolution] of [
      ["esnext", "bundler"],
      ["nodenext", "nodenext"],
    ]) {
      step(`types of ${blocks.length} blocks, as "${moduleResolution}"`);
      fs.writeFileSync(
        path.join(customer, "tsconfig.json"),
        JSON.stringify({
          compilerOptions: {
            target: "ES2022",
            lib: ["ES2023", "DOM", "DOM.Iterable"],
            types: [],
            module,
            moduleResolution,
            jsx: "react-jsx",
            strict: true,
            noEmit: true,
          },
          include: ["*.tsx", "*.d.ts"],
        }),
      );
      run(
        process.execPath,
        [path.join(path.dirname(tsPath), "tsc.js"), "-p", "."],
        customer,
      );
    }

    step("drawing them on a server");
    const draws = blocks.map((block, index) => {
      const { outputText } = ts.transpileModule(
        block.replace(/^import ".*\.css";$/gm, ""),
        {
          compilerOptions: {
            target: ts.ScriptTarget.ES2022,
            module: ts.ModuleKind.ESNext,
            jsx: ts.JsxEmit.ReactJSX,
          },
        },
      );
      fs.writeFileSync(
        path.join(customer, `block-${index + 1}.js`),
        outputText,
      );
      return `await draw("./block-${index + 1}.js");`;
    });
    fs.writeFileSync(
      path.join(customer, "check.mjs"),
      `import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
async function draw(file) {
  const { default: Drawn } = await import(file);
  if (Drawn) assert.ok(renderToString(createElement(Drawn)).length > 0, file);
}
${draws.join("\n")}
${check}
`,
    );
    run(process.execPath, ["check.mjs"], customer);
    console.log(`smoke: ${name}@${published.version} works as published.`);
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
}
