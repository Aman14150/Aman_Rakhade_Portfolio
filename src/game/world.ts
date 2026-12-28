// The 3D world of Nebo's Galaxy: flying, the camera, and what happens at each planet.
// It knows nothing about the page. galaxy-game.tsx draws the buttons and cards on top.
import {
  AdditiveBlending, BufferGeometry, Color, DirectionalLight, Fog, Group, HemisphereLight, IcosahedronGeometry, Line, LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial,
  MeshPhysicalMaterial, Object3D, PCFShadowMap, PerspectiveCamera, PMREMGenerator, PointLight, Points, Raycaster, Scene, Sprite, Texture, TorusGeometry, Vector2, Vector3, WebGLRenderer, type Material,
} from "three";
import { createFigure, type Pose } from "@/robot/nebo-model";
import { CALM_LEAST_S, heal, laserOf, LIFE, SKILL_BACK_S } from "@/game/battle";
import { createEffects } from "@/game/effects";
import { createInvaders, type Battle, type Tally, type Won } from "@/game/invaders";
import { createJetpack } from "@/game/jetpack";
import { joinParts } from "@/game/merge";
import { createMeteors } from "@/game/meteors";
import { paintBelt, paintGlow, paintMetal, paintShade } from "@/game/paint";
import { createPicture } from "@/game/picture";
import { ARRIVE, boostRings, MAP, NEBO_GAP, nextPlanet, planets, skillStars, START, STATION_GAP, WAIT_GAP } from "@/game/planets";
import type { Play, Sound, SoundName } from "@/game/sound";
import { createCrystals, createGlows, createPlanet, createRocks, createStars, createStreaks } from "@/game/space";
import { createFittings, createMetal, createStation, STATION_WIDTH } from "@/game/station";
import { createPainter, SUN } from "@/game/surface";
import { defenceOf } from "@/game/threats";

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
  /** Marks the invader that the laser is locked on to. */
  lock: HTMLElement | null;
  /** Points the way to the planet under attack. */
  arrow: HTMLElement | null;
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
const NEBO_SIZE = 0.5;
const DUST = 260;
const DUST_BOX = 60;
/** How far the laser reaches, and how close to the pointer an invader has to be to get locked on to. */
const RANGE = 62;
const LOCK_PX = 130;
/** After this long without moving the mouse, the laser aims by itself. */
const MOUSE_S = 3;
const LASER = "#4fe3ff";
/** The colour of a laser that hits twice as hard, thanks to the right skill. */
const STRONG = "#ffc53d";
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

