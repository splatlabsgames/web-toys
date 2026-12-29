# @splatlabsgames/web-toys

Three toys about the web, for your own web page. Each one lets a child try
something they have met online, somewhere it can do no harm.

- **Pretend pop-ups.** A robot check (a captcha), a box you type DELETE into,
  an OK button that waits five seconds, and pop-ups made to trick you. A
  **Why?** button says what each one is for.
- **Web page maker.** A small page over the HTML, CSS and JavaScript it is
  made of. Change a tag, a word or a color and the page changes. Switch the
  CSS off and see what is left.
- **Pretend search.** A search page over a handful of made-up web pages. The
  first result is an ad. Words in quotes are found just so.

Nothing in them is a real site, and nothing goes on the internet. They were
made for kids at [Splat Labs](https://splatlabs.games), and work with a mouse,
a finger or only a keyboard.

> **Early days.** While the version starts with `0.`, any release may change
> the API.

## Install

```sh
npm install @splatlabsgames/web-toys @splatlabsgames/ui
```

It needs React 19 or newer. [`ui`](https://www.npmjs.com/package/@splatlabsgames/ui)
is the title bar, the buttons and the colors. Load both stylesheets once,
wherever your app loads its CSS:

```ts
import "@splatlabsgames/ui/styles.css";
import "@splatlabsgames/web-toys/styles.css";
```

## Quick start

Each `tsx` block in this README is a whole file. The tests run them all.

```tsx
import { POPUP_EXAMPLES, PretendPopups } from "@splatlabsgames/web-toys";

export default function RobotCheck() {
  return (
    <PretendPopups
      game={POPUP_EXAMPLES[0]!}
      onPass={() => console.log("Every check is passed.")}
    />
  );
}
```

A toy is as wide as the room you give it, up to two thirds of a wide page.
Every toy takes the same three things from its page:

| Prop     | What it is                                                          |
| -------- | ------------------------------------------------------------------- |
| `onUse`  | Called once, the first time the toy is used.                        |
| `onPass` | Called when its goal is reached. Free play has no goal.             |
| `frame`  | For the box round it: your logo, your own buttons, or a class name. |

## The toys

| Toy             | Import from                       | Its games         |
| --------------- | --------------------------------- | ----------------- |
| `PretendPopups` | `@splatlabsgames/web-toys/popup`  | `POPUP_EXAMPLES`  |
| `WebPageMaker`  | `@splatlabsgames/web-toys/page`   | `PAGE_EXAMPLES`   |
| `PretendSearch` | `@splatlabsgames/web-toys/search` | `SEARCH_EXAMPLES` |

All three, and everything below, also come from `@splatlabsgames/web-toys`
itself. To see them, get [the code](https://github.com/splatlabsgames/web-toys),
run `pnpm install`, then `pnpm example`.

## A game of your own

A game is plain data, so you can write your own. Every prop and every part of
a game is described in the TypeScript types, so your editor shows it.

### A pop-up

A pop-up game has a `kind`: `robot-check`, `type-to-confirm`, `wait-button` or
`spot-the-trick`. `popupProblems` says what is wrong with one, in sentences,
and `ROBOT_SHAPES` lists the shapes a robot check's squares can hold.

```tsx
import { PretendPopups, type PopupGame } from "@splatlabsgames/web-toys/popup";

const game: PopupGame = {
  id: "leave-the-club",
  name: "Leave the club",
  about: "Leave the Chess club, and stay in the others.",
  site: "clubs.example",
  kind: "type-to-confirm",
  things: ["Art club", "Chess club", "Book club"],
  thing: "Chess club",
  word: "LEAVE",
};

export default function LeaveTheClub() {
  return <PretendPopups game={game} />;
}
```

### A web page

A page is its `html` (a line for each part), its `css` (rules), and its `js`
(what a press on its button does). With `goals` it is a puzzle, and without
them it is free play. `locked: true` leaves only the two switches.

```tsx
import { WebPageMaker, type PageGame } from "@splatlabsgames/web-toys/page";

const game: PageGame = {
  id: "night-mode",
  name: "Night mode",
  about: "Make the button turn the page dark.",
  site: "night.example",
  html: [
    { tag: "h1", text: "Good evening" },
    { tag: "button", text: "Lights off" },
  ],
  css: [{ on: "body", set: [{ style: "background", value: "white" }] }],
  js: [{ act: "paint", on: "body", style: "background", value: "gold" }],
  goals: [{ goal: "style", on: "body", style: "background", value: "navy" }],
};

export default function NightMode() {
  return <WebPageMaker game={game} />;
}
```

The page maker has six tags (`h1`, `h2`, `p`, `button`, `a` and `img`), five
styles, and three things a script can do: `say`, `paint` and `count`.
`PAGE_TAGS`, `PAGE_STYLES`, `PAGE_COLORS`, `PAGE_PICTURES` and `PAGE_STEPS`
list them. `pageSource` gives a page as real HTML, CSS and JavaScript text.

### A search

A search game is its `pages`, a question (`ask`), its `answers`, and which
pages the right one comes `from`. The student has to open one of those pages:
a lucky guess doesn't count. `need: { quotes: true }` asks for a search with
words in quotes, and `need: { pages: 2 }` for two pages that agree. A search
shows `MOST_RESULTS` results at most.

```tsx
import {
  PretendSearch,
  type SearchGame,
} from "@splatlabsgames/web-toys/search";

const game: SearchGame = {
  id: "tallest-animal",
  name: "The tallest animal",
  about: "Search for the answer, and read the page that gives it.",
  ask: "Which animal is the tallest?",
  answers: ["The elephant", "The giraffe", "The ostrich"],
  right: 1,
  from: ["giraffes"],
  pages: [
    {
      id: "giraffes",
      site: "animal-book.example",
      title: "Giraffes",
      words: ["The giraffe is the tallest animal on land."],
    },
    {
      id: "tall-hats",
      site: "hat-shop.example",
      title: "The tallest hats in town",
      ad: true,
      words: ["Be the tallest animal at the party in one of our hats."],
    },
  ],
};

export default function TallestAnimal() {
  return <PretendSearch game={game} />;
}
```

## Without React

`@splatlabsgames/web-toys/engine` is the rules alone: no React, and nothing
drawn. Each toy has a start, a change and an answer, so a test can play a game
through.

```ts
import {
  SEARCH_EXAMPLES,
  SEARCH_START,
  searchAnswer,
  searchChange,
  searchDone,
} from "@splatlabsgames/web-toys/engine";

const game = SEARCH_EXAMPLES[0]!;
const end = searchAnswer(game).reduce(
  (state, action) => searchChange(game, state, action),
  SEARCH_START,
);
console.log(searchDone(game, end)); // true
```

## Good to know

- **Nothing typed is ever run.** The page maker keeps a page as plain data and
  draws it as React elements. It never reads typed text as HTML, and a style
  only takes a value from its own list.
- **Nothing is a real site.** Every address ends in `.example`, which no real
  site can have, and `searchProblems` says so if one of yours doesn't. No toy
  makes a request, and a pretend link goes nowhere.
- **The pretend robot check tells a screen reader its answers.** A real one
  can't, and that is a real problem for people who can't see it. Here the
  squares and the wobbly letters are named, so everyone can play.
- **Server rendering works.** The toys are client components, and carry their
  own `"use client"` line.
- **Three looks.** The toys follow `ui`'s Standard, Calm and High contrast
  looks. Nothing in them moves by itself, in any look.

MIT, by Splat Labs Games.
