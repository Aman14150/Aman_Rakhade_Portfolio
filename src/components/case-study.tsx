"use client";

// The body of a /projects/<id>/ page. The header, profile drawer, theme and Nebo stay from the shared shell.
import { useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUpRight, Bot, FolderGit2, Mail } from "lucide-react";
import { caseStudies, type WalkScreen } from "@/data/case-studies";
import { certifications, experiences, projects, skillGroups, type Evidence, type ProjectEntry } from "@/data/portfolio";
import { ProjectShots, ProjectVisual, projectVariants } from "@/components/project-visuals";
import { CaseBackButton } from "@/components/case-back-button";

export const projectPath = (id: string) => `/projects/${id}/`;

const nameOf = (id: string) => projects.find((project) => project.id === id)?.title ?? id;

/** Skills whose evidence names this project, in the order of the skills list. */
function skillsOf(project: ProjectEntry) {
  return skillGroups.flatMap((group) => group.skills).filter((skill) => skill.evidence.some((item) => item.kind === "project" && item.id === project.id));
}

function EvidenceLine({ item, current }: { item: Evidence; current: string }) {
  if (item.kind === "project") {
    return item.id === current
      ? <li><strong>{nameOf(item.id)}</strong> <span>(this project)</span></li>
      : <li><Link href={projectPath(item.id)}>{nameOf(item.id)} <ArrowUpRight size={13} aria-hidden="true" /></Link></li>;
  }
  if (item.kind === "job") {
    const job = experiences.find((entry) => entry.id === item.id);
    return <li>{job ? `${job.role} at ${job.company}` : item.id}</li>;
  }
  if (item.kind === "badge") {
    const badge = certifications.find((entry) => entry.provider === item.provider);
    return <li>{badge ? `${badge.title} (training badge)` : `${item.provider} training badge`}</li>;
  }
  return <li>This portfolio site</li>;
}

/** Skill chips: pressing one shows where else the skill was used, with links to those case studies. */
function SkillsApplied({ project, onAsk }: { project: ProjectEntry; onAsk?: (question: string) => void }) {
  const skills = skillsOf(project);
  const [open, setOpen] = useState<string | null>(null);
  const chosen = skills.find((skill) => skill.name === open);
  if (!skills.length) return null;
  return (
    <div className="case-skills">
      <div className="case-skill-chips" role="group" aria-label="Skills applied">
        {skills.map((skill) => (
          <button key={skill.name} type="button" className="stack-chip case-skill-chip" aria-expanded={open === skill.name} aria-controls="case-skill-evidence" onClick={() => setOpen(open === skill.name ? null : skill.name)}>
            {skill.name}
          </button>
        ))}
      </div>
      {chosen ? (
        <div id="case-skill-evidence" className="case-skill-evidence" role="region" aria-live="polite" aria-label={`Where ${chosen.name} was used`}>
          <p><strong>{chosen.name}</strong> — evidence in this portfolio:</p>
          <ul>{chosen.evidence.map((item, index) => <EvidenceLine key={index} item={item} current={project.id} />)}</ul>
          {onAsk ? <button type="button" className="case-ask" onClick={() => onAsk(`Does he know ${chosen.name}?`)}><Bot size={15} aria-hidden="true" /> Ask Nebo about {chosen.name}</button> : null}
        </div>
      ) : <p className="case-caption">Press a skill to see where else it was used.</p>}
    </div>
  );
}

