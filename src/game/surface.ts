// Planets, clouds and the sky, painted once by the graphics chip while the game loads. Nothing is downloaded.
import {
  BackSide, Color, CubeCamera, Data3DTexture, LinearFilter, LinearMipmapLinearFilter, Mesh, MeshBasicMaterial, NearestFilter, OrthographicCamera, PlaneGeometry, RepeatWrapping, RGBAFormat, Scene, ShaderMaterial, SphereGeometry,
  SRGBColorSpace, type Texture, Vector3, WebGLCubeRenderTarget, type WebGLRenderer, WebGLRenderTarget,
} from "three";
import type { Planet } from "@/game/planets";

/** Where the sunlight comes from. The sky, the planets' air and the lamps all agree on it. */
export const SUN = new Vector3(0.74, 0.5, 0.45).normalize();

/** Side of the block of random numbers that all patterns are made from. */
const LUMPS = 32;

/*
 * Looking numbers up in a small 3D picture instead of calculating them keeps these programs short.
 * Long ones can take a Windows browser half a minute to prepare.
 */
const noise = /* glsl */ `
  uniform sampler3D lumps;
  vec4 lump(vec3 p) { vec3 i = floor(p), f = fract(p); return textureLod(lumps, (i + f * f * (3. - 2. * f) + .5) / ${LUMPS}., 0.); }
  const mat3 turn = mat3(0., .8, .6, -.8, .36, -.48, -.6, -.48, .64);
  // Four different clouds at once.
  vec4 clouds(vec3 p, int layers) {
    vec4 sum = vec4(0.); float power = .5;
    for (int i = 0; i < layers; i++) { sum += power * lump(p); power *= .5; p = turn * p * 2.03 + 1.7; }
    return sum;
  }
  float cloud(vec3 p, int layers) { return clouds(p, layers).x; }
`;

const pack = "vec4 pack(float h, float grain) { float x = clamp(h * .5 + .25, 0., .9999) * 255.; return vec4(floor(x) / 255., fract(x), grain, 1.); }";
const onBall = /* glsl */ `
  float around = at.x * 6.2831853, down = (1. - at.y) * 3.1415927;
  vec3 p = vec3(-cos(around) * sin(down), cos(down), sin(around) * sin(down));
`;

/** Rocky ground: seas, hills that rain has worn, and craters where there is no air to stop a rock. */
const landPaint = /* glsl */ `
  varying vec2 at; uniform float bands, seed; ${noise} ${pack}
  // Steep ground keeps less detail, so slopes wash smooth and valleys run between ridges, as rain and rivers leave them.
  float worn(vec3 p) {
    float sum = 0., power = .5; vec3 slope = vec3(0.); const vec2 e = vec2(.04, 0.);
    for (int i = 0; i < 7; i++) {
      float n = lump(p).x;
      slope += (vec3(lump(p + e.xyy).x, lump(p + e.yxy).x, lump(p + e.yyx).x) - n) / e.x * .8;
      sum += power * n / (1. + dot(slope, slope)); power *= .5; p = turn * p * 2.03 + 1.7;
    }
    return sum;
  }
  float craters(vec3 p) {
    vec3 i = floor(p), f = fract(p); float sum = 0.;
    for (int k = 0; k < 27; k++) {
      vec3 c = vec3(k % 3, (k / 3) % 3, k / 9) - 1.;
      vec4 o = texelFetch(lumps, ivec3(mod(i + c, ${LUMPS}.)), 0);
      float d = length(c + o.xyz - f) / (.18 + .3 * o.w);
      sum += (1. - smoothstep(.75, 1., d)) * -.5 + exp(-(d - 1.) * (d - 1.) * 25.) * .35;
    }
    return sum;
  }
  void main() {
    ${onBall}
    vec3 q = p * 1.7 + seed * 3.7;
    float base = cloud(q + (cloud(q * 1.3 + 4., 3) - .5) * 1.4, 5);
    float h = base * .95 + (worn(q * 2.4) - .2) * .6 * smoothstep(.36, .55, base);
    if (bands < .1) for (float size = 3.2; size < 8.; size *= 2.3) h += craters(p * size + seed) * .34 / size;
    gl_FragColor = pack(h, cloud(p * 22. + seed, 4));
  }
`;

