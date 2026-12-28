// Nebo, the portfolio's robot guide: a small 3D character with a Saturn ring.
// This file only draws the character. Where it flies is decided in nebo.tsx.
import {
  AdditiveBlending, BufferGeometry, CanvasTexture, CatmullRomCurve3, Color, ConeGeometry, CylinderGeometry, DirectionalLight, DoubleSide,
  Float32BufferAttribute, Group, HemisphereLight, LatheGeometry, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, PerspectiveCamera,
  PMREMGenerator, RingGeometry, Scene, SphereGeometry, SRGBColorSpace, TorusGeometry, TubeGeometry, Vector2, Vector3, WebGLRenderer, type Material,
} from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { roundBox } from "@/robot/round-box";
import { drawFace, FACE_HEIGHT, FACE_WIDTH, type Mood } from "@/robot/nebo-face";

export type Gesture = "rest" | "wave" | "point" | "talk" | "cheer" | "dance" | "hug";

export type Pose = {
  mood: Mood;
  gesture: Gesture;
  /** Where Nebo looks, from -1 to 1 across and down the screen. */
  look: { x: number; y: number };
  /** Direction of the pointing arm on screen. */
  aim: { x: number; y: number };
  /** Lean caused by flying, from -1 to 1. */
  lean: { x: number; y: number };
  /** Full turns and somersaults still to do. */
  spin: number;
  roll: number;
  thrust: number;
};

/** The same three colours as the orbits in the skills galaxy. */
const MOONS = ["#8ee2f4", "#ea9bd7", "#f5dc96"];
const ORANGE = "#ff6b35";
const TURN = Math.PI * 2;
const ease = (from: number, to: number, speed: number, dt: number) => from + (to - from) * (1 - Math.exp(-speed * dt));

/** Half width of the body at height `y`, from its rounded tip to its shoulders. */
const BODY: Array<[number, number]> = [[0, -1.02], [0.2, -0.99], [0.4, -0.86], [0.55, -0.62], [0.67, -0.3], [0.76, 0.04], [0.77, 0.24], [0.68, 0.42], [0.5, 0.53], [0.3, 0.57], [0, 0.58]];
export function bodyRadius(y: number): number {
  const above = BODY.findIndex((point) => point[1] >= y);
  if (above <= 0) return 0;
  const [r0, y0] = BODY[above - 1];
  const [r1, y1] = BODY[above];
  return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0);
}

