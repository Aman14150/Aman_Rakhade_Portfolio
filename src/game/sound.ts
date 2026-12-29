// Sound effects, made in code with the browser's own audio, so there are no files to download.
// Off until the visitor turns them on: the portfolio may well be opened at work.

/** One note or one puff of noise. For noise, `from` and `to` are what the filter lets through. `rise` is how long it takes to swell, in seconds. */
export type Tone = { wave: "sine" | "square" | "triangle" | "sawtooth" | "noise"; from: number; to?: number; at?: number; length: number; level: number; rise?: number };

const notes = (wave: Tone["wave"], level: number, gap: number, length: number, ...pitches: number[]): Tone[] =>
  pitches.map((from, index) => ({ wave, from, at: index * gap, length, level }));

export const recipes = {
  /* The fight */
  laser: [{ wave: "square", from: 1500, to: 260, length: 0.11, level: 0.12 }, { wave: "sine", from: 900, to: 180, length: 0.13, level: 0.34 }],
  hit: [{ wave: "triangle", from: 700, to: 420, length: 0.06, level: 0.4 }],
  pop: [{ wave: "noise", from: 2600, to: 160, length: 0.32, level: 0.5 }, { wave: "sine", from: 240, to: 48, length: 0.28, level: 0.42 }],
  boom: [{ wave: "noise", from: 1800, to: 60, length: 1.3, level: 0.75 }, { wave: "sine", from: 150, to: 28, length: 1.1, level: 0.6 }, { wave: "noise", from: 3200, to: 300, at: 0.18, length: 0.6, level: 0.35 }],
  points: [{ wave: "triangle", from: 523, length: 0.09, level: 0.16 }, { wave: "triangle", from: 784, at: 0.06, length: 0.16, level: 0.16 }],
  enemyShot: [{ wave: "sawtooth", from: 420, to: 130, length: 0.22, level: 0.3 }],
  enemyBeam: [{ wave: "sawtooth", from: 190, to: 120, length: 0.26, level: 0.09 }],
  hurt: [{ wave: "sine", from: 170, to: 50, length: 0.3, level: 0.6 }, { wave: "noise", from: 900, to: 200, length: 0.2, level: 0.4 }],
  alarm: notes("square", 0.11, 0.17, 0.13, 660, 495, 660, 495),
  bossAlarm: notes("sawtooth", 0.13, 0.32, 0.3, 110, 104, 110, 78),
  won: notes("triangle", 0.24, 0.11, 0.3, 523, 659, 784, 1047),
  down: notes("triangle", 0.26, 0.19, 0.32, 392, 330, 262, 165),
  /* Flying and exploring */
  skill: notes("sine", 0.2, 0.07, 0.24, 784, 988, 1319),
  ring: [{ wave: "noise", from: 300, to: 2400, length: 0.5, level: 0.5, rise: 0.2 }],
  /** Boost: a jet lighting its afterburner, with the crack of the sound barrier. */
  boost: [
    { wave: "noise", from: 3600, to: 500, length: 0.18, level: 0.55 },
    { wave: "sine", from: 120, to: 38, length: 0.45, level: 0.6 },
    { wave: "noise", from: 260, to: 2200, at: 0.04, length: 1.1, level: 0.5, rise: 0.25 },
    { wave: "sawtooth", from: 55, to: 95, at: 0.04, length: 1.0, level: 0.14, rise: 0.2 },
  ],
  open: notes("sine", 0.2, 0.09, 0.26, 440, 659),
  leave: notes("sine", 0.18, 0.09, 0.22, 659, 440),
  machine: [{ wave: "sawtooth", from: 70, to: 180, length: 0.5, level: 0.22, rise: 0.1 }, { wave: "noise", from: 300, to: 900, length: 0.5, level: 0.3, rise: 0.1 }],
  step: [{ wave: "triangle", from: 587, length: 0.1, level: 0.2 }, { wave: "triangle", from: 880, at: 0.08, length: 0.14, level: 0.18 }],
  result: [...notes("triangle", 0.16, 0, 0.7, 523, 659, 784), ...notes("sine", 0.14, 0, 0.5, 1047).map((note) => ({ ...note, at: 0.16 }))],
  /** Restart, and what you hear when sound is turned on. */
  ready: notes("triangle", 0.22, 0.09, 0.2, 392, 587, 784),
} satisfies Record<string, Tone[]>;

