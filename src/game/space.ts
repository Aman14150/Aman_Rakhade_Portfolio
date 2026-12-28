// What fills space: planets with air and clouds, rings, rocks, stars and streaks of dust.
import {
  AdditiveBlending, BackSide, BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Group, IcosahedronGeometry, InstancedMesh, LineBasicMaterial, LineSegments, type Material, Matrix4, Mesh,
  MeshStandardMaterial, Object3D, Points, Quaternion, RingGeometry, ShaderMaterial, SphereGeometry, type Texture, Vector3,
} from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { MAP, planets, type Planet } from "@/game/planets";
import { SUN, type PlanetSkin } from "@/game/surface";

const TURN = Math.PI * 2;
const RING_IN = 1.42;
const RING_OUT = 2.05;
/** The same tilt for a ring and for the rocks that travel in it. */
const RING_TILT = [1.3, 0.22, 0] as const;

/** Moves the clouds of every planet at once. */
export type Wind = { value: number };

/** A planet: worn ground or stirred gas, clouds that drift and throw shade, and a thin bright line of air. */
export function createPlanet(planet: Planet, skin: PlanetSkin, clouds: Texture, wind: Wind, small: boolean) {
  const { radius, colors, bands } = planet;
  const group = new Group();
  const cover = bands > 0.6 || bands < 0.1 ? 0 : 0.92;
  const airy = bands < 0.1 ? 0.25 : 1;
  const ground = new MeshStandardMaterial({ map: skin.map, normalMap: skin.normalMap, metalness: 0, envMapIntensity: 0.5 });
  ground.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { clouds: { value: clouds }, wind, cover: { value: cover }, air: { value: new Color(colors[1]).lerp(new Color(colors[0]), 0.4).multiplyScalar(airy) }, start: { value: planet.x * 0.013 } });
    shader.fragmentShader = shader.fragmentShader
      .replace("void main() {", "uniform sampler2D clouds; uniform float wind, cover, start; uniform vec3 air;\nvoid main() {")
      .replace("#include <map_fragment>", `#include <map_fragment>
        float rough = sampledDiffuseColor.a;
        diffuseColor.a = 1.;
        vec2 blown = vMapUv + vec2(wind + start, 0.);
        float over = texture2D(clouds, blown).r * cover;
        float shade = texture2D(clouds, blown + vec2(.008, .008)).r * cover;
        diffuseColor.rgb = mix(diffuseColor.rgb * (1. - shade * .5), diffuse * vec3(.92, .95, 1.), over);`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = mix(rough, .95, over);")
      .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n normal = normalize(mix(normal, nonPerturbedNormal, over * .8));")
      .replace("#include <opaque_fragment>", `
        float edge = 1. - max(0., dot(nonPerturbedNormal, normalize(vViewPosition)));
        float day = smoothstep(-.3, .5, dot(nonPerturbedNormal, directionalLights[0].direction));
        outgoingLight = mix(outgoingLight, air * diffuse * day, .05 + .7 * pow(edge, 3.2));
        #include <opaque_fragment>`);
  };
  const ball = new Mesh(new SphereGeometry(radius, small ? 48 : 72, small ? 32 : 48), ground);
  ball.rotation.z = 0.2;
  group.add(ball);

  const air = new Mesh(new SphereGeometry(radius * 1.07, 48, 32), new ShaderMaterial({
    uniforms: { tint: { value: new Color(colors[1]).lerp(new Color(colors[0]), 0.45) }, sun: { value: SUN }, power: { value: airy } },
    vertexShader: "varying vec3 n, w, v; void main() { vec4 p = modelViewMatrix * vec4(position, 1.); n = normalize(normalMatrix * normal); w = normalize(mat3(modelMatrix) * normal); v = normalize(-p.xyz); gl_Position = projectionMatrix * p; }",
    // The light turns warm where day becomes night.
    fragmentShader: "uniform vec3 tint, sun; uniform float power; varying vec3 n, w, v; void main() { float edge = pow(clamp(dot(n, -v) * 2.6, 0., 1.), 2.4); float day = smoothstep(-.45, .5, dot(w, sun)); vec3 c = mix(vec3(1., .42, .16), tint, smoothstep(.1, .8, day)); gl_FragColor = vec4(c * day * edge * power * 1.15, 1.); }",
    side: BackSide, transparent: true, blending: AdditiveBlending, depthWrite: false,
  }));
  group.add(air);

  if (planet.ring) {
    const ring = new Mesh(new RingGeometry(radius * RING_IN, radius * RING_OUT, small ? 80 : 128), new ShaderMaterial({
      uniforms: { tint: { value: new Color(planet.ring) }, sun: { value: SUN }, middle: { value: new Vector3(planet.x, planet.y + 1.2, planet.z) }, radius: { value: radius } },
      vertexShader: "varying vec3 at; varying float r; uniform float radius; void main() { r = length(position.xy) / radius; vec4 p = modelMatrix * vec4(position, 1.); at = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }",
      fragmentShader: `varying vec3 at; varying float r; uniform vec3 tint, sun, middle; uniform float radius;
        float line(float x) { float i = floor(x), f = fract(x); vec2 h = fract(sin(vec2(i, i + 1.) * 91.7) * 4375.5); return mix(h.x, h.y, f * f * (3. - 2. * f)); }
        void main() {
          float part = (r - ${RING_IN.toFixed(2)}) / ${(RING_OUT - RING_IN).toFixed(2)};
          float bands = line(part * 14.) * .55 + line(part * 47. + 9.) * .3 + line(part * 130.) * .15;
          float gap = smoothstep(.0, .03, abs(part - .62) - .02);
          float ends = smoothstep(0., .06, part) * (1. - smoothstep(.9, 1., part));
          vec3 p = at - middle; float along = dot(p, sun);
          float shade = along < 0. ? smoothstep(radius * .97, radius * 1.05, length(p - sun * along)) : 1.;
          float far = 1. - smoothstep(95., 260., distance(cameraPosition, at));
          gl_FragColor = vec4(mix(tint * .55, tint, bands) * (.12 + .88 * shade), smoothstep(.12, .75, bands) * gap * ends * .78 * far);
        }`,
      side: DoubleSide, transparent: true, depthWrite: false,
    }));
    ring.rotation.set(...RING_TILT);
    group.add(ring);
  }
  return { group, ball };
}

