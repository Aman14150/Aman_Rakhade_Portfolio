// The white smoke behind the jetpack: soft puffs that blur into one cloud, lit by the sun from one side. They grow, slow down and fade.
import {
  BufferAttribute, DataTexture, InstancedBufferAttribute, InstancedBufferGeometry, LinearFilter, LinearMipmapLinearFilter, Mesh, RGBAFormat, ShaderMaterial, UnsignedByteType, Vector3,
} from "three";
import { SUN } from "@/game/surface";

const PUFFS = 300;
const SMOKE_S = 1.6;

/** One puff: thick in the middle, fading to nothing, with soft wisps in it. No outline, so many of them blur into one cloud. */
function paintPuff(size = 128) {
  const grid = 16;
  const numbers = new Float32Array(grid * grid);
  for (let index = 0, seed = 41; index < numbers.length; index += 1) numbers[index] = (seed = (seed * 16807) % 2147483647) / 2147483647;
  const noise = (x: number, y: number) => {
    const [left, top] = [Math.floor(x), Math.floor(y)];
    const [u, v] = [x - left, y - top].map((part) => part * part * (3 - 2 * part));
    const at = (across: number, down: number) => numbers[(((top + down) % grid) + grid) % grid * grid + (((left + across) % grid) + grid) % grid];
    return (at(0, 0) * (1 - u) + at(1, 0) * u) * (1 - v) + (at(0, 1) * (1 - u) + at(1, 1) * u) * v;
  };
  const wisps = (u: number, v: number) => noise(u * 2.2 + 9, v * 2.2 + 9) * 0.5 + noise(u * 4.6 + 3, v * 4.6 + 7) * 0.3 + noise(u * 9 + 5, v * 9 + 1) * 0.2;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const [u, v] = [((x + 0.5) / size) * 2 - 1, ((y + 0.5) / size) * 2 - 1];
      const middle = wisps(u, v);
      const lean = [u * 0.6 - (wisps(u + 0.08, v) - middle) * 2.4, v * 0.6 - (wisps(u, v + 0.08) - middle) * 2.4];
      const round = Math.max(0, 1 - u * u - v * v);
      const place = (y * size + x) * 4;
      data[place] = Math.min(255, Math.max(0, lean[0] * 127 + 128));
      data[place + 1] = Math.min(255, Math.max(0, lean[1] * 127 + 128));
      data[place + 3] = round ** 1.7 * Math.min(1, Math.max(0, (middle - 0.2) * 1.9)) * 255;
    }
  }
  const picture = new DataTexture(data, size, size, RGBAFormat, UnsignedByteType);
  Object.assign(picture, { magFilter: LinearFilter, minFilter: LinearMipmapLinearFilter, generateMipmaps: true, needsUpdate: true });
  return picture;
}

export function createSmoke() {
  const puff = paintPuff();
  const shape = new InstancedBufferGeometry();
  shape.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
  shape.setIndex([0, 1, 2, 0, 2, 3]);
  shape.instanceCount = PUFFS;
  const places = new InstancedBufferAttribute(new Float32Array(PUFFS * 3), 3);
  /** Age from 0 to 1, size, turn, and how hot it was when it left the nozzle. */
  const facts = new InstancedBufferAttribute(new Float32Array(PUFFS * 4).fill(1), 4);
  /** How sooty a puff is: 0 is white smoke, 1 the dark smoke of a damaged booster. */
  const soot = new InstancedBufferAttribute(new Float32Array(PUFFS), 1);
  shape.setAttribute("place", places);
  shape.setAttribute("soot", soot);
  shape.setAttribute("facts", facts);
  const material = new ShaderMaterial({
    uniforms: { puff: { value: puff }, sun: { value: SUN } },
    vertexShader: `attribute vec3 place; attribute vec4 facts; attribute float soot; uniform vec3 sun; varying vec2 at, lean; varying vec3 light; varying float age, close, heat, dark;
      void main() {
        age = facts.x; heat = facts.w; dark = soot;
        vec4 p = viewMatrix * vec4(place, 1.);
        float turn = facts.z + age * (fract(facts.z * 7.) - .5) * 1.6, c = cos(turn), s = sin(turn);
        vec2 corner = mat2(c, s, -s, c) * position.xy;
        at = position.xy * .5 + .5; lean = vec2(c, s);
        light = normalize((viewMatrix * vec4(sun, 0.)).xyz);
        close = smoothstep(2., 5.5, -p.z); // never a white wall in front of the camera
        p.xy += corner * facts.y;
        gl_Position = age < 1. && close > 0. ? projectionMatrix * p : vec4(2., 2., 2., 1.);
      }`,
    fragmentShader: `uniform sampler2D puff; varying vec2 at, lean; varying vec3 light; varying float age, close, heat, dark;
      void main() {
        vec4 t = texture2D(puff, at);
        vec2 n = mat2(lean.x, lean.y, -lean.y, lean.x) * (t.rg * 2. - 1.);
        vec3 surface = normalize(vec3(n, .75));
        float lit = smoothstep(-.35, 1., dot(surface, light));
        vec3 color = mix(vec3(.13, .15, .21), vec3(.7, .69, .67), lit);
        color += vec3(.5, .62, .95) * heat * (1. - dark) * pow(1. - age, 14.);
        color = mix(color, vec3(.13, .12, .12) + vec3(.26, .24, .22) * lit, dark); // soot: charcoal, still seen against black space
        float a = t.a * smoothstep(0., .04, age) * pow(1. - age, 1.7) * (.36 + dark * .22) * close;
        if (a < .004) discard;
        gl_FragColor = vec4(color, a);
      }`,
    transparent: true, depthWrite: false,
  });
  const mesh = new Mesh(shape, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  const speeds = Array.from({ length: PUFFS }, () => new Vector3());
  const sizes = new Float32Array(PUFFS);
  let turn = 0;

  return {
    mesh,
    /** One new puff that has already been out for `late` seconds. */
    add(at: Vector3, speed: Vector3, power: number, late: number, sooty = 0) {
      const index = (turn = (turn + 1) % PUFFS);
      speeds[index].copy(speed);
      places.setXYZ(index, at.x + speed.x * late, at.y + speed.y * late, at.z + speed.z * late);
      sizes[index] = 0.85 + Math.random() * 0.4;
      facts.setXYZW(index, late / SMOKE_S, 0.1, Math.random() * 6.28, power);
      soot.setX(index, sooty);
      soot.needsUpdate = true;
    },
    update(dt: number) {
      const slow = Math.exp(-dt * 2.4);
      for (let index = 0; index < PUFFS; index += 1) {
        const age = facts.getX(index) + dt / SMOKE_S;
        if (age >= 1) {
          facts.setX(index, 1);
          continue;
        }
        const speed = speeds[index].multiplyScalar(slow);
        places.setXYZ(index, places.getX(index) + speed.x * dt, places.getY(index) + speed.y * dt, places.getZ(index) + speed.z * dt);
        facts.setX(index, age);
        facts.setY(index, sizes[index] * (0.2 + 1.15 * age ** 0.7));
      }
      places.needsUpdate = true;
      facts.needsUpdate = true;
    },
    dispose() { puff.dispose(); },
  };
}
