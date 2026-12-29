import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";

const src = new URL("../src/", import.meta.url);
const read = (file: string) => readFileSync(new URL(file, src), "utf8");
const css = read("styles.css").replace(/\/\*[\s\S]*?\*\//g, "");

test("no style or color here can change the page it is on", () => {
  for (const [, name] of css.matchAll(/\.([a-z][\w-]*)(?=[^{};]*\{)/g))
    assert.match(name!, /^splat-/);
  for (const [name] of css.matchAll(/--[\w-]+/g))
    assert.match(name, /^--splat-/);
  // Each rule is for something of ours: none for every `p` or `button`.
  for (const [, selectors] of css.matchAll(/([^{}]+)\{[^{}]*:[^{}]*\}/g))
    for (const one of selectors!.split(/,(?![^(]*\))/))
      assert.match(one.trim(), /\.splat-web/, one.trim());
});

test("every style is for something that is drawn", () => {
  const screens = readdirSync(src, { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith(".tsx"))
    .map(read)
    .join();
  for (const name of new Set(
    [...css.matchAll(/\.(splat-web[\w-]*)/g)].map((found) => found[1]!),
  ))
    assert.match(screens, new RegExp(`${name}(?![\\w-])`), name);
});

test("nothing the toys draw can run what is typed, or leave the page", () => {
  const code = readdirSync(src, { recursive: true, encoding: "utf8" })
    .filter((file) => /\.tsx?$/.test(file))
    .map(read)
    .join()
    .replace(/\/\/.*|\/\*[\s\S]*?\*\//g, "");
  for (const never of [
    "dangerouslySetInnerHTML",
    "innerHTML",
    "eval(",
    "new Function",
    "<iframe",
    "fetch(",
    "XMLHttpRequest",
    "window.open",
    "location.href",
  ])
    assert.ok(!code.includes(never), never);
  // A pretend link is a button: nothing that is drawn has somewhere to go.
  const drawn = readdirSync(src, { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith(".tsx"))
    .map(read)
    .join();
  assert.doesNotMatch(drawn, /<a[\s>]|href=\{/);
});
