"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { caseStudies } from "@/data/case-studies";
import { ProjectCaseStudy, projectPath } from "@/components/case-study";
import { ProjectVisual, projectVariants } from "@/components/project-visuals";

const BASE = (process.env.NEXT_PUBLIC_BASE_PATH ?? "");

import {
  ArrowUpRight,
  BriefcaseBusiness,
  Award,
  Cpu,
  Database,
  FolderGit2,
  FileText,
  Gamepad2,
  Mail,
  Phone,
  Sparkles,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import {
  MotionConfig,
  motion,
  type Variants,
} from "framer-motion";
import {
  badgeCollectionUrl,
  certificationGroups,
  certifications,
  education,
  experiences,
  navigation,
  profile,
  projects,
  type ProjectId,
} from "@/data/portfolio";
import { SkillsGalaxy } from "@/components/skills-galaxy";
import { ThemeToggle } from "@/components/theme-toggle";
import { useReveal } from "@/components/use-reveal";
import { useDepth } from "@/components/use-depth";
import { useGame } from "@/game/use-game";
import type { Step } from "@/guide/engine";
import { useGuide } from "@/guide/use-guide";
import { Nebo } from "@/robot/nebo";
import { BackToTop } from "@/components/back-to-top";
import { CopyEmailButton } from "@/components/copy-email-button";
import { DownloadIcon } from "@/components/download-icon";
import { ProfileScene, ProfileSidebar, ProfileToggle, closeProfile } from "@/components/profile-shell";
import { NotFoundSection } from "@/components/not-found-section";
import { GitHubIcon, LinkedinIcon } from "@/components/social-icons";

// Long sections must reveal as soon as they enter a small viewport.
const viewport = { once: true, amount: 0.01 };
const smoothEase = [0.16, 1, 0.3, 1] as const;

function HeroIllustration() {
  return (
    <div className="hero-illustration" aria-hidden="true">
      <div className="hero-illustration-top"><span className="hero-illustration-mark" /><span>From input to insight</span><span className="hero-illustration-dots">•••</span></div>
      <div className="hero-illustration-canvas">
        <div className="hero-illustration-source">
          <span className="hero-illustration-caption">01 / INPUT</span>
          <div className="hero-illustration-source-heading">
            <span className="hero-illustration-source-icon"><FolderGit2 size={19} /></span>
            <strong className="hero-illustration-source-label-full">Source data</strong>
            <strong className="hero-illustration-source-label-compact">Inputs</strong>
          </div>
          <div className="hero-illustration-source-items">
            <span><FileText size={14} /> Documents <i /></span>
            <span><Database size={14} /> Data records <i /></span>
          </div>
        </div>
        <div className="hero-illustration-route"><span /><span /><span /></div>
        <div className="hero-illustration-result">
          <span className="hero-illustration-caption">02 / OUTPUT</span>
          <span className="hero-illustration-result-icon"><Sparkles size={20} /></span>
          <span className="hero-illustration-result-title">Clear decisions</span>
          <span className="hero-illustration-result-line" />
        </div>
      </div>
      <div className="hero-illustration-footer"><span>Thoughtful engineering</span><span>↗</span></div>
    </div>
  );
}

// Cards swing up from below, as if the page had depth.
const fadeUp: Variants = {
  hidden: { opacity: 0, y: 44, rotateX: 16, transformPerspective: 1100 },
  show: {
    opacity: 1,
    y: 0,
    rotateX: 0,
    transition: { duration: 0.6, ease: smoothEase },
  },
};

const stagger: Variants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.09, delayChildren: 0.06 },
  },
};

/** Cards shown before "More projects": TalentMatchAI, CivicDesk, AI Fax and Cognitive Claims. */
const featuredCount = 4;

const projectRowAccents = [
  "project-row-accent-cyan",
  "project-row-accent-blue",
  "project-row-accent-emerald",
] as const;

const navIcons: Record<string, LucideIcon> = {
  "#about": UserRound,
  "#experience": BriefcaseBusiness,
  "#projects": FolderGit2,
  "#skills": Cpu,
  "#contact": Mail,
};