/** Gas: stripes that the wind has stirred, and one big storm. */
const gasPaint = /* glsl */ `
  varying vec2 at; uniform float bands, seed; ${noise} ${pack}
  void main() {
    ${onBall}
    vec3 q = vec3(p.x, p.y * 2.6, p.z) * 1.6 + seed;
    float stir = cloud(q * 1.6 + clouds(q * 2.5, 4).xyz * 1.6, 7);
    float y = p.y + (stir - .5) * .16;
    float lines = cloud(vec3(seed * 5., y * 7.5, 1.), 4) * .75 + cloud(vec3(p.x * 2., y * 26., p.z * 2.) + seed, 5) * .3;
    vec3 eye = normalize(vec3(sin(seed * 2.3), -.32, cos(seed * 2.3)));
    vec3 off = p - eye; off.y *= 1.9; float d = length(off);
    float swirl = cloud(vec3(off.x * 9. + sin(d * 30.), d * 13., off.z * 9.) + seed, 4);
    gl_FragColor = pack(mix(lines + (stir - .5) * .3, .28 + swirl * .62, (1. - smoothstep(.2, .36, d)) * .85), .5);
  }
`;

/** Turns heights into colours, or into the way the ground leans. */
const planetPaint = /* glsl */ `
  varying vec2 at; uniform sampler2D ground; uniform vec3 mid, pale, deep; uniform float bands; uniform bool bumps;
  vec2 look(ivec2 to) {
    ivec2 size = textureSize(ground, 0);
    vec4 t = texelFetch(ground, ivec2((to.x + size.x) % size.x, clamp(to.y, 0, size.y - 1)), 0);
    return vec2(((t.r * 255. + t.g) / 255. - .25) * 2., t.b);
  }
  void main() {
    ivec2 here = ivec2(gl_FragCoord.xy);
    float down = (1. - at.y) * 3.1415927, up = abs(cos(down));
    vec2 now = look(here); float h = now.x, grain = now.y;
    float tall = float(textureSize(ground, 0).y) / 3.1415927;
    vec2 slope = vec2(look(here + ivec2(1, 0)).x - look(here - ivec2(1, 0)).x, look(here + ivec2(0, 1)).x - look(here - ivec2(0, 1)).x) * .5 * tall;
    slope.x /= max(.06, sin(down));
    bool gas = bands > .6;
    float wet = gas || bands < .1 ? 0. : 1. - smoothstep(.415, .43, h);
    if (bumps) {
      gl_FragColor = vec4(normalize(vec3(-slope * (gas ? .05 : .2) * (1. - wet), 1.)) * .5 + .5, 1.);
      return;
    }
    vec3 color; float rough;
    if (gas) {
      color = mix(mix(deep, mid, smoothstep(.2, .48, h)), pale, smoothstep(.48, .82, h));
      rough = .78;
    } else {
      color = mix(mix(deep, mid, .35 + grain * .5), mid, smoothstep(.42, .5, h));
      color = mix(color, pale, smoothstep(.52, .72, h) * .8);
      color = mix(color, deep * .8, smoothstep(.7, 2.6, length(slope)) * .55);
      color *= .8 + grain * .42;
      float ice = smoothstep(.8, .9, up + (grain - .5) * .22);
      color = mix(color, mix(pale, vec3(1.), .5), ice * (bands < .1 ? .35 : .85));
      color = mix(color, mix(deep * .55, deep, smoothstep(.2, .43, h)), wet * (1. - ice));
      rough = mix(.92, .3, wet * (1. - ice));
    }
    gl_FragColor = vec4(color, rough);
  }
`;

const cloudPaint = /* glsl */ `
  varying vec2 at; ${noise}
  void main() {
    ${onBall}
    p *= vec3(2.1, 3.6, 2.1);
    vec3 blown = p + (clouds(p * 1.1 + 3., 4).xyz - .5) * 2.;
    gl_FragColor = vec4(vec3(smoothstep(.47, .74, cloud(blown * 1.4, 7))), 1.);
  }
`;

/** Pits and grit, as the way the surface leans. */
const stonePaint = /* glsl */ `
  varying vec2 at; ${noise}
  float high(vec2 u) { vec3 q = vec3(cos(u.x * 6.2831853), sin(u.x * 6.2831853), u.y * 5.) * 2.4; float a = cloud(q * 1.6, 7); return a + (1. - smoothstep(.5, .62, cloud(q * 3.1 + 9., 3))) * .22; }
  void main() { const vec2 e = vec2(.0025, 0.); vec2 lean = vec2(high(at + e) - high(at - e), high(at + e.yx) - high(at - e.yx)) / (2. * e.x); gl_FragColor = vec4(normalize(vec3(-lean * .17, 1.)) * .5 + .5, 1.); }
`;

