export type ProjectId =
  | "talentmatch" | "civicdesk" | "claims" | "fax" | "mediassist" | "yojna" | "diabetes" | "doctordoor" | "workhub";

// All portfolio projects have a Galaxy demo.
export type GameProjectId = ProjectId;

/** CivicDesk is a stand-in name that keeps the client unnamed. Change it here only: the card, case study, planet and Nebo read it from here. */
export const CIVICDESK_NAME = "CivicDesk";

export type ProjectEntry = {
  id: ProjectId;
  title: string;
  subtitle: string;
  period: string;
  description: string;
  problem: string;
  solution: string;
  impact: string;
  /** Only when the project reports an accuracy figure. Other results are not accuracy. */
  accuracy?: string;
  stack: string[];
  href?: string;
  /** Shown inside "Explore project". */
  images?: Array<{ src: string; alt: string; caption: string; width: number; height: number }>;
};

export const profile = {
  name: "Aman R. Rakhade",
  title: "AI Engineer",
  location: "Nagpur, India",
  portrait: "/Aman_Photo.webp",
  /** The same picture with a dark wall, for dark mode. */
  portraitNight: "/Aman_Photo_night.webp",
  email: "amanrakhade14@gmail.com",
  phone: "+91 9637799513",
  linkedin: "https://www.linkedin.com/in/aman-rakhade-0a9488319",
  github: "https://github.com/Aman14150",
  resume: "/Aman_Rakhade_Resume.pdf",
  heroSummary:
    "I build production AI workflows on Azure (document extraction, semantic search and agent-assisted automation) and deliver full-stack web platforms on AWS, for recruitment, insurance, healthcare and municipal teams.",
  availability: "Open to AI engineering roles and collaborations. The fastest way to reach me is email.",
};

export const navigation = [
  { label: "About", href: "#about" },
  { label: "Projects", href: "#projects" },
  { label: "Experience", href: "#experience" },
  { label: "Skills", href: "#skills" },
  { label: "Contact", href: "#contact" },
];

export const experiences = [
  {
    id: "masycoda",
    company: "MaSyCoDa Solutions Pvt. Ltd.",
    role: "AI Engineer",
    period: "Nov 2025 - Present",
    bullets: [
      "Build AI applications for recruitment and healthcare, including resume screening, claims analysis, and clinical document processing.",
      "Develop Python APIs and automated workflows to extract information, match records, and route documents for review, with validation and error handling.",
      "Develop a multi-tenant municipal services platform (Next.js, Fastify, PostgreSQL): integrate feature modules, fix sign-in and data import, test, and release on AWS with Docker, ECS and Terraform.",
      "Work on multilingual voice assistance for hospital enquiries and appointments, connecting AI services with business systems and user interfaces.",
    ],
  },
  {
    id: "webbeta",
    company: "Web Beta Pvt. Ltd.",
    role: "Web Developer Intern",
    period: "Jul 2024 - Dec 2024",
    bullets: [
      "Delivered responsive web applications using MERN, PHP, SQL, HTML, CSS, and JavaScript across client-facing modules.",
      "Improved page load time by 25% through UI optimization and responsive design improvements.",
      "Built REST APIs for data retrieval used by the client-facing modules.",
    ],
  },
  {
    id: "codemate",
    company: "Codemate IT Services (OPC) Pvt. Ltd.",
    role: "MERN Stack Developer Intern",
    period: "Jan 2024 - Apr 2024",
    bullets: [
      "Built full-stack features using MongoDB, Express.js, React.js, and Node.js across CRUD workflows.",
      "Applied REST API design principles to support clean client-server integration.",
    ],
  },
  {
    id: "ankhub",
    company: "ANKHUB Technology Services",
    role: "Frontend Developer Intern",
    period: "Sep 2023 - Oct 2023",
    bullets: [
      "Built responsive interfaces using HTML, CSS, JavaScript, and Bootstrap for user-facing web experiences.",
      "Improved layout, interaction quality, and frontend performance on user-facing pages.",
    ],
  },
];

