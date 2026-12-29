import assert from "node:assert/strict";
import { test } from "node:test";

import {
  PAGE_EXAMPLES,
  POPUP_EXAMPLES,
  SEARCH_EXAMPLES,
  SEARCH_START,
  confirmMatches,
  lettersMatch,
  pageAnswer,
  pageChange,
  pageDone,
  pageGoals,
  pageProblems,
  pageShown,
  pageSource,
  pageStart,
  popupAnswer,
  popupChange,
  popupProblems,
  popupStart,
  readQuery,
  robotPicks,
  robotReads,
  rightSquares,
  searchAnswer,
  searchChange,
  searchDone,
  searchProblems,
  searchResults,
  searchSays,
  type PageAction,
  type PageGame,
  type PopupAction,
  type PopupGame,
  type SearchAction,
  type SearchGame,
} from "../src/engine";

const popup = (id: string) => POPUP_EXAMPLES.find((game) => game.id === id)!;
const page = (id: string) => PAGE_EXAMPLES.find((game) => game.id === id)!;
const search = (id: string) => SEARCH_EXAMPLES.find((game) => game.id === id)!;

const playPopup = (game: PopupGame, actions: PopupAction[]) =>
  actions.reduce(
    (state, action) => popupChange(game, state, action),
    popupStart(game),
  );
const playPage = (game: PageGame, actions: PageAction[]) =>
  actions.reduce(
    (state, action) => pageChange(game, state, action),
    pageStart(game),
  );
const playSearch = (game: SearchGame, actions: SearchAction[]) =>
  actions.reduce(
    (state, action) => searchChange(game, state, action),
    SEARCH_START,
  );

test("every example is well made, starts unsolved, and its answer solves it", () => {
  for (const game of POPUP_EXAMPLES) {
    assert.deepEqual(popupProblems(game), [], game.id);
    assert.equal(popupStart(game).done, false, game.id);
    assert.equal(playPopup(game, popupAnswer(game)).done, true, game.id);
  }
  for (const game of PAGE_EXAMPLES) {
    assert.deepEqual(pageProblems(game), [], game.id);
    assert.equal(pageDone(game, pageStart(game)), false, game.id);
    if (game.goals)
      assert.equal(pageDone(game, playPage(game, pageAnswer(game))), true);
  }
  for (const game of SEARCH_EXAMPLES) {
    assert.deepEqual(searchProblems(game), [], game.id);
    assert.equal(searchDone(game, SEARCH_START), false, game.id);
    assert.equal(searchDone(game, playSearch(game, searchAnswer(game))), true);
  }
  const ids = [...POPUP_EXAMPLES, ...PAGE_EXAMPLES, ...SEARCH_EXAMPLES].map(
    (game) => game.id,
  );
  assert.equal(new Set(ids).size, ids.length);
});

test("a robot check wants every right square, the letters, and the box", () => {
  const game = popup("are-you-a-robot");
  assert.equal(playPopup(game, ["confirm"]).said, "Check the box first.");
  // One right square of three is not enough, and a wrong one spoils it.
  const some = playPopup(game, ["box", "confirm", { pick: 0 }, "confirm"]);
  assert.equal(some.at, 1);
  assert.match(some.said, /every square with a star/);
  const all = playPopup(game, [
    "box",
    "confirm",
    { pick: 0 },
    { pick: 4 },
    { pick: 8 },
    "confirm",
  ]);
  assert.equal(all.at, 2);
  assert.equal(lettersMatch("WOMBAT", " wom bat "), true);
  assert.equal(lettersMatch("WOMBAT", "WOMBAT5"), false);
  assert.equal(lettersMatch("WOMBAT", ""), false);
});

test("the pretend robot never passes", () => {
  for (const game of POPUP_EXAMPLES) {
    if (game.kind !== "robot-check") continue;
    for (const check of game.checks) {
      if (check.check === "squares")
        assert.notDeepEqual(
          [...robotPicks(check)].sort(),
          [...rightSquares(check)].sort(),
        );
      if (check.check === "letters")
        assert.equal(
          lettersMatch(check.letters, robotReads(check.letters)),
          false,
        );
    }
  }
  assert.equal(lettersMatch("XYZ", robotReads("XYZ")), false);
  const state = playPopup(popup("are-you-a-robot"), ["robot"]);
  assert.match(state.robot!, /straight line/);
  assert.equal(state.at, 0);
});