const skyPaint = /* glsl */ `
  varying vec3 way; uniform vec3 sun; uniform float boost; ${noise}
  void main() {
    vec3 d = normalize(way);
    vec3 q = d * 1.7 + 5.;
    vec3 pull = clouds(q, 4).xyz - .5;
    float gasA = cloud(q * 1.5 + pull * 2.6, 7);
    float gasB = cloud(q * 1.1 + pull.zxy * 3.2 + 21., 7);
    // Dark lanes of dust in front of the glowing gas give it depth.
    float lanes = 1. - smoothstep(.0, .1, abs(cloud(q * 2.2 + pull.yzx * 2.4 + 40., 6) - .47));
    vec3 color = vec3(.0014, .0024, .0068);
    color += vec3(.075, .026, .2) * pow(smoothstep(.42, .86, gasA), 1.5);
    color += vec3(.012, .1, .15) * pow(smoothstep(.45, .88, gasB), 1.5);
    color += vec3(.26, .075, .03) * pow(smoothstep(.56, .9, gasA * .6 + gasB * .5), 2.);
    // A band of far stars all the way round.
    float band = exp(-pow(dot(d, normalize(vec3(.42, .78, .3))) * 3.4, 2.));
    color += vec3(.02, .026, .062) * band * (.2 + 1.3 * pow(cloud(d * 7. + pull, 6) * 1.6, 2.));
    color *= 1. - lanes * .7;
    // Two spiral galaxies.
    for (int i = 0; i < 2; i++) {
      vec3 g = i == 0 ? normalize(vec3(-.42, .3, -.86)) : normalize(vec3(.86, .22, .5));
      float size = i == 0 ? .17 : .1;
      if (dot(d, g) < .5) continue;
      vec3 side = normalize(cross(g, vec3(.3, 1., .1))), up = cross(side, g);
      vec2 s = vec2(dot(d, side), dot(d, up) * 2.1 + dot(d, side) * .5) / size;
      float r = length(s), arms = .5 + .5 * cos(2. * (atan(s.y, s.x) - log(r + .04) * 2.6));
      float dust = cloud(vec3(s * 5., 3.), 5);
      color += (vec3(.5, .34, .2) * exp(-r * 6.) * 1.5 + mix(vec3(.2, .24, .45), vec3(.4, .2, .3), dust) * pow(arms, 2.) * exp(-r * 2.6) * dust * 1.1) * (1. - smoothstep(.5, 1.3, r));
    }
    float near = max(0., dot(d, sun));
    color += vec3(1., .82, .62) * (pow(near, 900.) * 4. + pow(near, 60.) * .14 + pow(near, 9.) * .035);
    color *= boost;
    gl_FragColor = vec4(color + (fract(sin(dot(d, vec3(913.7, 417.3, 271.9))) * 43758.5) - .5) * .0012, 1.);
  }
`;

export type PlanetSkin = { map: Texture; normalMap: Texture };

