// Laser beams, bursts and points that float up. Everything is made once and used again and again.
import {
  AdditiveBlending, BufferGeometry, Color, ConeGeometry, CylinderGeometry, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, Points, PointsMaterial, ShaderMaterial, Sprite, SpriteMaterial, type Texture, Vector3,
} from "three";
import { paintPoints } from "@/game/paint";

/** How long the white cone of a boost lasts, like the vapour cone of a jet breaking the sound barrier. */
const SHOCK_S = 0.7;
const BEAMS = 18;
const BITS = 260;
const BIT_S = 0.75;
const FLASHES = 8;
const FLASH_S = 0.35;
const TEXTS = 8;
const TEXT_S = 1.1;

export function createEffects(glow: Texture, calm: boolean) {
  const group = new Group();
  const light = { transparent: true, blending: AdditiveBlending, depthWrite: false, fog: false } as const;

  /** A tube of length 1 that starts at the origin and points along z. */
  const tube = new CylinderGeometry(1, 1, 1, 10, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.5);
  const beams = Array.from({ length: BEAMS }, () => {
    const holder = new Group();
    const core = new Mesh(tube, new MeshBasicMaterial({ color: new Color("#ffffff").multiplyScalar(3), ...light }));
    const halo = new Mesh(tube, new MeshBasicMaterial({ ...light }));
    holder.add(core, halo);
    holder.visible = false;
    group.add(holder);
    return { holder, core, halo, life: 0, lasts: 1, wide: 1 };
  });
  let beamTurn = 0;

  const places = new Float32BufferAttribute(new Float32Array(BITS * 3), 3);
  const colors = new Float32BufferAttribute(new Float32Array(BITS * 3), 3);
  const cloud = new BufferGeometry();
  cloud.setAttribute("position", places);
  cloud.setAttribute("color", colors);
  const bits = new Points(cloud, new PointsMaterial({ map: glow, size: 0.8, vertexColors: true, ...light }));
  bits.frustumCulled = false;
  group.add(bits);
  const speeds = Array.from({ length: BITS }, () => new Vector3());
  const tints = Array.from({ length: BITS }, () => new Color());
  const ages = new Float32Array(BITS).fill(BIT_S);
  let bitTurn = 0;

  const flashes = Array.from({ length: FLASHES }, () => {
    const sprite = new Sprite(new SpriteMaterial({ map: glow, ...light }));
    sprite.visible = false;
    group.add(sprite);
    return { sprite, age: FLASH_S, size: 1 };
  });
  let flashTurn = 0;

  const painted = new Map<string, Texture>();
  const texts = Array.from({ length: TEXTS }, () => {
    const sprite = new Sprite(new SpriteMaterial({ transparent: true, depthWrite: false, depthTest: false, fog: false }));
    sprite.visible = false;
    sprite.renderOrder = 5;
    group.add(sprite);
    return { sprite, age: TEXT_S, size: 1 };
  });
  let textTurn = 0;

  /* The vapour cone: white haze, thickest at its wide back edge, gone towards the tip. Its tip points the way Nebo flies. */
  const coneShape = new ConeGeometry(1, 1.4, 40, 1, true).rotateX(Math.PI / 2);
  // Seen from behind, a filled cone looks like a grey disc. A real vapour cone from behind is a soft, wispy white ring
  // round the body, so the haze is thickest just inside the wide edge, broken into wisps, and gone towards the tip.
  const coneLook = new ShaderMaterial({
    transparent: true, depthWrite: false, side: DoubleSide, uniforms: { fade: { value: 0 } },
    vertexShader: `varying float along; varying float round;
      void main() { along = position.z / 1.4 + .5; round = atan(position.y, position.x); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `uniform float fade; varying float along; varying float round;
      void main() {
        float rim = smoothstep(0., .1, along) * (1. - smoothstep(.1, .62, along));
        float wisps = .6 + .4 * sin(round * 9. + along * 16.) * sin(round * 4. - along * 7.);
        gl_FragColor = vec4(vec3(.95, .97, 1.), fade * rim * wisps * .95);
      }`,
  });
  const cone = new Mesh(coneShape, coneLook);
  const ring = new Sprite(new SpriteMaterial({ map: glow, color: "#eaf4ff", ...light }));
  const shock = new Group();
  shock.add(cone, ring);
  shock.visible = false;
  group.add(shock);
  let shockAge = SHOCK_S;
  const placeShock = (at: Vector3, way: Vector3) => {
    shock.position.copy(at).addScaledVector(way, 0.45); // the wide edge sits round Nebo's middle
    shock.lookAt(at.x + way.x, at.y + way.y, at.z + way.z);
  };

  const flash = (at: Vector3, color: string, size: number) => {
    const item = flashes[(flashTurn = (flashTurn + 1) % FLASHES)];
    item.sprite.position.copy(at);
    item.sprite.material.color.set(color);
    item.age = 0;
    item.size = size;
  };

  return {
    group,
    flash,
    beam(from: Vector3, to: Vector3, color: string, wide: number, lasts: number) {
      const item = beams[(beamTurn = (beamTurn + 1) % BEAMS)];
      item.holder.position.copy(from);
      item.holder.lookAt(to);
      item.holder.scale.set(1, 1, from.distanceTo(to));
      item.halo.material.color.set(color).multiplyScalar(1.8); // brighter than white, so it glows
      item.wide = wide;
      item.life = item.lasts = lasts;
    },
    burst(at: Vector3, color: string, count: number, speed: number) {
      flash(at, color, speed * 0.75);
      for (let index = 0; index < count; index += 1) {
        const bit = (bitTurn = (bitTurn + 1) % BITS);
        places.setXYZ(bit, at.x, at.y, at.z);
        speeds[bit].randomDirection().multiplyScalar(speed * (0.35 + Math.random() * 0.65));
        tints[bit].set(index % 3 ? color : "#ffffff").multiplyScalar(1.7);
        ages[bit] = 0;
      }
    },
    /** Points or life that float up from where something happened. */
    points(at: Vector3, text: string, size: number, color = "#ffd36b") {
      if (!painted.has(text)) painted.set(text, paintPoints(text, color));
      const item = texts[(textTurn = (textTurn + 1) % TEXTS)];
      item.sprite.material.map = painted.get(text)!;
      item.sprite.material.needsUpdate = true;
      item.sprite.position.copy(at);
      item.age = 0;
      item.size = size;
    },
    /** Starts a vapour cone around Nebo. `way` is the way it flies, of length 1. */
    shock(at: Vector3, way: Vector3) {
      if (calm) return;
      shockAge = 0;
      placeShock(at, way);
    },
    /** Keeps the cone with Nebo while it lasts. */
    follow(at: Vector3, way: Vector3) {
      if (shockAge < SHOCK_S) placeShock(at, way);
    },
    update(dt: number) {
      shockAge = Math.min(SHOCK_S, shockAge + dt);
      const part = shockAge / SHOCK_S;
      shock.visible = part < 1;
      if (shock.visible) {
        const wide = 0.7 + part * 0.8;
        cone.scale.set(wide, wide, 0.8 + part * 0.6);
        coneLook.uniforms.fade.value = (1 - part) ** 1.1;
        ring.scale.setScalar(1.6 + part * 2);
        ring.material.opacity = (1 - part) ** 3 * 0.22; // a quick puff of light as the barrier breaks, not a disc
      }
      for (const item of beams) {
        item.life = Math.max(0, item.life - dt);
        const left = item.life / item.lasts;
        item.holder.visible = left > 0;
        item.core.scale.set(0.045 * item.wide, 0.045 * item.wide, 1);
        item.halo.scale.set(0.15 * item.wide, 0.15 * item.wide, 1);
        item.core.material.opacity = left;
        item.halo.material.opacity = left * 0.6;
      }
      for (let bit = 0; bit < BITS; bit += 1) {
        ages[bit] += dt;
        const left = Math.max(0, 1 - ages[bit] / BIT_S);
        speeds[bit].multiplyScalar(1 - Math.min(1, dt * 1.8));
        places.setXYZ(bit, places.getX(bit) + speeds[bit].x * dt, places.getY(bit) + speeds[bit].y * dt, places.getZ(bit) + speeds[bit].z * dt);
        colors.setXYZ(bit, tints[bit].r * left, tints[bit].g * left, tints[bit].b * left);
      }
      places.needsUpdate = true;
      colors.needsUpdate = true;
      for (const item of flashes) {
        item.age += dt;
        const part = Math.min(1, item.age / FLASH_S);
        item.sprite.visible = part < 1;
        item.sprite.scale.setScalar(item.size * (0.6 + part * 0.7));
        item.sprite.material.opacity = (1 - part) * (calm ? 0.35 : 0.8);
      }
      for (const item of texts) {
        item.age += dt;
        const part = Math.min(1, item.age / TEXT_S);
        item.sprite.visible = part < 1;
        if (!calm) item.sprite.position.y += dt * 1.6 * (1 - part);
        item.sprite.scale.set(item.size * 2, item.size, 1);
        item.sprite.material.opacity = Math.min(1, (1 - part) * 2.2);
      }
    },
    dispose() {
      for (const map of painted.values()) map.dispose();
      coneShape.dispose();
      coneLook.dispose();
    },
  };
}
export type Effects = ReturnType<typeof createEffects>;
