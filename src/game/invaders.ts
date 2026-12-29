// The invaders: what they look like, how they move, and the attack on one planet at a time.
import {
  BoxGeometry, BufferGeometry, CapsuleGeometry, Color, ConeGeometry, CylinderGeometry, Float32BufferAttribute, Group, IcosahedronGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial, Quaternion, SphereGeometry,
  Sprite, SpriteMaterial, AdditiveBlending, type Texture, TorusGeometry, Vector3,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { CALM_S, ENEMY_PACE, harmOf, IGNORE_S, kinds, pointsFor, touchOf, waveOf, type Kind } from "@/game/battle";
import type { Effects } from "@/game/effects";
import { paintTag } from "@/game/paint";
import type { Planet } from "@/game/planets";
import { comboPitch, type Play, type SoundName } from "@/game/sound";
import { commonOf, commonThreats, isCommon, squadOf, targetsOf, threatOfPlanet, titleOf, type Look, type Threat } from "@/game/threats";

/** What the screen shows about an attack. */
export type Battle = { planet: number; round: number; name: string; wave: Kind[]; left: number; shield: number; near: boolean; side: "left" | "right" | null };
export type Won = { planet: number; round: number; name: string; shield: number; bonus: number; boss: boolean };
/** Kept while the page is open, so the game can be closed and opened again. */
export type Tally = { round: number; score: number };

const ARRIVE_S = 3.2;
const COMBO_S = 3.5;
/** How long ignored invaders take to fly away. */
const LEAVE_S = 1.6;
/** Closing in faster than this (units a second) counts as heading for the attack. */
const HEADING = 2;
/** Their shots can still be dodged. */
const SHOT_SPEED = 12 * ENEMY_PACE;
/** The whole attack sends at most one shot in this time; the attackers take turns. A shot costs 10%, so a crowd must not pile up. */
const VOLLEY_S = 2.4 / ENEMY_PACE; // 1.6 seconds
const SHOT_HIT = 0.85; // Nebo is a little smaller now
/** How far from the planet's surface they circle: in front of its machine. */
const CIRCLE = 7;
const SICK = new Color("#7d2036");
const WHITE = new Color("#ffffff");
const SHIP_GLOW = "#b48cff";
/** Owner's sizes, on every screen: an attacker about 1.5 wide, the mothership about 2 (Nebo is about 1.3). */
const sizes: Record<Kind, number> = { minion: 0.75, mothership: 1 };

/* ---------- Shapes. Each kind is one mesh with its colours painted on the corners. They look towards +z. ---------- */
const part = (shape: BufferGeometry, color: string, x = 0, y = 0, z = 0) => {
  const flat = shape.index ? shape.toNonIndexed() : shape;
  if (flat !== shape) shape.dispose();
  flat.deleteAttribute("uv");
  flat.translate(x, y, z);
  const { r, g, b } = new Color(color);
  flat.setAttribute("color", new Float32BufferAttribute(Array.from({ length: flat.getAttribute("position").count }, () => [r, g, b]).flat(), 3));
  return flat;
};
const join = (parts: BufferGeometry[]) => {
  const whole = mergeGeometries(parts);
  for (const item of parts) item.dispose();
  return whole;
};
const ball = (radius: number) => new SphereGeometry(radius, 22, 16);

function virusShape() {
  const parts = [part(ball(0.72), "#e8305a")];
  const up = new Vector3(0, 1, 0);
  const corners = new IcosahedronGeometry(1, 0).getAttribute("position");
  const seen = new Set<string>();
  for (let index = 0; index < corners.count; index += 1) {
    const way = new Vector3().fromBufferAttribute(corners, index);
    const key = way.toArray().map((value) => value.toFixed(2)).join();
    if (seen.has(key)) continue;
    seen.add(key);
    const turn = new Quaternion().setFromUnitVectors(up, way);
    parts.push(part(new CylinderGeometry(0.07, 0.12, 0.4, 8).translate(0, 0.86, 0).applyQuaternion(turn), "#b81d47"));
    parts.push(part(ball(0.17).translate(0, 1.1, 0).applyQuaternion(turn), "#ff9db0"));
  }
  for (const side of [-1, 1]) {
    parts.push(part(ball(0.21), "#ffffff", side * 0.27, 0.12, 0.62), part(ball(0.1), "#1a0710", side * 0.24, 0.1, 0.8));
    parts.push(part(new BoxGeometry(0.42, 0.1, 0.12).rotateZ(side * 0.5), "#4a0a1e", side * 0.28, 0.36, 0.74));
  }
  parts.push(part(new TorusGeometry(0.19, 0.045, 8, 16, Math.PI), "#4a0a1e", 0, -0.34, 0.66));
  return join(parts);
}

/** A beetle: a split shell with spots, six legs and feelers. */
function bugShape() {
  const parts = [
    part(ball(0.78).scale(0.92, 0.72, 0.8), "#d9402e"),
    part(new BoxGeometry(0.05, 0.9, 0.5), "#2b0d0a", 0, 0.16, 0.36),
    part(ball(0.44).scale(1.1, 0.8, 0.9), "#2b1512", 0, -0.42, 0.42),
    part(new TorusGeometry(0.16, 0.04, 8, 16, Math.PI), "#ff9d6b", 0, -0.66, 0.76),
  ];
  for (const side of [-1, 1]) {
    for (const [x, y, size] of [[0.36, 0.2, 0.15], [0.3, -0.1, 0.1], [0.2, 0.44, 0.09]]) parts.push(part(ball(size).scale(1, 1, 0.4), "#2b0d0a", side * x, y, 0.62 - x * 0.35));
    parts.push(part(ball(0.17), "#ffffff", side * 0.22, -0.4, 0.72), part(ball(0.08), "#1a0707", side * 0.2, -0.42, 0.86));
    parts.push(part(new BoxGeometry(0.32, 0.08, 0.1).rotateZ(side * 0.5), "#120505", side * 0.23, -0.22, 0.84));
    parts.push(part(new CylinderGeometry(0.025, 0.035, 0.5, 6).rotateZ(side * -0.6), "#2b1512", side * 0.3, -0.02, 0.62).translate(side * 0.1, 0.72, -0.2), part(ball(0.07), "#ff9d6b", side * 0.56, 0.93, 0.42));
    for (const step of [-1, 0, 1]) {
      parts.push(part(new CylinderGeometry(0.05, 0.06, 0.5, 8).rotateZ(Math.PI / 2 + side * step * 0.35), "#2b1512", side * 0.86, step * 0.34, 0));
      parts.push(part(new CylinderGeometry(0.03, 0.05, 0.44, 8).rotateZ(side * 0.35), "#2b1512", side * 1.14, step * 0.42 - 0.2, 0));
    }
  }
  return join(parts);
}

/** Nebo's bad twin: dark, with horns and a red eye. */
function botShape() {
  const parts = [
    part(new BoxGeometry(1.5, 1.05, 1.1), "#39415c", 0, 0.45, 0),
    part(new BoxGeometry(1.26, 0.56, 0.1), "#0b0d18", 0, 0.47, 0.54),
    part(new CapsuleGeometry(0.46, 0.5, 6, 18), "#2a3047", 0, -0.62, 0),
    part(ball(0.17), "#ff3b4f", 0, -0.5, 0.42),
    part(new ConeGeometry(0.3, 0.6, 16).rotateX(Math.PI), "#8a5bff", 0, -1.45, 0),
  ];
  for (const side of [-1, 1]) {
    parts.push(part(new BoxGeometry(0.4, 0.14, 0.08).rotateZ(side * 0.42), "#ff3b4f", side * 0.3, 0.5, 0.6));
    parts.push(part(new ConeGeometry(0.17, 0.6, 14).rotateZ(side * -0.5), "#8a5bff", side * 0.62, 1.2, 0));
    parts.push(part(new CapsuleGeometry(0.15, 0.5, 4, 12).rotateX(-1.1), "#39415c", side * 0.7, -0.5, 0.25));
    parts.push(part(ball(0.21), "#8a5bff", side * 0.7, -0.38, 0.62));
  }
  return join(parts);
}

/** A worm: a row of shrinking rings behind a head with jaws. */
function wormShape() {
  const parts: BufferGeometry[] = [];
  for (let index = 0; index < 6; index += 1) {
    const size = 0.5 - index * 0.055;
    const z = -index * 0.52;
    parts.push(part(ball(size), index % 2 ? "#7fa83a" : "#a6d14a", 0, Math.sin(index * 1.1) * 0.16, z));
    parts.push(part(new TorusGeometry(size * 0.92, 0.05, 6, 20), "#3d5a1a", 0, Math.sin(index * 1.1) * 0.16, z - 0.05));
  }
  parts.push(part(ball(0.62).scale(1, 0.9, 1.05), "#b6e05a", 0, 0.05, 0.42));
  for (const side of [-1, 1]) {
    parts.push(part(ball(0.18), "#ffffff", side * 0.25, 0.25, 0.9), part(ball(0.09), "#0d1405", side * 0.24, 0.25, 1.05));
    parts.push(part(new ConeGeometry(0.1, 0.38, 8).rotateX(Math.PI / 2).rotateY(side * -0.5), "#f4f0d0", side * 0.2, -0.22, 1.0));
  }
  parts.push(part(new TorusGeometry(0.2, 0.05, 8, 16, Math.PI).rotateZ(Math.PI), "#2a3a10", 0, -0.12, 0.98));
  return join(parts);
}

/** Spyware: a floating eye with fins and a little antenna. */
function spyShape() {
  const parts = [
    part(ball(0.8), "#1c2a3a"),
    part(new CylinderGeometry(0.58, 0.58, 0.12, 32).rotateX(Math.PI / 2), "#f2f7ff", 0, 0, 0.72),
    part(new CylinderGeometry(0.32, 0.32, 0.14, 28).rotateX(Math.PI / 2), "#4fd8ff", 0, 0, 0.76),
    part(new CylinderGeometry(0.14, 0.14, 0.16, 20).rotateX(Math.PI / 2), "#04080d", 0, 0, 0.8),
    part(ball(0.06), "#ffffff", 0.1, 0.1, 0.88),
    part(new TorusGeometry(0.62, 0.07, 8, 32), "#3b5168", 0, 0, 0.68),
    part(new CylinderGeometry(0.03, 0.03, 0.5, 6), "#3b5168", 0, 1.0, 0),
    part(ball(0.09), "#ff3b4f", 0, 1.28, 0),
  ];
  for (const side of [-1, 1]) {
    parts.push(part(new BoxGeometry(0.62, 0.08, 0.42).rotateZ(side * 0.35), "#3b5168", side * 0.95, -0.1, -0.1));
    parts.push(part(new BoxGeometry(0.42, 0.12, 0.06).rotateZ(side * -0.3), "#04080d", side * 0.3, 0.68, 0.55));
  }
  return join(parts);
}

/** Ransomware: an angry padlock. */
function lockShape() {
  const parts = [
    part(new BoxGeometry(1.4, 1.1, 0.7), "#e0a020", 0, -0.25, 0),
    part(new BoxGeometry(1.48, 0.12, 0.76), "#a06a10", 0, 0.3, 0),
    part(new BoxGeometry(1.48, 0.12, 0.76), "#a06a10", 0, -0.8, 0),
    part(new TorusGeometry(0.46, 0.13, 10, 24, Math.PI), "#c9ced8", 0, 0.32, 0),
    part(new CylinderGeometry(0.13, 0.13, 0.22, 12).rotateX(Math.PI / 2), "#2a1a04", 0, -0.42, 0.36),
    part(new BoxGeometry(0.1, 0.28, 0.14), "#2a1a04", 0, -0.6, 0.36),
  ];
  for (const side of [-1, 1]) {
    parts.push(part(ball(0.16), "#ffffff", side * 0.32, -0.05, 0.36), part(ball(0.08), "#1a0e02", side * 0.3, -0.07, 0.49));
    parts.push(part(new BoxGeometry(0.34, 0.08, 0.1).rotateZ(side * 0.45), "#2a1a04", side * 0.3, 0.13, 0.4));
  }
  return join(parts);
}

function alienShape(lights: number) {
  const parts = [
    part(ball(1.5).scale(1, 0.24, 1), "#6a56d6"),
    part(new TorusGeometry(1.46, 0.09, 10, 44).rotateX(Math.PI / 2), "#cbbcff"),
    part(new CylinderGeometry(0.72, 0.9, 0.22, 28), "#3c2f8a", 0, 0.32, 0),
    part(new CylinderGeometry(0.6, 0.34, 0.24, 24), "#3c2f8a", 0, -0.38, 0),
    // The pilot
    part(ball(0.52).scale(1, 1.12, 0.95), "#9cf06a", 0, 0.92, 0),
  ];
  for (const side of [-1, 1]) {
    parts.push(part(ball(0.19).scale(0.8, 1.25, 0.6).rotateZ(side * -0.45), "#0b1408", side * 0.21, 0.98, 0.42));
    parts.push(part(ball(0.05), "#ffffff", side * 0.17, 1.08, 0.54));
    parts.push(part(new CylinderGeometry(0.03, 0.03, 0.4, 6).rotateZ(side * -0.4), "#9cf06a", side * 0.28, 1.6, 0), part(ball(0.09), "#ffd36b", side * 0.36, 1.8, 0));
  }
  parts.push(part(new BoxGeometry(0.2, 0.04, 0.05), "#0b1408", 0, 0.68, 0.49));
  for (let index = 0; index < lights; index += 1) {
    const angle = (index / lights) * Math.PI * 2;
    parts.push(part(ball(0.1), index % 2 ? "#ffd36b" : "#ff6b8a", Math.sin(angle) * 1.24, -0.16, Math.cos(angle) * 1.24));
  }
  return join(parts);
}

type Foe = { kind: Kind; glow: string; body: Group; mesh: Mesh<BufferGeometry, MeshStandardMaterial>; halo: Sprite; tag: Sprite; at: Vector3; health: number; age: number; spread: number; lift: number; phase: number; hit: number; fires: number; aims: number; /** When it last shot at Nebo, to take turns. */ turn: number };
type Shot = { ball: Group; way: Vector3; left: number; hurt: number };

type Options = {
  worlds: Array<{ planet: Planet; ball: Mesh<BufferGeometry, MeshStandardMaterial> }>;
  effects: Effects;
  glow: Texture;
  tally: Tally;
  calm: boolean;
  onBattle: (battle: Battle | null) => void;
  /** Whole seconds until the next attack, or null while one is going on. */
  onWait: (seconds: number | null) => void;
  onScore: (score: number, combo: number) => void;
  onWon: (won: Won) => void;
  /** True inside a planet or a machine, which stop shots. */
  solid: (at: Vector3) => boolean;
  /** Nebo was hit by a shot. */
  onHurt: (hurt: number) => void;
  /** Nebo flew into an invader. `away` is the way back out. */
  onTouch: (hurt: number, away: Vector3) => void;
  /** Plays a sound at a place in the world. */
  hear: (name: SoundName, at: Vector3, how?: Play) => void;
};

const shortest = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));