export function createPainter(renderer: WebGLRenderer, small: boolean) {
  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const sheet = new Mesh(new PlaneGeometry(2, 2));
  sheet.frustumCulled = false;
  scene.add(sheet);
  const kept: Array<{ dispose: () => void }> = [];
  const width = small ? 512 : 1024;
  const vertexShader = "varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0., 1.); }";
  const flat = { vertexShader, depthTest: false, depthWrite: false };
  const numbers = new Uint8Array(LUMPS ** 3 * 4);
  for (let index = 0, seed = 77; index < numbers.length; index += 1) numbers[index] = (seed = (seed * 16807) % 2147483647) >> 7;
  const block = new Data3DTexture(numbers, LUMPS, LUMPS, LUMPS);
  Object.assign(block, { format: RGBAFormat, minFilter: LinearFilter, magFilter: LinearFilter, wrapS: RepeatWrapping, wrapT: RepeatWrapping, wrapR: RepeatWrapping, needsUpdate: true });
  kept.push(block);
  const lumps = { value: block };
  const heights = new WebGLRenderTarget(width, width / 2, { depthBuffer: false, minFilter: NearestFilter, magFilter: NearestFilter });
  const shape = { lumps, bands: { value: 0 }, seed: { value: 0 } };
  const land = new ShaderMaterial({ ...flat, fragmentShader: landPaint, uniforms: shape });
  const gas = new ShaderMaterial({ ...flat, fragmentShader: gasPaint, uniforms: shape });
  const ground = new ShaderMaterial({
    ...flat, fragmentShader: planetPaint,
    uniforms: { ground: { value: heights.texture }, mid: { value: new Color() }, pale: { value: new Color() }, deep: { value: new Color() }, bands: shape.bands, bumps: { value: false } },
  });
  const overcast = new ShaderMaterial({ ...flat, fragmentShader: cloudPaint, uniforms: { lumps } });
  const rubble = new ShaderMaterial({ ...flat, fragmentShader: stonePaint, uniforms: { lumps } });
  const dome = new ShaderMaterial({
    vertexShader: "varying vec3 way; void main() { way = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: skyPaint, side: BackSide, depthWrite: false, uniforms: { lumps, sun: { value: SUN }, boost: { value: 1 } },
  });
  const run = (material: ShaderMaterial, target: WebGLRenderTarget) => {
    sheet.material = material as unknown as MeshBasicMaterial;
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
  };
  const paint = (material: ShaderMaterial, colors: boolean): Texture => {
    const target = new WebGLRenderTarget(width, width / 2, { depthBuffer: false, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, wrapS: RepeatWrapping, anisotropy: 8, ...(colors ? { colorSpace: SRGBColorSpace } : {}) });
    kept.push(target);
    run(material, target);
    return target.texture;
  };

  return {
    planet({ colors, bands }: Planet, seed: number): PlanetSkin {
      const { uniforms } = ground;
      uniforms.mid.value.set(colors[0]);
      uniforms.pale.value.set(colors[1]);
      uniforms.deep.value.set(colors[2]);
      shape.bands.value = bands;
      shape.seed.value = seed;
      run(bands > 0.6 ? gas : land, heights);
      uniforms.bumps.value = false;
      const map = paint(ground, true);
      uniforms.bumps.value = true;
      return { map, normalMap: paint(ground, false) };
    },
    clouds: () => paint(overcast, false),
    /** Rough stone, for every rock. */
    stone: () => paint(rubble, false),
    /** The sky all around, drawn once into a cube. */
    sky(): Texture {
      const cube = new WebGLCubeRenderTarget(small ? 512 : 1024, { colorSpace: SRGBColorSpace, generateMipmaps: false, minFilter: LinearFilter });
      const far = new Scene();
      const ball = new Mesh(new SphereGeometry(10, 32, 24), dome);
      far.add(ball);
      dome.uniforms.boost.value = 1;
      new CubeCamera(0.1, 50, cube).update(renderer, far);
      ball.geometry.dispose();
      kept.push(cube);
      return cube.texture;
    },
    /** A small stage with the same sky and a few big soft lights. Everything shiny mirrors it. */
    stage(): Scene {
      const stage = new Scene();
      dome.uniforms.boost.value = 5;
      stage.add(new Mesh(new SphereGeometry(20, 32, 24), dome));
      const lamp = (color: string, power: number, wide: number, tall: number, x: number, y: number, z: number) => {
        const material = new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power) });
        const panel = new Mesh(new PlaneGeometry(wide, tall), material);
        panel.position.set(x, y, z);
        panel.lookAt(0, 0, 0);
        stage.add(panel);
      };
      lamp("#fff1df", 11, 5, 5, SUN.x * 11, SUN.y * 11, SUN.z * 11);
      lamp("#bcd6ff", 3.2, 9, 3, -8, 5, 7);
      lamp("#cfe2ff", 1.8, 14, 14, 0, 13, 0);
      lamp("#ff8a55", 3, 4, 8, -11, -1, -5);
      lamp("#5a4bb0", 0.8, 22, 22, 0, -13, 0);
      return stage;
    },
    /** Call when all painting is done. */
    finish() {
      sheet.geometry.dispose();
      heights.dispose();
      for (const material of [land, gas, ground, overcast, rubble]) material.dispose();
    },
    dispose() {
      dome.dispose();
      for (const item of kept) item.dispose();
    },
  };
}