export type SoundName = keyof typeof recipes;
/** `pan` goes from -1 (left) to 1 (right), and `pitch` of 2 is an octave up. */
export type Play = { pan?: number; level?: number; pitch?: number };
export type Sound = ReturnType<typeof createSound>;

const VOLUME = 0.85;
/** The same sound twice within this time is heard as one. */
const GAP_S = 0.045;
/** Each kill in a row sounds one step higher, along a scale that always fits. */
export const comboPitch = (combo: number) => 2 ** ([0, 2, 4, 7, 9, 12][Math.min(5, Math.max(0, combo - 1))] / 12);

const KEY = "game-sound";
export const wantsSound = () => {
  try { return localStorage.getItem(KEY) === "on"; } catch { return false; }
};

export function createSound() {
  let on = false;
  let closed = false;
  let audio: { context: AudioContext; out: GainNode; noise: AudioBuffer; engine: GainNode; tone: BiquadFilterNode; burner: GainNode } | null = null;
  let push = 0; // how hard the jetpack is working
  let burning = false; // the boost's roar is on
  const last = new Map<SoundName, number>();

  const build = () => {
    const context = new AudioContext();
    const out = context.createGain();
    out.gain.value = 0;
    // Many sounds at once must never crackle or get loud.
    const limit = context.createDynamicsCompressor();
    limit.threshold.value = -16;
    limit.ratio.value = 8;
    out.connect(limit).connect(context.destination);
    const noise = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
    const data = noise.getChannelData(0);
    for (let index = 0; index < data.length; index += 1) data[index] = Math.random() * 2 - 1;
    // The jetpack: soft noise that never stops, only gets quieter.
    const source = context.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    const tone = context.createBiquadFilter();
    tone.type = "lowpass";
    tone.frequency.value = 160;
    const engine = context.createGain();
    engine.gain.value = 0;
    source.connect(tone).connect(engine).connect(out);
    source.start();
    // The afterburner: a deep rumble under a rough roar, only while boosting.
    const roar = context.createBufferSource();
    roar.buffer = noise;
    roar.loop = true;
    roar.playbackRate.value = 0.7;
    const band = context.createBiquadFilter();
    band.type = "bandpass";
    band.frequency.value = 520;
    band.Q.value = 0.6;
    const rumble = context.createOscillator();
    rumble.type = "sawtooth";
    rumble.frequency.value = 48;
    const low = context.createBiquadFilter();
    low.type = "lowpass";
    low.frequency.value = 220;
    const rumbleLevel = context.createGain();
    rumbleLevel.gain.value = 0.35;
    const burner = context.createGain();
    burner.gain.value = 0;
    roar.connect(band).connect(burner);
    rumble.connect(low).connect(rumbleLevel).connect(burner);
    burner.connect(out);
    roar.start();
    rumble.start();
    return { context, out, noise, engine, tone, burner };
  };

  /** Browsers start audio only after a press, and stop it for phone calls and hidden pages. */
  const wake = async () => {
    if (!on || closed || !audio || document.hidden) return;
    const { context, out } = audio;
    if (context.state !== "running") await context.resume().catch(() => undefined);
    if (on && !closed) out.gain.setTargetAtTime(VOLUME, context.currentTime, 0.02);
  };
  const onPress = () => { if (audio && audio.context.state !== "running") void wake(); };
  const onHide = () => {
    if (document.hidden) void audio?.context.suspend().catch(() => undefined);
    else void wake();
  };
  window.addEventListener("pointerup", onPress);
  window.addEventListener("keydown", onPress);
  document.addEventListener("visibilitychange", onHide);

  const play = (name: SoundName, { pan = 0, level = 1, pitch = 1 }: Play = {}) => {
    // Nothing is saved up while audio is stopped, or it would all be heard at once later.
    if (!on || !audio || audio.context.state !== "running" || level < 0.03) return;
    const { context, out, noise } = audio;
    const now = context.currentTime;
    if (now - (last.get(name) ?? -1) < GAP_S) return;
    last.set(name, now);
    const place = context.createStereoPanner?.(); // missing in some older browsers
    if (place) {
      place.pan.value = Math.min(1, Math.max(-1, pan));
      place.connect(out);
    }
    let playing = recipes[name].length;
    for (const tone of recipes[name] as Tone[]) {
      const start = now + (tone.at ?? 0);
      const end = start + tone.length;
      const loud = context.createGain();
      loud.gain.setValueAtTime(0.0001, start);
      loud.gain.exponentialRampToValueAtTime(tone.level * level, start + (tone.rise ?? 0.006));
      loud.gain.exponentialRampToValueAtTime(tone.level * level * 0.04, end - tone.length * 0.08);
      loud.gain.linearRampToValueAtTime(0, end);
      loud.connect(place ?? out);
      let source: AudioScheduledSourceNode;
      let slide: AudioParam;
      if (tone.wave === "noise") {
        const hiss = context.createBufferSource();
        hiss.buffer = noise;
        hiss.loop = true;
        const filter = context.createBiquadFilter();
        filter.type = "lowpass";
        hiss.connect(filter).connect(loud);
        source = hiss;
        slide = filter.frequency;
      } else {
        const voice = context.createOscillator();
        voice.type = tone.wave;
        voice.connect(loud);
        source = voice;
        slide = voice.frequency;
      }
      slide.setValueAtTime(tone.from * pitch, start);
      if (tone.to) slide.exponentialRampToValueAtTime(tone.to * pitch, end);
      source.onended = () => {
        loud.disconnect();
        if ((playing -= 1) === 0) place?.disconnect();
      };
      source.start(start);
      source.stop(end + 0.02);
    }
  };

  return {
    play,
    /** Turns sound on or off and remembers it for the next visit. Returns false if this browser can't play any. */
    async set(next: boolean) {
      on = next;
      try { localStorage.setItem(KEY, next ? "on" : "off"); } catch { /* private window: only for this visit */ }
      if (!next) {
        if (!audio) return true;
        audio.out.gain.setTargetAtTime(0, audio.context.currentTime, 0.02);
        const { context } = audio;
        window.setTimeout(() => { if (!on && !closed) void context.suspend().catch(() => undefined); }, 150);
        return true;
      }
      try {
        audio ??= build();
      } catch (error) {
        console.error("Sound could not start:", error);
        on = false;
        return false;
      }
      await wake();
      return true;
    },
    /** The jetpack's hum, from 0 (floating) to 1 (full speed). */
    engine(power: number, boost = false) {
      if (!audio) return;
      const now = audio.context.currentTime;
      if (boost !== burning) {
        burning = boost;
        audio.burner.gain.setTargetAtTime(boost ? 0.3 : 0, now, boost ? 0.08 : 0.25);
      }
      if (Math.abs(power - push) < 0.02 && (power > 0 || push === 0)) return;
      push = power;
      audio.engine.gain.setTargetAtTime(power * 0.16, now, 0.09);
      audio.tone.frequency.setTargetAtTime(160 + power * 620, now, 0.12);
    },
    dispose() {
      closed = true;
      on = false;
      window.removeEventListener("pointerup", onPress);
      window.removeEventListener("keydown", onPress);
      document.removeEventListener("visibilitychange", onHide);
      void audio?.context.close().catch(() => undefined);
      audio = null;
    },
  };
}
