import { act, choose, draw, find, named, press, type, words } from "./page";

import assert from "node:assert/strict";
import { mock, test } from "node:test";

import { PAGE_EXAMPLES, POPUP_EXAMPLES, SEARCH_EXAMPLES } from "../src/engine";
import { WebPageMaker } from "../src/page";
import { PretendPopups } from "../src/popup";
import { PretendSearch } from "../src/search";

/** What a toy told the page. */
function listener() {
  const told: string[] = [];
  return {
    told,
    onUse: () => void told.push("used"),
    onPass: () => void told.push("passed"),
  };
}
const goal = () => find(".splat-frame")!.getAttribute("data-goal");
const popup = (id: string) => POPUP_EXAMPLES.find((game) => game.id === id)!;
const page = (id: string) => PAGE_EXAMPLES.find((game) => game.id === id)!;
const search = (id: string) => SEARCH_EXAMPLES.find((game) => game.id === id)!;

test("a robot check is passed a step at a time, and tells the page once", async () => {
  const { told, ...place } = listener();
  await draw(<PretendPopups game={popup("are-you-a-robot")} {...place} />);
  assert.equal(goal(), "open");
  await press("Robot's turn");
  assert.match(words(".splat-web-robot"), /straight line/);
  await press("I am not a robot", "Verify");
  assert.match(words(".splat-says"), /another kind/);
  assert.deepEqual(told, ["used"]);
  await press(/^Square 1:/, "Verify");
  assert.match(words(".splat-says"), /every square with a star/);
  await press(/^Square 5:/, /^Square 9:/, "Verify");
  assert.match(
    find(".splat-web-letters")!.getAttribute("aria-label")!,
    /^Wobbly letters: W O M/,
  );
  await type("Type the letters", "wombat");
  await press("Verify");
  assert.equal(goal(), "done");
  assert.deepEqual(told, ["used", "passed"]);
  assert.match(words(), /Welcome in/);
  await press("Start again");
  assert.equal(goal(), "open");
});

