// The web page maker: a small page, with the HTML, CSS and JavaScript it is
// made of. The student changes a tag, a word, a color or what a press does,
// and the page changes.
//
// The page is kept as plain data, never as text that is read back. What a
// student types is only ever shown as words: nothing typed is run, and no
// style can be given a value that isn't in the lists here.
//
// Pure: the rules only. The page is drawn by ../page.

import type { GameCard } from "./popup";

export const PAGE_TAGS = ["h1", "h2", "p", "button", "a", "img"] as const;
export type PageTag = (typeof PAGE_TAGS)[number];

/** What each tag is, in plain words. */
export const PAGE_TAG_NAMES: Record<PageTag, string> = {
  h1: "Big heading",
  h2: "Small heading",
  p: "Paragraph",
  button: "Button",
  a: "Link",
  img: "Picture",
};

/** The pictures a pretend page can show. Each is drawn in code. */
export const PAGE_PICTURES = ["star", "sun", "tree", "heart"] as const;
export type PagePicture = (typeof PAGE_PICTURES)[number];

/** Colors by the names CSS has for them. */
export const PAGE_COLORS = [
  "black",
  "white",
  "gray",
  "red",
  "orange",
  "gold",
  "green",
  "blue",
  "purple",
  "pink",
  "navy",
  "lightblue",
  "lightyellow",
  "lightgreen",
] as const;

/** Every style a pretend page can have, with the values it can take. */
export const PAGE_STYLES = {
  color: PAGE_COLORS,
  background: PAGE_COLORS,
  "font-size": ["16px", "24px", "32px", "48px"],
  "text-align": ["left", "center", "right"],
  "font-family": ["sans-serif", "serif", "monospace", "cursive"],
} as const satisfies Record<string, readonly string[]>;
export type PageStyle = keyof typeof PAGE_STYLES;

/** What a CSS rule can be for: the whole page, or every part with a tag. */
export type PageSelector = "body" | PageTag;

/** One part of the page: a line of its HTML. */
export type PageLine = {
  tag: PageTag;
  /** The words between the tags. For a picture, the words that describe it. */
  text: string;
  /** A picture's file, by name. */
  picture?: PagePicture;
  /** Where a link says it goes. A pretend link goes nowhere. */
  href?: string;
};

export type PageRule = {
  on: PageSelector;
  set: readonly { style: PageStyle; value: string }[];
};

/** How much a counting script can add at each press. */
export const PAGE_STEPS = [1, 2, 5, 10] as const;

/** One line of what happens when the page's button is pressed. */
export type PageAct =
  | {
      /** Changes the words of the first part with this tag. */
      act: "say";
      on: PageTag;
      text: string;
    }
  | {
      /** Changes a color. */
      act: "paint";
      on: PageSelector;
      style: "color" | "background";
      value: string;
    }
  | {
      /** Adds to a count, and shows it in the first part with this tag. */
      act: "count";
      on: PageTag;
      by: number;
      /** The words before the number: "Clicks: ". */
      label: string;
    };

export type PageGoal =
  | {
      /** The first part with this tag shows these words. */
      goal: "says";
      tag: PageTag;
      text: string;
    }
  | {
      /** The line at this place, counted from 0, has this tag. */
      goal: "tag";
      at: number;
      tag: PageTag;
    }
  | {
      /** The page shows this style. CSS has to be on. */
      goal: "style";
      on: PageSelector;
      style: PageStyle;
      value: string;
    }
  | {
      /** The script has counted this high. */
      goal: "count";
      reaches: number;
    }
  | {
      /** The CSS or the JavaScript is switched on, or off. */
      goal: "switch";
      what: "css" | "js";
      on: boolean;
    };

export type PageGame = GameCard & {
  /** The pretend page's address, with no "https://": `my-page.example`. */
  site: string;
  html: readonly PageLine[];
  css: readonly PageRule[];
  /** What a press on the page's button does. None is a page with no script. */
  js: readonly PageAct[];
  /** Nothing can be changed: only the switches work. */
  locked?: boolean;
  /** What the page has to show. None is free play. */
  goals?: readonly PageGoal[];
};

export type PageState = {
  html: readonly PageLine[];
  css: readonly PageRule[];
  js: readonly PageAct[];
  cssOn: boolean;
  jsOn: boolean;
  /** What the script has done since the page loaded. */
  count: number;
  presses: number;
  says: Partial<Record<PageTag, string>>;
  paints: readonly Extract<PageAct, { act: "paint" }>[];
};

