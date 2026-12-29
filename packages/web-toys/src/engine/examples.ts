// Games to start with: a few for each toy. Use them as they are, or copy one
// and change it. Every site in them is made up, and ends in ".example".

import type { PageGame } from "./page";
import type { PopupGame } from "./popup";
import type { SearchGame } from "./search";

export const POPUP_EXAMPLES: readonly PopupGame[] = [
  {
    id: "are-you-a-robot",
    name: "Are you a robot?",
    about: "Show the site you are a person. Then press Robot's turn.",
    site: "tickets.example",
    kind: "robot-check",
    checks: [
      { check: "box" },
      {
        check: "squares",
        find: "star",
        squares: [
          "star",
          "circle",
          "heart",
          "moon",
          "star",
          "square",
          "triangle",
          "circle",
          "star",
        ],
      },
      { check: "letters", letters: "WOMBAT" },
    ],
  },
  {
    id: "delete-a-drawing",
    name: "Delete a drawing",
    about: "Delete the drawing called Old doodle, and nothing else.",
    site: "drawings.example",
    kind: "type-to-confirm",
    things: ["My best dragon", "Old doodle", "Birthday card"],
    thing: "Old doodle",
    word: "DELETE",
  },
  {
    id: "read-before-ok",
    name: "Read before you press OK",
    about: "Press Empty the trash, and read what the pop-up says.",
    site: "photos.example",
    kind: "wait-button",
    button: "Empty the trash",
    title: "Empty the trash?",
    warning:
      "The 12 photos in the trash will be gone for good. Photos in your albums stay where they are.",
    seconds: 5,
    ask: "What did the pop-up say would happen?",
    answers: [
      "Every photo I have will be deleted",
      "The 12 photos in the trash will be gone for good",
      "My photos will be moved to an album",
    ],
    right: 1,
  },
  {
    id: "spot-the-trick",
    name: "Spot the trick",
    about: "Get out of each pop-up without agreeing to anything.",
    site: "free-games.example",
    kind: "spot-the-trick",
    popups: [
      {
        title: "You are our lucky winner!",
        words:
          "Press the button to get your prize. Hurry, only 10 seconds left!",
        buttons: [
          {
            label: "Get my prize!",
            look: "loud",
            safe: false,
            says: "That was the trick. There is no prize: the button opens another site that wants your details.",
          },
          {
            label: "Close",
            look: "corner",
            safe: true,
            says: "Yes. The small X in the corner was the way out. A real prize never comes from a pop-up.",
          },
        ],
      },
      {
        title: "Get news from us every day?",
        words: "We would love to send you messages about our games.",
        buttons: [
          {
            label: "Yes, sign me up!",
            look: "loud",
            safe: false,
            says: "That signed you up. The big bright button is the answer the site wants.",
          },
          {
            label: "No thanks",
            look: "quiet",
            safe: true,
            says: "Yes. The small gray words were the way out. They were made easy to miss.",
          },
        ],
      },
    ],
  },
];

export const PAGE_EXAMPLES: readonly PageGame[] = [
  {
    id: "my-first-page",
    name: "My first page",
    about: "Change anything, and watch the page change. Try the two switches.",
    site: "my-page.example",
    html: [
      { tag: "h1", text: "Hello!" },
      { tag: "p", text: "This is my very first web page." },
      { tag: "img", text: "A yellow star", picture: "star" },
      { tag: "button", text: "Press me" },
    ],
    css: [
      {
        on: "body",
        set: [
          { style: "background", value: "lightyellow" },
          { style: "font-family", value: "sans-serif" },
        ],
      },
      {
        on: "h1",
        set: [
          { style: "color", value: "purple" },
          { style: "text-align", value: "center" },
        ],
      },
    ],
    js: [{ act: "say", on: "h1", text: "You pressed the button!" }],
  },
  {
    id: "make-it-yours",
    name: "Make it yours",
    about: "Change the HTML and the CSS until the list is all checked.",
    site: "my-page.example",
    html: [
      { tag: "p", text: "A page about cats" },
      { tag: "p", text: "Cats sleep for most of the day." },
    ],
    css: [
      { on: "body", set: [{ style: "background", value: "white" }] },
      { on: "h1", set: [{ style: "color", value: "black" }] },
    ],
    js: [],
    goals: [
      { goal: "tag", at: 0, tag: "h1" },
      { goal: "says", tag: "h1", text: "All about cats" },
      { goal: "style", on: "body", style: "background", value: "lightblue" },
      { goal: "style", on: "h1", style: "color", value: "navy" },
    ],
  },
  {
    id: "press-counter",
    name: "Press counter",
    about: "Make the page count your presses, up to 10.",
    site: "counter.example",
    html: [
      { tag: "h1", text: "How many presses?" },
      { tag: "p", text: "Presses: 0" },
      { tag: "button", text: "Press" },
    ],
    css: [
      {
        on: "p",
        set: [
          { style: "font-size", value: "32px" },
          { style: "color", value: "green" },
        ],
      },
    ],
    js: [{ act: "count", on: "p", by: 1, label: "Presses: " }],
    goals: [{ goal: "count", reaches: 10 }],
  },
];

