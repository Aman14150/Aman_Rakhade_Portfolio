// The machine in front of each planet. Things ride in on the left, and the results fly up to a wall above it.
import {
  AdditiveBlending, BoxGeometry, type BufferGeometry, CapsuleGeometry, Color, ConeGeometry, CylinderGeometry, DoubleSide, Float32BufferAttribute, Group, IcosahedronGeometry, InstancedMesh, type Material,
  Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, PlaneGeometry, TorusGeometry, type Texture,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { joinParts } from "@/game/merge";
import { paintArt, paintSign } from "@/game/paint";
import type { Demo } from "@/game/planets";

export const STATION_WIDTH = 13;
const BELT_TOP = 1.05;
const BELT_SPEED = 2.4;
const WALL_Y = 4.15;

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const soft = (value: number) => { const part = clamp(value); return part * part * (3 - 2 * part); };

type Item = { mesh: Mesh<PlaneGeometry, MeshBasicMaterial>; height: number };
export type Station = ReturnType<typeof createStation>;

/** Pictures and metals that all machines share. */
export type Metal = { steel: MeshStandardMaterial; dark: MeshStandardMaterial; belt: Texture; shade: Texture };

export const createMetal = (maps: { normalMap: Texture; roughnessMap: Texture }, belt: Texture, shade: Texture): Metal => ({
  steel: new MeshStandardMaterial({ color: "#6d7fa8", roughness: 0.82, metalness: 0.72, normalMap: maps.normalMap, roughnessMap: maps.roughnessMap, aoMap: maps.roughnessMap }),
  dark: new MeshStandardMaterial({ color: "#2a3550", roughness: 0.95, metalness: 0.6, normalMap: maps.normalMap, roughnessMap: maps.roughnessMap, aoMap: maps.roughnessMap }),
  belt, shade,
});

/** Lays the metal picture over a shape at one fixed size, however long or thin the part is. */
function wrapInMetal(shape: BufferGeometry, across = 3.4) {
  const places = shape.getAttribute("position");
  const ways = shape.getAttribute("normal");
  const flat: number[] = [];
  for (let index = 0; index < places.count; index += 1) {
    const [x, y, z] = [places.getX(index), places.getY(index), places.getZ(index)];
    const [a, b, c] = [Math.abs(ways.getX(index)), Math.abs(ways.getY(index)), Math.abs(ways.getZ(index))];
    flat.push(...(c >= a && c >= b ? [x, y] : b >= a ? [x, z] : [z, y]).map((value) => value / across));
  }
  shape.setAttribute("uv", new Float32BufferAttribute(flat, 2));
}

export function createStation(demo: Demo, color: string, light: string, { steel, dark, belt, shade }: Metal) {
  const group = new Group();
  /** Parts that move by themselves and must not be joined with the rest. */
  const moves = new Set<Object3D>();
  /** Everything that lights up when the machine runs. */
  const lamp = new MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.15, roughness: 0.4 });
  const beam = new MeshBasicMaterial({ color, transparent: true, opacity: 0, side: DoubleSide, blending: AdditiveBlending, depthWrite: false });
  const add = (geometry: BufferGeometry, material: Material, x = 0, y = 0, z = 0, parent: Group = group) => {
    const mesh = new Mesh(geometry, material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  };

  /* The belt and its floating base. */
  add(new RoundedBoxGeometry(STATION_WIDTH, 0.78, 2.1, 3, 0.07), steel, 0, BELT_TOP - 0.455, 0);
  add(new RoundedBoxGeometry(STATION_WIDTH - 1.6, 0.22, 1.5, 2, 0.05), dark, 0, BELT_TOP - 0.92, 0);
  for (const side of [-1, 1]) {
    add(new RoundedBoxGeometry(0.34, 0.96, 2.3, 3, 0.07), dark, side * (STATION_WIDTH / 2), BELT_TOP - 0.44, 0);
    add(new BoxGeometry(0.06, 0.1, 1.5), lamp, side * (STATION_WIDTH / 2 + 0.17), BELT_TOP - 0.3, 0);
  }
  add(new PlaneGeometry(STATION_WIDTH - 0.1, 0.72), new MeshBasicMaterial({ map: paintSign(demo.sign, light), toneMapped: false }), 0, BELT_TOP - 0.46, 1.056);
  const top = add(new PlaneGeometry(STATION_WIDTH - 0.3, 1.6), new MeshBasicMaterial({ map: belt }), 0, BELT_TOP - 0.07, 0);
  top.rotation.x = -Math.PI / 2;
  // Heavy things press a soft shadow into whatever they stand on.
  const under = add(new PlaneGeometry(5.6, 2), new MeshBasicMaterial({ map: shade, transparent: true, depthWrite: false }), 0, BELT_TOP - 0.06, 0);
  under.rotation.x = -Math.PI / 2;
  for (const side of [-1, 1]) add(new BoxGeometry(STATION_WIDTH, 0.07, 0.08), lamp, 0, BELT_TOP - 0.05, side * 1.02);
  for (const x of [-4.4, 4.4]) {
    add(new CylinderGeometry(0.62, 0.56, 0.22, 28), steel, x, BELT_TOP - 1.08, 0);
    add(new CylinderGeometry(0.46, 0.24, 0.52, 28), dark, x, BELT_TOP - 1.4, 0);
    add(new TorusGeometry(0.27, 0.045, 10, 28).rotateX(Math.PI / 2), steel, x, BELT_TOP - 1.64, 0);
    add(new CylinderGeometry(0.2, 0.03, 0.42, 20), lamp, x, BELT_TOP - 1.84, 0);
  }

  /* The machine in the middle. Each kind moves in its own way. */
  const head = new Group();
  group.add(head);
  const moving: Array<(time: number, power: number) => void> = [];
  if (demo.machine === "gate") {
    add(new RoundedBoxGeometry(1.2, 3.2, 0.75, 3, 0.08), steel, 0, 2.1, -1.3, head);
    add(new RoundedBoxGeometry(1.9, 0.75, 3, 3, 0.1), steel, 0, 3.6, -0.1, head);
    add(new RoundedBoxGeometry(1.3, 0.2, 2.1, 2, 0.05), dark, 0, 4.04, -0.2, head);
    for (const x of [-0.42, 0.42]) add(new CylinderGeometry(0.07, 0.07, 2.7, 14), dark, x, 2.1, -0.86, head);
    for (const x of [-0.92, 0.92]) add(new BoxGeometry(0.08, 0.12, 2.6), lamp, x, 3.3, -0.1, head);
    const light = add(new PlaneGeometry(1.5, 2.2), beam, 0, 2.15, 0.6, head);
    moves.add(light);
    moving.push((time, power) => { light.scale.x = 0.55 + 0.45 * Math.abs(Math.sin(time * 5)) * power; });
  } else if (demo.machine === "core") {
    add(new RoundedBoxGeometry(2, 0.35, 2.2, 3, 0.08), steel, 0, BELT_TOP + 0.05, 0, head);
    const ball = add(new IcosahedronGeometry(0.75, 1), lamp, 0, 2.75, 0, head);
    const rings = [1.15, 1.5].map((radius) => add(new TorusGeometry(radius, 0.07, 10, 56), steel, 0, 2.75, 0, head));
    const light = add(new ConeGeometry(1.1, 1.7, 28, 1, true), beam, 0, 1.9, 0, head);
    for (const item of [ball, light, ...rings]) moves.add(item);
    moving.push((time, power) => {
      ball.rotation.y = time * (0.4 + power * 2);
      rings[0].rotation.set(time * (0.3 + power * 1.8), 0.5, 0);
      rings[1].rotation.set(1.2, time * (0.2 + power * 1.4), 0);
      light.scale.setScalar(0.9 + 0.1 * Math.sin(time * 9) * power);
    });
  } else if (demo.machine === "voice") {
    head.rotation.y = -0.6; // turned a little, so the rings are seen as rings
    const rings = [-0.9, 0, 0.9].map((x, index) => {
      const ring = add(new TorusGeometry(index === 1 ? 1.75 : 1.4, 0.13, 12, 56), index === 1 ? steel : lamp, x, 2.1, 0, head);
      ring.rotation.y = Math.PI / 2;
      moves.add(ring);
      return ring;
    });
    const waves = [0, 1, 2].map(() => {
      const wave = add(new TorusGeometry(1.4, 0.035, 8, 56), beam, 0, 2.1, 0, head);
      wave.rotation.y = Math.PI / 2;
      moves.add(wave);
      return wave;
    });
    moving.push((time, power) => {
      rings.forEach((ring, index) => ring.scale.setScalar(1 + Math.sin(time * 8 + index * 1.4) * 0.05 * power));
      waves.forEach((wave, index) => wave.scale.setScalar(0.3 + ((time * 0.9 + index / 3) % 1) * 1.3));
    });
  } else {
    add(new RoundedBoxGeometry(3, 0.3, 2.4, 3, 0.08), steel, 0, 2.6, -0.2, head);
    for (const x of [-1.35, 1.35]) add(new RoundedBoxGeometry(0.22, 1.6, 1.8, 2, 0.06), steel, x, 1.8, -0.2, head);
    const trees = [[-1.05, 0.2, 1], [-0.45, -0.5, 1.25], [0.15, 0.25, 1.1], [0.7, -0.45, 1.3], [1.15, 0.25, 0.95]].map(([x, z, size]) => {
      const leaves = lamp.clone();
      const tree = new Group();
      tree.position.set(x, 2.75, z);
      tree.scale.setScalar(size);
      add(new CylinderGeometry(0.06, 0.08, 0.3, 10), dark, 0, 0.15, 0, tree);
      add(new ConeGeometry(0.36, 0.7, 16), leaves, 0, 0.6, 0, tree);
      add(new ConeGeometry(0.26, 0.55, 16), leaves, 0, 0.95, 0, tree);
      head.add(tree);
      return leaves;
    });
    const light = add(new PlaneGeometry(2.4, 1.4), beam, 0, 1.8, 0.5, head);
    moves.add(light);
    moving.push((time, power) => {
      light.scale.y = 0.9 + 0.1 * Math.sin(time * 7);
      // The trees light up one after another, as if each gave its vote.
      trees.forEach((leaves, index) => { leaves.emissiveIntensity = 0.15 + power * (Math.floor(time * 5) % 5 === index ? 2.4 : 0.6); });
    });
  }

  joinParts(group, moves);
  group.traverse((item) => {
    if (!(item instanceof Mesh) || (item.material !== steel && item.material !== dark)) return;
    wrapInMetal(item.geometry);
    item.castShadow = item.receiveShadow = true;
  });

  /* What goes in and what comes out. Drawn when Nebo first gets close. */
  const gap = Math.min(1.75, 4.7 / demo.inputs.length);
  let inputs: Item[] = [];
  let outputs: Item[] = [];
  const makeItem = (art: Demo["inputs"][number], width: number): Item => {
    const { map, ratio } = paintArt(art, width);
    const mesh = new Mesh(new PlaneGeometry(width, width * ratio), new MeshBasicMaterial({ map, transparent: true, side: DoubleSide, toneMapped: false }));
    group.add(mesh);
    return { mesh, height: width * ratio };
  };
  const prepare = () => {
    if (inputs.length) return;
    inputs = demo.inputs.map((art) => makeItem(art, Math.min(1.6, gap * 0.92)));
    outputs = demo.results.map(({ art, width }) => makeItem(art, width));
  };

  const arriveAt = demo.inputs.map((_, index) => 0.4 + (2.1 + index * gap) / BELT_SPEED);
  const lastIn = arriveAt[arriveAt.length - 1];
  const leaveAt = demo.results.map((_, index) => (demo.results.length === demo.inputs.length ? arriveAt[index] + 0.45 : lastIn + 0.5 + index * 0.5));
  const RISE_S = 1.5;
  const length = leaveAt[leaveAt.length - 1] + RISE_S + 0.2;

  let clock: number | null = null; // seconds since the start of the run
  let time = 0;
  let power = 0;

  return {
    group,
    length,
    prepare,
    /** Starts the run, or jumps to its end. */
    run(from = 0) { clock = from; },
    reset() { clock = null; },
    /** 0 to 2 while running, 3 once every result is on the wall. */
    step() {
      if (clock === null) return 0;
      return clock >= length ? 3 : clock > leaveAt[0] + 0.7 ? 2 : clock > arriveAt[0] - 0.2 ? 1 : 0;
    },
    /** How far along the run is, from 0 to 1. */
    progress: () => (clock === null ? 0 : clamp(clock / length)),
    update(dt: number, calm: boolean) {
      time += dt;
      if (clock !== null) clock += dt;
      const running = clock !== null && clock < length;
      power += ((running ? 1 : clock === null ? 0 : 0.35) - power) * Math.min(1, dt * 5);
      lamp.emissiveIntensity = 0.5 + power * 2.6;
      beam.opacity = power * 0.4;
      if (!calm || running) moving.forEach((move) => move(time, power));
      if (running && !calm) belt.offset.x -= dt * 0.6;
      const at = clock ?? 0;
      inputs.forEach(({ mesh, height }, index) => {
        const x = -2.1 - index * gap + Math.max(0, at - 0.4) * BELT_SPEED;
        mesh.visible = x < 0;
        mesh.scale.setScalar(1 - 0.5 * soft((x + 0.7) / 0.7));
        mesh.position.set(x, BELT_TOP + height / 2 + (clock === null && !calm ? Math.abs(Math.sin(time * 1.6 + index)) * 0.05 : 0), 0.1 - index * 0.02);
      });
      outputs.forEach(({ mesh }, index) => {
        const part = clock === null ? 0 : (at - leaveAt[index]) / RISE_S;
        mesh.visible = part > 0;
        if (part <= 0) return;
        // Out of the machine to the right, then up to its own place on the wall.
        const move = soft(part);
        const bend = 2 * move * (1 - move);
        mesh.position.set(bend * 5.2 + move * move * demo.results[index].x, (1 - move) ** 2 * 1.9 + bend * 2.4 + move * move * WALL_Y, 0.4 + move * 1.3 + index * 0.02);
        mesh.scale.setScalar(Math.max(0.3, Math.min(1, 0.3 + move * 0.7)) * (1 + (part > 1 && !calm ? Math.sin(time * 1.5 + index) * 0.008 : 0)));
      });
    },
  };
}