/* ---------- Rocks ---------- */

let seed = 5;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/** A lump with dents. The dents are pushed into the shape itself, so the outline is uneven too. */
export function rockShape(detail: number) {
  const shape = mergeVertices(new IcosahedronGeometry(1, detail).deleteAttribute("uv").deleteAttribute("normal"));
  const flat: number[] = [];
  const places = shape.getAttribute("position");
  const hits = Array.from({ length: 9 }, () => ({ at: new Vector3().randomDirection().set(random() - 0.5, random() - 0.5, random() - 0.5).normalize(), size: 0.25 + random() * 0.45 }));
  const stretch = new Vector3(0.75 + random() * 0.5, 0.65 + random() * 0.4, 0.8 + random() * 0.5);
  const waves = Array.from({ length: 5 }, () => new Vector3(random() - 0.5, random() - 0.5, random() - 0.5).multiplyScalar(9));
  const colors: number[] = [];
  const point = new Vector3();
  for (let index = 0; index < places.count; index += 1) {
    point.fromBufferAttribute(places, index);
    flat.push(Math.atan2(point.z, point.x) / TURN + 0.5, point.y * 0.5 + 0.5);
    let high = 1 + waves.reduce((sum, wave, at) => sum + Math.sin(point.dot(wave) + at) * 0.05, 0);
    for (const { at, size } of hits) {
      const near = point.distanceTo(at) / size;
      if (near < 1.25) high += near < 1 ? (near * near - 1) * size * 0.34 : (1.25 - near) * size * 0.3;
    }
    const shade = Math.min(1.15, Math.max(0.35, high * high * 0.95));
    colors.push(shade, shade * 0.97, shade * 0.93);
    point.multiplyScalar(high).multiply(stretch);
    places.setXYZ(index, point.x, point.y, point.z);
  }
  shape.setAttribute("color", new Float32BufferAttribute(colors, 3));
  shape.setAttribute("uv", new Float32BufferAttribute(flat, 2));
  shape.computeVertexNormals();
  return shape;
}

