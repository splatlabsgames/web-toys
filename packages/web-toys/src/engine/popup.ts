// Pretend pop-ups: the odd things a website asks before it lets you go on. A
// robot check (a captcha), a box you type a word into before something is
// deleted, an OK button that waits, and pop-ups made to trick you. Nothing
// here is a real site, and nothing is ever deleted.
//
// Pure: the rules only. The pop-ups are drawn by ../popup.

/** What every game has: a key, its name, and a line that says what to do. */
export type GameCard = {
  /** Its own key, in lower case with dashes. */
  id: string;
  name: string;
  /** What to do, in a line at the top. */
  about: string;
};

export const ROBOT_SHAPES = [
  "circle",
  "square",
  "triangle",
  "star",
  "heart",
  "moon",
] as const;
export type RobotShape = (typeof ROBOT_SHAPES)[number];

/** One step of a robot check. */
export type RobotCheck =
  | {
      /** A box to check: "I am not a robot". */
      check: "box";
    }
  | {
      /** Squares to pick: every one with the shape asked for. */
      check: "squares";
      find: RobotShape;
      squares: readonly RobotShape[];
    }
  | {
      /** Wobbly letters to type. */
      check: "letters";
      letters: string;
    };

export type RobotCheckGame = {
  kind: "robot-check";
  /** The checks, one after another. */
  checks: readonly RobotCheck[];
};

export type ConfirmGame = {
  kind: "type-to-confirm";
  /** What can be deleted, by name. */
  things: readonly string[];
  /** The one to delete. */
  thing: string;
  /**
   * The word to type before Delete works. With none, the pop-up only asks
   * "Are you sure?".
   */
  word?: string;
};

export type WaitGame = {
  kind: "wait-button";
  /** The button on the page that opens the pop-up. */
  button: string;
  title: string;
  /** What the pop-up warns of. */
  warning: string;
  /** How long OK waits, in seconds. */
  seconds: number;
  /** Asked once OK is pressed, to see whether the warning was read. */
  ask: string;
  answers: readonly string[];
  /** Which answer is right, counted from 0. */
  right: number;
};

export type TrickButton = {
  label: string;
  /** `loud` is big and bright, `quiet` is small and gray, `corner` is an X. */
  look: "loud" | "quiet" | "corner";
  /** Pressing it gets you out with nothing agreed to. */
  safe: boolean;
  /** What pressing it did, in a sentence. */
  says: string;
};

export type TrickPopup = {
  title: string;
  words: string;
  buttons: readonly TrickButton[];
};

export type TrickGame = {
  kind: "spot-the-trick";
  /** The pop-ups, one after another. */
  popups: readonly TrickPopup[];
};

export type PopupKind = PopupGame["kind"];

export type PopupGame = GameCard & {
  /** The pretend site's address, with no "https://": `games.example`. */
  site: string;
  /** Why a site does this, for the Why? button. The kind's own, if none. */
  why?: string;
} & (RobotCheckGame | ConfirmGame | WaitGame | TrickGame);

/** Why a site shows each kind of pop-up. */
export const POPUP_WHY: Record<PopupKind, string> = {
  "robot-check":
    "Some visitors are not people. They are programs, called bots, that can sign up a thousand times a minute or buy every ticket. A robot check is a small job that is easy for a person and hard for a program. Programs keep getting better at them, so the checks keep changing.",
  "type-to-confirm":
    "Some things can't be undone. A press on OK takes no thought: your finger can do it before you have read a word. Typing a whole word is slow on purpose. It gives you time to be sure.",
  "wait-button":
    "People press OK out of habit. A button that waits a few seconds gives you time to read what you are agreeing to. It also stops a press that was meant for something else, when a pop-up jumps in under your finger.",
  "spot-the-trick":
    "Some pop-ups are made to fool you. The answer they want is big and bright, and the way out is small and gray. Look at every button before you press one. A real prize never comes from a pop-up.",
};

