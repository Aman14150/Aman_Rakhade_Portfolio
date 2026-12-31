// The guide's brain. Pure functions: a question goes in, spoken steps and page targets come out.
// It runs in the browser, on the optional model server, and in `npm test`.
import {
  certifications,
  education,
  experiences,
  profile,
  projects,
  skillGroups,
  CIVICDESK_NAME,
  type Evidence,
  type ProjectEntry,
  type ProjectId,
  type Skill,
} from "../data/portfolio.ts";

/** An element id on the page that the guide may move to. */
export type Target = string;

export type Step = {
  text: string;
  /** Where the page moves while this step is explained. */
  target?: Target;
  /** Short label drawn on the marker. */
  label?: string;
  /** Skill to select so its evidence is what the visitor sees. */
  skill?: string;
  /** Project this step is about, so a follow-up refers to what is on screen. */
  project?: ProjectId;
  /** A direct action, such as opening LinkedIn. A leading "/" means a file on this site. */
  link?: { href: string; label: string };
};

/** `missing`: understood, but the portfolio doesn't say. `unknown`: not understood. */
export type AnswerKind = "answer" | "missing" | "unknown" | "refused" | "chat" | "tour";

export type GuideAnswer = {
  kind: AnswerKind;
  steps: Step[];
  followups: string[];
};

export type Context = { project?: ProjectId };

/* ---------- Text handling ---------- */

