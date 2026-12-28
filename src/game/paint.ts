// Pictures used in the game, all drawn in code so there is nothing to download.
import { CanvasTexture, NoColorSpace, RepeatWrapping, SRGBColorSpace, type Texture } from "three";
import { roundBox } from "@/robot/round-box";
import type { Art } from "@/game/planets";

type Pen = CanvasRenderingContext2D;

function sheet(width: number, height: number, paint: (pen: Pen) => void): Texture {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext("2d")!);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

const font = (size: number, weight = 700) => `${weight} ${size}px ${getComputedStyle(document.body).fontFamily}`;

function box(pen: Pen, x: number, y: number, width: number, height: number, radius: number, fill: string, stroke?: string, line = 5) {
  pen.beginPath();
  roundBox(pen, x, y, width, height, radius);
  pen.fillStyle = fill;
  pen.fill();
  if (!stroke) return;
  pen.strokeStyle = stroke;
  pen.lineWidth = line;
  pen.stroke();
}

function fit(pen: Pen, text: string, width: number, size: number, weight = 700) {
  let used = size;
  do pen.font = font(used, weight); while (pen.measureText(text).width > width && (used -= 2) > 12);
}

function paper(pen: Pen, art: Extract<Art, { kind: "paper" }>) {
  box(pen, 4, 4, 312, 412, 24, "#e9eef6");
  pen.fillStyle = art.accent;
  if (art.title) {
    box(pen, 4, 4, 312, 92, 24, art.accent);
    pen.fillRect(4, 60, 312, 36);
    pen.fillStyle = "#101a30";
    fit(pen, art.title, 272, 52);
    pen.textAlign = "center";
    pen.fillText(art.title, 160, 68);
  } else {
    pen.beginPath();
    pen.arc(72, 78, 40, 0, Math.PI * 2);
    pen.fill();
    pen.fillStyle = "#33415c";
    pen.fillRect(132, 52, 146, 20);
    pen.fillStyle = "#a9b6cc";
    pen.fillRect(132, 86, 104, 14);
  }
  pen.fillStyle = "#a9b6cc";
  for (let line = 0; line < (art.score || art.tag ? 5 : 8); line += 1) pen.fillRect(34, 146 + line * 32, 250 - ((line * 57) % 96), 13);
  pen.textAlign = "center";
  if (art.score) {
    box(pen, 132, 304, 168, 96, 28, "#ff6b35");
    pen.fillStyle = "#1d0b04";
    pen.font = font(72, 800);
    pen.fillText(art.score, 216, 378);
  }
  if (art.tag) {
    box(pen, 18, 316, 284, 82, 24, art.accent);
    pen.fillStyle = "#101a30";
    fit(pen, art.tag, 258, 44);
    pen.fillText(art.tag, 160, 372);
  }
}

function bubble(pen: Pen, art: Extract<Art, { kind: "bubble" }>) {
  pen.beginPath();
  pen.moveTo(70, 250);
  pen.lineTo(64, 312);
  pen.lineTo(140, 254);
  pen.fillStyle = art.accent;
  pen.fill();
  box(pen, 6, 6, 500, 252, 54, "#111b30", art.accent, 9);
  const words = art.text.split(" ");
  const lines = [""];
  pen.font = font(54);
  for (const word of words) {
    const longer = `${lines[lines.length - 1]} ${word}`.trim();
    if (pen.measureText(longer).width > 430) lines.push(word);
    else lines[lines.length - 1] = longer;
  }
  pen.fillStyle = "#f5f8fd";
  const top = (art.voice ? 112 : 150) - (lines.length - 1) * 31;
  lines.forEach((line, index) => pen.fillText(line, 38, top + index * 62));
  if (!art.voice) return;
  // A sound wave.
  pen.fillStyle = art.accent;
  for (let bar = 0; bar < 26; bar += 1) {
    const height = 10 + Math.abs(Math.sin(bar * 1.7) * Math.cos(bar * 0.45)) * 44;
    pen.fillRect(40 + bar * 16.5, 214 - height / 2, 8, height);
  }
}

function panel(pen: Pen, art: Extract<Art, { kind: "panel" }>, width: number) {
  box(pen, 5, 5, width - 10, 410, 34, "#0f1930", art.accent, 7);
  pen.fillStyle = art.accent;
  pen.font = font(50);
  pen.fillText(art.title, 40, 78);
  const space = (width - 60) / art.columns.length;
  art.columns.forEach((column, index) => {
    const x = 30 + index * space;
    box(pen, x + 6, 112, space - 12, 280, 24, "#1b2948");
    pen.fillStyle = "#f5f8fd";
    fit(pen, column.head, space - 60, 42);
    pen.fillText(column.head, x + 30, 170);
    column.rows.forEach((row, at) => {
      const y = 196 + at * 94;
      box(pen, x + 22, y, space - 44, 78, 18, "#2a3a60");
      pen.fillStyle = art.accent;
      pen.beginPath();
      pen.arc(x + 52, y + 39, 11, 0, Math.PI * 2);
      pen.fill();
      pen.fillStyle = "#e6edf8";
      fit(pen, row, space - 130, 34, 600);
      pen.fillText(row, x + 78, y + 51);
    });
  });
}

