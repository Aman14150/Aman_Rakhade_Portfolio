"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ProjectId } from "@/data/portfolio";
import { answer, type GuideAnswer, type Step } from "@/guide/engine";
import { cancelMove, clearMark, isOwnMove, OWN_MOVES, showOnPage } from "@/guide/page-motion";

/** Set only when the optional AI helper is running (see README). */
const HELPER_URL = process.env.NEXT_PUBLIC_GUIDE_URL ?? "";
/** Longest wait for the helper. After one failure the built-in answers carry on alone for the visit. */
const HELPER_WAIT_MS = Number(process.env.NEXT_PUBLIC_GUIDE_WAIT_MS ?? 6000);

export type Message = {
  id: number;
  question: string;
  steps: Step[];
  /** How many steps are visible so far. */
  shown: number;
  kind: GuideAnswer["kind"];
  followups: string[];
  state: "thinking" | "playing" | "paused" | "done";
  /** The listed question the AI helper matched this one to. */
  matched?: string;
};

const readingTime = (text: string) => 1400 + text.split(" ").length * 230;

function speak(text: string): Promise<void> {
  return new Promise((resolve) => {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-IN";
    utterance.onend = () => resolve();
    utterance.onerror = () => resolve();
    window.speechSynthesis.speak(utterance);
  });
}
const wait = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

/** `onStep` lets the page open whatever a step points at, such as a hidden project, before moving there. */
export function useGuide(onStep: (step: Step) => void) {
  const [open, setOpen] = useState(false);
  const [voice, setVoice] = useState(false);
  const [helperOn, setHelperOn] = useState(Boolean(HELPER_URL));
  const [messages, setMessages] = useState<Message[]>([]);
  /** What is being explained now, for the robot. A ref, because it is read on every frame. */
  const scene = useRef<Scene | null>(null);
  const run = useRef(0);
  const nextId = useRef(1);
  const paused = useRef(false);
  /** Ends the current step early. Replaced as each step starts, so quick presses are never lost. */
  const skip = useRef<() => void>(() => undefined);
  const voiceOn = useRef(false);
  const project = useRef<ProjectId | undefined>(undefined);
  const request = useRef<AbortController | null>(null);

  const patch = useCallback((id: number, change: Partial<Message>) => {
    setMessages((list) => list.map((item) => (item.id === id ? { ...item, ...change } : item)));
  }, []);

  const stop = useCallback(() => {
    run.current += 1;
    paused.current = false;
    request.current?.abort();
    skip.current();
    cancelMove();
    window.speechSynthesis?.cancel();
    setMessages((list) => list.map((item) => (item.state === "done" ? item : { ...item, state: "done" })));
  }, []);

  const pause = useCallback((id: number) => {
    paused.current = true;
    window.speechSynthesis?.cancel();
    patch(id, { state: "paused" });
  }, [patch]);

  const next = useCallback((id: number) => {
    paused.current = false;
    window.speechSynthesis?.cancel();
    patch(id, { state: "playing" });
    skip.current();
  }, [patch]);

  /** Show one step: used while presenting, and when a visitor reopens an earlier answer. */
  const show = useCallback((step: Step) => {
    onStep(step);
    if (step.project) project.current = step.project;
    const now: Scene = { target: step.target, skill: step.skill, arrived: !step.target };
    scene.current = now;
    if (!step.target) return Promise.resolve();
    return showOnPage(step.target, step.label ?? "").then(() => { now.arrived = true; });
  }, [onStep]);

  const play = useCallback(async (id: number, result: GuideAnswer, token: number) => {
    const { steps } = result;
    for (let index = 0; index < steps.length; index += 1) {
      const step = steps[index];
      const last = index === steps.length - 1;
      let skipped = false;
      const skipping = new Promise<void>((resolve) => {
        skip.current = () => { skipped = true; resolve(); };
      });
      patch(id, { steps, shown: index + 1, state: last ? "done" : "playing" });

      await Promise.race([show(step), skipping]);
      if (run.current !== token) return;
      if (last) {
        if (voiceOn.current) void speak(step.text);
        return;
      }
      if (!skipped && !paused.current) {
        const read = voiceOn.current ? speak(step.text).then(() => wait(500)) : wait(readingTime(step.text));
        await Promise.race([read, skipping]);
      }
      // Paused: stay here until the visitor continues, skips or stops.
      if (!skipped && paused.current) await skipping;
      if (run.current !== token) return;
    }
  }, [patch, show]);

  /** Ask the AI helper which known question an unclear one matches. It never supplies wording. */
  const findMatch = useCallback(async (question: string): Promise<string | null> => {
    const controller = new AbortController();
    request.current = controller;
    const timer = window.setTimeout(() => controller.abort(), HELPER_WAIT_MS);
    const token = run.current;
    try {
      const response = await fetch(HELPER_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question }),
        signal: controller.signal,
      });
      if (!response.ok) throw new Error("helper unavailable");
      const data = (await response.json()) as { question?: unknown };
      return typeof data.question === "string" ? data.question : null;
    } catch {
      if (run.current === token) setHelperOn(false);
      return null;
    } finally {
      window.clearTimeout(timer);
    }
  }, []);

  const ask = useCallback(async (raw: string) => {
    const question = raw.trim().slice(0, 300);
    if (!question) return;
    stop();
    clearMark();
    const token = run.current;
    const id = nextId.current;
    nextId.current += 1;
    let result = answer(question, { project: project.current });
    setOpen(true);
    setMessages((list) => [...list.slice(-19), {
      id, question, steps: result.steps, shown: 0, kind: result.kind, followups: result.followups, state: "thinking",
    }]);
    if (result.kind === "unknown" && helperOn) {
      const matched = await findMatch(question);
      if (run.current !== token) return;
      if (matched) {
        result = answer(matched);
        patch(id, { kind: result.kind, followups: result.followups, matched });
      }
    }
    await play(id, result, token);
  }, [findMatch, helperOn, patch, play, stop]);

  const close = useCallback(() => {
    stop();
    clearMark();
    scene.current = null;
    setOpen(false);
  }, [stop]);

  const toggleVoice = useCallback(() => {
    voiceOn.current = !voiceOn.current;
    setVoice(voiceOn.current);
    if (!voiceOn.current) window.speechSynthesis?.cancel();
  }, []);

  // If the visitor moves the page while the guide is presenting, it waits instead of pulling them back.
  const playing = messages.find((item) => item.state === "playing")?.id;
  useEffect(() => {
    if (!playing) return;
    const onMove = (event: Event) => {
      if (isOwnMove(event)) pause(playing);
    };
    OWN_MOVES.forEach((name) => window.addEventListener(name, onMove, { passive: true }));
    return () => OWN_MOVES.forEach((name) => window.removeEventListener(name, onMove));
  }, [pause, playing]);

  useEffect(() => () => window.speechSynthesis?.cancel(), []);

  return { open, setOpen, close, voice, toggleVoice, messages, ask, pause, next, stop, show, helperOn, scene };
}

export type Scene = { target?: string; skill?: string; arrived: boolean };
export type Guide = ReturnType<typeof useGuide>;