/** Hundreds of rocks, drawn in a handful of steps: a wide belt around the map, and small ones in the rings of planets. */
export function createRocks(small: boolean, grit: Texture) {
  const group = new Group();
  const stone = new MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0.05, envMapIntensity: 0.5, normalMap: grit });
  const shapes = [0, 1, 2].map(() => rockShape(small ? 3 : 5));
  const tones = ["#776b64", "#5c6274", "#806857", "#67647a"].map((tone) => new Color(tone));
  const place = new Object3D();
  const fill = (rocks: InstancedMesh, put: (at: Object3D, index: number) => void) => {
    for (let index = 0; index < rocks.count; index += 1) {
      place.rotation.set(random() * TURN, random() * TURN, random() * TURN);
      put(place, index);
      place.updateMatrix();
      rocks.setMatrixAt(index, place.matrix);
      rocks.setColorAt(index, tones[Math.floor(random() * tones.length)]);
    }
    rocks.computeBoundingSphere();
    return rocks;
  };
  /** Turns slowly around the middle of the map. */
  const belt = new Group();
  belt.position.set(MAP.x, 0, MAP.z);
  for (const shape of shapes) {
    belt.add(fill(new InstancedMesh(shape, stone, small ? 30 : 58), (at, index) => {
      const angle = random() * TURN;
      // Most are outside the map; the others float well below or above where Nebo flies.
      const outside = index % 4 > 0;
      const out = outside ? MAP.radius + 14 + random() * 60 : Math.sqrt(random()) * MAP.radius;
      at.position.set(Math.sin(angle) * out, outside ? (random() - 0.5) * 34 : random() < 0.8 ? -15 - random() * 24 : 26 + random() * 16, Math.cos(angle) * out);
      at.scale.setScalar(0.5 + random() ** 3 * (outside ? 6 : 3.2));
    }));
  }
  group.add(belt);
  const pebbles = rockShape(1);
  const circles = planets.filter((planet) => planet.ring).map(({ x, y, z, radius }) => {
    const tilt = new Group();
    tilt.position.set(x, y + 1.2, z);
    tilt.rotation.set(...RING_TILT);
    const rocks = fill(new InstancedMesh(pebbles, stone, small ? 60 : 170), (at) => {
      const angle = random() * TURN;
      const out = radius * (RING_IN + 0.04 + random() * (RING_OUT - RING_IN - 0.08));
      at.position.set(Math.cos(angle) * out, Math.sin(angle) * out, (random() - 0.5) * 0.25);
      at.scale.setScalar(0.03 + random() ** 3 * 0.13);
    });
    tilt.add(rocks);
    group.add(tilt);
    return rocks;
  });
  return {
    group,
    update(dt: number) {
      belt.rotation.y += dt * 0.003;
      for (const rocks of circles) rocks.rotation.z += dt * 0.02;
    },
    dispose() {
      for (const shape of [...shapes, pebbles]) shape.dispose();
      stone.dispose();
      belt.children.forEach((item) => (item as InstancedMesh).dispose());
      for (const rocks of circles) rocks.dispose();
    },
  };
}

/* ---------- Soft lights and stars ---------- */

/** Many glowing dots in one draw. `scale` shrinks or hides a single one. */
export function createGlows(dots: Array<{ x: number; y: number; z: number; color: string; size: number }>, strength: number) {
  const shape = new BufferGeometry();
  const places = new Float32BufferAttribute(dots.flatMap(({ x, y, z }) => [x, y, z]), 3);
  const sizes = new Float32BufferAttribute(dots.map(({ size }) => size), 1);
  shape.setAttribute("position", places);
  shape.setAttribute("tint", new Float32BufferAttribute(dots.flatMap(({ color }) => new Color(color).toArray()), 3));
  shape.setAttribute("size", sizes);
  const view = { value: 1 };
  const glow = new Points(shape, new ShaderMaterial({
    uniforms: { view, strength: { value: strength } },
    vertexShader: "attribute vec3 tint; attribute float size; uniform float view; varying vec3 c; void main() { vec4 p = modelViewMatrix * vec4(position, 1.); c = tint * (1. - smoothstep(95., 260., -p.z)); gl_Position = projectionMatrix * p; gl_PointSize = min(size * view * projectionMatrix[1][1] / max(.1, -p.z), 900.); }",
    fragmentShader: "varying vec3 c; uniform float strength; void main() { float d = length(gl_PointCoord - .5) * 2.; float soft = max(0., 1. - d); gl_FragColor = vec4(c * (soft * soft * .35 + pow(soft, 6.) * .9) * strength, 1.); }",
    transparent: true, blending: AdditiveBlending, depthWrite: false,
  }));
  glow.frustumCulled = false;
  return {
    glow,
    /** Height of the picture in real pixels, so the dots keep their size in the world. */
    resize(height: number) { view.value = height / 2; },
    set(index: number, y: number, size: number) {
      places.setY(index, y);
      sizes.setX(index, size);
      places.needsUpdate = sizes.needsUpdate = true;
    },
  };
}