export type PopupState = {
  /** Which check or pop-up is up. Past the last, every one is done. */
  at: number;
  /** The pop-up is showing. A robot check and a trick always show. */
  open: boolean;
  /** Robot check: the box is checked. */
  boxed: boolean;
  /** Robot check: the squares picked, by their place. */
  picked: readonly number[];
  /** What is typed: the wobbly letters, or the word that confirms. */
  typed: string;
  /** Robot check: what the pretend robot did on its turn. */
  robot: string | null;
  /** Type to confirm: the thing whose Delete button was pressed. */
  target: string | null;
  /** Type to confirm: what has been deleted. */
  gone: readonly string[];
  /** Wait: whole seconds since the pop-up opened. */
  waited: number;
  /** Wait: OK was pressed, and the question is up. */
  agreed: boolean;
  /** Spot the trick: how many trick buttons were pressed. */
  slips: number;
  /** What just happened, in a sentence. */
  said: string;
  /** Whether that was good news. */
  good: boolean;
  /** The goal is reached. */
  done: boolean;
};

export type PopupAction =
  /** Opens the pop-up (wait), or checks the box (robot check). */
  | "open"
  | "box"
  /** Verify, Delete or OK: the pop-up's own main button. */
  | "confirm"
  | "cancel"
  /** One second has gone by. */
  | "tick"
  /** The pretend robot has a go at the check that is up. */
  | "robot"
  | "again"
  /** The Delete button beside a thing. */
  | { open: string }
  /** A square, an answer or a button, by its place. */
  | { pick: number }
  | { type: string };

export function popupStart(game: PopupGame): PopupState {
  return {
    at: 0,
    open: game.kind === "robot-check" || game.kind === "spot-the-trick",
    boxed: false,
    picked: [],
    typed: "",
    robot: null,
    target: null,
    gone: [],
    waited: 0,
    agreed: false,
    slips: 0,
    said: "",
    good: false,
    done: false,
  };
}

/** Letters as they are compared: no spaces, and capitals don't count. */
function plain(letters: string) {
  return letters.replace(/\s+/g, "").toUpperCase();
}

/** Whether the wobbly letters were read right. Capitals don't count. */
export function lettersMatch(letters: string, typed: string) {
  return plain(typed) !== "" && plain(typed) === plain(letters);
}

/** Whether the word typed is the word asked for. Capitals count. */
export function confirmMatches(word: string, typed: string) {
  return typed.trim() === word;
}

/** The places of the squares that hold the shape asked for. */
export function rightSquares(
  check: Extract<RobotCheck, { check: "squares" }>,
): number[] {
  return check.squares.flatMap((shape, place) =>
    shape === check.find ? [place] : [],
  );
}

function sameSquares(a: readonly number[], b: readonly number[]) {
  return a.length === b.length && a.every((place) => b.includes(place));
}

/** Letters a pretend robot mixes up, each with what it reads in its place. */
const ROBOT_MIX: Record<string, string> = {
  A: "H",
  B: "R",
  C: "G",
  E: "F",
  I: "L",
  M: "N",
  O: "Q",
  U: "V",
  W: "V",
};

/** What a pretend robot reads the wobbly letters as: never quite right. */
export function robotReads(letters: string) {
  const read = [...plain(letters)].map((letter) => ROBOT_MIX[letter] ?? letter);
  if (read.join("") !== plain(letters)) return read.join("");
  // Nothing it mixes up: it swaps the first two.
  return [read[1] ?? "X", read[0] ?? "X", ...read.slice(2)].join("");
}

/** The squares a pretend robot picks: as many as are right, but not those. */
export function robotPicks(check: Extract<RobotCheck, { check: "squares" }>) {
  const right = rightSquares(check);
  const count = Math.max(1, right.length);
  for (let from = 0; from < check.squares.length; from += 1) {
    const guess = Array.from(
      { length: count },
      (_, each) => (from + each) % check.squares.length,
    );
    if (!sameSquares(guess, right)) return guess;
  }
  return [];
}

