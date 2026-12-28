// The last step of every frame: bright things glow, and the colours get their final look.
import {
  AdditiveBlending, HalfFloatType, LinearFilter, Mesh, NoBlending, OrthographicCamera, PlaneGeometry, RGBAFormat, RGBFormat, Scene, ShaderMaterial, SRGBColorSpace, type Texture, UnsignedByteType,
  UnsignedInt101111Type, Vector2, type Camera, type WebGLRenderer, WebGLRenderTarget,
} from "three";

const vertexShader = "varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0., 1.); }";
const LEVELS = 5;

/** `rich` is false on devices without graphics power to spare: no glow, and plainer edges. */
export function createPicture(renderer: WebGLRenderer, rich: boolean) {
  // Colours brighter than white are kept until the end. Where that isn't possible, the game still works, only without glow.
  const context = renderer.getContext();
  const wide = context.getExtension("EXT_color_buffer_float") !== null;
  const half = wide || context.getExtension("EXT_color_buffer_half_float") !== null;
  const kind = wide ? { format: RGBFormat, type: UnsignedInt101111Type } : half ? { format: RGBAFormat, type: HalfFloatType } : { format: RGBAFormat, type: UnsignedByteType, colorSpace: SRGBColorSpace };
  let full = rich && half;
  /** Smooth edges, as far as this device can do them for this kind of colour. */
  const smooth = (want: number) => {
    if (!(context instanceof WebGL2RenderingContext)) return 0;
    const able: Int32Array | null = context.getInternalformatParameter(context.RENDERBUFFER, wide ? context.R11F_G11F_B10F : half ? context.RGBA16F : context.SRGB8_ALPHA8, context.SAMPLES);
    return Math.max(0, ...[...(able ?? [])].filter((count) => count <= want));
  };
  const main = new WebGLRenderTarget(1, 1, { ...kind, samples: rich ? smooth(4) : 0, minFilter: LinearFilter, magFilter: LinearFilter });
  const glows = Array.from({ length: LEVELS }, () => new WebGLRenderTarget(1, 1, { ...kind, depthBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter }));

  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const flat = { vertexShader, depthTest: false, depthWrite: false };
  /** Keeps only what is brighter than white, at a quarter of the size. */
  const bright = new ShaderMaterial({
    ...flat, blending: NoBlending, uniforms: { from: { value: null }, texel: { value: new Vector2() } },
    fragmentShader: `varying vec2 at; uniform sampler2D from; uniform vec2 texel;
      vec3 take(vec2 o) { vec3 c = min(texture2D(from, at + o * texel).rgb, vec3(12.)); float m = max(c.r, max(c.g, c.b)); return c * smoothstep(.95, 1.9, m) / (1. + m * .15); }
      void main() { gl_FragColor = vec4((take(vec2(-1)) + take(vec2(1, -1)) + take(vec2(-1, 1)) + take(vec2(1))) * .25, 1.); }`,
  });
  const down = new ShaderMaterial({
    ...flat, blending: NoBlending, uniforms: { from: { value: null }, texel: { value: new Vector2() } },
    fragmentShader: `varying vec2 at; uniform sampler2D from; uniform vec2 texel;
      void main() { vec3 c = texture2D(from, at).rgb * 4.; for (int i = 0; i < 4; i++) c += texture2D(from, at + (vec2(i % 2, i / 2) * 2. - 1.) * texel).rgb; gl_FragColor = vec4(c / 8., 1.); }`,
  });
  const up = new ShaderMaterial({
    ...flat, blending: AdditiveBlending, transparent: true, uniforms: { from: { value: null }, texel: { value: new Vector2() } },
    fragmentShader: `varying vec2 at; uniform sampler2D from; uniform vec2 texel;
      void main() { vec3 c = vec3(0); for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) c += texture2D(from, at + vec2(x, y) * texel).rgb * float((2 - abs(x)) * (2 - abs(y))); gl_FragColor = vec4(c / 16., .8); }`,
  });
  const last = new ShaderMaterial({
    ...flat, blending: NoBlending, uniforms: { from: { value: main.texture }, glow: { value: glows[0].texture }, power: { value: 0 }, clock: { value: 0 } },
    fragmentShader: `varying vec2 at; uniform sampler2D from, glow; uniform float power, clock;
      float grain(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main() {
        vec3 c = texture2D(from, at).rgb + texture2D(glow, at).rgb * power;
        // Colour grade: a little cooler in the dark, a little richer everywhere. White paper stays white.
        float light = dot(c, vec3(.2126, .7152, .0722));
        c = max(vec3(0), mix(vec3(light), c, 1.07));
        c *= mix(vec3(.93, .99, 1.09), vec3(1.), smoothstep(0., .3, light));
        // Only the very bright is squeezed, so everything else keeps its colour.
        float peak = max(c.r, max(c.g, c.b));
        if (peak > .82) { float soft = 1. - .0324 / (peak - .64); c = mix(vec3(soft), c * soft / peak, 1. / (.12 * (peak - soft) + 1.)); }
        vec2 edge = at - .5; c *= 1. - dot(edge, edge) * .34;
        c = mix(c * 12.92, 1.055 * pow(max(c, vec3(.0001)), vec3(1. / 2.4)) - .055, step(.0031308, c));
        gl_FragColor = vec4(c + (grain(gl_FragCoord.xy + clock) - .5) / 255., 1.);
      }`,
  });
  const sheet = new Mesh(new PlaneGeometry(2, 2), last);
  sheet.frustumCulled = false;
  scene.add(sheet);
  const pass = (material: ShaderMaterial, to: WebGLRenderTarget | null, from?: Texture, width = 1, height = 1) => {
    if (from) {
      material.uniforms.from.value = from;
      material.uniforms.texel.value.set(1 / width, 1 / height);
    }
    sheet.material = material;
    renderer.setRenderTarget(to);
    renderer.render(scene, camera);
  };
  const size = new Vector2();

  return {
    /** Lets the browser get everything ready at the same time, before the first frame. */
    async prepare(world: Scene, view: Camera) {
      const before = renderer.getRenderTarget();
      renderer.setRenderTarget(main);
      const ready = renderer.compileAsync(world, view);
      renderer.setRenderTarget(before);
      await ready;
    },
    /** Follows the size of the canvas. */
    resize() {
      renderer.getDrawingBufferSize(size);
      main.setSize(size.x, size.y);
      glows.forEach((target, level) => target.setSize(Math.max(2, size.x >> (level + 2)), Math.max(2, size.y >> (level + 2))));
    },
    /** Turns the glow on or off, and uses smoother or simpler edges. */
    setRich(next: boolean) {
      full = next && half;
      const samples = smooth(next ? 4 : 2);
      if (!rich || main.samples === samples) return;
      main.samples = samples;
      main.dispose(); // made again with the new setting on the next frame
    },
    draw(world: Scene, view: Camera, time: number) {
      renderer.setRenderTarget(main);
      renderer.render(world, view);
      const before = renderer.autoClear;
      renderer.autoClear = false;
      if (full) {
        pass(bright, glows[0], main.texture, main.width, main.height);
        for (let level = 1; level < LEVELS; level += 1) pass(down, glows[level], glows[level - 1].texture, glows[level - 1].width, glows[level - 1].height);
        for (let level = LEVELS - 1; level > 0; level -= 1) pass(up, glows[level - 1], glows[level].texture, glows[level].width, glows[level].height);
      }
      last.uniforms.power.value = full ? 0.5 : 0;
      last.uniforms.clock.value = time % 7;
      pass(last, null);
      renderer.autoClear = before;
    },
    dispose() {
      main.dispose();
      for (const target of glows) target.dispose();
      for (const material of [bright, down, up, last]) material.dispose();
      sheet.geometry.dispose();
    },
  };
}