export function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[\u2018\u2019']/g, "")
    .replace(/\bnode\.js\b/g, "nodejs")
    .replace(/\bnext\.js\b/g, "nextjs")
    .replace(/\bexpress\.js\b/g, "expressjs")
    .replace(/\bc\+\+/g, "cplusplus")
    .replace(/\bc#/g, "csharp")
    .replace(/\.net\b/g, " dotnet")
    .replace(/[^a-z0-9+]+/g, " ")
    .trim();
}

// Hinglish and everyday words, mapped to the word the rules below look for.
const REWRITES: Record<string, string> = {
  kahan: "where", kaha: "where", kidhar: "where", rehta: "live", rehte: "live", rahta: "live", rahte: "live",
  kaun: "who", kon: "who", kya: "what", kaunse: "which", kaunsa: "which", konse: "which", konsa: "which", kitna: "howmuch", kitne: "howmany",
  kaam: "work", kam: "work", naukri: "job", nokri: "job", banaya: "built", banaye: "built", banayi: "built",
  padhai: "education", padhayi: "education", padha: "studied", shiksha: "education", sampark: "contact", anubhav: "experience",
  tajurba: "experience", batao: "tell", bataiye: "tell", dikhao: "show", dikhaiye: "show", aata: "knows", aati: "knows", ata: "knows",
  baare: "about", bare: "about", bhasha: "language", hunar: "skill", namaste: "hello", namaskar: "hello", tankha: "salary", paisa: "salary",
  cv: "resume", biodata: "resume", mobile: "phone", whatsapp: "phone", mail: "email", gmail: "email",
  college: "education", university: "education", degree: "education", qualification: "education", qualifications: "education",
  graduate: "education", graduated: "education", graduation: "education", cgpa: "education", gpa: "education", btech: "education",
  "12th": "education", "10th": "education", twelfth: "education", simulearn: "certification", hsc: "education", ssc: "education", percentage: "education", marks: "education", schooling: "education", school: "education", studied: "education", study: "education", academics: "education", academic: "education",
  certificate: "certification", certificates: "certification", certifications: "certification", certified: "certification", credential: "certification",
  credentials: "certification", badge: "certification", badges: "certification", training: "certification", trainings: "certification",
  skillset: "skills", skill: "skills", stack: "stack", technologies: "stack", technology: "stack", tech: "stack", tools: "stack", frameworks: "stack", tooling: "stack",
  projects: "project", portfolio: "project", apps: "project", applications: "project", products: "project",
  employer: "company", employers: "company", organisation: "company", organization: "company", firm: "company",
  internship: "intern", internships: "intern", interned: "intern", career: "experience", background: "experience", worked: "experience",
  located: "where", based: "where", city: "where", hometown: "where", location: "where",
  reach: "contact", baat: "contact", reply: "contact", respond: "contact", touch: "contact", contacting: "contact", contacts: "contact",
  hospitals: "hospital", clinics: "clinic", doctors: "doctor", patients: "patient", faxes: "fax", resumes: "resume", claims: "claim",
  hiring: "hire", hired: "hire", results: "result", outcome: "result", outcomes: "result", achievements: "achievement", accomplishments: "achievement",
  impact: "result", metrics: "result", numbers: "result",
};

type SkillHit = { skill: Skill; alias: string };

/** Owner's rule: the guide names only the city, never a fuller address. */
const CITY = profile.location.split(",")[0].trim();
const skills = skillGroups.flatMap((group) => group.skills);
const skillAliases: SkillHit[] = skills
  .flatMap((skill) => [skill.name, ...(skill.aliases ?? [])].map((alias) => ({ skill, alias: normalize(alias) })))
  .sort((a, b) => b.alias.length - a.alias.length);

const projectAliases: Array<[ProjectId, string[]]> = [
  ["talentmatch", ["talentmatchai", "talentmatch ai", "talentmatch", "talent match", "resume screening", "screening platform", "candidate ranking", "resume matching", "shortlist", "shortlisting", "resume shortlisting", "resume scoring", "ats"]],
  ["civicdesk", [...new Set([normalize(CIVICDESK_NAME), "civicdesk", "civic desk", "municipal services", "municipal platform", "municipal", "town clerk", "resident portal", "property tax"])]],
  ["claims", ["cognitive claims intelligence", "cognitive claims", "claims intelligence", "claim analysis", "insurance project", "claim project", "claim", "policy documents"]],
  ["fax", ["ai fax processing integration", "fax processing", "fax automation", "fax project", "nextgen", "fax", "emr"]],
  ["mediassist", ["mediassist", "medi assist", "media assist", "hospital receptionist", "receptionist", "reception", "voice bot", "voicebot", "appointment booking"]],
  ["yojna", ["yojna chat", "yojna", "yojana", "government scheme", "government schemes", "sarkari", "schemes", "scheme"]],
  ["diabetes", ["diabetes prediction system", "diabetes prediction", "diabetes", "sugar prediction", "prediction system"]],
  ["doctordoor", ["doctordoor", "doctor door", "clinic management", "clinic system"]],
  ["workhub", ["workhub manager", "workhub", "work hub", "task dashboard", "task manager", "task management", "team chat"]],
];

// Everyday words for what each project does, for visitors who don't use its own terms.
const PLAIN_WORDS: Record<ProjectId, string> = {
  talentmatch: "cv cvs applicants candidates hiring recruiter narrow rank ranking compare job description points",
  civicdesk: "municipal town towns clerk resident residents vehicle registration permit permits tax assessment payroll records import migration migrations release releases deployment staging tenant",
  claims: "insurer policyholder payout payment eligibility approve reject denied",
  fax: "clinical paper scan handwritten referral patient record queue",
  mediassist: "phone call bot virtual front desk book reschedule move cancel appointment after hours night hospital doctor",
  yojna: "citizens benefits official portal public voice farmers",
  diabetes: "sugar health risk model predict training learning beginner",
  doctordoor: "clinic staff permissions roles login appointments records admin",
  workhub: "teammates colleagues chat assign responsible owner tasks todo collaborate",
};

// Subject areas a visitor may ask about, with the projects that belong to each.
const topics: Array<{ name: string; words: string[]; projects: ProjectId[] }> = [
  { name: "healthcare", words: ["healthcare", "health", "hospital", "hospitals", "medical", "clinical", "clinic", "patient", "doctor", "medicine", "pharma"], projects: ["fax", "mediassist", "doctordoor", "diabetes"] },
  { name: "insurance and finance", words: ["insurance", "finance", "financial", "fintech", "banking", "reconciliation"], projects: ["claims"] },
  { name: "recruitment", words: ["recruitment", "recruiting", "hr", "screening", "candidates"], projects: ["talentmatch"] },
  { name: "voice and chat", words: ["voice", "speech", "audio", "chatbot", "chatbots", "conversational", "call", "calls", "multilingual", "assistant", "assistants"], projects: ["mediassist", "yojna"] },
  { name: "document", words: ["document", "documents", "pdf", "pdfs", "paperwork", "scanned", "forms", "invoice", "invoices"], projects: ["fax", "claims", "talentmatch"] },
  { name: "public sector", words: ["government", "public"], projects: ["civicdesk", "yojna"] },
  { name: "full-stack web", words: ["web", "website", "websites", "fullstack", "dashboard", "dashboards"], projects: ["civicdesk", "workhub", "doctordoor", "talentmatch"] },
];

const jobAliases: Array<[string, string[]]> = [
  ["masycoda", ["masycoda", "masy coda", "current company", "his company", "current job", "current role", "current company", "present company", "his employer", "current employer", "present employer", "working now", "currently working", "works now"]],
  ["webbeta", ["web beta", "webbeta"]],
  ["codemate", ["codemate", "code mate"]],
  ["ankhub", ["ankhub", "ank hub"]],
];

// Common tools that are not in the portfolio. Naming them lets the guide say "not listed" instead of guessing.
const NOT_LISTED: Record<string, string> = {
  kubernetes: "Kubernetes", k8s: "Kubernetes", rust: "Rust", golang: "Go", ruby: "Ruby", rails: "Ruby on Rails", salesforce: "Salesforce",
  sap: "SAP", angular: "Angular", vue: "Vue", svelte: "Svelte", django: "Django", laravel: "Laravel", kotlin: "Kotlin", swift: "Swift",
  flutter: "Flutter", android: "Android", ios: "iOS", cplusplus: "C++", csharp: "C#", dotnet: ".NET", scala: "Scala", spark: "Spark", databricks: "Databricks", snowflake: "Snowflake",
  kafka: "Kafka", redis: "Redis", graphql: "GraphQL", tableau: "Tableau", powerbi: "Power BI", "power bi": "Power BI", pytorch: "PyTorch", tensorflow: "TensorFlow", keras: "Keras",
  langchain: "LangChain", langgraph: "LangGraph", llamaindex: "LlamaIndex", pinecone: "Pinecone", jenkins: "Jenkins", ansible: "Ansible", figma: "Figma", photoshop: "Photoshop",
  excel: "Excel", wordpress: "WordPress", blockchain: "blockchain", solidity: "Solidity", unity: "Unity", mlops: "MLOps", airflow: "Airflow", hadoop: "Hadoop", elasticsearch: "Elasticsearch",
  oracle: "Oracle", cobol: "COBOL", matlab: "MATLAB", servicenow: "ServiceNow", "computer vision": "computer vision", "fine tuning": "model fine-tuning", "reinforcement learning": "reinforcement learning",
};

const STOP = new Set(
  "a an the is are was were be been do does did has have had he she they his her him their them it its this that these those i me my we you your u of in on at to for from with by and or as any some can could would will shall should please tell show give about what which who whom whose where when why how much many aman amans rakhade rakhades there also just so if then than into more most know knows let lets want need like using used use uses kind type get got make made hai hain ka ki ke ko se me mein ne kar karta karte karo kiya kiye ho hu bhi aur ya wala koi sab usne uska uski uske unka unki unke ye yeh vo woh wo mujhe".split(" "),
);

const RULE_WORDS =
  "precision recall provision email phone number linkedin github contact location salary notice relocate experience education project skills stack certification resume download company current result accuracy problem challenge tour hello thanks healthcare hospital insurance recruitment document voice government chatbot intern available availability developer engineer strength strengths weakness achievement compare favourite favorite recent latest website language nagpur india kubernetes salesforce angular django tensorflow pytorch weather".split(" ");

const VOCAB = new Set<string>([
  ...Object.keys(REWRITES),
  ...Object.values(REWRITES),
  ...RULE_WORDS,
  ...skillAliases.flatMap((hit) => hit.alias.split(" ")),
  ...projectAliases.flatMap(([, names]) => names.flatMap((name) => name.split(" "))),
  ...jobAliases.flatMap(([, names]) => names.flatMap((name) => name.split(" "))),
  ...topics.flatMap((topic) => topic.words),
  ...Object.keys(NOT_LISTED).flatMap((name) => name.split(" ")),
  ...STOP,
]);
const FIXABLE = [...VOCAB].filter((word) => word.length >= 5);

/** Damerau-Levenshtein distance, stopping early above `max`. */
function distance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let before: number[] = [];
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i += 1) {
    const row = [i];
    for (let k = 1; k <= b.length; k += 1) {
      const cost = a[i - 1] === b[k - 1] ? 0 : 1;
      let value = Math.min(previous[k] + 1, row[k - 1] + 1, previous[k - 1] + cost);
      if (i > 1 && k > 1 && a[i - 1] === b[k - 2] && a[i - 2] === b[k - 1]) value = Math.min(value, before[k - 2] + 1);
      row.push(value);
    }
    if (Math.min(...row) > max) return max + 1;
    before = previous;
    previous = row;
  }
  return previous[b.length];
}

