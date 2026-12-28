"use client";

import type { MouseEvent } from "react";
import { Moon, Sun } from "lucide-react";

/** Dark is the default; the choice is applied before first paint by the script in layout.tsx. */
function switchTheme() {
  const root = document.documentElement;
  const next = root.dataset.theme === "light" ? "dark" : "light";
  root.dataset.theme = next;
  try {
    localStorage.setItem("theme", next);
  } catch {
    // Private browsing can block storage; the choice then lasts for this visit.
  }
}

export function ThemeToggle() {
  const toggle = (event: MouseEvent<HTMLButtonElement>) => {
    // Older browsers and visitors who prefer less motion get the change at once.
    if (!document.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return switchTheme();
    const box = event.currentTarget.getBoundingClientRect();
    const x = box.left + box.width / 2;
    const y = box.top + box.height / 2;
    const reach = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    document.startViewTransition(switchTheme).ready.then(
      () => document.documentElement.animate(
        { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${reach}px at ${x}px ${y}px)`] },
        { duration: 750, easing: "cubic-bezier(.65, 0, .35, 1)", pseudoElement: "::view-transition-new(root)" },
      ),
      () => undefined, // skipped by a second click; the theme has still changed
    );
  };
  return (
    <button type="button" className="theme-toggle" aria-label="Switch between light and dark mode" title="Light or dark mode" onClick={toggle}>
      <Sun className="theme-sun" size={19} aria-hidden="true" /><Moon className="theme-moon" size={19} aria-hidden="true" />
    </button>
  );
}
