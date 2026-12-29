// Asteroids that drift across Nebo's way. Flying into one costs life. While Nebo floats, reads or is on autopilot, they pass by.
import { Color, InstancedMesh, Matrix4, MeshStandardMaterial, Quaternion, type Texture, Vector3 } from "three";
import { crashOf } from "@/game/battle";
import { ARRIVE, MAP, planets, START } from "@/game/planets";
import { rockShape } from "@/game/space";

/** Nebo's own size, when something flies into it. */
const BODY = 0.65;
/** Owner's rule: a blown-up asteroid falls apart into pieces that drift out slowly in every direction and are gone after 3 seconds. */
const SHARD_S = 3;
/** The last part of that, in which the pieces shrink away. */
const SHRINK_S = 0.7;
/** Nothing drifts this close to the place where the game starts. */
const QUIET = 24;

export function createMeteors(small: boolean, grit: Texture, calm: boolean) {
  // A thin hot edge tells them apart from the rocks far away, which can't be reached.
  const stone = new MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0.05, envMapIntensity: 0.5, normalMap: grit });
  stone.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace("#include <emissivemap_fragment>", "totalEmissiveRadiance = vec3(1.5, .42, .1) * pow(1. - max(0., dot(normal, normalize(vViewPosition))), 2.6);");
  };
  const shape = rockShape(small ? 3 : 4);
  const count = small ? 20 : 32;
  const mesh = new InstancedMesh(shape, stone, count);
  mesh.frustumCulled = false;
  const tone = new Color("#8a7a70");
  const rocks = Array.from({ length: count }, (_, index) => {
    mesh.setColorAt(index, tone);
    const way = Math.random() * Math.PI * 2;
    const pace = (2 + Math.random() * 4) * (calm ? 0.3 : 1);
    const angle = index * 2.39996;
    const out = Math.sqrt((index + 0.5) / count) * (MAP.radius - 6);
    return {
      at: new Vector3(MAP.x + Math.sin(angle) * out, 0, MAP.z + Math.cos(angle) * out),
      speed: new Vector3(Math.sin(way) * pace, 0, Math.cos(way) * pace),
      size: 0.55 + Math.random() ** 2 * 1.25, lift: (Math.random() - 0.5) * 1.2, spin: new Vector3().randomDirection(), turn: Math.random() * 6, wait: 0,
      /** Laser hits taken, and how long until a blown-up rock drifts in again. */
      hits: 0, gone: 0,
    };
  });
  const matrix = new Matrix4();
  const turned = new Quaternion();
  const scale = new Vector3();

  // The pieces of blown-up asteroids: one shared set, used again and again.
  const shardShape = rockShape(0);
  const shardCount = small ? 48 : 96;
  const shardMesh = new InstancedMesh(shardShape, stone, shardCount);
  shardMesh.frustumCulled = false;
  const shards = Array.from({ length: shardCount }, (_, index) => {
    shardMesh.setColorAt(index, tone);
    shardMesh.setMatrixAt(index, matrix.makeScale(0, 0, 0));
    return { from: new Vector3(), way: new Vector3(), drift: new Vector3(), spin: new Vector3(1, 0, 0), turn: 0, size: 0, age: SHARD_S };
  });
  let shardTurn = 0;
  const place = new Vector3();
  /** Breaks a rock into pieces that fly out like a ball growing from its middle, quick at first and slower and slower. */
  const shatter = (rock: (typeof rocks)[number]) => {
    const pieces = Math.round((calm ? 6 : 10) + rock.size * (calm ? 2 : 5));
    for (let piece = 0; piece < pieces; piece += 1) {
      const shard = shards[(shardTurn = (shardTurn + 1) % shardCount)];
      shard.way.randomDirection();
      shard.from.copy(rock.at).addScaledVector(shard.way, rock.size * 0.35);
      // How far it gets in the end: a small ball around where the rock was.
      shard.way.multiplyScalar(rock.size * (1.4 + Math.random() * 1.6));
      shard.drift.copy(rock.speed).multiplyScalar(0.35);
      shard.spin.randomDirection();
      shard.turn = Math.random() * 6;
      shard.size = rock.size * (0.2 + Math.random() * 0.24);
      shard.age = 0;
    }
  };
  const moveShards = (dt: number) => {
    let moved = false;
    for (let index = 0; index < shardCount; index += 1) {
      const shard = shards[index];
      if (shard.age >= SHARD_S) continue;
      moved = true;
      shard.age = Math.min(SHARD_S, shard.age + dt);
      const part = shard.age / SHARD_S;
      const out = 1 - (1 - part) ** 3; // slow motion: the pieces ease out and nearly stop
      shard.turn += dt * (calm ? 0.2 : 0.9) * (1 - part * 0.6);
      place.copy(shard.from).addScaledVector(shard.way, out).addScaledVector(shard.drift, shard.age);
      const shrink = Math.min(1, (SHARD_S - shard.age) / SHRINK_S);
      shardMesh.setMatrixAt(index, matrix.compose(place, turned.setFromAxisAngle(shard.spin, shard.turn), scale.setScalar(shard.size * shrink)));
    }
    if (moved) shardMesh.instanceMatrix.needsUpdate = true; // nothing to send while no pieces fly
  };
  // The same records every frame, so looking for a target makes no garbage.
  const marks = rocks.map((rock, index) => ({ index, at: rock.at, size: rock.size }));
  const live: typeof marks = [];
  /** Slides a rock round a circle. */
  const keepOff = (at: Vector3, x: number, z: number, room: number, share: number) => {
    const [dx, dz] = [at.x - x, at.z - z];
    const gap = Math.hypot(dx, dz);
    if (gap >= room) return;
    const push = ((room - gap) * share) / Math.max(0.01, gap);
    at.x += dx * push;
    at.z += dz * push;
  };

  return {
    mesh,
    shards: shardMesh,
    /** `flying` is true while the visitor steers. Gives back the life that a crash costs and the way Nebo is thrown, or null. */
    update(dt: number, nebo: Vector3, flying: boolean): { loss: number; at: Vector3; away: Vector3 } | null {
      let crash: { loss: number; at: Vector3; away: Vector3 } | null = null;
      const soft = 1 - Math.exp(-3 * dt);
      moveShards(dt);
      rocks.forEach((rock, index) => {
        const { at, speed, size } = rock;
        if (rock.gone > 0) {
          rock.gone -= dt;
          if (rock.gone > 0) {
            mesh.setMatrixAt(index, matrix.makeScale(0, 0, 0));
            return;
          }
          // Back in from the far side of the map, away from Nebo.
          const angle = Math.atan2(nebo.x - MAP.x, nebo.z - MAP.z) + Math.PI + (Math.random() - 0.5) * 1.6;
          at.set(MAP.x + Math.sin(angle) * (MAP.radius - 2), nebo.y, MAP.z + Math.cos(angle) * (MAP.radius - 2));
          rock.hits = 0;
        }
        at.addScaledVector(speed, dt);
        rock.wait = Math.max(0, rock.wait - dt);
        // Out on one side of the map, back in on the other.
        const [dx, dz] = [at.x - MAP.x, at.z - MAP.z];
        if (Math.hypot(dx, dz) > MAP.radius + 4 && dx * speed.x + dz * speed.z > 0) at.set(MAP.x - dx * 0.98, at.y, MAP.z - dz * 0.98);
        for (const planet of planets) keepOff(at, planet.x, planet.z, planet.radius + ARRIVE + 4, soft);
        keepOff(at, START.x, START.z, QUIET, soft);
        const gap = Math.hypot(at.x - nebo.x, at.z - nebo.z);
        if (gap < 45) at.y += (nebo.y + rock.lift - at.y) * soft * 0.5;
        if (!flying) keepOff(at, nebo.x, nebo.z, size + 2.6, soft * 2);
        else if (!rock.wait && !crash && at.distanceTo(nebo) < size * 0.85 + BODY) {
          const away = nebo.clone().sub(at).setY(0).normalize();
          crash = { loss: crashOf(size), at: at.clone(), away };
          speed.copy(away).multiplyScalar(-5);
          rock.wait = 1.5;
        }
        rock.turn += dt * (calm ? 0.05 : 0.35);
        mesh.setMatrixAt(index, matrix.compose(at, turned.setFromAxisAngle(rock.spin, rock.turn), scale.setScalar(size)));
      });
      mesh.instanceMatrix.needsUpdate = true;
      return crash;
    },
    /** Asteroids the laser can lock on to. */
    targets: () => {
      live.length = 0;
      rocks.forEach((rock, index) => { if (rock.gone <= 0) live.push(marks[index]); });
      return live;
    },
    /** One laser hit. Returns true when the rock breaks apart. */
    hit(index: number, needed: number) {
      const rock = rocks[index];
      if (!rock || rock.gone > 0) return false;
      rock.hits += 1;
      if (rock.hits < needed) return false;
      rock.gone = 6 + Math.random() * 6;
      shatter(rock);
      return true;
    },
    /** How big a rock is, for the size of the flash when it breaks. */
    sizeOf: (index: number) => rocks[index]?.size ?? 1,
    dispose() {
      mesh.dispose();
      shardMesh.dispose();
      shardShape.dispose();
    },
  };
}