export function createWorld({ canvas, planetLabels, skillLabels, lock, arrow, visited, found, tally, calm, sound, events }: Options) {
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
  scene.add(sky, streaks.lines, rocks.group, meteors.mesh);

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
  const halos = createGlows(skillStars.map(({ x, z, color }) => ({ x, y: 0, z, color, size: 5 })), 0.9);
  scene.add(crystals.mesh, halos.glow);
  const stars = skillStars.map((skill) => {
    const spot = new Object3D();
    spot.position.set(skill.x, 0, skill.z);
    return { ...skill, spot, taken: false, backAt: 0, fade: 1 };
  });
  const hoop = new TorusGeometry(2.5, 0.09, 10, 64);
  const rings = boostRings.map(({ x, z, turn }) => {
    const mesh = new Mesh(hoop, new MeshBasicMaterial({ color: "#8ee2f4", transparent: true, opacity: 0.75 }));
    mesh.position.set(x, -0.1, z);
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
  const controls = { turn: 0, thrust: 0, boost: false, fire: false };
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
  let locked: ReturnType<typeof invaders.foes>[number] | null = null;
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
    renderer.setPixelRatio(clamp(window.devicePixelRatio, 1, 2) * detail);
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
    Object.assign(controls, { turn: 0, thrust: 0, boost: false, fire: false });
    shotWaiting = false;
  };
  const leave = () => {
    if (docked === null) return;
    worlds[docked].station.reset();
    const next = nextPlanet(position, visited);
    // Turn towards somewhere new, and away from the planet that is right in front.
    yaw = next === null ? Math.PI * 1.5 : Math.atan2(planets[next].x - position.x, planets[next].z - position.z);
    velocity.set(0, 0, 9);
    safeUntil = time + 2.5; // invaders may be waiting outside
    docked = null;
    sound.play("leave");
    invaders.rest(CALM_LEAST_S);
    events.onDock(null);
  };
  const dock = (index: number) => {
    docked = index;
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
  const steering = () => docked === null && !down && target === null && (Math.abs(controls.thrust) > 0.05 || controls.boost || time < boostUntil);

  const fly = (dt: number) => {
    const manual = !down && (Math.abs(controls.turn) > 0.05 || Math.abs(controls.thrust) > 0.05 || controls.boost);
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
      // Fire held with nobody in view: Nebo turns to the closest one by itself, unless the mouse does the aiming.
      if (controls.fire && !controls.turn && !locked && time - pointer.at > MOUSE_S) {
        let close: Vector3 | null = null;
        for (const { at } of invaders.foes()) if (at.distanceTo(position) < RANGE * 0.8 && (!close || at.distanceTo(position) < close.distanceTo(position))) close = at;
        if (close) yaw += shortest(Math.atan2(close.x - position.x, close.z - position.z) - yaw) * near(2.4, dt);
      }
      const boosting = controls.boost || time < boostUntil;
      // Turning alone still drifts forward, so steering always feels like flying.
      const power = boosting ? BOOST : controls.thrust < 0 ? controls.thrust * 7 : Math.max(controls.thrust * CRUISE, Math.abs(controls.turn) * 5);
      want.set(Math.sin(yaw), 0, Math.cos(yaw)).multiplyScalar(power);
    }
    velocity.lerp(want, near(2.8, dt)).setY(0);
    position.addScaledVector(velocity, dt);

    // Float to the height of whatever is close.
    let pull = 0;
    let level = 0;
    for (const { planet } of worlds) {
      const part = 1 - clamp((Math.hypot(planet.x - position.x, planet.z - position.z) - planet.radius - ARRIVE) / 18, 0, 1);
      pull += part;
      level += part * (planet.y - 1.35);
    }
    position.y += (level / Math.max(1, pull) - position.y) * near(2, dt);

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

  /** The invader the laser will hit: the one closest to the mouse, or to the middle of the screen when the mouse is not in use. */
  const findLock = (x = pointer.x, y = pointer.y, byHand = time - pointer.at < MOUSE_S) => {
    let best: typeof locked = null;
    let closest = byHand ? LOCK_PX : Infinity;
    for (const foe of invaders.foes()) {
      if (foe.at.distanceTo(position) > RANGE) continue;
      spot.copy(foe.at).project(camera);
      if (spot.z > 1 || Math.abs(spot.x) > 1 || Math.abs(spot.y) > 1 || covered(foe.at.x, foe.at.y, foe.at.z, -1)) continue;
      const away = Math.hypot(((spot.x + 1) / 2) * width - (byHand ? x : width / 2), ((1 - spot.y) / 2) * height - (byHand ? y : height * 0.42));
      if (away >= closest) continue;
      closest = away;
      best = foe;
    }
    return best;
  };
  const shoot = () => {
    const able = docked === null && !down;
    locked = able ? findLock() : null;
    if (!able) shotWaiting = false;
    if (!able || !(controls.fire || shotWaiting) || time < ready) return;
    shotWaiting = false;
    const { pause, power } = laserOf(found.size);
    const threat = invaders.threat();
    const strongShot = threat !== null && defenceOf(threat, found) !== null;
    const color = strongShot ? STRONG : LASER;
    ready = time + pause;
    firedAt = time;
    if (locked) shotAt.copy(locked.at);
    else {
      const byHand = time - pointer.at < MOUSE_S;
      caster.setFromCamera(new Vector2(byHand ? (pointer.x / width) * 2 - 1 : 0, byHand ? 1 - (pointer.y / height) * 2 : 0.16), camera);
      const planet = caster.intersectObjects(worlds.map(({ ball }) => ball))[0];
      shotAt.copy(planet ? planet.point : caster.ray.at(RANGE, new Vector3()));
      if (planet) effects.flash(shotAt, color, 1.6);
    }
    for (const at of power > 1 ? ([0, 1] as const) : [side]) {
      const from = jetpack.muzzle(at, new Vector3());
      effects.beam(from, shotAt, color, strongShot ? 1.5 : 1, 0.16);
      effects.flash(from, color, 0.9);
    }
    sound.play("laser", { pitch: power > 1 ? 0.8 : side ? 1.06 : 1 });
    side = side ? 0 : 1;
    if (locked) invaders.hit(locked, strongShot ? power * 2 : power);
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
    pose.lean = calm ? { x: 0, y: 0 } : { x: clamp(docked === null ? -spin * 1.6 - controls.turn * -0.8 : 0, -1, 1), y: clamp(speed / 17, 0, 1.7) };
    pose.thrust = clamp(speed / 14, 0, 1.6);
    nebo.position.copy(position);
    nebo.rotation.y = facing;
    nebo.rotation.z = calm ? 0 : down ? Math.min(1, (time - downAt) * 1.4) * 1.1 : time - hurtAt < 0.4 ? Math.sin((time - hurtAt) * 40) * 0.16 : 0;
    if (down && !calm) nebo.position.y -= Math.min(1.2, (time - downAt) * 0.9);
    figure.animate(pose, dt, calm);
    nebo.updateMatrixWorld();
    // Wings and smoke are for real flying: not for floating, looking around or showing a project.
    const flying = steering() || (docked === null && !down && target !== null);
    jetpack.update(dt, flying ? clamp(speed / 19, 0.3, 1.6) : 0, velocity, calm);
    sound.engine(flying ? clamp(speed / BOOST, 0.15, 1) : 0);
  };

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
        star.spot.position.y = Math.sin(time * 1.3 + index) * 0.25;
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

  /** Above the planet under attack, or at the edge of the screen when it is out of sight. Gone once Nebo can fight. */
  const placeArrow = () => {
    if (!arrow) return;
    const at = invaders.planet();
    const goal = invaders.focus;
    const show = at !== null && docked === null && !down && !invaders.fighting();
    arrow.style.visibility = show ? "visible" : "hidden";
    if (!show) return;
    // Above the planet from far away; close up, straight at the attackers.
    const above = Math.hypot(goal.x - planets[at].x, goal.z - planets[at].z) < 0.1 ? planets[at].radius * 1.12 : 1.5;
    spot.set(goal.x, goal.y + above, goal.z).project(camera);
    const seen = spot.z < 1 && Math.abs(spot.x) < 0.86;
    const turn = shortest(Math.atan2(goal.x - position.x, goal.z - position.z) - yaw);
    const edge = Math.min(62, width * 0.12);
    const x = seen ? ((spot.x + 1) / 2) * width : turn > 0 ? edge : width - edge;
    const y = seen ? Math.max(((1 - spot.y) / 2) * height - 66, top + 104) : height * (width < height ? 0.5 : 0.42);
    arrow.style.transform = `translate(-50%, -50%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${seen ? 90 : turn > 0 ? 180 : 0}deg)`;
  };

  const draw = () => {
    picture.draw(scene, camera, time);
    placeArrow();
    if (lock) {
      lock.style.visibility = locked ? "visible" : "hidden";
      if (locked) {
        spot.copy(locked.at).project(camera);
        const across = clamp((invaders.sizeOf(locked) * 3 * height) / (locked.at.distanceTo(eye) * 2 * Math.tan((camera.fov * Math.PI) / 360)), 44, 260);
        lock.style.width = lock.style.height = `${across.toFixed(0)}px`;
        lock.style.transform = `translate(-50%, -50%) translate(${(((spot.x + 1) / 2) * width).toFixed(1)}px, ${(((1 - spot.y) / 2) * height).toFixed(1)}px)`;
      }
    }
    planets.forEach((planet, index) => placeLabel(planetLabels[index], planet.x, planet.y + 1.2 + planet.radius * 1.12, planet.z, 150, docked !== null || (index === invaders.planet() && Math.hypot(planet.x - position.x, planet.z - position.z) < 40) || covered(planet.x, planet.y + 1.2 + planet.radius, planet.z, index)));
    // The closest skill can be seen from further away, so there is always one to aim for.
    let closest = Infinity;
    for (const star of stars) if (!star.taken) closest = Math.min(closest, star.spot.position.distanceTo(position));
    const helpful = invaders.threat()?.skills;
    stars.forEach((star, index) => placeLabel(skillLabels[index], star.x, star.spot.position.y + 1.1, star.z, star.spot.position.distanceTo(position) === closest || helpful?.includes(star.name) ? 170 : 46, docked !== null || star.taken || covered(star.x, 0.5, star.z, -1)));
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
    const least = 0.9 / clamp(window.devicePixelRatio, 1, 2);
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
    /** True when a press at this point is meant for an invader and not for a planet. */
    foeAt: (x: number, y: number) => docked === null && findLock(x, y, true) !== null,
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
    /** The closest planet still to visit. */
    next: () => nextPlanet(position, new Set([...visited, invaders.planet() ?? -1])),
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