test("Why? says what a pop-up is for", async () => {
  await draw(<PretendPopups game={popup("delete-a-drawing")} />);
  assert.equal(find(".splat-note"), null);
  await press("Why?");
  assert.match(words(".splat-note"), /can't be undone/);
  await press("Why?");
  assert.equal(find(".splat-note"), null);
});

test("a thing is deleted only once its word is typed", async () => {
  const { told, ...place } = listener();
  await draw(<PretendPopups game={popup("delete-a-drawing")} {...place} />);
  assert.equal(find("[role='dialog']"), null);
  await press("Delete Old doodle");
  assert.match(words("[role='dialog']"), /Delete Old doodle\?/);
  assert.equal((named("Delete") as HTMLButtonElement).disabled, true);
  await type(/Type DELETE/, "delete");
  await press("Delete");
  assert.match(words(".splat-says"), /just as it is written/);
  await type(/Type DELETE/, "DELETE");
  await press("Delete");
  assert.equal(find("[role='dialog']"), null);
  assert.match(words(".splat-web-things"), /Old doodle\s*Deleted/);
  assert.equal(goal(), "done");
  assert.deepEqual(told, ["used", "passed"]);
});

test("OK waits its seconds, and Cancel never does", async () => {
  mock.timers.enable({ apis: ["setInterval"] });
  try {
    await draw(<PretendPopups game={popup("read-before-ok")} />);
    await press("Empty the trash");
    const ok = () => named(/^OK/) as HTMLButtonElement;
    assert.equal(ok().textContent, "OK (5)");
    assert.equal(ok().disabled, true);
    assert.equal((named("Cancel") as HTMLButtonElement).disabled, false);
    for (let second = 0; second < 5; second += 1)
      await act(async () => mock.timers.tick(1000));
    assert.equal(ok().textContent, "OK");
    assert.equal(ok().disabled, false);
    await press("OK");
    assert.match(words(), /What did the pop-up say/);
    await press("The 12 photos in the trash will be gone for good");
    assert.equal(goal(), "done");
  } finally {
    mock.timers.reset();
  }
});

test("a trick is a slip, and the small way out goes on", async () => {
  await draw(<PretendPopups game={popup("spot-the-trick")} />);
  await press("Get my prize!");
  assert.match(words(".splat-frame-progress"), /1 slip/);
  assert.match(words(".splat-says"), /Look for the way out/);
  await press("Close");
  assert.match(words("[role='dialog']"), /every day/);
  await press("No thanks");
  assert.equal(goal(), "done");
});

test("the page maker shows a change at once, and checks its goals off", async () => {
  const { told, ...place } = listener();
  await draw(<WebPageMaker game={page("make-it-yours")} {...place} />);
  assert.equal(goal(), "open");
  assert.match(words(".splat-frame-progress"), /0 of 4/);
  await choose("Line 1: tag", "h1");
  await type("Line 1: words", "All about cats");
  assert.equal(find(".splat-web-made-h1")!.textContent, "All about cats");
  assert.match(words(".splat-frame-progress"), /2 of 4/);
  await choose("body: background", "lightblue");
  assert.equal(
    (find(".splat-web-made") as HTMLElement).style.background,
    "lightblue",
  );
  await choose("h1: color", "navy");
  assert.equal(goal(), "done");
  assert.deepEqual(told, ["used", "passed"]);
});

test("the CSS and JavaScript switches change what the page does", async () => {
  await draw(<WebPageMaker game={page("my-first-page")} />);
  const made = () => find(".splat-web-made") as HTMLElement;
  assert.equal(goal(), null);
  assert.equal(made().style.background, "lightyellow");
  await press("The page's CSS");
  assert.equal(named("The page's CSS").getAttribute("aria-checked"), "false");
  assert.equal(made().style.background, "");
  await press("Press me");
  assert.equal(
    find(".splat-web-made-h1")!.textContent,
    "You pressed the button!",
  );
  await press("Load the page again");
  assert.equal(find(".splat-web-made-h1")!.textContent, "Hello!");
  await press("The page's JavaScript", "Press me");
  assert.equal(find(".splat-web-made-h1")!.textContent, "Hello!");
  assert.match(words(".splat-says"), /JavaScript is switched off/);
});

test("what is typed into a page is shown as words, never run", async () => {
  await draw(<WebPageMaker game={page("my-first-page")} />);
  const nasty =
    '<img src=x onerror="window.hit=1"><script>window.hit=1</script>';
  await type("Line 1: words", nasty);
  await type("Script line 1: words", nasty);
  await press("Press me");
  const heading = find(".splat-web-made-h1")!;
  assert.equal(heading.textContent, nasty.slice(0, 60));
  assert.equal(heading.children.length, 0);
  assert.equal(find(".splat-web-made script"), null);
  assert.equal(find(".splat-web-made img"), null);
  assert.equal((window as { hit?: number }).hit, undefined);
});

test("a locked page has nothing to type in", async () => {
  await draw(
    <WebPageMaker game={{ ...page("my-first-page"), locked: true }} />,
  );
  assert.equal(find(".splat-web-code select"), null);
  assert.equal(find(".splat-web-code input"), null);
  await press("The page's CSS");
  assert.equal(named("The page's CSS").getAttribute("aria-checked"), "false");
});

test("a search is answered from a page that was opened", async () => {
  const { told, ...place } = listener();
  await draw(<PretendSearch game={search("spider-legs")} {...place} />);
  await press("8");
  assert.match(words(".splat-says"), /was it a guess/);
  assert.equal(goal(), "open");
  await type("Search the pretend web", "spider legs");
  await press("Search");
  const titles = [...document.querySelectorAll(".splat-web-result-title")].map(
    (each) => each.textContent,
  );
  assert.equal(titles[0], "Rubber spiders, 10 for the price of 6");
  assert.match(words(".splat-web-results li"), /Ad/);
  assert.match(
    words(".splat-browser-address"),
    /search\.example\/\?q=spider%20legs/,
  );
  await press("Spiders");
  assert.match(words(".splat-browser-address"), /animal-book\.example/);
  assert.match(words(".splat-web-article"), /eight legs/);
  assert.equal(goal(), "done");
  assert.deepEqual(told, ["used", "passed"]);
  await press("Back");
  assert.match(words(".splat-frame-progress"), /1 page read/);
  await press("Start again");
  assert.equal(goal(), "open");
  assert.equal(find(".splat-web-results"), null);
});

test("a search with nothing to find says so", async () => {
  await draw(<PretendSearch game={search("spider-legs")} />);
  await type("Search the pretend web", "zebra");
  await press("Search");
  assert.match(words(".splat-web-search"), /Nothing matched "zebra"/);
});