test("typing the word is the only way to delete, and capitals count", () => {
  const game = popup("delete-a-drawing");
  assert.equal(confirmMatches("DELETE", "delete"), false);
  assert.equal(confirmMatches("DELETE", " DELETE "), true);
  const lower = playPopup(game, [
    { open: "Old doodle" },
    { type: "delete" },
    "confirm",
  ]);
  assert.deepEqual(lower.gone, []);
  assert.match(lower.said, /just as it is written/);
  const cancelled = playPopup(game, [{ open: "Old doodle" }, "cancel"]);
  assert.equal(cancelled.open, false);
  assert.deepEqual(cancelled.gone, []);
});

test("deleting the wrong thing can't be put right without starting again", () => {
  const game = popup("delete-a-drawing");
  const wrong = playPopup(game, [
    { open: "My best dragon" },
    { type: "DELETE" },
    "confirm",
  ]);
  assert.equal(wrong.done, false);
  assert.match(wrong.said, /gone for good/);
  const after = popupChange(game, wrong, { open: "Old doodle" });
  assert.equal(after, wrong);
  assert.deepEqual(popupChange(game, wrong, "again"), popupStart(game));
});

test("OK does nothing until it has waited, and the warning has to be read", () => {
  const game = popup("read-before-ok");
  assert.equal(game.kind, "wait-button");
  const early = playPopup(game, ["open", "tick", "tick", "confirm"]);
  assert.equal(early.agreed, false);
  assert.equal(early.open, true);
  const waited = playPopup(game, [
    "open",
    ...Array.from({ length: 5 }, () => "tick" as const),
    "confirm",
  ]);
  assert.equal(waited.agreed, true);
  const wrong = popupChange(game, waited, { pick: 0 });
  assert.equal(wrong.done, false);
  assert.equal(wrong.agreed, false);
  assert.equal(popupChange(game, waited, { pick: 1 }).done, true);
});

test("a trick button counts as a slip, and the way out goes on", () => {
  const game = popup("spot-the-trick");
  const slipped = playPopup(game, [{ pick: 0 }]);
  assert.equal(slipped.slips, 1);
  assert.equal(slipped.at, 0);
  const out = popupChange(game, slipped, { pick: 1 });
  assert.equal(out.at, 1);
  assert.equal(out.done, false);
});

test("a page shows its CSS only when CSS is on", () => {
  const game = page("my-first-page");
  const on = pageShown(pageStart(game));
  assert.equal(on.body.background, "lightyellow");
  assert.equal(on.parts[0]!.style.color, "purple");
  const off = pageShown(playPage(game, [{ turn: "css", on: false }]));
  assert.deepEqual(off.body, {});
  assert.deepEqual(off.parts[0]!.style, {});
});

test("a press runs the script, unless JavaScript is off", () => {
  const game = page("my-first-page");
  assert.equal(
    pageShown(playPage(game, ["press"])).parts[0]!.text,
    "You pressed the button!",
  );
  assert.equal(
    pageShown(playPage(game, [{ turn: "js", on: false }, "press"])).parts[0]!
      .text,
    "Hello!",
  );
  // Changing the page loads it again.
  const edited = playPage(game, [
    "press",
    { edit: "html", at: 1, change: { text: "New words" } },
  ]);
  assert.equal(pageShown(edited).parts[0]!.text, "Hello!");
  const counter = page("press-counter");
  const three = playPage(counter, ["press", "press", "press"]);
  assert.equal(three.count, 3);
  assert.equal(pageShown(three).parts[1]!.text, "Presses: 3");
});

