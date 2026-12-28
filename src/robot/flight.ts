// Decides where Nebo and its speech bubble float: along the bottom of the window, on the side away from what is being read.
// Positions are in screen pixels and are read from the page as it is right now.

export type Spot = { x: number; y: number; size: number };
export type Side = "left" | "right";
export type Size = { width: number; height: number };

const PHONE = 760;
const GAP = 12; // between the panel and the bottom of the window; matches nebo.css
const TO_TOP = 58; // the "back to top" button in the right corner
const REACH = 0.95; // room for Nebo and the bubble's tail, in Nebo sizes
const PROFILE = 336; // the open profile panel on wide screens (21rem)

export const SECTIONS = ["about", "projects", "experience", "skills", "certifications", "contact"] as const;
export type SectionId = (typeof SECTIONS)[number];

/** The quieter side of each section, for when nothing particular is being read. */
const QUIET: Record<SectionId, Side> = { about: "right", projects: "right", experience: "right", skills: "left", certifications: "left", contact: "right" };

export const isPhone = (width: number) => width < PHONE;
const neboSize = (width: number, height: number) => (isPhone(width) ? Math.min(88, width * 0.24) : Math.min(144 + Math.max(0, width - 1600) * 0.04, height * 0.165));

/** The section the visitor is reading. */
export function currentSection(height: number): SectionId {
  let found: SectionId = "about";
  for (const id of SECTIONS) {
    const top = document.getElementById(id)?.getBoundingClientRect().top;
    if (top !== undefined && top < height * 0.5) found = id;
  }
  const page = document.documentElement;
  return window.scrollY + height >= page.scrollHeight - 40 ? "contact" : found;
}

/** The side away from this element, or its section's quiet side when it is central or fills the width. */
export function sideAwayFrom(element: Element, width: number): Side {
  const box = element.getBoundingClientRect();
  const offset = box.left + box.width / 2 - width / 2;
  if (box.width && box.width < width * 0.6 && Math.abs(offset) > width * 0.06) return offset < 0 ? "right" : "left";
  const section = element.closest("main > section")?.id as SectionId | undefined;
  return (section && QUIET[section]) ?? "right";
}

/** The project, job or education card at the reading line. Beside each other, the one nearer the pointer counts. */
export function cardInView(height: number, pointerX: number): HTMLElement | null {
  let best: HTMLElement | null = null;
  let distance = Infinity;
  for (const card of document.querySelectorAll<HTMLElement>("#projects .project-card:not([hidden]), #experience [id^='job-'], #education")) {
    const box = card.getBoundingClientRect();
    // Browsers still measure cards inside a closed "Earlier internships" list.
    if (!box.height || card.closest("details:not([open])") || box.top > height * 0.45 || box.bottom < height * 0.45) continue;
    const away = Math.max(box.left - pointerX, pointerX - box.right, 0);
    if (away < distance) [best, distance] = [card, away];
  }
  return best;
}

export type Place = { nebo: Spot; panel: { x: number; y: number }; beside: boolean };

/**
 * Nebo stands at the outer edge with the speech bubble beside its head. `shift` runs from 0 (left) to 1 (right), so the
 * bubble glides between the two places. When a phone is too narrow for both, Nebo stands on top of the bubble.
 */
export function placeAt(side: Side, shift: number, width: number, height: number, panel: Size, profileOpen: boolean): Place {
  const size = neboSize(width, height);
  const phone = isPhone(width);
  if (panel.width + size * REACH + 16 > width) {
    const x = side === "left" ? size * 0.62 : width - size * 0.62;
    const y = height - GAP - panel.height;
    return { nebo: { x, y: y - size * 0.4, size }, panel: { x: (width - panel.width) / 2, y }, beside: false };
  }
  // On very wide screens stay near the content instead of the far corners.
  const page = document.getElementById("about")?.getBoundingClientRect();
  const unit = size * REACH + panel.width + 16;
  const left = Math.max(profileOpen && width >= 1100 ? PROFILE + 8 : 8, (page?.left ?? 0) - unit);
  const right = Math.min(width - (phone ? 8 : TO_TOP), (page?.right ?? width) + unit);
  const from = left + size * REACH;
  const to = right - size * REACH - panel.width;
  return {
    nebo: { x: side === "left" ? left + size * 0.46 : right - size * 0.46, y: height - size * 0.5 - GAP, size },
    // A small bubble is lifted to the height of Nebo's head.
    panel: { x: from + (to - from) * shift, y: height - GAP - Math.max(panel.height, size * 0.88) },
    beside: true,
  };
}

/** Where the tail leaves the bubble, and the way it points (in degrees; 0 is right). */
export function tailAt(nebo: Spot, place: Place, panel: Size): { x: number; y: number; turn: number } {
  const inward = place.panel.x + panel.width / 2 > nebo.x;
  if (!place.beside) return { x: nebo.x + (inward ? 1 : -1) * nebo.size * 0.5, y: place.panel.y, turn: -90 };
  const y = Math.min(place.panel.y + panel.height - 18, Math.max(place.panel.y + 18, nebo.y - nebo.size * 0.16));
  return { x: inward ? place.panel.x : place.panel.x + panel.width, y, turn: inward ? 180 : 0 };
}

/** Asleep in the corner, above the "back to top" button on wide screens. */
export function restSpot(width: number, height: number): Spot {
  const size = neboSize(width, height) * 0.8;
  return { x: width - size * 0.5 - 8, y: height - size * 0.5 - (isPhone(width) ? 8 : 62), size };
}

/** Next to one skill in the galaxy. */
export function skillSpot(rect: DOMRect, width: number, height: number): Spot {
  const size = neboSize(width, height) * 0.78;
  const centre = rect.left + rect.width / 2;
  const side = centre < width / 2 ? -1 : 1;
  return { x: Math.min(width - size * 0.4, Math.max(size * 0.4, centre + side * size * 0.62)), y: rect.top + rect.height * 0.2, size };
}
