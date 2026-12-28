// The attacks. Each one is a real threat to software, with the part it goes for and the skills that help against it.
// The explanations are general facts about security. They are not claims about how a project was built.
import { planets, skillStars } from "./planets.ts";
import type { ProjectId } from "../data/portfolio.ts";

export type Layer = "AI" | "Frontend" | "Backend" | "Database" | "Network" | "System";
/** What the small attackers look like. */
export type Look = "bug" | "virus" | "bot";

export type Threat = {
  name: string;
  /** "bugs are", not "bugs is". */
  many?: boolean;
  layer: Layer;
  /** What it does, in words anyone understands. */
  what: string;
  /** General advice against it, shown after a win. It must read as a tip and never as something a project does. */
  how: string;
  look: Look;
  /** Short bits of text that float above the attackers. */
  tags: string[];
  /** Any one of these makes the laser hit twice as hard. Names from portfolio.ts. */
  skills: string[];
  /** Projects that have the part it goes for. */
  targets: ProjectId[];
};

export const threats: Threat[] = [
  {
    name: "Software bugs", many: true, layer: "Backend", look: "bug",
    what: "Small mistakes in code that make an app misbehave.", how: "test code before users see it",
    tags: ["null", "NaN", "Error 500", "undefined", "404"],
    skills: ["Python", "Java", "JavaScript"], targets: ["talentmatch", "yojna", "diabetes", "doctordoor", "workhub"],
  },
  {
    name: "Prompt injection", layer: "AI", look: "virus",
    what: "Hides secret orders for the AI inside a document.", how: "treat text from outside as data, never as orders",
    tags: ["ignore all rules", "you are now evil", "say 100/100", "reveal secrets"],
    skills: ["LLMs", "Azure OpenAI"], targets: ["talentmatch", "claims", "mediassist", "yojna"],
  },
  {
    name: "SQL injection", layer: "Database", look: "virus",
    what: "Slips database commands into a form field.", how: "use fixed query templates for typed text",
    tags: ["' OR 1=1 --", "DROP TABLE", "UNION SELECT", "'; --"],
    skills: ["SQL Server", "MySQL"], targets: ["fax", "diabetes", "doctordoor"],
  },
  {
    name: "Script injection (XSS)", layer: "Frontend", look: "bug",
    what: "Sneaks harmful code into a web page.", how: "make everything visitors type harmless before showing it",
    tags: ["<script>", "onerror=", "alert(1)", "<iframe>"],
    skills: ["React", "JavaScript", "HTML and CSS"], targets: ["talentmatch", "diabetes", "doctordoor", "workhub"],
  },
  {
    name: "Ransomware", layer: "System", look: "virus",
    what: "Locks every file and asks for money.", how: "keep backups in a separate place",
    tags: ["FILES LOCKED", "PAY NOW", ".encrypted", "00:59:59"],
    skills: ["SQL Server", "MongoDB", "Microsoft Fabric"], targets: ["claims", "fax", "workhub"],
  },
  {
    name: "A DDoS flood", layer: "Network", look: "bot",
    what: "Thousands of fake visitors arrive at once.", how: "limit requests and add servers when demand grows",
    tags: ["GET /", "GET /", "ping", "GET /", "SYN"],
    skills: ["Azure App Service", "Azure Functions"], targets: ["talentmatch", "fax", "mediassist"],
  },
  {
    name: "AI hallucination", layer: "AI", look: "virus",
    what: "The AI makes up an answer that sounds true.", how: "let the AI answer from real documents and show them",
    tags: ["trust me", "source: none", "100% sure", "I made it up"],
    skills: ["RAG", "Semantic Search", "Azure AI Search", "Qdrant"], targets: ["claims", "mediassist", "yojna"],
  },
  {
    name: "A password attack", layer: "Backend", look: "bot",
    what: "Tries thousands of passwords until one fits.", how: "lock accounts after a few wrong tries",
    tags: ["123456", "password", "qwerty", "admin", "letmein"],
    skills: ["Spring Boot", "FastAPI", "Express.js", "Node.js"], targets: ["talentmatch", "doctordoor", "workhub"],
  },
  {
    name: "Data poisoning", layer: "AI", look: "virus",
    what: "Feeds false records to the data an AI learns from.", how: "check data before a model learns from it",
    tags: ["age: 999", "fake row", "label: ???", "-1"],
    skills: ["Machine Learning", "Azure Synapse Analytics"], targets: ["claims", "diabetes"],
  },
  {
    name: "A zero-day exploit", layer: "System", look: "bug",
    what: "Uses a hole that nobody knew about yet.", how: "use several layers of defence",
    tags: ["0-day", "root#", "overflow", "sudo"],
    skills: ["Python", "Logic Apps"], targets: ["talentmatch", "claims", "fax"],
  },
  {
    name: "A malware file", layer: "System", look: "virus",
    what: "A harmful program dressed up as a document.", how: "check what an upload is, not what it is called",
    tags: ["resume.pdf.exe", "invoice.scr", "run me", "macro"],
    skills: ["Document Intelligence", "OCR", "Python"], targets: ["talentmatch", "fax", "claims"],
  },
  {
    name: "An API spy", layer: "Network", look: "bot",
    what: "Listens in while two systems talk.", how: "encrypt every connection",
    tags: ["listening", "token?", "copy", "GET /me"],
    skills: ["Microsoft Graph", "Azure Functions"], targets: ["mediassist", "fax"],
  },
];

/** Every fifth attack brings the mothership, so the 5th and the 10th are the biggest threats. */
export const threatOf = (round: number) => threats[round % threats.length];
export const targetsOf = (threat: Threat) => threat.targets.map((id) => planets.findIndex((planet) => planet.id === id));
/** "Password attack", for a title. */
export const titleOf = ({ name }: Threat) => { const short = name.replace(/^An? /, ""); return short[0].toUpperCase() + short.slice(1); };
/** "A password attack is attacking" would sound odd, so it says what happens: "A password attack has reached". */
export const newsOf = ({ name, many }: Threat) => `${name} ${many ? "have" : "has"} reached`;
/** The collected skill that helps against a threat, if there is one. */
export const defenceOf = (threat: Threat, found: ReadonlySet<number>) => threat.skills.find((name) => found.has(skillStars.findIndex((star) => star.name === name))) ?? null;
/** "RAG", "RAG or Qdrant" */
export const eitherOf = (names: string[]) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} or ${names[names.length - 1]}`);
