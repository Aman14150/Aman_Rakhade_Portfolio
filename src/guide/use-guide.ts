"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { projects, type ProjectId } from "@/data/portfolio";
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
  /** The AI helper worded this answer from the approved facts. */
  ai?: boolean;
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

/** `onStep` lets the page open whatever a step points at, such as a hidden project, before moving there.
 * It may return a different step to show instead. */
export function useGuide(onStep: (step: Step) => void | Step | Promise<void | Step>) {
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
  /** Counts the visitor's own page changes (a link to another page, back or forward), from the moment they start. */
  const navigations = useRef(0);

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
  const setProjectContext = useCallback((id: ProjectId) => { project.current = id; }, []);
  const show = useCallback(async (asked: Step) => {
    // The page may point the step somewhere else, e.g. keep Nebo on the case study that is open.
    const step = (await onStep(asked)) ?? asked;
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

  /** Ask the optional helper which listed question, or which approved sentence of the project on screen, fits. */
  const findMatch = useCallback(async (question: string, projectId?: ProjectId): Promise<{ question?: string; text?: string; project?: string } | null> => {
    const controller = new AbortController();
    request.current = controller;
    const timer = window.setTimeout(() => controller.abort(), HELPER_WAIT_MS);
    const token = run.current;
    try {
      const response = await fetch(HELPER_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, project: projectId }),
        signal: controller.signal,
      });
      if (!response.ok) throw new Error("helper unavailable");
      const data = (await response.json()) as { question?: unknown; text?: unknown; project?: unknown };
      return {
        question: typeof data.question === "string" ? data.question : undefined,
        text: typeof data.text === "string" ? data.text : undefined,
        project: typeof data.project === "string" ? data.project : undefined,
      };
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
    // Only questions the rules can't place go to the helper (same rule as assistant/handler.ts).
    if (result.kind === "unknown" && helperOn) {
      const page = window.location.pathname;
      // Only the project whose case study is open may lend its facts; the talk's context (project.current) can be older.
      const onScreen = project.current && page.includes(`/projects/${project.current}/`) ? project.current : undefined;
      const moves = navigations.current;
      const remote = await findMatch(question, onScreen);
      if (run.current !== token) return;
      // The visitor started opening another page while waiting: show the built-in answer in place, without moving them.
      if (navigations.current !== moves || window.location.pathname !== page) {
        patch(id, { shown: result.steps.length, state: "done" });
        return;
      }
      if (remote?.question) {
        result = answer(remote.question, { project: onScreen });
        patch(id, { kind: result.kind, followups: result.followups, matched: remote.question });
      } else if (remote?.text && onScreen && remote.project === onScreen) {
        // An approved sentence of the project on screen, picked by the model. Nebo stays on that project.
        const title = projects.find((item) => item.id === onScreen)?.title ?? onScreen;
        const followups = answer(title, { project: onScreen }).followups;
        result = { kind: "answer", steps: [{ target: `project-${onScreen}`, project: onScreen, label: title, text: remote.text }], followups };
        patch(id, { kind: result.kind, followups: result.followups, ai: true });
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

  // A link to another page (or back/forward) counts as soon as it is used, before the address changes.
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest?.("a[href]");
      if (link instanceof HTMLAnchorElement && link.origin === window.location.origin && link.pathname !== window.location.pathname) navigations.current += 1;
    };
    const onHistory = () => { navigations.current += 1; };
    document.addEventListener("click", onClick, true);
    window.addEventListener("popstate", onHistory);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", onHistory);
    };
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

  return { open, setOpen, close, voice, toggleVoice, messages, ask, pause, next, stop, show, helperOn, scene, setProjectContext };
}

export type Scene = { target?: string; skill?: string; arrived: boolean };
export type Guide = ReturnType<typeof useGuide>;
