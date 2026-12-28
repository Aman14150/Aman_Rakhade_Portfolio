// Moves the page to a target and draws the "detected field" marker around it.

const MARK_MS = 12000;
const SCROLL_KEYS = new Set(["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "]);
let marked: HTMLElement | null = null;
let clearTimer = 0;
let current = 0;

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** True when the event means the visitor is moving the page themselves. */
export function isOwnMove(event: Event): boolean {
  const target = event.target as Element | null;
  if (target?.closest?.(".nebo-ui")) return false;
  if (event.type === "keydown") {
    if (target?.closest?.("input, textarea")) return false;
    if (target?.closest?.("button, a, summary") && (event as KeyboardEvent).key === " ") return false;
    return SCROLL_KEYS.has((event as KeyboardEvent).key);
  }
  if (event.type === "click") return Boolean(target?.closest?.("a[href^='#'], summary, .skills-galaxy button"));
  return true;
}
export const OWN_MOVES = ["wheel", "touchmove", "keydown", "click"] as const;

/** Leaves the page where it is; a marker that hasn't been drawn yet won't be. */
export function cancelMove(): void {
  current += 1;
}

export function clearMark(): void {
  cancelMove();
  window.clearTimeout(clearTimer);
  marked?.removeAttribute("data-mark");
  marked = null;
}

/** Resolves when the page has stopped moving. */
export async function showOnPage(target: string, label: string): Promise<void> {
  clearMark();
  const move = current;
  const element = document.getElementById(target);
  if (!element) return;
  // Open anything the target is folded away in.
  for (let fold = element.closest("details"); fold; fold = fold.parentElement?.closest("details") ?? null) fold.open = true;

  const onOwnMove = (event: Event) => {
    if (move === current && isOwnMove(event)) cancelMove();
  };
  // Start listening after the click that asked for this move has finished.
  const listening = window.setTimeout(() => OWN_MOVES.forEach((name) => window.addEventListener(name, onOwnMove, { passive: true })), 0);

  try {
    // Opening the answer changes the page's spacing; wait for that layout before measuring anything.
    await frames(2);
    const smooth = !reducedMotion();
    // A second pass corrects the position if the layout shifted on the way (images, opened details).
    for (let pass = 0; pass < 2 && move === current; pass += 1) {
      // Tall targets start at their top; short ones sit in the middle of the space above Nebo's answer
      // (nebo.css sets that space as the page's scroll padding).
      const block = element.offsetHeight > window.innerHeight * 0.42 ? "start" : "center";
      const before = window.scrollY;
      element.scrollIntoView({ behavior: smooth ? "smooth" : "instant", block });
      await (smooth ? scrollSettled(before) : frames(1));
      const { top } = element.getBoundingClientRect();
      if (top >= 0 && top < window.innerHeight * 0.6) break;
    }
  } finally {
    window.clearTimeout(listening);
    OWN_MOVES.forEach((name) => window.removeEventListener(name, onOwnMove));
  }
  if (move !== current) return;

  element.setAttribute("data-mark", label);
  marked = element;
  clearTimer = window.setTimeout(clearMark, MARK_MS);
}

async function frames(count: number): Promise<void> {
  for (let index = 0; index < count; index += 1) await new Promise((resolve) => window.requestAnimationFrame(resolve));
}

function scrollSettled(startY: number): Promise<void> {
  return new Promise((resolve) => {
    let last = startY;
    let still = 0;
    const started = performance.now();
    const tick = () => {
      const moved = Math.abs(window.scrollY - last) > 0.5;
      last = window.scrollY;
      still = moved ? 0 : still + 1;
      if (still > 8 || performance.now() - started > 2500) resolve();
      else window.requestAnimationFrame(tick);
    };
    window.requestAnimationFrame(tick);
  });
}
