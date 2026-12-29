// The jetpack Nebo wears in the game: two tanks with wings that unfold in flight, straps, and flames that grow with speed and leave white smoke.
import {
  AdditiveBlending, BoxGeometry, type BufferGeometry, CapsuleGeometry, CatmullRomCurve3, Color, ConeGeometry, CylinderGeometry, DoubleSide, ExtrudeGeometry, Group, type Material, Mesh,
  MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, type Object3D, ShaderMaterial, Shape, SphereGeometry, type Texture, TorusGeometry, TubeGeometry, Vector2, Vector3,
} from "three";
import { joinParts } from "@/game/merge";
import { createSmoke } from "@/game/smoke";
import { bodyRadius, type Figure } from "@/robot/nebo-model";

/** A flat part with soft edges. The corners are for the right wing; `side` -1 mirrors them. */
const plank = (corners: Array<[number, number]>, side: number, thick: number, z = 0) => {
  const outline = corners.map(([x, y]) => new Vector2(x * side, y));
  return new ExtrudeGeometry(new Shape(side < 0 ? outline.reverse() : outline), { depth: thick, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.014, bevelSegments: 2 }).translate(0, 0, z - thick / 2);
};

/** Hot gas: white and blue where it leaves the nozzle, orange at the end, with the bright knots of a real rocket. */
function createPlasma(clock: { value: number }, power: { value: number }, hot: number) {
  return new ShaderMaterial({
    uniforms: { clock, power, hot: { value: hot } },
    vertexShader: `uniform float clock, power; varying float down; varying vec3 n, v;
      void main() {
        down = -position.y; vec3 at = position;
        at.xz *= 1. + .16 * sin(down * 19. - clock * 34.) * down;
        vec4 p = modelViewMatrix * vec4(at, 1.); n = normalize(normalMatrix * normal); v = normalize(-p.xyz); gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `uniform float clock, power, hot; varying float down; varying vec3 n, v;
      float hash(float x) { return fract(sin(x * 91.7) * 4375.5); }
      float flow(float x) { float i = floor(x), f = fract(x); return mix(hash(i), hash(i + 1.), f * f * (3. - 2. * f)); }
      void main() {
        float body = pow(abs(dot(n, v)), 1.6);
        float left = pow(max(0., 1. - down), 1.5);
        float knots = .75 + .5 * pow(.5 + .5 * cos(down * 26.), 3.) * smoothstep(.2, .9, power);
        float torn = .7 + .5 * flow(down * 9. - clock * 17.);
        vec3 c = mix(vec3(.55, .85, 1.5), vec3(1.5, .5, .13), smoothstep(.04, .5 + hot * .3, down));
        gl_FragColor = vec4(c * body * left * knots * torn * (1.1 + hot * 1.8), 1.);
      }`,
    transparent: true, blending: AdditiveBlending, depthWrite: false, side: DoubleSide,
  });
}
const clamp = (value: number) => Math.min(1, Math.max(0, value));
const loose = new Vector3();
const jitter = (way: Vector3) => loose.copy(way).add({ x: (Math.random() - 0.5) * 0.7, y: (Math.random() - 0.5) * 0.5, z: (Math.random() - 0.5) * 0.7 });
const flameShape = (radius: number, length: number) => new ConeGeometry(radius, length, 24, 14, true).rotateX(Math.PI).translate(0, -length / 2, 0);

export function createJetpack(figure: Figure, wear: Texture) {
  const pack = new Group();
  // The wear picture makes some spots a little duller than others, as on anything that is really used.
  const shell = new MeshPhysicalMaterial({ color: "#dfe5f0", roughness: 0.6, roughnessMap: wear, clearcoat: 0.7, clearcoatRoughness: 0.22 });
  const dark = new MeshStandardMaterial({ color: "#2a3550", roughness: 0.75, roughnessMap: wear, metalness: 0.7 });
  const orange = new MeshStandardMaterial({ color: "#ff6b35", roughness: 0.4 });
  const light = new MeshBasicMaterial({ color: new Color("#7be9ff").multiplyScalar(1.7) });
  const add = (geometry: BufferGeometry, material: Material, x = 0, y = 0, z = 0, parent: Group = pack) => {
    const mesh = new Mesh(geometry, material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  };

  /* Straps around the body, so the pack is clearly worn and can be seen from the front too. */
  const belt = add(new TorusGeometry(bodyRadius(-0.36) + 0.02, 0.045, 10, 48), dark, 0, -0.36, 0);
  belt.rotation.x = Math.PI / 2;
  for (const side of [-1, 1]) {
    const strap = Array.from({ length: 9 }, (_, step) => {
      const y = -0.36 + (0.86 * step) / 8;
      const radius = bodyRadius(y) + 0.03;
      const angle = side * (0.98 - step * 0.03);
      return new Vector3(Math.sin(angle) * radius, y, Math.cos(angle) * radius);
    });
    add(new TubeGeometry(new CatmullRomCurve3(strap), 20, 0.05, 8), dark);
    add(new BoxGeometry(0.17, 0.13, 0.08), orange, strap[2].x, strap[2].y, strap[2].z + 0.02).rotation.y = side * 0.9;
  }

  /* The pack: a middle block with a light, and a tank on each side. */
  const back = new Group();
  back.position.set(0, 0.02, -0.92);
  back.rotation.x = 0.1;
  pack.add(back);
  add(new BoxGeometry(0.5, 0.78, 0.34), dark, 0, 0, 0.05, back);
  add(new BoxGeometry(0.3, 0.44, 0.08), shell, 0, 0.06, -0.14, back);
  const badge = add(new CylinderGeometry(0.09, 0.09, 0.05, 24), light, 0, 0.14, -0.19, back);
  badge.rotation.x = Math.PI / 2;
  for (const [index, y] of [-0.04, -0.11].entries()) add(new BoxGeometry(0.18 - index * 0.05, 0.03, 0.03), orange, 0, y, -0.185, back);

  const outer = flameShape(0.19, 1);
  const inner = flameShape(0.1, 0.66);
  const clock = { value: 0 };
  const push = { value: 0 };
  const fire = createPlasma(clock, push, 0);
  const core = createPlasma(clock, push, 1);
  const nozzles: Group[] = [];
  const wings: Array<{ wing: Group; tip: Group; side: number }> = [];
  const flames = [-1, 1].map((side) => {
    const tank = new Group();
    tank.position.set(side * 0.43, 0, -0.02);
    back.add(tank);
    add(new CapsuleGeometry(0.235, 0.62, 8, 28), shell, 0, 0.04, 0, tank);
    add(new SphereGeometry(0.238, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.42), orange, 0, 0.35, 0, tank);
    for (const y of [-0.16, 0.22]) add(new TorusGeometry(0.236, 0.024, 8, 32), dark, 0, y, 0, tank).rotation.x = Math.PI / 2;
    add(new BoxGeometry(0.05, 0.26, 0.03), light, 0, 0.03, -0.235, tank);
    add(new CylinderGeometry(0.12, 0.21, 0.24, 24), dark, 0, -0.58, 0, tank);
    add(new TorusGeometry(0.2, 0.025, 8, 28), orange, 0, -0.7, 0, tank).rotation.x = Math.PI / 2;
    // A wing on a hinge. Its outer half slides out of the inner one.
    const wing = new Group();
    wing.position.set(side * 0.2, 0.06, 0.02);
    tank.add(wing);
    add(new CylinderGeometry(0.06, 0.06, 0.3, 16), dark, 0, 0, 0, wing);
    add(plank([[0, 0.2], [0.78, 0.02], [0.78, -0.36], [0, -0.26]], side, 0.07), shell, 0, 0, 0, wing);
    add(plank([[0, 0.25], [0.78, 0.07], [0.78, -0.01], [0, 0.17]], side, 0.095), orange, 0, 0, 0, wing);
    add(plank([[0.14, -0.2], [0.66, -0.3], [0.66, -0.2], [0.14, -0.1]], side, 0.09), dark, 0, 0, 0, wing);
    const tip = new Group();
    wing.add(tip);
    add(plank([[0, -0.01], [0.72, -0.24], [0.82, -0.58], [0.62, -0.5], [0, -0.32]], side, 0.036), shell, 0, 0, 0, tip);
    add(plank([[0, 0.02], [0.72, -0.21], [0.75, -0.3], [0, -0.07]], side, 0.05), orange, 0, 0, 0, tip);
    add(new SphereGeometry(0.04, 12, 10), light, side * 0.76, -0.27, 0, tip);
    wings.push({ wing, tip, side });
    const nozzle = new Group();
    nozzle.position.y = -0.7;
    tank.add(nozzle);
    nozzles.push(nozzle);
    return [add(outer, fire, 0, 0, 0, nozzle), add(inner, core, 0, 0, 0, nozzle)];
  });
  figure.body.add(pack);

  /* A small laser on each shoulder, pointing forward. */
  const muzzles = [-1, 1].map((side) => {
    const gun = new Group();
    gun.position.set(side * 1.02, 0.5, -0.3);
    pack.add(gun);
    add(new BoxGeometry(0.5, 0.08, 0.12), dark, side * -0.24, -0.16, -0.2, gun).rotation.z = side * -0.35;
    add(new CapsuleGeometry(0.15, 0.4, 6, 20).rotateX(Math.PI / 2), shell, 0, 0, 0, gun);
    add(new TorusGeometry(0.152, 0.03, 8, 24), orange, 0, 0, -0.12, gun);
    add(new CylinderGeometry(0.075, 0.095, 0.34, 16).rotateX(Math.PI / 2), dark, 0, 0, 0.46, gun);
    add(new TorusGeometry(0.08, 0.025, 8, 20), light, 0, 0, 0.62, gun);
    return { gun, kick: 0 };
  });

  /* The back of the helmet, which is what the visitor sees most: a stripe, a panel with lights, and two vents. */
  const stripe = add(new TorusGeometry(0.985, 0.045, 10, 48, Math.PI * 0.86), orange, 0, 0, 0, figure.head);
  stripe.rotation.set(0, Math.PI / 2, 0);
  stripe.rotation.z = Math.PI * 0.13;
  const plate = new Group();
  plate.rotation.x = 0.12;
  figure.head.add(plate);
  add(new SphereGeometry(1, 40, 20, Math.PI * 1.29, Math.PI * 0.42, Math.PI * 0.44, Math.PI * 0.2), dark, 0, 0, 0, plate);
  for (const x of [-0.26, 0, 0.26]) add(new BoxGeometry(0.15, 0.06, 0.04), light, x, -0.12, -Math.sqrt(1 - x * x) + 0.01, plate).rotation.y = x;
  for (const y of [-0.26, -0.35]) add(new BoxGeometry(0.62, 0.03, 0.05), orange, 0, y, -0.95, plate);
  joinParts(pack, new Set<Object3D>([...nozzles, ...flames.flat(), ...muzzles.map(({ gun }) => gun), ...wings.flatMap(({ wing, tip }) => [wing, tip])]));
  figure.flame.visible = false; // the jetpack does the work now
  figure.ring.scale.setScalar(1.24); // room for the tanks

  /* Smoke stays behind in space, so it is not part of Nebo. */
  const smoke = createSmoke();
  const from = new Vector3();
  const past = nozzles.map(() => new Vector3());
  const speed = new Vector3();
  const place = new Vector3();
  let owed = 0;
  let time = 0;
  let open = 0; // the wings, from 0 (folded) to 1
  let burn = 0; // the engines, from 0 (floating) to 1
  const trickle = [0, 0]; // dark smoke still owed from each damaged booster while Nebo floats

  return {
    smoke: smoke.mesh,
    /** Fires one of the two lasers and gives back the point where its beam starts. */
    muzzle(side: 0 | 1, out: Vector3) {
      muzzles[side].kick = 1;
      return muzzles[side].gun.localToWorld(out.set(0, 0, 0.64));
    },
    /**
     * `power` runs from 0 (floating: small flames, wings folded, no smoke) to about 1.6 (full speed). `flight` is how Nebo moves.
     * `worn` is how many boosters are damaged (0 to 2): they burn weaker and smoke dark. At 3 both flames are out.
     */
    update(dt: number, power: number, flight: Vector3, calm: boolean, worn = 0) {
      time += dt;
      if (!calm) clock.value = time % 1000;
      push.value = power;
      const on = power > 0 ? 1 : 0;
      burn = calm ? on : burn + (on - burn) * (1 - Math.exp(-dt * (on ? 9 : 7)));
      open = calm ? on : clamp(open + (on ? dt / 0.38 : -dt / 0.6));
      const ease = open * open * (3 - 2 * open);
      for (const { wing, tip, side } of wings) {
        wing.rotation.z = side * (-1.32 + ease * 1.5);
        wing.rotation.y = side * (1 - ease) * -0.25;
        tip.position.x = side * (0.06 + 0.66 * clamp(ease * 1.7 - 0.7));
      }
      const flicker = calm ? 0 : Math.sin(time * 47) * 0.07 + Math.sin(time * 31) * 0.06;
      // Owner's rule: nearly out of life (worn 3), the flames are out and only a little charcoal smoke is left.
      const out = worn >= 3;
      flames.forEach(([long, short], index) => {
        long.visible = short.visible = !out;
        // A small steady flame while Nebo floats, and a long one in flight.
        // A damaged booster sputters with about half a flame.
        const weak = index < worn ? 0.55 + (calm ? 0 : Math.abs(Math.sin(time * 19 + index * 2)) * 0.15) : 1;
        const size = (0.34 + burn * (0.1 + power * 0.8) + (index ? flicker : -flicker) * (0.4 + burn * 0.6)) * weak;
        long.scale.set(0.8 + power * 0.25, size, 0.8 + power * 0.25);
        short.scale.set(0.9, size * 0.95, 0.9);
      });
      for (const item of muzzles) {
        item.kick = Math.max(0, item.kick - dt * 7);
        item.gun.position.z = -0.3 - (calm ? 0 : item.kick * 0.16);
      }
      nozzles.forEach((nozzle, index) => {
        nozzle.localToWorld(from.set(0, -0.25, 0));
        // Down and out of the nozzle, and still carried along a little.
        nozzle.localToWorld(speed.set(0, -1.25, 0)).sub(from).setLength(1.6 + power * 1.8).addScaledVector(flight, 0.22);
        if (!index) owed = calm || !on || past[0].distanceTo(from) > 4 ? 0 : owed + dt * (48 + power * 26);
        // Spread over the way since the last frame, so a fast flight leaves a trail and not a row of dots.
        for (let left = owed; left >= 1; left -= 1) {
          const part = Math.random();
          place.lerpVectors(from, past[index], part);
          if (out && Math.random() < 0.78) continue; // a thin trail, not a cloud
          smoke.add(place, out ? jitter(speed).multiplyScalar(0.6) : jitter(speed), out ? 0 : Math.min(1, power), part * dt, index < worn ? 0.9 : 0);
        }
        // While floating, a damaged booster still leaks a thin line of dark smoke.
        trickle[index] = index < worn && !on && !calm ? trickle[index] + dt * 12 : 0;
        for (; trickle[index] >= 1; trickle[index] -= 1) smoke.add(from, jitter(speed.set(0, 0.6, 0)).multiplyScalar(0.5), 0, 0, 0.9);
        past[index].copy(from);
      });
      owed %= 1;
      smoke.update(dt);
    },
    dispose: smoke.dispose,
  };
}