export type PageAction =
  | { edit: "html"; at: number; change: Partial<PageLine> }
  | { edit: "css"; rule: number; at: number; value: string }
  | {
      edit: "js";
      at: number;
      change: { text?: string; value?: string; by?: number; label?: string };
    }
  | { turn: "css" | "js"; on: boolean }
  /** A press on the page's button. */
  | "press"
  /** Loads the page again: what the script did is forgotten. */
  | "reload"
  | "again";

/** The longest a line's words can be. */
export const PAGE_TEXT_MAX = 60;

const LOADED = { count: 0, presses: 0, says: {}, paints: [] } as const;

export function pageStart(game: PageGame): PageState {
  return {
    html: game.html,
    css: game.css,
    js: game.js,
    cssOn: true,
    jsOn: true,
    ...LOADED,
  };
}

function oneOf<T extends string>(
  list: readonly T[],
  value: unknown,
): value is T {
  return (
    typeof value === "string" && (list as readonly string[]).includes(value)
  );
}

/** Words as they are kept: one line, and not too long. */
function tidy(text: string) {
  return text.replace(/[\r\n]+/g, " ").slice(0, PAGE_TEXT_MAX);
}

function editLine(line: PageLine, change: Partial<PageLine>): PageLine {
  const tag = oneOf(PAGE_TAGS, change.tag) ? change.tag : line.tag;
  const next: PageLine = {
    tag,
    text: typeof change.text === "string" ? tidy(change.text) : line.text,
  };
  // A picture keeps a file, a link keeps somewhere to go, and nothing else
  // has either.
  if (tag === "img")
    next.picture = oneOf(PAGE_PICTURES, change.picture)
      ? change.picture
      : (line.picture ?? PAGE_PICTURES[0]);
  if (tag === "a") next.href = line.href ?? "https://chickens.example";
  return next;
}

function editAct(
  act: PageAct,
  change: { text?: string; value?: string; by?: number; label?: string },
): PageAct {
  if (act.act === "say")
    return typeof change.text === "string"
      ? { ...act, text: tidy(change.text) }
      : act;
  if (act.act === "paint")
    return oneOf(PAGE_COLORS, change.value)
      ? { ...act, value: change.value }
      : act;
  return {
    ...act,
    by: (PAGE_STEPS as readonly number[]).includes(change.by ?? NaN)
      ? change.by!
      : act.by,
    label: typeof change.label === "string" ? tidy(change.label) : act.label,
  };
}

/** The page after one change, one switch or one press. */
export function pageChange(
  game: PageGame,
  state: PageState,
  action: PageAction,
): PageState {
  if (action === "again") return pageStart(game);
  if (action === "reload") return { ...state, ...LOADED };
  if (action === "press") {
    // With no button there is nothing to press, and with JavaScript off a
    // press does nothing.
    if (!state.jsOn || !state.html.some((line) => line.tag === "button"))
      return state;
    let { count } = state;
    const says = { ...state.says };
    let paints = state.paints;
    for (const act of state.js) {
      if (act.act === "say") says[act.on] = act.text;
      else if (act.act === "paint")
        // The newest color of a thing takes the place of its last one.
        paints = [
          ...paints.filter(
            (each) => each.on !== act.on || each.style !== act.style,
          ),
          act,
        ];
      else {
        count += act.by;
        says[act.on] = `${act.label}${count}`;
      }
    }
    return { ...state, count, says, paints, presses: state.presses + 1 };
  }
  if ("turn" in action)
    return action.turn === "css"
      ? { ...state, cssOn: action.on }
      : // Switched off, the page forgets what its script did.
        { ...state, jsOn: action.on, ...(action.on ? {} : LOADED) };
  if (game.locked) return state;
  // The page loads again after any change to what it is made of.
  if (action.edit === "html") {
    if (!state.html[action.at]) return state;
    return {
      ...state,
      ...LOADED,
      html: state.html.map((line, at) =>
        at === action.at ? editLine(line, action.change) : line,
      ),
    };
  }
  if (action.edit === "css") {
    const set = state.css[action.rule]?.set[action.at];
    if (!set || !oneOf(PAGE_STYLES[set.style], action.value)) return state;
    return {
      ...state,
      ...LOADED,
      css: state.css.map((rule, at) =>
        at === action.rule
          ? {
              ...rule,
              set: rule.set.map((each, place) =>
                place === action.at ? { ...each, value: action.value } : each,
              ),
            }
          : rule,
      ),
    };
  }
  if (!state.js[action.at]) return state;
  return {
    ...state,
    ...LOADED,
    js: state.js.map((act, at) =>
      at === action.at ? editAct(act, action.change) : act,
    ),
  };
}

