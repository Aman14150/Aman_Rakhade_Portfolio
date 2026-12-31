import assert from "node:assert/strict";
import { test } from "node:test";
import { projects, skillGroups } from "../src/data/portfolio.ts";
import { CALM_S, crashOf, ENEMY_PACE, harmOf, heal, HITS, IGNORE_S, kinds, laserOf, LIFE, pointsFor, ROCK_HITS, touchOf, waveOf, wornOf, type Kind } from "../src/game/battle.ts";
import { ARRIVE, boostRings, levelAt, listOf, MAP, NEBO_GAP, nextPlanet, planets, skillStars, START, STATION_GAP } from "../src/game/planets.ts";
import { comboPitch, recipes, type Tone } from "../src/game/sound.ts";
import { commonOf, commonThreats, isCommon, planetThreats, poolOf, squadOf, targetsOf, threatOfPlanet, threats, titleOf } from "../src/game/threats.ts";

const apart = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);

test("every project has exactly one planet in portfolio order", () => {
  assert.deepEqual(planets.map((planet) => planet.id), projects.map((project) => project.id));
});

test("planets, machines and skills never overlap, and all are inside the map", () => {
  planets.forEach((planet, index) => {
    assert.ok(apart(planet, MAP) + planet.radius + ARRIVE < MAP.radius, `${planet.name} is too close to the edge`);
    assert.ok(apart(planet, START) > planet.radius + ARRIVE + 8, `${planet.name} is too close to the start`);
    for (const other of planets.slice(index + 1)) {
      assert.ok(apart(planet, other) > planet.radius + other.radius + 2 * ARRIVE, `${planet.name} and ${other.name} are too close`);
    }
    for (const thing of [...skillStars, ...boostRings]) {
      assert.ok(apart(planet, thing) > planet.radius + ARRIVE, `${"name" in thing ? thing.name : "a ring"} is too close to ${planet.name}`);
    }
  });
});

test("Nebo's stopping place in front of a machine counts as having arrived", () => {
  assert.ok(STATION_GAP + NEBO_GAP < ARRIVE);
});

test("every skill that a project used is in the game, inside the map and with room around it", () => {
  const expected = skillGroups.flatMap((group) => group.skills).filter((skill) => skill.evidence.some((item) => item.kind === "project")).map((skill) => skill.name);
  assert.deepEqual(skillStars.map((skill) => skill.name), expected);
  skillStars.forEach((skill, index) => {
    assert.ok(skill.planets.length >= 1 && !skill.planets.includes(-1), skill.name);
    assert.ok(apart(skill, MAP) < MAP.radius - 10, skill.name);
    for (const other of skillStars.slice(index + 1)) assert.ok(apart(skill, other) > 9, `${skill.name} and ${other.name} are too close`);
  });
});

test("skills give life back, but never more than 100%", () => {
  assert.equal(heal(LIFE - 40), LIFE - 30);
  assert.equal(LIFE, 100);
  assert.equal(heal(LIFE - 4), LIFE);
  assert.equal(heal(LIFE), LIFE);
});

test("every demo has something going in, something coming out, and results that fit on the wall", () => {
  for (const { name, demo } of planets) {
    assert.ok(demo.inputs.length >= 2 && demo.inputs.length <= 5, name);
    const placed = [...demo.results].sort((a, b) => a.x - b.x);
    placed.forEach((result, index) => {
      assert.ok(Math.abs(result.x) + result.width / 2 <= 5.8, `${name}: a result is off the wall`);
      if (index) assert.ok(result.x - result.width / 2 >= placed[index - 1].x + placed[index - 1].width / 2, `${name}: results overlap`);
    });
  }
});

test("TalentMatchAI's results stand in order of score", () => {
  const [first] = planets;
  const scores = [...first.demo.results].sort((a, b) => a.x - b.x).map(({ art }) => (art.kind === "paper" ? Number(art.score) : NaN));
  assert.deepEqual(scores, [...scores].sort((a, b) => b - a));
});

