// The map of Nebo's Galaxy: one planet for each project, and skills floating between the projects that used them.
// Project facts always come from portfolio.ts. Text inside a demo is made up, and the game says so.
import { projects, skillGroups, type ProjectEntry, type GameProjectId } from "../data/portfolio.ts";

/** Something drawn on a flat sheet that rides through a machine. */
export type Art =
  | { kind: "paper"; accent: string; title?: string; score?: string; tag?: string }
  | { kind: "bubble"; accent: string; text: string; voice?: boolean }
  | { kind: "panel"; accent: string; title: string; columns: Array<{ head: string; rows: string[] }> };

export type Result = {
  art: Art;
  /** Centre on the results wall, in units from the middle of the machine. */
  x: number;
  width: number;
};

export type Demo = {
  machine: "gate" | "core" | "voice" | "forest";
  /** Written on the front of the machine. */
  sign: string;
  /** What happens, in the order it happens. */
  steps: [string, string, string];
  inputs: Art[];
  /** In the order they leave the machine. */
  results: Result[];
};

export type Planet = {
  id: GameProjectId;
  /** Short enough for a label in space. */
  name: string;
  x: number;
  y: number;
  z: number;
  radius: number;
  /** Main, light and dark surface colours. */
  colors: [string, string, string];
  /** 0 is rocky, 1 is banded like Jupiter. */
  bands: number;
  ring?: string;
  demo: Demo;
};

const CYAN = "#8ee2f4";
const PINK = "#ea9bd7";
const YELLOW = "#f5dc96";
const GREEN = "#7fe3b0";
const ORANGE = "#ff8a5c";

const resume = (accent: string, score: string, x: number): Result => ({ art: { kind: "paper", accent, score }, x, width: 1.95 });
const fax = (tag: string, accent: string, x: number): Result => ({ art: { kind: "paper", accent, tag }, x, width: 1.95 });