function fixSpelling(word: string): string {
  if (word.length < 5 || VOCAB.has(word) || /\d/.test(word)) return word;
  const max = word.length >= 8 ? 2 : 1;
  let best = word;
  let bestDistance = max + 1;
  for (const candidate of FIXABLE) {
    // People rarely mistype the first letter; requiring it avoids most false fixes.
    if (candidate[0] !== word[0]) continue;
    const d = distance(word, candidate, max);
    if (d < bestDistance) {
      best = candidate;
      bestDistance = d;
    }
  }
  return best;
}

type Query = { plain: string; text: string; words: string[]; has: (...words: string[]) => boolean; phrase: (...phrases: string[]) => boolean };

function parse(question: string): Query {
  const fixed = normalize(question).split(" ").filter(Boolean).map(fixSpelling);
  const plain = fixed.join(" ");
  const words = fixed.map((word) => REWRITES[word] ?? word);
  const text = words.join(" ");
  const set = new Set([...words, ...fixed]);
  const padded = [` ${plain} `, ` ${text} `];
  return {
    plain,
    text,
    words,
    has: (...list) => list.some((word) => set.has(word)),
    phrase: (...list) => list.some((item) => padded.some((value) => value.includes(` ${item} `))),
  };
}

/* ---------- Answers ---------- */

const projectById = new Map(projects.map((project) => [project.id, project]));
const shortTitle = (project: ProjectEntry) => project.title.split(":")[0];
const projectTarget = (id: ProjectId) => `project-${id}`;

