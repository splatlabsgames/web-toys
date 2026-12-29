/**
 * Gives the package its next version, and turns the changelog's "Unreleased"
 * notes into that version's. The publishing workflow commits what this
 * changes and publishes it.
 *
 *   node scripts/release.mjs --bump patch
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const FOLDER = "packages/web-toys";
const BUMPS = ["patch", "minor", "major"];

/** Something the person releasing has to put right first. */
export class ReleaseProblem extends Error {}

export function nextVersion(version, bump) {
  const parts = /^(\d+)\.(\d+)\.(\d+)$/.exec(version);
  if (!parts)
    throw new ReleaseProblem(`"${version}" isn't a plain x.y.z version.`);
  const [major, minor, patch] = parts.slice(1).map(Number);
  if (bump === "major") return `${major + 1}.0.0`;
  if (bump === "minor") return `${major}.${minor + 1}.0`;
  if (bump === "patch") return `${major}.${minor}.${patch + 1}`;
  throw new ReleaseProblem(`"${bump}" isn't one of: ${BUMPS.join(", ")}.`);
}

/** The changelog with its Unreleased notes under `version`. */
export function datedChangelog(changelog, version, today) {
  const [before, after] = changelog.split(/^## Unreleased[ \t]*$/m);
  const next = after?.search(/^## /m) ?? -1;
  const notes = (next < 0 ? after : after.slice(0, next))?.trim();
  if (!notes)
    throw new ReleaseProblem(
      `${FOLDER}/CHANGELOG.md has no notes under "## Unreleased". Write what changed there first.`,
    );
  const older = next < 0 ? "" : `\n${after.slice(next)}`;
  return `${before}## Unreleased\n\n## ${version} (${today})\n\n${notes}\n${older}`;
}

/** Changes the files, once everything has been checked. */
export function release({ root, bump, today }) {
  const manifestFile = path.join(root, FOLDER, "package.json");
  const changelogFile = path.join(root, FOLDER, "CHANGELOG.md");
  const manifest = fs.readFileSync(manifestFile, "utf8");
  const { version: old } = JSON.parse(manifest);
  const version = nextVersion(old, bump);
  const changelog = datedChangelog(
    fs.readFileSync(changelogFile, "utf8"),
    version,
    today,
  );
  fs.writeFileSync(
    manifestFile,
    manifest.replace(`"version": "${old}"`, `"version": "${version}"`),
  );
  fs.writeFileSync(changelogFile, changelog);
  return version;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { values } = parseArgs({ options: { bump: { type: "string" } } });
  try {
    const version = release({
      root: path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."),
      bump: values.bump ?? "",
      today: new Date().toISOString().slice(0, 10),
    });
    console.log(version);
    if (process.env.GITHUB_OUTPUT)
      fs.appendFileSync(process.env.GITHUB_OUTPUT, `version=${version}\n`);
  } catch (error) {
    if (!(error instanceof ReleaseProblem)) throw error;
    console.error(`::error::${error.message}`);
    process.exitCode = 1;
  }
}