export const projects: ProjectEntry[] = [
  {
    id: "talentmatch",
    title: "TalentMatchAI",
    subtitle: "AI resume screening platform",
    period: "Jan 2026 - Feb 2026",
    description:
      "A recruiter workflow that turns unstructured resumes into ranked shortlists with clear scoring and faster review.",
    problem:
      "Resumes arrived in different formats, making manual comparison slow and inconsistent.",
    solution:
      "Extracted text from each resume, matched the candidate's skills and experience against the job's requirements, and turned the match into a score out of 100. The breakdown shows which requirements were met and which were missing, so a recruiter can check the reasons, compare candidates and make the decision.",
    impact: "Reduced manual screening effort by ~80%, with an explainable 100-point score for every candidate.",
    stack: ["Python", "FastAPI", "React", "Azure OpenAI", "Document Intelligence", "Azure Web App"],
    images: [
      { src: "/talentmatch-ranking.webp", alt: "TalentMatchAI screen with candidates ranked by score", caption: "Candidates ranked against a job description. App screen with made-up candidates.", width: 1480, height: 801 },
      { src: "/talentmatch-why.webp", alt: "TalentMatchAI screen explaining the score of one candidate", caption: "The reasons behind one score. App screen with made-up data.", width: 760, height: 716 },
    ],
    // The previous public demo returns HTTP 403; direct visitors to Contact.
  },
  {
    id: "civicdesk",
    // Stand-in name: change CIVICDESK_NAME and the card, case study, planet and Nebo all follow.
    title: CIVICDESK_NAME,
    subtitle: "Municipal services platform for towns · Current project",
    period: "Oct 2026 - Present",
    description:
      "A multi-tenant platform: residents use an online portal, and town staff handle property tax, assessment, permits, vehicle registration, finance, payroll and town records, with each town's data kept separate. An AI assistant that answers staff questions about their own town's records has been released to staging.",
    problem:
      "Town departments need one place for resident services and staff work, with every town's data kept apart, access limited by role, and a safe way to bring in records from older systems.",
    solution:
      "Integrates feature modules into the main branch and runs releases as a full-stack developer. Integrated an AI assistant on Amazon Bedrock and released it to staging: it answers only from 44 approved, read-only database queries and never writes SQL or changes data. Fixed resident and staff sign-in on two Amazon Cognito user pools, made the admin console safer, hardened data import from three vendor formats, and plans database releases across 118 migrations. The platform is built spec-driven: from client specs and an API contract, with AI coding agents, human review, tests and controlled releases.",
    impact:
      "Integrated 10 feature modules and made 139 merges and 373 of the project's 1,387 commits. 173 of them include tests, and automated reports cover 49 acceptance cases.",
    stack: ["Next.js", "React", "TypeScript", "Node.js", "Fastify", "REST APIs", "OpenAPI", "PostgreSQL", "PostGIS", "AWS ECS", "Amazon ECR", "Amazon RDS", "Amazon Cognito", "Amazon Bedrock", "Docker", "Terraform", "GitHub Actions", "Vitest", "Playwright", "Azure DevOps"],
  },
  {
    id: "fax",
    title: "AI Fax Processing Integration",
    subtitle: "Clinical fax intake and NextGen workflow integration",
    period: "Feb 2026 - Dec 2026",
    description:
      "An automated clinical fax workflow for classification, extraction, patient matching, and task routing.",
    problem:
      "Manual fax review and inconsistent patient information slowed routing and increased the risk of incomplete records.",
    solution:
      "Each incoming fax is classified by document type, then patient details are extracted and matched to an existing patient record. Clear faxes become NextGen tasks routed to the right place; incomplete or unclear documents go to staff for review instead of being guessed.",
    impact: "Solution accuracy improved from 90.3% to 93.4%, with unclear documents routed to staff review.",
    accuracy: "Solution accuracy improved from 90.3% to 93.4%.",
    stack: ["Azure AI Content Understanding", "Logic Apps", "Azure Functions", "OneLake", "SQL Server", "NextGen EMR"],
    images: [
      { src: "/fax-read.webp", alt: "Faxed referral letter with its document type, patient details and department picked out", caption: "A fax is classified, read and matched to a patient. Illustration with sample data.", width: 1200, height: 750 },
      { src: "/fax-route.webp", alt: "Clear faxes becoming tasks while unclear faxes go to staff for review", caption: "Clear faxes become tasks; unclear ones go to staff. Illustration with sample data.", width: 1200, height: 750 },
    ],
  },
  {
    id: "claims",
    title: "Cognitive Claims Intelligence",
    subtitle: "AI analysis for claims, policies, and financial documents",
    period: "Jan 2026 - May 2026",
    description:
      "A searchable claims workspace connecting policy information, claim decisions, and financial summaries.",
    problem:
      "Fragmented claims, policy, and financial records required extensive manual investigation and made decisions difficult to explain.",
    solution:
      "Extracted key fields from claim documents and linked each claim to its policy and financial records in one searchable workspace. Answers are retrieved with their source records, so teams could check eligibility, understand a decision and prepare a payment summary.",
    impact: "The project reported 99.8% accuracy, with standardized outputs for reporting and reconciliation.",
    accuracy: "The project reported 99.8% accuracy.",
    stack: ["SharePoint", "Azure Document Intelligence", "Synapse", "Data Lake", "Microsoft Fabric", "Azure AI Search", "Azure OpenAI"],
    images: [
      { src: "/claims-extract.webp", alt: "Claim form fields linked to a claim record, a policy record and a finance record", caption: "Key fields are read and linked into one case. Illustration with sample data.", width: 1200, height: 750 },
      { src: "/claims-workspace.webp", alt: "Search workspace explaining why a claim was partly approved, with sources and a payment summary", caption: "A question answered with its sources and payment summary. Illustration with sample data.", width: 1200, height: 750 },
    ],
  },
  {
    id: "mediassist",
    title: "MediAssist: Intelligent Hospital Receptionist",
    subtitle: "Multilingual patient support through voice and chat",
    period: "2026",
    description:
      "A hospital assistant for patient enquiries, doctor discovery, appointments, and department routing.",
    problem:
      "Routine patient calls occupied reception teams and contributed to missed calls and longer wait times.",
    solution:
      "Designing voice and chat support for hospital questions, doctor availability, and appointment booking or changes, with handoff to staff when the assistant can't help.",
    impact: "Goal: take routine enquiries, doctor lookups and bookings off the reception desk, with handoff to staff. These are design goals; no measured results are published yet.",
    stack: ["ElevenLabs", "RAG", "Azure Functions", "Azure Table Storage", "Microsoft Graph", "Microsoft 365 Calendar"],
  },
  {
    id: "yojna",
    title: "Yojna Chat",
    subtitle: "Multilingual government schemes assistant",
    period: "Feb 2025 - May 2025",
    description:
      "A public-information assistant built to make official scheme guidance easier to discover in text and voice.",
    problem:
      "Government scheme information was fragmented, hard to search, and less accessible for multilingual users.",
    solution:
      "Built a multilingual RAG assistant with live portal scraping, speech recognition, and text-to-speech.",
    impact: "Answers scheme questions in text or voice, using information scraped live from official portals.",
    stack: ["Python", "OpenAI GPT API", "QDrant", "Whisper", "TTS", "Crawl4AI"],
  },
  {
    id: "diabetes",
    title: "Diabetes Prediction System",
    subtitle: "Learning project: ML web application",
    period: "Oct 2025",
    description:
      "A beginner machine-learning project that puts a trained classifier behind a simple web app.",
    problem:
      "I wanted hands-on practice taking a model from training to a working web application.",
    solution:
      "Trained a Random Forest classifier and served it through a Flask app with a prediction form, a results dashboard, and MySQL-stored records.",
    impact: "End-to-end ML basics in one app: model training, inference behind a web form, and stored results.",
    stack: ["Python", "Flask", "MySQL", "JavaScript", "HTML5", "CSS3"],
    // Public demo timed out during review; use the contact action until reliable.
  },
  {
    id: "doctordoor",
    title: "DoctorDoor",
    subtitle: "Clinic management system",
    period: "Aug 2025",
    description:
      "An operational dashboard for clinic workflows with role-based access and appointment management.",
    problem:
      "Clinic operations needed cleaner appointment handling and stronger access control across staff workflows.",
    solution:
      "Built a Spring Boot system with role-based login, CRUD modules, dashboards, and optimized service-layer queries.",
    impact: "Appointments, staff, and records managed from one dashboard with role-based access.",
    stack: ["Java", "Spring Boot", "Hibernate", "MySQL", "JavaScript"],
  },
  {
    id: "workhub",
    title: "WorkHub Manager",
    subtitle: "Collaborative task dashboard",
    period: "Nov 2024 - Dec 2024",
    description:
      "A team productivity dashboard built around tracking, collaboration, and secure access.",
    problem:
      "Teams needed a shared task workflow with clear ownership, chat, and role-based access.",
    solution:
      "Built a MERN dashboard with task management, authentication, role controls, and socket-based communication.",
    impact: "Task tracking, team chat, and role-based access in one shared dashboard.",
    stack: ["React", "Node.js", "Express", "MongoDB", "Bootstrap"],
  },
];

