import assert from "node:assert/strict";
import { test } from "node:test";
import { projects, skillGroups } from "../src/data/portfolio.ts";
import { CALM_S, crashOf, harmOf, heal, IGNORE_S, kinds, laserOf, LIFE, pointsFor, touchOf, waveOf, type Kind } from "../src/game/battle.ts";
import { ARRIVE, boostRings, listOf, MAP, NEBO_GAP, nextPlanet, planets, skillStars, START, STATION_GAP } from "../src/game/planets.ts";
import { comboPitch, recipes, type Tone } from "../src/game/sound.ts";
import { defenceOf, eitherOf, newsOf, targetsOf, threatOf, threats, titleOf } from "../src/game/threats.ts";

const apart = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);

test("every project has exactly one planet", () => {
  assert.deepEqual(planets.map((planet) => planet.id).sort(), projects.map((project) => project.id).sort());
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

test("the next planet is the closest one that has not been visited", () => {
  assert.equal(nextPlanet(START, new Set()), 0);
  assert.equal(nextPlanet(planets[0], new Set([0])), 1);
  assert.equal(nextPlanet(START, new Set(planets.keys())), null);
});

test("names are joined as a sentence would", () => {
  assert.equal(listOf(["A"]), "A");
  assert.equal(listOf(["A", "B"]), "A and B");
  assert.equal(listOf(["A", "B", "C"]), "A, B and C");
});

test("attacks start easy, bring everyone in time, and end with the mothership every fifth time", () => {
  assert.deepEqual(waveOf(0), Array(5).fill("virus"));
  assert.ok(waveOf(2).includes("alien") && waveOf(2).includes("bot"));
  for (let round = 0; round < 40; round += 1) {
    assert.ok(waveOf(round).length <= 9, `attack ${round} is too crowded`);
    assert.equal(waveOf(round).includes("mothership"), round % 5 === 4);
    assert.ok(100 / harmOf(waveOf(round)) >= 21.9, `attack ${round} breaks the shield too fast`);
  }
});

test("every threat goes for real projects, and a skill in the game helps against it", () => {
  const names = skillStars.map((star) => star.name);
  for (const threat of threats) {
    assert.ok(threat.skills.length && threat.tags.length >= 3, threat.name);
    for (const skill of threat.skills) assert.ok(names.includes(skill), `${threat.name}: ${skill} is not in the game`);
    assert.ok(threat.targets.length >= 2 && !targetsOf(threat).includes(-1), threat.name);
    for (const tag of threat.tags) assert.ok(tag.length <= 17, `${tag} is too long to read`);
    // Whoever is attacked also uses, somewhere, a skill that helps.
    assert.ok(threat.skills.some((skill) => skillStars[names.indexOf(skill)].planets.some((at) => targetsOf(threat).includes(at))), threat.name);
  }
  assert.equal(new Set(threats.map((threat) => threat.name)).size, threats.length);
  assert.deepEqual([...new Set(threats.map((threat) => threat.layer))].sort(), ["AI", "Backend", "Database", "Frontend", "Network", "System"]);
  assert.equal(threatOf(threats.length), threats[0]);
});

test("one matching skill is enough to be ready for a threat", () => {
  const [bugs] = threats;
  const at = skillStars.findIndex((star) => star.name === bugs.skills[1]);
  assert.equal(defenceOf(bugs, new Set()), null);
  assert.equal(defenceOf(bugs, new Set([at])), bugs.skills[1]);
  assert.equal(newsOf(bugs), "Software bugs have reached");
  assert.equal(titleOf({ ...bugs, name: "A password attack" }), "Password attack");
  assert.deepEqual([eitherOf(["A"]), eitherOf(["A", "B"]), eitherOf(["A", "B", "C"])], ["A", "A or B", "A, B or C"]);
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
  assert.deepEqual([laserOf(7).power, laserOf(8).power], [1, 2]);
  assert.deepEqual([pointsFor("virus", 0), pointsFor("virus", 3), pointsFor("virus", 9)], [10, 30, 50]);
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