/** Sharp little stars in front of the painted sky. The brightest ones twinkle. */
export function createStars(count: number) {
  const places: number[] = [];
  const tints: number[] = [];
  const sizes: number[] = [];
  const tones = ["#b9cdf2", "#ffffff", "#ffd9bd", "#9fc0ff"].map((tone) => new Color(tone));
  for (let index = 0; index < count; index += 1) {
    const around = random() * TURN;
    const up = random() * 1.9 - 0.95;
    const flat = Math.sqrt(1 - up * up);
    places.push(Math.cos(around) * flat * 420, up * 420, Math.sin(around) * flat * 420);
    const bright = random() ** 7;
    tints.push(...tones[Math.floor(random() * 4)].clone().multiplyScalar(0.35 + bright * 3.4).toArray());
    sizes.push(1.6 + bright * 4.6);
  }
  const shape = new BufferGeometry();
  shape.setAttribute("position", new Float32BufferAttribute(places, 3));
  shape.setAttribute("tint", new Float32BufferAttribute(tints, 3));
  shape.setAttribute("size", new Float32BufferAttribute(sizes, 1));
  const clock = { value: 0 };
  const sharp = { value: 1 };
  const stars = new Points(shape, new ShaderMaterial({
    uniforms: { clock, sharp },
    vertexShader: "attribute vec3 tint; attribute float size; uniform float clock, sharp; varying vec3 c; void main() { c = tint * (1. + .3 * sin(clock * 2.1 + position.x * 3.7) * step(3., size)); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_PointSize = size * sharp; }",
    fragmentShader: "varying vec3 c; void main() { float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(c * pow(max(0., 1. - d), 1.6), 1.); }",
    transparent: true, blending: AdditiveBlending, depthWrite: false,
  }));
  stars.frustumCulled = false;
  return { stars, clock, sharp };
}

/** Dust close by. It turns into streaks at speed, so fast feels fast while everything else stays sharp. */
export function createStreaks(count: number, box: number) {
  const home = Array.from({ length: count * 3 }, () => random() * box);
  const shape = new BufferGeometry();
  const places = new Float32BufferAttribute(new Float32Array(count * 6), 3);
  shape.setAttribute("position", places);
  shape.setAttribute("color", new Float32BufferAttribute(Array.from({ length: count }, () => [0.55, 0.72, 1, 0, 0, 0]).flat(), 3));
  const lines = new LineSegments(shape, new LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.6, blending: AdditiveBlending, depthWrite: false }));
  lines.frustumCulled = false;
  const wrap = (value: number) => value - Math.floor(value / box + 0.5) * box;
  return {
    lines,
    update(middle: Vector3, velocity: Vector3) {
      for (let index = 0; index < count; index += 1) {
        const x = middle.x + wrap(home[index * 3] - middle.x);
        const y = middle.y + wrap(home[index * 3 + 1] - middle.y) * 0.4;
        const z = middle.z + wrap(home[index * 3 + 2] - middle.z);
        places.setXYZ(index * 2, x, y, z);
        places.setXYZ(index * 2 + 1, x - velocity.x * 0.045 - 0.03, y + 0.03, z - velocity.z * 0.045);
      }
      places.needsUpdate = true;
    },
  };
}

/* ---------- Many of the same thing, each with its own colour that glows ---------- */

/** Skill crystals. One draw for all of them. */
export function createCrystals(shape: BufferGeometry, colors: string[]) {
  const glass = new MeshStandardMaterial({ roughness: 0.12, metalness: 0.1, flatShading: true });
  glass.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace("#include <emissivemap_fragment>", "totalEmissiveRadiance = vColor.rgb * (.16 + 1.5 * pow(1. - max(0., dot(normal, normalize(vViewPosition))), 1.6));");
  };
  const mesh = new InstancedMesh(shape, glass as Material, colors.length);
  colors.forEach((color, index) => mesh.setColorAt(index, new Color(color)));
  mesh.frustumCulled = false;
  const matrix = new Matrix4();
  const turn = new Quaternion();
  const size = new Vector3();
  return {
    mesh,
    set(index: number, item: Object3D, scale: number) {
      mesh.setMatrixAt(index, matrix.compose(item.position, turn.setFromEuler(item.rotation), size.setScalar(Math.max(0.0001, scale))));
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
