// Nebo's face: emoji-like expressions drawn in light on the glass.

import { roundBox } from "@/robot/round-box";

export type Mood = "calm" | "happy" | "curious" | "thinking" | "surprised" | "unsure" | "asleep" | "love" | "starry" | "wink" | "dizzy" | "cool";

export const FACE_WIDTH = 420;
export const FACE_HEIGHT = 234;

type Face = { mood: Mood; open: number; gaze: { x: number; y: number }; beat: number; talking: boolean };

const COLORS: Partial<Record<Mood, string>> = { love: "#ff8fb8", starry: "#ffd36b", unsure: "#f5dc96", dizzy: "#ea9bd7" };

function heart(pen: CanvasRenderingContext2D, x: number, y: number, size: number) {
  pen.beginPath();
  pen.moveTo(x, y + size * 0.9);
  pen.bezierCurveTo(x - size * 1.5, y - size * 0.1, x - size * 0.8, y - size * 1.15, x, y - size * 0.35);
  pen.bezierCurveTo(x + size * 0.8, y - size * 1.15, x + size * 1.5, y - size * 0.1, x, y + size * 0.9);
  pen.fill();
}

function star(pen: CanvasRenderingContext2D, x: number, y: number, size: number, turn: number) {
  pen.beginPath();
  for (let point = 0; point < 10; point += 1) {
    const radius = point % 2 ? size * 0.48 : size;
    const angle = -Math.PI / 2 + turn + (point * Math.PI) / 5;
    pen.lineTo(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
  }
  pen.closePath();
  pen.fill();
}

export function drawFace(pen: CanvasRenderingContext2D, { mood, open, gaze, beat, talking }: Face): void {
  pen.clearRect(0, 0, FACE_WIDTH, FACE_HEIGHT);
  const color = COLORS[mood] ?? "#7ff0ff";
  pen.lineCap = "round";
  pen.lineJoin = "round";
  pen.fillStyle = color;
  pen.strokeStyle = color;
  pen.shadowColor = color;
  pen.shadowBlur = 22;
  const middle = FACE_WIDTH / 2 + gaze.x * 26;
  const y = 104 + gaze.y * 15;
  const arc = (x: number, top: number, radius: number, from: number, to: number, width: number) => {
    pen.lineWidth = width;
    pen.beginPath();
    pen.arc(x, top, radius, Math.PI * from, Math.PI * to);
    pen.stroke();
  };

  for (const side of [-1, 1]) {
    const x = middle + side * 84;
    if (mood === "happy" || (mood === "wink" && side === 1)) arc(x, y + 18, 36, 1.12, 1.88, 17);
    else if (mood === "asleep") arc(x, y - 8, 32, 0.2, 0.8, 14);
    else if (mood === "love") heart(pen, x, y, beat % 3 ? 37 : 42);
    else if (mood === "starry") star(pen, x, y, 46, Math.sin(beat) * 0.12);
    else if (mood === "dizzy") {
      pen.lineWidth = 9;
      pen.beginPath();
      for (let step = 0; step <= 40; step += 1) {
        const angle = step * 0.36 + beat * 0.7 * side;
        pen.lineTo(x + Math.cos(angle) * step, y + Math.sin(angle) * step);
      }
      pen.stroke();
    } else if (mood === "cool") {
      pen.beginPath();
      roundBox(pen, x - 48, y - 26, 96, 50, [8, 8, 26, 26]);
      pen.fill();
      if (side === 1) pen.fillRect(middle - 40, y - 24, 80, 10);
    } else {
      const big = mood === "surprised" ? 1.16 : mood === "curious" ? (side === 1 ? 1.16 : 0.9) : 1;
      const width = 66 * big;
      const height = Math.max(9, 90 * big * open * (mood === "unsure" ? 0.62 : 1));
      pen.beginPath();
      roundBox(pen, x - width / 2, y - height / 2, width, height, Math.min(width, height) / 2);
      pen.fill();
      if (height > 40) {
        // A catch-light keeps the eyes lively.
        pen.shadowBlur = 0;
        pen.fillStyle = "#ffffff";
        pen.beginPath();
        pen.arc(x + 11, y - height * 0.2, 9 * big, 0, Math.PI * 2);
        pen.fill();
        pen.fillStyle = color;
        pen.shadowBlur = 22;
      }
      if (mood === "unsure") {
        pen.lineWidth = 9;
        pen.beginPath();
        pen.moveTo(x - 32, y - 46 - side * 8);
        pen.lineTo(x + 32, y - 46 + side * 8);
        pen.stroke();
      }
    }
  }

  const mouth = 176 + gaze.y * 9;
  if (mood === "thinking") {
    for (let dot = 0; dot < 3; dot += 1) {
      pen.globalAlpha = beat % 3 === dot ? 1 : 0.3;
      pen.beginPath();
      pen.arc(middle - 26 + dot * 26, mouth + 14, 7, 0, Math.PI * 2);
      pen.fill();
    }
    pen.globalAlpha = 1;
  } else if (mood === "surprised" || mood === "dizzy") arc(middle, mouth + 12, 10, 0, 2, 8);
  else if (mood === "unsure") arc(middle, mouth + 28, 18, 1.2, 1.8, 8);
  else if (mood !== "asleep") {
    if (talking && beat % 2) {
      pen.beginPath();
      pen.ellipse(middle, mouth + 10, 15, 10, 0, 0, Math.PI * 2);
      pen.fill();
    } else arc(middle, mouth - 6, mood === "happy" || mood === "love" || mood === "starry" ? 25 : 19, 0.18, 0.82, 8);
  }
}