test("guided exploration visits unvisited projects in portfolio order", () => {
  const visited = new Set<number>();
  const actual: string[] = [];
  for (let index = 0; index < planets.length; index++) {
    const next = nextPlanet(visited);
    assert.notEqual(next, null);
    actual.push(planets[next!].id);
    visited.add(next!);
  }
  assert.deepEqual(actual, ["talentmatch", "civicdesk", "fax", "claims", "mediassist", "yojna", "diabetes", "doctordoor", "workhub"]);
  assert.equal(nextPlanet(visited), null);
  assert.equal(nextPlanet(new Set([0, 2])), 1, "a manual visit to a later planet must not skip CivicDesk");
  assert.equal(nextPlanet(new Set([0]), 1), 2, "autopilot never flies to the planet under attack");
  assert.equal(nextPlanet(new Set([0, 2, 3, 4, 5, 6, 7, 8]), 1), null, "when only the attacked planet is left, there is no autopilot target");
});

test("the guided order is TalentMatchAI, CivicDesk, AI Fax, Claims, MediAssist, then the rest", () => {
  assert.deepEqual(projects.map((project) => project.id), ["talentmatch", "civicdesk", "fax", "claims", "mediassist", "yojna", "diabetes", "doctordoor", "workhub"]);
});

test("names are joined as a sentence would", () => {
  assert.equal(listOf(["A"]), "A");
  assert.equal(listOf(["A", "B"]), "A and B");
  assert.equal(listOf(["A", "B", "C"]), "A, B and C");
});

test("attacks start with four, grow, and end with the mothership every fifth time", () => {
  assert.deepEqual(waveOf(0), Array(4).fill("minion"));
  assert.ok(waveOf(6).length > waveOf(0).length);
  for (let round = 0; round < 40; round += 1) {
    assert.ok(waveOf(round).filter((kind) => kind === "minion").length <= 6, `attack ${round} is too crowded`);
    assert.equal(waveOf(round).includes("mothership"), round % 5 === 4);
    assert.ok(100 / harmOf(waveOf(round)) >= 21.9, `attack ${round} breaks the shield too fast`);
  }
});

test("owner's rules: four hits finish an attacker, and enemy attacks are 1.5 times as fast", () => {
  assert.equal(HITS, 4);
  assert.equal(kinds.minion.health, HITS);
  assert.ok(kinds.mothership.health > HITS, "the boss takes more");
  assert.equal(ENEMY_PACE, 1.5);
  assert.equal(ROCK_HITS, 1, "one shot breaks an asteroid");
  assert.equal(kinds.minion.hurt, 10, "an attacker's shot costs Nebo 10%");
  assert.deepEqual([100, 51, 50, 31, 30, 16, 15, 0].map(wornOf), [0, 0, 1, 1, 2, 2, 3, 3], "one booster smokes at half life, both at 30%, flames out at 15%");
});

test("six different common attacks, and one of its own for every planet", () => {
  assert.ok(commonThreats.length >= 6);
  assert.equal(new Set(commonThreats.map((threat) => threat.look)).size, commonThreats.length, "every common attack looks different");
  assert.deepEqual(planetThreats.map((threat) => threat.planet).sort(), planets.map((planet) => planet.id).sort());
  assert.equal(new Set(threats.map((threat) => threat.name)).size, threats.length, "names are unique");
  for (const threat of threats) assert.ok(threat.name.length <= 17, `${threat.name} is too long to read on an attacker`);
  for (const threat of commonThreats) assert.equal(targetsOf(threat).length, planets.length, `${threat.name} can hit any planet`);
  planets.forEach((planet, index) => {
    assert.equal(threatOfPlanet(index).planet, planet.id);
    assert.deepEqual(targetsOf(threatOfPlanet(index)), [index]);
  });
  // Common and planet attacks take turns, and the common ones come round in order.
  assert.deepEqual([0, 1, 2, 3].map(isCommon), [true, false, true, false]);
  assert.deepEqual([0, 2, 4, 6, 8, 10, 12].map((round) => commonOf(round).name), [...commonThreats.map((threat) => threat.name), commonThreats[0].name]);
});

