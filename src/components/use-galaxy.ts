"use client";

import { useEffect, useRef, type RefObject } from "react";

/** Seconds for one trip around each orbit. The middle one runs backwards. */
const TRIP = [46, -60, 78];
const FRONT = Math.PI / 2;
const TURN = Math.PI * 2;
/** How far the galaxy leans towards the viewer: [least, most, start]. Phones are tall, so they lean it more. */
const TILT = { wide: [0.12, 0.42, 0.3], small: [0.3, 0.72, 0.55] };
const shortest = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));

type Options = { paused: boolean; focus?: string; tone: string };

/**
 * Turns the skills galaxy into a tilted 3D system: skills grow and brighten at the front, shrink and
 * dim as they pass behind the core, and the whole galaxy can be dragged. Only positions change, so the
 * skills stay ordinary buttons. Phones get a smaller galaxy; only very narrow screens and reduced motion keep the plain list from globals.css.
 */
export function useGalaxy(stage: RefObject<HTMLDivElement | null>, { paused, focus, tone }: Options) {
  const live = useRef({ paused, focus });
  useEffect(() => { live.current = { paused, focus }; }, [focus, paused]);

  useEffect(() => {
    const root = stage.current;
    if (!root) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const satellites = [...root.querySelectorAll<HTMLElement>("[data-ring]")].map((element) => ({
      element,
      ring: Number(element.dataset.ring),
      start: Number(element.dataset.start) * TURN,
    }));
    const rings = [0, 1, 2].map(() => ({ angle: 0, x: 0 }));
    let tilt = TILT.wide[2];
    let small = false;
    let push = 0;
    let speed = 1;
    let frame = 0;
    let before = 0;
    let visible = false;
    let active = false;
    let held: { x: number; y: number; id: number; moved: boolean } | null = null;

    const measure = () => {
      const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
      const width = root.clientWidth;
      active = !calm.matches && width > 260;
      // Phones: smaller skills and core, and the inner orbits spread out so nothing crowds the core.
      const narrow = width < 640;
      if (narrow !== small) tilt = (narrow ? TILT.small : TILT.wide)[2];
      small = narrow;
      root.classList.toggle("galaxy-3d", active);
      root.classList.toggle("galaxy-small", active && small);
      if (active) {
        const outer = small ? Math.min(width * 0.45, width / 2 - 1.5 * rem) : Math.min(25.5 * rem, width * 0.43);
        (small ? [0.42, 0.71, 1] : [0.36, 0.67, 1]).forEach((part, index) => { rings[index].x = outer * part; });
        root.style.setProperty("--outer", `${outer}px`);
      } else satellites.forEach(({ element }) => { element.removeAttribute("style"); });
    };

    const tick = (now: number) => {
      frame = visible ? window.requestAnimationFrame(tick) : 0;
      const dt = Math.min(0.05, (now - before) / 1000);
      before = now;
      if (!active || document.documentElement.dataset.playing) return;
      const { paused: isPaused, focus: name } = live.current;
      const chosen = name ? satellites.find((item) => item.element.dataset.skill === name) : undefined;
      // Pointing at or tabbing into the galaxy holds it still, so labels can be read.
      const hold = isPaused || Boolean(chosen) || root.matches(":focus-within") || root.querySelector("button:hover") !== null;
      speed += ((hold ? 0 : 1) - speed) * Math.min(1, dt * 5);
      if (!held) push *= Math.exp(-2.2 * dt);
      root.style.setProperty("--squash", String(Math.sin(tilt)));
      rings.forEach((ring, index) => {
        ring.angle += ((TURN / TRIP[index]) * speed + push) * dt;
        if (chosen?.ring === index && !held) ring.angle += shortest(FRONT - chosen.start - ring.angle) * Math.min(1, dt * 4);
      });
      for (const { element, ring, start } of satellites) {
        const angle = rings[ring].angle + start;
        const depth = Math.sin(angle); // 1 is nearest
        const x = Math.cos(angle) * rings[ring].x;
        const y = depth * rings[ring].x * Math.sin(tilt);
        const big = element === chosen?.element ? 1.5 : 1 + depth * 0.32;
        element.style.transform = `translate(-50%, -50%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${big.toFixed(3)})`;
        element.style.zIndex = String(element === chosen?.element ? 120 : Math.round(50 + depth * 40));
        element.style.setProperty("--shade", (0.62 + (depth + 1) * 0.19).toFixed(2));
        element.toggleAttribute("data-chosen", element === chosen?.element);
      }
    };

    const onDown = (event: PointerEvent) => {
      if (!active || event.button) return;
      held = { x: event.clientX, y: event.clientY, id: event.pointerId, moved: false };
    };
    const onMove = (event: PointerEvent) => {
      if (!held || event.pointerId !== held.id) return;
      const dx = event.clientX - held.x;
      const dy = event.clientY - held.y;
      if (!held.moved && Math.hypot(dx, dy) < 6) return;
      if (!held.moved) root.setPointerCapture(event.pointerId);
      held = { ...held, x: event.clientX, y: event.clientY, moved: true };
      rings.forEach((ring) => { ring.angle -= dx * 0.005; });
      push = -dx * 0.12;
      const [least, most] = small ? TILT.small : TILT.wide;
      tilt = Math.min(most, Math.max(least, tilt + dy * 0.002));
    };
    const onUp = () => { held = null; };
    root.addEventListener("pointerdown", onDown);
    root.addEventListener("pointermove", onMove);
    root.addEventListener("pointerup", onUp);
    root.addEventListener("pointercancel", onUp);
    calm.addEventListener("change", measure);

    const size = new ResizeObserver(measure);
    size.observe(root);
    // Nothing runs while the galaxy is off screen.
    const watcher = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !frame) {
        before = performance.now();
        frame = window.requestAnimationFrame(tick);
      }
    });
    watcher.observe(root);
    measure();

    return () => {
      visible = false;
      window.cancelAnimationFrame(frame);
      size.disconnect();
      watcher.disconnect();
      calm.removeEventListener("change", measure);
      root.removeEventListener("pointerdown", onDown);
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerup", onUp);
      root.removeEventListener("pointercancel", onUp);
    };
  }, [stage, tone]);
}