/** What a pretend robot did with a check, and why it was stopped. */
export function robotTry(check: RobotCheck): string {
  if (check.check === "box")
    return "The robot checked the box at once, in a perfectly straight line. No person moves like that, so it was stopped.";
  if (check.check === "squares") {
    const guess = robotPicks(check).map((place) => place + 1);
    const squares =
      guess.length === 1
        ? `square ${guess[0]}`
        : `squares ${guess.slice(0, -1).join(", ")} and ${guess.at(-1)}`;
    return `The robot picked ${squares}. It can't tell a ${check.find} from the other shapes, so it guessed. It was stopped.`;
  }
  return `The robot read the letters as ${robotReads(check.letters)}. It mixed some up, so it was stopped.`;
}

function robotChange(
  game: Extract<PopupGame, RobotCheckGame>,
  state: PopupState,
  action: PopupAction,
): PopupState {
  const check = game.checks[state.at];
  if (!check) return state;
  if (action === "robot") return { ...state, robot: robotTry(check) };
  if (action === "box" || action === "open")
    return check.check === "box" ? { ...state, boxed: !state.boxed } : state;
  if (typeof action === "object" && "pick" in action) {
    if (check.check !== "squares" || !check.squares[action.pick]) return state;
    return {
      ...state,
      picked: state.picked.includes(action.pick)
        ? state.picked.filter((place) => place !== action.pick)
        : [...state.picked, action.pick],
    };
  }
  if (typeof action === "object" && "type" in action)
    return check.check === "letters" ? { ...state, typed: action.type } : state;
  if (action !== "confirm") return state;

  const passed =
    check.check === "box"
      ? state.boxed
      : check.check === "squares"
        ? sameSquares(state.picked, rightSquares(check))
        : lettersMatch(check.letters, state.typed);
  if (!passed)
    return {
      ...state,
      good: false,
      said:
        check.check === "box"
          ? "Check the box first."
          : check.check === "squares"
            ? `Not yet. Pick every square with a ${check.find} in it, and no others.`
            : "Not yet. Those are not the letters. Look again.",
    };
  const at = state.at + 1;
  const done = at >= game.checks.length;
  return {
    ...state,
    at,
    boxed: false,
    picked: [],
    typed: "",
    robot: null,
    good: true,
    done,
    open: !done,
    said: done
      ? "You passed every check. The site lets you in."
      : "Yes! That one is passed. Here is another kind.",
  };
}

function confirmChange(
  game: Extract<PopupGame, ConfirmGame>,
  state: PopupState,
  action: PopupAction,
): PopupState {
  if (state.gone.length > 0) return state;
  if (typeof action === "object" && "open" in action)
    return game.things.includes(action.open)
      ? { ...state, open: true, target: action.open, typed: "", said: "" }
      : state;
  if (!state.open || state.target === null) return state;
  if (typeof action === "object" && "type" in action)
    return { ...state, typed: action.type };
  if (action === "cancel")
    return {
      ...state,
      open: false,
      target: null,
      typed: "",
      good: true,
      said: "Nothing was deleted.",
    };
  if (action !== "confirm") return state;
  if (game.word !== undefined && !confirmMatches(game.word, state.typed))
    return {
      ...state,
      good: false,
      said:
        state.typed.trim().toUpperCase() === game.word.toUpperCase()
          ? `Nearly. Type it just as it is written: ${game.word}`
          : `Type ${game.word} in the box first.`,
    };
  const right = state.target === game.thing;
  return {
    ...state,
    open: false,
    gone: [state.target],
    target: null,
    typed: "",
    good: right,
    done: right,
    said: right
      ? `${game.thing} is deleted, and nothing else.`
      : `That was ${state.target}, and it is gone for good. You meant to delete ${game.thing}. Press Start again.`,
  };
}

function waitChange(
  game: Extract<PopupGame, WaitGame>,
  state: PopupState,
  action: PopupAction,
): PopupState {
  if (state.done) return state;
  if (state.agreed) {
    if (typeof action !== "object" || !("pick" in action)) return state;
    if (!game.answers[action.pick]) return state;
    return action.pick === game.right
      ? {
          ...state,
          good: true,
          done: true,
          said: "Yes. You read it before you agreed.",
        }
      : {
          ...state,
          agreed: false,
          good: false,
          said: "That isn't what it said. Open it again, and read it while the button waits.",
        };
  }
  if (action === "open")
    return { ...state, open: true, waited: 0, said: "", good: false };
  if (!state.open) return state;
  if (action === "tick")
    return { ...state, waited: Math.min(game.seconds, state.waited + 1) };
  if (action === "cancel")
    return {
      ...state,
      open: false,
      waited: 0,
      good: true,
      said: "Nothing happened. Cancel never has to wait.",
    };
  if (action !== "confirm") return state;
  if (state.waited < game.seconds) return state;
  return { ...state, open: false, agreed: true, said: "", good: true };
}

