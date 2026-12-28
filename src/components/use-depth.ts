"use client";

import { useEffect } from "react";

const SCENES = ".hero-illustration, .project-visual, .identity-avatar-shell";
const MAX = 9; // degrees

/** Pictures turn gently towards the pointer. Their layers sit at different depths (see depth.css); text never tilts. */
export function useDepth() {
  useEffect(() => {
    const allowed = window.matchMedia("(pointer: fine) and (prefers-reduced-motion: no-preference)");
    let current: HTMLElement | null = null;
    const rest = () => {
      current?.style.removeProperty("--turn-x");
      current?.style.removeProperty("--turn-y");
      current = null;
    };
    const onMove = (event: PointerEvent) => {
      if (!allowed.matches) return;
      const area = (event.target as Element).closest?.<HTMLElement>(".hero-section, .project-card, .identity-summary-card");
      const scene = area?.querySelector<HTMLElement>(SCENES) ?? null;
      if (scene !== current) rest();
      if (!scene || !area) return;
      current = scene;
      const box = area.getBoundingClientRect();
      scene.style.setProperty("--turn-y", `${(((event.clientX - box.left) / box.width - 0.5) * 2 * MAX).toFixed(2)}deg`);
      scene.style.setProperty("--turn-x", `${(((event.clientY - box.top) / box.height - 0.5) * -1.4 * MAX).toFixed(2)}deg`);
    };
    document.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", rest);
    return () => {
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", rest);
      rest();
    };
  }, []);
}