export const education = [
  {
    title: "B.Tech in Artificial Intelligence",
    place: "G H Raisoni College of Engineering and Management, Nagpur",
    period: "2025",
    result: "CGPA 7.9/10",
  },
  { title: "Higher Secondary (HSC)", place: "Shri Vidyavati Deodia High School & College, Nagpur", period: "2021", result: "85.67%" },
  { title: "Secondary School (SSC)", place: "Bhonsala Military School, Nagpur", period: "2019", result: "82.20%" },
];

// Where a skill was used. Only list a project or job if its own text names the skill.
export type Evidence =
  | { kind: "project"; id: ProjectId }
  | { kind: "job"; id: string }
  | { kind: "badge"; provider: string }
  | { kind: "site" };
export type Skill = { name: string; logo?: string; aliases?: string[]; evidence: Evidence[] };
export type SkillGroup = { title: string; note?: string; skills: Skill[] };

const p = (...ids: ProjectId[]): Evidence[] => ids.map((id) => ({ kind: "project", id }));
const j = (...ids: string[]): Evidence[] => ids.map((id) => ({ kind: "job", id }));
const badge = (provider: string): Evidence[] => [{ kind: "badge", provider }];
const site: Evidence[] = [{ kind: "site" }];

export const skillGroups: SkillGroup[] = [
  {
    title: "AI and language",
    skills: [
      { name: "LLMs", aliases: ["llm", "large language model", "large language models", "gpt", "openai", "genai", "gen ai", "generative ai"], evidence: p("talentmatch", "claims", "yojna") },
      { name: "LLM Guardrails", aliases: ["guardrails", "ai guardrails", "prompt injection", "prompt injection defense", "ai safety"], evidence: [...p("civicdesk"), ...badge("AWS")] },
      { name: "RAG", aliases: ["retrieval augmented generation", "retrieval"], evidence: [...p("mediassist", "yojna"), ...badge("Microsoft")] },
      { name: "Semantic Search", aliases: ["semantic matching", "semantic retrieval", "vector search", "embeddings"], evidence: p("talentmatch", "claims") },
      { name: "OCR", aliases: ["optical character recognition", "text extraction", "document extraction"], evidence: p("talentmatch", "claims", "fax") },
      { name: "Workflow Automation", aliases: ["automation", "automated workflows"], evidence: [...p("fax"), ...j("masycoda")] },
      { name: "Agentic AI", aliases: ["ai agent", "ai agents", "agents", "agentic"], evidence: j("masycoda") },
      { name: "Prompt Engineering", aliases: ["prompting", "prompts"], evidence: p("fax") },
      { name: "NLP", aliases: ["natural language processing"], evidence: [] },
      { name: "Machine Learning", aliases: ["ml", "random forest", "classifier"], evidence: p("diabetes") },
      { name: "Qdrant", aliases: ["vector database", "vector db"], evidence: p("yojna") },
      { name: "Crawl4AI", aliases: ["web scraping", "scraping", "crawling"], evidence: p("yojna") },
      { name: "ElevenLabs", aliases: ["eleven labs"], evidence: p("mediassist") },
      { name: "Whisper", aliases: ["speech recognition", "speech to text"], evidence: p("yojna") },
    ],
  },
  {
    title: "Azure and Microsoft",
    note: "Used in work projects",
    skills: [
      { name: "Azure OpenAI", logo: "/skills/cloud/azure-openai.svg", evidence: p("talentmatch", "claims") },
      { name: "Document Intelligence", aliases: ["azure document intelligence", "form recognizer"], logo: "/skills/cloud/document-intelligence.svg", evidence: p("talentmatch", "claims") },
      { name: "Content Understanding", aliases: ["azure ai content understanding"], evidence: p("fax") },
      { name: "Azure AI Search", aliases: ["ai search", "cognitive search"], logo: "/skills/cloud/azure-ai-search.svg", evidence: p("claims") },
      { name: "Azure Functions", logo: "/skills/cloud/azure-functions.svg", evidence: p("fax", "mediassist") },
      { name: "Logic Apps", aliases: ["logic app"], logo: "/skills/cloud/logic-apps.svg", evidence: p("fax") },
      { name: "Microsoft Fabric", aliases: ["fabric", "onelake", "data lake"], evidence: p("claims", "fax") },
      { name: "Azure Synapse Analytics", aliases: ["synapse"], logo: "/skills/cloud/azure-synapse-analytics.png", evidence: p("claims") },
      { name: "Azure App Service", aliases: ["azure web app", "app service"], logo: "/skills/cloud/azure-app-service.png", evidence: p("talentmatch") },
      { name: "Microsoft Graph", aliases: ["graph api"], evidence: p("mediassist") },
    ],
  },
  {
    title: "Backend, data and infrastructure",
    skills: [
      { name: "Python", logo: "/skills/python.svg", evidence: [...p("talentmatch", "yojna", "diabetes"), ...j("masycoda")] },
      { name: "FastAPI", aliases: ["fast api"], logo: "/skills/fastapi.svg", evidence: p("talentmatch") },
      { name: "Flask", evidence: p("diabetes") },
      { name: "REST APIs", aliases: ["rest api", "apis", "api development"], evidence: [...p("civicdesk"), ...j("masycoda", "webbeta", "codemate")] },
      { name: "Node.js", aliases: ["nodejs", "node js", "node"], logo: "/skills/nodejs.svg", evidence: [...p("civicdesk", "workhub"), ...j("codemate")] },
      { name: "Fastify", aliases: ["fastify 5", "openapi", "swagger"], evidence: p("civicdesk") },
      { name: "Express.js", aliases: ["express", "expressjs"], logo: "/skills/express.svg", evidence: [...p("workhub"), ...j("codemate")] },
      { name: "Java", logo: "/skills/java.svg", evidence: p("doctordoor") },
      { name: "Spring Boot", aliases: ["springboot", "spring", "hibernate"], logo: "/skills/springboot.svg", evidence: p("doctordoor") },
      { name: "PHP", evidence: j("webbeta") },
      { name: "SQL Server", aliases: ["sql", "mssql"], evidence: p("fax") },
      { name: "MySQL", logo: "/skills/mysql.svg", evidence: p("diabetes", "doctordoor") },
      { name: "MongoDB", aliases: ["mongo"], logo: "/skills/mongodb.svg", evidence: [...p("workhub"), ...j("codemate")] },
      { name: "PostgreSQL", aliases: ["postgres", "postgis", "database migrations", "migrations"], logo: "/skills/postgresql.svg", evidence: p("civicdesk") },
      { name: "Terraform", aliases: ["infrastructure as code", "iac"], logo: "/skills/terraform.svg", evidence: p("civicdesk") },
      { name: "GitHub Actions", aliases: ["github workflows", "ci", "ci/cd", "cicd", "continuous integration", "pipelines"], evidence: site },
    ],
  },
  {
    title: "Frontend",
    skills: [
      { name: "React", aliases: ["reactjs", "react js", "mern", "mern stack"], logo: "/skills/react.svg", evidence: [...p("talentmatch", "civicdesk", "workhub"), ...j("codemate")] },
      { name: "Next.js", aliases: ["nextjs", "next js"], logo: "/skills/nextdotjs.svg", evidence: [...p("civicdesk"), ...site] },
      { name: "TypeScript", aliases: ["ts"], logo: "/skills/typescript.svg", evidence: [...p("civicdesk"), ...site] },
      { name: "JavaScript", aliases: ["js"], logo: "/skills/javascript.svg", evidence: [...p("diabetes", "doctordoor"), ...j("webbeta", "ankhub")] },
      { name: "HTML and CSS", aliases: ["html", "css", "html5", "css3", "bootstrap"], evidence: [...p("diabetes"), ...j("webbeta", "ankhub")] },
      { name: "Automated Testing", aliases: ["testing", "vitest", "playwright", "e2e", "end to end testing", "regression testing", "qa"], evidence: p("civicdesk") },
    ],
  },
  {
    title: "AWS and delivery",
    note: `Hands-on, in the ${CIVICDESK_NAME} project`,
    skills: [
      { name: "AWS", aliases: ["amazon web services", "aws ecs", "ecs", "elastic container service", "amazon ecr", "ecr", "amazon rds", "rds"], logo: "/skills/amazonwebservices.svg", evidence: p("civicdesk") },
      { name: "Amazon Cognito", aliases: ["cognito", "aws cognito", "user pools"], evidence: p("civicdesk") },
      { name: "Amazon Bedrock", aliases: ["bedrock"], logo: "/skills/cloud/amazon-bedrock.svg", evidence: [...p("civicdesk"), ...badge("AWS")] },
      { name: "Docker", aliases: ["containers", "docker compose"], evidence: p("civicdesk") },
      { name: "Azure DevOps", aliases: ["ado", "git"], evidence: p("civicdesk") },
    ],
  },
  {
    title: "Cloud training",
    note: "From courses and badges, not work projects",
    skills: [
      { name: "Microsoft Foundry", aliases: ["foundry", "ai foundry", "azure ai foundry"], logo: "/skills/cloud/microsoft-foundry.svg", evidence: badge("Microsoft") },
      { name: "SageMaker AI", aliases: ["sagemaker"], logo: "/skills/cloud/sagemaker-ai.svg", evidence: badge("AWS") },
      { name: "Amazon Q", logo: "/skills/cloud/amazon-q.svg", evidence: badge("AWS") },
      { name: "Gemini Code Assist", aliases: ["gemini", "google cloud", "gcp"], logo: "/skills/cloud/gemini-api.svg", evidence: badge("Google Cloud") },
      { name: "Cloud Functions", logo: "/skills/googlecloud.svg", evidence: badge("Google Cloud") },
      { name: "API Gateway", evidence: badge("Google Cloud") },
    ],
  },
];

