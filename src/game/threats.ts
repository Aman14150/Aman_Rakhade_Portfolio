// The attacks. Six common ones can hit any planet; each planet also has its own, picked to fit the tools its project uses.
// Only the name is shown, on the attackers themselves: no explanation, no tip. The names are general kinds of attack,
// not claims about how a project was built.
import { planets } from "./planets.ts";
import type { GameProjectId } from "../data/portfolio.ts";

/** What the attackers look like. */
export type Look = "bug" | "virus" | "bot" | "worm" | "spy" | "lock";

export type Threat = {
  /** Shown above every attacker. Short enough to read at a glance. */
  name: string;
  look: Look;
  /** The colour the attackers glow in, and their tags. */
  glow: string;
  /** The one planet this attack goes for, or none for a common attack that can hit any planet. */
  planet?: GameProjectId;
};

/** Six different attackers that can turn up at any planet, in this order. */
export const commonThreats: Threat[] = [
  { name: "Software bug", look: "bug", glow: "#ff6a3d" },
  { name: "Computer virus", look: "virus", glow: "#ff4d6d" },
  { name: "DDoS botnet", look: "bot", glow: "#ff3b4f" },
  { name: "Network worm", look: "worm", glow: "#c8f05a" },
  { name: "Spyware", look: "spy", glow: "#4fd8ff" },
  { name: "Ransomware", look: "lock", glow: "#ffb02e" },
];

/** One attack for each planet, chosen to fit what its project works with. It leads that planet's attacks. */
export const planetThreats: Threat[] = [
  { name: "Prompt injection", look: "virus", glow: "#b48cff", planet: "talentmatch" },
  { name: "Access misuse", look: "bot", glow: "#c5b6fb", planet: "civicdesk" },
  { name: "Claim fraud", look: "spy", glow: "#ffd36b", planet: "claims" },
  { name: "Malware fax", look: "worm", glow: "#6ef0a8", planet: "fax" },
  { name: "Voice spoofing", look: "bot", glow: "#ff7ad9", planet: "mediassist" },
  { name: "AI hallucination", look: "virus", glow: "#7dd3fc", planet: "yojna" },
  { name: "Data poisoning", look: "bug", glow: "#9cf06a", planet: "diabetes" },
  { name: "Password attack", look: "lock", glow: "#ff8f5a", planet: "doctordoor" },
  { name: "Session hijack", look: "spy", glow: "#ff5c8a", planet: "workhub" },
];

/*
 * Attacks on the kinds of tools the projects use (web pages, databases, language models, documents, voice, cloud sign-in).
 * One can turn up at several planets. Real kinds of attack, shown only by name: they say what such tools face,
 * not that a project had the problem.
 */
const sqlInjection: Threat = { name: "SQL injection", look: "bug", glow: "#ffb86b" };
const crossSite: Threat = { name: "XSS attack", look: "spy", glow: "#ffd166" };
const forgedRequest: Threat = { name: "CSRF attack", look: "worm", glow: "#fca5a5" };
const keyLeak: Threat = { name: "API key leak", look: "lock", glow: "#8be9fd" };
const insider: Threat = { name: "Insider threat", look: "lock", glow: "#e879f9" };
const phishing: Threat = { name: "Phishing email", look: "worm", glow: "#ff9ec7" };
const jailbreak: Threat = { name: "Jailbreak prompt", look: "bug", glow: "#fda4af" };

/** The rest of each planet's attacks, after its own. Every planet has at least four, all different. */
const moreThreats: Record<GameProjectId, Threat[]> = {
  talentmatch: [{ name: "Resume poisoning", look: "bug", glow: "#e0a3ff" }, { name: "Malicious PDF", look: "worm", glow: "#ff9d6b" }, crossSite, keyLeak],
  civicdesk: [sqlInjection, crossSite, forgedRequest, keyLeak, { name: "Config tamper", look: "virus", glow: "#c5b6fb" }],
  claims: [{ name: "Forged document", look: "bug", glow: "#fde68a" }, { name: "Index poisoning", look: "virus", glow: "#93c5fd" }, phishing, { name: "Data exfiltration", look: "lock", glow: "#5eead4" }],
  fax: [sqlInjection, { name: "Patient data leak", look: "spy", glow: "#f472b6" }, { name: "Webhook spoofing", look: "bot", glow: "#fdba74" }, insider],
  mediassist: [{ name: "OAuth token theft", look: "lock", glow: "#a5b4fc" }, { name: "RAG poisoning", look: "virus", glow: "#c4b5fd" }, { name: "Calendar spam", look: "worm", glow: "#bef264" }, { name: "Vishing call", look: "bug", glow: "#fb923c" }],
  yojna: [jailbreak, { name: "Vector poisoning", look: "worm", glow: "#86efac" }, { name: "Poisoned web page", look: "spy", glow: "#fcd34d" }, { name: "Adversarial audio", look: "bot", glow: "#67e8f9" }],
  diabetes: [{ name: "Model inversion", look: "spy", glow: "#a7f3d0" }, sqlInjection, crossSite, forgedRequest],
  doctordoor: [sqlInjection, { name: "Deserialization", look: "virus", glow: "#fb7185" }, { name: "Broken access", look: "spy", glow: "#fcd34d" }, forgedRequest],
  workhub: [{ name: "NoSQL injection", look: "bug", glow: "#fdba74" }, crossSite, { name: "Typosquat package", look: "worm", glow: "#d9f99d" }, { name: "Brute force login", look: "bot", glow: "#f9a8d4" }],
};

/** A planet's attacks: its own first, then the others that fit its project. */
export const poolOf = (planet: number) => [threatOfPlanet(planet), ...moreThreats[planets[planet].id]];

/**
 * Owner's rule: every attacker in an attack is a different one, each with its own name and its own shape.
 * A planet's attack brings that planet's own attackers first; a common attack brings the common ones, in turn.
 */
export function squadOf(planet: number | null, count: number, round = 0): Threat[] {
  const shift = Math.floor(round / 2) % commonThreats.length;
  const common = [...commonThreats.slice(shift), ...commonThreats.slice(0, shift)];
  const all = planet === null ? common : [...poolOf(planet), ...common];
  const squad: Threat[] = [];
  // The common ones have every shape, so the list always fills up to six.
  for (const threat of all) if (!squad.some((other) => other.name === threat.name || other.look === threat.look)) squad.push(threat);
  return squad.slice(0, count);
}

/** Every attack there is, each once. */
export const threats = [...new Map([...commonThreats, ...planetThreats, ...Object.values(moreThreats).flat()].map((threat) => [threat.name, threat])).values()];

/** Even attacks are common ones, odd attacks belong to a planet: the first is 0. */
export const isCommon = (round: number) => round % 2 === 0;
/** The common attack for an even round. */
export const commonOf = (round: number) => commonThreats[Math.floor(round / 2) % commonThreats.length];
/** The planet's own attack. */
export const threatOfPlanet = (planet: number) => planetThreats.find((threat) => threat.planet === planets[planet].id) ?? commonThreats[0];
/** Where the attack can go: anywhere for a common one, or its own planet. */
export const targetsOf = (threat: Threat) => (threat.planet ? [planets.findIndex((planet) => planet.id === threat.planet)] : [...planets.keys()]);
/** The name on the banner: a planet's own attack, or "Cyber attack" for a mix of common ones. */
export const titleOf = (threat: Threat) => (threat.planet ? threat.name : "Cyber attack");
