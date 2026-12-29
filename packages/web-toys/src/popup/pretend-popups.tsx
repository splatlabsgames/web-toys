"use client";

import { useEffect, useId, useReducer, useState } from "react";
import {
  faCircleQuestion,
  faRobot,
  faRotateLeft,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  Button,
  FrameButton,
  FrameProgress,
  Note,
  Says,
  TextBox,
  WidgetFrame,
  useToy,
  type ToyProps,
} from "@splatlabsgames/ui";

import { PretendBrowser, Shape } from "../browser";
import {
  POPUP_WHY,
  popupChange,
  popupStart,
  popupSteps,
  type PopupAction,
  type PopupGame,
  type PopupState,
  type RobotCheck,
} from "../engine";

export type PretendPopupsProps = ToyProps & {
  /** The pop-up to meet, and what counts as getting through it. */
  game: PopupGame;
};

type Send = (action: PopupAction) => void;

/** How far each wobbly letter leans and drops: the same every time. */
const WOBBLE = [-14, 9, -6, 16, -11, 7, 13, -9] as const;

function WobblyLetters({ letters }: { letters: string }) {
  const each = [...letters.toUpperCase()];
  const wide = each.length * 34 + 20;
  return (
    <svg
      className="splat-web-letters"
      viewBox={`0 0 ${wide} 64`}
      role="img"
      aria-label={`Wobbly letters: ${each.join(" ")}`}
    >
      {each.map((letter, place) => {
        const lean = WOBBLE[place % WOBBLE.length]!;
        return (
          <text
            key={place}
            x={27 + place * 34}
            y={44 + lean / 3}
            textAnchor="middle"
            transform={`rotate(${lean} ${27 + place * 34} 40)`}
          >
            {letter}
          </text>
        );
      })}
      <path d={`M6 40 Q ${wide / 3} 12 ${wide / 2} 36 T ${wide - 6} 30`} />
    </svg>
  );
}

function RobotCheckBody({
  check,
  state,
  send,
}: {
  check: RobotCheck;
  state: PopupState;
  send: Send;
}) {
  return (
    <>
      {check.check === "box" ? (
        <button
          type="button"
          role="checkbox"
          className="splat-web-check"
          aria-checked={state.boxed}
          onClick={() => send("box")}
        >
          <span className="splat-web-check-box" aria-hidden="true" />I am not a
          robot
        </button>
      ) : check.check === "squares" ? (
        <>
          <p>
            Pick every square with a <strong>{check.find}</strong> in it.
          </p>
          <div className="splat-web-squares" role="group" aria-label="Squares">
            {check.squares.map((shape, place) => (
              <button
                key={place}
                type="button"
                className="splat-web-square"
                aria-pressed={state.picked.includes(place)}
                aria-label={`Square ${place + 1}: a ${shape}`}
                onClick={() => send({ pick: place })}
              >
                <Shape shape={shape} />
              </button>
            ))}
          </div>
        </>
      ) : (
        <>
          <p>Type the letters you see.</p>
          <WobblyLetters letters={check.letters} />
          <TextBox
            label="Type the letters"
            value={state.typed}
            onType={(typed) => send({ type: typed })}
            onEnter={() => send("confirm")}
          />
        </>
      )}
      <div className="splat-web-popup-buttons">
        <Button look="main" onClick={() => send("confirm")}>
          Verify
        </Button>
      </div>
      {state.robot ? (
        <p className="splat-web-robot">
          <FontAwesomeIcon icon={faRobot} aria-hidden="true" /> {state.robot}
        </p>
      ) : null}
    </>
  );
}