// Icons without a brand logo; the skills galaxy maps each key to a lucide icon.
export type SkillIconKey =
  | "scan" | "brain" | "prompt" | "languages" | "layers" | "search" | "vector" | "globe"
  | "bot" | "workflow" | "voice" | "mic" | "database" | "server" | "app" | "sparkles";
export type OrbitSkill = { name: string; logo?: string; icon?: SkillIconKey; mark?: string; description?: string };
export type SkillRing = { name: string; logo?: string; icon?: SkillIconKey; skills: OrbitSkill[] };
export type SkillOrbitTone = "ai" | "cloud" | "sky";
export type SkillOrbit = {
  title: string;
  label: string;
  tone: SkillOrbitTone;
  core?: OrbitSkill;
  rings: SkillRing[];
};

// Order is the tab order; the first orbit is shown by default.
export const skillOrbits: SkillOrbit[] = [
  {
    title: "AI engineering",
    label: "AI & GenAI",
    tone: "ai",
    rings: [
      { name: "GenAI core", icon: "brain", skills: [
        { name: "LLMs", icon: "brain" },
        { name: "Prompt Engineering", icon: "prompt" },
        { name: "NLP", icon: "languages" },
      ] },
      { name: "Retrieval & documents", icon: "layers", skills: [
        { name: "RAG", icon: "layers" },
        { name: "Semantic Search", icon: "search" },
        { name: "OCR", icon: "scan" },
        { name: "Qdrant", icon: "vector" },
        { name: "Crawl4AI", icon: "globe" },
      ] },
      { name: "Agents & voice", icon: "bot", skills: [
        { name: "Agentic AI", icon: "bot" },
        { name: "Workflow Automation", icon: "workflow" },
        { name: "ElevenLabs", icon: "voice" },
        { name: "Whisper", icon: "mic" },
      ] },
    ],
  },
  {
    title: "Cloud services",
    label: "Cloud services",
    tone: "cloud",
    // Separate documented cloud training from hands-on engineering and deployment.
    core: {
      name: "Terraform",
      logo: "/skills/terraform.svg",
      description: "Infrastructure as Code",
    },
    rings: [
      { name: "AWS (hands-on)", logo: "/skills/amazonwebservices.svg", skills: [
        { name: "AWS", logo: "/skills/amazonwebservices.svg" },
        { name: "Amazon Cognito", mark: "Cog" },
        { name: "Amazon Bedrock", logo: "/skills/cloud/amazon-bedrock.svg" },
        { name: "Docker", mark: "Dk" },
      ] },
      { name: "AWS & Google (training)", icon: "sparkles", skills: [
        { name: "SageMaker AI", logo: "/skills/cloud/sagemaker-ai.svg" },
        { name: "Amazon Q", logo: "/skills/cloud/amazon-q.svg" },
        { name: "Gemini Code Assist", logo: "/skills/cloud/gemini-api.svg" },
        { name: "Cloud Functions", logo: "/skills/googlecloud.svg" },
        { name: "API Gateway", mark: "API" },
      ] },
      { name: "Azure", logo: "/skills/microsoftazure.svg", skills: [
        { name: "Content Understanding", icon: "scan" },
        { name: "Microsoft Foundry", logo: "/skills/cloud/microsoft-foundry.svg" },
        { name: "Azure OpenAI", logo: "/skills/cloud/azure-openai.svg" },
        { name: "Azure AI Search", logo: "/skills/cloud/azure-ai-search.svg" },
        { name: "Document Intelligence", logo: "/skills/cloud/document-intelligence.svg" },
        { name: "Azure Functions", logo: "/skills/cloud/azure-functions.svg" },
        { name: "Logic Apps", logo: "/skills/cloud/logic-apps.svg" },
        { name: "Azure Synapse Analytics", logo: "/skills/cloud/azure-synapse-analytics.png" },
        { name: "Azure App Service", logo: "/skills/cloud/azure-app-service.png" },
      ] },
    ],
  },
  {
    title: "Full stack",
    label: "Full stack",
    tone: "sky",
    rings: [
      { name: "Databases", icon: "database", skills: [
        { name: "MySQL", logo: "/skills/mysql.svg" },
        { name: "MongoDB", logo: "/skills/mongodb.svg" },
        { name: "SQL Server", mark: "SQL" },
        { name: "PostgreSQL", logo: "/skills/postgresql.svg" },
      ] },
      { name: "Backend", icon: "server", skills: [
        { name: "Python", logo: "/skills/python.svg" },
        { name: "Java", logo: "/skills/java.svg" },
        { name: "FastAPI", logo: "/skills/fastapi.svg" },
        { name: "Node.js", logo: "/skills/nodejs.svg" },
        { name: "Express.js", logo: "/skills/express.svg" },
        { name: "Fastify", mark: "Fy" },
        { name: "Flask", mark: "Fl" },
        { name: "Spring Boot", logo: "/skills/springboot.svg" },
      ] },
      { name: "Frontend", icon: "app", skills: [
        { name: "React", logo: "/skills/react.svg" },
        { name: "Next.js", logo: "/skills/nextdotjs.svg" },
        { name: "TypeScript", logo: "/skills/typescript.svg" },
        { name: "JavaScript", logo: "/skills/javascript.svg" },
      ] },
    ],
  },
];