/** Draws one item, `across` units wide in the world. Returns the picture and its height for a width of 1. */
export function paintArt(art: Art, across: number): { map: Texture; ratio: number } {
  if (art.kind === "paper") return { map: sheet(320, 420, (pen) => paper(pen, art)), ratio: 420 / 320 };
  if (art.kind === "bubble") return { map: sheet(512, 316, (pen) => bubble(pen, art)), ratio: 316 / 512 };
  const width = across > 6 ? 1200 : 640;
  return { map: sheet(width, 420, (pen) => panel(pen, art, width)), ratio: 420 / width };
}

/** The sign along the front of a machine. */
export const paintSign = (text: string, color: string) => sheet(2048, 118, (pen) => {
  pen.fillStyle = "#0f1930";
  pen.fillRect(0, 0, 2048, 118);
  pen.fillStyle = color;
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  fit(pen, text, 1960, 72);
  pen.fillText(text, 1024, 62);
});

/** Points for a hit, such as "+20". */
export const paintPoints = (text: string, color: string) => sheet(256, 128, (pen) => {
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  pen.lineJoin = "round";
  pen.strokeStyle = "#2a1400";
  pen.lineWidth = 16;
  pen.fillStyle = color;
  fit(pen, text, 220, 84);
  pen.strokeText(text, 128, 66);
  pen.fillText(text, 128, 66);
});

/** A scrap of code or a message that an attacker carries around. */
export const paintTag = (text: string, color: string) => sheet(384, 80, (pen) => {
  pen.font = "700 40px ui-monospace, Consolas, Menlo, monospace";
  const wide = Math.min(376, pen.measureText(text).width + 36);
  box(pen, 192 - wide / 2, 8, wide, 64, 14, "rgba(12,6,16,.86)", color, 4);
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  pen.fillStyle = "#fff";
  pen.fillText(text, 192, 42, 340);
});

/** Soft round light. White, so it can take any colour. */
export const paintGlow = () => sheet(128, 128, (pen) => {
  const light = pen.createRadialGradient(64, 64, 0, 64, 64, 64);
  light.addColorStop(0, "rgba(255,255,255,1)");
  light.addColorStop(0.3, "rgba(255,255,255,.38)");
  light.addColorStop(1, "rgba(255,255,255,0)");
  pen.fillStyle = light;
  pen.fillRect(0, 0, 128, 128);
});

/** Arrows that slide along the conveyor belt. */
export const paintBelt = () => {
  const map = sheet(128, 128, (pen) => {
    pen.fillStyle = "#141f38";
    pen.fillRect(0, 0, 128, 128);
    pen.strokeStyle = "#33466f";
    pen.lineWidth = 12;
    pen.beginPath();
    pen.moveTo(44, 26);
    pen.lineTo(84, 64);
    pen.lineTo(44, 102);
    pen.stroke();
  });
  map.wrapS = RepeatWrapping;
  map.repeat.set(8, 1);
  return map;
};

/* ---------- Metal ---------- */

