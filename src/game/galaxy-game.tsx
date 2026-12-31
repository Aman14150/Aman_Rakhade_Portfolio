"use client";

import "./game.css";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { ArrowRight, ArrowUpRight, Check, Crosshair, DoorOpen, Download, Heart, Mail, Maximize, Minimize, Play, RotateCcw, Shield, Sparkles, Volume2, VolumeX, X, Zap } from "lucide-react";
import { profile, projects, type ProjectId } from "@/data/portfolio";
import { CALM_S, LIFE } from "@/game/battle";
import { GameLoader } from "@/game/game-loader";
import type { Battle } from "@/game/invaders";
import { listOf, planets, projectOf, skillStars } from "@/game/planets";
import { createSound, wantsSound, type Sound } from "@/game/sound";
import type { World } from "@/game/world";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const KEYS: Record<string, "left" | "right" | "up" | "down" | "boost" | "fire"> = {
  ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right", ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down",
  ShiftLeft: "boost", ShiftRight: "boost", Space: "fire",
};
const STICK = 40; // how far the touch stick moves, in pixels
/** A finger that moves this far is looking around, not tapping. */
const DRAG_PX = 8;

type Full = { request?: () => Promise<void>; exit?: () => Promise<void>; element: () => Element | null; able: boolean };
/** Full screen, including the older Safari names. iPhones only let videos go full screen, so there the button is left out. */
function fullScreen(target: HTMLElement | null): Full {
  type Old = { webkitRequestFullscreen?: () => Promise<void>; webkitExitFullscreen?: () => Promise<void>; webkitFullscreenElement?: Element | null; webkitFullscreenEnabled?: boolean };
  const page = document as Document & Old;
  const node = target as (HTMLElement & Old) | null;
  const native = node !== null && typeof node.requestFullscreen === "function";
  const older = node !== null && typeof node.webkitRequestFullscreen === "function";
  return {
    able: Boolean(page.fullscreenEnabled || page.webkitFullscreenEnabled) && (native || older),
    request: node ? () => (native ? node.requestFullscreen({ navigationUI: "hide" }) : node.webkitRequestFullscreen?.() ?? Promise.resolve()) : undefined,
    exit: () => (typeof page.exitFullscreen === "function" ? page.exitFullscreen() : page.webkitExitFullscreen?.() ?? Promise.resolve()),
    element: () => page.fullscreenElement ?? page.webkitFullscreenElement ?? null,
  };
}

/** What the visitor has done so far. Kept until the page is reloaded, so the game can be closed and opened again. */
const progress = { visited: new Set<number>(), found: new Set<number>(), invited: false, tally: { round: 0, score: 0 }, best: 0, ended: false };

type Phase = "idle" | "running" | "done";
type Note = { id: number; text: string };

export type GameProps = { onClose: () => void; onOpenProject: (id: ProjectId) => void };

/** Works only for as long as the finger that pressed it stays down. A second finger changes nothing. */
function HoldButton({ className, label, onHold, children }: { className: string; label: string; onHold: (on: boolean) => void; children: ReactNode }) {
  const finger = useRef<number | null>(null);
  const start = (event: PointerEvent<HTMLButtonElement>) => {
    if (finger.current !== null) return;
    finger.current = event.pointerId;
    event.currentTarget.setPointerCapture(event.pointerId);
    onHold(true);
  };
  const end = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.pointerId !== finger.current) return;
    finger.current = null;
    onHold(false);
  };
  return <button type="button" className={className} aria-label={label} onPointerDown={start} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end} onContextMenu={(event) => event.preventDefault()}>{children}</button>;
}