export const certifications = [
  {
    provider: "Microsoft",
    title: "Microsoft IQ Series: Foundry IQ",
    issuer: "Global AI Community",
    image: "/badge-foundry-iq.png",
    date: "May 2026",
    type: "Badge",
    href: "https://globalai.community/badges/306ac6fa-4526-4a37-a727-5e64553d1aac",
  },
  {
    provider: "AWS",
    title: "AWS SimuLearn - AI Practitioner",
    issuer: "Amazon Web Services",
    image: "/badge-aws-ai-practitioner.png",
    date: "July 2026",
    type: "Training badge",
    href: "https://www.credly.com/badges/88deee95-6ece-4366-993b-41cba656385d",
  },
  {
    provider: "Google Cloud",
    title: "Kickstarting Application Development with Gemini Code Assist",
    issuer: "Google Cloud",
    image: "/badge-gemini-code-assist.png",
    date: "Aug 17, 2026",
    type: "Skill badge",
    href: "https://www.credly.com/badges/4e558851-c2cc-4b3c-8e48-da2c9ce06398",
  },
];

export const certificationGroups = [
  {
    provider: "Microsoft",
    skills: ["Azure AI Search", "RAG", "Document Intelligence", "Azure OpenAI"],
  },
  {
    provider: "AWS",
    skills: ["Amazon Bedrock", "Amazon SageMaker", "Amazon Q", "Bedrock Guardrails"],
  },
  {
    provider: "Google Cloud",
    skills: ["Gemini Code Assist", "Debugging", "Cloud Functions", "API Gateway"],
  },
];

export const badgeCollectionUrl = "https://www.credly.com/users/aman-rakhade";
