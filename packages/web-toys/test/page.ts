import { JSDOM } from "jsdom";
import type { ReactNode } from "react";

/**
 * A pretend page to draw on. React reads the page as it loads, so this file
 * is imported before it.
 */
const { window } = new JSDOM("<!doctype html><body></body>", {
  url: "https://example.test/",
  pretendToBeVisual: true,
});

Object.assign(window, {
  matchMedia: () => ({
    matches: false,
    addEventListener() {},
    removeEventListener() {},
  }),
});
// jsdom lays nothing out, so nothing changes size or scrolls.
window.HTMLElement.prototype.scrollIntoView = () => {};
Object.assign(window.SVGElement.prototype, { getScreenCTM: () => null });
Object.assign(globalThis, {
  window,
  document: window.document,
  localStorage: window.localStorage,
  getComputedStyle: window.getComputedStyle.bind(window),
  requestAnimationFrame: window.requestAnimationFrame.bind(window),
  cancelAnimationFrame: window.cancelAnimationFrame.bind(window),
  MutationObserver: window.MutationObserver,
  ResizeObserver: class {
    observe() {}
    disconnect() {}
  },
  HTMLElement: window.HTMLElement,
  IS_REACT_ACT_ENVIRONMENT: true,
});

const React = await import("react");
export const { act } = React;
// Where @splatlabsgames/ui is source and not built, its JSX asks for this.
Object.assign(globalThis, { React });
const { createRoot } = await import("react-dom/client");

let shown: ReturnType<typeof createRoot> | null = null;

/** Draws `node` on an empty page, or draws the same thing again with it. */
export async function draw(node: ReactNode, { again = false } = {}) {
  await act(async () => {
    if (!again) {
      shown?.unmount();
      const room = window.document.createElement("div");
      window.document.body.replaceChildren(room);
      shown = createRoot(room);
    }
    shown!.render(node);
  });
}

/** What there is to press with this name, as a screen reader finds it. */
export function named(name: string | RegExp): Element {
  const found = [
    ...window.document.querySelectorAll(
      "button, input, select, [role='button'], [role='switch'], [role='checkbox']",
    ),
  ].find((one) => {
    const says = one.getAttribute("aria-label") ?? one.textContent!.trim();
    return typeof name === "string" ? says === name : name.test(says);
  });
  if (!found) throw new Error(`There is nothing called ${name} to press.`);
  return found;
}

export async function press(...names: (string | RegExp)[]) {
  for (const name of names)
    await act(async () => {
      named(name).dispatchEvent(
        new window.MouseEvent("click", { bubbles: true, cancelable: true }),
      );
    });
}

export async function key(name: string | RegExp, pressed: string) {
  await act(async () => {
    named(name).dispatchEvent(
      new window.KeyboardEvent("keydown", { key: pressed, bubbles: true }),
    );
  });
}

/** Types `text` into the box with this name, in place of what is there. */
export async function type(name: string | RegExp, text: string) {
  const box = named(name) as HTMLInputElement;
  await act(async () => {
    // React watches the box's own setter, so it is the one to use.
    Object.getOwnPropertyDescriptor(
      window.HTMLInputElement.prototype,
      "value",
    )!.set!.call(box, text);
    box.dispatchEvent(new window.Event("input", { bubbles: true }));
  });
}

/** Picks `value` in the list with this name. */
export async function choose(name: string | RegExp, value: string) {
  const list = named(name) as HTMLSelectElement;
  await act(async () => {
    Object.getOwnPropertyDescriptor(
      window.HTMLSelectElement.prototype,
      "value",
    )!.set!.call(list, value);
    list.dispatchEvent(new window.Event("change", { bubbles: true }));
  });
}

export const find = (selector: string) =>
  window.document.querySelector(selector);
export const words = (selector = "body") => find(selector)?.textContent ?? "";
