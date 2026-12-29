// A pretend search: a search page over a handful of made-up web pages. The
// student types words, reads the results, opens a page and answers a
// question from what it says. Nothing here goes on the internet.
//
// Pure: the rules only. The search page is drawn by ../search.

import type { GameCard } from "./popup";

/** One made-up web page. */
export type SearchPage = {
  /** Its own key, in lower case with dashes. */
  id: string;
  /** Its site's address, with no "https://": `farm-facts.example`. */
  site: string;
  title: string;
  /** Its paragraphs. */
  words: readonly string[];
  /** Somebody paid for it to be first. It is marked "Ad". */
  ad?: boolean;
  /** Who wrote it, if the page says. */
  by?: string;
  /** When it was written, if the page says: "March 2024". */
  when?: string;
};

export type SearchGame = GameCard & {
  pages: readonly SearchPage[];
  /** The question to answer from a page. */
  ask: string;
  answers: readonly string[];
  /** Which answer is right, counted from 0. */
  right: number;
  /** The pages that give the right answer, by id. */
  from: readonly string[];
  need?: {
    /** A search has to have words in quotes. */
    quotes?: boolean;
    /** How many of the pages in `from` have to be opened: 1, unless given. */
    pages?: number;
  };
};

/** What was typed, taken apart. */
export type SearchQuery = {
  /** Key words. A page with more of them comes higher. */
  words: string[];
  /** Words in quotes: a page has to have them just so. */
  phrases: string[];
  /** Words after a minus: a page with one of them is left out. */
  without: string[];
};

/** Small words that say nothing about what is looked for. */
const SMALL_WORDS = new Set(
  "a an and are as at be by can do does for from has have how i in is it its many much my of on or that the their there these they this to was were what when where which who why will with you your".split(
    " ",
  ),
);

/** A word as it is compared: lower case, with no "s" on the end. */
function stem(word: string) {
  const lower = word.toLowerCase();
  return lower.length > 3 && lower.endsWith("s") && !lower.endsWith("ss")
    ? lower.slice(0, -1)
    : lower;
}

/** The words in some text, in order. */
function wordsIn(text: string) {
  return text.toLowerCase().match(/[a-z0-9]+/g) ?? [];
}

/** Text with one space between its words and nothing else: for a phrase. */
function flat(text: string) {
  return ` ${wordsIn(text).join(" ")} `;
}

/** Takes what was typed apart: key words, "words in quotes" and -words. */
export function readQuery(typed: string): SearchQuery {
  const phrases: string[] = [];
  const rest = typed.replace(/["“”]([^"“”]*)["“”]/g, (_, phrase: string) => {
    if (wordsIn(phrase).length > 0) phrases.push(wordsIn(phrase).join(" "));
    return " ";
  });
  const words: string[] = [];
  const without: string[] = [];
  for (const piece of rest.split(/\s+/)) {
    const minus = /^[-−–]/.test(piece);
    for (const word of wordsIn(piece)) {
      if (minus) without.push(stem(word));
      else if (!SMALL_WORDS.has(word) && !words.includes(stem(word)))
        words.push(stem(word));
    }
  }
  return { words, phrases, without };
}

/** A piece of a result's sample of the page. `hit` is a word looked for. */
export type SnippetPiece = { text: string; hit: boolean };

export type SearchResult = {
  page: SearchPage;
  score: number;
  /** A sentence of the page, with the words that were looked for marked. */
  snippet: SnippetPiece[];
};

const SNIPPET_LENGTH = 150;

function snippetOf(page: SearchPage, query: SearchQuery): SnippetPiece[] {
  const looked = new Set([
    ...query.words,
    ...query.phrases.flatMap((phrase) => phrase.split(" ").map(stem)),
  ]);
  const sentences = page.words.flatMap(
    (paragraph) => paragraph.match(/[^.!?]+[.!?]*/g) ?? [],
  );
  const best =
    sentences.find((sentence) =>
      wordsIn(sentence).some((word) => looked.has(stem(word))),
    ) ??
    sentences[0] ??
    "";
  let text = best.trim();
  if (text.length > SNIPPET_LENGTH)
    text = `${text.slice(0, SNIPPET_LENGTH).replace(/\s+\S*$/, "")}…`;
  return (text.match(/[a-zA-Z0-9]+|[^a-zA-Z0-9]+/g) ?? []).map((piece) => ({
    text: piece,
    hit: looked.has(stem(piece)),
  }));
}

/** The most results a search shows. */
export const MOST_RESULTS = 8;

/**
 * The pages that match what was typed, best first. A word in a title counts
 * for more than one in the page. An ad that matches at all goes first.
 */
export function searchResults(
  pages: readonly SearchPage[],
  typed: string,
): SearchResult[] {
  const query = readQuery(typed);
  if (query.words.length === 0 && query.phrases.length === 0) return [];
  const found: SearchResult[] = [];
  for (const page of pages) {
    const title = wordsIn(page.title).map(stem);
    const body = page.words.flatMap(wordsIn).map(stem);
    const all = [title, body].flat();
    if (query.without.some((word) => all.includes(word))) continue;
    const text = flat(`${page.title}. ${page.words.join(" ")}`);
    if (!query.phrases.every((phrase) => text.includes(` ${phrase} `)))
      continue;
    const score =
      query.phrases.length * 4 +
      query.words.reduce(
        (sum, word) =>
          sum + (title.includes(word) ? 3 : 0) + (body.includes(word) ? 1 : 0),
        0,
      );
    if (score > 0) found.push({ page, score, snippet: snippetOf(page, query) });
  }
  return found
    .map((result, order) => ({ result, order }))
    .sort(
      (a, b) =>
        Number(b.result.page.ad ?? false) - Number(a.result.page.ad ?? false) ||
        b.result.score - a.result.score ||
        a.order - b.order,
    )
    .slice(0, MOST_RESULTS)
    .map(({ result }) => result);
}

