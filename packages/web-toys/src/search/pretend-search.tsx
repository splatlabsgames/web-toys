"use client";

import { useReducer } from "react";
import {
  faMagnifyingGlass,
  faRotateLeft,
} from "@fortawesome/free-solid-svg-icons";
import {
  Button,
  FrameButton,
  FrameProgress,
  Says,
  TextBox,
  WidgetFrame,
  useToy,
  type ToyProps,
} from "@splatlabsgames/ui";

import { PretendBrowser } from "../browser";
import {
  SEARCH_START,
  searchChange,
  searchDone,
  searchSays,
  searchShown,
  type SearchAction,
  type SearchGame,
  type SearchPage,
  type SearchResult,
  type SearchState,
} from "../engine";

export type PretendSearchProps = ToyProps & {
  /** The made-up pages, the question, and its answer. */
  game: SearchGame;
};

/** The pretend search page's own address. */
const SEARCH_SITE = "search.example";

function Results({
  results,
  asked,
  onOpen,
}: {
  results: SearchResult[];
  asked: string | null;
  onOpen: (id: string) => void;
}) {
  if (asked === null)
    return (
      <p className="splat-web-key">Type a few key words, then press Search.</p>
    );
  if (results.length === 0)
    return (
      <p className="splat-web-key" aria-live="polite">
        Nothing matched &quot;{asked}&quot;. Try fewer words, or other words.
      </p>
    );
  return (
    <ol
      className="splat-web-results"
      aria-label={`Results for ${asked}`}
      aria-live="polite"
    >
      {results.map(({ page, snippet }) => (
        <li key={page.id}>
          <p className="splat-web-result-site">
            {page.ad ? <span className="splat-web-ad">Ad</span> : null}
            https://{page.site}
          </p>
          <button
            type="button"
            className="splat-web-result-title"
            onClick={() => onOpen(page.id)}
          >
            {page.title}
          </button>
          <p className="splat-web-snippet">
            {snippet.map((piece, at) =>
              piece.hit ? <strong key={at}>{piece.text}</strong> : piece.text,
            )}
          </p>
        </li>
      ))}
    </ol>
  );
}

function OpenPage({ page }: { page: SearchPage }) {
  return (
    <div className="splat-web-article">
      {page.ad ? (
        <p className="splat-web-result-site">
          <span className="splat-web-ad">Ad</span> Somebody paid for this page
          to come first.
        </p>
      ) : null}
      <p className="splat-web-page-title" role="heading" aria-level={3}>
        {page.title}
      </p>
      {page.by || page.when ? (
        <p className="splat-web-byline">
          {[page.by ? `By ${page.by}` : null, page.when]
            .filter(Boolean)
            .join(" · ")}
        </p>
      ) : null}
      {page.words.map((paragraph) => (
        <p key={paragraph}>{paragraph}</p>
      ))}
    </div>
  );
}

/**
 * A pretend search page over a handful of made-up web pages. Type key words,
 * read the results, open a page, and answer the question from what it says.
 * Words in "quotes" are found just so, and a -word leaves pages out.
 */
export function PretendSearch({
  game,
  title = "Pretend search",
  ...page
}: PretendSearchProps) {
  const [state, change] = useReducer(
    (now: SearchState, action: SearchAction) => searchChange(game, now, action),
    SEARCH_START,
  );
  const done = searchDone(game, state);
  const toy = useToy({ ...page, hasGoal: true, done });
  const results = searchShown(game, state);
  const open = game.pages.find((each) => each.id === state.open);
  const says = searchSays(game, state);

  const send = (action: SearchAction) => {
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
      label={`Pretend search: ${game.name}. ${game.about}`}
      stageRatio={toy.narrow ? 0.6 : 1.3}
      minWidth={toy.narrow ? 4000 : 560}
      layoutKey={`${toy.narrow ? "narrow" : "wide"} ${game.id}`}
      bar={
        <>
          <FrameProgress>
            {state.opened.length === 1
              ? "1 page read"
              : `${state.opened.length} pages read`}
          </FrameProgress>
          <FrameButton
            icon={faRotateLeft}
            title="Clear the search and start again"
            onClick={startAgain}
          >
            Start again
          </FrameButton>
        </>
      }
    >
      <div className="splat-web" data-narrow={toy.narrow ? "" : undefined}>
        <p className="splat-web-about">{game.about}</p>
        <PretendBrowser
          site={open ? open.site : SEARCH_SITE}
          path={
            open || state.asked === null
              ? "/"
              : `/?q=${encodeURIComponent(state.asked)}`
          }
          onBack={open ? () => send("back") : undefined}
        >
          {open ? (
            <OpenPage page={open} />
          ) : (
            <div className="splat-web-search">
              <form
                className="splat-web-search-box"
                role="search"
                onSubmit={(event) => {
                  event.preventDefault();
                  send("search");
                }}
              >
                <TextBox
                  label="Search the pretend web"
                  hint="Search the pretend web"
                  value={state.typed}
                  onType={(typed) => send({ type: typed })}
                />
                <Button look="main" type="submit" icon={faMagnifyingGlass}>
                  Search
                </Button>
              </form>
              <Results
                results={results}
                asked={state.asked}
                onOpen={(id) => send({ open: id })}
              />
            </div>
          )}
        </PretendBrowser>
        <div
          className="splat-web-question"
          role="group"
          aria-label="The question"
        >
          <p className="splat-web-ask">{game.ask}</p>
          <div className="splat-web-answers">
            {game.answers.map((answer, at) => (
              <Button
                key={answer}
                pressed={state.picked === at}
                onClick={() => send({ pick: at })}
              >
                {answer}
              </Button>
            ))}
          </div>
        </div>
        <Says good={says?.good}>{says?.words ?? ""}</Says>
      </div>
    </WidgetFrame>
  );
}