export const SEARCH_EXAMPLES: readonly SearchGame[] = [
  {
    id: "spider-legs",
    name: "How many legs?",
    about: "Search this pretend web for the answer. The first result is an ad.",
    ask: "How many legs does a spider have?",
    answers: ["6", "8", "10"],
    right: 1,
    from: ["spiders", "spider-or-insect"],
    pages: [
      {
        id: "toy-spiders",
        site: "bigtoybarn.example",
        title: "Rubber spiders, 10 for the price of 6",
        ad: true,
        words: [
          "Scare your friends with our rubber spiders! Buy a bag of 10 for the price of 6.",
          "Spider toys ship in two days. Legs may bend in the post.",
        ],
      },
      {
        id: "spiders",
        site: "animal-book.example",
        title: "Spiders",
        by: "The Animal Book, a children's encyclopedia",
        when: "Checked in 2024",
        words: [
          "A spider has eight legs and a body in two parts. Most spiders have eight eyes as well.",
          "Spiders are not insects. They belong to a group of animals called arachnids, with scorpions and ticks.",
          "Nearly all spiders make silk. Many spin a web with it to catch food.",
        ],
      },
      {
        id: "spider-or-insect",
        site: "pond-school.example",
        title: "Is a spider an insect?",
        by: "Ms. Okafor's science class",
        when: "May 2023",
        words: [
          "No. An insect has six legs and a body in three parts. A spider has eight legs and a body in two parts.",
          "So count the legs. Six legs: an insect. Eight legs: a spider or one of its cousins.",
        ],
      },
      {
        id: "insects",
        site: "animal-book.example",
        title: "Insects",
        by: "The Animal Book, a children's encyclopedia",
        when: "Checked in 2024",
        words: [
          "An insect has six legs, a body in three parts, and two feelers on its head. Many insects have wings.",
          "Ants, bees, beetles and butterflies are all insects.",
        ],
      },
      {
        id: "my-pet",
        site: "ravis-blog.example",
        title: "My pet spider Toast",
        by: "Ravi, age 10",
        when: "Last week",
        words: [
          "My spider is called Toast. She is the best pet in the world and she has about ten legs I think.",
          "Toast eats crickets. I am not allowed to take her to school.",
        ],
      },
      {
        id: "crabs",
        site: "animal-book.example",
        title: "Crabs",
        by: "The Animal Book, a children's encyclopedia",
        when: "Checked in 2024",
        words: [
          "A crab has ten legs. The front two are claws. Most crabs walk sideways.",
          "Crabs live in the sea, in rivers and on land.",
        ],
      },
    ],
  },
  {
    id: "exact-words",
    name: "The exact words",
    about: "Find the page with these words just so. Put them in quotes.",
    ask: 'Which animal is the song "Five Little Ducks" about?',
    answers: ["Frogs", "Ducks", "Monkeys"],
    right: 1,
    from: ["five-ducks"],
    need: { quotes: true },
    pages: [
      {
        id: "five-ducks",
        site: "song-shelf.example",
        title: "Five Little Ducks",
        words: [
          "Five little ducks went out one day, over the hill and far away. It is a counting song about a mother duck and her ducklings.",
          "Each verse has one duck fewer, until none come back. Then all five return.",
        ],
      },
      {
        id: "five-monkeys",
        site: "song-shelf.example",
        title: "Five Little Monkeys",
        words: [
          "Five little monkeys jumping on the bed. It is a counting song about monkeys who won't go to sleep.",
        ],
      },
      {
        id: "five-frogs",
        site: "song-shelf.example",
        title: "Five Little Speckled Frogs",
        words: [
          "Five little speckled frogs sat on a speckled log. It is a counting song about frogs that jump in a pool.",
        ],
      },
      {
        id: "ducks",
        site: "animal-book.example",
        title: "Ducks",
        words: [
          "Ducks are birds that live near water. A little duck is called a duckling.",
          "Most ducks have five kinds of call.",
        ],
      },
    ],
  },
];