test("what is typed into a page stays words, and styles stay in their lists", () => {
  const game = page("my-first-page");
  const nasty = '<script>alert(1)</script><img onerror="x">';
  const state = playPage(game, [
    { edit: "html", at: 0, change: { text: nasty } },
    { edit: "css", rule: 0, at: 0, value: "url(https://evil.example/x.png)" },
    { edit: "js", at: 0, change: { text: nasty } },
    { edit: "html", at: 1, change: { tag: "script" as "p" } },
  ]);
  assert.equal(state.html[0]!.text, nasty.slice(0, 60));
  assert.equal(state.html[1]!.tag, "p");
  assert.equal(pageShown(state).body.background, "lightyellow");
  const source = pageSource(state);
  assert.doesNotMatch(source.html, /<script/);
  assert.match(source.html, /&lt;script>/);
  assert.match(source.js, /textContent = "<script>/);
  // A value from somewhere else is never shown, even if a game holds it.
  const odd = {
    ...game,
    css: [{ on: "body", set: [{ style: "background", value: "url(x)" }] }],
  } as PageGame;
  assert.deepEqual(pageShown(pageStart(odd)).body, {});
  assert.equal(pageProblems(odd).length, 1);
});

test("a locked page changes only by its switches", () => {
  const game = { ...page("my-first-page"), locked: true };
  const state = playPage(game, [
    { edit: "html", at: 0, change: { text: "Changed" } },
    { turn: "css", on: false },
  ]);
  assert.equal(state.html[0]!.text, "Hello!");
  assert.equal(state.cssOn, false);
});

test("a page's goals are checked one by one", () => {
  const game = page("make-it-yours");
  assert.deepEqual(pageGoals(game, pageStart(game)), [
    false,
    false,
    false,
    false,
  ]);
  const some = playPage(game, [
    { edit: "html", at: 0, change: { tag: "h1", text: " all  about CATS " } },
  ]);
  assert.deepEqual(pageGoals(game, some), [true, true, false, false]);
  assert.match(pageSource(some).html, /^<h1> all {2}about CATS <\/h1>/);
});

test("a search reads key words, quotes and a minus", () => {
  assert.deepEqual(readQuery("How many legs does a spider have?"), {
    words: ["leg", "spider"],
    phrases: [],
    without: [],
  });
  assert.deepEqual(readQuery('"Five Little Ducks" song -monkeys'), {
    words: ["song"],
    phrases: ["five little ducks"],
    without: ["monkey"],
  });
});

test("an ad comes first, then the page with the words in its title", () => {
  const game = search("spider-legs");
  const found = searchResults(game.pages, "spider legs");
  assert.equal(found[0]!.page.id, "toy-spiders");
  assert.equal(found[1]!.page.id, "spiders");
  assert.ok(found.some((each) => each.page.id === "spider-or-insect"));
  assert.ok(!found.some((each) => each.page.id === "crabs" && each.score > 2));
  assert.deepEqual(searchResults(game.pages, "the of and"), []);
  assert.deepEqual(searchResults(game.pages, "zebra"), []);
  const minus = searchResults(game.pages, "spider -rubber");
  assert.ok(!minus.some((each) => each.page.id === "toy-spiders"));
  const hits = found[1]!.snippet.filter((piece) => piece.hit);
  assert.ok(hits.some((piece) => piece.text === "spider"));
});

test("words in quotes find only the page that has them just so", () => {
  const game = search("exact-words");
  const loose = searchResults(game.pages, "five little ducks");
  assert.ok(loose.length >= 3);
  const exact = searchResults(game.pages, '"five little ducks"');
  assert.deepEqual(
    exact.map((each) => each.page.id),
    ["five-ducks"],
  );
});

test("a right answer counts only from a page that was opened", () => {
  const game = search("spider-legs");
  const guess = playSearch(game, [{ pick: 1 }]);
  assert.equal(searchDone(game, guess), false);
  assert.match(searchSays(game, guess)!.words, /was it a guess/);
  // The ad doesn't say.
  const ad = playSearch(game, [
    { type: "spider" },
    "search",
    { open: "toy-spiders" },
    { pick: 1 },
  ]);
  assert.equal(searchDone(game, ad), false);
  // A page that isn't in the results can't be opened.
  const hidden = playSearch(game, [
    { type: "crab" },
    "search",
    { open: "spiders" },
  ]);
  assert.equal(hidden.open, null);
  const wrong = playSearch(game, [
    { type: "spider" },
    "search",
    { open: "spiders" },
    { pick: 2 },
  ]);
  assert.equal(searchSays(game, wrong)!.good, false);
});

test("a search that needs quotes says so", () => {
  const game = search("exact-words");
  const plain = playSearch(game, [
    { type: "five little ducks" },
    "search",
    { open: "five-ducks" },
    { pick: 1 },
  ]);
  assert.equal(searchDone(game, plain), false);
  assert.match(searchSays(game, plain)!.words, /quotes/);
});

test("a search that needs two pages wants a second one", () => {
  const game: SearchGame = { ...search("spider-legs"), need: { pages: 2 } };
  assert.deepEqual(searchProblems(game), []);
  const one = playSearch(game, [
    { type: "spider" },
    "search",
    { open: "spiders" },
    { pick: 1 },
  ]);
  assert.match(searchSays(game, one)!.words, /second page/);
  assert.equal(searchDone(game, playSearch(game, searchAnswer(game))), true);
});

test("a made-up site has to look made up", () => {
  const game = search("spider-legs");
  const real: SearchGame = {
    ...game,
    pages: [{ ...game.pages[0]!, site: "toys.com" }, ...game.pages.slice(1)],
  };
  assert.match(searchProblems(real)[0]!, /could be a real site/);
});