const compactNavLabels: Record<string, string> = {
  "#about": "About",
  "#projects": "Projects",
  "#experience": "Work",
  "#skills": "Skills",
  "#contact": "Contact",
};

type ExperienceItem = {
  id: string;
  title: string;
  organization: string;
  period: string;
  summary: string;
  bullets: string[];
};

/** Sections with no tab of their own, and the tab that stays lit while they are on screen. */
const tabOf: Record<string, string> = { "#certifications": "#skills" };

const MotionLink = motion.create(Link);

function SectionNavigation({
  activeSection,
  variant = "desktop",
  onNavigate,
  fromDetail = false,
}: {
  activeSection: string;
  variant?: "desktop" | "mobile";
  onNavigate?: (href: string) => void;
  fromDetail?: boolean;
}) {
  const isMobile = variant === "mobile";

  return (
    <nav className={isMobile ? "mobile-menu-nav" : "section-nav"} aria-label="Section navigation">
      {navigation.map((item) => {
        const Icon = navIcons[item.href] ?? Sparkles;
        const isActive = activeSection === item.href;

        return (
          <MotionLink
            key={item.href}
            href={fromDetail ? `/${item.href}` : item.href}
            aria-label={item.label}
            aria-current={isActive ? "location" : undefined}
            onClick={() => onNavigate?.(item.href)}
            whileTap={{ scale: 0.97 }}
            className={isMobile ? "mobile-menu-link" : "section-nav-link"}
          >
            {isActive ? (
              <motion.span
                layoutId={isMobile ? "mobile-nav-indicator" : "desktop-nav-indicator"}
                className={isMobile ? "mobile-menu-indicator" : "section-nav-indicator"}
                transition={{ type: "spring", stiffness: 380, damping: 32 }}
              />
            ) : null}

            <span className={isMobile ? "mobile-menu-content" : "relative z-10 flex items-center gap-2.5"}>
              <span className={isMobile ? "mobile-menu-icon" : "section-nav-icon"}>
                <Icon className="h-4 w-4" />
              </span>
              {isMobile ? <span className="mobile-menu-label">{item.label}</span> : <span className="section-nav-label"><span className="section-nav-label-text"><span className="nav-label-full">{item.label}</span><span className="nav-label-compact" aria-hidden="true">{compactNavLabels[item.href]}</span></span></span>}
            </span>
          </MotionLink>
        );
      })}
    </nav>
  );
}

