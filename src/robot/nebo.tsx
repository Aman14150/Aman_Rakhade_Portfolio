"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent, type PointerEvent } from "react";
import { ArrowUp, ArrowUpRight, ChevronDown, Download, Pause, Play, Rocket, SkipForward, Volume2, VolumeX, X } from "lucide-react";
import type { Guide, Message } from "@/guide/use-guide";
import { certifications, education, experiences, projects } from "@/data/portfolio";
import { cardInView, currentSection, placeAt, restSpot, sideAwayFrom, skillSpot, tailAt, type SectionId, type Side, type Spot } from "@/robot/flight";
import type { Mood } from "@/robot/nebo-face";
import type { Gesture, NeboModel, Pose } from "@/robot/nebo-model";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
/** The model behind the optional AI helper, named in the AI notice (for example "Google Gemini"). Empty: no name is shown. */
const AI_NAME = process.env.NEXT_PUBLIC_GUIDE_AI_NAME?.trim() ?? "";
const CANVAS = 300; // CSS pixels; Nebo is scaled from this size
const LOOK_OVER_S = 1.8;
const SLEEP_AFTER_S = 50;
const REMARK_S = 6;
/** Cards that sit on one side of the page. Pointing at one sends Nebo to the other side. */
const CARDS = ".project-card, .certification-card, .contact-feature, .contact-row, .hero-art, .education-card > *";
const starters = ["Who is Aman?", "Show me the healthcare projects", "What are his skills?", "Take the one-minute tour"];

type Reaction = { mood: Mood; gesture?: Gesture; emoji?: string; trick?: "spin" | "roll" };

/** What Nebo says in short, and how it reacts, as a visitor reaches each section. */
const SECTION_NOTES: Record<SectionId, Reaction & { text: string }> = {
  about: { text: "Hi, I'm Nebo! Scroll with me, or ask me about Aman.", mood: "happy", gesture: "wave", emoji: "👋" },
  projects: { text: `${projects.length} projects live here. Stop at one and I'll sum it up.`, mood: "starry", gesture: "cheer", emoji: "🚀", trick: "roll" },
  experience: { text: `${experiences[0].role} now, after ${experiences.length - 1} web development internships.`, mood: "cool", gesture: "talk", emoji: "💼" },
  skills: { text: "My home galaxy! Drag to spin it, or tap a skill.", mood: "love", gesture: "dance", emoji: "🪐", trick: "spin" },
  certifications: { text: `${certifications.length} badges: Microsoft, AWS and Google Cloud.`, mood: "starry", gesture: "cheer", emoji: "🏅" },
  contact: { text: "That's everything! Email is the fastest way to say hi.", mood: "love", gesture: "hug", emoji: "💌", trick: "spin" },
};

/** What Nebo says when the visitor stops at one card. The keys are the ids on the page; keep each to two lines, with facts from portfolio.ts. */
const CARD_NOTES: Record<string, Reaction & { text: string }> = {
  "project-talentmatch": { text: "Cut manual resume screening by about 80%.", mood: "starry", gesture: "talk", emoji: "🚀" },
  "project-civicdesk": { text: "The current project: town services, each town's data kept apart.", mood: "cool", gesture: "talk", emoji: "🏛️" },
  "project-claims": { text: "Claims, policies and payments, all in one search.", mood: "starry", gesture: "talk", emoji: "🔎" },
  "project-fax": { text: "Reads clinical faxes. Accuracy rose from 90.3% to 93.4%.", mood: "starry", gesture: "talk", emoji: "📠" },
  "project-mediassist": { text: "A voice and chat receptionist in the works, with staff handoff.", mood: "happy", gesture: "talk", emoji: "🏥" },
  "project-yojna": { text: "Finds government schemes, by voice or text.", mood: "happy", gesture: "talk", emoji: "🗣️" },
  "project-diabetes": { text: "Machine learning basics, from training to a web form.", mood: "curious", gesture: "talk", emoji: "📈" },
  "project-doctordoor": { text: "Appointments, staff and records on one dashboard.", mood: "happy", gesture: "talk", emoji: "🩺" },
  "project-workhub": { text: "Team tasks and chat on one shared dashboard.", mood: "happy", gesture: "talk", emoji: "✅" },
  "job-masycoda": { text: "The current job: AI for recruitment and healthcare, and a town services platform.", mood: "cool", gesture: "talk", emoji: "💼" },
  "job-webbeta": { text: "Pages loaded 25% faster here, with new REST APIs.", mood: "happy", gesture: "talk", emoji: "⚡" },
  "job-codemate": { text: "Full-stack features with MongoDB, Express, React and Node.js.", mood: "happy", gesture: "talk", emoji: "🧩" },
  "job-ankhub": { text: "Where it began: responsive pages with HTML, CSS and JavaScript.", mood: "love", gesture: "talk", emoji: "🌱" },
  education: { text: `${education[0].title}, ${education[0].result}.`, mood: "starry", gesture: "cheer", emoji: "🎓" },
};
const noteFor = (key: string) => CARD_NOTES[key] ?? SECTION_NOTES[key as SectionId];

