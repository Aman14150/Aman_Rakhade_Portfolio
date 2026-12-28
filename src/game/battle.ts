// The rules of a fight: who comes, how strong they are, and how good Nebo's laser is.
// Nothing here can lock a project. A planet that loses its shield turns red until the invaders are gone.
// When Nebo runs out of life the fight starts again from the first attack, and everything explored so far is kept.

export type Kind = "virus" | "bot" | "alien" | "mothership";

export const kinds: Record<Kind, { health: number; points: number; /** Shield lost each second, in percent. */ harm: number; /** Life Nebo loses when hit by a shot. */ hurt: number }> = {
  virus: { health: 3, points: 10, harm: 1.2, hurt: 5 },
  bot: { health: 5, points: 25, harm: 1.6, hurt: 7 },
  alien: { health: 8, points: 50, harm: 2, hurt: 9 },
  mothership: { health: 34, points: 300, harm: 3, hurt: 9 }, // eased from 12 after test pilots lost 1 fight in 4
};

/** However many there are, a full shield lasts at least this many seconds. */
const SHIELD_S = 22;
/** The mothership comes in every fifth attack. */
const BOSS_EVERY = 5;
const MOST = 9;

/** Who comes in an attack. The first is 0. */
export function waveOf(round: number): Kind[] {
  const extra = Math.floor(round / BOSS_EVERY);
  if (round % BOSS_EVERY === BOSS_EVERY - 1) return ["mothership", ...Array<Kind>(Math.min(6, 4 + extra)).fill("virus")];
  const aliens = Math.min(3, Math.max(0, Math.floor(round / 2)));
  const bots = Math.min(3, Math.ceil(round / 2));
  const viruses = Math.min(6, 5 - bots + extra * 2);
  return [...Array<Kind>(aliens).fill("alien"), ...Array<Kind>(bots).fill("bot"), ...Array<Kind>(viruses).fill("virus")].slice(0, MOST);
}

/** Shield lost in a second, in percent. */
export const harmOf = (wave: Kind[]) => Math.min(100 / SHIELD_S, wave.reduce((sum, kind) => sum + kinds[kind].harm, 0));

/** Flying time before every attack, to explore in. It stands still while a project is open. */
export const CALM_S = 20;
/** After a visit to a planet there is always at least this much left. */
export const CALM_LEAST_S = 10;

/**
 * Invaders that are left alone this long fly away (owner's rule: at least 20 s).
 * Time stops while Nebo is close and facing them, or flying towards the planet, and starts again from 0
 * after every hit, so they never leave in the middle of a fight or just as Nebo arrives. Leaving gives no points, and the same attack comes back next time.
 */
export const IGNORE_S = 20;

/** Life Nebo loses by flying into an invader: more than a shot takes, so keeping a distance pays off. */
export const touchOf = (kind: Kind) => Math.round(kinds[kind].hurt * 1.6);

/** Life lost by flying into an asteroid. Bigger ones hurt more. */
export const crashOf = (size: number) => Math.round(Math.min(10, 3 + size * 4));

/** Full life, in percent. Nebo starts with it, and skills give some back but never more than this. */
export const LIFE = 100;
export const SKILL_LIFE = 10;
/** A skill that was collected comes back after this many seconds, so there is always a way to recover. */
export const SKILL_BACK_S = 40;
export const heal = (life: number) => Math.min(LIFE, life + SKILL_LIFE);

/** Every skill makes the laser quicker, up to 20. From 8 on, both lasers fire together. */
export const laserOf = (skills: number) => ({ pause: 0.28 - Math.min(20, skills) * 0.0065, power: skills >= 8 ? 2 : 1 });

/** Later attacks are tougher. */
export const healthOf = (kind: Kind, round: number) => Math.round(kinds[kind].health * (1 + Math.min(20, round) * 0.12));

/** Quick wins in a row count for more. */
export const pointsFor = (kind: Kind, combo: number) => kinds[kind].points * Math.min(5, Math.max(1, combo));
