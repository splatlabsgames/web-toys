"use client";

import {
  useReducer,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import {
  faBolt,
  faCode,
  faPalette,
  faRotateLeft,
  type IconDefinition,
} from "@fortawesome/free-solid-svg-icons";
import {
  Checklist,
  Drawer,
  FrameButton,
  FrameProgress,
  PickList,
  Says,
  Switch,
  TextBox,
  WidgetFrame,
  useToy,
  type ToyProps,
} from "@splatlabsgames/ui";

import { PretendBrowser, Shape } from "../browser";
import {
  PAGE_COLORS,
  PAGE_PICTURES,
  PAGE_STEPS,
  PAGE_STYLES,
  PAGE_TAGS,
  PAGE_TAG_NAMES,
  PAGE_TEXT_MAX,
  pageChange,
  pageGoalWords,
  pageGoals,
  pageShown,
  pageStart,
  type PageAct,
  type PageAction,
  type PageGame,
  type PageSelector,
  type PageState,
  type PageStyle,
  type ShownPart,
} from "../engine";

export type WebPageMakerProps = ToyProps & {
  /** The page to start from, and what it has to show. */
  game: PageGame;
};

type Send = (action: PageAction) => void;

/** A word of code that can be swapped for another from a list. */
function Swap({
  label,
  value,
  from,
  locked,
  onPick,
}: {
  label: string;
  value: string;
  from: readonly (string | number)[];
  locked: boolean;
  onPick: (value: string) => void;
}) {
  if (locked) return <span className="splat-web-code-value">{value}</span>;
  return (
    <PickList label={label} value={value} from={from} small onPick={onPick} />
  );
}

/** Words in the code that can be typed over. */
function Typed({
  label,
  value,
  locked,
  onType,
}: {
  label: string;
  value: string;
  locked: boolean;
  onType: (value: string) => void;
}) {
  if (locked) return <span className="splat-web-code-value">{value}</span>;
  return (
    <TextBox
      label={label}
      value={value}
      most={PAGE_TEXT_MAX}
      // Wide enough for its words, as code is.
      letters={Math.max(4, value.length + 1)}
      small
      onType={onType}
    />
  );
}

/** One of the page's three kinds of code, in a drawer of its own. */
function Panel({
  name,
  icon,
  about,
  off,
  control,
  children,
}: {
  name: string;
  icon: IconDefinition;
  about: string;
  off?: boolean;
  control?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Drawer
      title={name}
      icon={icon}
      actions={control}
      className="splat-web-code"
      bodyClassName="splat-web-code-lines"
    >
      <p className="splat-web-key">{about}</p>
      <div className="splat-web-code-text" data-off={off ? "" : undefined}>
        {children}
      </div>
    </Drawer>
  );
}

function HtmlPanel({
  state,
  locked,
  send,
}: {
  state: PageState;
  locked: boolean;
  send: Send;
}) {
  return (
    <Panel name="HTML" icon={faCode} about="What is on the page.">
      {state.html.map((line, at) => {
        const edit = (change: Partial<typeof line>) =>
          send({ edit: "html", at, change });
        const tag = (
          <Swap
            label={`Line ${at + 1}: tag`}
            value={line.tag}
            from={PAGE_TAGS}
            locked={locked}
            onPick={(value) => edit({ tag: value as typeof line.tag })}
          />
        );
        const text = (
          <Typed
            label={`Line ${at + 1}: words`}
            value={line.text}
            locked={locked}
            onType={(value) => edit({ text: value })}
          />
        );
        return (
          <p key={at} className="splat-web-line">
            {line.tag === "img" ? (
              <>
                &lt;{tag} src=&quot;
                <Swap
                  label={`Line ${at + 1}: picture`}
                  value={line.picture ?? PAGE_PICTURES[0]}
                  from={PAGE_PICTURES}
                  locked={locked}
                  onPick={(value) =>
                    edit({ picture: value as (typeof PAGE_PICTURES)[number] })
                  }
                />
                .png&quot; alt=&quot;{text}&quot;&gt;
              </>
            ) : (
              <>
                &lt;{tag}
                {line.tag === "a" ? ` href="${line.href ?? ""}"` : ""}&gt;
                {text}&lt;/{line.tag}&gt;
              </>
            )}
          </p>
        );
      })}
      <p className="splat-web-key">
        {PAGE_TAGS.map((tag) => `${tag}: ${PAGE_TAG_NAMES[tag]}`).join(" · ")}
      </p>
    </Panel>
  );
}

function CssPanel({
  state,
  locked,
  send,
}: {
  state: PageState;
  locked: boolean;
  send: Send;
}) {
  return (
    <Panel
      name="CSS"
      icon={faPalette}
      about="How it looks."
      off={!state.cssOn}
      control={
        <Switch
          label="The page's CSS"
          on={state.cssOn}
          onTurn={(on) => send({ turn: "css", on })}
        />
      }
    >
      {state.css.length === 0 ? (
        <p className="splat-web-key">This page has no CSS.</p>
      ) : null}
      {state.css.map((rule, at) => (
        <div key={at} className="splat-web-rule">
          <p className="splat-web-line">{rule.on} &#123;</p>
          {rule.set.map((each, place) => (
            <p key={each.style} className="splat-web-line" data-indent="">
              {each.style}:{" "}
              <Swap
                label={`${rule.on}: ${each.style}`}
                value={each.value}
                from={PAGE_STYLES[each.style]}
                locked={locked}
                onPick={(value) =>
                  send({ edit: "css", rule: at, at: place, value })
                }
              />
              ;
            </p>
          ))}
          <p className="splat-web-line">&#125;</p>
        </div>
      ))}
    </Panel>
  );
}

/**
 * What a script calls the first part with a tag. A long name can go on to the
 * next row at a dot.
 */
function found(on: PageSelector) {
  return (
    <>
      document.
      <wbr />
      {on === "body" ? "body" : `querySelector("${on}")`}
      <wbr />
    </>
  );
}

function ActLines({
  act,
  at,
  locked,
  send,
}: {
  act: PageAct;
  at: number;
  locked: boolean;
  send: Send;
}) {
  const edit = (change: Extract<PageAction, { edit: "js" }>["change"]) =>
    send({ edit: "js", at, change });
  if (act.act === "say")
    return (
      <p className="splat-web-line" data-indent="">
        {found(act.on)}.textContent = &quot;
        <Typed
          label={`Script line ${at + 1}: words`}
          value={act.text}
          locked={locked}
          onType={(text) => edit({ text })}
        />
        &quot;;
      </p>
    );
  if (act.act === "paint")
    return (
      <p className="splat-web-line" data-indent="">
        {found(act.on)}.style.{act.style} = &quot;
        <Swap
          label={`Script line ${at + 1}: color`}
          value={act.value}
          from={PAGE_COLORS}
          locked={locked}
          onPick={(value) => edit({ value })}
        />
        &quot;;
      </p>
    );
  return (
    <>
      <p className="splat-web-line" data-indent="">
        count = count +{" "}
        <Swap
          label={`Script line ${at + 1}: how much to add`}
          value={String(act.by)}
          from={PAGE_STEPS}
          locked={locked}
          onPick={(value) => edit({ by: Number(value) })}
        />
        ;
      </p>
      <p className="splat-web-line" data-indent="">
        {found(act.on)}.textContent = &quot;
        <Typed
          label={`Script line ${at + 1}: words before the number`}
          value={act.label}
          locked={locked}
          onType={(label) => edit({ label })}
        />
        &quot; + count;
      </p>
    </>
  );
}

function JsPanel({
  state,
  locked,
  send,
}: {
  state: PageState;
  locked: boolean;
  send: Send;
}) {
  const none = state.js.length === 0;
  return (
    <Panel
      name="JavaScript"
      icon={faBolt}
      about="What a press does."
      off={!state.jsOn}
      control={
        none ? undefined : (
          <Switch
            label="The page's JavaScript"
            on={state.jsOn}
            onTurn={(on) => send({ turn: "js", on })}
          />
        )
      }
    >
      {none ? (
        <p className="splat-web-key">This page has no JavaScript.</p>
      ) : (
        <>
          {state.js.some((act) => act.act === "count") ? (
            <p className="splat-web-line">let count = 0;</p>
          ) : null}
          <p className="splat-web-line">
            {found("button")}.onclick = () =&gt; &#123;
          </p>
          {state.js.map((act, at) => (
            <ActLines key={at} act={act} at={at} locked={locked} send={send} />
          ))}
          <p className="splat-web-line">&#125;;</p>
        </>
      )}
    </Panel>
  );
}

/** A style from the page's CSS, as React sets it. */
const STYLE_NAMES: Record<PageStyle, keyof CSSProperties> = {
  color: "color",
  background: "background",
  "font-size": "fontSize",
  "text-align": "textAlign",
  "font-family": "fontFamily",
};

function styled(style: Partial<Record<PageStyle, string>>): CSSProperties {
  return Object.fromEntries(
    Object.entries(style).map(([name, value]) => [
      STYLE_NAMES[name as PageStyle],
      value,
    ]),
  );
}

/** One part of the made page. Its words are only ever shown as words. */
function Part({
  part,
  onPress,
  onLink,
}: {
  part: ShownPart;
  onPress: () => void;
  onLink: (href: string) => void;
}) {
  const style = styled(part.style);
  if (part.tag === "img")
    return (
      <div className="splat-web-made-img" style={style}>
        <Shape shape={part.picture ?? "star"} label={part.text} />
      </div>
    );
  if (part.tag === "button")
    return (
      <div style={{ textAlign: style.textAlign }}>
        <button
          type="button"
          className="splat-web-made-button"
          style={style}
          onClick={onPress}
        >
          {part.text}
        </button>
      </div>
    );
  if (part.tag === "a")
    return (
      <div style={{ textAlign: style.textAlign }}>
        <button
          type="button"
          className="splat-web-made-a"
          style={style}
          onClick={() => onLink(part.href ?? "")}
        >
          {part.text}
        </button>
      </div>
    );
  return (
    <div
      className={
        part.tag === "h1"
          ? "splat-web-made-h1"
          : part.tag === "h2"
            ? "splat-web-made-h2"
            : undefined
      }
      role={part.tag === "p" ? undefined : "heading"}
      aria-level={part.tag === "h1" ? 3 : part.tag === "h2" ? 4 : undefined}
      style={style}
    >
      {part.text}
    </div>
  );
}

/**
 * A small web page over the HTML, CSS and JavaScript it is made of. Change
 * a tag, a word, a color or what a press does, and the page changes. Nothing
 * typed is ever run.
 */
export function WebPageMaker({
  game,
  title = "Web page maker",
  ...page
}: WebPageMakerProps) {
  const [state, change] = useReducer(
    (now: PageState, action: PageAction) => pageChange(game, now, action),
    game,
    pageStart,
  );
  const [note, setNote] = useState("");
  const goals = pageGoals(game, state);
  const hasGoal = goals.length > 0;
  const done = hasGoal && goals.every(Boolean);
  const toy = useToy({ ...page, hasGoal, done });
  const shown = pageShown(state);
  const locked = game.locked ?? false;
  const reached = goals.filter(Boolean).length;

  const send: Send = (action) => {
    change(action);
    setNote("");
    toy.used();
  };

  const press = () => {
    send("press");
    if (state.js.length === 0)
      setNote("Nothing happened. This page has no JavaScript.");
    else if (!state.jsOn)
      setNote("Nothing happened. JavaScript is switched off.");
  };

  const startAgain = () => {
    change("again");
    setNote("");
    toy.rootRef.current?.focus();
  };

  return (
    <WidgetFrame
      title={title}
      kind="The web"
      {...toy.frame}
      label={`Web page maker: ${game.name}. ${game.about}`}
      stageRatio={toy.narrow ? 0.5 : 1.45}
      minWidth={toy.narrow ? 4000 : 680}
      layoutKey={`${toy.narrow ? "narrow" : "wide"} ${game.id} ${hasGoal}`}
      bar={
        <>
          <FrameProgress>
            {hasGoal ? `${reached} of ${goals.length}` : "Free play"}
          </FrameProgress>
          <FrameButton
            icon={faRotateLeft}
            title="Put the page back as it was"
            onClick={startAgain}
          >
            Start again
          </FrameButton>
        </>
      }
    >
      <div className="splat-web" data-narrow={toy.narrow ? "" : undefined}>
        <p className="splat-web-about">{game.about}</p>
        {hasGoal ? (
          <Checklist
            label="What the page has to show"
            items={(game.goals ?? []).map((goal, at) => ({
              words: pageGoalWords(goal),
              done: Boolean(goals[at]),
            }))}
          />
        ) : null}
        <div className="splat-web-maker">
          <PretendBrowser site={game.site} onReload={() => send("reload")}>
            <div className="splat-web-made" style={styled(shown.body)}>
              {shown.parts.map((part, at) => (
                <Part
                  key={at}
                  part={part}
                  onPress={press}
                  onLink={(href) =>
                    setNote(
                      `A real link would take you to ${href}. A pretend link goes nowhere.`,
                    )
                  }
                />
              ))}
            </div>
          </PretendBrowser>
          <div className="splat-web-panels">
            <HtmlPanel state={state} locked={locked} send={send} />
            <CssPanel state={state} locked={locked} send={send} />
            <JsPanel state={state} locked={locked} send={send} />
          </div>
        </div>
        <Says good={done ? true : undefined}>
          {done ? "Every one is checked. You made the page!" : note}
        </Says>
      </div>
    </WidgetFrame>
  );
}
