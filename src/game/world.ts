// The 3D world of Nebo's Galaxy: flying, the camera, and what happens at each planet.
// It knows nothing about the page. galaxy-game.tsx draws the buttons and cards on top.
import {
  AdditiveBlending, BufferGeometry, Color, DirectionalLight, Fog, Group, HemisphereLight, IcosahedronGeometry, Line, LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial,
  MeshPhysicalMaterial, Object3D, PCFShadowMap, PerspectiveCamera, PMREMGenerator, PointLight, Points, Raycaster, Scene, Sprite, Texture, TorusGeometry, Vector2, Vector3, WebGLRenderer, type Material,
} from "three";
import { createFigure, type Pose } from "@/robot/nebo-model";
import { CALM_LEAST_S, heal, laserOf, LIFE, ROCK_HITS, ROCK_POINTS, SKILL_BACK_S, wornOf } from "@/game/battle";
import { createEffects } from "@/game/effects";
import { createInvaders, type Battle, type Tally, type Won } from "@/game/invaders";
import { createJetpack } from "@/game/jetpack";
import { joinParts } from "@/game/merge";
import { createMeteors } from "@/game/meteors";
import { paintBelt, paintGlow, paintMetal, paintShade } from "@/game/paint";
import { createPicture } from "@/game/picture";
import { ARRIVE, boostRings, levelAt, MAP, NEBO_GAP, nextPlanet, planets, skillStars, START, STATION_GAP, WAIT_GAP } from "@/game/planets";
import type { Play, Sound, SoundName } from "@/game/sound";
import { createCrystals, createGlows, createPlanet, createRocks, createStars, createStreaks } from "@/game/space";
import { createFittings, createMetal, createStation, STATION_WIDTH } from "@/game/station";
import { createPainter, SUN } from "@/game/surface";

export type WorldEvents = {
  onDock: (planet: number | null) => void;
  onStep: (step: number) => void;
  /** A skill was collected for the first time. */
  onSkill: (skill: number) => void;
  onTarget: (planet: number | null) => void;
  /** Nebo floats beside a planet, so it can be opened. Nothing opens by itself. */
  onNear: (planet: number | null) => void;
  onFly: () => void;
  /** An attack that is going on, or null when all is quiet. */
  onBattle: (battle: Battle | null) => void;
  /** Seconds until the next attack, or null during one. */
  onWait: (seconds: number | null) => void;
  onScore: (score: number, combo: number) => void;
  onWon: (won: Won) => void;
  /** Nebo's life in percent. `hurt` is true when it went down. */
  onLife: (life: number, hurt: boolean) => void;
  /** Nebo ran out of life. */
  onDown: () => void;
};
export type World = ReturnType<typeof createWorld>;

type Options = {
  canvas: HTMLCanvasElement;
  planetLabels: Array<HTMLElement | null>;
  skillLabels: Array<HTMLElement | null>;
  /** The sight: a small "+" while nothing is in it, and square corners round whatever the laser is locked on to. */
  aim: HTMLElement | null;
  /** Points the way to the planet under attack. */
  visited: ReadonlySet<number>;
  found: ReadonlySet<number>;
  tally: Tally;
  /** The visitor prefers less motion: no tumbling, no sway, and jumps instead of long flights. */
  calm: boolean;
  sound: Pick<Sound, "play" | "engine">;
  events: WorldEvents;
};

const CRUISE = 16;
const BOOST = 31;
const AUTOPILOT = 27;
/** Owner's size, on every screen: Nebo about 1.3 wide. */
const NEBO_SIZE = 0.43;
const DUST = 260;
const DUST_BOX = 60;
/** How far the laser reaches, and how close to the pointer an invader has to be to get locked on to. */
const RANGE = 62;
const LOCK_PX = 130;
/** After this long without moving the mouse, the sight goes back to the middle. */
const MOUSE_S = 3;
/** Turning, in radians for each pixel a finger drags across the screen. */
const LOOK = 0.0055;
const LASER = "#4fe3ff";
const FLASH = new Color("#ffb38a");
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const shortest = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));
const near = (speed: number, dt: number) => 1 - Math.exp(-speed * dt);

/** Thrown when the browser itself has no 3D graphics to offer. Any other error is a fault in the game. */
class No3D extends Error { name = "No3D"; }

/** Asks for good graphics first, then for the plainest kind, so older devices and strict browsers can play too. */
function startRenderer(canvas: HTMLCanvasElement) {
  const wishes: WebGLContextAttributes[] = [{ antialias: false, powerPreference: "high-performance" }, { antialias: false }];
  for (const wish of wishes) {
    const context = canvas.getContext("webgl2", { alpha: false, stencil: false, ...wish });
    if (context) return new WebGLRenderer({ canvas, context });
  }
  throw new No3D("WebGL 2 is not available");
}

/** True when there is no graphics card and the processor draws everything. */
function startsPlain(renderer: WebGLRenderer) {
  const context = renderer.getContext();
  const info = context.getExtension("WEBGL_debug_renderer_info");
  return info !== null && /swiftshader|llvmpipe|software|basic render/i.test(String(context.getParameter(info.UNMASKED_RENDERER_WEBGL)));
}