export default function GalaxyGame({ onClose, onOpenProject }: GameProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const holder = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLElement>(null);
  const topRow = useRef<HTMLDivElement>(null);
  const mainButton = useRef<HTMLButtonElement>(null);
  const knob = useRef<HTMLSpanElement>(null);
  const planetLabels = useRef<Array<HTMLButtonElement | null>>([]);
  const skillLabels = useRef<Array<HTMLSpanElement | null>>([]);
  const world = useRef<World | null>(null);
  const sound = useRef<Sound | null>(null);
  const [soundOn, setSoundOn] = useState(wantsSound);
  const wanted = useRef(soundOn);
  const [state, setState] = useState<"loading" | "ready" | "no3d" | "failed">("loading");
  const [attempt, setAttempt] = useState(0);
  const [docked, setDocked] = useState<number | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [step, setStep] = useState(0);
  const [target, setTarget] = useState<number | null>(null);
  const [beside, setBeside] = useState<number | null>(null);
  const [visited, setVisited] = useState<number[]>([...progress.visited]);
  const [found, setFound] = useState<number[]>([...progress.found]);
  const [moved, setMoved] = useState(false);
  const [note, setNote] = useState<Note | null>(null);
  const [lit, setLit] = useState<number[]>([]);
  const [invite, setInvite] = useState(false);
  const [battle, setBattle] = useState<Battle | null>(null);
  /** Seconds until the next attack, or null during one. */
  const [wait, setWait] = useState<number | null>(CALM_S);
  const [score, setScore] = useState({ total: progress.tally.score, combo: 0 });
  const [life, setLife] = useState({ now: LIFE, hits: 0 });
  /** The points at the moment Nebo ran out of life, or null while the game goes on. */
  const [over, setOver] = useState<{ score: number; planets: number; record: boolean; best: number } | null>(null);
  const aim = useRef<HTMLSpanElement>(null);
  const overPanel = useRef<HTMLElement>(null);
  const held = useRef(new Set<string>()); // keys
  const stickFinger = useRef<number | null>(null);
  const [stickHeld, setStickHeld] = useState(false);
  /** The finger that looks around by dragging on the view, where it was, and whether it has really moved. */
  const lookFinger = useRef<{ id: number; x: number; start: number; dragged: boolean } | null>(null);
  const dragged = useRef(false); // the last touch looked around, so its click must not fly anywhere
  const [full, setFull] = useState({ able: false, on: false });
  /** Stops the shot that a press on an invader started. */
  const endPress = useRef<(() => void) | null>(null);
  /** Everything that can hold the laser down. It fires while any of them does, so lifting one finger never stops another. */
  const firing = useRef({ keys: false, button: false, press: false });
  const setFire = useCallback((from: "keys" | "button" | "press", on: boolean) => {
    firing.current[from] = on;
    const { keys, button, press } = firing.current;
    world.current?.steer({ fire: keys || button || press });
  }, []);
  /** The last press was a shot, so the click that follows must not fly anywhere. */
  const shot = useRef(false);
  const escapeAt = useRef(-Infinity); // when the keyboard last took an Escape
  const leaving = useRef(false); // the game itself is closing its window
  const live = useRef({ docked, phase, invite, beside, over, battle });
  useEffect(() => { live.current = { docked, phase, invite, beside, over, battle }; }, [battle, beside, docked, invite, over, phase]);
  // Nothing stays pressed when a project opens or the game ends.
  useEffect(() => {
    held.current.clear();
    endPress.current?.();
  }, [docked, over]);

  const say = useCallback((text: string) => setNote((old) => ({ id: (old?.id ?? 0) + 1, text })), []);
  useEffect(() => {
    if (!note) return;
    const id = window.setTimeout(() => { setNote(null); setLit([]); }, 5200);
    return () => window.clearTimeout(id);
  }, [note]);

  /* ---------- Sound: off until the visitor turns it on, and then remembered ---------- */
  useEffect(() => {
    const made = createSound();
    sound.current = made;
    if (wantsSound()) void made.set(true).then((works) => { if (!works) setSoundOn(false); });
    return () => {
      sound.current = null;
      made.dispose();
    };
  }, []);
  const toggleSound = useCallback(async () => {
    const next = !wanted.current;
    wanted.current = next;
    setSoundOn(next);
    const works = await sound.current?.set(next);
    if (!next || !wanted.current) return;
    if (works) return sound.current?.play("ready");
    wanted.current = false;
    setSoundOn(false);
    say("This browser can't play sound.");
  }, [say]);

  /* ---------- Full screen, on any screen that allows it ---------- */
  useEffect(() => {
    const element = frame.current;
    const screen = fullScreen(element);
    const onChange = () => setFull({ able: screen.able, on: screen.element() === element });
    onChange();
    document.addEventListener("fullscreenchange", onChange);
    document.addEventListener("webkitfullscreenchange", onChange);
    return () => {
      document.removeEventListener("fullscreenchange", onChange);
      document.removeEventListener("webkitfullscreenchange", onChange);
      if (element && screen.element() === element) void screen.exit?.().catch(() => undefined);
    };
  }, []);
  const toggleFull = useCallback(() => {
    const screen = fullScreen(frame.current);
    const leave = screen.element() === frame.current;
    void (leave ? screen.exit?.() : screen.request?.())?.catch(() => undefined);
  }, []);

  /* ---------- Open the window and build the world ---------- */
  useEffect(() => {
    const element = dialog.current;
    const root = document.documentElement;
    if (element && !element.open) {
      // Browsers from before 2022 may not know dialogs; there it is simply a layer over the page.
      if (typeof element.showModal === "function") element.showModal();
      else element.setAttribute("open", "");
    }
    root.dataset.playing = "true"; // pauses the page's own animations
    return () => {
      delete root.dataset.playing;
      endPress.current?.();
      // Leaving after a game over is an end too: the next game starts from the first attack.
      if (progress.ended) Object.assign(progress, { ended: false, tally: { round: 0, score: 0 } });
    };
  }, []);

  useEffect(() => {
    const parent = holder.current;
    if (!parent) return;
    let stopped = false;
    let made: World | null = null;
    const canvas = document.createElement("canvas");
    parent.prepend(canvas);
    // The browser can take its graphics back, for example after the computer sleeps. Clear up, so Try again starts clean.
    const clean = () => {
      canvas.removeEventListener("webglcontextlost", onLost);
      world.current = null;
      made?.dispose();
      made = null;
      setDocked(null);
      setTarget(null);
      setBeside(null);
      setBattle(null);
      setWait(CALM_S);
      setOver(null);
      setLife({ now: LIFE, hits: 0 });
      setPhase("idle");
      setMoved(false);
      setNote(null);
      setLit([]);
      setInvite(false);
      held.current.clear();
      endPress.current?.();
      stickFinger.current = null; // the old stick may never hear that finger lift
      lookFinger.current = null;
      setStickHeld(false);
      if (knob.current) knob.current.style.transform = "";
      if (progress.ended) Object.assign(progress, { ended: false, tally: { round: 0, score: 0 } });
      setScore({ total: progress.tally.score, combo: 0 });
    };
    const onLost = () => {
      clean();
      setState("failed");
    };
    canvas.addEventListener("webglcontextlost", onLost);
    // The world is built for one kind of motion, so it is built again when the visitor changes that setting.
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMotion = () => {
      clean();
      setState("loading");
      setAttempt((old) => old + 1);
    };
    motion.addEventListener?.("change", onMotion);
    // Let the loading message appear before the heavy work starts.
    const id = window.setTimeout(async () => {
      try {
        const { createWorld } = await import("@/game/world");
        if (stopped) return;
        made = createWorld({
          canvas,
          planetLabels: planetLabels.current,
          skillLabels: skillLabels.current,
          aim: aim.current,
          visited: progress.visited,
          found: progress.found,
          tally: progress.tally,
          calm: motion.matches,
          sound: { play: (name, how) => sound.current?.play(name, how), engine: (power, boost) => sound.current?.engine(power, boost) },
          events: {
            onDock: (planet) => {
              if (planet !== null) {
                progress.visited.add(planet);
                setVisited([...progress.visited]);
                setMoved(true);
                setInvite(false);
              } else if (!progress.invited && progress.visited.size === planets.length) {
                progress.invited = true;
                setInvite(true);
              }
              setPhase("idle");
              setStep(0);
              setDocked(planet);
            },
            onStep: (next) => {
              setStep(next);
              if (next === 3) setPhase("done");
            },
            onSkill: (index) => {
              const skill = skillStars[index];
              progress.found.add(index);
              setFound([...progress.found]);
              setLit(skill.planets);
              // The names of the planets light up too, so in a fight there is no need for words.
              if (!live.current.battle) say(progress.found.size === skillStars.length ? `That's all ${skillStars.length} skills!` : `${skill.name}: used in ${listOf(skill.planets.map((at) => planets[at].name))}`);
              else window.setTimeout(() => setLit((old) => (old === skill.planets ? [] : old)), 3000);
            },
            onTarget: setTarget,
            onNear: setBeside,
            onFly: () => setMoved(true),
            onBattle: (next) => {
              if (next && !live.current.battle) setNote(null); // the fight has the top of the screen to itself
              setBattle(next);
            },
            onWait: setWait,
            onScore: (total, combo) => setScore({ total, combo }),
            onLife: (now, hurt) => {
              if (now === 0) progress.ended = true; // even when the visitor leaves before the panel appears
              setLife((old) => ({ now, hits: old.hits + Number(hurt) }));
            },
            onDown: () => {
              const { score: total, round } = progress.tally;
              const record = total > progress.best;
              progress.best = Math.max(progress.best, total);
              setOver({ score: total, planets: round, record, best: progress.best });
              setInvite(false);
              setNote(null);
            },
            // Owner's rule: no explanations of the attack, so only the good news.
            onWon: ({ planet }) => say(`${planets[planet].name} is safe!`),
          },
        });
        await made.ready;
        if (stopped || !made) return;
        world.current = made;
        setState("ready");
      } catch (error) {
        console.error("Nebo's Galaxy could not start:", error);
        if (!stopped) setState(error instanceof Error && error.name === "No3D" ? "no3d" : "failed");
      }
    }, 60);
    return () => {
      stopped = true;
      window.clearTimeout(id);
      motion.removeEventListener?.("change", onMotion);
      canvas.removeEventListener("webglcontextlost", onLost);
      world.current = null;
      made?.dispose();
      canvas.remove();
    };
  }, [attempt, say]);

  /* ---------- The camera makes room for the card ---------- */
  useEffect(() => {
    const element = card.current;
    if (docked === null || !element) return;
    const measure = () => {
      const below = window.matchMedia("(max-width: 860px) and (orientation: portrait)").matches;
      world.current?.setCover(below ? 0 : window.innerWidth - element.offsetLeft, below ? window.innerHeight - element.offsetTop - 70 : 0);
    };
    measure();
    const size = new ResizeObserver(measure);
    size.observe(element);
    window.addEventListener("resize", measure);
    return () => {
      size.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [docked]);

  useEffect(() => {
    const row = topRow.current;
    if (state !== "ready" || !row) return;
    const measure = () => world.current?.setTop(row.offsetTop + row.offsetHeight);
    const size = new ResizeObserver(measure);
    size.observe(row);
    return () => size.disconnect();
  }, [state]);

  // The main button of the card gets the focus, so Enter always does the next useful thing.
  useEffect(() => {
    if (over) overPanel.current?.focus({ preventScroll: true }); // not a button, so a key held in the fight can't press it
    else if (docked !== null) mainButton.current?.focus({ preventScroll: true });
    else dialog.current?.focus({ preventScroll: true });
  }, [docked, over, phase]);

  /* ---------- Actions ---------- */
  const close = useCallback(() => {
    leaving.current = true;
    dialog.current?.close?.(); // gives the focus back to the button that opened the game
    onClose();
  }, [onClose]);
  /** Escape goes back one step: off the planet, then past the invitation, then out of the game. */
  const goBack = useCallback(() => {
    if (live.current.docked !== null) world.current?.leave();
    else if (live.current.invite) setInvite(false);
    else close();
  }, [close]);
  const flyTo = useCallback((index: number) => {
    setInvite(false);
    if (live.current.battle?.planet === index) say("This planet is under attack: fly there yourself");
    world.current?.flyTo(index);
  }, [say]);
  const open = useCallback((index: number) => world.current?.open(index), []);
  /** Pressing a planet flies there. Pressing it again once Nebo has arrived opens it. */
  const choose = useCallback((index: number) => {
    if (live.current.beside === index) open(index);
    else flyTo(index);
  }, [flyTo, open]);
  const restart = useCallback(() => {
    progress.ended = false;
    setOver(null);
    world.current?.again();
  }, []);
  const start = useCallback(() => {
    setPhase("running");
    setStep(0);
    world.current?.run();
  }, []);
  const goNext = useCallback(() => {
    const next = world.current?.next() ?? null;
    if (next !== null) flyTo(next);
    else if (live.current.docked !== null) world.current?.leave();
    else if (progress.visited.size < planets.length) say("Clear the attack to reach the last planet"); // only the planet under attack is left
    else say("You have visited all the projects.");
  }, [flyTo, say]);
  const openOnPage = (id: ProjectId) => {
    leaving.current = true;
    dialog.current?.close?.();
    onOpenProject(id);
  };

  /* ---------- Keyboard ---------- */
  useEffect(() => {
    const keys = held.current;
    const apply = () => {
      world.current?.steer({
        turn: Number(keys.has("right")) - Number(keys.has("left")),
        thrust: Number(keys.has("up")) - Number(keys.has("down")),
        boost: keys.has("boost"),
      });
      setFire("keys", keys.has("fire"));
    };
    // Only speaks up when a key was down, so it never cancels the touch stick.
    const release = () => {
      if (!keys.size) return;
      keys.clear();
      apply();
    };
    const onDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.key === "Escape") {
        // Handled here, not through the dialog's cancel event: Chrome lets a page stop only a few
        // Escapes on a dialog, then closes it anyway (the third Escape used to end the game).
        // Cancelling the key stops the browser from sending the dialog a close request at all.
        event.preventDefault();
        if (event.repeat) return; // holding Escape must not walk all the way out of the game
        escapeAt.current = event.timeStamp;
        return goBack();
      }
      if (event.code === "KeyM") {
        if (!event.repeat) void toggleSound();
        return;
      }
      const { docked: planet, phase: now } = live.current;
      if (live.current.over) {
        release();
        const onPanel = document.activeElement === overPanel.current;
        if (event.code === "Space" && (event.repeat || onPanel)) event.preventDefault(); // still firing
        if (event.code === "Enter" && onPanel && !event.repeat) restart();
        return;
      }
      if (planet !== null) {
        release();
        // A key still held from flying must not press the button that just got the focus.
        if (event.repeat && (event.code === "Space" || event.code === "Enter")) event.preventDefault();
        if (event.code !== "KeyE" || event.repeat) return;
        if (now === "idle") start();
        else if (now === "running") world.current?.skip();
        else goNext();
        return;
      }
      if (event.code === "KeyE") {
        if (live.current.beside !== null && !event.repeat) open(live.current.beside);
        return;
      }
      const action = KEYS[event.code];
      if (!action || (event.code === "Space" && document.activeElement instanceof HTMLButtonElement)) return;
      event.preventDefault();
      keys.add(action);
      apply();
    };
    const onUp = (event: KeyboardEvent) => {
      if (keys.delete(KEYS[event.code])) apply();
    };
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    window.addEventListener("blur", release);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
      window.removeEventListener("blur", release);
    };
  }, [goBack, goNext, open, restart, setFire, start, toggleSound]);

  /* ---------- Touch ---------- */
  const moveStick = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerId !== stickFinger.current) return;
    const box = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - box.left - box.width / 2;
    const y = event.clientY - box.top - box.height / 2;
    const length = Math.max(STICK, Math.hypot(x, y));
    const [across, up] = [x / length, -y / length];
    // The stick moves every way: up and down fly forward and back, left and right slide sideways and turn a little.
    // Looking around properly is done by dragging a finger across the screen.
    const side = Math.abs(across) < 0.12 ? 0 : across;
    world.current?.steer({ thrust: Math.abs(up) < 0.12 ? 0 : up, strafe: side, turn: side * 0.35 });
    if (knob.current) knob.current.style.transform = `translate(${across * STICK}px, ${-up * STICK}px)`;
  };
  const takeStick = (event: PointerEvent<HTMLDivElement>) => {
    if (stickFinger.current !== null) return;
    stickFinger.current = event.pointerId;
    event.currentTarget.setPointerCapture(event.pointerId);
    setStickHeld(true);
    moveStick(event);
  };
  const dropStick = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerId !== stickFinger.current) return;
    stickFinger.current = null;
    setStickHeld(false);
    world.current?.steer({ turn: 0, thrust: 0, strafe: 0 });
    if (knob.current) knob.current.style.transform = "";
  };
  /* A finger on the view (not on a button) looks around as it drags, standing still or while the stick flies. */
  const startLook = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse" || lookFinger.current || !(event.target instanceof HTMLCanvasElement)) return;
    lookFinger.current = { id: event.pointerId, x: event.clientX, start: event.clientX, dragged: false };
    dragged.current = false;
  };
  const moveLook = (event: PointerEvent<HTMLDivElement>) => {
    const finger = lookFinger.current;
    if (!finger || event.pointerId !== finger.id) return;
    if (!finger.dragged && Math.abs(event.clientX - finger.start) < DRAG_PX) return;
    finger.dragged = dragged.current = true;
    world.current?.look(event.clientX - finger.x);
    finger.x = event.clientX;
  };
  const endLook = (event: PointerEvent<HTMLDivElement>) => {
    if (lookFinger.current?.id === event.pointerId) lookFinger.current = null;
  };
  // Pressing on something in the sight fires, for as long as the press lasts.
  const pressView = (event: PointerEvent<HTMLDivElement>) => {
    startLook(event);
    if (endPress.current) return; // another finger is already firing
    shot.current = event.button === 0 && event.target instanceof HTMLCanvasElement && (world.current?.targetAt(event.clientX, event.clientY) ?? false);
    if (!shot.current) return;
    world.current?.aimAt(event.clientX, event.clientY);
    setFire("press", true);
    const { pointerId } = event;
    const touch = event.pointerType !== "mouse";
    const stop = () => {
      endPress.current = null;
      setFire("press", false);
      // A finger aims only while it is down; then the sight goes back to helping (a mouse keeps aiming where it is).
      if (touch) world.current?.releaseAim();
      window.removeEventListener("pointerup", lift);
      window.removeEventListener("pointercancel", lift);
      window.removeEventListener("blur", stop);
    };
    const lift = (up: globalThis.PointerEvent) => { if (up.pointerId === pointerId) stop(); };
    endPress.current = stop;
    window.addEventListener("pointerup", lift);
    window.addEventListener("pointercancel", lift);
    window.addEventListener("blur", stop);
  };

  const planet = docked === null ? null : planets[docked];
  const paused = docked !== null || !moved;
  const project = planet && projectOf(planet);
  const fighting = battle !== null && battle.near && !battle.side;
  const left = planets.length - visited.length;
  const unblur = (event: { detail: number; currentTarget: HTMLElement }) => { if (event.detail > 0) event.currentTarget.blur(); };

  return (
    <dialog
      ref={dialog}
      className="game"
      aria-label="Nebo's Galaxy, a game about Aman's projects"
      tabIndex={-1}
      onCancel={(event) => {
        // One Chrome won't let the page stop is followed by a close: onClose goes back then, so not here as well.
        if (!event.cancelable) return;
        event.preventDefault();
        // Close requests without a key, such as the Android back gesture, still go back one step.
        // An Escape the keyboard handler just took must not go back a second time.
        if (event.timeStamp - escapeAt.current < 250) return;
        goBack();
      }}
      // After a few close requests in a row without a click or key in between (Android back),
      // Chrome closes the window whatever the page says. Then open it again and go back one step,
      // so only the game's own Exit (or a step back from the top level) ends the game.
      onClose={() => {
        const element = dialog.current;
        if (leaving.current || !element || typeof element.showModal !== "function" || !element.isConnected) return onClose();
        element.showModal();
        goBack();
      }}
    >
      {/* Browsers won't put a dialog itself in full screen, so this frame inside it goes full screen instead. */}
      <div ref={frame} className="game-frame">
      <div
        ref={holder}
        className="game-view"
        inert={over !== null}
        data-aim={state === "ready" && docked === null && over === null}
        onPointerMove={(event) => {
          if (event.pointerType === "mouse") world.current?.aimAt(event.clientX, event.clientY);
          else moveLook(event);
        }}
        onPointerDown={pressView}
        onPointerUp={endLook}
        onPointerCancel={endLook}
        onClick={(event) => {
          if (shot.current || dragged.current || !(event.target instanceof HTMLCanvasElement) || docked !== null) return;
          const hit = world.current?.planetAt(event.clientX, event.clientY) ?? null;
          if (hit !== null) choose(hit);
        }}
      >
        {/* Names that float with the planets. The map at the top does the same for keyboards and screen readers. */}
        <div className="game-labels" aria-hidden="true">
          {planets.map((item, index) => (
            <button key={item.id} ref={(node) => { planetLabels.current[index] = node; }} type="button" tabIndex={-1} className="game-label" data-lit={lit.includes(index)} data-attack={battle?.planet === index} onClick={() => choose(index)}>
              {item.name}{visited.includes(index) ? <Check size={15} /> : null}
            </button>
          ))}
          {skillStars.map((item, index) => (
            <span key={item.name} ref={(node) => { skillLabels.current[index] = node; }} className="game-skill" style={{ "--tone": item.color } as CSSProperties}>{item.name}</span>
          ))}
          <span ref={aim} className="game-aim" data-locked="false" data-pulse="b"><i /></span>
        </div>
      </div>

      {/* Red light at the edges of the screen while a planet is under attack: brighter on the side the attackers are. */}
      {battle && docked === null && !over ? <div className="game-alert" aria-hidden="true" data-side={battle.side ?? "both"} data-near={fighting} /> : null}

      <p className="sr-only" aria-live="assertive">{battle ? `${battle.name} on ${planets[battle.planet].name}!` : ""}</p>
      <p className="sr-only" aria-live="polite">{project && phase === "done" ? `Result: ${project.impact}` : ""}</p>

      {state === "loading" || state === "ready" ? <GameLoader key={attempt} ready={state === "ready"} /> : null}
      {state === "failed" || state === "no3d" ? (
        <div className="game-message" role="alert">
          <h2>{state === "no3d" ? "3D graphics are turned off" : "The game didn't start"}</h2>
          <p>{state === "no3d" ? "Turn on graphics (hardware) acceleration in your browser's settings, then try again." : "Something went wrong while loading. Trying again usually helps."} All the projects are on the page too.</p>
          <button type="button" className="game-next game-main" onClick={() => { setState("loading"); setAttempt((old) => old + 1); }}>Try again</button>
          <ul>{projects.map((item) => <li key={item.id}><button type="button" onClick={() => openOnPage(item.id)}>{item.title}</button></li>)}</ul>
        </div>
      ) : null}

      <div ref={topRow} className="game-top" inert={over !== null}>
        <p className="game-count">
          <span className="game-life" data-low={life.now <= 30}><Heart size={16} fill="currentColor" aria-hidden="true" /><i><b style={{ transform: `scaleX(${life.now / LIFE})` }} /></i><em key={life.hits}>{life.now}%</em><span className="sr-only"> life</span></span>
          <span className="game-count-planets"><b>{visited.length}</b>/{planets.length} planets</span>
          <span><b>{found.length}</b>/{skillStars.length}<span className="game-word"> skills</span><Sparkles className="game-mark" size={14} aria-hidden="true" /></span>
          {score.total ? <span className="game-score"><b>{score.total}</b><span className="game-word"> points</span>{score.combo > 1 ? <em key={score.combo}>×{Math.min(5, score.combo)}</em> : null}</span> : null}
        </p>
        {state === "ready" ? (
          // Only the countdown sits in the middle of the top bar now.
          <p className="game-wait" role="timer" data-soon={wait === null || wait <= 5} data-paused={paused} title={wait === null ? "A planet is under attack" : paused ? "The countdown is paused" : "Time until the next attack"}>
            <span>{wait === null ? "Attack!" : paused ? "Paused" : "Attack in"}</span>
            <b>{wait === null ? <Crosshair size={18} aria-hidden="true" /> : `${wait}s`}</b>
          </p>
        ) : null}
        <div className="game-corner">
          {full.able ? (
            <button type="button" className="game-full" aria-pressed={full.on} aria-label="Full screen" data-tip={full.on ? "Leave full screen" : "Full screen"} onClick={(event) => { unblur(event); toggleFull(); }}>
              {full.on ? <Minimize size={18} aria-hidden="true" /> : <Maximize size={18} aria-hidden="true" />}
            </button>
          ) : null}
          <button type="button" role="switch" aria-checked={soundOn} aria-label="Sound" data-tip={`Sound ${soundOn ? "on" : "off"} (M)`} className="game-sound" onClick={(event) => { unblur(event); void toggleSound(); }}>
            {soundOn ? <Volume2 size={19} aria-hidden="true" /> : <VolumeX size={19} aria-hidden="true" />}
          </button>
          <button type="button" className="game-exit" aria-label="Exit game" data-tip="Exit game" onClick={close}><DoorOpen size={19} aria-hidden="true" /></button>
        </div>
        {state === "ready" ? (
          // For keyboards and screen readers only: it shows up when it gets the focus, and stays out of the way otherwise.
          <nav className="game-map" aria-label="Fly to a planet">
            {planets.map((item, index) => (
              <button
                key={item.id}
                type="button"
                title={item.name}
                aria-label={`${item.name}${visited.includes(index) ? ", visited" : ""}${battle?.planet === index ? ", under attack" : ""}`}
                aria-current={docked === index ? "location" : undefined}
                data-attack={battle?.planet === index}
                style={{ "--from": item.colors[1], "--to": item.colors[0], "--deep": item.colors[2] } as CSSProperties}
                onClick={(event) => { unblur(event); choose(index); }}
              >
                <i>{visited.includes(index) ? <Check size={14} strokeWidth={3.5} aria-hidden="true" /> : null}</i>
              </button>
            ))}
          </nav>
        ) : null}
      </div>

      <div className="game-news">
        {battle && docked === null && !over ? (
          <section className="game-battle" key={`${battle.round}`} aria-label="Attack" data-lost={battle.shield <= 0}>
            <p className="game-battle-title">{battle.name}</p>
            <div className="game-shield" role="meter" aria-label="Shield" aria-valuemin={0} aria-valuemax={100} aria-valuenow={battle.shield}>
              <Shield size={17} aria-hidden="true" /><i><b style={{ transform: `scaleX(${battle.shield / 100})` }} /></i><span>{battle.left}<span className="sr-only"> attackers left</span></span>
            </div>
          </section>
        ) : null}
        <div className="game-note" role="status">{note ? <p key={note.id}>{note.text}</p> : null}</div>
      </div>

      {life.hits ? <span key={life.hits} className="game-hurt" aria-hidden="true" /> : null}

      {over ? (
        <div className="game-over">
          <section ref={overPanel} tabIndex={-1} role="alertdialog" aria-labelledby="game-over-title" aria-describedby="game-over-text">
            <h2 id="game-over-title">Game over</h2>
            <p id="game-over-text">Nebo ran out of life. You scored <b>{over.score}</b>{over.planets ? ` and saved ${over.planets === 1 ? "1 planet" : `${over.planets} planets`}` : ""}.{over.record ? " That's your best so far!" : over.best ? ` Your best is ${over.best}.` : ""}</p>
            <div className="game-actions">
              <button type="button" className="game-main" onClick={restart}><RotateCcw size={17} aria-hidden="true" />Restart</button>
              <button type="button" onClick={close}>Exit game</button>
            </div>
            <p className="game-small">Collect skills to gain life. Dodge red shots, attackers and asteroids.</p>
          </section>
        </div>
      ) : null}

      {state === "ready" && docked === null && !over ? (
        <div className="game-bottom">
          {invite && !fighting ? (
            <section className="game-invite" aria-label="Contact Aman">
              <button type="button" className="game-close" aria-label="Keep exploring" title="Keep exploring" onClick={() => setInvite(false)}><X size={17} aria-hidden="true" /></button>
              <h2>Every planet visited!</h2>
              <p>Like what you see? Email is the fastest way to reach Aman.</p>
              <div className="game-actions">
                <a className="game-main" href={`mailto:${profile.email}`}><Mail size={17} aria-hidden="true" />Email Aman</a>
                <a href={`${BASE}${profile.resume}`} download><Download size={17} aria-hidden="true" />Resume</a>
              </div>
            </section>
          ) : fighting ? (battle.round === 0 ? <p className="game-help"><span className="game-help-keys">Get an attacker in the sight, hold <kbd>Space</kbd> to fire</span><span className="game-help-touch">Get an attacker in the sight, hold the red button</span></p> : null) : (
            <>
              {!moved && target === null && beside === null ? <p className="game-help"><span className="game-help-keys"><kbd>W</kbd><kbd>S</kbd> to fly, <kbd>A</kbd><kbd>D</kbd> to turn, <kbd>Shift</kbd> to speed up, <kbd>Space</kbd> to fire.</span><span className="game-help-touch">Stick to fly, drag the screen to look around.</span> Or tap a planet.</p> : null}
              {beside !== null && target === null ? <button type="button" className="game-next game-main" onClick={(event) => { unblur(event); open(beside); }}>Open {planets[beside].name}<kbd>E</kbd></button> : null}
            </>
          )}
        </div>
      ) : null}

      {state === "ready" ? (
        <div className="game-touch" hidden={docked !== null || over !== null}>
          <div
            className="game-stick"
            data-held={stickHeld}
            aria-hidden="true"
            onPointerDown={takeStick}
            onPointerMove={moveStick}
            onPointerUp={dropStick}
            onPointerCancel={dropStick}
            onLostPointerCapture={dropStick}
          ><span ref={knob} /></div>
          <HoldButton className="game-boost" label="Speed up" onHold={(boost) => world.current?.steer({ boost })}><Zap size={22} aria-hidden="true" /></HoldButton>
          <HoldButton className="game-fire" label="Fire the laser" onHold={(fire) => setFire("button", fire)}><Crosshair size={34} aria-hidden="true" /></HoldButton>
        </div>
      ) : null}

      {planet && project ? (
        <section ref={card} key={planet.id} className="game-card" aria-labelledby="game-title" style={{ "--tone": planet.colors[1] } as CSSProperties}>
          <button type="button" className="game-close" aria-label="Leave this planet" title="Leave this planet" onClick={() => world.current?.leave()}><X size={18} aria-hidden="true" /></button>
          <div className="game-card-text">
            <h2 id="game-title">{project.title}</h2>
            <p className="game-sub">{project.subtitle}</p>
            {phase === "done" ? (
              <div className="game-result" key="done">
                <p className="game-impact">{project.impact}</p>
                <p>{project.solution}</p>
                <ul className="game-stack" aria-label="Built with">{project.stack.map((item) => <li key={item}>{item}</li>)}</ul>
              </div>
            ) : (
              <>
                <p>{project.problem}</p>
                <ol className="game-steps">
                  {planet.demo.steps.map((text, index) => (
                    <li key={text} data-on={phase === "running" && step >= index} aria-current={phase === "running" && step === index ? "step" : undefined}>{text}</li>
                  ))}
                </ol>
              </>
            )}
          </div>
          <div className="game-actions">
            {phase === "idle" ? <button ref={mainButton} key="start" type="button" className="game-main" onClick={start}><Play size={17} aria-hidden="true" />Start the machine</button> : null}
            {phase === "running" ? <button ref={mainButton} key="skip" type="button" onClick={() => world.current?.skip()}>Skip to the result</button> : null}
            {phase === "done" ? (
              <>
                <button ref={mainButton} key="next" type="button" className="game-main" onClick={goNext}>{left ? "Next planet" : "Back to space"}<ArrowRight size={17} aria-hidden="true" /></button>
                <button type="button" onClick={() => openOnPage(planet.id)}>Case study<ArrowUpRight size={17} aria-hidden="true" /></button>
                <button type="button" className="game-icon" aria-label="Run the machine again" title="Run again" onClick={start}><RotateCcw size={17} aria-hidden="true" /></button>
              </>
            ) : null}
          </div>
          <p className="game-small">A simplified demo with made-up data.</p>
        </section>
      ) : null}
      </div>
    </dialog>
  );
}