function ExperienceList({ items, activeId }: { items: ExperienceItem[]; activeId: string }) {
  return (
    <div className="experience-list">
      {items.map((item) => (
        <article
          key={item.id}
          id={item.id}
          data-experience-id={item.id}
          className={`experience-entry ${item.id === activeId ? "experience-entry-active" : ""}`}
        >
          <div className="experience-marker" aria-hidden="true"><BriefcaseBusiness className="h-4 w-4" /></div>
          <div className="experience-card">
            <div className="experience-card-heading">
              <div>
                <h3>{item.title}</h3>
                <p className="experience-company">{item.organization}</p>
              </div>
              <p className="experience-period">{item.period}</p>
            </div>
            <div className="experience-card-body">
              <p className="experience-summary">{item.summary}</p>
              {item.bullets.length > 0 && (
                <ul className="experience-points">
                  {item.bullets.map((bullet) => <li key={`${item.id}-${bullet}`}>{bullet}</li>)}
                </ul>
              )}
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}

export function PortfolioPage() {
  const [activeSection, setActiveSection] = useState("#about");
  const pathname = usePathname();
  const router = useRouter();
  const detailProject = projects.find(item => pathname?.replace(/\/$/, "") === `/projects/${item.id}`);
  // Any other address (an old or mistyped link) gets the not-found panel, not the home page.
  const isHome = !pathname || pathname === "/";
  useReveal(pathname ?? "/");
  const [activeExperienceId, setActiveExperienceId] = useState(`job-${experiences[0].id}`);
  const scrollProgressRef = useRef<HTMLSpanElement>(null);
  const [showMoreProjects, setShowMoreProjects] = useState(false);
  const anchorNavigationRef = useRef<string | null>(null);
  const anchorNavigationTimerRef = useRef<number | null>(null);
  const anchorNavigationReleaseRef = useRef<(() => void) | null>(null);

  const { Game, play, prepare, stop, label } = useGame();
  const [focusSkill, setFocusSkill] = useState<{ name: string; id: number } | null>(null);
  // Before Nebo goes somewhere, open whatever hides it.
  const onStep = useCallback(async (step: Step) => {
    if (step.project && projects.findIndex((project) => project.id === step.project) >= featuredCount) setShowMoreProjects(true);
    setFocusSkill((old) => (step.skill ? { name: step.skill, id: (old?.id ?? 0) + 1 } : null));
    closeProfile();
    if (detailProject && step.target && !document.getElementById(step.target)) {
      // On a case study, another project opens its own case study; anything else is on the home page.
      const otherProject = step.project && step.target === `project-${step.project}` ? step.project : null;
      // A step with its own link (such as "not listed: email Aman") needs no trip home: Nebo stays on this case study.
      if (step.link && !otherProject) return { ...step, target: `project-${detailProject.id}` };
      router.push(otherProject ? projectPath(otherProject) : "/", { scroll: !otherProject ? false : true });
      // Wait for the home content to mount before Nebo focuses its target.
      const deadline = performance.now() + 4000;
      while (!document.getElementById(step.target) && performance.now() < deadline) {
        await new Promise<void>(resolve => window.requestAnimationFrame(() => resolve()));
      }
    }
  }, [detailProject, router]);
  const guide = useGuide(onStep);
  const { ask, open: guideOpen, setProjectContext } = guide;
  useEffect(() => { if (detailProject) setProjectContext(detailProject.id); }, [detailProject, setProjectContext]);
  const askAboutSkill = useCallback((name: string) => void ask(`Does he know ${name}?`), [ask]);
  useDepth();
  const experienceItems: ExperienceItem[] = experiences.map((experience) => ({
    id: `job-${experience.id}`,
    title: experience.role,
    organization: experience.company,
    period: experience.period,
    summary: experience.bullets[0] ?? "",
    bullets: experience.bullets.slice(1),
  }));

  const beginAnchorNavigation = (href: string) => {
    anchorNavigationReleaseRef.current?.();
    anchorNavigationRef.current = href;
    setActiveSection(href);
    const releaseNavigation = () => {
      if (anchorNavigationRef.current === href) anchorNavigationRef.current = null;
      if (anchorNavigationTimerRef.current !== null) window.clearTimeout(anchorNavigationTimerRef.current);
      anchorNavigationTimerRef.current = null;
      window.removeEventListener("scrollend", releaseNavigation);
      if (anchorNavigationReleaseRef.current === releaseNavigation) anchorNavigationReleaseRef.current = null;
    };
    anchorNavigationReleaseRef.current = releaseNavigation;
    window.addEventListener("scrollend", releaseNavigation, { once: true });
    anchorNavigationTimerRef.current = window.setTimeout(releaseNavigation, 3000);
  };

  /** Leaves the game and opens the project case study. */
  const openProject = (id: ProjectId) => {
    stop();
    router.push(projectPath(id));
  };

  // A case study opened from the page starts at its top, and its title takes the focus so screen readers announce it.
  // (The page segment renders nothing, so the router has no element of its own to scroll to.)
  const shownRoute = useRef(pathname);
  useEffect(() => {
    if (shownRoute.current === pathname) return;
    shownRoute.current = pathname;
    if (!detailProject) return;
    window.scrollTo({ top: 0, behavior: "instant" });
    document.getElementById("case-title")?.focus({ preventScroll: true });
  }, [pathname, detailProject]);

  useEffect(() => {
    if (detailProject) return;
    const sections = Array.from(document.querySelectorAll<HTMLElement>("main > section[id]"));
    if (!sections.length) return;
    let frame = 0;
    const updateActiveSection = () => {
      frame = 0;
      // A late resize or scroll after leaving for a case study must not write a home section into its address.
      if (window.location.pathname.includes("/projects/")) return;
      const headerBottom = document.querySelector("header")?.getBoundingClientRect().bottom ?? 0;
      const viewportBottom = window.innerHeight;
      const atBottom = window.scrollY + viewportBottom >= document.documentElement.scrollHeight - 4;
      const scrollable = document.documentElement.scrollHeight - viewportBottom;
      const progress = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
      if (scrollProgressRef.current) scrollProgressRef.current.style.transform = `scaleX(${progress})`;
      const anchorTarget = anchorNavigationRef.current;
      if (anchorTarget) {
        setActiveSection(anchorTarget);
        if (window.location.hash !== anchorTarget) {
          window.history.replaceState(window.history.state, "", anchorTarget);
        }
        return;
      }
      let currentSection = sections[0];
      let largestVisibleHeight = -1;
      for (const section of sections) {
        const rect = section.getBoundingClientRect();
        const visibleHeight = Math.max(0, Math.min(rect.bottom, viewportBottom) - Math.max(rect.top, headerBottom));
        if (visibleHeight > largestVisibleHeight) {
          largestVisibleHeight = visibleHeight;
          currentSection = section;
        }
      }
      // Keep a heading aligned beneath the sticky header selected after an anchor jump.
      const alignedSection = sections.find((section) => {
        const top = section.getBoundingClientRect().top;
        return Math.abs(top - headerBottom) <= 32;
      });
      if (alignedSection) currentSection = alignedSection;
      if (window.scrollY <= 4) currentSection = sections[0];
      // The address keeps the real section; a section without its own tab lights the tab it belongs under.
      const sectionHash = `#${atBottom ? sections[sections.length - 1].id : currentSection.id}`;
      setActiveSection(tabOf[sectionHash] ?? sectionHash);
      if (window.location.hash !== sectionHash) {
        window.history.replaceState(window.history.state, "", sectionHash);
      }
    };
    const scheduleUpdate = () => {
      if (!frame) frame = window.requestAnimationFrame(updateActiveSection);
    };
    const initialHash = window.location.hash;
    if (initialHash && document.getElementById(initialHash.slice(1))) {
      anchorNavigationRef.current = initialHash;
      document.getElementById(initialHash.slice(1))?.scrollIntoView({ block: "start", behavior: "instant" });
      window.requestAnimationFrame(() => { if (anchorNavigationRef.current === initialHash) anchorNavigationRef.current = null; });
    }
    updateActiveSection();
    const observer = new ResizeObserver(scheduleUpdate);
    sections.forEach((section) => observer.observe(section));
    const header = document.querySelector("header");
    if (header) observer.observe(header);
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate);
    return () => {
      observer.disconnect();
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
    };
  }, [pathname, detailProject]);

  useEffect(() => {
    const section = document.querySelector<HTMLElement>("#experience");
    if (!section) return;
    let frame = 0;
    const updateActiveExperience = () => {
      frame = 0;
      const focusLine = window.innerHeight * 0.4;
      const entries = Array.from(section.querySelectorAll<HTMLElement>(".experience-entry"))
        .filter((entry) => entry.getBoundingClientRect().height > 0);
      if (!entries.length) return;
      const crossingEntry = entries.find((entry) => {
        const rect = entry.getBoundingClientRect();
        return rect.top <= focusLine && rect.bottom >= focusLine;
      });
      const closestEntry = crossingEntry ?? entries.reduce((closest, entry) => {
        const entryRect = entry.getBoundingClientRect();
        const closestRect = closest.getBoundingClientRect();
        const entryDistance = Math.abs((entryRect.top + entryRect.bottom) / 2 - focusLine);
        const closestDistance = Math.abs((closestRect.top + closestRect.bottom) / 2 - focusLine);
        return entryDistance < closestDistance ? entry : closest;
      });
      const nextId = closestEntry.dataset.experienceId;
      if (nextId) setActiveExperienceId((currentId) => currentId === nextId ? currentId : nextId);
    };
    const scheduleUpdate = () => {
      if (!frame) frame = window.requestAnimationFrame(updateActiveExperience);
    };
    updateActiveExperience();
    const observer = new ResizeObserver(scheduleUpdate);
    observer.observe(section);
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate);
    return () => {
      observer.disconnect();
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      anchorNavigationReleaseRef.current?.();
    };
  }, [pathname]);

  return (
    <MotionConfig reducedMotion="user">
      <ProfileScene>
        <a href="#main-content" className="skip-link">Skip to content</a>
        <ProfileSidebar />

        <div className="portfolio-layout mx-auto w-full max-w-[80rem] px-4 pb-16 pt-28 sm:px-6 lg:px-8 lg:pt-32">
          <div className="header-backdrop" aria-hidden="true" />
          <header className="top-bar">
            <ProfileToggle />
            <div className="site-header">
              <div className="header-nav-wrap"><SectionNavigation activeSection={detailProject ? "#projects" : isHome ? activeSection : ""} fromDetail={!isHome} onNavigate={isHome ? beginAnchorNavigation : undefined} /></div>
              <span className="site-scroll-progress" ref={scrollProgressRef} aria-hidden="true" />
            </div>
            <ThemeToggle />
          </header>
          <main id="main-content" tabIndex={-1} className="content-body portfolio-main">
            {detailProject ? <ProjectCaseStudy key={detailProject.id} project={detailProject} onAsk={(question) => void ask(question)} /> : !isHome ? <NotFoundSection /> : <>
            <motion.section id="about" variants={stagger} initial={false} animate="show" className="narrative-shell hero-section anchor-section">
              <div className="narrative-section hero-layout">
                <div className="hero-copy">
                  <motion.div variants={fadeUp} className="space-y-3">
                    <h1 className="hero-title" aria-label="Hello, I'm Aman Rakhade">
                      <span className="hero-title-intro">Hello, I&apos;m</span>
                      <span className="hero-title-name">Aman Rakhade</span>
                    </h1>
                    <p className="hero-role">{profile.title} at {experiences[0].company}</p>
                    <p className="hero-summary text-slate-300">{profile.heroSummary}</p>
                  </motion.div>
                  <motion.div variants={fadeUp} className="hero-actions">
                    <button type="button" className="hero-secondary-button play-button" onClick={() => void play()} onPointerEnter={prepare}><Gamepad2 className="h-5 w-5" aria-hidden="true" />{label("Play Nebo's Galaxy")}</button>
                    <a href={`${BASE}${profile.resume}`} download className="hero-secondary-button resume-button"><DownloadIcon className="h-4 w-4" />Resume</a>
                    <span className="hero-social-pair">
                      <a href={profile.github} target="_blank" rel="noreferrer" className="identity-social-link" aria-label="GitHub profile"><GitHubIcon className="h-5 w-5" /></a>
                      <a href={profile.linkedin} target="_blank" rel="noreferrer" className="identity-social-link" aria-label="LinkedIn profile"><LinkedinIcon className="h-5 w-5" /></a>
                    </span>
                  </motion.div>
                </div>
                <motion.div variants={fadeUp} className="hero-art"><HeroIllustration /></motion.div>
              </div>
            </motion.section>

            <motion.section id="projects" variants={stagger} initial="hidden" whileInView="show" viewport={viewport} className="narrative-shell anchor-section">
              <div className="narrative-section space-y-8 p-6 sm:p-10">
                <motion.h2 variants={fadeUp} className="section-title text-white">Projects</motion.h2>
                <motion.div variants={stagger} className="project-grid case-index-grid">
                  {projects.map((project, index) => {
                    const variant = projectVariants[project.id];
                    const study = caseStudies[project.id];
                    return (
                      <article key={project.id} id={`project-${project.id}`} hidden={index >= featuredCount && !showMoreProjects} className={`project-card group ${projectRowAccents[index % projectRowAccents.length]}`}>
                        {variant ? <ProjectVisual variant={variant} /> : null}
                        <div className="space-y-2">
                          <p className="case-card-category">{study.category}{study.status.startsWith("Current") ? " · Current" : ""}</p>
                          <h3 className="text-2xl font-semibold tracking-tight text-white">{project.title}</h3>
                          <p className="project-period">{project.period}</p>
                        </div>
                        <p className="text-sm leading-7 text-slate-300">{project.description}</p>
                        <p className="case-card-role"><strong>My part:</strong> {study.role}</p>
                        <p className="project-outcome">{project.impact}</p>
                        <div className="flex flex-wrap gap-2">{project.stack.slice(0, 6).map(item => <span key={item} className="stack-chip stack-chip-sm">{item}</span>)}{project.stack.length > 6 ? <span className="stack-chip stack-chip-sm">+{project.stack.length - 6}</span> : null}</div>
                        <Link href={projectPath(project.id)} className="project-card-link case-explore" aria-label={`Explore project: ${project.title}`}>Explore project <ArrowUpRight className="h-4 w-4" /></Link>
                      </article>
                    );
                  })}
                </motion.div>
                <button type="button" className="hero-secondary-button" aria-expanded={showMoreProjects} onClick={() => setShowMoreProjects(!showMoreProjects)}>{showMoreProjects ? "Show fewer projects" : "More projects"}</button>
              </div>
            </motion.section>

            <motion.section id="experience" variants={stagger} initial="hidden" whileInView="show" viewport={viewport} className="narrative-shell anchor-section">
              <div className="narrative-section space-y-8 p-6 sm:p-10">
                <motion.h2 variants={fadeUp} className="section-title text-white">Experience</motion.h2>
                <ExperienceList items={experienceItems.slice(0, 2)} activeId={activeExperienceId} />
                <details className="project-details"><summary>Earlier internships</summary><ExperienceList items={experienceItems.slice(2)} activeId={activeExperienceId} /></details>
                <div id="education" className="education-card">
                  <h3>Education</h3>
                  <ul>
                    {education.map((item) => (
                      <li key={item.title}><strong>{item.title}</strong><span>{item.place}</span><span className="education-result">{item.period} · {item.result}</span></li>
                    ))}
                  </ul>
                </div>
              </div>
            </motion.section>

            <motion.section id="skills" variants={stagger} initial="hidden" whileInView="show" viewport={viewport} className="narrative-shell anchor-section">
              <div className="narrative-section space-y-5 p-6 sm:p-8">
                <motion.h2 variants={fadeUp} className="section-title text-white">Skills</motion.h2>
                <motion.div variants={fadeUp}><SkillsGalaxy focus={guideOpen ? focusSkill : null} onPick={askAboutSkill} /></motion.div>
                <div className="case-evidence-strip">
                  <h3>Skills in practice</h3>
                  <p>Where the skills above were used in real work. Press a skill in the galaxy and Nebo shows the evidence. Training badges are listed separately below.</p>
                  <div className="case-evidence-grid">{[
                    { id: "civicdesk" as const, title: "AWS & full-stack delivery (hands-on)", tools: "Next.js · Fastify · PostgreSQL · Cognito · ECS · ECR · RDS · Terraform · Docker" },
                    { id: "talentmatch" as const, title: "Applied AI & full stack", tools: "Python · FastAPI · React · Azure OpenAI" },
                    { id: "claims" as const, title: "Search and data engineering", tools: "Document Intelligence · Fabric · Azure AI Search" },
                    { id: "fax" as const, title: "Document workflows", tools: "Content Understanding · Logic Apps · Azure Functions" },
                    { id: "mediassist" as const, title: "Voice and agents", tools: "ElevenLabs · RAG · Microsoft Graph" },
                  ].map(item => <Link key={item.id} href={projectPath(item.id)}><strong>{item.title} <ArrowUpRight size={14} /></strong><span>{item.tools}</span></Link>)}</div>
                </div>
              </div>
            </motion.section>

            <motion.section id="certifications" variants={stagger} initial="hidden" whileInView="show" viewport={viewport} className="narrative-shell anchor-section" aria-labelledby="certifications-heading">
              <div className="narrative-section space-y-8 p-6 sm:p-10">
                <motion.h2 id="certifications-heading" variants={fadeUp} className="section-title text-white">Certifications &amp; Badges</motion.h2>
                <div className="certification-grid">
                  {certificationGroups.map((group) => (
                    <article key={group.provider} className="certification-card">
                      <h3 className="certification-provider">{group.provider}</h3>
                      <div className="certification-credentials">
                        {certifications.filter((credential) => credential.provider === group.provider).map((credential) => (
                          <div key={credential.title} className="certification-credential">
                            {credential.image ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={`${BASE}${credential.image}`} alt={`${credential.title} badge`} width={96} height={96} loading="lazy" decoding="async" className="certification-image" />
                            ) : <Award className="certification-placeholder" aria-hidden="true" />}
                            <div className="certification-details">
                              <h4>{credential.title}</h4>
                              <p>{credential.issuer} · {credential.date}</p>
                              <a href={credential.href} target="_blank" rel="noreferrer" className="project-card-link" aria-label={`View credential: ${credential.title}`}>
                                View badge<ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                              </a>
                            </div>
                          </div>
                        ))}
                      </div>
                      <div className="certification-skills">
                        <p>Related skills</p>
                        <ul>{group.skills.map((skill) => <li key={skill}>{skill}</li>)}</ul>
                      </div>
                    </article>
                  ))}
                </div>
                <div className="certification-collection-row">
                  <span>Explore the full badge collection</span>
                  <a href={badgeCollectionUrl} target="_blank" rel="noreferrer" className="hero-secondary-button">View Credly profile<ArrowUpRight className="h-4 w-4" aria-hidden="true" /></a>
                </div>
              </div>
            </motion.section>

            <motion.section id="contact" variants={stagger} initial="hidden" whileInView="show" viewport={viewport} className="narrative-shell anchor-section">
              <div className="narrative-section contact-section p-6 sm:p-10">
                <div className="contact-intro">
                  <motion.h2 variants={fadeUp} className="section-title text-white">Get in touch</motion.h2>
                  <p>{profile.availability}</p>
                </div>
                <div className="contact-layout">
                  <div id="contact-email" className="contact-feature">
                    <span className="contact-feature-label"><Mail className="h-5 w-5" aria-hidden="true" /> Email</span>
                    <a href={`mailto:${profile.email}`} className="contact-primary-link">
                      <span>{profile.email}</span><ArrowUpRight className="h-6 w-6" aria-hidden="true" />
                    </a>
                    <CopyEmailButton email={profile.email} />
                  </div>
                  <div className="contact-links">
                    <a id="contact-phone" href={`tel:${profile.phone.replace(/\s/g, "")}`} className="contact-row"><span className="contact-link-icon"><Phone className="h-5 w-5" aria-hidden="true" /></span><span className="contact-link-copy"><small>Phone</small><strong>{profile.phone}</strong></span><ArrowUpRight className="h-4 w-4" aria-hidden="true" /></a>
                    <a id="contact-linkedin" href={profile.linkedin} target="_blank" rel="noreferrer" className="contact-row"><span className="contact-link-icon"><LinkedinIcon className="h-5 w-5" /></span><span className="contact-link-copy"><strong>LinkedIn</strong></span><ArrowUpRight className="h-4 w-4" aria-hidden="true" /></a>
                    <a id="contact-github" href={profile.github} target="_blank" rel="noreferrer" className="contact-row"><span className="contact-link-icon"><GitHubIcon className="h-5 w-5" /></span><span className="contact-link-copy"><strong>GitHub</strong></span><ArrowUpRight className="h-4 w-4" aria-hidden="true" /></a>
                  </div>
                </div>
              </div>
            </motion.section>
            </>}
          </main>
          <BackToTop focusTargetId="main-content" />
        </div>
        <Nebo guide={guide} />
        {Game ? <Game onClose={stop} onOpenProject={openProject} /> : null}
      </ProfileScene>
    </MotionConfig>
  );
}
