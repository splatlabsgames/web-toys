import { draw, find, press, type } from "./page";

import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import type { ComponentType } from "react";

import * as parts from "../src";
import { pageProblems, popupProblems, searchProblems } from "../src/engine";
import { blocksIn } from "./readme";

const goal = () => find(".splat-frame")!.getAttribute("data-goal");

test("the README's components do what it says", async () => {
  const blocks = await blocksIn("README.md");
  assert.equal(blocks.length, 4);
  const [RobotCheck, LeaveTheClub, NightMode, TallestAnimal] = blocks.map(
    (block) => block.default,
  ) as [ComponentType, ComponentType, ComponentType, ComponentType];

  await draw(<RobotCheck />);
  assert.equal(goal(), "open");

  await draw(<LeaveTheClub />);
  await press("Delete Chess club");
  await type("Type LEAVE to delete it", "LEAVE");
  await press("Delete");
  assert.equal(goal(), "done");

  await draw(<NightMode />);
  assert.equal(goal(), "open");

  await draw(<TallestAnimal />);
  await type("Search the pretend web", "tallest animal");
  await press("Search", "Giraffes", "The giraffe");
  assert.equal(goal(), "done");
});

test("the README's own games are well made", async () => {
  const readme = fs.readFileSync("README.md", "utf8");
  const games = [...readme.matchAll(/const game: (\w+) = (\{[\s\S]*?\n\});/g)];
  assert.equal(games.length, 3);
  for (const [, kind, written] of games) {
    const game = new Function(`return ${written}`)();
    const problems =
      kind === "PopupGame"
        ? popupProblems(game)
        : kind === "PageGame"
          ? pageProblems(game)
          : searchProblems(game);
    assert.deepEqual(problems, [], game.id);
  }
});

test("the README names every part of the toys, and nothing that isn't here", () => {
  const readme = fs.readFileSync("README.md", "utf8");
  const missing = ["PretendPopups", "WebPageMaker", "PretendSearch"]
    .concat(Object.keys(parts).filter((name) => /^[A-Z_]+$/.test(name)))
    // These three are said in other words.
    .filter(
      (name) =>
        !["POPUP_WHY", "PAGE_TAG_NAMES", "PAGE_TEXT_MAX"].includes(name) &&
        !readme.includes(name),
    );
  assert.deepEqual(missing, []);
  for (const [, name] of readme.matchAll(/`([A-Z][A-Za-z_]+)`/g))
    assert.ok(
      name! in parts || name === "DELETE",
      `${name} is in the README only`,
    );
});
