// The rules of a fight: who comes, how strong they are, and how good Nebo's laser is.
// Nothing here can lock a project. A planet that loses its shield turns red until the invaders are gone.
// When Nebo runs out of life the fight starts again from the first attack, and everything explored so far is kept.

export type Kind = "minion" | "mothership";

/** Owner's rule: four laser hits finish an attacker. The mothership is the boss and takes more. */
export const HITS = 4;

export const kinds: Record<Kind, { health: number; points: number; /** Shield lost each second, in percent. */ harm: number; /** Life Nebo loses when hit by a shot. */ hurt: number }> = {
  minion: { health: HITS, points: 20, harm: 1.3, hurt: 10 }, // owner's rule: a shot costs Nebo 10%
  mothership: { health: 30, points: 300, harm: 3, hurt: 10 },
};

/** However many there are, a full shield lasts at least this many seconds. */
const SHIELD_S = 22;
/** The mothership comes in every fifth attack. */
const BOSS_EVERY = 5;
/** Owner's rule: at most six attackers (plus the mothership), so no two are alike. */
const MOST = 6;

/** Who comes in an attack. The first is 0. Later attacks bring more. */
export function waveOf(round: number): Kind[] {
  if (round % BOSS_EVERY === BOSS_EVERY - 1) return ["mothership", ...Array<Kind>(Math.min(6, 4 + Math.floor(round / BOSS_EVERY))).fill("minion")];
  return Array<Kind>(Math.min(MOST, 4 + Math.floor(round / 2))).fill("minion");
}

/** Owner's rule: enemy attacks are half as fast again as at first. Their shots fly 1.5 times as fast and come 1.5 times as often. */
export const ENEMY_PACE = 1.5;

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
export const touchOf = (kind: Kind) => Math.round(kinds[kind].hurt * 1.2); // 12%: a little more than a shot

/** Life lost by flying into an asteroid. Bigger ones hurt more. */
export const crashOf = (size: number) => Math.round(Math.min(10, 3 + size * 4));

/** Full life, in percent. Nebo starts with it, and skills give some back but never more than this. */
export const LIFE = 100;
export const SKILL_LIFE = 10;
/** A skill that was collected comes back after this many seconds, so there is always a way to recover. */
export const SKILL_BACK_S = 40;
export const heal = (life: number) => Math.min(LIFE, life + SKILL_LIFE);

/** Every skill makes the laser quicker, up to 20. From 8 on, both lasers fire together, which still counts as one hit. */
export const laserOf = (skills: number) => ({ pause: 0.28 - Math.min(20, skills) * 0.0065, twin: skills >= 8 });

/** Owner's rule: one laser shot breaks an asteroid apart. Points for doing it. */
export const ROCK_HITS = 1;
export const ROCK_POINTS = 5;

/** Quick wins in a row count for more. */
export const pointsFor = (kind: Kind, combo: number) => kinds[kind].points * Math.min(5, Math.max(1, combo));

/** Owner's rule: at half life one booster smokes dark and burns weaker; at 30% both do; at 15% the flames are out, only a little charcoal smoke. */
export const wornOf = (life: number) => (life <= 15 ? 3 : life <= 30 ? 2 : life <= 50 ? 1 : 0);
