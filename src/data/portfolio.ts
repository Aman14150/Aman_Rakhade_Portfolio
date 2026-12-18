export type ProjectEntry = {
  title: string;
  subtitle: string;
  period: string;
  description: string;
  problem: string;
  solution: string;
  impact: string;
  stack: string[];
  href?: string;
};

export const profile = {
  name: "Aman R. Rakhade",
  title: "AI Engineer",
  location: "Nagpur, India",
  portrait: "/Aman_Photo.webp",
  email: "amanrakhade14@gmail.com",
  phone: "+91 9637799513",
  linkedin: "https://www.linkedin.com/in/aman-rakhade-0a9488319",
  github: "https://github.com/Aman14150",
  resume: "/Aman_Rakhade_Resume.pdf",
  heroSummary:
    "I build production AI workflows on Azure — document extraction, semantic search, and agent-assisted automation — for recruitment, insurance, and healthcare teams.",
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
    company: "MaSyCoDa Solutions Pvt. Ltd.",
    role: "AI Engineer",
    period: "Nov 2025 - Present",
    bullets: [
      "Build AI applications for recruitment and healthcare, including resume screening, claims analysis, and clinical document processing.",
      "Develop Python APIs and automated workflows to extract information, match records, and route documents for review, with validation and error handling.",
      "Work on multilingual voice assistance for hospital enquiries and appointments, connecting AI services with business systems and user interfaces.",
    ],
  },
  {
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
    company: "Codemate IT Services (OPC) Pvt. Ltd.",
    role: "MERN Stack Developer Intern",
    period: "Jan 2024 - Apr 2024",
    bullets: [
      "Built full-stack features using MongoDB, Express.js, React.js, and Node.js across CRUD workflows.",
      "Applied REST API design principles to support clean client-server integration.",
    ],
  },
  {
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
    title: "TalentMatchAI",
    subtitle: "AI resume screening platform",
    period: "Jan 2026 - Feb 2026",
    description:
      "A recruiter workflow that turns unstructured resumes into ranked shortlists with clear scoring and faster review.",
    problem:
      "Resumes arrived in different formats, making manual comparison slow and inconsistent.",
    solution:
      "Extracted resume text, matched skills and experience to job requirements, and showed reviewers a 100-point score with a clear breakdown.",
    impact: "Reduced manual screening effort by ~80%, with an explainable 100-point score for every candidate.",
    stack: ["Python", "FastAPI", "React", "Azure OpenAI", "Document Intelligence", "Azure Web App"],
    // The previous public demo returns HTTP 403; direct visitors to Contact.
  },
  {
    title: "Cognitive Claims Intelligence",
    subtitle: "AI analysis for claims, policies, and financial documents",
    period: "Jan 2026 - May 2026",
    description:
      "A searchable claims workspace connecting policy information, claim decisions, and financial summaries.",
    problem:
      "Fragmented claims, policy, and financial records required extensive manual investigation and made decisions difficult to explain.",
    solution:
      "Combined claim, policy, and financial records into a searchable workspace so teams could check eligibility, understand decisions, and prepare payment summaries.",
    impact: "99.8% field-extraction accuracy, with standardized outputs for reporting and reconciliation.",
    stack: ["SharePoint", "Azure Document Intelligence", "Synapse", "Data Lake", "Microsoft Fabric", "Azure AI Search", "Azure OpenAI"],
  },
  {
    title: "AI Fax Processing Integration",
    subtitle: "Clinical fax intake and NextGen workflow integration",
    period: "Feb 2026 - Dec 2026",
    description:
      "An automated clinical fax workflow for classification, extraction, patient matching, and task routing.",
    problem:
      "Manual fax review and inconsistent patient information slowed routing and increased the risk of incomplete records.",
    solution:
      "Classified incoming faxes, extracted patient details, matched existing records, and created NextGen tasks. Incomplete or unclear documents were sent to staff for review.",
    impact: "Solution accuracy improved from 90.3% to 93.4%, with unclear documents routed to staff review.",
    stack: ["Azure AI Content Understanding", "Logic Apps", "Azure Functions", "OneLake", "SQL Server", "NextGen EMR"],
  },
  {
    title: "MediAssist: Intelligent Hospital Receptionist",
    subtitle: "Multilingual patient support through voice and chat",
    period: "2026",
    description:
      "A hospital assistant for patient enquiries, doctor discovery, appointments, and department routing.",
    problem:
      "Routine patient calls occupied reception teams and contributed to missed calls and longer wait times.",
    solution:
      "Designed voice and chat support for hospital questions, doctor availability, and appointment booking or changes, with handoff to staff when needed.",
    impact: "Handles routine enquiries, doctor lookups, and bookings around the clock, with handoff to staff when needed.",
    stack: ["ElevenLabs", "RAG", "Azure Functions", "Azure Table Storage", "Microsoft Graph", "Microsoft 365 Calendar"],
  },
  {
    title: "Yojna Chat",
    subtitle: "Multilingual government schemes assistant",
    period: "Feb 2025 - May 2025",
    description:
      "A public-information assistant built to make official scheme guidance easier to discover in text and voice.",
    problem:
      "Government scheme information was fragmented, hard to search, and less accessible for multilingual users.",
    solution:
      "Built a multilingual RAG assistant with live portal scraping, speech recognition, and text-to-speech.",
    impact: "Delivered live scheme retrieval with voice and text responses sourced from official data.",
    stack: ["Python", "OpenAI GPT API", "QDrant", "Whisper", "TTS", "Crawl4AI"],
  },
  {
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

// Icons without a brand logo; the skills galaxy maps each key to a lucide icon.
export type SkillIconKey =
  | "scan" | "brain" | "prompt" | "languages" | "layers" | "search" | "vector" | "globe"
  | "bot" | "workflow" | "voice" | "mic" | "database" | "server" | "app" | "sparkles";
export type Skill = { name: string; logo?: string; icon?: SkillIconKey; mark?: string; description?: string };
export type SkillRing = { name: string; logo?: string; icon?: SkillIconKey; skills: Skill[] };
export type SkillOrbitTone = "ai" | "cloud" | "sky";
export type SkillOrbit = {
  title: string;
  label: string;
  tone: SkillOrbitTone;
  core?: Skill;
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
    // Azure is where the production work is; AWS and Google Cloud are backed by training badges only.
    core: {
      name: "Microsoft Azure",
      logo: "/skills/microsoftazure.svg",
      description: "Primary cloud for production work",
    },
    rings: [
      { name: "Google Cloud (training)", logo: "/skills/googlecloud.svg", skills: [
        { name: "Gemini Code Assist", logo: "/skills/cloud/gemini-api.svg" },
        { name: "Cloud Functions", logo: "/skills/googlecloud.svg" },
        { name: "API Gateway", mark: "API" },
      ] },
      { name: "AWS (training)", logo: "/skills/amazonwebservices.svg", skills: [
        { name: "Amazon Bedrock", logo: "/skills/cloud/amazon-bedrock.svg" },
        { name: "SageMaker AI", logo: "/skills/cloud/sagemaker-ai.svg" },
        { name: "Amazon Q", logo: "/skills/cloud/amazon-q.svg" },
      ] },
      { name: "Azure (production)", logo: "/skills/microsoftazure.svg", skills: [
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
      ] },
      { name: "Backend", icon: "server", skills: [
        { name: "Python", logo: "/skills/python.svg" },
        { name: "Java", logo: "/skills/java.svg" },
        { name: "FastAPI", logo: "/skills/fastapi.svg" },
        { name: "Node.js", logo: "/skills/nodejs.svg" },
        { name: "Express.js", logo: "/skills/express.svg" },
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
