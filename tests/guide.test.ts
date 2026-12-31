import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { answer, KNOWN_QUESTIONS, tour, type GuideAnswer } from "../src/guide/engine.ts";
import { profile, skillGroups } from "../src/data/portfolio.ts";

type Case = { q: string; expect: string[]; kind: string };
const load = (name: string) => JSON.parse(readFileSync(new URL(`./${name}.json`, import.meta.url), "utf8")) as Case[];

function placeOf(target: string | undefined): string {
  if (!target) return "none";
  if (target.startsWith("job-")) return "experience";
  if (target.startsWith("contact-")) return "contact";
  return target === "galaxy" ? "skills" : target;
}
const said = (result: GuideAnswer) => result.steps.map((step) => step.text).join(" ");

/** "Not in the portfolio" only passes when the question really has no answer there. */
function check(item: Case) {
  const result = answer(item.q);
  const declined = ["missing", "unknown", "refused"].includes(result.kind);
  let got = declined ? "none" : placeOf(result.steps[0].target);
  if (got.startsWith("project-") && item.expect.includes("projects")) got = "projects";
  return { ok: item.expect.includes(got), got, kind: result.kind };
}

const sets = readdirSync(new URL(".", import.meta.url)).filter((name) => /^guide-questions.*\.json$/.test(name)).map((name) => name.replace(".json", ""));
for (const name of sets) test(`answers the visitor questions in ${name}`, () => {
  const cases = load(name);
  const failed = cases.map((item) => ({ item, ...check(item) })).filter((row) => !row.ok);
  for (const row of failed) console.log(`  ${row.item.kind}: "${row.item.q}" expected ${row.item.expect.join("|")}, got ${row.got} (${row.kind})`);
  console.log(`  ${name}: ${cases.length - failed.length}/${cases.length} correct`);
  assert.ok(failed.length / cases.length <= 0.05, `${failed.length} of ${cases.length} wrong`);
});

test("gives public contact details and a working link", () => {
  const cases: Array<[string, string, string]> = [
    ["What's his email address?", profile.email, "mailto:"],
    ["phone number please", profile.phone, "tel:"],
    ["Does he have LinkedIn?", "LinkedIn", profile.linkedin],
    ["github link", "GitHub", profile.github],
    ["Can I download his resume?", "resume", "/"],
  ];
  for (const [question, words, href] of cases) {
    const result = answer(question);
    assert.equal(result.kind, "answer", question);
    assert.ok(said(result).includes(words), question);
    assert.ok(result.steps[0].link?.href.startsWith(href), question);
  }
  assert.equal(answer("What is his home address?").kind, "missing");
});

test("follow-ups are about the project on screen, unless the visitor changes subject", () => {
  assert.match(said(answer("Which tools did it use?", { project: "mediassist" })), /^MediAssist uses/);
  assert.equal(answer("When did he graduate?", { project: "fax" }).steps[0].target, "education");
  assert.equal(answer("When did he join the company?", { project: "fax" }).steps[0].target?.startsWith("project-"), false);
});

test("never answers an accuracy question with another figure", () => {
  assert.equal(answer("How accurate was TalentMatchAI?").kind, "missing");
  assert.equal(answer("how accurate is it", { project: "talentmatch" }).kind, "missing");
  assert.match(said(answer("How accurate is the fax system?")), /93\.4%/);
});

test("knows current and earlier employers", () => {
  assert.match(said(answer("Who is his employer?")), /MaSyCoDa/);
  assert.match(said(answer("What did he do before that?")), /Web Beta/);
});

test("every suggestion and every question the AI model may pick has a real answer", () => {
  const queue = [...tour.followups, ...KNOWN_QUESTIONS, "Who is Aman?", "zzz", "What salary does he want?", "Does he know Kubernetes?", ...skillGroups.flatMap((group) => group.skills.map((skill) => `Does he know ${skill.name}?`))];
  const seen = new Set<string>();
  while (queue.length) {
    const question = queue.pop()!;
    if (seen.has(question)) continue;
    seen.add(question);
    const result = answer(question);
    if (!["zzz", "What salary does he want?", "Does he know Kubernetes?"].includes(question)) assert.ok(["answer", "tour"].includes(result.kind), `"${question}" gave ${result.kind}`);
    queue.push(...result.followups);
  }
});

test("every place the guide points to exists on the page", { skip: !existsSync(new URL("../out/index.html", import.meta.url)) && "run npm run build first" }, () => {
  const html = readFileSync(new URL("../out/index.html", import.meta.url), "utf8");
  const targets = new Set([...KNOWN_QUESTIONS, "email", "phone", "linkedin", "github", "does he know python"].flatMap((question) => answer(question).steps.flatMap((step) => step.target ?? [])));
  for (const target of targets) assert.ok(html.includes(`id="${target}"`), target);
});

test("the guide names only the city, never a fuller address (owner's rule)", () => {
  const replies = ["Where is Aman based?", "Where does he live?", "Who is Aman?", "Which country is he in?"].map((question) => answer(question));
  for (const reply of [...replies, tour]) {
    const words = reply.steps.map((step) => step.text).join(" ");
    assert.ok(!/India|Maharashtra|address/i.test(words), `too much location in: ${words}`);
  }
  assert.match(answer("Where is Aman based?").steps.map((step) => step.text).join(" "), /\bNagpur\b/);
});

test("CivicDesk is recognized and recall is not substituted with accuracy", () => {
  assert.equal(answer("What is CivicDesk?").steps[0].target, "project-civicdesk");
  assert.match(said(answer("Which tools does CivicDesk use?")), /Terraform/);
  assert.match(said(answer("Does he know Docker?")), /CivicDesk/);
  for (const metric of ["precision", "recall"]) {
    const response = answer(`What was the ${metric} for fax processing?`);
    assert.equal(response.kind, "missing");
    assert.ok(!said(response).includes("93.4"));
    assert.match(said(response), new RegExp(metric, "i"));
  }
  assert.match(said(answer("What was the accuracy of fax processing?")), /93\.4%/);
});

test("CivicDesk's stack is answered from the portfolio, and hands-on AWS is kept apart from training", () => {
  for (const skill of ["PostgreSQL", "Fastify", "Docker", "Terraform", "Cognito"]) {
    const reply = answer(`Does he know ${skill}?`);
    assert.equal(reply.kind, "answer", skill);
    assert.match(said(reply), /CivicDesk/, skill);
  }
  assert.match(said(answer("Does he know AWS?")), /CivicDesk/);
  assert.match(said(answer("Does he know SageMaker?")), /badge/);
  assert.doesNotMatch(said(answer("Does he know SageMaker?")), /CivicDesk/);
  assert.equal(answer("Tell me about the municipal platform").steps[0].project, "civicdesk");
  assert.equal(tour.steps[2].project, "civicdesk");
});

test("questions on a case study follow the project on screen", () => {
  const reply = answer("Which tools did it use?", { project: "civicdesk" });
  assert.equal(reply.steps[0].project, "civicdesk");
  assert.match(said(reply), /Fastify/);
  assert.equal(answer("What was the precision?", { project: "fax" }).kind, "missing");
});
