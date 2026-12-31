# Changelog

All notable changes to `@splatlabsgames/web-toys` are listed here. While the
version starts with `0.`, any release may change the API.

## Unreleased

## 0.1.2 (2026-12-31)

- The pretend browser round each toy now comes from `@splatlabsgames/ui`, and
  works as it did. Its class names now start with `splat-browser` in place of
  `splat-web`, if your own styles name them.

## 0.1.1 (2026-12-29)

The first release made from GitHub. The code is the same as 0.1.0's.

## 0.1.0 (2026-12-29)

Three toys about the web, from Splat Labs.

- `PretendPopups`: a robot check, a word to type before something is deleted,
  an OK button that waits, and pop-ups made to trick you. Each says why a site
  does it.
- `WebPageMaker`: a small page over its HTML, CSS and JavaScript, with a
  switch for the CSS and one for the JavaScript. Nothing typed is ever run.
- `PretendSearch`: a search page over a handful of made-up web pages, with ads,
  words in quotes and a minus.
- `POPUP_EXAMPLES`, `PAGE_EXAMPLES` and `SEARCH_EXAMPLES`: games to start with.
- `./engine`: all of what they do, without React.
- Their buttons, switches, lists, boxes and drawers are the parts of
  `@splatlabsgames/ui`, so they look like the other Splat Labs widgets in every
  look. Only what is inside the pretend browser is drawn here.
