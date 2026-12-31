// Longer case-study text for each project page. Facts must agree with portfolio.ts:
// no new metrics, owners or client details. Walkthroughs use made-up data and say so.
import { CIVICDESK_NAME, type ProjectId } from "./portfolio.ts";

/** One screen of an illustrated walkthrough. Every value is made up. */
export type WalkScreen = { title: string; caption: string; rows: Array<[string, string]>; tone?: "ok" | "wait" | "info" };

export type CaseStudy = {
  category: string;
  status: string;
  /** My part, in one line. */
  role: string;
  /** Who it is for and why it matters, beyond the one-line problem on the card. */
  context: string;
  contributions: string[];
  /** The conceptual flow, left to right. */
  flow: Array<{ name: string; detail: string }>;
  /** Optional layered view of the system, top to bottom. */
  layers?: Array<{ name: string; items: string[] }>;
  decisions: Array<{ title: string; detail: string }>;
  walkthrough?: WalkScreen[];
  results: string[];
  limitations: string[];
};

export const caseStudies: Record<ProjectId, CaseStudy> = {
  talentmatch: {
    category: "Recruitment · Applied AI",
    status: "Work project · Jan to Feb 2026",
    role: "AI engineer: resume extraction, requirement matching and the scoring a recruiter reviews.",
    context: "Recruiters compare many resumes against one job description. When resumes come in different formats, that comparison is slow and two reviewers can rank the same people differently.",
    contributions: [
      "Read resumes in different formats with Document Intelligence and turned them into comparable text.",
      "Matched each candidate's skills and experience against the job's requirements with Azure OpenAI.",
      "Built the 100-point score and its breakdown: which requirements a candidate meets and which are missing.",
      "Showed the ranked shortlist in a React screen backed by a FastAPI service on Azure Web App.",
    ],
    flow: [
      { name: "Resume + job", detail: "Resumes in any format, and the job's requirements." },
      { name: "Extract", detail: "Read each resume into skills and experience that can be compared." },
      { name: "Match + score", detail: "Compare with every requirement and add up a score out of 100." },
      { name: "Recruiter review", detail: "Ranked shortlist with the reasons behind each score; the recruiter decides." },
    ],
    decisions: [
      { title: "A score you can check", detail: "Every score comes with its breakdown, so a recruiter can see why a candidate ranks where they do instead of trusting a number." },
      { title: "People make the decision", detail: "The shortlist supports the recruiter. It ranks and explains; it does not reject anyone on its own." },
    ],
    results: ["The project reports about 80% less manual screening effort.", "Every candidate gets an explainable score out of 100."],
    limitations: ["How the 80% was measured is not published here.", "Screens on this page use made-up candidates."],
  },
  civicdesk: {
    category: "Municipal services · Full stack & AWS",
    status: "Current work project · since Oct 2026",
    role: "Full-stack developer, also responsible for branch integration and releases.",
    context: `Towns run many departments: property tax, assessment, permits, vehicle registration, finance, payroll and town records. ${CIVICDESK_NAME} gives residents an online portal and staff one workspace, keeps each town's data separate, lets towns bring in their records from older systems. An AI assistant for staff questions about their own town's records is on staging.`,
    contributions: [
      "Integrated 10 feature modules into the main branch and resolved their merge conflicts: tax, assessment, permits, finance, payroll, reports, resident portal, admin console, data import and AI assistant. 139 merges in total.",
      "AI assistant on Amazon Bedrock: integrated it and released it to staging. It answers staff questions only from 44 approved, read-only database queries, through a database role that can only read. The AI never writes SQL or changes data.",
      "Assistant safety: sensitive answers such as payroll are never sent to the model, unsafe questions and prompt attacks are refused, every question goes to an audit log, and numbers in the AI's wording are checked against the records. Tested for all 10 roles.",
      "Assistant fixes and controls: corrected counts by date (late tax bills, dog licenses), made it show which question it answered, and owners choose the model or turn the AI off for any town in the admin console.",
      "Resident portal: fixed staff and resident sign-in on two separate Amazon Cognito user pools, including sign-up, email codes, password reset and signing out of both pools.",
      "Admin console: users are signed out when their access changes, town setup is safer, and support access needs an approval code. Also added live sidebar badges and a feedback page with search and filters.",
      "Data import from three vendor formats: personal ID numbers are hidden, money checks fixed (budget fund, year-to-date payroll), and imported tax abatements now appear correctly in the state tax report.",
      "Database: a release plan that keeps town records safe across 118 migrations, with preview-before-apply steps and tests.",
      "AWS releases: works on the staging Terraform (ECS, RDS, Cognito, CloudFront, IAM). Builds the Docker images and pushes them to ECR, then takes a database snapshot, runs migrations as an ECS task and applies Terraform, followed by health checks, with a rollback plan.",
    ],
    flow: [
      { name: "Residents + staff", detail: "Separate sign-in for residents and staff, then access by role." },
      { name: "Web app + API", detail: "Next.js screens call a Fastify REST API described by an OpenAPI contract." },
      { name: "Town data", detail: "PostgreSQL with PostGIS; each town's records are kept separate. The AI assistant only reads, through approved queries." },
      { name: "Release", detail: "Tests run in GitHub Actions; images are pushed to ECR, then snapshot, migrate, deploy and check health." },
    ],
    layers: [
      { name: "People", items: ["Residents · online portal", "Town staff · 10 roles"] },
      { name: "Identity", items: ["Amazon Cognito · resident pool", "Amazon Cognito · staff pool"] },
      { name: "Application", items: ["Next.js 16 + React 19", "Fastify 5 REST API · OpenAPI", "Role and town checks"] },
      { name: "Data", items: ["PostgreSQL + PostGIS on RDS", "Imports from older systems", "Bedrock assistant · read-only (staging)"] },
      { name: "Delivery", items: ["GitHub Actions CI", "Docker → ECR (manual push)", "ECS + migration task", "Terraform plan / apply"] },
    ],
    decisions: [
      { title: "Spec-driven, AI-assisted", detail: "Built from client specs and an API contract with AI coding agents, then human review, tests and controlled releases. The contract decides what is right, not the agent." },
      { title: "One town never sees another", detail: "Each town's data is kept separate and access depends on the user's role, across 10 roles." },
      { title: "Releases that can be undone", detail: "A database snapshot comes before every release, migrations are previewed before they apply, and the release only counts after health checks." },
      { title: "Safe imports", detail: "Records from older systems arrive with personal ID numbers hidden, and checks on imported amounts were fixed." },
      { title: "An assistant that can only read", detail: "The AI answers only from 44 approved read-only queries and never writes SQL. It runs through a read-only database role, keeps sensitive answers away from the model, checks its numbers against the records, and logs every question. Owners can turn it off for any town." },
    ],
    walkthrough: [
      { title: "Resident portal", tone: "info", caption: "A resident signs in through the resident pool and sees only their own town's services.", rows: [["Town", "Sample Town"], ["Signed in as", "Resident · R. Example"], ["Open requests", "Building permit #DEMO-104"], ["Next step", "Upload site plan"]] },
      { title: "Staff review", tone: "wait", caption: "Staff sign in through a separate pool; their role decides what they can change.", rows: [["Role", "Permit clerk"], ["Queue", "3 permits waiting"], ["Permit #DEMO-104", "Plan received · review"], ["Support access", "Needs approval code"]] },
      { title: "Ask the assistant", tone: "info", caption: "Staff ask in plain words; the answer comes from an approved read-only query and is logged.", rows: [["Question", "How many tax bills are overdue?"], ["Answered with", "Approved query: overdue tax bills"], ["Answer", "27 bills (sample)"], ["Audit log", "Recorded ✓"]] },
      { title: "Imported records", tone: "ok", caption: "Records from older systems arrive with ID numbers hidden and amounts checked.", rows: [["Source format", "Vendor B (one of 3)"], ["Parcels read", "1,250 (sample)"], ["ID numbers", "***-**-1234"], ["Amount check", "Passed ✓"]] },
      { title: "Release checklist", tone: "ok", caption: "Every release follows the same steps.", rows: [["1. CI tests (GitHub Actions)", "Passing ✓"], ["2. Docker images → ECR", "Pushed by hand ✓"], ["3. Snapshot", "Done ✓"], ["4. Migrations (ECS task)", "Preview → apply ✓"], ["5. Terraform", "Plan → apply ✓"], ["6. Health checks", "Passing ✓"]] },
    ],
    results: [
      "10 feature modules integrated through 139 merges.",
      "373 of the project's 1,387 commits.",
      "AI assistant integrated and released to staging.",
      "173 commits with tests (Vitest, Playwright, Node test runner), run on throwaway databases, and automated reports covering 49 acceptance cases.",
    ],
    limitations: [
      "Ongoing project: the AI assistant is on staging, not in production use by towns yet.",
      "Release images are built and pushed to ECR by hand today; the project's GitHub Actions workflows run the tests.",
      "Client and town names, colleagues, AWS identifiers and real data are left out on purpose. Every screen here is made up.",
      `${CIVICDESK_NAME} is a stand-in name, so the real product and client stay unnamed.`,
    ],
  },
  fax: {
    category: "Healthcare · Document automation",
    status: "Work project · Feb to Dec 2026",
    role: "AI engineer on the fax intake workflow: classification, extraction, patient matching and routing into NextGen.",
    context: "Clinics receive referrals, results and other documents by fax. Someone has to read each one, work out the patient and send it to the right place, and patient details on faxes are often incomplete or inconsistent.",
    contributions: [
      "Classification: each incoming fax is sorted by document type with Azure AI Content Understanding.",
      "Extraction: patient details and other key fields are read from the page.",
      "Patient matching: the details are matched to an existing patient record.",
      "Routing: clear faxes become NextGen tasks through Logic Apps and Azure Functions.",
      "Staff review: incomplete or unclear documents go to staff instead of being guessed.",
    ],
    flow: [
      { name: "Incoming fax", detail: "A clinical document arrives." },
      { name: "Classify", detail: "Decide what kind of document it is." },
      { name: "Extract + match", detail: "Read the patient details and find the patient record." },
      { name: "Route or review", detail: "Clear: create the NextGen task. Unclear: send to staff." },
    ],
    decisions: [
      { title: "Unclear goes to a person", detail: "When the document type or the patient is uncertain, staff review it. A wrong task in a patient record costs more than a short wait." },
      { title: "Test each stage on its own", detail: "Classification, extracted details and the final route are checked separately, so a fix to one does not hide a problem in another." },
    ],
    results: ["Solution accuracy improved from 90.3% to 93.4%.", "Unclear documents are routed to staff review."],
    limitations: ["Only overall accuracy is published. Precision, recall and the size of the test set are not.", "Pictures on this page are illustrations with sample data."],
  },
  claims: {
    category: "Insurance · Data & retrieval",
    status: "Work project · Jan to May 2026",
    role: "AI engineer: document extraction, linking claims to policy and financial records, and grounded search.",
    context: "Checking one claim means finding its policy, its financial records and the documents behind the decision. When these sit in different places, investigation is slow and decisions are hard to explain.",
    contributions: [
      "Extracted key fields from claim documents with Azure Document Intelligence.",
      "Linked each claim to its policy and financial records using Synapse, Data Lake and Microsoft Fabric.",
      "Made the linked records searchable with Azure AI Search, with answers from Azure OpenAI that show their sources.",
      "Produced standardized outputs for eligibility checks, reporting and reconciliation.",
    ],
    flow: [
      { name: "Source records", detail: "Claim documents, policy information and financial records." },
      { name: "Extract", detail: "Read the key fields from each document." },
      { name: "Link", detail: "Join claim, policy and finance into one case." },
      { name: "Retrieve + explain", detail: "Answer a question with its source records and a payment summary." },
    ],
    decisions: [
      { title: "Answers show their sources", detail: "Every answer points to the records it came from, so a reviewer can check it." },
      { title: "Keep amounts apart", detail: "Document-level and claim-level amounts stay separate during reconciliation." },
    ],
    results: ["The project reported 99.8% accuracy.", "Standardized outputs for reporting and reconciliation."],
    limitations: ["99.8% is the figure the project reported; what it was measured on is not published here.", "Pictures are illustrations with sample data, not client records."],
  },
  mediassist: {
    category: "Healthcare · Conversational AI",
    status: "Work project · 2026 · goals, not measured results",
    role: "Designing voice and chat support, and its links to hospital calendars and staff handoff.",
    context: "Routine calls about departments, doctors and appointments keep a reception desk busy, which can mean missed calls and longer waits for patients.",
    contributions: [
      "Voice and chat conversations for hospital questions, with ElevenLabs for voice.",
      "Answers about the hospital retrieved with RAG.",
      "Doctor availability and booking or changing appointments through Microsoft Graph and Microsoft 365 Calendar.",
      "Handoff to staff when the assistant can't help.",
    ],
    flow: [
      { name: "Patient asks", detail: "By phone or chat: a department, a doctor or an appointment." },
      { name: "Understand + look up", detail: "Work out the request and find the hospital or calendar information." },
      { name: "Book or hand off", detail: "Book or change the appointment, or pass the patient to staff." },
    ],
    decisions: [
      { title: "Confirm what really happened", detail: "The assistant should only say an appointment is booked once the calendar has it." },
      { title: "A person is always reachable", detail: "Requests the assistant can't handle go to staff." },
    ],
    results: ["Goals: answer routine enquiries, find doctors and handle bookings, with handoff to staff."],
    limitations: ["No measured results are published yet: the items above are goals, not outcomes."],
  },
  yojna: {
    category: "Public information · RAG",
    status: "Project · Feb to May 2025",
    role: "Built the assistant: portal scraping, retrieval, and voice in and out.",
    context: "Information about government schemes is spread over many portals and is hard to search, especially for people who prefer their own language or speaking to typing.",
    contributions: [
      "Scraped official scheme portals live with Crawl4AI.",
      "Stored the text in Qdrant for retrieval, and answered with the OpenAI GPT API.",
      "Added speech recognition with Whisper and spoken answers with text-to-speech.",
    ],
    flow: [
      { name: "Ask", detail: "A question in text or speech." },
      { name: "Retrieve", detail: "Find the matching passages from official scheme pages." },
      { name: "Answer", detail: "Reply in text or voice, based on those passages." },
    ],
    decisions: [
      { title: "Official sources", detail: "Scheme rules change, so answers come from scraped official pages rather than the model's memory." },
      { title: "Voice as well as text", detail: "Speaking and listening make it usable for more people." },
    ],
    results: ["Answers scheme questions in text or voice, from information scraped live from official portals."],
    limitations: ["No accuracy or usage figures are published."],
  },
  diabetes: {
    category: "Machine learning · Web application",
    status: "Learning project · Oct 2025",
    role: "Built the whole app for practice: model, web form and stored results.",
    context: "A beginner project to practise taking a model from training to a working web application.",
    contributions: ["Trained a Random Forest classifier in Python.", "Served it through a Flask app with a prediction form and a results dashboard.", "Stored records in MySQL."],
    flow: [
      { name: "Form", detail: "Enter the model's inputs." },
      { name: "Predict", detail: "Run the trained Random Forest." },
      { name: "Show + store", detail: "Show the result and save it in MySQL." },
    ],
    decisions: [{ title: "End to end", detail: "The point was the whole path: training, inference behind a form, and storage." }],
    results: ["Model training, inference behind a web form, and stored results in one app."],
    limitations: ["A learning project, not a medical tool: it is not clinically validated.", "No model performance figure is published."],
  },
  doctordoor: {
    category: "Full stack · Clinic operations",
    status: "Project · Aug 2025",
    role: "Built the Spring Boot system: logins by role, CRUD modules and dashboards.",
    context: "A clinic needs to handle appointments, staff and records in one place, with each person seeing only what their role allows.",
    contributions: ["Role-based login.", "CRUD modules for appointments, staff and records.", "Dashboards, with service-layer queries tuned in Hibernate."],
    flow: [
      { name: "Sign in", detail: "Each user signs in with a role." },
      { name: "Manage", detail: "Appointments, staff and records through CRUD screens." },
      { name: "Store", detail: "Spring Boot and Hibernate save the data in MySQL." },
    ],
    decisions: [{ title: "Roles first", detail: "Access depends on role, so each screen checks it." }],
    results: ["Appointments, staff and records managed from one dashboard with role-based access."],
    limitations: ["No usage or performance figures are published."],
  },
  workhub: {
    category: "Full stack · Collaboration",
    status: "Project · Nov to Dec 2024",
    role: "Built the MERN dashboard: tasks, sign-in, roles and chat.",
    context: "A team needs one place to share tasks, see who owns what, and talk about the work.",
    contributions: ["Task management with owners and status.", "Authentication and role controls.", "Team chat over sockets."],
    flow: [
      { name: "Assign", detail: "Create a task and give it an owner." },
      { name: "Track", detail: "Update its status on the shared dashboard." },
      { name: "Talk", detail: "Discuss it in the team chat." },
    ],
    decisions: [{ title: "Clear ownership", detail: "Every task has one owner and a status." }],
    results: ["Task tracking, team chat and role-based access in one shared dashboard."],
    limitations: ["No usage figures are published."],
  },
};