export function createWorld({ canvas, planetLabels, skillLabels, aim: scope, visited, found, tally, calm, sound, events }: Options) {
  const renderer = startRenderer(canvas);
  const scene = new Scene();
  scene.fog = new Fog("#050813", 95, 260);
  const camera = new PerspectiveCamera(55, 1, 0.1, 700);
  const strong = !startsPlain(renderer);
  const small = !strong || Math.min(window.innerWidth, window.innerHeight) < 600;

  /* ---------- Light. One sun; everything else only softens its shadows. ---------- */
  const painter = createPainter(renderer, small);
  const pmrem = new PMREMGenerator(renderer);
  const stage = painter.stage();
  const environment = pmrem.fromScene(stage, 0.03);
  scene.environment = environment.texture;
  scene.environmentIntensity = 0.5;
  scene.background = painter.sky();
  scene.add(new HemisphereLight("#cfdcff", "#2b2f55", 0.32));
  const sun = new DirectionalLight("#fff0dd", 2.7);
  sun.position.copy(SUN).multiplyScalar(40);
  const rim = new DirectionalLight("#ff7a45", 0.9);
  rim.position.set(-8, -2, -4);
  /** From behind the camera's shoulder, so Nebo's back and the machines are easy to see. */
  const fill = new DirectionalLight("#dfeaff", 0.55);
  fill.position.set(-3, 4, 10);
  scene.add(sun, sun.target, rim, fill);
  // The shadow follows Nebo, so a small one is sharp enough.
  sun.castShadow = strong;
  sun.shadow.mapSize.setScalar(small ? 512 : 1024);
  Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 5, far: 75 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.035;
  renderer.shadowMap.enabled = strong;
  renderer.shadowMap.type = PCFShadowMap;
  /** One lamp for whichever machine is running. */
  const lamp = new PointLight("#ffffff", 0, 26);
  scene.add(lamp);

  const glow = paintGlow();

  /* ---------- Far away: stars. The clouds behind them are painted once by surface.ts. ---------- */
  const heaven = createStars(small ? 900 : 1700);
  const sky = heaven.stars;
  const streaks = createStreaks(DUST, DUST_BOX);
  const grit = painter.stone();
  const rocks = createRocks(small, grit);
  const meteors = createMeteors(small, grit, calm);
  scene.add(sky, streaks.lines, rocks.group, meteors.mesh, meteors.shards);

  /* ---------- Planets and their machines ---------- */
  const wind = { value: 0 };
  const clouds = painter.clouds();
  const metalMaps = paintMetal();
  const metal = createMetal(metalMaps, paintBelt(), paintShade());
  const worlds = planets.map((planet, index) => {
    const { group, ball } = createPlanet(planet, painter.planet(planet, index + 1), clouds, wind, small);
    group.position.set(planet.x, planet.y + 1.2, planet.z);
    const station = createStation(planet.demo, planet.colors[0], planet.colors[1], metal);
    station.group.position.set(planet.x, planet.y - 1.4, planet.z + planet.radius + STATION_GAP);
    scene.add(group, station.group);
    return { planet, ball, station };
  });
  scene.add(createFittings(worlds.map(({ station }) => station), metal));
  painter.finish();
  /** In front of a machine: close by when it is open, and a little further back before that. */
  const stop = (index: number, back = 0) => {
    const { x, y, z, radius } = planets[index];
    return new Vector3(x, y - 1.35, z + radius + STATION_GAP + NEBO_GAP + back);
  };

  /* ---------- Skills, boost rings and lines ---------- */
  const crystals = createCrystals(new IcosahedronGeometry(0.62, 0), skillStars.map(({ color }) => color));
  const halos = createGlows(skillStars.map(({ x, z, color }) => ({ x, y: levelAt(x, z), z, color, size: 5 })), 0.9);
  scene.add(crystals.mesh, halos.glow);
  const stars = skillStars.map((skill) => {
    const spot = new Object3D();
    // Each skill floats at the height Nebo flies at over that spot.
    const base = levelAt(skill.x, skill.z);
    spot.position.set(skill.x, base, skill.z);
    return { ...skill, spot, base, taken: false, backAt: 0, fade: 1 };
  });
  const hoop = new TorusGeometry(2.5, 0.09, 10, 64);
  const rings = boostRings.map(({ x, z, turn }) => {
    const mesh = new Mesh(hoop, new MeshBasicMaterial({ color: "#8ee2f4", transparent: true, opacity: 0.75 }));
    mesh.position.set(x, levelAt(x, z) - 0.1, z);
    mesh.rotation.y = turn;
    scene.add(mesh);
    return { mesh, flash: 0, ready: true };
  });
  /** Shows which planets used the skill that was just collected. */
  const links = new LineSegments(new BufferGeometry(), new LineBasicMaterial({ transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false }));
  links.frustumCulled = false;
  /** Joins the visited planets into a constellation. */
  const path = new Line(new BufferGeometry(), new LineBasicMaterial({ color: "#f5dc96", transparent: true, opacity: 0.5, fog: false }));
  path.frustumCulled = false;
  scene.add(links, path);
  const drawPath = () => {
    const points = [...visited].map((index) => worlds[index].ball.getWorldPosition(new Vector3()));
    path.geometry.dispose();
    path.geometry = new BufferGeometry().setFromPoints(points);
    path.visible = points.length > 1;
  };
  drawPath();

  /* ---------- Invaders ---------- */
  const effects = createEffects(glow, calm);
  /** Quieter from further away, and from the side it comes from. */
  const hear = (name: SoundName, at: Vector3, how: Play = {}) => {
    const way = at.clone().sub(position);
    const distance = Math.hypot(way.x, way.z);
    const across = -(way.x * Math.cos(yaw) - way.z * Math.sin(yaw)) / Math.max(8, distance);
    sound.play(name, { ...how, pan: across * 0.7, level: (how.level ?? 1) / (1 + (distance / 30) ** 2) });
  };
  const invaders = createInvaders({
    worlds, effects, glow, tally, calm, hear,
    onBattle: events.onBattle,
    onWait: events.onWait,
    onScore: events.onScore,
    onWon: (won) => {
      cheerUntil = time + (won.boss ? 4 : 2.4);
      firedAt = -9;
      sound.play("won");
      if (!calm) pose.spin = 1;
      events.onWon(won);
    },
    solid: (at) => worlds.some(({ planet, station }) => {
      const { x, y, z } = station.group.position;
      const [dx, dy, dz] = [Math.abs(at.x - x), at.y - y, Math.abs(at.z - z)];
      return Math.hypot(at.x - planet.x, at.y - planet.y - 1.2, at.z - planet.z) < planet.radius
        || (dx < STATION_WIDTH / 2 && dz < 1.6 && Math.abs(dy) < 0.9) // the belt
        || (dx < 1.8 && dz < 1.5 && dy > 1.15 && dy < 4.3); // the machine on top of it, above the belt
    }),
    onHurt: (loss) => hurt(loss),
    onTouch: (loss, away) => {
      if (down) return;
      velocity.copy(away).multiplyScalar(20); // thrown back, so one crash costs life only once
      hurt(loss);
    },
  });
  const hurt = (loss: number) => {
    if (down || time < safeUntil) return;
    safeUntil = time + 0.6;
    hurtAt = time;
    life = Math.max(0, life - loss);
    effects.burst(position.clone().add(new Vector3(0, 0.3, 0)), "#ff2f55", 14, 5);
    effects.points(position.clone().add(new Vector3(0, 1.3, 0)), `−${loss}%`, 0.75, "#ff8fa3");
    events.onLife(life, true);
    sound.play(life > 0 ? "hurt" : "boom");
    if (life > 0) return;
    down = true;
    downAt = time;
    sound.play("down");
    letGo();
    setTarget(null);
    effects.burst(position, "#ffb38a", 40, 9);
  };
  scene.add(effects.group, invaders.group);

  /* ---------- Nebo ---------- */
  const figure = createFigure();
  const nebo = new Group();
  nebo.add(figure.robot);
  nebo.scale.setScalar(NEBO_SIZE);
  scene.add(nebo);
  const jetpack = createJetpack(figure, metalMaps.roughnessMap);
  scene.add(jetpack.smoke);
  const limbs = new Set<Object3D>();
  figure.robot.traverse((item) => {
    if (item !== figure.robot && item instanceof Group) limbs.add(item);
    if (!(item instanceof Mesh)) return;
    // Nebo's shell gets the same light wear as the jetpack. The page's own Nebo stays as new.
    if (item.material instanceof MeshPhysicalMaterial && !item.material.transparent && !item.material.roughnessMap) Object.assign(item.material, { roughness: 0.62, roughnessMap: metalMaps.roughnessMap });
  });
  joinParts(figure.robot, limbs);
  figure.robot.traverse((item) => {
    if (item instanceof Mesh && !(item.material as Material).transparent) item.castShadow = item.receiveShadow = true;
  });
  const pose: Pose = { mood: "happy", gesture: "wave", look: { x: 0, y: 0 }, aim: { x: 0, y: 1 }, lean: { x: 0, y: 0 }, spin: 0, roll: 0, thrust: 0 };
  const position = new Vector3(START.x, 0, START.z);
  const velocity = new Vector3();
  let yaw = Math.PI; // the way Nebo flies; the page's Nebo looks towards +z
  let facing = Math.PI; // the way the body is turned
  /** `strafe` moves sideways without turning (the touch stick); `turn` turns, on the spot when nothing else is pressed. */
  const controls = { turn: 0, thrust: 0, strafe: 0, boost: false, fire: false };
  let time = 0;
  let docked: number | null = null;
  let dockedAt = 0;
  let target: number | null = null;
  let boostUntil = 0;
  let step = 0;
  let cheerUntil = 1.6;
  let moved = false;
  let beside: number | null = null;
  const pointer = { x: 0, y: 0, at: -9 };
  type Foe = ReturnType<typeof invaders.foes>[number];
  /** Something the laser can lock on to: an attacker, or an asteroid when there is nobody to fight. */
  type Mark = { at: Vector3; size: number; foe: Foe | null; rock: number };
  let locked: Mark | null = null;
  let lockedKey: unknown = null; // the attacker or rock last locked on to
  let pulse = false; // replays the sight's zoom each time it locks on to something new
  let wasBoosting = false;
  let shotWaiting = false; // so a quick tap always gives a shot
  let ready = 0; // when the laser can fire again
  let firedAt = -9;
  let side: 0 | 1 = 0;
  const shotAt = new Vector3();
  let life = LIFE;
  let hurtAt = -9;
  let safeUntil = 0; // a moment to recover after a hit
  let down = false;
  let downAt = 0;
  let told = false; // the screen knows that Nebo is down

  /* ---------- Camera ---------- */
  const eye = new Vector3(START.x + 5, 3.4, START.z + 5);
  const aim = position.clone();
  const cover = { right: 0, bottom: 0, x: 0, y: 0 }; // space taken by the card, and the view's shift to make up for it
  let width = 1;
  let height = 1;
  let detail = strong ? 1 : 0.4; // share of the full resolution
  let rich = strong; // glow and moving shadows
  const picture = createPicture(renderer, strong);
  let top = 0; // the bottom edge of the buttons along the top
  const resize = () => {
    width = Math.max(1, canvas.parentElement?.clientWidth ?? window.innerWidth);
    height = Math.max(1, canvas.parentElement?.clientHeight ?? window.innerHeight);
    // A project's machine and its words are read up close, so they always get the full resolution.
    renderer.setPixelRatio(clamp(window.devicePixelRatio, 1, 2) * (docked === null ? detail : Math.max(detail, 1)));
    renderer.setSize(width, height, false);
    picture.resize();
    halos.resize(canvas.height);
    heaven.sharp.value = canvas.height / 900 + 0.35;
    camera.aspect = width / height;
  };
  resize();
  const size = new ResizeObserver(resize);
  if (canvas.parentElement) size.observe(canvas.parentElement);

  const setTarget = (next: number | null) => {
    if (next === target) return;
    target = next;
    events.onTarget(next);
  };
  /** Nothing stays pressed when a project opens or the game ends. */
  const letGo = () => {
    Object.assign(controls, { turn: 0, thrust: 0, strafe: 0, boost: false, fire: false });
    shotWaiting = false;
  };
  const leave = () => {
    if (docked === null) return;
    worlds[docked].station.reset();
    const next = nextPlanet(new Set([...visited, docked]), invaders.planet());
    // Turn towards somewhere new, and away from the planet that is right in front.
    yaw = next === null ? Math.PI * 1.5 : Math.atan2(planets[next].x - position.x, planets[next].z - position.z);
    velocity.set(0, 0, 9);
    safeUntil = time + 2.5; // invaders may be waiting outside
    docked = null;
    resize();
    sound.play("leave");
    invaders.rest(CALM_LEAST_S);
    events.onDock(null);
  };
  const dock = (index: number) => {
    docked = index;
    resize();
    dockedAt = time;
    letGo();
    step = 0;
    setTarget(null);
    locked = null;
    boostUntil = 0;
    worlds[index].station.prepare();
    worlds[index].station.reset();
    lamp.color.set(planets[index].colors[1]);
    lamp.position.copy(worlds[index].station.group.position).add(new Vector3(0, 4, 4.5));
    cheerUntil = time + 1.3;
    sound.play("open");
    events.onDock(index);
    drawPath();
  };

  /** The visitor is really going somewhere, instead of floating, looking around or reading. */
  const steering = () => docked === null && !down && target === null && (Math.abs(controls.thrust) > 0.05 || Math.abs(controls.strafe) > 0.05 || controls.boost || time < boostUntil);

  const fly = (dt: number) => {
    const manual = !down && (Math.abs(controls.turn) > 0.05 || Math.abs(controls.thrust) > 0.05 || Math.abs(controls.strafe) > 0.05 || controls.boost);
    if (manual) {
      setTarget(null);
      if (!moved) events.onFly();
      moved = true;
    }
    const want = new Vector3();
    if (target !== null) {
      const end = stop(target, WAIT_GAP);
      const goal = end.clone().sub(position).setY(0);
      const distance = goal.length();
      // A machine in between is solid: go round its closest end.
      for (const { station } of worlds) {
        const { x, z } = station.group.position;
        const half = STATION_WIDTH / 2 + 2;
        const part = (z - position.z) / (end.z - position.z);
        if (!(part > 0 && part < 1) || Math.abs(position.x + (end.x - position.x) * part - x) > half) continue;
        goal.set(x + (position.x < x ? -half : half) - position.x, 0, z + Math.sign(end.z - z) * 3 - position.z);
      }
      goal.normalize();
      // Steer around anything in the way, including the far side of the planet itself.
      for (const [index, { planet }] of worlds.entries()) {
        const to = new Vector3(planet.x - position.x, 0, planet.z - position.z);
        const along = to.dot(goal);
        const clear = planet.radius + (index === invaders.planet() ? 11.5 : 4.5); // and well clear of invaders
        if (along < 0 || along > Math.min(distance, 34)) continue;
        const aside = goal.clone().multiplyScalar(along).sub(to);
        const miss = aside.length();
        if (miss >= clear) continue;
        if (miss < 0.2) aside.set(goal.z, 0, -goal.x);
        goal.addScaledVector(aside.normalize(), ((clear - miss) / clear) * 1.7);
      }
      const arrived = distance < 2.5;
      if (!arrived) want.copy(goal.normalize()).multiplyScalar(Math.min(AUTOPILOT, 2 + distance * 1.1));
      // Nebo ends up facing the planet.
      const turn = shortest((distance < 9 ? Math.atan2(planets[target].x - position.x, planets[target].z - position.z) : Math.atan2(goal.x, goal.z)) - yaw);
      yaw += turn * near(3.4, dt);
      if (arrived && Math.abs(turn) < 0.08) setTarget(null);
    } else if (!down) {
      yaw -= controls.turn * 1.9 * dt;
      // Fire held with nothing in the sight: Nebo turns to the closest attacker by itself, unless the mouse does the aiming.
      // A locked asteroid counts, so Nebo doesn't turn away from the rock the visitor is shooting.
      if (controls.fire && !controls.turn && !locked && time - pointer.at > MOUSE_S) {
        let close: Vector3 | null = null;
        for (const { at } of invaders.foes()) if (at.distanceTo(position) < RANGE * 0.8 && (!close || at.distanceTo(position) < close.distanceTo(position))) close = at;
        if (close) yaw += shortest(Math.atan2(close.x - position.x, close.z - position.z) - yaw) * near(2.4, dt);
      }
      const boosting = controls.boost || time < boostUntil;
      // Owner's rule: turning alone only looks around, on the spot. Forward or back makes left and right steer.
      const power = boosting ? BOOST : controls.thrust < 0 ? controls.thrust * 7 : controls.thrust * CRUISE;
      want.set(Math.sin(yaw), 0, Math.cos(yaw)).multiplyScalar(power);
      // The touch stick also slides sideways: to the right of the way Nebo faces is (-cos, sin).
      if (!boosting) want.addScaledVector(new Vector3(-Math.cos(yaw), 0, Math.sin(yaw)), controls.strafe * CRUISE * 0.8);
      if (boosting && !wasBoosting) {
        // A vapour cone and a roar, like a jet breaking the sound barrier.
        effects.shock(position, new Vector3(Math.sin(yaw), 0, Math.cos(yaw)));
        if (controls.boost) sound.play("boost");
      }
      wasBoosting = boosting;
    }
    if (target !== null || down) wasBoosting = false;
    velocity.lerp(want, near(2.8, dt)).setY(0);
    position.addScaledVector(velocity, dt);

    // Float to the height of whatever is close.
    position.y += (levelAt(position.x, position.z) - position.y) * near(2, dt);

    const out = new Vector3(position.x - MAP.x, 0, position.z - MAP.z);
    if (out.length() > MAP.radius) {
      position.addScaledVector(out.normalize(), -(new Vector3(position.x - MAP.x, 0, position.z - MAP.z).length() - MAP.radius) * near(3, dt));
      yaw += shortest(Math.atan2(-out.x, -out.z) - yaw) * near(1.6, dt);
    }

    for (const { planet, station } of worlds) {
      if (Math.hypot(planet.x - position.x, planet.z - position.z) < planet.radius + ARRIVE + 26) station.prepare();
    }
    const by = docked !== null || target !== null || down ? -1 : worlds.findIndex(({ planet }) => Math.hypot(planet.x - position.x, planet.z - position.z) < planet.radius + ARRIVE + 5);
    if ((by < 0 ? null : by) !== beside) events.onNear((beside = by < 0 ? null : by));
    stars.forEach((star, index) => {
      if (star.taken || Math.hypot(star.x - position.x, star.z - position.z) > 3) return;
      if (down) return;
      star.taken = true;
      star.backAt = time + SKILL_BACK_S;
      const first = !found.has(index);
      cheerUntil = time + (first && found.size === stars.length - 1 ? 5 : 1.2);
      const before = life;
      life = heal(life);
      if (life > before) effects.points(position.clone().add(new Vector3(0, 1.3, 0)), `+${life - before}%`, 0.75, "#8df0b4");
      events.onLife(life, false);
      sound.play("skill", { pitch: first ? 1 : 0.84 });
      effects.burst(star.spot.position, star.color, 16, 6);
      if (!calm) pose.spin = 1;
      const from = star.spot.position;
      links.geometry.dispose();
      links.geometry = new BufferGeometry().setFromPoints(star.planets.flatMap((at) => [from, worlds[at].ball.getWorldPosition(new Vector3())]));
      links.material.color.set(star.color);
      links.material.opacity = 1;
      if (first) events.onSkill(index);
    });
    rings.forEach((ring) => {
      const gap = ring.mesh.position.distanceTo(position);
      if (gap > 6) ring.ready = true;
      if (gap > 2.6 || !ring.ready) return;
      ring.ready = false;
      ring.flash = 1;
      sound.play("ring");
      if (target === null) boostUntil = time + 0.9;
      if (!calm && pose.roll <= 0) pose.roll = 1;
    });
  };

  /** Where the sight sits: on the mouse while it is in use, otherwise a little above the middle of the screen. */
  const sightAt = (byHand = time - pointer.at < MOUSE_S) => (byHand ? { x: pointer.x, y: pointer.y } : { x: width / 2, y: height * 0.42 });
  /**
   * What the laser locks on to: the attacker closest to the sight, or, with no attacker near it, the closest asteroid.
   * Owner's rule: the laser fires only at something locked on to, never into empty space.
   */
  const findLock = (x?: number, y?: number, byHand = time - pointer.at < MOUSE_S): Mark | null => {
    const from = x === undefined || y === undefined ? sightAt(byHand) : { x, y };
    const reach = byHand ? LOCK_PX : Math.max(110, Math.min(width, height) * 0.22);
    const away = (at: Vector3, range = RANGE) => {
      if (at.distanceTo(position) > range) return Infinity;
      spot.copy(at).project(camera);
      if (spot.z > 1 || Math.abs(spot.x) > 1 || Math.abs(spot.y) > 1 || covered(at.x, at.y, at.z, -1)) return Infinity;
      // Nebo can only turn left and right, so without a mouse, above or below the sight counts for much less than beside it.
      return Math.hypot(((spot.x + 1) / 2) * width - from.x, (((1 - spot.y) / 2) * height - from.y) * (byHand ? 1 : 0.35));
    };
    let best: Mark | null = null;
    let closest = reach;
    for (const foe of invaders.foes()) {
      const gap = away(foe.at);
      if (gap >= closest) continue;
      closest = gap;
      best = { at: foe.at, size: invaders.sizeOf(foe) * 3, foe, rock: -1 };
    }
    if (best) return best;
    // A new asteroid has to be close and near the sight, so the sight doesn't keep jumping between them.
    // One already locked stays locked while it is anywhere in reach, so drifting doesn't drop it just before the shot.
    const held = x === undefined && locked !== null && locked.foe === null ? locked.rock : -1;
    let kept: Mark | null = null;
    closest = reach * 0.55;
    for (const rock of meteors.targets()) {
      const gap = away(rock.at, RANGE * 0.7);
      const mark = { at: rock.at, size: rock.size * 2.4, foe: null, rock: rock.index };
      if (rock.index === held && gap < reach * 1.5) kept = mark;
      if (gap >= closest) continue;
      closest = gap;
      best = mark;
    }
    return kept ?? best;
  };
  const shoot = () => {
    const able = docked === null && !down;
    locked = able ? findLock() : null;
    if (!able || !locked) shotWaiting = false;
    if (!able || !locked || !(controls.fire || shotWaiting) || time < ready) return;
    shotWaiting = false;
    const { pause, twin } = laserOf(found.size);
    ready = time + pause;
    firedAt = time;
    shotAt.copy(locked.at);
    for (const at of twin ? ([0, 1] as const) : [side]) {
      const from = jetpack.muzzle(at, new Vector3());
      effects.beam(from, shotAt, LASER, 1, 0.16);
      effects.flash(from, LASER, 0.9);
    }
    sound.play("laser", { pitch: twin ? 0.8 : side ? 1.06 : 1 });
    side = side ? 0 : 1;
    if (locked.foe) return invaders.hit(locked.foe);
    if (!meteors.hit(locked.rock, ROCK_HITS)) {
      effects.burst(shotAt, "#d8a878", 6, 4);
      return hear("hit", shotAt);
    }
    // The asteroid falls apart (the pieces are the meteors' own); a small flash and a little dust in the middle.
    effects.flash(shotAt, "#ffe6c2", meteors.sizeOf(locked.rock) * 2.6);
    effects.burst(shotAt, "#d8a878", calm ? 4 : 10, 2.2);
    effects.points(shotAt.clone().add(new Vector3(0, 1, 0)), `+${ROCK_POINTS}`, 0.9);
    hear("pop", shotAt, { pitch: 0.7 });
    invaders.addPoints(ROCK_POINTS);
    locked = null;
  };

  const stay = (dt: number, index: number) => {
    const { station } = worlds[index];
    velocity.multiplyScalar(1 - near(5, dt));
    position.lerp(stop(index), near(3, dt));
    const now = station.step();
    if (now === step) return;
    step = now;
    sound.play(step === 3 ? "result" : "step", { pitch: step === 3 ? 1 : 1 + step * 0.12 });
    if (step === 3) {
      cheerUntil = time + 2.4;
      if (!calm) pose.spin = 1;
    }
    events.onStep(step);
  };

  const push = (point: Vector3, room: number) => {
    for (const { ball, planet } of worlds) {
      const middle = ball.getWorldPosition(new Vector3());
      const gap = point.distanceTo(middle);
      if (gap < planet.radius + room) point.sub(middle).setLength(planet.radius + room).add(middle);
    }
  };

  /** Machines are solid: Nebo slides along the front or the back of them. */
  const keepOut = () => {
    for (const { station } of worlds) {
      const { x, z } = station.group.position;
      const [dx, dz] = [position.x - x, position.z - z];
      if (Math.abs(dx) > STATION_WIDTH / 2 + 0.8 || Math.abs(dz) > 2.4) continue;
      position.z = z + (dz < 0 ? -2.4 : 2.4);
    }
  };

  const moveCamera = (dt: number) => {
    const tall = camera.aspect < 0.85;
    const speed = velocity.length();
    const open = (tall ? 70 : 55) + (calm ? 0 : clamp((speed - CRUISE) / 15, 0, 1) * 9);
    camera.fov += (open - camera.fov) * near(3, dt);
    const spread = Math.tan((camera.fov * Math.PI) / 360) * 2;
    const right = docked === null ? 0 : cover.right;
    const bottom = docked === null ? 0 : cover.bottom;
    let toEye: Vector3;
    let toAim: Vector3;
    let pace = 5;
    if (docked === null) {
      const ahead = new Vector3(Math.sin(yaw), 0, Math.cos(yaw));
      toEye = position.clone().addScaledVector(ahead, tall ? -7.4 : -6.2).add(new Vector3(0, tall ? 2.9 : 2.2, 0));
      toAim = position.clone().addScaledVector(ahead, 7).add(new Vector3(0, tall ? -1.7 : -0.35, 0));
    } else {
      // Stand back far enough for the whole machine to fit in the space the card leaves free.
      const fitWide = (STATION_WIDTH + 0.6) * height / ((width - right) * spread);
      const fitTall = (8.6 * height) / ((height - bottom - 70) * spread);
      const away = Math.max(fitWide, fitTall, 9) + 1.4;
      const sway = calm ? 0 : Math.sin((time - dockedAt) * 0.3) * 0.7;
      const base = worlds[docked].station.group.position;
      toAim = base.clone().add(new Vector3(0, 2.35, 1));
      toEye = base.clone().add(new Vector3(sway, 2.7 + away * 0.13, away + 1));
      pace = 3.2;
    }
    const part = calm ? 1 : near(pace, dt);
    eye.lerp(toEye, part);
    aim.lerp(toAim, part);
    if (docked === null) push(eye, 1.2);
    camera.position.copy(eye);
    camera.lookAt(aim);
    cover.x += (right / 2 - cover.x) * (calm ? 1 : near(4, dt));
    cover.y += (bottom / 2 - cover.y) * (calm ? 1 : near(4, dt));
    camera.setViewOffset(width, height, cover.x, cover.y, width, height);
    sky.position.copy(eye);
  };

  const animate = (dt: number) => {
    const cheering = time < cheerUntil;
    let turnTo = yaw;
    if (docked !== null) {
      const running = step < 3 && worlds[docked].station.progress() > 0;
      // Watch the machine from the side, then turn round to the visitor.
      turnTo = running ? Math.PI * 0.72 : Math.atan2(eye.x - position.x, eye.z - position.z);
      pose.mood = running ? "curious" : step === 3 ? "starry" : "happy";
      pose.gesture = cheering ? "cheer" : running ? "point" : "talk";
      pose.aim = { x: 0.55, y: -0.8 };
    } else {
      pose.mood = down || time - hurtAt < 0.9 ? "dizzy" : cheering ? "starry" : time - firedAt < 1 || controls.boost || time < boostUntil ? "cool" : "happy";
      pose.gesture = cheering ? (moved || target !== null ? "cheer" : "wave") : "rest";
    }
    if (docked === null && time - firedAt < 0.7) turnTo = Math.atan2(shotAt.x - position.x, shotAt.z - position.z);
    else if (docked === null && !moved && target === null) turnTo = Math.atan2(eye.x - position.x, eye.z - position.z); // say hello first
    const spin = shortest(turnTo - facing);
    facing += spin * near(6, dt);
    const speed = velocity.length();
    // Nebo banks into the way it goes: going right, the right side dips (the old sign leaned the wrong way).
    pose.lean = calm ? { x: 0, y: 0 } : { x: clamp(docked === null ? spin * 1.6 - controls.turn * 0.8 - controls.strafe * 0.7 : 0, -1, 1), y: clamp(speed / 17, 0, 1.7) };
    pose.thrust = clamp(speed / 14, 0, 1.6);
    nebo.position.copy(position);
    nebo.rotation.y = facing;
    nebo.rotation.z = calm ? 0 : down ? Math.min(1, (time - downAt) * 1.4) * 1.1 : time - hurtAt < 0.4 ? Math.sin((time - hurtAt) * 40) * 0.16 : 0;
    if (down && !calm) nebo.position.y -= Math.min(1.2, (time - downAt) * 0.9);
    figure.animate(pose, dt, calm);
    nebo.updateMatrixWorld();
    // Wings and smoke are for real flying: not for floating, looking around or showing a project.
    const flying = steering() || (docked === null && !down && target !== null);
    jetpack.update(dt, flying ? clamp(speed / 19, 0.3, 1.6) : 0, velocity, calm, wornOf(life));
    sound.engine(flying ? clamp(speed / BOOST, 0.15, 1) : 0, flying && target === null && (controls.boost || time < boostUntil));
    effects.follow(shockAt.copy(position).setY(position.y + 0.3), shockWay.set(Math.sin(yaw), 0, Math.cos(yaw)));
  };
  const shockAt = new Vector3();
  const shockWay = new Vector3();

  const spot = new Vector3();
  const sight = new Vector3();
  /** True when a closer planet stands between the camera and a point. */
  const covered = (x: number, y: number, z: number, own: number) => {
    sight.set(x, y, z).sub(eye);
    const distance = sight.length();
    sight.divideScalar(distance);
    return worlds.some(({ planet }, index) => {
      if (index === own) return false;
      const [dx, dy, dz] = [planet.x - eye.x, planet.y + 1.2 - eye.y, planet.z - eye.z];
      const along = dx * sight.x + dy * sight.y + dz * sight.z;
      return along > 0 && along < distance && dx * dx + dy * dy + dz * dz - along * along < (planet.radius * 1.1) ** 2;
    });
  };
  const placeLabel = (label: HTMLElement | null, x: number, y: number, z: number, reach: number, hidden: boolean) => {
    if (!label) return;
    const distance = spot.set(x, y, z).distanceTo(eye);
    spot.project(camera);
    const show = !hidden && spot.z < 1 && Math.abs(spot.x) < 1.15 && Math.abs(spot.y) < 1.1 && distance < reach;
    label.style.visibility = show ? "visible" : "hidden";
    if (!show) return;
    const scale = clamp(34 / distance, 0.72, 1.1);
    label.style.opacity = String(clamp((reach - distance) / (reach * 0.25), 0, 1));
    label.style.transform = `translate(-50%, -100%) translate(${(((spot.x + 1) / 2) * width).toFixed(1)}px, ${Math.max(((1 - spot.y) / 2) * height, top + 42).toFixed(1)}px) scale(${scale.toFixed(3)})`;
  };

  const update = (dt: number) => {
    time += dt;
    if (docked === null) {
      fly(dt);
      keepOut();
    }
    else stay(dt, docked);
    push(position, 1.4);
    worlds.forEach(({ ball, station }, index) => {
      if (!calm) ball.rotation.y += dt * 0.06;
      if (index === docked || station.group.position.distanceTo(position) < 60) station.update(index === docked ? dt : dt * 0.6, calm);
    });
    const glowing = docked !== null && worlds[docked].station.progress() > 0;
    lamp.intensity += ((glowing ? 26 : 0) - lamp.intensity) * near(4, dt);
    stars.forEach((star, index) => {
      if (star.taken && time > star.backAt && star.spot.position.distanceTo(position) > 12) star.taken = false;
      star.fade = clamp(star.fade + (star.taken ? -2.4 : 2.4) * dt, 0, 1);
      if (!calm) {
        star.spot.rotation.set(time * 0.6, time * 0.9 + index, 0);
        star.spot.position.y = star.base + Math.sin(time * 1.3 + index) * 0.25;
      }
      crystals.set(index, star.spot, star.fade);
      halos.set(index, star.spot.position.y, 5 * star.fade);
    });
    rings.forEach((ring) => {
      ring.flash = Math.max(0, ring.flash - dt * 1.6);
      ring.mesh.scale.setScalar(1 + ring.flash * 0.6);
      ring.mesh.material.opacity = 0.75 * clamp((ring.mesh.position.distanceTo(eye) - 3) / 9, 0.08, 1); // never in the way
      ring.mesh.material.color.set("#8ee2f4").lerp(FLASH, ring.flash);
    });
    links.material.opacity = Math.max(0, links.material.opacity - dt * 0.24);
    if (down && !told && time - downAt > 1.3) {
      told = true;
      events.onDown();
    }
    invaders.update(dt, position, velocity, yaw, eye, docked === null && moved && !down, target, Math.atan(Math.tan((camera.fov * Math.PI) / 360) * camera.aspect));
    if (target !== null && target === invaders.planet()) setTarget(null); // the way to an attack is flown by hand
    const crash = meteors.update(dt, position, steering() && time > safeUntil);
    if (crash) {
      velocity.copy(crash.away).multiplyScalar(14);
      effects.burst(crash.at, "#d8a878", 22, 7);
      hurt(crash.loss);
    }
    animate(dt);
    moveCamera(dt);
    camera.updateMatrixWorld();
    shoot();
    effects.update(dt);
    streaks.update(position, velocity);
    if (!calm) {
      wind.value = (time * 0.0016) % 1;
      heaven.clock.value = time;
      rocks.update(dt);
    }
    const middle = docked === null ? position : worlds[docked].station.group.position;
    sun.target.position.copy(middle);
    sun.position.copy(SUN).multiplyScalar(40).add(middle);
  };

  const draw = () => {
    picture.draw(scene, camera, time);
    placeSight();
    planets.forEach((planet, index) => placeLabel(planetLabels[index], planet.x, planet.y + 1.2 + planet.radius * 1.12, planet.z, 150, docked !== null || (index === invaders.planet() && Math.hypot(planet.x - position.x, planet.z - position.z) < 40) || covered(planet.x, planet.y + 1.2 + planet.radius, planet.z, index)));
    // The closest skill can be seen from further away, so there is always one to aim for.
    let closest = Infinity;
    for (const star of stars) if (!star.taken) closest = Math.min(closest, star.spot.position.distanceTo(position));
    stars.forEach((star, index) => placeLabel(skillLabels[index], star.x, star.spot.position.y + 1.1, star.z, star.spot.position.distanceTo(position) === closest ? 170 : 46, docked !== null || star.taken || covered(star.x, star.base + 0.5, star.z, -1)));
  };

  /** The sight is always there while flying. It jumps on to whatever is locked and turns into square corners, with a quick zoom. */
  const placeSight = () => {
    if (!scope) return;
    const show = docked === null && !down;
    scope.style.visibility = show ? "visible" : "hidden";
    if (!show) return;
    const key = locked ? locked.foe ?? locked.rock : null;
    if (key !== null && key !== lockedKey) pulse = !pulse;
    lockedKey = key;
    scope.dataset.locked = String(locked !== null);
    scope.dataset.kind = locked?.foe ? "foe" : "rock";
    scope.dataset.pulse = pulse ? "a" : "b";
    let x: number;
    let y: number;
    let across = 23; // owner's rule: a small sight, half the old size
    if (locked) {
      spot.copy(locked.at).project(camera);
      x = ((spot.x + 1) / 2) * width;
      y = ((1 - spot.y) / 2) * height;
      across = clamp((locked.size * height * 0.5) / (locked.at.distanceTo(eye) * 2 * Math.tan((camera.fov * Math.PI) / 360)), 28, 130);
    } else ({ x, y } = sightAt());
    scope.style.width = scope.style.height = `${across.toFixed(0)}px`;
    scope.style.transform = `translate(-50%, -50%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
  };

  /* ---------- The loop. It draws in less detail when the device can't keep up. ---------- */
  let frames: number[] = [];
  let trial: { detail: number; rich: boolean; pace: number } | null = null;
  let settled = !strong;
  /** The glow, the shadows and the smoothest edges go first. Only then does the picture get smaller. */
  const setRich = (next: boolean) => {
    rich = next;
    picture.setRich(next);
    sun.shadow.intensity = next ? 1 : 0;
    sun.shadow.autoUpdate = next;
  };
  /** Lowers the resolution step by step, and only while that really makes the game faster. The picture always stays sharp. */
  const checkSpeed = (gap: number) => {
    if (settled || gap > 1 || time < 2) return;
    if (frames.push(gap) < 70) return;
    const pace = frames.sort((a, b) => a - b)[35];
    frames = [];
    if (trial && pace > trial.pace * 0.88) {
      // No faster: the browser is saving power, or something else is busy. Go back to the better picture and stop trying.
      detail = trial.detail;
      setRich(trial.rich);
      settled = true;
      resize();
      return;
    }
    trial = null;
    // Sharp screens never drop below 1.5 pixels for each point, or text and edges go soft (a phone held sideways looked blurry).
    const dense = clamp(window.devicePixelRatio, 1, 2);
    const least = (dense >= 1.5 ? 1.5 : 0.9) / dense;
    if (pace < 0.021 || (!rich && detail <= least)) return;
    trial = { detail, rich, pace };
    if (rich) return setRich(false);
    detail = Math.max(least, detail * 0.78);
    resize();
  };
  const caster = new Raycaster();
  let frame = 0;
  let before = performance.now();
  let gone = false;
  const tick = (now: number) => {
    frame = window.requestAnimationFrame(tick);
    const gap = (now - before) / 1000;
    before = now;
    if (gap <= 0) return;
    checkSpeed(gap);
    update(Math.min(0.1, gap));
    draw();
  };
  const started = picture.prepare(scene, camera).then(() => {
    if (gone) return;
    before = performance.now();
    frame = window.requestAnimationFrame(tick);
  });

  return {
    /** Settles when the first frame can be drawn. */
    ready: started,
    /** Takes what the visitor is pressing right now. */
    steer(next: Partial<typeof controls>) {
      if (down || docked !== null) return;
      if (next.fire && !controls.fire) shotWaiting = true;
      Object.assign(controls, next);
    },
    /** Where the mouse points. */
    aimAt(x: number, y: number) { Object.assign(pointer, { x, y, at: time }); },
    /** A finger that aimed is lifted: the sight goes back to the middle at once. */
    releaseAim() { pointer.at = -9; },
    /** A finger dragged across the screen: turns to look around, standing still or flying. */
    look(pixels: number) {
      if (down || docked !== null) return;
      setTarget(null);
      if (!moved) events.onFly();
      moved = true;
      yaw -= pixels * LOOK;
    },
    /** True when a press at this point is meant for something to shoot and not for a planet. */
    targetAt: (x: number, y: number) => docked === null && findLock(x, y, true) !== null,
    /** Shows the project of the planet that Nebo floats beside. */
    open(index: number) {
      if (docked !== null || down || beside !== index) return;
      dock(index);
    },
    /** Full life, and the first attack again. */
    again() {
      down = told = false;
      letGo();
      life = LIFE;
      safeUntil = time + 2;
      cheerUntil = time + 1.2;
      invaders.reset();
      sound.play("ready");
      events.onLife(life, false);
    },
    /** Flies to a planet by itself, and waits in front of it. */
    flyTo(index: number) {
      if (docked === index || down) return;
      leave();
      if (index === invaders.planet()) return; // the way to an attack is flown by hand
      if (!moved) events.onFly();
      moved = true;
      if (!calm) return setTarget(index);
      position.copy(stop(index, WAIT_GAP));
      velocity.set(0, 0, 0);
      yaw = Math.PI;
    },
    leave,
    /** The next planet still to visit, in portfolio order. Autopilot never flies to the planet under attack, so that one waits. */
    next: () => nextPlanet(visited, invaders.planet()),
    /** Starts the machine. */
    run() {
      if (docked === null) return;
      const { station } = worlds[docked];
      station.run(calm ? station.length : 0);
      if (!calm) sound.play("machine");
      step = 0;
      events.onStep(0);
    },
    skip() {
      if (docked !== null) worlds[docked].station.run(worlds[docked].station.length);
    },
    /** Tells the camera how much of the screen the card covers. */
    setCover(right: number, bottom: number) {
      cover.right = Math.min(right, width * 0.6);
      cover.bottom = Math.min(bottom, height * 0.6);
    },
    /** Keeps the names of planets clear of the buttons along the top. */
    setTop(edge: number) { top = edge; },
    /** The planet under a point on the screen, if any. */
    planetAt(x: number, y: number): number | null {
      caster.setFromCamera(new Vector2((x / width) * 2 - 1, 1 - (y / height) * 2), camera);
      const hit = caster.intersectObjects(worlds.map(({ ball }) => ball))[0];
      return hit ? worlds.findIndex(({ ball }) => ball === hit.object) : null;
    },
    dispose() {
      gone = true;
      window.cancelAnimationFrame(frame);
      size.disconnect();
      scene.traverse((item) => {
        if (item instanceof Mesh || item instanceof Points || item instanceof Line || item instanceof Sprite) {
          item.geometry.dispose();
          for (const material of [item.material].flat() as Material[]) {
            for (const map of Object.values(material)) if (map instanceof Texture) map.dispose();
            material.dispose();
          }
        }
      });
      invaders.dispose();
      effects.dispose();
      figure.dispose();
      jetpack.dispose();
      rocks.dispose();
      meteors.dispose();
      picture.dispose();
      environment.dispose();
      stage.traverse((item) => { if (item instanceof Mesh) item.geometry.dispose(); });
      painter.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