/* ---------- Small fittings: vents, pipes, tanks and lights on every machine ---------- */

/** They are the same few shapes again and again, so the graphics chip draws each shape once for all machines. */
export function createFittings(stations: Station[], { steel, dark }: Metal) {
  let seed = 41;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const signal = new MeshBasicMaterial({ color: new Color("#ffb070").multiplyScalar(2.2) });
  const shapes = {
    crate: [new RoundedBoxGeometry(1, 1, 1, 2, 0.07), dark],
    vent: [new RoundedBoxGeometry(1, 1, 1, 2, 0.05), steel],
    pipe: [new CylinderGeometry(0.5, 0.5, 1, 12).rotateZ(Math.PI / 2), steel],
    tank: [new CapsuleGeometry(0.5, 1.4, 6, 14).rotateZ(Math.PI / 2), steel],
    mast: [new CylinderGeometry(0.35, 0.5, 1, 8), dark],
    light: [new BoxGeometry(1, 1, 1), signal],
  } as const satisfies Record<string, readonly [BufferGeometry, Material]>;
  const spots = Object.fromEntries(Object.keys(shapes).map((name) => [name, [] as Matrix4[]])) as unknown as Record<keyof typeof shapes, Matrix4[]>;
  const place = new Object3D();
  for (const { group } of stations) {
    group.updateMatrixWorld(true);
    const put = (name: keyof typeof shapes, x: number, y: number, z: number, wide: number, tall: number, deep: number) => {
      place.position.set(x, y, z);
      place.scale.set(wide, tall, deep);
      place.updateMatrix();
      spots[name].push(new Matrix4().multiplyMatrices(group.matrixWorld, place.matrix));
    };
    // Below the belt
    for (let x = -5.4; x < 5.5; x += 0.62 + random() * 0.5) {
      if (Math.abs(Math.abs(x) - 4.4) < 0.8) continue;
      const z = (random() - 0.5) * 0.8;
      const tall = 0.12 + random() * 0.3;
      put(random() < 0.6 ? "crate" : "vent", x, 0.02 - tall / 2, z, 0.3 + random() * 0.5, tall, 0.4 + random() * 0.6);
      if (random() < 0.3) put("light", x, 0.02 - tall - 0.02, z, 0.09, 0.05, 0.09);
    }
    for (const z of [-0.62, 0.66]) put("pipe", 0, -0.03, z, 7.2, 0.13, 0.13);
    put("tank", -1.5 + random() * 3, -0.3, 0.1, 0.62, 0.42, 0.42);
    // The back
    for (let x = -5.7; x < 5.8; x += 0.75 + random() * 0.7) {
      const deep = 0.08 + random() * 0.18;
      put(random() < 0.5 ? "vent" : "crate", x, 0.55 + random() * 0.14, -1.05 - deep / 2, 0.35 + random() * 0.4, 0.22 + random() * 0.3, deep);
    }
    put("pipe", 0, 0.92, -1.12, 11.6, 0.09, 0.09);
    // Masts with a small light at both ends
    for (const side of [-1, 1]) {
      const tall = 0.7 + random() * 0.6;
      put("mast", side * 6.45, 1.05 + tall / 2, -0.85, 0.07, tall, 0.07);
      put("light", side * 6.45, 1.09 + tall, -0.85, 0.1, 0.1, 0.1);
    }
  }
  const parts = Object.entries(shapes).map(([name, [shape, material]]) => {
    const places = spots[name as keyof typeof shapes];
    wrapInMetal(shape, 4.5);
    const mesh = new InstancedMesh(shape, material, places.length);
    places.forEach((matrix, index) => mesh.setMatrixAt(index, matrix));
    mesh.computeBoundingSphere();
    if (material !== signal) mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  });
  return new Group().add(...parts);
}
