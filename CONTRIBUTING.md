# Contributing

## Setup

You need Node 22.12 or newer. `corepack enable` gets you the right pnpm.

```bash
pnpm install
pnpm example  # shows the example page, and again after each change
pnpm check    # format, lint, types, tests, and the package as it is published
```

## Good to know

- **The engine is on its own.** `packages/web-toys/src/engine` is what the
  toys do: plain functions with no React and no browser. The rest draws it.
- **Nothing typed is ever run.** The web page maker reads a small set of tags,
  styles and one-line actions itself, and draws the page as React elements.
  There is no `innerHTML`, no `eval` and no iframe.
- **Nothing is a real site.** The sites are made up, their addresses end in
  `.example`, and nothing goes on the network.
- **It talks to kids.** Words are short and plain, and say what to do next.
- **Everyone can use it.** Whatever the mouse does, the keyboard does too, and
  a screen reader is told what happened. Nothing moves by itself in the Calm
  and High contrast looks.
- **The title bar, buttons, drawers and colors** are in
  [`@splatlabsgames/ui`](https://github.com/splatlabsgames/ui). A toy that
  needs a new one gets it added there.
- **The README runs.** Each `tsx` block in the package's README is a whole
  file, which the tests draw.
- **Changes are noted.** Add a line under `## Unreleased` in
  `packages/web-toys/CHANGELOG.md`.

Splat Labs uses this package, and it is developed in a private repository.
Changes made there are copied here, so some commits hold several changes at
once. Pull requests are welcome, and are copied back the same way.

## Releasing

For maintainers. Releases are made on GitHub:

1. Check that the changelog has notes under `## Unreleased`.
2. Go to **Actions**, then **Publish to npm**, then **Run workflow**.
3. Pick `patch`, `minor` or `major`. While the version starts with `0.`, use
   `minor` for a breaking change. `major` makes it 1.0.0.

To see what would happen first, tick **Dry run**.

If publishing fails after the version was committed, use **Re-run failed
jobs**. It publishes the same version, without raising it again.

npm trusts this repository's `publish.yml` workflow, so there is no token to
look after. If that file is renamed, change its name in the package's settings
on npm too.

### Publishing by hand

From an up-to-date `main`, signed in with `npm login`:

```bash
node scripts/release.mjs --bump patch
pnpm check
git commit -am "Release 0.1.1"
git tag v0.1.1
git push origin main v0.1.1
cd packages/web-toys
pnpm publish
```

The first line raises the version and dates the changelog. Use the version it
prints in the commit and the tag. `pnpm publish --dry-run` shows what would be
sent.

Use `pnpm publish`, not `npm publish`. In this repository the package points at
its TypeScript source. pnpm points it at the built `dist` folder, and npm
doesn't, so what npm sends can't be used.
