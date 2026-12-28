// Asteroids that drift across Nebo's way. Flying into one costs life. While Nebo floats, reads or is on autopilot, they pass by.
import { Color, InstancedMesh, Matrix4, MeshStandardMaterial, Quaternion, type Texture, Vector3 } from "three";
import { crashOf } from "@/game/battle";
import { ARRIVE, MAP, planets, START } from "@/game/planets";
import { rockShape } from "@/game/space";

/** Nebo's own size, when something flies into it. */
const BODY = 0.75;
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
    };
  });
  const matrix = new Matrix4();
  const turned = new Quaternion();
  const scale = new Vector3();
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
    /** `flying` is true while the visitor steers. Gives back the life that a crash costs and the way Nebo is thrown, or null. */
    update(dt: number, nebo: Vector3, flying: boolean): { loss: number; at: Vector3; away: Vector3 } | null {
      let crash: { loss: number; at: Vector3; away: Vector3 } | null = null;
      const soft = 1 - Math.exp(-3 * dt);
      rocks.forEach((rock, index) => {
        const { at, speed, size } = rock;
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
    dispose() { mesh.dispose(); },
  };
}