test("every attacker in an attack is a different one, and each planet has attacks that fit its project", () => {
  planets.forEach((planet, index) => {
    const pool = poolOf(index);
    assert.ok(pool.length >= 5, `${planet.name} has too few attacks`);
    assert.equal(pool[0].planet, planet.id, "the planet's own attack leads");
    assert.equal(new Set(pool.map((threat) => threat.name)).size, pool.length);
  });
  for (let round = 0; round < 40; round += 1) {
    const minions = waveOf(round).filter((kind) => kind === "minion").length;
    for (const planet of isCommon(round) ? [null] : [...planets.keys()]) {
      const squad = squadOf(planet, minions, round);
      assert.equal(squad.length, minions, `attack ${round} has enough different attackers`);
      assert.equal(new Set(squad.map((threat) => threat.name)).size, squad.length, `attack ${round} has two alike`);
      assert.equal(new Set(squad.map((threat) => threat.look)).size, squad.length, `attack ${round} has two of one shape`);
      if (planet !== null) assert.equal(squad[0], threatOfPlanet(planet));
    }
  }
  assert.equal(titleOf(commonThreats[0]), "Cyber attack");
  assert.equal(titleOf(planetThreats[0]), planetThreats[0].name);
});

test("flying into an invader costs more life than a shot, but never all of it", () => {
  for (const kind of Object.keys(kinds) as Kind[]) assert.ok(touchOf(kind) > kinds[kind].hurt && touchOf(kind) <= LIFE / 5, kind);
  assert.ok(crashOf(0.55) >= 4 && crashOf(1.8) <= 10 && crashOf(1.8) > crashOf(0.55));
});

test("ignored invaders wait at least 20 seconds before they fly away", () => {
  assert.ok(IGNORE_S >= 20, "owner's rule: at least 20 s");
  assert.ok(IGNORE_S >= CALM_S, "never shorter than the calm before an attack");
});

test("skills make the laser better, and quick wins score more, up to a limit", () => {
  assert.ok(laserOf(33).pause < laserOf(0).pause && laserOf(33).pause > 0.1);
  assert.deepEqual([laserOf(7).twin, laserOf(8).twin], [false, true]);
  assert.deepEqual([pointsFor("minion", 0), pointsFor("minion", 3), pointsFor("minion", 9)], [20, 60, 100]);
});

test("every sound is short, can be heard and is never too loud", () => {
  for (const [name, tones] of Object.entries<Tone[]>(recipes)) {
    assert.ok(tones.length > 0, `${name} is empty`);
    for (const { from, to = from, at = 0, length, level } of tones) {
      assert.ok(from >= 28 && to >= 28 && from <= 4000 && to <= 4000, `${name} can't be heard well`);
      assert.ok(at >= 0 && length > 0 && at + length <= 1.6, `${name} is too long`);
      assert.ok(level > 0 && level <= 0.8, `${name} is too loud`);
    }
  }
});

test("each kill in a row sounds higher, up to one octave", () => {
  assert.equal(comboPitch(0), 1);
  assert.equal(comboPitch(1), 1);
  for (let combo = 2; combo <= 6; combo += 1) assert.ok(comboPitch(combo) > comboPitch(combo - 1));
  assert.equal(comboPitch(20), 2);
});

test("skills and rings float at Nebo's height, so none sits above or below Nebo near a planet", () => {
  const low = planets.find((planet) => planet.id === "yojna")!;
  assert.ok(Math.abs(levelAt(low.x, low.z + low.radius + ARRIVE) - (low.y - 1.35)) < 0.01);
  assert.equal(levelAt(START.x, START.z + 60), 0);
  // Near the low planet a skill must sit low too, not at the old fixed height of 0.
  const near = skillStars.filter((star) => Math.hypot(star.x - low.x, star.z - low.z) < low.radius + ARRIVE + 6);
  for (const star of near) assert.ok(levelAt(star.x, star.z) < -1, star.name);
});