export function createInvaders({ worlds, effects, glow, tally, calm, onBattle, onWait, onScore, onWon, onHurt, onTouch, hear, solid }: Options) {
  const group = new Group();
  const makers: Record<Look | "ship", () => BufferGeometry> = { virus: virusShape, bug: bugShape, bot: botShape, worm: wormShape, spy: spyShape, lock: lockShape, ship: () => alienShape(18) };
  const shapes = new Map<Look | "ship", BufferGeometry>();
  const shapeOf = (look: Look | "ship") => {
    if (!shapes.has(look)) shapes.set(look, makers[look]());
    return shapes.get(look)!;
  };
  let foes: Foe[] = [];
  let wave: Kind[] = [];
  let threat: Threat | null = null;
  let planet: number | null = null;
  let last = -1;
  let wait = CALM_S;
  let waitShown: number | null = null;
  let shield = 100;
  let front = 0; // the side of the planet they fight on: always the side Nebo is on
  let combo = 0;
  let comboLeft = 0;
  let shown: string | null = null;
  const sick = worlds.map(() => 0);
  const tags = new Map<string, Texture>();
  const focus = new Vector3(); // the middle of the attackers, or the planet while they are still on their way
  let narrow = 1; // on an upright phone they stay closer together, so they fit on the screen
  let fighting = false; // Nebo is close, and looks the right way
  let ignored = 0; // seconds the attack has been left alone
  let volley = 0; // seconds until the next attacker may shoot at Nebo
  let volleys = 0; // shots sent so far, to hand the next one to whoever waited longest
  let lastGap = Infinity; // Nebo's distance to the attacked planet a frame ago
  let leaving: Array<{ foe: Foe; way: Vector3; time: number }> = [];

  /* Their shots at Nebo: glowing balls */
  const shotShape = new SphereGeometry(0.17, 14, 10);
  const shotCore = new MeshBasicMaterial({ color: new Color("#ff8fa3").multiplyScalar(2.6) });
  // A small, faint glow: a big one turned into large red blurs when shots passed close to the camera (owner's note).
  const shotGlow = new SpriteMaterial({ map: glow, color: "#ff2f55", transparent: true, opacity: 0.55, blending: AdditiveBlending, depthWrite: false });
  const shots: Shot[] = Array.from({ length: 20 }, () => {
    const ball = new Group();
    const halo = new Sprite(shotGlow);
    halo.scale.setScalar(0.75);
    ball.add(new Mesh(shotShape, shotCore), halo);
    ball.visible = false;
    group.add(ball);
    return { ball, way: new Vector3(), left: 0, hurt: 0 };
  });
  const shootAt = (foe: Foe, nebo: Vector3, speed: Vector3) => {
    const shot = shots.find((item) => item.left <= 0);
    if (!shot) return;
    const flight = foe.at.distanceTo(nebo) / SHOT_SPEED;
    // They aim at where Nebo is going, but not very well.
    const aim = nebo.clone().addScaledVector(speed, flight * 0.45).add(new Vector3(Math.random() - 0.5, (Math.random() - 0.5) * 0.4, Math.random() - 0.5).multiplyScalar(2.4));
    shot.ball.position.copy(foe.at);
    shot.way.copy(aim).sub(foe.at).setLength(SHOT_SPEED);
    shot.left = 3.5 / ENEMY_PACE;
    shot.hurt = kinds[foe.kind].hurt;
    effects.flash(foe.at, "#ff2f55", 2.4);
    hear("enemyShot", foe.at, { pitch: foe.kind === "mothership" ? 0.6 : 1 });
  };
  const before = new Vector3();
  const step = new Vector3();
  /** Fast shots on a slow frame can jump past Nebo, so the whole way it moved this frame, seen from Nebo, is checked. */
  const passes = (end: Vector3, way: Vector3, nebo: Vector3, neboSpeed: Vector3, dt: number) => {
    step.copy(way).sub(neboSpeed).multiplyScalar(dt);
    before.copy(end).sub(nebo).sub(step);
    const length = step.lengthSq();
    const part = length > 0 ? Math.min(1, Math.max(0, -before.dot(step) / length)) : 0;
    return before.addScaledVector(step, part).length() < SHOT_HIT;
  };
  const moveShots = (dt: number, nebo: Vector3, neboSpeed: Vector3) => {
    for (const shot of shots) {
      if (shot.left <= 0) continue;
      shot.left -= dt;
      shot.ball.position.addScaledVector(shot.way, dt);
      if (solid(shot.ball.position)) {
        shot.left = 0;
        effects.flash(shot.ball.position, "#ff2f55", 2);
      } else if (passes(shot.ball.position, shot.way, nebo, neboSpeed, dt)) {
        shot.left = 0;
        onHurt(shot.hurt);
      }
      shot.ball.visible = shot.left > 0;
    }
  };

  const gap = new Vector3();
  /** Wide and flat for the ships, round for the others. */
  const checkTouch = (foe: Foe, nebo: Vector3) => {
    const size = sizes[foe.kind];
    const flat = foe.kind === "mothership";
    gap.copy(nebo).sub(foe.at);
    if (Math.abs(gap.y) > 0.8 + size * (flat ? 0.7 : 0.9) || Math.hypot(gap.x, gap.z) > 0.7 + size * (flat ? 1.4 : 0.9)) return;
    onTouch(touchOf(foe.kind), gap.setY(0).normalize());
  };

  const tell = (near: boolean, side: Battle["side"]) => {
    fighting = planet !== null && near && side === null;
    const next: Battle | null = planet === null || !threat ? null : { planet, round: tally.round, name: titleOf(threat), wave, left: foes.length, shield: Math.ceil(shield / 4) * 4, near, side };
    const key = next ? `${next.round} ${next.left} ${next.shield} ${near} ${side}` : "";
    if (key === shown) return;
    shown = key;
    onBattle(next);
  };
  const tellWait = () => {
    const next = planet === null ? Math.max(1, Math.ceil(wait)) : null;
    if (next !== waitShown) onWait((waitShown = next));
  };
  const centre = (index: number) => worlds[index].ball.getWorldPosition(new Vector3());

  const begin = (nebo: Vector3, yaw: number, busy: number | null) => {
    // Somewhere ahead of Nebo, so there is something to see at once.
    const ahead = nebo.clone().add(new Vector3(Math.sin(yaw), 0, Math.cos(yaw)).multiplyScalar(26));
    // A common attack can go anywhere. Every other attack goes to a planet and brings that planet's own attack.
    const common = isCommon(tally.round) ? commonOf(tally.round) : null;
    // Never the planet the autopilot is flying to, if any other will do; preferably not the last one either.
    const targets = common ? targetsOf(common) : worlds.map((_, index) => index);
    const free = targets.filter((index) => index !== busy);
    const fresh = free.filter((index) => index !== last);
    const chosen = (fresh.length ? fresh : free.length ? free : targets)
      .sort((a, b) => centre(a).distanceTo(ahead) - centre(b).distanceTo(ahead))[0];
    const attack = common ?? threatOfPlanet(chosen);
    planet = chosen;
    threat = attack;
    last = planet;
    shield = 100;
    ignored = 0;
    volley = 1.2;
    lastGap = Infinity;
    wave = waveOf(tally.round);
    const middle = centre(planet);
    focus.copy(middle);
    front = Math.atan2(nebo.x - middle.x, nebo.z - middle.z);
    hear(wave.includes("mothership") ? "bossAlarm" : "alarm", nebo);
    // Owner's rule: no two attackers alike. Each one is its own attack, with its own name, look and colour.
    const squad = squadOf(common ? null : chosen, wave.filter((kind) => kind === "minion").length, tally.round);
    let next = 0;
    foes = wave.map((kind, index) => {
      const boss = kind === "mothership";
      const own = boss ? attack : squad[next++ % squad.length];
      const color = boss ? SHIP_GLOW : own.glow;
      const body = new Group();
      const material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.36, metalness: 0.15, emissive: color, emissiveIntensity: 0.12 });
      // Other attacks borrow a common look, so they get their own colour too.
      if (!boss && !commonThreats.includes(own)) material.color.lerp(new Color(color), 0.55);
      const mesh = new Mesh(shapeOf(boss ? "ship" : own.look), material);
      const halo = new Sprite(new SpriteMaterial({ map: glow, color, transparent: true, opacity: 0.4, blending: AdditiveBlending, depthWrite: false }));
      halo.scale.setScalar(4.6);
      mesh.castShadow = mesh.receiveShadow = true;
      // Owner's rule: only the name of the attack, on every attacker. The mothership is simply the mothership.
      const text = boss ? "Mothership" : own.name;
      if (!tags.has(text)) tags.set(text, paintTag(text, color));
      const tag = new Sprite(new SpriteMaterial({ map: tags.get(text)!, transparent: true, depthWrite: false, fog: false, toneMapped: false }));
      // The same size above everyone, small or big.
      const high = 1.5 / sizes[kind];
      tag.scale.set(high * 0.5 * 4.8, high * 0.5, 1);
      tag.position.y = 1.55 + high * 0.2;
      body.add(mesh, halo, tag);
      body.visible = false;
      group.add(body);
      const slot = wave.length === 1 ? 0 : (index / (wave.length - 1)) * 2 - 1;
      return {
        kind, glow: color, body, mesh, halo, tag, at: new Vector3(), health: kinds[kind].health, age: -index * 0.65, hit: 0, phase: index * 1.9, fires: 1 + index * 0.4, aims: (0.8 + index * 0.55) / ENEMY_PACE, turn: index - 100,
        spread: boss ? 0 : slot * 0.62, // The lowest ones are at Nebo's own height, so there is something to keep away from.
        lift: boss ? 0.9 : -0.9 + (index % 3) * 1.6,
      };
    });
  };

  const drop = (foe: Foe) => {
    group.remove(foe.body);
    foe.mesh.material.dispose();
    foe.halo.material.dispose();
    foe.tag.material.dispose();
  };
  const remove = (foe: Foe) => {
    drop(foe);
    foes = foes.filter((item) => item !== foe);
  };

  const clear = () => {
    for (const shot of shots) {
      shot.left = 0;
      shot.ball.visible = false;
    }
  };

  /** Left alone too long: they give up and fly off. No points, and the same attack comes back next time. */
  const giveUp = (middle: Vector3) => {
    hear("leave", middle);
    for (const foe of foes) {
      if (calm || foe.age <= 0) drop(foe);
      else leaving.push({ foe, way: foe.at.clone().sub(middle).setY(0).normalize().setY(0.55), time: 0 });
    }
    foes = [];
    planet = null;
    threat = null;
    wait = CALM_S;
    clear();
    tell(false, null);
    tellWait();
  };
  /** Flying away: faster and smaller until they are gone. */
  const moveLeaving = (dt: number, eye: Vector3) => {
    for (const item of leaving) {
      item.time += dt;
      const { foe } = item;
      const done = Math.min(1, item.time / LEAVE_S);
      foe.at.addScaledVector(item.way, dt * (6 + done * 40));
      foe.body.position.copy(foe.at);
      foe.body.lookAt(eye);
      foe.body.scale.setScalar(sizes[foe.kind] * (1 - done) ** 0.7);
      foe.halo.material.opacity = 0.4 * (1 - done);
      if (done >= 1) drop(foe);
    }
    leaving = leaving.filter((item) => item.time < LEAVE_S);
  };

  return {
    group,
    /** Sends everyone away and starts again from the first attack. */
    reset() {
      for (const foe of [...foes]) remove(foe);
      for (const { foe } of leaving) drop(foe);
      leaving = [];
      clear();
      planet = null;
      threat = null;
      wait = CALM_S;
      combo = comboLeft = 0;
      Object.assign(tally, { round: 0, score: 0 });
      tell(false, null);
      onScore(0, 0);
    },
    /** The planet being attacked, if any. */
    planet: () => planet,
    /** Where the arrow should lead. */
    focus,
    /** True when Nebo can fight, so nothing has to point the way any more. */
    fighting: () => fighting,
    /** What is attacking, or null when all is quiet. */
    threat: () => (planet === null ? null : threat),
    foes: () => foes.filter((foe) => foe.age > 0.4),
    sizeOf: (foe: Foe) => sizes[foe.kind],
    /** Leaves time to breathe after a visit to a planet. */
    rest(seconds: number) { if (planet === null) wait = Math.max(wait, seconds); },
    /** Points for something else, such as an asteroid. */
    addPoints(points: number) {
      tally.score += points;
      onScore(tally.score, combo);
    },
    /** One laser hit. Four finish an attacker. */
    hit(foe: Foe) {
      ignored = 0;
      foe.health -= 1;
      foe.hit = 1;
      const color = foe.glow;
      const size = sizes[foe.kind];
      if (foe.health > 0) {
        effects.burst(foe.at, color, 7, 5);
        hear("hit", foe.at);
        return;
      }
      combo = comboLeft > 0 ? combo + 1 : 1;
      comboLeft = COMBO_S;
      const points = pointsFor(foe.kind, combo);
      tally.score += points;
      effects.burst(foe.at, color, calm ? 14 : 26 + size * 14, 9 + size * 3);
      effects.points(foe.at.clone().add(new Vector3(0, size, 0)), `+${points}`, 1.1 + size * 0.35);
      onScore(tally.score, combo);
      hear(foe.kind === "mothership" ? "boom" : "pop", foe.at, { pitch: 1.25 / size });
      hear("points", foe.at, { pitch: comboPitch(combo) });
      remove(foe);
      if (foes.length || planet === null) return;
      const bonus = Math.round(shield);
      tally.score += bonus;
      const won = { planet, round: tally.round, name: threat ? titleOf(threat) : "", shield: Math.round(shield), bonus, boss: wave.includes("mothership") };
      tally.round += 1;
      wait = CALM_S;
      planet = null;
      threat = null;
      clear();
      tell(false, null);
      onScore(tally.score, combo);
      onWon(won);
    },
    /** `sight` is half the width of the view, as an angle. `awake` is false until the visitor starts to fly, and while they are reading about a project: then everything waits. */
    update(dt: number, nebo: Vector3, speed: Vector3, yaw: number, eye: Vector3, awake: boolean, busy: number | null, sight: number) {
      narrow = Math.min(1, Math.max(0.45, sight / 0.7));
      group.visible = awake;
      worlds.forEach(({ ball: globe }, index) => {
        const want = index === planet ? 1 - shield / 100 : 0;
        if (Math.abs(sick[index] - want) < 0.002 && want === 0 && sick[index] === 0) return;
        sick[index] = Math.abs(sick[index] - want) < 0.002 ? want : sick[index] + (want - sick[index]) * Math.min(1, dt * 2.5);
        globe.material.color.copy(WHITE).lerp(SICK, sick[index] * 0.92);
      });
      if (!awake) return;
      if (leaving.length) moveLeaving(dt, eye);
      if (comboLeft > 0 && (comboLeft -= dt) <= 0) {
        combo = 0;
        onScore(tally.score, 0);
      }
      if (planet === null) {
        wait -= dt;
        if (wait <= 0) begin(nebo, yaw, busy);
        tellWait();
        return;
      }
      const { radius } = worlds[planet].planet;
      const middle = centre(planet);
      front += shortest(Math.atan2(nebo.x - middle.x, nebo.z - middle.z) - front) * Math.min(1, dt * 1.1);
      const gapNow = Math.hypot(middle.x - nebo.x, middle.z - nebo.z);
      const near = gapNow < radius + 34;
      const heading = (lastGap - gapNow) / Math.max(dt, 1e-3) > HEADING;
      lastGap = gapNow;
      if (near && fighting) ignored = 0; // close and facing them (`fighting` is from the last frame)
      else if (!heading && (ignored += dt) >= IGNORE_S) return giveUp(middle);
      let there = 0;
      volley -= dt;
      let ready: Foe | null = null; // of those ready to shoot, the one that waited longest
      for (const foe of foes) {
        foe.age += dt;
        if (foe.age <= 0) foe.at.copy(middle);
        foe.body.visible = foe.age > 0;
        if (foe.age <= 0) continue;
        const pace = calm ? 0.25 : 1;
        const clock = foe.age * pace + foe.phase;
        const angle = front + foe.spread * narrow + Math.sin(clock * 0.75) * 0.24;
        const come = Math.min(1, foe.age / ARRIVE_S);
        const far = (1 - come) ** 3;
        const out = radius + CIRCLE + far * 42 + Math.sin(clock * 0.9) * 0.7;
        // Owner's rule: attackers fly at about Nebo's own height, so the sight can always reach them (Nebo can't aim up or down).
        const level = middle.y + (nebo.y - middle.y) * come;
        foe.at.set(middle.x + Math.sin(angle) * out, level - 0.3 + foe.lift * 0.45 + far * 20 + Math.sin(clock * 1.5) * 0.35, middle.z + Math.cos(angle) * out);
        foe.hit = Math.max(0, foe.hit - dt * 5);
        foe.body.position.copy(foe.at);
        foe.body.lookAt(eye);
        foe.body.scale.setScalar(sizes[foe.kind] * Math.min(1, foe.age * 2.5) * (1 + foe.hit * 0.14));
        if (!calm) foe.mesh.rotation.z = Math.sin(clock * 2.1) * 0.16;
        foe.mesh.material.emissive.set(foe.glow).lerp(WHITE, foe.hit);
        foe.mesh.material.emissiveIntensity = 0.12 + foe.hit * 0.75;
        if (come < 1) continue;
        checkTouch(foe, nebo);
        there += 1;
        if (near && (foe.aims = Math.max(0, foe.aims - dt)) <= 0 && (!ready || foe.turn < ready.turn)) ready = foe;
        foe.fires -= dt;
        if (foe.fires > 0) continue;
        foe.fires = 1.7 + (foe.phase % 1);
        const aim = foe.at.clone().sub(middle).setLength(radius).add(middle);
        effects.beam(foe.at, aim, "#ff2f4a", foe.kind === "mothership" ? 2.6 : 1.1, 0.4);
        effects.flash(aim, "#ff2f4a", 2.6);
        hear("enemyBeam", foe.at);
      }
      // Owner's rule: they take turns, one shot at a time.
      if (ready && volley <= 0) {
        volley = VOLLEY_S;
        ready.aims = ((ready.kind === "mothership" ? 1.5 : 2.3) + Math.random() * 1.2) / ENEMY_PACE;
        ready.turn = volleys += 1;
        shootAt(ready, nebo, speed);
      }
      if (there) shield = Math.max(0, shield - harmOf(foes.map((foe) => foe.kind)) * dt * (there / foes.length));
      if (there && near) {
        focus.set(0, 0, 0);
        for (const foe of foes) focus.addScaledVector(foe.at, 1 / foes.length);
      } else focus.copy(middle);
      const turn = shortest(Math.atan2(focus.x - nebo.x, focus.z - nebo.z) - yaw);
      moveShots(dt, nebo, speed);
      if (planet !== null) tell(near, Math.abs(turn) < Math.min(0.75, sight * 0.8) ? null : turn > 0 ? "left" : "right");
    },
    dispose() {
      for (const shape of shapes.values()) shape.dispose();
      for (const map of tags.values()) map.dispose();
      shotShape.dispose();
      shotCore.dispose();
      shotGlow.dispose();
    },
  };
}