export type SearchState = {
  /** What is in the search box. */
  typed: string;
  /** What was last searched for. Nothing, before the first search. */
  asked: string | null;
  /** The page that is open, by id. */
  open: string | null;
  /** Every page opened so far. */
  opened: readonly string[];
  /** A search has had words in quotes. */
  quoted: boolean;
  /** The answer picked. */
  picked: number | null;
};

export type SearchAction =
  | { type: string }
  /** Searches for what is in the box. */
  | "search"
  /** Opens one of the results. */
  | { open: string }
  /** Goes back from a page to the results. */
  | "back"
  | { pick: number }
  | "again";

export const SEARCH_START: SearchState = {
  typed: "",
  asked: null,
  open: null,
  opened: [],
  quoted: false,
  picked: null,
};

/** The results that are showing. */
export function searchShown(game: SearchGame, state: SearchState) {
  return state.asked === null ? [] : searchResults(game.pages, state.asked);
}

/** The search after one press or one word typed. */
export function searchChange(
  game: SearchGame,
  state: SearchState,
  action: SearchAction,
): SearchState {
  if (action === "again") return SEARCH_START;
  if (action === "back") return { ...state, open: null };
  if (action === "search") {
    const typed = state.typed.trim();
    if (typed === "") return state;
    return {
      ...state,
      asked: typed,
      open: null,
      quoted: state.quoted || readQuery(typed).phrases.length > 0,
    };
  }
  if ("type" in action) return { ...state, typed: action.type.slice(0, 80) };
  if ("pick" in action)
    return game.answers[action.pick] === undefined
      ? state
      : { ...state, picked: action.pick };
  // Only a page in the results can be opened.
  if (!searchShown(game, state).some((each) => each.page.id === action.open))
    return state;
  return {
    ...state,
    open: action.open,
    opened: state.opened.includes(action.open)
      ? state.opened
      : [...state.opened, action.open],
  };
}

/** How many pages that give the answer have to be opened. */
function pagesNeeded(game: SearchGame) {
  return Math.max(1, game.need?.pages ?? 1);
}

function pagesRead(game: SearchGame, state: SearchState) {
  return state.opened.filter((id) => game.from.includes(id)).length;
}

/** The right answer is picked, from a page that gives it. */
export function searchDone(game: SearchGame, state: SearchState) {
  return (
    state.picked === game.right &&
    pagesRead(game, state) >= pagesNeeded(game) &&
    (!game.need?.quotes || state.quoted)
  );
}

/** What to say about the answer picked. Nothing, before one is. */
export function searchSays(game: SearchGame, state: SearchState) {
  if (state.picked === null) return null;
  if (state.picked !== game.right)
    return {
      good: false,
      words: "Not yet. Find a page that tells you, and read it.",
    };
  if (game.need?.quotes && !state.quoted)
    return {
      good: false,
      words: 'That is right, but search for it with quotes first: "like this".',
    };
  const read = pagesRead(game, state);
  if (read >= pagesNeeded(game))
    return { good: true, words: "Yes! That is what the page says." };
  return {
    good: false,
    words:
      read === 0
        ? "That is right, but was it a guess? Open a page that says so."
        : "That is right. Now find a second page that says the same.",
  };
}

/** Searches and presses that reach the game's goal, from its start. */
export function searchAnswer(game: SearchGame): SearchAction[] {
  const pages = game.from
    .slice(0, pagesNeeded(game))
    .map((id) => game.pages.find((page) => page.id === id))
    .filter((page) => page !== undefined);
  return [
    ...pages.flatMap((page): SearchAction[] => [
      { type: `"${page.title}"` },
      "search",
      { open: page.id },
      "back",
    ]),
    { pick: game.right },
  ];
}

/** What is wrong with a game someone wrote, in sentences. None if it is fine. */
export function searchProblems(game: SearchGame): string[] {
  const problems: string[] = [];
  const ids = game.pages.map((page) => page.id);
  if (new Set(ids).size !== ids.length)
    problems.push("Two pages have the same id.");
  if (game.answers[game.right] === undefined)
    problems.push("The right answer is not one of the answers.");
  for (const id of game.from)
    if (!ids.includes(id)) problems.push(`There is no page called "${id}".`);
  if (game.from.length < pagesNeeded(game))
    problems.push("Fewer pages give the answer than have to be opened.");
  for (const page of game.pages)
    if (!page.site.endsWith(".example"))
      problems.push(`${page.site} could be a real site. End it with .example.`);
  if (problems.length === 0) {
    const end = searchAnswer(game).reduce(
      (state, action) => searchChange(game, state, action),
      SEARCH_START,
    );
    if (!searchDone(game, end))
      problems.push(
        "A page that gives the answer can't be found by its title.",
      );
  }
  return problems;
}
