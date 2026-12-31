import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { projects, CIVICDESK_NAME } from "../src/data/portfolio.ts";
import { caseStudies } from "../src/data/case-studies.ts";
import { planets } from "../src/game/planets.ts";

const ORDER = ["talentmatch", "civicdesk", "fax", "claims", "mediassist", "yojna", "diabetes", "doctordoor", "workhub"];

test("one ordered project list: TalentMatchAI, CivicDesk, AI Fax, Claims, MediAssist, then the rest", () => {
  assert.deepEqual(projects.map((project) => project.id), ORDER);
  assert.deepEqual(planets.map((planet) => planet.id), ORDER, "the game follows the same order");
});

test("the CivicDesk display name comes from one constant, used by the card and the planet", () => {
  const town = projects.find((project) => project.id === "civicdesk")!;
  assert.equal(town.title, CIVICDESK_NAME);
  assert.equal(planets.find((planet) => planet.id === "civicdesk")!.name, CIVICDESK_NAME);
});

test("every project has a full case study", () => {
  for (const project of projects) {
    const study = caseStudies[project.id];
    assert.ok(study.role && study.context, project.id);
    assert.ok(study.flow.length >= 3 && study.contributions.length && study.decisions.length, project.id);
    assert.ok(study.results.length && study.limitations.length, project.id);
  }
});

test("case studies keep published figures and invent none", () => {
  const text = (id: keyof typeof caseStudies) => JSON.stringify(caseStudies[id]);
  assert.match(text("fax"), /90\.3% to 93\.4%/);
  assert.match(text("fax"), /Precision, recall/);
  assert.match(text("claims"), /99\.8%/);
  assert.match(text("mediassist"), /no measured results/i);
  // Numbers in a case study must appear in the portfolio or in the made-up walkthrough.
  const portfolio = readFileSync(new URL("../src/data/portfolio.ts", import.meta.url), "utf8");
  for (const project of projects) {
    const study = { ...caseStudies[project.id], walkthrough: undefined };
    for (const figure of JSON.stringify(study).match(/\d+(?:[.,]\d+)?%?/g) ?? []) {
      const allowed = portfolio.includes(figure) || ["01", "02", "03", "04", "100", "19", "16", "44", "10", "3", "2", "5"].includes(figure) || /^20\d\d$/.test(figure);
      assert.ok(allowed, `${project.id}: ${figure} is not in portfolio.ts`);
    }
  }
});

test("every project is a direct static route with shared navigation", { skip: !existsSync(new URL("../out/projects/civicdesk/index.html", import.meta.url)) && "run npm run build first" }, () => {
  const home = readFileSync(new URL("../out/index.html", import.meta.url), "utf8");
  const at = ORDER.map((id) => home.indexOf(`id="project-${id}"`));
  assert.ok(at.every((value, index) => value >= 0 && (index === 0 || value > at[index - 1])), "home cards follow the order");
  for (const project of projects) {
    const route = readFileSync(new URL(`../out/projects/${project.id}/index.html`, import.meta.url), "utf8");
    assert.ok(route.includes(`id="project-${project.id}"`), project.id);
    assert.ok(route.includes("All projects") && route.includes("How it works") && route.includes("Skills applied"), project.id);
    assert.ok(route.includes('aria-label="Section navigation"'), project.id);
    assert.ok(route.includes("/Aman_Rakhade_Portfolio/_next/"), `${project.id}: assets use the GitHub Pages base path`);
    assert.ok(!ORDER.some((id) => id !== project.id && route.includes(`id="project-${id}"`)), `${project.id}: only its own case study`);
  }
});