const planetDefinitions: Planet[] = [
  {
    id: "talentmatch", name: "TalentMatchAI", x: -9, y: 0.5, z: -34, radius: 6.2, colors: ["#d9622f", "#ffc48f", "#7a2d14"], bands: 1, ring: "#ffb08d",
    demo: {
      machine: "gate",
      sign: "Resumes in, ranked shortlist out",
      steps: ["Read each resume", "Match it to the job", "Rank by score"],
      inputs: [CYAN, PINK, YELLOW, GREEN, ORANGE].map((accent) => ({ kind: "paper", accent })),
      // They leave in the order they came in, and each one flies to its place in the ranking.
      results: [resume(CYAN, "71", 0), resume(PINK, "92", -4.4), resume(YELLOW, "58", 2.2), resume(GREEN, "84", -2.2), resume(ORANGE, "49", 4.4)],
    },
  },
  {
    id: "civicdesk", name: projects.find(project => project.id === "civicdesk")!.title, x: -45, y: 0.5, z: -23, radius: 5.2, colors: ["#7262b2", "#dacfef", "#423260"], bands: 0.65, ring: "#c5b6fb",
    demo: {
      machine: "core",
      sign: "Resident and staff requests in, one town's records out",
      steps: ["Sign in as resident or staff", "Check the role and the town", "Update only that town's records"],
      inputs: [{ kind: "paper", accent: CYAN, title: "Permit" }, { kind: "paper", accent: PINK, title: "Tax bill" }, { kind: "paper", accent: YELLOW, title: "Old records" }],
      results: [{ art: { kind: "panel", accent: CYAN, title: "Sample Town", columns: [
        { head: "Residents", rows: ["Permit filed", "Tax paid"] },
        { head: "Staff", rows: ["Permit approved", "Records imported"] },
        { head: "Town data", rows: ["Kept separate", "IDs hidden"] },
      ] }, x: 0, width: 9 }],
    },
  },
  {
    id: "fax", name: "AI Fax", x: -46, y: -2, z: -66, radius: 4.8, colors: ["#3f9d74", "#c9ffe2", "#17463a"], bands: 0.35, ring: "#7fe3b0",
    demo: {
      machine: "gate",
      sign: "Faxes in, tasks or staff review out",
      steps: ["Classify each fax", "Match the patient", "Send it to the right place"],
      inputs: [CYAN, CYAN, YELLOW, CYAN].map((accent) => ({ kind: "paper", accent, title: "Fax" })),
      results: [fax("Task created", GREEN, -4), fax("Task created", GREEN, -1.6), fax("Staff review", YELLOW, 4), fax("Task created", GREEN, 0.8)],
    },
  },
  {
    id: "claims", name: "Cognitive Claims", x: 30, y: 2, z: -54, radius: 5.6, colors: ["#2f7fa8", "#a6ecff", "#123a5c"], bands: 0.7,
    demo: {
      machine: "core",
      sign: "Claim, policy and finance records in, one clear case out",
      steps: ["Collect the records", "Link them into one case", "Explain the decision"],
      inputs: [{ kind: "paper", accent: CYAN, title: "Claim" }, { kind: "paper", accent: PINK, title: "Policy" }, { kind: "paper", accent: YELLOW, title: "Finance" }],
      results: [{ art: { kind: "panel", accent: CYAN, title: "One linked case", columns: [
        { head: "Eligible", rows: ["Policy active", "Claim covered"] },
        { head: "Why", rows: ["Sources shown", "Decision explained"] },
        { head: "Payment", rows: ["Records matched", "Summary ready"] },
      ] }, x: 0, width: 9 }],
    },
  },
  {
    id: "mediassist", name: "MediAssist", x: 0, y: -1, z: -98, radius: 5.2, colors: ["#d96a8a", "#ffd3dc", "#6b2340"], bands: 0.15,
    demo: {
      machine: "voice",
      sign: "Patient requests in, bookings and answers out",
      steps: ["Hear the patient", "Understand the request", "Book, answer or hand over"],
      inputs: [{ kind: "bubble", accent: PINK, text: "I need a visit", voice: true }, { kind: "bubble", accent: CYAN, text: "Which doctor is free?" }, { kind: "bubble", accent: YELLOW, text: "I want to talk to a person", voice: true }],
      results: [
        { art: { kind: "bubble", accent: GREEN, text: "Your visit is booked", voice: true }, x: -3.8, width: 3.5 },
        { art: { kind: "bubble", accent: CYAN, text: "Here are the free doctors" }, x: 0, width: 3.5 },
        { art: { kind: "bubble", accent: YELLOW, text: "Passing you to our staff" }, x: 3.8, width: 3.5 },
      ],
    },
  },
  {
    id: "yojna", name: "Yojna Chat", x: 50, y: -2.5, z: -108, radius: 5.4, colors: ["#d8a12f", "#fff0b8", "#7a4a10"], bands: 0.9, ring: "#f5dc96",
    demo: {
      machine: "voice",
      sign: "Scheme questions in, official answers out",
      steps: ["Hear or read the question", "Search official pages", "Answer in text and voice"],
      inputs: [{ kind: "bubble", accent: YELLOW, text: "Tell me about schemes", voice: true }, { kind: "paper", accent: CYAN, title: "Official page" }, { kind: "paper", accent: GREEN, title: "Official page" }],
      results: [
        { art: { kind: "bubble", accent: YELLOW, text: "Here are the schemes" }, x: -3.8, width: 3.5 },
        { art: { kind: "bubble", accent: CYAN, text: "Listen to the answer", voice: true }, x: 0, width: 3.5 },
        { art: { kind: "bubble", accent: GREEN, text: "From official data" }, x: 3.8, width: 3.5 },
      ],
    },
  },
  {
    id: "diabetes", name: "Diabetes Prediction", x: -36, y: 1.5, z: -124, radius: 4.6, colors: ["#7d5bd0", "#d9c8ff", "#33215e"], bands: 0.5,
    demo: {
      machine: "forest",
      sign: "Form in, prediction out",
      steps: ["Fill in the form", "Every tree votes", "Show and store the result"],
      inputs: [{ kind: "paper", accent: PINK, title: "Form" }, { kind: "paper", accent: CYAN, title: "Form" }],
      results: [
        { art: { kind: "panel", accent: PINK, title: "Prediction", columns: [{ head: "Trees agree", rows: ["Votes counted", "Result on screen"] }] }, x: -2.6, width: 4.7 },
        { art: { kind: "panel", accent: CYAN, title: "Saved record", columns: [{ head: "MySQL", rows: ["Record stored", "Ready to view"] }] }, x: 2.6, width: 4.7 },
      ],
    },
  },
  {
    id: "doctordoor", name: "DoctorDoor", x: 17, y: 2.5, z: -146, radius: 4.8, colors: ["#2aa7a0", "#c4fff5", "#0d4a52"], bands: 0.25,
    demo: {
      machine: "core",
      sign: "Clinic work in, one dashboard out",
      steps: ["Bring clinic work together", "Check each person's role", "Show one dashboard"],
      inputs: [{ kind: "paper", accent: GREEN, title: "Visits" }, { kind: "paper", accent: CYAN, title: "Staff" }, { kind: "paper", accent: PINK, title: "Records" }],
      results: [{ art: { kind: "panel", accent: GREEN, title: "Clinic dashboard", columns: [
        { head: "Visits", rows: ["Booked", "Managed"] },
        { head: "Staff", rows: ["Role checked", "Right access"] },
        { head: "Records", rows: ["Found", "Up to date"] },
      ] }, x: 0, width: 9 }],
    },
  },
  {
    id: "workhub", name: "WorkHub", x: 72, y: 1, z: -66, radius: 4.6, colors: ["#7a8fb5", "#eef4ff", "#2a3654"], bands: 0,
    demo: {
      machine: "core",
      sign: "Team tasks in, one shared board out",
      steps: ["Add the team's tasks", "Give each one an owner", "Track and chat together"],
      inputs: [CYAN, PINK, YELLOW, GREEN].map((accent) => ({ kind: "paper", accent, title: "Task" })),
      results: [{ art: { kind: "panel", accent: YELLOW, title: "Team board", columns: [
        { head: "To do", rows: ["Plan sprint", "Write tests"] },
        { head: "Doing", rows: ["Login page"] },
        { head: "Done", rows: ["Team chat"] },
      ] }, x: 0, width: 9 }],
    },
  },
];