/** Reactions to what the visitor points at. */
const HOVERS: Array<[string, Reaction]> = [
  ["a[download]", { mood: "love", gesture: "hug", emoji: "📄" }],
  [".contact-row, .contact-primary-link, .contact-copy-button", { mood: "wink", gesture: "wave", emoji: "💬" }],
  [".certification-card", { mood: "starry", emoji: "✨" }],
  [".project-card", { mood: "curious", emoji: "👀" }],
  [".experience-card", { mood: "happy", emoji: "💡" }],
];

const hasMouse = () => window.matchMedia("(pointer: fine)").matches;
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** Three dots that wave like someone typing. */
function Dots() {
  return <p className="nebo-dots" aria-hidden="true"><i /><i /><i /></p>;
}

function StepLink({ link }: { link: { href: string; label: string } }) {
  const file = link.href.startsWith("/");
  const external = link.href.startsWith("http");
  return (
    <a className="nebo-link" href={file ? `${BASE}${link.href}` : link.href} download={file || undefined} target={external ? "_blank" : undefined} rel={external ? "noreferrer" : undefined}>
      {link.label}{file ? <Download size={16} aria-hidden="true" /> : <ArrowUpRight size={16} aria-hidden="true" />}
    </a>
  );
}

function Answer({ message, guide, travelling }: { message: Message; guide: Guide; travelling: boolean }) {
  const progress = `${message.id}-${message.shown}`;
  const [revisit, setRevisit] = useState<{ progress: string; index: number } | null>(null);
  const index = revisit?.progress === progress ? revisit.index : message.shown - 1;
  const step = message.steps[index];
  const isPaused = message.state === "paused";
  const presenting = message.steps.length > 1 && (message.state === "playing" || isPaused);

  const goTo = (to: number) => {
    if (message.state === "playing") guide.pause(message.id);
    setRevisit({ progress, index: to });
    void guide.show(message.steps[to]);
  };

  return (
    <>
      {message.state === "thinking" || !step || travelling ? (
        <Dots />
      ) : (
        <div key={index} className="nebo-step">
          {message.matched ? <p className="nebo-note">AI matched this to “{message.matched}”</p> : null}
          {message.ai ? <p className="nebo-note">Picked by AI from the portfolio, word for word</p> : null}
          <p>{step.text}</p>
          {step.link ? <StepLink link={step.link} /> : null}
        </div>
      )}
      {message.steps.length > 1 && message.shown > 0 ? (
        <div className="nebo-steps">
          {message.steps.map((item, at) => (
            <button key={at} type="button" disabled={at >= message.shown} aria-current={at === index ? "step" : undefined} aria-label={`Part ${at + 1} of ${message.steps.length}${item.label ? `: ${item.label}` : ""}`} onClick={() => goTo(at)} />
          ))}
        </div>
      ) : null}
      {presenting ? (
        <div className="nebo-controls">
          <button type="button" onClick={() => (isPaused ? guide.next(message.id) : guide.pause(message.id))}>
            {isPaused ? <Play size={15} aria-hidden="true" /> : <Pause size={15} aria-hidden="true" />}{isPaused ? "Continue" : "Pause"}
          </button>
          <button type="button" onClick={() => guide.next(message.id)}><SkipForward size={15} aria-hidden="true" />Next</button>
          <button type="button" onClick={guide.stop}>Stop</button>
        </div>
      ) : null}
      {message.state === "done" ? (
        <div className="nebo-chips">
          {message.followups.map((item) => <button key={item} type="button" onClick={() => void guide.ask(item)}>{item}</button>)}
        </div>
      ) : null}
    </>
  );
}

