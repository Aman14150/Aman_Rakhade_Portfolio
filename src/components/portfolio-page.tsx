"use client";

import { useCallback, useEffect, useRef, useState } from "react";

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
  Menu,
  ScanLine,
  Search,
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
  type ProjectEntry,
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
import { ProfileDrawer } from "@/components/profile-drawer";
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

function ProjectVisual({ variant }: { variant: "talent" | "claims" | "fax" }) {
  if (variant === "talent") {
    return (
      <div className="project-visual project-visual-talent" role="img" aria-label="Illustration of resumes and job requirements becoming an explained shortlist">
        <div className="project-visual-top"><span className="project-visual-light" /> Screening workspace</div>
        <div className="project-visual-stage project-visual-talent-stage">
          <div className="visual-talent-inputs">
            <div className="visual-talent-heading"><span>Source inputs</span><em>OCR + normalize</em></div>
            <div className="visual-talent-input-row"><UserRound size={17} /><span><strong>Candidate resumes</strong><small>Skills and experience</small></span></div>
            <div className="visual-talent-input-row"><FileText size={17} /><span><strong>Job description</strong><small>Role requirements</small></span></div>
          </div>
          <div className="visual-flow-line"><span /><span /><span /></div>
          <div className="visual-talent-shortlist">
            <div className="visual-talent-heading"><span>Ranked shortlist</span><em>For review</em></div>
            <div className="visual-talent-match"><span className="visual-talent-avatar">A</span><span><strong>Profile A</strong><small>Skills aligned</small></span><span className="visual-talent-check">✓</span></div>
            <div className="visual-talent-match"><span className="visual-talent-avatar">B</span><span><strong>Profile B</strong><small>Relevant experience</small></span><span className="visual-talent-check">✓</span></div>
            <div className="visual-talent-explain"><Sparkles size={13} /> Explainable matches</div>
          </div>
        </div>
        <div className="project-visual-bottom"><span>Extract</span><span>Compare</span><span>Explain</span></div>
      </div>
    );
  }
  if (variant === "claims") {
    return (
      <div className="project-visual project-visual-claims" role="img" aria-label="Illustration of linked claims and policy records producing a grounded summary">
        <div className="project-visual-top"><span className="project-visual-light" /> Claims workspace</div>
        <div className="project-visual-stage project-visual-claims-stage">
          <div className="visual-records"><span><FileText size={15} /> Claim</span><span><FileText size={15} /> Policy</span><span><FileText size={15} /> Finance</span></div>
          <div className="visual-search-node"><Search size={19} /></div>
          <div className="visual-summary-panel"><small>Grounded summary</small><i /><i /><i /><div><span>Source 01</span><span>Source 02</span></div></div>
        </div>
        <div className="project-visual-bottom"><span>Connect</span><span>Retrieve</span><span>Summarize</span></div>
      </div>
    );
  }
  return (
    <div className="project-visual project-visual-fax" role="img" aria-label="Illustration of a clinical fax moving through extraction and staff review">
      <div className="project-visual-top"><span className="project-visual-light" /> Clinical intake</div>
      <div className="project-visual-stage project-visual-fax-stage">
        <div className="visual-fax-sheet"><ScanLine size={22} /><i /><i /><i /><small>Incoming fax</small></div>
        <div className="visual-fax-connector"><span /><span /><span /></div>
        <div className="visual-review-panel"><small>Review queue</small><span><b /> Classified</span><span><b /> Fields extracted</span><span><b /> Patient check</span></div>
      </div>
      <div className="project-visual-bottom"><span>Classify</span><span>Match</span><span>Route</span></div>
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

function ProjectShots({ images }: { images: ProjectEntry["images"] }) {
  if (!images) return null;
  return (
    <div className="project-shots">
      {images.map((image) => (
        <figure key={image.src}>
          <a href={`${BASE}${image.src}`} target="_blank" rel="noreferrer" aria-label={`Open full size: ${image.alt}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`${BASE}${image.src}`} alt={image.alt} width={image.width} height={image.height} loading="lazy" decoding="async" />
          </a>
          <figcaption>{image.caption}</figcaption>
        </figure>
      ))}
    </div>
  );
}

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

function SectionNavigation({
  activeSection,
  variant = "desktop",
  onNavigate,
}: {
  activeSection: string;
  variant?: "desktop" | "mobile";
  onNavigate?: (href: string) => void;
}) {
  const isMobile = variant === "mobile";

  return (
    <nav className={isMobile ? "mobile-menu-nav" : "section-nav"} aria-label="Section navigation">
      {navigation.map((item) => {
        const Icon = navIcons[item.href] ?? Sparkles;
        const isActive = activeSection === item.href;

        return (
          <motion.a
            key={item.href}
            href={item.href}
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
          </motion.a>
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
  useReveal();
  const [activeExperienceId, setActiveExperienceId] = useState(`job-${experiences[0].id}`);
  const scrollProgressRef = useRef<HTMLSpanElement>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  // Desktop docks the profile as a side rail; smaller screens stack it above the page.
  const [profileDesktop, setProfileDesktop] = useState(true);
  const profileToggle = useRef<HTMLButtonElement>(null);
  const [showMoreProjects, setShowMoreProjects] = useState(false);
  const anchorNavigationRef = useRef<string | null>(null);
  const anchorNavigationTimerRef = useRef<number | null>(null);
  const anchorNavigationReleaseRef = useRef<(() => void) | null>(null);
  const [featuredProject, ...remainingProjects] = projects;
  const { Game, play, prepare, stop, label } = useGame();
  const [focusSkill, setFocusSkill] = useState<{ name: string; id: number } | null>(null);
  // Before Nebo goes somewhere, open whatever hides it.
  const onStep = useCallback((step: Step) => {
    if (step.project && projects.findIndex((project) => project.id === step.project) > 2) setShowMoreProjects(true);
    setFocusSkill((old) => (step.skill ? { name: step.skill, id: (old?.id ?? 0) + 1 } : null));
    setProfileOpen(false);
  }, []);
  const guide = useGuide(onStep);
  const { ask, open: guideOpen } = guide;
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

  /** Leaves the game and shows a project's card on the page. */
  const openProject = (id: ProjectId) => {
    stop();
    if (projects.findIndex((project) => project.id === id) > 2) setShowMoreProjects(true);
    beginAnchorNavigation("#projects");
    window.setTimeout(() => {
      const card = document.getElementById(`project-${id}`);
      card?.querySelector("details")?.setAttribute("open", "");
      card?.scrollIntoView({ block: "start" });
      card?.querySelector("summary")?.focus({ preventScroll: true });
    }, 80);
  };

  const toggleProfile = () => setProfileOpen((open) => !open);

  // Rail or overlay follows the screen as it changes, also while the drawer is open (a window made narrower, a tablet turned).
  useEffect(() => {
    const wide = window.matchMedia("(min-width: 1100px)");
    const sync = () => setProfileDesktop(wide.matches);
    sync();
    wide.addEventListener("change", sync);
    return () => wide.removeEventListener("change", sync);
  }, []);

  // Over the page, the drawer is a dialog: the page behind it is inert, and focus comes back to the menu button when it closes.
  const profileCovers = profileOpen && !profileDesktop;
  const coveredBefore = useRef(false);
  // The menu button is hidden while the drawer is open, so focus can only go back to it once it shows again.
  const focusToggleNext = useRef(false);
  useEffect(() => {
    if (!profileOpen && (focusToggleNext.current || coveredBefore.current)) profileToggle.current?.focus({ preventScroll: true });
    if (!profileOpen) focusToggleNext.current = false;
    coveredBefore.current = profileCovers;
  }, [profileCovers, profileOpen]);

  useEffect(() => {
    if (!profileOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (document.documentElement.dataset.playing) return; // the game takes Escape while it is open
        focusToggleNext.current = true;
        setProfileOpen(false);
      }
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [profileOpen]);

  useEffect(() => {
    const sections = Array.from(document.querySelectorAll<HTMLElement>("main > section[id]"));
    if (!sections.length) return;
    let frame = 0;
    const updateActiveSection = () => {
      frame = 0;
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
  }, []);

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
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <div className={`portfolio-scene ${profileOpen ? "profile-is-open" : ""}`}>
        <a href="#main-content" className="skip-link">Skip to content</a>
        <ProfileDrawer
          open={profileOpen}
          desktop={profileDesktop}
          onClose={(fromKeyboard) => { focusToggleNext.current = fromKeyboard; setProfileOpen(false); }}
        />

        <div className="portfolio-layout mx-auto w-full max-w-[80rem] px-4 pb-16 pt-28 sm:px-6 lg:px-8 lg:pt-32" inert={profileCovers}>
          <div className="header-backdrop" aria-hidden="true" />
          <header className="top-bar">
            <button
              type="button"
              className="profile-toggle"
              ref={profileToggle}
              aria-label={profileOpen ? "Close profile sidebar" : "Open profile"}
              aria-expanded={profileOpen}
              aria-controls="profile-sidebar"
              onClick={(event) => { toggleProfile(); if (event.detail > 0) event.currentTarget.blur(); }}
            >
              <Menu size={20} aria-hidden="true" /><span>Profile</span>
            </button>
            <div className="site-header">
              <div className="header-nav-wrap"><SectionNavigation activeSection={activeSection} onNavigate={beginAnchorNavigation} /></div>
              <span className="site-scroll-progress" ref={scrollProgressRef} aria-hidden="true" />
            </div>
            <ThemeToggle />
          </header>
          <main id="main-content" tabIndex={-1} className="content-body portfolio-main">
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
                <article id={`project-${featuredProject.id}`} className="project-card project-card-featured">
                  <ProjectVisual variant="talent" />
                  <div className="space-y-5">
                    <h3 className="text-3xl font-semibold tracking-tight text-white">{featuredProject.title}</h3>
                    <p className="project-period">{featuredProject.subtitle} · {featuredProject.period}</p>
                    <p className="project-summary text-slate-300">{featuredProject.description}</p>
                    <p className="project-outcome">{featuredProject.impact}</p>
                    <details className="project-details">
                      <summary>Explore project<span className="sr-only">: {featuredProject.title}</span></summary>
                      <div className="project-story-grid project-card-story">
                        <div className="project-story-card"><p className="project-flow-label">Problem</p><p className="project-flow-value">{featuredProject.problem}</p></div>
                        <div className="project-story-card"><p className="project-flow-label">What I built</p><p className="project-flow-value">{featuredProject.solution}</p></div>
                        <div className="project-story-card project-story-card-impact"><p className="project-flow-label">Result</p><p className="project-flow-value">{featuredProject.impact}</p></div>
                      </div>
                      <ProjectShots images={featuredProject.images} />
                    </details>
                  </div>
                  <div className="flex flex-wrap gap-2">{featuredProject.stack.map((item) => <span key={item} className="stack-chip">{item}</span>)}</div>
                  <a href="#contact" onClick={() => beginAnchorNavigation("#contact")} className="project-card-link">Discuss this project<ArrowUpRight className="h-4 w-4" /></a>
                </article>
                <motion.div variants={stagger} className="project-grid">
                  {remainingProjects.map((project, index) => (
                    <article key={project.id} id={`project-${project.id}`} hidden={index > 1 && !showMoreProjects} className={`project-card group ${projectRowAccents[index % projectRowAccents.length]}`}>
                      {index < 2 && <ProjectVisual variant={index === 0 ? "claims" : "fax"} />}
                      <div className="space-y-2">
                        <h3 className="text-2xl font-semibold tracking-tight text-white">{project.title}</h3>
                        <p className="project-period">{project.period}</p>
                      </div>
                      <p className="text-sm leading-7 text-slate-300">{project.description}</p>
                      <p className="project-outcome">{project.impact}</p>
                      <details className="project-details">
                        <summary>Explore project<span className="sr-only">: {project.title}</span></summary>
                        <div className="project-card-story">
                          <div><p className="project-flow-label">Problem</p><p className="project-flow-value">{project.problem}</p></div>
                          <div><p className="project-flow-label">What I built</p><p className="project-flow-value">{project.solution}</p></div>
                        </div>
                        <ProjectShots images={project.images} />
                      </details>
                      <div className="flex flex-wrap gap-2">{project.stack.map((item) => <span key={item} className="stack-chip stack-chip-sm">{item}</span>)}</div>
                      <a href={project.href ?? "#contact"} onClick={project.href ? undefined : () => beginAnchorNavigation("#contact")} target={project.href ? "_blank" : undefined} rel={project.href ? "noreferrer" : undefined} className="project-card-link" aria-label={`${project.href ? "View live project" : "Discuss project"}: ${project.title}`}>
                        <span>{project.href ? "View live project" : "Discuss this project"}</span><ArrowUpRight className="h-4 w-4" />
                      </a>
                    </article>
                  ))}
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
          </main>
          <BackToTop focusTargetId="main-content" />
        </div>
        <Nebo guide={guide} />
        {Game ? <Game onClose={stop} onOpenProject={openProject} /> : null}
      </div>
    </MotionConfig>
  );
}