/** A sheet that hugs the front of a sphere, used for the glass face and the eyes. */
function curvedFace(radius: number, across: number, up: number): BufferGeometry {
  const columns = 32;
  const rows = 14;
  const position: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  for (let row = 0; row <= rows; row += 1) for (let column = 0; column <= columns; column += 1) {
    const a = (column / columns - 0.5) * across;
    const b = (row / rows - 0.5) * up;
    position.push(Math.sin(a) * Math.cos(b) * radius, Math.sin(b) * radius, Math.cos(a) * Math.cos(b) * radius);
    uv.push(column / columns, row / rows);
    if (row < rows && column < columns) {
      const corner = row * (columns + 1) + column;
      index.push(corner, corner + 1, corner + columns + 1, corner + 1, corner + columns + 2, corner + columns + 1);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(position, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

function texture(width: number, height: number, paint: (pen: CanvasRenderingContext2D) => void) {
  const sheet = document.createElement("canvas");
  sheet.width = width;
  sheet.height = height;
  const pen = sheet.getContext("2d")!;
  paint(pen);
  return { pen, map: new CanvasTexture(sheet) };
}

/** Nebo's body without a scene of its own, so that the page and the game can share it. */
export function createFigure() {
  const shell = new MeshPhysicalMaterial({ color: "#eef1f7", roughness: 0.34, clearcoat: 0.7, clearcoatRoughness: 0.25 });
  const dark = new MeshStandardMaterial({ color: "#1a2030", roughness: 0.5, metalness: 0.35 });
  const orange = new MeshStandardMaterial({ color: ORANGE, roughness: 0.42 });
  const seam = new MeshBasicMaterial({ color: "#7be9ff" });
  const warm = new MeshBasicMaterial({ color: "#ff8a5c" });
  const textures: CanvasTexture[] = [];
  const add = (parent: Group, geometry: BufferGeometry, material: Material, x = 0, y = 0, z = 0) => {
    const mesh = new Mesh(geometry, material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  };
  const line = (parent: Group, points: Vector3[], width = 0.02) => add(parent, new TubeGeometry(new CatmullRomCurve3(points), 24, width, 8), seam);

  const robot = new Group();

  /* Head: a round helmet with a wide glass face. */
  const head = new Group();
  head.position.y = 0.72;
  robot.add(head);
  add(head, new SphereGeometry(0.98, 56, 40), shell);
  const visor = texture(512, 224, (pen) => {
    pen.fillStyle = "#000";
    pen.fillRect(0, 0, 512, 224);
    pen.fillStyle = "#fff";
    pen.beginPath();
    roundBox(pen, 4, 34, 504, 156, 44);
    roundBox(pen, 52, 6, 408, 212, 58);
    pen.fill();
  }).map;
  textures.push(visor);
  add(head, curvedFace(0.99, 2.14, 1.08), new MeshPhysicalMaterial({ color: "#060a14", roughness: 0.2, clearcoat: 0.6, clearcoatRoughness: 0.15, envMapIntensity: 0.5, alphaMap: visor, transparent: true }));
  const { pen, map: faceMap } = texture(FACE_WIDTH, FACE_HEIGHT, () => undefined);
  faceMap.colorSpace = SRGBColorSpace;
  textures.push(faceMap);
  add(head, curvedFace(1.004, 1.8, 1.0), new MeshBasicMaterial({ map: faceMap, transparent: true, depthWrite: false })).renderOrder = 2;
  for (const side of [-1, 1]) {
    const pad = add(head, new CylinderGeometry(0.3, 0.34, 0.16, 36), orange, side * 0.98, 0, 0);
    pad.rotation.z = Math.PI / 2;
    add(head, new CylinderGeometry(0.17, 0.17, 0.2, 28), dark, side * 1, 0, 0).rotation.z = Math.PI / 2;
    // Glowing seams above and below the face.
    for (const [from, to] of [[0.62, 0.88], [-0.86, -0.62]]) {
      line(head, Array.from({ length: 6 }, (_, step) => {
        const y = from + ((to - from) * step) / 5;
        const x = side * 0.36 * Math.sqrt(1 - y * y * 0.55);
        return new Vector3(x, y, Math.sqrt(Math.max(0, 0.985 ** 2 - x * x - y * y)));
      }));
    }
  }
  const antenna = new Group();
  antenna.position.set(0, 0.95, 0);
  head.add(antenna);
  add(antenna, new CylinderGeometry(0.022, 0.032, 0.26, 10), dark, 0, 0.13, 0);
  const tip = add(antenna, new SphereGeometry(0.085, 20, 16), warm, 0, 0.3, 0);

  /* Body: a smooth shell that narrows to the jet. */
  const body = new Group();
  body.position.y = -0.92;
  robot.add(body);
  add(robot, new CylinderGeometry(0.3, 0.34, 0.16, 32), dark, 0, -0.3, 0);
  add(body, new LatheGeometry(new CatmullRomCurve3(BODY.map(([x, y]) => new Vector3(x, y, 0))).getPoints(48).map((point) => new Vector2(Math.max(0, point.x), point.y)), 56), shell);
  for (const side of [-1, 1]) {
    line(body, Array.from({ length: 9 }, (_, step) => {
      const y = -0.8 + (1.24 * step) / 8;
      const radius = bodyRadius(y) + 0.004;
      const angle = side * 0.56;
      return new Vector3(Math.sin(angle) * radius, y, Math.cos(angle) * radius);
    }), 0.024);
  }
  const core = add(body, new CylinderGeometry(0.13, 0.13, 0.06, 32), warm, 0, 0.14, 0.75);
  core.rotation.x = Math.PI / 2;
  add(body, new TorusGeometry(0.17, 0.03, 10, 36), dark, 0, 0.14, 0.755);
  const fade = texture(4, 64, (pen2) => {
    const gradient = pen2.createLinearGradient(0, 0, 0, 64);
    gradient.addColorStop(0, "#000");
    gradient.addColorStop(1, "#fff");
    pen2.fillStyle = gradient;
    pen2.fillRect(0, 0, 4, 64);
  }).map;
  textures.push(fade);
  const flameMaterial = new MeshBasicMaterial({ color: "#ff9a5c", alphaMap: fade, transparent: true, blending: AdditiveBlending, depthWrite: false });
  const flame = add(body, new ConeGeometry(0.2, 0.6, 24, 1, true), flameMaterial);
  flame.rotation.x = Math.PI;

  /* The ring and its three moons. */
  const ring = new Group();
  ring.position.y = -0.24;
  ring.rotation.set(0.3, 0, -0.16);
  body.add(ring);
  add(ring, new RingGeometry(0.98, 1.17, 72), new MeshBasicMaterial({ color: "#ffb08d", transparent: true, opacity: 0.4, side: DoubleSide, depthWrite: false })).rotation.x = Math.PI / 2;
  add(ring, new TorusGeometry(1.19, 0.022, 8, 90), warm).rotation.x = Math.PI / 2;
  const moons = MOONS.map((color) => add(ring, new SphereGeometry(0.09, 20, 16), new MeshStandardMaterial({ color, emissive: new Color(color), emissiveIntensity: 0.55, roughness: 0.4 })));

  /* Flipper arms that float beside the shoulders. They hang down when their turn is 0. */
  const arms = [-1, 1].map((side) => {
    const arm = new Group();
    arm.position.set(side * 0.98, -0.72, 0.12);
    robot.add(arm);
    const shape = new SphereGeometry(0.42, 32, 24);
    const points = shape.getAttribute("position");
    // Wider at the hand than at the shoulder.
    for (let index = 0; index < points.count; index += 1) {
      const width = 0.58 - points.getY(index) * 0.42;
      points.setXYZ(index, points.getX(index) * width, points.getY(index), points.getZ(index) * 0.5);
    }
    shape.computeVertexNormals();
    add(arm, shape, shell, 0, -0.38, 0);
    add(arm, new SphereGeometry(0.1, 20, 16), shell, -side * 0.23, -0.58, 0.04).scale.set(0.8, 1.35, 0.9); // thumb
    line(arm, Array.from({ length: 9 }, (_, step) => {
      const angle = 0.35 + (2.45 * step) / 8;
      return new Vector3(0, -0.38 + Math.cos(angle) * 0.42, Math.sin(angle) * 0.215);
    }), 0.018);
    return { side, arm, turn: side * 0.4, lift: 0 };
  });

  let time = 0;
  let blink = 0;
  let nextBlink = 1.6;
  let drawn = "";
  let gaze = { x: 0, y: 0 };
  let spun = 0;
  let rolled = 0;
  let moonAngle = 0;

  return {
    robot,
    head,
    /** Parts the game changes when Nebo puts on the jetpack. */
    body,
    ring,
    flame,
    /** Advances the character by `dt` seconds. `still` keeps the pose but stops bobbing and blinking. */
    animate(pose: Pose, dt: number, still = false) {
      if (!still) {
        time += dt;
        nextBlink -= dt;
      }
      if (nextBlink < 0) {
        blink = 1;
        nextBlink = 2.2 + Math.random() * 3.6;
      }
      blink = Math.max(0, blink - dt * 7);
      const asleep = pose.mood === "asleep";
      gaze = { x: ease(gaze.x, asleep ? 0 : pose.look.x, 9, dt), y: ease(gaze.y, asleep ? 0.3 : pose.look.y, 9, dt) };
      const open = 1 - Math.sin(blink * Math.PI) * 0.94;
      const beat = Math.floor(time * 5);
      const key = `${pose.mood}|${open.toFixed(2)}|${gaze.x.toFixed(2)}|${gaze.y.toFixed(2)}|${["thinking", "dizzy", "love", "starry"].includes(pose.mood) ? beat : pose.gesture === "talk" ? beat % 2 : ""}`;
      if (key !== drawn) {
        drawn = key;
        drawFace(pen, { mood: pose.mood, open, gaze, beat, talking: pose.gesture === "talk" });
        faceMap.needsUpdate = true;
      }

      const turnBy = Math.min(pose.spin, dt * 1.3);
      pose.spin -= turnBy;
      spun = pose.spin > 0 ? spun + turnBy * TURN : ease(spun, Math.round(spun / TURN) * TURN, 10, dt);
      const rollBy = Math.min(pose.roll, dt * 1.2);
      pose.roll -= rollBy;
      rolled = pose.roll > 0 ? rolled + rollBy * TURN : ease(rolled, Math.round(rolled / TURN) * TURN, 10, dt);

      const dancing = pose.gesture === "dance";
      const lean = ease(robot.rotation.z - rolled, -pose.lean.x * 0.42 + (dancing ? Math.sin(time * 7) * 0.2 : 0), 8, dt);
      robot.position.y = Math.sin(time * 1.9) * 0.05 + (dancing ? Math.abs(Math.sin(time * 7)) * 0.16 : 0);
      robot.rotation.set(ease(robot.rotation.x, pose.lean.y * 0.32, 7, dt), spun + gaze.x * 0.18, rolled + lean);
      const tilt = pose.mood === "curious" ? 0.18 : pose.mood === "unsure" ? -0.15 : pose.mood === "love" ? 0.1 : pose.gesture === "talk" ? Math.sin(time * 3) * 0.05 : 0;
      head.rotation.set(gaze.y * 0.3 + (asleep ? 0.2 : 0), gaze.x * 0.42, ease(head.rotation.z, tilt, 6, dt));
      head.position.y = 0.72 + (pose.gesture === "talk" ? Math.abs(Math.sin(time * 5.5)) * 0.03 : 0);
      antenna.rotation.set(Math.sin(time * 2.6) * 0.1 - pose.lean.y * 0.4, 0, pose.lean.x * 0.5 + Math.sin(time * 2.1) * 0.06);
      tip.scale.setScalar(1 + Math.sin(time * (pose.mood === "thinking" ? 13 : 3)) * 0.14);
      core.scale.setScalar(1 + Math.sin(time * 2.4) * 0.07);
      flame.scale.set(1, 0.55 + pose.thrust * 1.1 + Math.sin(time * 31) * 0.07, 1);
      flame.position.y = -0.96 - 0.3 * flame.scale.y;
      flameMaterial.opacity = asleep ? 0.2 : 0.75 + pose.thrust * 0.25;

      moonAngle += (still ? 0 : dt) * (dancing || pose.gesture === "cheer" || pose.mood === "thinking" ? 4.4 : 0.9);
      moons.forEach((moon, index) => {
        const angle = moonAngle + (index * TURN) / 3;
        moon.position.set(Math.cos(angle) * 1.19, 0, Math.sin(angle) * 1.19);
      });

      for (const item of arms) {
        const { side } = item;
        let turn = side * (0.42 + Math.sin(time * 1.9 + side) * 0.06);
        let lift = 0;
        if (pose.gesture === "point" && Math.sign(pose.aim.x || -1) === side) {
          turn = Math.atan2(pose.aim.x, pose.aim.y);
          lift = 0.1;
        } else if (pose.gesture === "wave" && side === 1) turn = 2.45 + Math.sin(time * 9) * 0.34;
        else if (pose.gesture === "cheer") turn = side * (2.55 + Math.sin(time * 10) * 0.2);
        else if (dancing) turn = side * 1.5 + Math.sin(time * 7) * 0.7;
        else if (pose.gesture === "hug") turn = side * -0.5;
        else if (pose.gesture === "talk") turn = side * (0.65 + Math.max(0, Math.sin(time * 2.7 + side * 1.4)) * 0.75);
        item.turn = ease(item.turn, turn, 10, dt);
        item.lift = ease(item.lift, lift, 8, dt);
        item.arm.position.x = side * (0.98 + item.lift);
        item.arm.position.z = ease(item.arm.position.z, pose.gesture === "hug" ? 0.62 : 0.12, 8, dt);
        item.arm.rotation.z = item.turn;
      }
    },
    dispose() {
      robot.traverse((item) => {
        if (!(item instanceof Mesh)) return;
        item.geometry.dispose();
        (item.material as Material).dispose();
      });
      textures.forEach((item) => item.dispose());
    },
  };
}

/** Nebo on a small canvas of its own, for the page. */
export function createNebo(canvas: HTMLCanvasElement, pixels: number) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
  renderer.setSize(pixels, pixels, false);
  const scene = new Scene();
  const camera = new PerspectiveCamera(26, 1, 0.1, 30);
  camera.position.set(0, -0.13, 10.1);
  const pmrem = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const environment = pmrem.fromScene(room, 0.04);
  scene.environment = environment.texture;
  scene.environmentIntensity = 0.34;
  const light = (color: string, power: number, x: number, y: number, z: number) => {
    const item = new DirectionalLight(color, power);
    item.position.set(x, y, z);
    scene.add(item);
  };
  scene.add(new HemisphereLight("#ffffff", "#5b6b8c", 0.75)); // cool slate from below
  light("#fff6ee", 1.35, 2.5, 4, 5);
  light(ORANGE, 2.8, -4, -1.5, -1.5);
  light("#8ee2f4", 2, 4, 1, -3);
  const figure = createFigure();
  scene.add(figure.robot);

  return {
    /** Advances the character by `dt` seconds and draws it. */
    draw(pose: Pose, dt: number, still = false) {
      figure.animate(pose, dt, still);
      renderer.render(scene, camera);
    },
    dispose() {
      figure.dispose();
      environment.dispose();
      room.dispose();
      pmrem.dispose();
      renderer.dispose();
    },
  };
}

export type Figure = ReturnType<typeof createFigure>;
export type NeboModel = ReturnType<typeof createNebo>;