/** Panels, seams, rivets, vents and years of use. Two pictures that repeat in every direction: which way the surface leans, and how dull it is. */
export function paintMetal(size = 512): { normalMap: Texture; roughnessMap: Texture } {
  let seed = 23;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const pen = canvas.getContext("2d", { willReadFrequently: true })!;
  const unit = size / 512;
  const grey = (value: number) => `rgb(${value},${value},${value})`;
  pen.fillStyle = grey(128);
  pen.fillRect(0, 0, size, size);
  const panel = (x: number, y: number, width: number, height: number, depth: number) => {
    if (depth > 0 && Math.max(width, height) > 110 * unit) {
      const cut = 0.32 + random() * 0.36;
      if (width > height) {
        panel(x, y, width * cut, height, depth - 1);
        panel(x + width * cut, y, width * (1 - cut), height, depth - 1);
      } else {
        panel(x, y, width, height * cut, depth - 1);
        panel(x, y + height * cut, width, height * (1 - cut), depth - 1);
      }
      return;
    }
    const seam = 3 * unit;
    pen.fillStyle = grey(66);
    pen.fillRect(x, y, width, height);
    pen.fillStyle = grey(116 + Math.floor(random() * 26));
    pen.fillRect(x + seam, y + seam, width - seam * 2, height - seam * 2);
    const kind = random();
    const [inX, inY] = [width * 0.2, height * 0.22];
    if (kind < 0.24 && Math.min(width, height) > 60 * unit) {
      // A vent
      for (let slot = 0, step = 11 * unit; inY + slot * step < height - inY; slot += 1) {
        pen.fillStyle = grey(52);
        pen.fillRect(x + inX, y + inY + slot * step, width - inX * 2, 5 * unit);
      }
    } else if (kind < 0.42) {
      // A hatch
      pen.strokeStyle = grey(78);
      pen.lineWidth = 2.5 * unit;
      pen.strokeRect(x + inX, y + inY, width - inX * 2, height - inY * 2);
    }
    pen.fillStyle = grey(178);
    for (const [px, py] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
      pen.beginPath();
      pen.arc(x + 9 * unit + px * (width - 18 * unit), y + 9 * unit + py * (height - 18 * unit), 2.6 * unit, 0, Math.PI * 2);
      pen.fill();
    }
  };
  panel(0, 0, size, size, 5);
  const high = pen.getImageData(0, 0, size, size).data;

  // Wear: smudges, wiped patches and fine scratches.
  pen.fillStyle = grey(140);
  pen.fillRect(0, 0, size, size);
  for (let spot = 0; spot < 90; spot += 1) {
    const [x, y, wide] = [random() * size, random() * size, (18 + random() * 70) * unit];
    const tone = random() < 0.5 ? "210,210,210" : "80,80,80";
    // Drawn on both sides of an edge, so the picture repeats without a line.
    for (const dx of [-size, 0, size]) for (const dy of [-size, 0, size]) {
      if (x + dx + wide < 0 || x + dx - wide > size || y + dy + wide < 0 || y + dy - wide > size) continue;
      const smudge = pen.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, wide);
      smudge.addColorStop(0, `rgba(${tone},.28)`);
      smudge.addColorStop(1, `rgba(${tone},0)`);
      pen.fillStyle = smudge;
      pen.fillRect(x + dx - wide, y + dy - wide, wide * 2, wide * 2);
    }
  }
  for (let line = 0; line < 130; line += 1) {
    const [x, y, angle, long] = [random() * size, random() * size, random() * 0.7 - 0.35, (10 + random() * 55) * unit];
    pen.strokeStyle = random() < 0.6 ? "rgba(230,230,230,.4)" : "rgba(40,40,40,.4)";
    pen.lineWidth = unit;
    pen.beginPath();
    pen.moveTo(x, y);
    pen.lineTo(x + Math.cos(angle) * long, y + Math.sin(angle) * long);
    pen.stroke();
  }
  const worn = pen.getImageData(0, 0, size, size);
  const lean = pen.createImageData(size, size);
  const at = (x: number, y: number) => high[(((y + size) % size) * size + ((x + size) % size)) * 4] / 255;
  for (let y = 0; y < size; y += 1) for (let x = 0; x < size; x += 1) {
    const index = (y * size + x) * 4;
    const dx = (at(x - 1, y) - at(x + 1, y)) * 2.4;
    const dy = (at(x, y + 1) - at(x, y - 1)) * 2.4;
    const length = Math.hypot(dx, dy, 1);
    lean.data[index] = (dx / length / 2 + 0.5) * 255;
    lean.data[index + 1] = (dy / length / 2 + 0.5) * 255;
    lean.data[index + 2] = (1 / length / 2 + 0.5) * 255;
    lean.data[index + 3] = 255;
    // Red is how much light reaches the spot, so seams and vents stay dark. Green is how dull it is.
    const low = Math.min(1, Math.max(0, (0.42 - at(x, y)) / 0.2));
    worn.data[index] = 255 * (1 - low * 0.8);
    worn.data[index + 1] = Math.min(255, worn.data[index + 1] + low * 90);
  }
  const make = (data: ImageData) => {
    const map = sheet(size, size, (page) => page.putImageData(data, 0, 0));
    map.colorSpace = NoColorSpace;
    map.wrapS = map.wrapT = RepeatWrapping;
    return map;
  };
  return { normalMap: make(lean), roughnessMap: make(worn) };
}

/** A soft dark patch, for the ground under heavy things. */
export const paintShade = () => sheet(128, 128, (pen) => {
  const dark = pen.createRadialGradient(64, 64, 12, 64, 64, 64);
  dark.addColorStop(0, "rgba(0,0,0,.85)");
  dark.addColorStop(0.55, "rgba(0,0,0,.45)");
  dark.addColorStop(1, "rgba(0,0,0,0)");
  pen.fillStyle = dark;
  pen.fillRect(0, 0, 128, 128);
});