/** The page behind the pop-up, and the pop-up when it is showing. */
function PopupPage({
  game,
  state,
  send,
  titleId,
}: {
  game: PopupGame;
  state: PopupState;
  send: Send;
  titleId: string;
}) {
  let page;
  let popup = null;
  if (game.kind === "robot-check") {
    const check = game.checks[state.at];
    page = (
      <p>
        {state.done
          ? "Welcome in! You showed the site you are a person."
          : "Before you go on, this site wants to know you are a person."}
      </p>
    );
    if (check)
      popup = (
        <>
          <p className="splat-web-popup-title" id={titleId}>
            Are you a robot?
          </p>
          <RobotCheckBody check={check} state={state} send={send} />
        </>
      );
  } else if (game.kind === "type-to-confirm") {
    page = (
      <>
        <p className="splat-web-page-title">My things</p>
        <ul className="splat-web-things">
          {game.things.map((thing) => {
            const gone = state.gone.includes(thing);
            return (
              <li key={thing} data-gone={gone ? "" : undefined}>
                <span>{thing}</span>
                {gone ? (
                  <em>Deleted</em>
                ) : (
                  <Button
                    aria-label={`Delete ${thing}`}
                    disabled={state.open || state.gone.length > 0}
                    onClick={() => send({ open: thing })}
                  >
                    Delete
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      </>
    );
    if (state.open && state.target)
      popup = (
        <>
          <p className="splat-web-popup-title" id={titleId}>
            Delete {state.target}?
          </p>
          <p>It will be gone for good. This can&apos;t be undone.</p>
          {game.word === undefined ? null : (
            <label className="splat-web-field">
              <span>
                Type <strong>{game.word}</strong> to delete it.
              </span>
              <TextBox
                label={`Type ${game.word} to delete it`}
                value={state.typed}
                // A pop-up that the student opened takes the typing.
                takesTyping
                onType={(typed) => send({ type: typed })}
                onEnter={() => send("confirm")}
              />
            </label>
          )}
          <div className="splat-web-popup-buttons">
            <Button onClick={() => send("cancel")}>Cancel</Button>
            <Button
              look="danger"
              disabled={game.word !== undefined && state.typed.trim() === ""}
              onClick={() => send("confirm")}
            >
              {game.word === undefined ? "OK" : "Delete"}
            </Button>
          </div>
        </>
      );
  } else if (game.kind === "wait-button") {
    const left = game.seconds - state.waited;
    page = state.agreed ? (
      <div className="splat-web-quiz">
        <p className="splat-web-page-title">{game.ask}</p>
        {game.answers.map((answer, place) => (
          <Button
            key={answer}
            disabled={state.done}
            onClick={() => send({ pick: place })}
          >
            {answer}
          </Button>
        ))}
      </div>
    ) : (
      <>
        <p>Press the button, and read what the pop-up says.</p>
        <Button
          look="main"
          disabled={state.open || state.done}
          onClick={() => send("open")}
        >
          {game.button}
        </Button>
      </>
    );
    if (state.open)
      popup = (
        <>
          <p className="splat-web-popup-title" id={titleId}>
            {game.title}
          </p>
          <p>{game.warning}</p>
          <div className="splat-web-popup-buttons">
            <Button onClick={() => send("cancel")}>Cancel</Button>
            <Button
              look="main"
              disabled={left > 0}
              onClick={() => send("confirm")}
            >
              {left > 0 ? `OK (${left})` : "OK"}
            </Button>
          </div>
        </>
      );
  } else {
    const trick = game.popups[state.at];
    page = (
      <p>
        {state.done
          ? "You got out of every pop-up, and agreed to nothing."
          : "A pop-up is in the way of this page."}
      </p>
    );
    if (trick)
      popup = (
        <>
          <p className="splat-web-popup-title" id={titleId}>
            {trick.title}
          </p>
          <p>{trick.words}</p>
          <div className="splat-web-popup-buttons" data-trick="">
            {trick.buttons.map((button, place) =>
              button.look === "corner" ? (
                <button
                  key={button.label}
                  type="button"
                  className="splat-web-corner"
                  aria-label={button.label}
                  onClick={() => send({ pick: place })}
                >
                  <FontAwesomeIcon icon={faXmark} aria-hidden="true" />
                </button>
              ) : (
                <button
                  key={button.label}
                  type="button"
                  className={
                    button.look === "loud"
                      ? "splat-web-loud"
                      : "splat-web-quiet"
                  }
                  onClick={() => send({ pick: place })}
                >
                  {button.label}
                </button>
              ),
            )}
          </div>
        </>
      );
  }

  return (
    <div className="splat-web-site" data-covered={popup ? "" : undefined}>
      <div
        className="splat-web-site-page"
        aria-hidden={popup ? "true" : undefined}
      >
        {page}
      </div>
      {popup ? (
        <div
          className="splat-web-popup"
          role="dialog"
          aria-labelledby={titleId}
          // A new pop-up is a new thing to read.
          key={`${state.at} ${state.target ?? ""}`}
        >
          {popup}
        </div>
      ) : null}
    </div>
  );
}

/**
 * A pretend site that asks something odd before it lets you go on: a robot
 * check, a word to type before something is deleted, an OK button that
 * waits, or a pop-up made to trick you. Why? says what it is for.
 */
export function PretendPopups({
  game,
  title = "Pretend pop-ups",
  ...page
}: PretendPopupsProps) {
  const [state, change] = useReducer(
    (now: PopupState, action: PopupAction) => popupChange(game, now, action),
    game,
    popupStart,
  );
  const [why, setWhy] = useState(false);
  const titleId = useId();
  const toy = useToy({ ...page, hasGoal: true, done: state.done });
  const steps = popupSteps(game);

  // The OK button counts its seconds down.
  const waiting =
    game.kind === "wait-button" && state.open && state.waited < game.seconds;
  useEffect(() => {
    if (!waiting) return;
    const clock = setInterval(() => change("tick"), 1000);
    return () => clearInterval(clock);
  }, [waiting]);

  const send: Send = (action) => {
    change(action);
    toy.used();
  };

  const startAgain = () => {
    change("again");
    toy.rootRef.current?.focus();
  };

  return (
    <WidgetFrame
      title={title}
      kind="The web"
      {...toy.frame}
      label={`Pretend pop-ups: ${game.name}. ${game.about}`}
      stageRatio={toy.narrow ? 0.75 : 1.5}
      minWidth={toy.narrow ? 4000 : 560}
      layoutKey={`${toy.narrow ? "narrow" : "wide"} ${game.id} ${why}`}
      bar={
        <>
          <FrameProgress>
            {game.kind === "spot-the-trick" && state.slips > 0
              ? `${state.slips} ${state.slips === 1 ? "slip" : "slips"}`
              : steps > 1
                ? `${Math.min(state.at + 1, steps)} of ${steps}`
                : state.done
                  ? "Done"
                  : "1 pop-up"}
          </FrameProgress>
          {game.kind === "robot-check" ? (
            <FrameButton
              icon={faRobot}
              title="See a pretend robot try this check"
              disabled={state.done}
              onClick={() => send("robot")}
            >
              Robot&apos;s turn
            </FrameButton>
          ) : null}
          <FrameButton
            icon={faCircleQuestion}
            title="Why a site does this"
            pressed={why}
            onClick={() => setWhy((was) => !was)}
          >
            Why?
          </FrameButton>
          <FrameButton
            icon={faRotateLeft}
            title="Start again from the beginning"
            onClick={startAgain}
          >
            Start again
          </FrameButton>
        </>
      }
    >
      <div className="splat-web" data-narrow={toy.narrow ? "" : undefined}>
        <p className="splat-web-about">{game.about}</p>
        <PretendBrowser site={game.site}>
          <PopupPage game={game} state={state} send={send} titleId={titleId} />
        </PretendBrowser>
        <Says good={state.said ? state.good : undefined}>{state.said}</Says>
        {why ? (
          <Note title="Why?">{game.why ?? POPUP_WHY[game.kind]}</Note>
        ) : null}
      </div>
    </WidgetFrame>
  );
}