export function Nebo({ guide }: { guide: Guide }) {
  const { open, messages, close, ask, scene, setOpen } = guide;
  const last = messages[messages.length - 1];
  const [question, setQuestion] = useState("");
  const [drawn, setDrawn] = useState(false);
  // Nebo sleeps in the corner until the visitor does something. Once closed, it stays asleep until it is tapped.
  const [state, setState] = useState<"new" | "awake" | "closed">("new");
  if (open && state !== "awake") setState("awake");
  const resting = state !== "awake";
  const [remark, setRemark] = useState<{ id: string; show: boolean }>({ id: "about", show: false });
  /** Dots while the visitor scrolls; words once they stop. */
  const [typing, setTyping] = useState(false);
  /** The page is on its way to what the answer is about. */
  const [travelling, setTravelling] = useState(false);
  const [emoji, setEmoji] = useState({ id: 0, text: "" });
  const input = useRef<HTMLInputElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const beam = useRef<SVGSVGElement>(null);
  const tail = useRef<SVGSVGElement>(null);
  const dock = useRef<HTMLElement>(null);
  const focusInside = useRef(false);
  const drag = useRef<{ x: number; y: number; moved: boolean; startX: number; startY: number } | null>(null);
  const reaction = useRef<{ mood: Mood; gesture?: Gesture; until: number } | null>(null);
  const tricks = useRef({ spin: 0, roll: 0 });
  /** What the animation loop needs to know, without restarting it. */
  const live = useRef({ open, last, resting, remark: remark.show });
  useEffect(() => { live.current = { open, last, resting, remark: remark.show }; }, [last, open, remark.show, resting]);

  useEffect(() => {
    if (state !== "new") return;
    const events = ["scroll", "pointerdown", "keydown"] as const;
    const wake = () => setState("awake");
    // Wait a moment: browsers scroll by themselves when they restore a page.
    const id = window.setTimeout(() => {
      if (sessionStorage.getItem("nebo") === "closed") setState("closed");
      else events.forEach((name) => window.addEventListener(name, wake, { passive: true, once: true }));
    }, 900);
    return () => {
      window.clearTimeout(id);
      events.forEach((name) => window.removeEventListener(name, wake));
    };
  }, [state]);

  const react = useCallback((next: Reaction, forMs = 1600) => {
    reaction.current = { mood: next.mood, gesture: next.gesture, until: performance.now() + forMs };
    if (next.trick) tricks.current[next.trick] = 1;
    if (next.emoji) setEmoji((old) => ({ id: old.id + 1, text: next.emoji! }));
  }, []);

  /* ---------- Flight ---------- */
  useEffect(() => {
    const holder = body.current;
    const surface = canvas.current;
    const panel = dock.current;
    const point = tail.current;
    const light = beam.current;
    if (!holder || !surface || !panel || !point || !light) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    let model: NeboModel | null = null;
    let frame = 0;
    let stopped = false;
    let before = performance.now();
    let skipped = false;
    const at = { ...restSpot(document.documentElement.clientWidth, window.innerHeight), vx: 0, vy: 0 };
    const pointer = { x: 0, y: 0, seen: -1e6 };
    const pose: Pose = { mood: "calm", gesture: "rest", look: { x: 0, y: 0 }, aim: { x: -1, y: 0 }, lean: { x: 0, y: 0 }, spin: 0, roll: 0, thrust: 0 };
    let shownScene: unknown = null;
    let arrivedAt = 0;
    let active = performance.now();
    let asleep = false;
    let nextTrick = 8;
    const met = new Set<string>(); // sections Nebo has introduced
    let said = "";
    let focus = { key: "", since: 0 };
    let travelled = 0; // how far the visitor has scrolled without stopping
    let movedAt = 0;
    let isTyping = false;
    let isTravelling = false;
    let readAt: number | null = null; // where the page was when the answer was given
    let remarkUntil = 0;
    let wasResting = true;
    let nextSnore = 2;
    let side: Side = "right";
    let wished: { side: Side; since: number } = { side, since: 0 };
    let shift = 1; // where the panel is: 0 left, 1 right
    let glide = 0; // how fast it is moving there
    let card: Element | null = null; // the card under the mouse
    let scrolled = window.scrollY;
    let rush = 0;
    let lastHover = 0;

    const awake = () => {
      active = performance.now();
      if (!asleep) return;
      asleep = false;
      react({ mood: "surprised", emoji: "❗" }, 900);
    };
    const onPointer = (event: globalThis.PointerEvent) => {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.seen = performance.now();
      awake();
    };
    const onHover = (event: globalThis.PointerEvent) => {
      const now = performance.now();
      if (event.pointerType === "mouse") card = (event.target as Element).closest?.(CARDS) ?? null;
      if (event.pointerType !== "mouse" || live.current.open || live.current.resting || now - lastHover < 2600) return;
      const hit = HOVERS.find(([selector]) => (event.target as Element).closest?.(selector));
      if (!hit) return;
      lastHover = now;
      react(hit[1], 1500);
    };
    window.addEventListener("pointermove", onPointer, { passive: true });
    document.addEventListener("pointerover", onHover, { passive: true });
    window.addEventListener("scroll", awake, { passive: true });
    window.addEventListener("keydown", awake);
    // Sunglasses on when the lights come on.
    const themeWatch = new MutationObserver(() => {
      if (live.current.resting) return;
      const bright = document.documentElement.dataset.theme === "light";
      react({ mood: bright ? "cool" : "happy", emoji: bright ? "☀️" : "🌙", trick: "spin" }, 2200);
    });
    themeWatch.observe(document.documentElement, { attributeFilter: ["data-theme"] });

    const tick = (now: number) => {
      frame = window.requestAnimationFrame(tick);
      if (document.documentElement.dataset.playing) { // the game is open on top of the page
        before = now;
        return;
      }
      const seconds = now / 1000;
      const { open: isOpen, last: message, resting: isResting, remark: saying } = live.current;
      const width = document.documentElement.clientWidth;
      const height = window.innerHeight;
      const still = calm.matches;
      const speed = Math.hypot(at.vx, at.vy);
      // Half the frames are enough while Nebo hovers in place, which saves battery.
      skipped = speed < 14 && !drag.current && !skipped;
      if (skipped) return;
      const dt = Math.min(0.05, (now - before) / 1000);
      before = now;
      const scrollSpeed = dt ? (window.scrollY - scrolled) / dt : 0;
      scrolled = window.scrollY;
      rush += (scrollSpeed - rush) * Math.min(1, dt * 7);

      /* 1. Choose where to be and what to do. */
      let spot: Spot;
      let beamTo: DOMRect | null = null;
      let sweep = 0;
      let looking: { x: number; y: number } | null = null;
      const current = isOpen ? scene.current : null;
      if (current !== shownScene) {
        shownScene = current;
        arrivedAt = 0;
      }
      if (current?.arrived && !arrivedAt) arrivedAt = seconds;
      const since = arrivedAt ? seconds - arrivedAt : 0;
      const flying = !still && !isResting;
      const profileOpen = document.querySelector(".profile-is-open") !== null;
      const near = (rect: DOMRect) => now - pointer.seen < 1e5 && pointer.x > rect.left - 30 && pointer.x < rect.right + 30 && pointer.y > rect.top - 30;
      const size = { width: panel.offsetWidth, height: panel.offsetHeight };
      /** Moves to a side once it has been the right one for a moment, so Nebo never flickers between two. */
      const goTo = (next: Side, waitS: number) => {
        if (next !== wished.side) wished = { side: next, since: seconds };
        if (next !== side && seconds - wished.since >= waitS) side = next;
      };
      if (wasResting && !isResting) {
        // Waking up: jump, then greet the section the visitor is on.
        said = "";
        focus = { key: "", since: 0 };
        active = now;
        asleep = false;
        react({ mood: "surprised", gesture: "cheer", emoji: "❗", trick: "spin" }, 900);
      }
      wasResting = isResting;
      pose.gesture = "rest";
      pose.mood = "calm";

      const scrolledBy = Math.abs(scrollSpeed) * dt;
      if (scrolledBy > 0.5) {
        travelled += scrolledBy;
        movedAt = seconds;
      } else if (seconds - movedAt > 0.32) travelled = 0;
      // Stay put while someone is using the bubble.
      const inUse = near(panel.getBoundingClientRect()) || Boolean(input.current?.value);
      const nowTyping = !isOpen && !isResting && !inUse && travelled > 50;
      if (nowTyping !== isTyping) setTyping((isTyping = nowTyping));
      const nowTravelling = Boolean(current?.target && !current.arrived);
      if (nowTravelling !== isTravelling) setTravelling((isTravelling = nowTravelling));
      if (!isOpen || isTravelling) readAt = null;
      else {
        readAt ??= window.scrollY;
        // Once the visitor has read an answer and moved on, Nebo goes back to keeping them company.
        if (Math.abs(window.scrollY - readAt) > height * 0.7 && !inUse && (!message || message.state === "done")) close();
      }

      if (isOpen) {
        const skill = current?.skill ? document.querySelector<HTMLElement>(`[data-skill="${CSS.escape(current.skill)}"]`) : null;
        const target = skill ?? (current?.target ? document.getElementById(current.target) : null);
        // The answer opens on the side away from what it is about.
        const about = current?.target ? document.getElementById(current.target) : null;
        if (about) goTo(sideAwayFrom(about, width), 0);
        spot = placeAt(side, shift, width, height, size, profileOpen).nebo;
        if (current?.target && !current.arrived) pose.mood = "curious";
        else if (target && since > 0) {
          const rect = target.getBoundingClientRect();
          looking = { x: rect.left + rect.width / 2, y: clamp(rect.top + rect.height / 2, 80, height - 120) };
          pose.gesture = since < LOOK_OVER_S + 1.2 ? "point" : since < 9 ? "talk" : "rest";
          pose.mood = since < LOOK_OVER_S ? "curious" : "calm";
          if (skill && flying && since < 4.2 && rect.top > 70 && rect.bottom < height - 60) {
            // Fly up to the skill, then come back down to talk.
            spot = skillSpot(rect, width, height);
            pose.mood = "happy";
            pose.gesture = "point";
          } else if (!skill && since < LOOK_OVER_S && flying) {
            beamTo = rect;
            sweep = clamp(since / LOOK_OVER_S, 0, 1);
          }
        } else if (message && since < 6) pose.gesture = "talk";
        if (message?.state === "thinking") pose.mood = "thinking";
        else if (message && ["missing", "unknown", "refused"].includes(message.kind)) pose.mood = "unsure";
        else if (message?.kind === "chat") { pose.mood = "happy"; pose.gesture = "wave"; }
      } else {
        if (card && !card.isConnected) card = null;
        const seen = currentSection(height);
        const pointed = card?.closest<HTMLElement>(".project-card") ?? null;
        const inView = pointed ?? cardInView(height, pointer.x);
        const reading = inView?.closest("main > section")?.id === seen ? inView : null;
        // Each section is introduced once; after that Nebo talks about the card being read.
        const key = met.has(seen) && reading && CARD_NOTES[reading.id] ? reading.id : seen;
        if (key !== focus.key) focus = { key, since: seconds };
        // An introduction gets its full time, unless the visitor points at a card.
        const introducing = saying && said in SECTION_NOTES && !pointed;
        if (!isResting && !isTyping && !inUse && !introducing && key !== said && seconds - focus.since > 0.45) {
          said = key;
          met.add(seen);
          const note = noteFor(key);
          react(still ? { ...note, trick: undefined } : note, 2600);
          remarkUntil = seconds + REMARK_S;
          setRemark({ id: key, show: true });
        }
        if (isTyping) said = ""; // say it again wherever the visitor stops
        if (saying && seconds > remarkUntil) setRemark((old) => ({ ...old, show: false }));
        if (isResting || !inUse) goTo(sideAwayFrom(card ?? reading ?? document.getElementById(seen) ?? panel, width), isResting ? 0 : 0.4);
        spot = isResting ? restSpot(width, height) : placeAt(side, shift, width, height, size, profileOpen).nebo;
        if (saying && !still) pose.gesture = said === "about" && seconds % 7 < 2 ? "wave" : "talk";
        if (Math.abs(rush) > 2600) pose.mood = "surprised";

        // Small tricks, so Nebo never looks frozen.
        nextTrick -= dt;
        if (nextTrick < 0 && flying && !asleep) {
          nextTrick = 7 + Math.random() * 6;
          const pick = Math.random();
          if (pick < 0.3) react({ mood: "happy", trick: "spin" });
          else if (pick < 0.5) react({ mood: "dizzy", trick: "roll", emoji: "💫" }, 2000);
          else if (pick < 0.75) react({ mood: "happy", gesture: "dance", emoji: "🎵" }, 2400);
          else react({ mood: "wink", gesture: "wave" });
        }
        if (isResting || now - active > SLEEP_AFTER_S * 1000) {
          nextSnore -= dt;
          if (nextSnore < 0 && !still) {
            nextSnore = 5;
            setEmoji((old) => ({ id: old.id + 1, text: "💤" }));
          }
          asleep = !isResting;
          pose.mood = "asleep";
          pose.gesture = "rest";
        }
      }

      const extra = reaction.current;
      if (extra && now < extra.until) {
        pose.mood = extra.mood;
        if (extra.gesture && !beamTo) pose.gesture = extra.gesture;
      }
      if (!still) {
        pose.spin += tricks.current.spin;
        pose.roll += tricks.current.roll;
      }
      tricks.current.spin = 0;
      tricks.current.roll = 0;

      /* 2. Fly there on a spring, or follow the pointer while dragged. The panel glides along. */
      const goal = side === "right" ? 1 : 0;
      if (still || isResting) {
        shift = goal;
        glide = 0;
      } else {
        glide += ((goal - shift) * 46 - glide * 12.6) * dt;
        shift += glide * dt;
        // Hop over the panel instead of flying through it.
        if (!beamTo) spot.y -= Math.sin(Math.PI * clamp(shift, 0, 1)) * size.height * 0.85;
      }
      const place = placeAt(side, shift, width, height, size, profileOpen);
      panel.style.transform = `translate3d(${place.panel.x.toFixed(1)}px, ${place.panel.y.toFixed(1)}px, 0)`;

      if (drag.current?.moved) {
        const { x, y } = drag.current;
        if (dt) {
          at.vx = clamp((x - at.x) / dt, -2600, 2600);
          at.vy = clamp((y - at.y) / dt, -2600, 2600);
        }
        at.x = x;
        at.y = y;
        pose.mood = "surprised";
        pose.gesture = "cheer";
      } else if (still) {
        Object.assign(at, { x: spot.x, y: spot.y, vx: 0, vy: 0 });
      } else {
        at.vx += ((spot.x - at.x) * 21 - at.vx * 7.4) * dt;
        at.vy += ((spot.y - at.y) * 30 - at.vy * 8.2) * dt;
        // Scrolling gives a little push, as if Nebo were floating in the page.
        at.vy += clamp(rush * 0.35, -500, 500) * dt;
        at.x += at.vx * dt;
        at.y = Math.min(at.y + at.vy * dt, Math.max(height - at.size * 0.36, at.y - 30));
      }
      at.size += (spot.size - at.size) * (still ? 1 : 1 - Math.exp(-6 * dt));

      /* 3. Look at the subject, the visitor's typing, or the pointer. */
      const field = input.current;
      if (!looking && field && document.activeElement === field && field.value) {
        const rect = field.getBoundingClientRect();
        looking = { x: rect.left + rect.width / 2, y: rect.top };
        if (pose.mood === "calm") pose.mood = "curious";
      }
      if (!looking && now - pointer.seen < 4000) looking = pointer;
      pose.look = looking
        ? { x: clamp((looking.x - at.x) / 420, -1, 1), y: clamp((looking.y - at.y) / 420, -1, 1) }
        : { x: Math.sin(seconds * 0.7) * 0.4, y: Math.sin(seconds * 0.43) * 0.15 };
      if (looking) {
        const length = Math.hypot(looking.x - at.x, looking.y - at.y) || 1;
        pose.aim = { x: (looking.x - at.x) / length, y: (looking.y - at.y) / length };
      } else pose.aim = { x: -1, y: 0.1 };
      pose.lean = still ? { x: 0, y: 0 } : { x: clamp(at.vx / 700, -1, 1), y: clamp((at.vy - rush * 0.12) / 900, -1, 1) };
      pose.thrust = clamp(speed / 600, 0, 1);

      /* 4. Draw. */
      holder.style.transform = `translate3d(${(at.x - CANVAS / 2).toFixed(1)}px, ${(at.y - CANVAS / 2).toFixed(1)}px, 0) scale(${(at.size / CANVAS).toFixed(3)})`;
      // The tail grows out of the bubble towards Nebo's head.
      const tip = tailAt(at, place, size);
      point.style.opacity = isResting || Math.hypot(tip.x - at.x, tip.y - at.y) > at.size * 1.2 ? "0" : "1";
      point.style.transform = `translate3d(${tip.x.toFixed(1)}px, ${tip.y.toFixed(1)}px, 0) rotate(${tip.turn}deg)`;
      light.style.opacity = beamTo ? String(Math.sin(sweep * Math.PI) * 0.9) : "0";
      if (beamTo) {
        // A scanning light rises over the visible part of the target.
        const top = Math.max(beamTo.top, 90);
        const low = Math.max(top + 10, Math.min(beamTo.bottom, height - 200));
        const line = low - (low - top) * sweep;
        const left = Math.max(0, beamTo.left);
        const right = Math.min(beamTo.right, width);
        light.querySelector("polygon")!.setAttribute("points", `${at.x},${at.y - at.size * 0.2} ${left},${line} ${right},${line}`);
        const edge = light.querySelector("line")!;
        for (const [name, value] of [["x1", left], ["x2", right], ["y1", line], ["y2", line]] as const) edge.setAttribute(name, String(value));
      }
      model?.draw(pose, dt, still);
    };
    frame = window.requestAnimationFrame(tick);

    // The 3D part loads after the page is ready to use. If it can't run, the still picture flies instead.
    const load = window.setTimeout(async () => {
      try {
        const { createNebo } = await import("@/robot/nebo-model");
        if (stopped) return;
        model = createNebo(surface, Math.round(CANVAS * clamp(window.devicePixelRatio, 1, 1.5)));
        setDrawn(true);
      } catch {
        model = null;
      }
    }, 150);

    return () => {
      stopped = true;
      window.clearTimeout(load);
      window.cancelAnimationFrame(frame);
      themeWatch.disconnect();
      window.removeEventListener("pointermove", onPointer);
      document.removeEventListener("pointerover", onHover);
      window.removeEventListener("scroll", awake);
      window.removeEventListener("keydown", awake);
      model?.dispose();
    };
  }, [close, react, scene]);

  /* ---------- Poke, drag and throw ---------- */
  const onDown = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.button) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { x: event.clientX, y: event.clientY, startX: event.clientX, startY: event.clientY, moved: false };
  };
  const onMove = (event: PointerEvent<HTMLButtonElement>) => {
    const held = drag.current;
    if (!held) return;
    held.x = event.clientX;
    held.y = event.clientY;
    if (Math.hypot(held.x - held.startX, held.y - held.startY) > 8) held.moved = true;
  };
  const wasDragged = useRef(false);
  const onUp = () => {
    wasDragged.current = Boolean(drag.current?.moved);
    drag.current = null;
    if (wasDragged.current) react({ mood: "dizzy", emoji: "😵‍💫", trick: "roll" }, 2200);
  };
  const onPoke = () => {
    if (wasDragged.current) {
      wasDragged.current = false;
      return;
    }
    if (!resting) react({ mood: "love", gesture: "cheer", emoji: "💖", trick: "spin" });
    sessionStorage.removeItem("nebo");
    if (!open) setOpen(true);
    // The question box may only just be appearing, so focus it once it is there.
    if (hasMouse()) window.setTimeout(() => input.current?.focus({ preventScroll: true }), 60);
  };

  /* ---------- Keyboard and focus ---------- */
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || document.documentElement.dataset.playing) return; // the game has its own Escape
      close();
      if (hasMouse()) input.current?.focus({ preventScroll: true });
    };
    const onFocus = (event: FocusEvent) => {
      focusInside.current = Boolean((event.target as Element).closest?.(".nebo-answer"));
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("focusin", onFocus);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("focusin", onFocus);
    };
  }, [close, open]);

  const progress = last ? `${last.id}-${last.shown}-${last.state}` : "";
  useEffect(() => {
    // Buttons such as Next disappear when an answer ends; hand their focus to the question box.
    if (focusInside.current && document.activeElement === document.body && hasMouse()) input.current?.focus({ preventScroll: true });
  }, [progress]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!question.trim()) return;
    // On phones the keyboard would hide the part Nebo is about to show.
    if (!hasMouse()) input.current?.blur();
    void ask(question);
    setQuestion("");
  };

  const hideAnswer = () => {
    close();
    if (hasMouse()) input.current?.focus({ preventScroll: true });
  };

  const closeNebo = () => {
    close();
    setRemark((old) => ({ ...old, show: false }));
    setState("closed");
    sessionStorage.setItem("nebo", "closed");
  };

  return (
    <div className="nebo-layer nebo-ui" data-open={open}>
      <svg ref={beam} className="nebo-beam" aria-hidden="true">
        <defs><linearGradient id="nebo-light" x1="1" y1="0" x2="0" y2="0.6"><stop offset="0" stopColor="#8ee2f4" stopOpacity="0.5" /><stop offset="1" stopColor="#8ee2f4" stopOpacity="0.06" /></linearGradient></defs>
        <polygon fill="url(#nebo-light)" />
        <line stroke="#8ee2f4" strokeWidth="2" />
      </svg>

      {/* Always on the page, so screen readers announce the first answer too. */}
      <p className="sr-only" aria-live="polite">{open && last?.shown ? last.steps[last.shown - 1].text : ""}</p>


      {/* One panel: the question box, with short notes and answers opening above it. */}
      <section ref={dock} className="nebo-dock" data-show={!resting} data-typing={typing} inert={resting} aria-label="Chat with Nebo">
        <Dots />
        <div className="nebo-body" inert={typing}>
          <div>
            {open ? (
              <div className="nebo-answer">
                <div className="nebo-head">
                  <p>{last?.question ?? "Where shall we go?"}</p>
                  <button type="button" aria-pressed={guide.voice} aria-label="Read answers aloud" title="Read answers aloud" onClick={guide.toggleVoice}>
                    {guide.voice ? <Volume2 size={16} aria-hidden="true" /> : <VolumeX size={16} aria-hidden="true" />}
                  </button>
                  <button type="button" aria-label="Hide the answer" title="Hide the answer" onClick={hideAnswer}><ChevronDown size={18} aria-hidden="true" /></button>
                </div>
                <div className="nebo-answer-text">
                  {last ? <Answer key={last.id} message={last} guide={guide} travelling={travelling} /> : (
                    <div className="nebo-chips">{starters.map((item) => <button key={item} type="button" onClick={() => void ask(item)}>{item}</button>)}</div>
                  )}
                </div>
              </div>
            ) : (
              <div className="nebo-remark" data-show={remark.show} inert={!remark.show}>
                <div>
                  <p>{noteFor(remark.id).text}</p>
                  {remark.id === "about" ? <button type="button" onClick={() => void ask("Take the one-minute tour")}><Rocket size={15} aria-hidden="true" />Fly me through it</button> : null}
                </div>
              </div>
            )}
            <form className="nebo-ask" onSubmit={submit}>
              <input ref={input} id="nebo-question" value={question} onChange={(event) => setQuestion(event.target.value)} aria-label="Ask Nebo a question about Aman" placeholder="Ask about Aman" maxLength={300} autoComplete="off" enterKeyHint="send" />
              <button type="submit" className="nebo-send" aria-label="Ask"><ArrowUp size={17} aria-hidden="true" /></button>
              <button type="button" className="nebo-close" aria-label="Close Nebo" title="Close Nebo" onClick={closeNebo}><X size={16} aria-hidden="true" /></button>
            </form>
            {guide.helperOn ? <p className="nebo-ai-note">Some answers are processed by an AI model{AI_NAME ? ` (${AI_NAME})` : ""}. Don&apos;t type personal details. Figures always come from the portfolio.</p> : null}
          </div>
        </div>
      </section>

      <svg ref={tail} className="nebo-tail" viewBox="0 0 20 22" aria-hidden="true"><path d="M0 1C2 6 8 9.5 19 8.5C13 12 5 15 0 21" /></svg>

      <div ref={body} className="nebo" data-drawn={drawn}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`${BASE}/nebo.webp`} alt="" width={CANVAS} height={CANVAS} />
        <canvas ref={canvas} aria-hidden="true" />
        {emoji.text ? <span key={emoji.id} className="nebo-emoji" aria-hidden="true">{emoji.text}</span> : null}
        <button type="button" aria-label={resting ? "Wake Nebo, the robot guide" : "Talk to Nebo, the robot guide"} title={resting ? "Tap to wake Nebo" : undefined} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onClick={onPoke} />
      </div>
    </div>
  );
}
