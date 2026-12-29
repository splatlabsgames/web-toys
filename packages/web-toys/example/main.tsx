import { useSyncExternalStore, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import {
  PAGE_EXAMPLES,
  POPUP_EXAMPLES,
  PretendPopups,
  PretendSearch,
  SEARCH_EXAMPLES,
  WebPageMaker,
} from "@splatlabsgames/web-toys";
import "@splatlabsgames/ui/styles.css";
import "@splatlabsgames/web-toys/styles.css";
import "./page.css";

type Shown = { id: string; name: string; draw: () => ReactNode };

const GROUPS: { name: string; items: Shown[] }[] = [
  {
    name: "Pretend pop-ups",
    items: POPUP_EXAMPLES.map((game) => ({
      id: game.id,
      name: game.name,
      draw: () => <PretendPopups game={game} />,
    })),
  },
  {
    name: "Web page maker",
    items: PAGE_EXAMPLES.map((game) => ({
      id: game.id,
      name: game.name,
      draw: () => <WebPageMaker game={game} />,
    })),
  },
  {
    name: "Pretend search",
    items: SEARCH_EXAMPLES.map((game) => ({
      id: game.id,
      name: game.name,
      draw: () => <PretendSearch game={game} />,
    })),
  },
];

/** What the address names after its "#", or the first pop-up. */
function useShown(): Shown {
  const hash = useSyncExternalStore(
    (changed) => {
      window.addEventListener("hashchange", changed);
      return () => window.removeEventListener("hashchange", changed);
    },
    () => window.location.hash.slice(1),
  );
  const all = GROUPS.flatMap((group) => group.items);
  return all.find((item) => item.id === hash) ?? all[0]!;
}

function Example() {
  const shown = useShown();
  return (
    <main>
      <h1>Web toys</h1>
      <nav aria-label="What to try">
        {GROUPS.map((group) => (
          // Each row is a name, and what is in it.
          <Row key={group.name} group={group} shown={shown} />
        ))}
      </nav>
      {/* A new key for each one, so that it opens afresh. */}
      <div key={shown.id}>{shown.draw()}</div>
    </main>
  );
}

function Row({
  group,
  shown,
}: {
  group: (typeof GROUPS)[number];
  shown: Shown;
}) {
  return (
    <>
      <h2>{group.name}</h2>
      <ul>
        {group.items.map((item) => (
          <li key={item.id}>
            <a
              href={`#${item.id}`}
              aria-current={item === shown ? "page" : undefined}
            >
              {item.name}
            </a>
          </li>
        ))}
      </ul>
    </>
  );
}

createRoot(document.getElementById("page")!).render(<Example />);