/** A part of the page as the pretend browser draws it. */
export type ShownPart = {
  tag: PageTag;
  text: string;
  picture?: PagePicture;
  href?: string;
  style: Partial<Record<PageStyle, string>>;
};

/** What the pretend browser draws: the page's own styles, and each part. */
export type ShownPage = {
  body: Partial<Record<PageStyle, string>>;
  parts: ShownPart[];
};

/** The styles for the page or for a tag. Only values from the lists count. */
function stylesFor(state: PageState, on: PageSelector) {
  const style: Partial<Record<PageStyle, string>> = {};
  if (state.cssOn)
    for (const rule of state.css)
      if (rule.on === on)
        for (const each of rule.set)
          if (oneOf(PAGE_STYLES[each.style] ?? [], each.value))
            style[each.style] = each.value;
  // A script's own colors are set on the part itself, so they show even with
  // the CSS switched off.
  for (const paint of state.paints)
    if (paint.on === on && oneOf(PAGE_COLORS, paint.value))
      style[paint.style] = paint.value;
  return style;
}

/** The page as it shows now, after its CSS and whatever its script has done. */
export function pageShown(state: PageState): ShownPage {
  const said = new Set<PageTag>();
  return {
    body: stylesFor(state, "body"),
    parts: state.html.map((line) => {
      // A script changes the first part with a tag, as querySelector does.
      const first = !said.has(line.tag);
      said.add(line.tag);
      const says = first ? state.says[line.tag] : undefined;
      return {
        tag: line.tag,
        text: says ?? line.text,
        picture: line.tag === "img" ? (line.picture ?? "star") : undefined,
        href: line.tag === "a" ? line.href : undefined,
        style: stylesFor(state, line.tag),
      };
    }),
  };
}

/** Words as they are compared: capitals and extra spaces don't count. */
function loose(text: string) {
  return text.trim().replace(/\s+/g, " ").toLowerCase();
}

/** Whether each goal is reached, in the order the game gives them. */
export function pageGoals(game: PageGame, state: PageState): boolean[] {
  const shown = pageShown(state);
  return (game.goals ?? []).map((goal) => {
    switch (goal.goal) {
      case "says": {
        const part = shown.parts.find((each) => each.tag === goal.tag);
        return part !== undefined && loose(part.text) === loose(goal.text);
      }
      case "tag":
        return state.html[goal.at]?.tag === goal.tag;
      case "style": {
        const style =
          goal.on === "body"
            ? shown.body
            : shown.parts.find((each) => each.tag === goal.on)?.style;
        return style?.[goal.style] === goal.value;
      }
      case "count":
        return state.count >= goal.reaches;
      case "switch":
        return (goal.what === "css" ? state.cssOn : state.jsOn) === goal.on;
    }
  });
}

/** Every goal is reached. Free play has none, and is never done. */
export function pageDone(game: PageGame, state: PageState) {
  const goals = pageGoals(game, state);
  return goals.length > 0 && goals.every(Boolean);
}

/** A goal in a child's words, for the list beside the page. */
export function pageGoalWords(goal: PageGoal): string {
  const what = (on: PageSelector) =>
    on === "body" ? "The page" : `The ${PAGE_TAG_NAMES[on].toLowerCase()}`;
  switch (goal.goal) {
    case "says":
      return `${what(goal.tag)} says "${goal.text}"`;
    case "tag":
      return `Line ${goal.at + 1} is a ${PAGE_TAG_NAMES[goal.tag].toLowerCase()} (${goal.tag})`;
    case "style":
      return `${what(goal.on)} has ${goal.style}: ${goal.value}`;
    case "count":
      return `The page has counted to ${goal.reaches}`;
    case "switch":
      return `${goal.what === "css" ? "CSS" : "JavaScript"} is ${goal.on ? "on" : "off"}`;
  }
}

