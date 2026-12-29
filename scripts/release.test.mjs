import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";

import { datedChangelog, nextVersion, release } from "./release.mjs";

const today = "2027-01-02";

test("each bump raises its own part and clears the ones after", () => {
  assert.equal(nextVersion("0.2.3", "patch"), "0.2.4");
  assert.equal(nextVersion("0.2.3", "minor"), "0.3.0");
  assert.equal(nextVersion("0.2.3", "major"), "1.0.0");
  assert.throws(() => nextVersion("0.2.3", "huge"), /isn't one of/);
  assert.throws(() => nextVersion("0.2.3-beta", "patch"), /plain x\.y\.z/);
});

test("the Unreleased notes become the version's, and the older ones stay", () => {
  assert.equal(
    datedChangelog(
      "# Changelog\n\n## Unreleased\n\n- New.\n\n## 0.1.0 (then)\n\n- Old.\n",
      "0.1.1",
      today,
    ),
    "# Changelog\n\n## Unreleased\n\n## 0.1.1 (2027-01-02)\n\n- New.\n\n## 0.1.0 (then)\n\n- Old.\n",
  );
  for (const none of [
    "# Changelog\n",
    "# Changelog\n\n## Unreleased\n\n## 0.1.0 (then)\n\n- Old.\n",
  ])
    assert.throws(() => datedChangelog(none, "0.1.1", today), /no notes/);
});

test("a release changes the version and the changelog, or neither", (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "release-test-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const folder = path.join(root, "packages/web-toys");
  const file = (name) => path.join(folder, name);
  fs.mkdirSync(folder, { recursive: true });
  fs.writeFileSync(file("package.json"), '{\n  "version": "0.1.0"\n}\n');
  fs.writeFileSync(file("CHANGELOG.md"), "# Changelog\n");
  assert.throws(() => release({ root, bump: "patch", today }), /no notes/);
  assert.match(fs.readFileSync(file("package.json"), "utf8"), /0\.1\.0/);

  fs.writeFileSync(file("CHANGELOG.md"), "## Unreleased\n\n- New.\n");
  assert.equal(release({ root, bump: "minor", today }), "0.2.0");
  assert.match(fs.readFileSync(file("package.json"), "utf8"), /0\.2\.0/);
  assert.match(fs.readFileSync(file("CHANGELOG.md"), "utf8"), /## 0\.2\.0/);
});