function trickChange(
  game: Extract<PopupGame, TrickGame>,
  state: PopupState,
  action: PopupAction,
): PopupState {
  const popup = game.popups[state.at];
  if (!popup || typeof action !== "object" || !("pick" in action)) return state;
  const button = popup.buttons[action.pick];
  if (!button) return state;
  if (!button.safe)
    return {
      ...state,
      slips: state.slips + 1,
      good: false,
      said: `${button.says} Look for the way out.`,
    };
  const at = state.at + 1;
  const done = at >= game.popups.length;
  return { ...state, at, done, open: !done, good: true, said: button.says };
}

/** The game after one press or one word typed. */
export function popupChange(
  game: PopupGame,
  state: PopupState,
  action: PopupAction,
): PopupState {
  if (action === "again") return popupStart(game);
  switch (game.kind) {
    case "robot-check":
      return robotChange(game, state, action);
    case "type-to-confirm":
      return confirmChange(game, state, action);
    case "wait-button":
      return waitChange(game, state, action);
    case "spot-the-trick":
      return trickChange(game, state, action);
  }
}

/** How many steps the game has, for "2 of 3". */
export function popupSteps(game: PopupGame) {
  if (game.kind === "robot-check") return game.checks.length;
  if (game.kind === "spot-the-trick") return game.popups.length;
  return 1;
}

/** Presses that reach the game's goal, from its start. */
export function popupAnswer(game: PopupGame): PopupAction[] {
  switch (game.kind) {
    case "robot-check":
      return game.checks.flatMap((check): PopupAction[] =>
        check.check === "box"
          ? ["box", "confirm"]
          : check.check === "squares"
            ? [
                ...rightSquares(check).map((pick) => ({ pick })),
                "confirm" as const,
              ]
            : [{ type: check.letters }, "confirm"],
      );
    case "type-to-confirm":
      return [
        { open: game.thing },
        ...(game.word === undefined ? [] : [{ type: game.word }]),
        "confirm",
      ];
    case "wait-button":
      return [
        "open",
        ...Array.from({ length: game.seconds }, () => "tick" as const),
        "confirm",
        { pick: game.right },
      ];
    case "spot-the-trick":
      return game.popups.map((popup) => ({
        pick: popup.buttons.findIndex((button) => button.safe),
      }));
  }
}

/** What is wrong with a game someone wrote, in sentences. None if it is fine. */
export function popupProblems(game: PopupGame): string[] {
  const problems: string[] = [];
  if (game.kind === "robot-check") {
    if (game.checks.length === 0) problems.push("A robot check needs a check.");
    for (const check of game.checks) {
      if (check.check === "squares" && rightSquares(check).length === 0)
        problems.push(`No square has a ${check.find} in it.`);
      if (check.check === "letters" && plain(check.letters) === "")
        problems.push("The wobbly letters are empty.");
    }
  } else if (game.kind === "type-to-confirm") {
    if (!game.things.includes(game.thing))
      problems.push(`"${game.thing}" is not one of the things.`);
    if (game.word !== undefined && game.word.trim() !== game.word)
      problems.push("The word to type starts or ends with a space.");
  } else if (game.kind === "wait-button") {
    if (!game.answers[game.right])
      problems.push("The right answer is not one of the answers.");
    if (!(game.seconds >= 1 && game.seconds <= 30))
      problems.push("The button waits from 1 to 30 seconds.");
  } else {
    if (game.popups.length === 0) problems.push("There is no pop-up.");
    for (const popup of game.popups)
      if (!popup.buttons.some((button) => button.safe))
        problems.push(`"${popup.title}" has no safe way out.`);
  }
  return problems;
}