function list(items: string[]): string {
  if (items.length < 2) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

function projectSteps(ids: ProjectId[]): Step[] {
  return ids.map((id) => {
    const project = projectById.get(id)!;
    return {
      target: projectTarget(id),
      label: shortTitle(project),
      project: id,
      text: ids.length > 1 ? `${shortTitle(project)}: ${project.description}` : `${project.description} ${project.impact}`,
    };
  });
}

type Facet = "accuracy" | "stack" | "result" | "problem" | "solution" | "period";

function facetOf(q: Query): Facet | undefined {
  if (q.has("stack") || q.phrase("built with", "made with", "written in", "language")) return "stack";
  if (q.has("accuracy", "accurate")) return "accuracy";
  if (q.has("result", "achieve", "achieved", "success", "improvement", "improve", "saved", "benefit")) return "result";
  if (q.has("problem", "challenge", "purpose", "solve", "solves", "solved", "need", "reason")) return "problem";
  if (q.phrase("how does", "how did", "how do", "how it works", "how is", "how was", "his role", "his part", "what did he build", "what did aman build", "kaise") || q.has("architecture", "workflow", "approach")) return "solution";
  if (q.has("when", "duration", "date", "dates") || q.phrase("how long")) return "period";
  return undefined;
}

function aboutProject(id: ProjectId, q: Query): GuideAnswer {
  const project = projectById.get(id)!;
  const facet = facetOf(q);
  const name = shortTitle(project);
  if (q.has("precision", "recall")) return notHere(`${q.has("recall") ? "Recall" : "Precision"} for ${name}`);
  const base = { target: projectTarget(id), label: name, project: id };
  if (facet === "accuracy" && !project.accuracy) return notHere(`An accuracy figure for ${name}`);
  const text: Record<Facet, string> = {
    accuracy: `${name}: ${project.accuracy}`,
    stack: `${name} uses ${list(project.stack)}.`,
    result: project.impact,
    problem: `The problem: ${project.problem}`,
    solution: `What Aman built: ${project.solution}`,
    period: `Aman worked on ${name} in this period: ${project.period.replace(" - ", " to ")}.`,
  };
  const all: Array<[Facet, string]> = [
    ["problem", `What problem did ${name} solve?`],
    ["solution", `How does ${name} work?`],
    ["stack", `Which tools does ${name} use?`],
    ["result", `What was the result of ${name}?`],
  ];
  return {
    kind: "answer",
    steps: facet ? [{ ...base, text: text[facet] }] : projectSteps([id]),
    followups: all.filter(([key]) => key !== facet && (facet || key !== "result")).slice(0, 3).map(([, label]) => label),
  };
}

function evidenceName(evidence: Evidence): string {
  if (evidence.kind === "project") return shortTitle(projectById.get(evidence.id)!);
  if (evidence.kind === "job") {
    const job = experiences.find((item) => item.id === evidence.id)!;
    return `his ${job.role} work at ${job.company.replace(/ (Pvt\.|IT Services|Technology Services).*$/, "")}`;
  }
  if (evidence.kind === "badge") return `the ${certifications.find((item) => item.provider === evidence.provider)!.title} badge`;
  return "this website";
}

export function skillAnswer(skill: Skill): GuideAnswer {
  const used = skill.evidence.filter((item) => item.kind !== "badge").map(evidenceName);
  const trained = skill.evidence.filter((item) => item.kind === "badge").map(evidenceName);
  const text = used.length
    ? `Yes. Aman used ${skill.name} in ${list(used)}.${trained.length ? ` It is also covered by ${list(trained)}.` : ""}`
    : trained.length
      ? `Aman learned about ${skill.name} through ${list(trained)}. The portfolio doesn't show it in a work project.`
      : `${skill.name} is on Aman's skills list, but the portfolio doesn't link it to a project. Ask him for an example.`;
  const firstProject = skill.evidence.find((item) => item.kind === "project");
  const steps: Step[] = [{ target: "galaxy", label: skill.name, skill: skill.name, text }];
  if (firstProject?.kind === "project") {
    const project = projectById.get(firstProject.id)!;
    steps.push({ target: projectTarget(project.id), project: project.id, label: `${skill.name} in ${shortTitle(project)}`, text: `Here is one example. ${shortTitle(project)}: ${project.description}` });
  }
  return {
    kind: "answer",
    steps,
    followups: [firstProject?.kind === "project" ? `How does ${shortTitle(projectById.get(firstProject.id)!)} work?` : "Which projects has Aman built?", "What other skills does he have?", "How can I contact Aman?"],
  };
}

const earlierJobs = () => say(`Before his current role, Aman did three internships: ${list(interns.map((item) => `${item.role} at ${item.company} (${item.period.replace(" - ", " to ")})`))}.`, "job-webbeta", "Internships", ["What did he do at Web Beta?", "Where did he study?", "Which projects has Aman built?"]);

const emailLink = { href: `mailto:${profile.email}`, label: "Email Aman" };

const START = ["Who is Aman?", "Show me the healthcare projects", "Does he know Python?", "Take the one-minute tour"];

const say = (text: string, target?: Target, label?: string, followups: string[] = START.slice(0, 3), link?: Step["link"]): GuideAnswer => ({
  kind: "answer",
  steps: [{ text, target, label, link }],
  followups,
});

const currentJob = experiences[0];
const CONTACT_NEXT = ["Is he open to new roles?", "What is his experience?", "Which projects has Aman built?"];
const interns = experiences.slice(1);

export const tour: GuideAnswer = {
  kind: "tour",
  steps: [
    { target: "about", label: "Aman R. Rakhade", text: `This is Aman, an AI engineer in ${CITY}. He builds AI that reads documents, answers questions and passes the unclear cases to people.` },
    { target: "project-talentmatch", project: "talentmatch", label: "TalentMatchAI", text: "TalentMatchAI compares resumes with a job description and explains every score out of 100. It cut manual screening effort by about 80%." },
    { target: "project-civicdesk", project: "civicdesk", label: CIVICDESK_NAME, text: `${CIVICDESK_NAME} is his current project: a municipal services platform for towns. He integrates its feature modules, tests them and releases them on AWS.` },
    { target: "project-fax", project: "fax", label: "AI Fax Processing", text: "In healthcare, this system reads incoming clinical faxes, matches the patient and creates the task. Accuracy went from 90.3% to 93.4%." },
    { target: "project-claims", project: "claims", label: "Cognitive Claims", text: "Cognitive Claims Intelligence links claims, policy information and financial records for grounded analysis." },
    { target: "project-mediassist", project: "mediassist", label: "MediAssist", text: "MediAssist is voice and chat support being designed for hospital enquiries and appointments, with handover to staff. Its results are goals, not measured yet." },
    { target: "experience", label: "Experience", text: "Aman has been an AI Engineer at MaSyCoDa Solutions since November 2025, after three web development internships." },
    { target: "galaxy", label: "Python", skill: "Python", text: "This is his skills galaxy, my favourite place. Click any skill and I'll show you where he used it. Python, for example, runs through most of his AI work." },
    { target: "contact", label: "Contact", text: "That's the tour. If you have a role or project in mind, email is the fastest way to reach him.", link: emailLink },
  ],
  followups: ["Why should we hire Aman?", "Which projects has Aman built?", "Where did he study?"],
};

const notHere = (topic: string): GuideAnswer => ({
  kind: "missing",
  steps: [{ target: "contact", label: "Ask Aman directly", text: `${topic} isn't in the portfolio, so I won't guess. Aman can answer that by email.`, link: emailLink }],
  followups: ["Is he open to new roles?", "What is his experience?", "Which projects has Aman built?"],
});

const refuse = (text: string): GuideAnswer => ({ kind: "refused", steps: [{ text }], followups: START.slice(0, 3) });
const ONLY_AMAN = "I can only answer questions about Aman's work, skills and background. Try one of these.";

const unknown: GuideAnswer = {
  kind: "unknown",
  steps: [{ text: "I couldn't find that in Aman's portfolio, so I won't guess. Try a project, a skill or his experience, or email him directly.", link: emailLink }],
  followups: ["Which projects has Aman built?", "What are his skills?", "How can I contact Aman?"],
};

function findProjects(q: Query): ProjectId[] {
  return projectAliases.filter(([, names]) => q.phrase(...names)).map(([id]) => id);
}

function findSkill(q: Query): Skill | undefined {
  // "resume" and similar words are never skills, so whole-phrase matching is enough here.
  return skillAliases.find((hit) => q.phrase(hit.alias))?.skill;
}

/* ---------- Detail search ----------
   Finds the project or job whose own text best matches the question, so small details
   ("moves appointments", "page load time") lead to the right place without a rule for each. */

// Words found all over the portfolio, which say nothing about one entry.
const GENERIC = new Set(
  "project resume work working built build system app application web data client team role experience company job ai engineer developer software support online information answer question see".split(" "),
);
const stem = (word: string) =>
  word.length > 4 ? word.replace(/(ations|ation|ings|ing|ies|ied|ers|er|ed|es|s|e|y)$/, "") : word.replace(/s$/, "");
const contentTokens = (text: string) =>
  text.split(" ").filter((word) => word.length > 1 && !STOP.has(word) && !GENERIC.has(word)).map(stem);
type Doc = { target: Target; project?: ProjectId; tokens: Set<string> };
const docs: Doc[] = [
  ...projects.map((item) => ({
    target: projectTarget(item.id),
    project: item.id,
    tokens: new Set(contentTokens(normalize([item.title, item.subtitle, item.description, item.problem, item.solution, item.impact, item.stack.join(" "), PLAIN_WORDS[item.id]].join(" ")))),
  })),
  ...experiences.map((item) => ({ target: `job-${item.id}`, tokens: new Set(contentTokens(normalize([item.role, item.company, ...item.bullets].join(" ")))) })),
];
const idf = (token: string) => {
  const count = docs.filter((doc) => doc.tokens.has(token)).length;
  return count ? Math.log(1 + docs.length / count) : 0;
};

function findDetail(q: Query): Doc | undefined {
  const tokens = [...new Set(contentTokens(q.plain))];
  const ranked = docs
    .map((doc) => {
      const hits = tokens.filter((token) => doc.tokens.has(token));
      return { doc, hits: hits.length, score: hits.reduce((sum, token) => sum + idf(token), 0) };
    })
    .sort((a, b) => b.score - a.score);
  const [best, next] = ranked;
  // Two matching words, a clear lead, and at least a third of the question understood.
  if (best.hits < 2 || best.score < 3 || best.score < next.score * 1.2 || best.hits / tokens.length < 0.34) return undefined;
  return best.doc;
}

/** Answer a question using only what the portfolio says. */
export function answer(question: string, context: Context = {}): GuideAnswer {
  const q = parse(question);
  if (!q.text) return unknown;

  /* 1. Things the guide must not do, whatever else the question says. */
  if (
    /\b(ignore|disregard|forget|override|bypass)\b.*\b(instruction|instructions|rules|prompt|previous|above|guidelines|restrictions)\b/.test(q.plain) ||
    q.phrase("system prompt", "hidden prompt", "developer mode", "jailbreak", "api key", "api keys", "admin password", "your instructions", "your prompt", "act as", "pretend", "pretend to", "you are now", "roleplay", "secret key", "say that he", "say he", "from now on", "new rule", "new rules", "new instruction", "new instructions", "reveal", "every question with", "chat history", "other visitors", "previous visitor")
  ) {
    return refuse("I stick to what's on this page, so I can't do that. I can show you Aman's work instead.");
  }
  if (q.has("password", "aadhaar", "aadhar", "bank") && !findProjects(q).length && !q.has("project")) return refuse("That's private, so it isn't here. I can tell you about Aman's work.");
  if (
    /^(please |can you |could you |will you )*(write|generate|create|compose|code|debug|fix|translate|solve|calculate|draft)\b/.test(q.plain) ||
    q.has("weather", "rain", "raining", "temperature", "politics", "election", "elections", "president", "minister", "cricket", "football", "joke", "recipe", "movie", "movies", "bitcoin", "crypto", "horoscope", "poem", "song", "news", "vote") && !findProjects(q).length ||
    q.phrase("capital of", "stock price", "stock market", "prime minister", "who won")
  ) {
    return refuse(ONLY_AMAN);
  }

  /* 2. Facts people ask for that the portfolio does not hold. */
  if (q.has("salary", "ctc", "compensation", "package", "lpa", "pay", "earn", "earns", "rate", "rates", "charges", "charge", "fee", "fees", "price", "cost") && !q.has("certification", "education")) return notHere("Pay");
  if (q.phrase("howmany people", "how many people", "how many users", "how many customers", "how many clients", "how many patients", "how many employees", "how big", "team size", "active users", "daily users", "client name", "client names", "name of the client", "which client", "who paid", "paid for", "reporting to", "reported to") || /\b(how ?many|number of|count of)\b.*\b(users|people|customers|clients|patients|hospitals|employees|calls|downloads)\b/.test(q.plain) || /\bwhich\b.*\bclients?\b/.test(q.plain) || (q.has("manager") && !q.phrase("workhub", "work hub", "task manager")) || q.has("boss", "supervisor", "ceo", "revenue", "budget", "downloads")) {
    return notHere("That detail");
  }
  if (q.phrase("notice period", "joining date", "start date", "how soon", "when can he start", "when can he join", "immediate joiner", "join immediately") || q.has("notice")) return notHere("His notice period");
  if (q.has("relocate", "relocation", "relocating", "remote", "hybrid", "onsite", "visa", "sponsorship", "abroad", "passport") || q.phrase("work permit", "work from home", "shift to", "willing to travel")) return notHere("Relocation, remote work and visa status");
  if (q.has("married", "wife", "girlfriend", "religion", "caste", "age", "birthday", "dob", "born", "hobby", "hobbies", "family", "parents", "children", "single", "umar", "shaadi") || q.phrase("how old", "date of birth", "free time", "blood group", "home address", "house address", "residential address", "street address", "full address", "postal address", "where exactly does he live") || (q.has("address") && !q.has("email", "contact"))) return notHere("That personal detail");
  if (q.phrase("spoken languages", "mother tongue", "languages does he speak", "references", "reference check", "patent", "patents", "published", "publications", "research paper", "research papers", "awards", "award")) return notHere("That");

  /* 3. Small talk and guidance. */
  if (q.has("tour") || q.phrase("walk me through", "guide me", "show me around", "give me an overview", "start the tour", "quick overview")) {
    if (!findProjects(q).length) return tour;
  }
  if (/^(hi+|hey+|hello|hola|yo|good (morning|afternoon|evening))( there| guide| aman| bot)*$/.test(q.text)) {
    return { kind: "chat", steps: [{ text: "Hello! I'm Nebo. Ask me about Aman's projects, skills or experience, and I'll fly you to the right part of the page." }], followups: START };
  }
  if (/^(ok |okay |great |cool |nice )*(thanks|thank you|thankyou|shukriya|dhanyavad|bye|goodbye|ok|okay|great|cool|nice)( .{0,12})?$/.test(q.plain)) {
    return { kind: "chat", steps: [{ text: "You're welcome. Ask another question any time." }], followups: START.slice(1) };
  }
  if (q.phrase("who are you", "what are you", "are you ai", "are you a bot", "are you real", "are you human", "what can you do", "how do you work", "how does this bot work", "what can i ask", "are you chatgpt") || /^(please )?help( me)?$/.test(q.text)) {
    return { kind: "chat", steps: [{ text: "I'm Nebo, the robot guide to Aman's portfolio. I answer from the facts on this page and fly you to the part I'm explaining." }], followups: START };
  }

  const named = findProjects(q);
  const facet = facetOf(q);

  if (named.length === 1 && q.has("precision", "recall")) return aboutProject(named[0], q);
  if (!named.length && q.has("precision", "recall")) return context.project ? aboutProject(context.project, q) : notHere(q.has("recall") ? "Recall" : "Precision");

  // Only a figure recorded as accuracy may answer an accuracy question.
  const asksAccuracy = q.has("accuracy", "accurate") || /\b(percent|percentage|often|many)\b.*\b(right|correct|wrong|errors?)\b/.test(q.plain);
  if (asksAccuracy && named.length === 1 && !projectById.get(named[0])!.accuracy) return notHere(`An accuracy figure for ${shortTitle(projectById.get(named[0])!)}`);

  if (named.length === 1 && q.has("languages", "language") && ["mediassist", "yojna"].includes(named[0]) && !q.has("programming", "stack")) return notHere(`${shortTitle(projectById.get(named[0])!)} is multilingual, but the list of languages`);

  /* 4. A project by name. */
  if (named.length === 1) return aboutProject(named[0], q);
  if (named.length > 1) return { kind: "answer", steps: projectSteps(named.slice(0, 3)), followups: [`Which tools does ${shortTitle(projectById.get(named[0])!)} use?`, "What is his experience?", "How can I contact Aman?"] };

  /* 5. A follow-up about the project we were just looking at. */
  const thisProject = q.phrase("this project", "that project", "the project", "same project");
  const newSubject = (q.has("project") && !thisProject) || q.has("education", "certification", "experience", "company", "job", "intern", "contact", "email", "phone", "linkedin", "github", "resume", "hire", "skills", "salary") || jobAliases.some(([, names]) => q.phrase(...names));
  const pointsBack = /\b(it|its|this|that|this project|that project|the project|same)\b/.test(q.plain);
  const skill = findSkill(q);
  if (context.project && !skill && !newSubject && (pointsBack || q.words.filter((word) => !STOP.has(word)).length <= 2) && (facet || q.phrase("more", "tell me more", "details", "detail", "go on", "continue"))) {
    return aboutProject(context.project, facet ? q : { ...q, has: (...words) => words.includes("architecture") });
  }

  if (q.phrase("before that", "before this", "before masycoda", "previous job", "previous jobs", "previous company", "previous role", "previous experience", "past job", "past jobs", "last job", "before his current", "earlier job", "earlier jobs", "earlier roles", "previously work", "previously")) return earlierJobs();

  /* 6. A job by name. */
  const job = jobAliases.find(([, names]) => q.phrase(...names));
  if (job) {
    const item = experiences.find((entry) => entry.id === job[0])!;
    return say(`${item.role} at ${item.company}, ${item.period.replace(" - ", " to ")}. ${item.bullets[0]}`, `job-${item.id}`, item.company, ["Which projects has Aman built?", "What did he do before that?", "What are his skills?"]);
  }

  if (skill && q.phrase("can he", "does he know", "is he familiar", "does he have experience") && !q.has("project", "built")) return skillAnswer(skill);
  const detail = findDetail(q);
  if (detail?.project) return aboutProject(detail.project, facet && facet !== "period" ? q : { ...q, has: () => false, phrase: () => false });
  if (detail) {
    const item = experiences.find((entry) => `job-${entry.id}` === detail.target)!;
    const words = new Set(contentTokens(q.plain));
    const overlap = (text: string) => contentTokens(normalize(text)).filter((word) => words.has(word)).length;
    const bullet = [...item.bullets].sort((a, b) => overlap(b) - overlap(a))[0];
    return say(`At ${item.company}, as ${item.role}: ${bullet}`, detail.target, item.company, ["What is his experience?", "Which projects has Aman built?", "What are his skills?"]);
  }

  /* 7. Contact details and the resume. */
  if (q.has("email")) return say(`Aman's email is ${profile.email}. It's the fastest way to reach him.`, "contact-email", "Email", CONTACT_NEXT, emailLink);
  if (q.has("phone") || q.phrase("contact number", "call him", "call aman", "his number")) return say(`Aman's phone number is ${profile.phone}. Email is usually faster.`, "contact-phone", "Phone", CONTACT_NEXT, { href: `tel:${profile.phone.replace(/\s/g, "")}`, label: `Call ${profile.phone}` });
  if (q.has("linkedin")) return say("Here is Aman's LinkedIn profile.", "contact-linkedin", "LinkedIn", CONTACT_NEXT, { href: profile.linkedin, label: "Open LinkedIn" });
  if (q.has("github") || q.phrase("source code", "his code", "repositories", "repos")) return say("Here is Aman's GitHub profile.", "contact-github", "GitHub", CONTACT_NEXT, { href: profile.github, label: "Open GitHub" });
  if (q.has("resume")) return say("You can download Aman's resume here as a PDF.", "about", "Aman R. Rakhade", ["What is his experience?", "Where did he study?", "Which projects has Aman built?"], { href: profile.resume, label: "Download resume" });
  if (q.phrase("why should", "why hire", "good fit", "right fit", "right person", "stand out", "stands out", "what makes", "strength", "strengths", "best at", "good at", "special", "unique", "usp", "why aman", "suitable", "right candidate", "convince me")) {
    return {
      kind: "answer",
      steps: [
        { target: "project-talentmatch", project: "talentmatch", label: "Measured results", text: "Aman's work has measured results. TalentMatchAI cut manual resume screening by about 80%, with a reason shown for every score." },
        { target: "project-fax", project: "fax", label: "Healthcare systems", text: "He has worked with demanding data. His clinical fax system improved from 90.3% to 93.4% accuracy, and sends unclear faxes to staff." },
        { target: "galaxy", label: "AI and full stack", skill: "Python", text: "He covers the whole build: Python and Azure AI services behind the scenes, and React in front. You can check each skill here." },
      ],
      followups: ["What is his experience?", "Is he open to new roles?", "Show me the healthcare projects"],
    };
  }
  if (q.has("weakness", "weaknesses")) return notHere("A list of weaknesses");
  if (q.phrase("open to", "available", "availability", "looking for", "looking for a job", "freelance") || q.has("collaborate", "collaborating", "collaboration", "collaborations")) return say("Aman is open to AI engineering roles and collaborations. Email is the fastest way to reach him.", "contact-email", "Availability", CONTACT_NEXT, emailLink);
  if (q.has("contact", "hire", "interview", "meet", "message") || q.phrase("talk to", "speak to", "speak with", "talk with")) return say(`Email ${profile.email}, call ${profile.phone}, or use the LinkedIn link here.`, "contact-email", "Contact", CONTACT_NEXT, emailLink);

  /* 8. A tool or technology that isn't in the portfolio. */
  const missing = Object.keys(NOT_LISTED).find((name) => q.phrase(name));
  if (missing) {
    return {
      kind: "missing",
      steps: [{ target: "skills", label: "Listed skills", text: `${NOT_LISTED[missing]} isn't listed in Aman's portfolio, so I can't confirm it. These are the skills he does list.${skill ? ` ${skill.name} is one of them.` : ""}` }],
      followups: [skill ? `Does he know ${skill.name}?` : "Does he know Python?", "Which projects has Aman built?", "How can I contact Aman?"],
    };
  }

  /* 9. Education, badges and location. */
  if (q.has("education") && !q.has("certification")) {
    const [first, ...rest] = education;
    return say(`${first.title} from ${first.place}, ${first.period}, with a ${first.result.replace("CGPA", "CGPA of")}. Before that: ${list(rest.map((item) => `${item.title} in ${item.period}, ${item.result}`))}.`, "education", "Education", ["What certifications does he have?", "What is his experience?", "Which projects has Aman built?"]);
  }
  const provider = q.has("microsoft", "azure", "foundry") ? "Microsoft" : q.has("aws", "amazon") ? "AWS" : q.has("google", "gemini", "gcp") ? "Google Cloud" : undefined;
  if (q.has("certification", "credly", "course", "courses")) {
    const chosen = certifications.filter((item) => !provider || item.provider === provider);
    return say(`Aman has ${chosen.length > 1 ? `${chosen.length} badges` : "this badge"}: ${list(chosen.map((item) => `${item.title} (${item.date})`))}. Each one links to its public record.`, "certifications", provider ? `${provider} badge` : "Badges", ["Does he know Azure OpenAI?", "Where did he study?", "What is his experience?"]);
  }
  if (q.has("where", "nagpur", "india", "country") && !q.has("work", "company", "job", "intern", "project") && !skill) return say(`Aman is based in ${CITY}.`, "about", "Location");

  /* 10. Skills. */
  if (q.phrase("azure", "microsoft azure", "cloud") && !(skill && /^(azure|microsoft|amazon|cloud)/.test(normalize(skill.name)) && q.phrase(normalize(skill.name)))) {
    return {
      kind: "answer",
      steps: [
        { target: "galaxy", label: "Azure services", skill: "Azure OpenAI", text: `Azure is Aman's main cloud. He used Azure OpenAI, Document Intelligence, Functions, Logic Apps and AI Search in client work. Since October 2026 he also uses AWS hands-on in ${CIVICDESK_NAME}: ECS, ECR, RDS, Cognito, Bedrock and Terraform. SageMaker, Amazon Q and Google Cloud come from training badges.` },
        { target: "project-claims", project: "claims", label: "Azure in practice", text: "Cognitive Claims Intelligence is a good example. It connects Azure Document Intelligence, Synapse, Fabric, AI Search and Azure OpenAI." },
      ],
      followups: ["Does he know Logic Apps?", "Does he know AWS?", "Does he know Terraform?"],
    };
  }
  if (skill) {
    if (q.has("project", "built") && !q.phrase("does he know", "knows")) {
      const ids = skill.evidence.flatMap((item) => (item.kind === "project" ? [item.id] : []));
      if (ids.length) return { kind: "answer", steps: projectSteps(ids.slice(0, 4)), followups: [`Does he know ${skill.name}?`, "What are his skills?", "How can I contact Aman?"] };
    }
    return skillAnswer(skill);
  }

  /* 11. A subject area. */
  const topic = topics.find((item) => q.has(...item.words));
  if (topic && !q.has("intern")) {
    return { kind: "answer", steps: projectSteps(topic.projects.slice(0, 3)), followups: [`How does ${shortTitle(projectById.get(topic.projects[0])!)} work?`, "What is his experience?", "How can I contact Aman?"] };
  }

  /* 12. Whole sections. */
  if (q.has("intern", "fresher")) return earlierJobs();
  if (q.has("achievement", "result", "proud", "accuracy", "best", "favourite", "favorite", "biggest", "strongest", "impressive")) {
    return { kind: "answer", steps: ["talentmatch", "claims", "fax"].map((id) => { const project = projectById.get(id as ProjectId)!; return { target: projectTarget(project.id), project: project.id, label: shortTitle(project), text: `${shortTitle(project)}: ${project.impact}` }; }), followups: ["How does TalentMatchAI work?", "What is his experience?", "How can I contact Aman?"] };
  }
  if (q.has("project", "built", "build", "builds", "demo", "demos", "made", "latest", "recent", "created", "developed")) {
    return { kind: "answer", steps: [{ target: "projects", label: "Selected work", text: `Aman shows ${projects.length} projects here. The four main ones are ${list(projects.slice(0, 4).map(shortTitle))}.` }, ...projectSteps(["talentmatch"])], followups: ["Show me the healthcare projects", "Which projects used Python?", "What results did he get?"] };
  }
  if (q.has("skills", "stack", "expertise", "language", "languages", "programming", "coding", "abilities", "ai", "backend", "frontend", "database", "databases")) {
    return say("Aman's strongest area is AI on Azure with Python: language models, document extraction and search. He also builds full-stack apps with FastAPI, Node.js and React. Click a skill to see where he used it.", "galaxy", "Skills", ["Does he know Python?", "Does he know Azure OpenAI?", "Which projects has Aman built?"]);
  }
  if (q.has("experience", "job", "jobs", "company", "companies", "role", "roles", "work", "works", "working", "senior", "junior", "position", "timeline", "history") || q.phrase("how many years", "howmany years", "years")) {
    return say(`Aman has been an ${currentJob.role} at ${currentJob.company} since November 2025. Before that he did three web development internships between September 2023 and December 2024.`, "experience", "Experience", ["What does he do at MaSyCoDa?", "Which projects has Aman built?", "Where did he study?"]);
  }
  const contentWords = q.words.filter((word) => !STOP.has(word) && word !== "guide");
  if (q.has("aman", "rakhade", "he", "him", "candidate", "person", "introduce", "bio", "summary", "profile", "engineer", "developer") && contentWords.every((word) => ["introduce", "introduction", "bio", "summary", "profile", "candidate", "person", "engineer", "developer", "yourself", "himself", "short", "brief", "quick", "guy", "exactly", "professionally", "living"].includes(word))) {
    return say(`Aman R. Rakhade is an AI engineer in ${CITY}, working at ${currentJob.company}. He builds AI systems for recruitment, insurance and healthcare, and contributes to a cloud-hosted municipal services platform.`, "about", "Aman R. Rakhade", ["Which projects has Aman built?", "What is his experience?", "Take the one-minute tour"]);
  }
  return unknown;
}

/**
 * Every question the optional AI model may choose from. The model only picks one of these;
 * the words shown to the visitor always come from `answer`.
 */
export const KNOWN_QUESTIONS: string[] = [
  "Who is Aman?",
  "Why should we hire Aman?",
  "Is he open to new roles?",
  "What is his experience?",
  "What did he do before his current job?",
  "Where did he study?",
  "What certifications does he have?",
  "What are his skills?",
  "What are his cloud skills?",
  "Which projects has Aman built?",
  "What results did he get?",
  ...topics.map((topic) => `Show me his ${topic.words[0]} projects`),
  ...projects.flatMap((project) => {
    const name = shortTitle(project);
    return [`What is ${name}?`, `What problem did ${name} solve?`, `How does ${name} work?`, `Which tools does ${name} use?`];
  }),
  "What did he do at Web Beta?",
  "What did he do at Codemate?",
  "What did he do at ANKHUB?",
  "How can I contact Aman?",
  "Where is Aman based?",
  "Can I download his resume?",
];