function Walkthrough({ screens }: { screens: WalkScreen[] }) {
  return (
    <ol className="case-walk">
      {screens.map((screen, index) => (
        <li key={screen.title} className={`case-walk-screen case-walk-${screen.tone ?? "info"}`}>
          <div className="case-walk-bar"><span aria-hidden="true"><i /><i /><i /></span>{String(index + 1).padStart(2, "0")} · {screen.title}</div>
          <dl>{screen.rows.map(([key, value]) => <div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl>
          <p>{screen.caption}</p>
        </li>
      ))}
    </ol>
  );
}

export function ProjectCaseStudy({ project, onAsk }: { project: ProjectEntry; onAsk?: (question: string) => void }) {
  const study = caseStudies[project.id];
  const backLink = useRef<HTMLAnchorElement>(null);
  const index = projects.findIndex((item) => item.id === project.id);
  const previous = projects[(index - 1 + projects.length) % projects.length];
  const next = projects[(index + 1) % projects.length];
  const variant = projectVariants[project.id];
  const hasWalk = Boolean(project.images?.length || study.walkthrough?.length);
  const order = ["Context", "My part", "Architecture", "Engineering decisions", ...(hasWalk ? ["Walkthrough"] : []), "Results and limits"];
  const label = (name: string) => `${String(order.indexOf(name) + 1).padStart(2, "0")} / ${name}`;

  return (
    <section id="projects" className="narrative-shell anchor-section case-study-shell" aria-labelledby="case-title">
      <article id={`project-${project.id}`} className="narrative-section case-study">
        <nav aria-label="Breadcrumb" className="case-breadcrumb">
          <Link ref={backLink} className="case-back" href="/#projects"><ArrowLeft size={15} aria-hidden="true" /> All projects</Link>
          <span aria-hidden="true">/</span><span aria-current="page">{project.title}</span>
        </nav>

        <header className="case-hero">
          <div>
            <p className="case-eyebrow">{study.category}</p>
            <h1 id="case-title" tabIndex={-1}>{project.title}</h1>
            <p className="case-subtitle">{project.subtitle}</p>
            <dl className="case-facts">
              <div><dt>When</dt><dd>{project.period}</dd></div>
              <div><dt>Status</dt><dd>{study.status}</dd></div>
              <div><dt>My role</dt><dd>{study.role}</dd></div>
            </dl>
            <p className="case-lead">{project.description}</p>
          </div>
          {variant ? <ProjectVisual variant={variant} /> : <div className="case-hero-symbol" aria-hidden="true"><FolderGit2 size={54} /><span>{study.category.split(" · ")[0]}</span></div>}
        </header>

        <div className="case-outcome"><span className="case-eyebrow">Outcome so far</span><p>{project.impact}</p></div>

        <div className="case-two">
          <section className="case-panel" aria-labelledby="case-context">
            <p className="case-eyebrow">{label("Context")}</p>
            <h2 id="case-context">The problem</h2>
            <p>{project.problem}</p>
            <p>{study.context}</p>
          </section>
          <section className="case-panel" aria-labelledby="case-role">
            <p className="case-eyebrow">{label("My part")}</p>
            <h2 id="case-role">What I did</h2>
            <ul>{study.contributions.map((item) => <li key={item}>{item}</li>)}</ul>
          </section>
        </div>

        <section className="case-panel" aria-labelledby="case-architecture">
          <p className="case-eyebrow">{label("Architecture")}</p>
          <h2 id="case-architecture">How it works</h2>
          {study.layers ? (
            <div className="case-layers">
              {study.layers.map((layer) => (
                <div key={layer.name} className="case-layer">
                  <span className="case-layer-name">{layer.name}</span>
                  <div className="case-layer-items">{layer.items.map((item) => <span key={item}>{item}</span>)}</div>
                </div>
              ))}
            </div>
          ) : null}
          <ol className="case-flow">{study.flow.map((step, i) => <li key={step.name}><span className="case-step">{String(i + 1).padStart(2, "0")}</span><strong>{step.name}</strong><p>{step.detail}</p></li>)}</ol>
          <p className="case-caption">A conceptual picture of the flow, not a map of real infrastructure.</p>
        </section>

        <section className="case-panel" aria-labelledby="case-decisions">
          <p className="case-eyebrow">{label("Engineering decisions")}</p>
          <h2 id="case-decisions">Choices that mattered</h2>
          <div className="case-decisions">{study.decisions.map((item) => <div key={item.title}><h3>{item.title}</h3><p>{item.detail}</p></div>)}</div>
        </section>

        {hasWalk ? (
          <section className="case-panel" aria-labelledby="case-walkthrough">
            <p className="case-eyebrow">{label("Walkthrough")}</p>
            <h2 id="case-walkthrough">{project.images?.length ? "Screens and illustrations" : "An illustrated walkthrough"}</h2>
            {project.images?.length ? <ProjectShots images={project.images} /> : <Walkthrough screens={study.walkthrough!} />}
            <p className="case-caption">Everything shown uses made-up data.</p>
          </section>
        ) : null}

        <section className="case-panel" aria-labelledby="case-results">
          <p className="case-eyebrow">{label("Results and limits")}</p>
          <h2 id="case-results">What it shows, and what it doesn&apos;t</h2>
          <div className="case-two case-results">
            <div><h3>Results</h3><ul>{study.results.map((item) => <li key={item}>{item}</li>)}</ul></div>
            <div><h3>Limitations</h3><ul>{study.limitations.map((item) => <li key={item}>{item}</li>)}</ul></div>
          </div>
          <h3 className="case-skills-title">Skills applied</h3>
          <SkillsApplied key={project.id} project={project} onAsk={onAsk} />
        </section>

        <footer className="case-footer" aria-label="Project navigation">
          <Link className="hero-secondary-button" href="/#projects"><ArrowLeft size={16} aria-hidden="true" /> Back to projects</Link>
          <Link className="hero-secondary-button" href={projectPath(previous.id)} aria-label={`Previous project: ${previous.title}`}><ArrowLeft size={16} aria-hidden="true" /> {previous.title}</Link>
          <Link className="hero-secondary-button" href={projectPath(next.id)} aria-label={`Next project: ${next.title}`}>{next.title} <ArrowRight size={16} aria-hidden="true" /></Link>
          <Link className="project-card-link" href="/#contact"><Mail size={16} aria-hidden="true" /> Discuss this project</Link>
        </footer>
        <CaseBackButton watch={backLink} />
      </article>
    </section>
  );
}
