"use client";

import { useCallback, useRef, useState, type ComponentType } from "react";
import type { GameProps } from "@/game/galaxy-game";

const download = () => import("@/game/galaxy-game");

/**
 * The game is a separate download that starts only when a visitor is about to play, so the page stays light.
 * If the download fails, the page carries on and the button says so.
 */
export function useGame() {
  const [Game, setGame] = useState<ComponentType<GameProps> | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "failed">("idle");
  const busy = useRef(false);

  const play = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    setStatus("loading");
    try {
      const game = await download();
      setGame(() => game.default);
      setStatus("idle");
    } catch {
      setStatus("failed");
    }
    busy.current = false;
  }, []);
  /** Gets the files early, when the pointer reaches the button. */
  const prepare = useCallback(() => void download().catch(() => undefined), []);
  const stop = useCallback(() => setGame(null), []);
  const label = (text: string) => (status === "loading" ? "Opening the game…" : status === "failed" ? "Couldn't load. Try again" : text);

  return { Game, play, prepare, stop, label };
}
