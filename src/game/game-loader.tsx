"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
/** The flight in takes this long. The galaxy is shown no sooner, so the flight is never cut short. */
const FLIGHT_MS = 1000;
const FADE_MS = 520;
const PUFFS = 10;

/**
 * While the galaxy loads, Nebo flies from its corner of the page to the middle of the screen, facing the visitor,
 * with both jets firing and smoke pouring out. Everything moves with transform and opacity only, so it stays smooth
 * even while the browser is busy building the world.
 */
export function GameLoader({ ready }: { ready: boolean }) {
  const bot = useRef<HTMLDivElement>(null);
  const shownAt = useRef(0);
  const [leaving, setLeaving] = useState(false);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    shownAt.current = performance.now();
    const element = bot.current;
    if (!element || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Start where the page's Nebo floats, or from the bottom right corner if it isn't there.
    const from = document.querySelector(".nebo")?.getBoundingClientRect();
    const size = element.offsetWidth || 200;
    const [middleX, middleY] = [window.innerWidth / 2, window.innerHeight / 2];
    const start = from && from.width > 0
      ? { x: from.left + from.width / 2 - middleX, y: from.top + from.height / 2 - middleY, scale: Math.max(0.25, Math.min(1, from.width / size)) }
      : { x: middleX * 0.8, y: middleY * 0.8, scale: 0.4 };
    element.animate(
      [{ transform: `translate(${start.x}px, ${start.y}px) scale(${start.scale})` }, { transform: "translate(0, 0) scale(1)" }],
      { duration: FLIGHT_MS, easing: "cubic-bezier(.22, 1, .36, 1)", fill: "backwards" },
    );
  }, []);

  useEffect(() => {
    if (!ready) return;
    const out = window.setTimeout(() => setLeaving(true), Math.max(0, FLIGHT_MS - (performance.now() - shownAt.current)));
    return () => window.clearTimeout(out);
  }, [ready]);

  useEffect(() => {
    if (!leaving) return;
    const done = window.setTimeout(() => setGone(true), FADE_MS);
    return () => window.clearTimeout(done);
  }, [leaving]);

  if (gone) return null;
  return (
    <div className="game-loader" data-leaving={leaving} role="status">
      <span className="sr-only">Loading Nebo&apos;s Galaxy</span>
      <div ref={bot} className="game-loader-bot" aria-hidden="true">
        <div className="game-loader-float">
          <span className="game-loader-smoke">
            {Array.from({ length: PUFFS }, (_, index) => (
              <i key={index} style={{ "--i": index, "--dx": `${((index % 5) - 2) * 55}%`, "--side": index % 2 ? "1" : "-1" } as CSSProperties} />
            ))}
          </span>
          <span className="game-loader-flame" data-side="left" />
          <span className="game-loader-flame" data-side="right" />
          {/* The same picture the page shows before its 3D Nebo is ready. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`${BASE}/nebo.webp`} alt="" width={300} height={300} decoding="async" />
        </div>
      </div>
    </div>
  );
}