// Order is driven by the portfolio, including any future reordering.
export const planets = projects.map(project => {
  const planet = planetDefinitions.find(item => item.id === project.id);
  if (!planet) throw new Error(`Missing Galaxy demo: ${project.id}`);
  return planet;
});

/** Rings that give a push when Nebo flies through them. */
export const boostRings = [
  { x: 0, z: -7, turn: 0 },
  { x: 11, z: -33, turn: -0.75 },
  { x: -24, z: -40, turn: 0.95 },
  { x: 16, z: -78, turn: 0.6 },
  { x: 36, z: -84, turn: -0.7 },
  { x: -20, z: -108, turn: 0.9 },
];

export const START = { x: 0, z: 9 };
/** Nebo turns back at the edge of the map. */
export const MAP = { x: 12, z: -72, radius: 108 };
/** How far in front of a planet its machine floats, and how far in front of the machine Nebo stops. */
export const STATION_GAP = 4.2;
export const NEBO_GAP = 3.2;
/** How much further back Nebo waits before the visitor opens a planet. */
export const WAIT_GAP = 5;
/** Space that is kept free around a planet's surface. A little further out, its button appears. */
export const ARRIVE = 9;

/** The height Nebo floats at over a spot: each planet pulls it towards its own level when close. Skills and rings use it too, so they are never above or below Nebo. */
export function levelAt(x: number, z: number) {
  let pull = 0;
  let level = 0;
  for (const planet of planets) {
    const part = 1 - Math.min(1, Math.max(0, (Math.hypot(planet.x - x, planet.z - z) - planet.radius - ARRIVE) / 18));
    pull += part;
    level += part * (planet.y - 1.35);
  }
  return level / Math.max(1, pull);
}

export type SkillStar = { name: string; x: number; z: number; color: string; planets: number[] };

/** Every skill that a project used floats near those projects. Both come from portfolio.ts, so a new skill finds its own place. */
export const skillStars: SkillStar[] = [];
for (const { name, evidence } of skillGroups.flatMap((group) => group.skills)) {
  const used = evidence.flatMap((item) => (item.kind === "project" ? [planets.findIndex((planet) => planet.id === item.id)] : [])).filter((index) => index >= 0);
  if (!used.length) continue;
  const middle = { x: used.reduce((sum, at) => sum + planets[at].x, 0) / used.length, z: used.reduce((sum, at) => sum + planets[at].z, 0) / used.length };
  const far = (x: number, z: number, things: Array<{ x: number; z: number }>, gap: number) => things.every((thing) => Math.hypot(thing.x - x, thing.z - z) > gap);
  // Look around the middle in a widening spiral until there is a free spot.
  for (let step = 0; step < 900; step += 1) {
    const angle = skillStars.length * 2.4 + step * 0.7;
    const x = Math.round(middle.x + Math.sin(angle) * step * 0.22);
    const z = Math.round(middle.z + Math.cos(angle) * step * 0.22);
    if (Math.hypot(x - MAP.x, z - MAP.z) > MAP.radius - 14 || !far(x, z, skillStars, 10) || !far(x, z, boostRings, 5) || !far(x, z, [START], 9)) continue;
    if (planets.some((planet) => Math.hypot(planet.x - x, planet.z - z) < planet.radius + ARRIVE + 1.5)) continue;
    skillStars.push({ name, x, z, color: [CYAN, PINK, YELLOW][skillStars.length % 3], planets: used });
    break;
  }
}

export const projectOf = (planet: Planet): ProjectEntry => projects.find((project) => project.id === planet.id)!;

/** "A", "A and B" or "A, B and C". */
export function listOf(names: string[]): string {
  return names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

/** The next unvisited project in the portfolio's order, not the nearest physical planet.
 * `skip` is the planet under attack: autopilot never flies there, so the tour moves on to the one after it. */
export function nextPlanet(visited: ReadonlySet<number>, skip: number | null = null): number | null {
  const index = planets.findIndex((_, index) => !visited.has(index) && index !== skip);
  return index === -1 ? null : index;
}
