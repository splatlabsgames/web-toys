/** Uses the toys as npm would give them (see packed.mjs). */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { smokePacked } from "./packed.mjs";

const packageDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
// Where the shared parts are edited beside the toys, theirs may be newer than
// npm's.
const ui = path.join(packageDir, "../ui");

smokePacked({
  packageDir,
  beside: fs.existsSync(ui) ? [ui] : [],
  documents: ["README.md"],
  check: `
const engine = await import("@splatlabsgames/web-toys/engine");
const { PretendSearch } = await import("@splatlabsgames/web-toys/search");
const game = engine.SEARCH_EXAMPLES[0];
const end = engine
  .searchAnswer(game)
  .reduce(
    (state, action) => engine.searchChange(game, state, action),
    engine.SEARCH_START,
  );
assert.equal(engine.searchDone(game, end), true);
const drawn = renderToString(createElement(PretendSearch, { game }));
assert.match(drawn, /Pretend search/);
`,
});