/** Changes and presses that reach every goal, from the game's start. */
export function pageAnswer(game: PageGame): PageAction[] {
  const edits: PageAction[] = [];
  const turns: PageAction[] = [];
  let presses = 0;
  for (const goal of game.goals ?? []) {
    if (goal.goal === "tag") {
      // Tags first: another goal may be about the line they make.
      edits.unshift({ edit: "html", at: goal.at, change: { tag: goal.tag } });
    } else if (goal.goal === "style") {
      const rule = game.css.findIndex((each) => each.on === goal.on);
      const at = game.css[rule]?.set.findIndex(
        (each) => each.style === goal.style,
      );
      if (at !== undefined && at >= 0)
        edits.push({ edit: "css", rule, at, value: goal.value });
      turns.push({ turn: "css", on: true });
    } else if (goal.goal === "switch") {
      turns.push({ turn: goal.what, on: goal.on });
    } else if (goal.goal === "count") {
      const by = game.js.find((act) => act.act === "count")?.by ?? 1;
      presses = Math.max(presses, Math.ceil(goal.reaches / by));
    } else {
      // The script says it, if there is a line that can. If not, the HTML does.
      const act = game.js.findIndex(
        (each) => each.act === "say" && each.on === goal.tag,
      );
      if (act >= 0) {
        edits.push({ edit: "js", at: act, change: { text: goal.text } });
        presses = Math.max(presses, 1);
      } else {
        // A line may only get its tag from another goal.
        const tags = game.html.map((line, at) => {
          const made = (game.goals ?? []).find(
            (each) => each.goal === "tag" && each.at === at,
          );
          return made?.goal === "tag" ? made.tag : line.tag;
        });
        edits.push({
          edit: "html",
          at: tags.indexOf(goal.tag),
          change: { text: goal.text },
        });
      }
    }
  }
  return [
    ...edits,
    ...turns,
    ...Array.from({ length: presses }, () => "press" as const),
  ];
}

/** What a script calls the first part with a tag. */
function find(on: PageSelector) {
  return on === "body" ? "document.body" : `document.querySelector("${on}")`;
}

/** The words of a line of script, as JavaScript writes them in quotes. */
function quoted(text: string) {
  return JSON.stringify(text);
}

/**
 * The page as real HTML, CSS and JavaScript: what you would type in three
 * files to make it. Words are written so that a "<" in them stays a "<".
 */
export function pageSource(state: Pick<PageState, "html" | "css" | "js">) {
  const safe = (text: string) =>
    text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
  const html = state.html
    .map((line) =>
      line.tag === "img"
        ? `<img src="${line.picture ?? "star"}.png" alt="${safe(line.text)}">`
        : line.tag === "a"
          ? `<a href="${safe(line.href ?? "")}">${safe(line.text)}</a>`
          : `<${line.tag}>${safe(line.text)}</${line.tag}>`,
    )
    .join("\n");
  const css = state.css
    .map(
      (rule) =>
        `${rule.on} {\n${rule.set
          .map((each) => `  ${each.style}: ${each.value};`)
          .join("\n")}\n}`,
    )
    .join("\n\n");
  const lines = state.js.flatMap((act) =>
    act.act === "say"
      ? [`${find(act.on)}.textContent = ${quoted(act.text)};`]
      : act.act === "paint"
        ? [`${find(act.on)}.style.${act.style} = ${quoted(act.value)};`]
        : [
            `count = count + ${act.by};`,
            `${find(act.on)}.textContent = ${quoted(act.label)} + count;`,
          ],
  );
  const js =
    lines.length === 0
      ? ""
      : [
          ...(state.js.some((act) => act.act === "count")
            ? ["let count = 0;", ""]
            : []),
          `${find("button")}.onclick = () => {`,
          ...lines.map((line) => `  ${line}`),
          "};",
        ].join("\n");
  return { html, css, js };
}

/** What is wrong with a game someone wrote, in sentences. None if it is fine. */
export function pageProblems(game: PageGame): string[] {
  const problems: string[] = [];
  if (game.html.length === 0) problems.push("The page has no HTML.");
  if (game.html.length > 8) problems.push("A page has at most 8 lines.");
  for (const line of game.html)
    if (!oneOf(PAGE_TAGS, line.tag))
      problems.push(`"${String(line.tag)}" is not a tag the page maker has.`);
  for (const rule of game.css)
    for (const each of rule.set)
      if (!oneOf(PAGE_STYLES[each.style] ?? [], each.value))
        problems.push(`"${each.style}: ${each.value}" is not in the lists.`);
  if (game.js.length > 0 && !game.html.some((line) => line.tag === "button"))
    problems.push("The script needs a button to press.");
  if (game.locked && (game.goals ?? []).some((goal) => goal.goal !== "switch"))
    problems.push("A locked page can only ask for a switch.");
  if ((game.goals ?? []).length > 0) {
    const end = pageAnswer(game).reduce(
      (state, action) => pageChange(game, state, action),
      pageStart(game),
    );
    if (pageDone(game, pageStart(game)))
      problems.push("Every goal is reached before anything is changed.");
    if (!pageDone(game, end)) problems.push("The goals can't all be reached.");
  }
  return problems;
}
