"use client";

import { useState, type CSSProperties } from "react";
import {
  AppWindow,
  AudioLines,
  Bot,
  Brain,
  BrainCircuit,
  Cloud,
  Code2,
  Database,
  Globe,
  Languages,
  Layers,
  MessageSquareText,
  Mic,
  Pause,
  Play,
  ScanText,
  Search,
  Server,
  Sparkles,
  Workflow,
  type LucideIcon,
} from "lucide-react";
import { skillOrbits, type Skill, type SkillIconKey, type SkillOrbitTone, type SkillRing } from "@/data/portfolio";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const skillIcons: Record<SkillIconKey, LucideIcon> = {
  scan: ScanText,
  brain: Brain,
  prompt: MessageSquareText,
  languages: Languages,
  layers: Layers,
  search: Search,
  vector: Database,
  globe: Globe,
  bot: Bot,
  workflow: Workflow,
  voice: AudioLines,
  mic: Mic,
  database: Database,
  server: Server,
  app: AppWindow,
  sparkles: Sparkles,
};

const tabIcons: Record<SkillOrbitTone, LucideIcon> = { ai: BrainCircuit, cloud: Cloud, sky: Code2 };

function RingMark({ ring }: { ring: Omit<SkillRing, "skills"> }) {
  const Icon = skillIcons[ring.icon ?? "app"];
  return (
    <span className="skills-orbit-mark" aria-hidden="true">
      {ring.logo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`${BASE}${ring.logo}`} alt="" width={28} height={28} loading="lazy" decoding="async" />
      ) : <Icon size={22} />}
    </span>
  );
}

function SkillIcon({ skill }: { skill: Skill }) {
  const Icon = skill.icon ? skillIcons[skill.icon] : null;
  return (
    <span className="skills-galaxy-logo" aria-hidden="true">
      {skill.logo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`${BASE}${skill.logo}`} alt="" width={32} height={32} loading="lazy" decoding="async" />
      ) : Icon ? <Icon size={22} /> : <span className="skills-galaxy-monogram">{skill.mark}</span>}
    </span>
  );
}

type SatelliteProps = { skill: Skill; index: number; count: number; ringIndex: number };

function orbitDelay(index: number, count: number, ringIndex: number): CSSProperties {
  const duration = [58, 72, 86][ringIndex];
  return { "--orbit-delay": `${-index * duration / count}s` } as CSSProperties;
}

function SkillSatellite({ skill, index, count, ringIndex }: SatelliteProps) {
  return (
    <div className="skills-galaxy-satellite" style={orbitDelay(index, count, ringIndex)} tabIndex={0} aria-label={skill.name}>
      <div className="skills-galaxy-satellite-face">
        <SkillIcon skill={skill} />
        <span className="skills-galaxy-satellite-name">{skill.name}</span>
      </div>
    </div>
  );
}

function CloudSatellite({ skill, index, count, ringIndex }: SatelliteProps) {
  return (
    <div className="skills-cloud-satellite" style={orbitDelay(index, count, ringIndex)} tabIndex={0} aria-label={skill.name}>
      <SkillIcon skill={skill} />
      <span className="skills-galaxy-satellite-name">{skill.name}</span>
    </div>
  );
}

export function SkillsGalaxy() {
  const [selectedTone, setSelectedTone] = useState<SkillOrbitTone>(skillOrbits[0].tone);
  // WCAG 2.2.2: the orbits move continuously, so visitors need a way to stop them.
  const [paused, setPaused] = useState(false);
  const group = skillOrbits.find((orbit) => orbit.tone === selectedTone) ?? skillOrbits[0];
  const CoreIcon = tabIcons[group.tone];

  return (
    <div className={`skills-galaxy ${paused ? "skills-galaxy-paused" : ""}`}>
      <div className="skills-galaxy-switcher" role="group" aria-label="Choose skills view" data-active={selectedTone}>
        {skillOrbits.map((orbit) => {
          const TabIcon = tabIcons[orbit.tone];
          return (
            <button
              key={orbit.tone}
              type="button"
              className="skills-galaxy-switch"
              aria-pressed={selectedTone === orbit.tone}
              onClick={() => setSelectedTone(orbit.tone)}
            >
              <TabIcon size={19} aria-hidden="true" />
              {orbit.label}
            </button>
          );
        })}
      </div>
      <section className={`skills-galaxy-card skills-galaxy-${group.tone}`} aria-label={`${group.title} skills`}>
          <div className="skills-orbit-headings" aria-label="Orbit groups">
            {group.rings.map((ring, ringIndex) => (
              <div key={ring.name} className={`skills-orbit-heading skills-orbit-heading-${ringIndex}`}>
                <RingMark ring={ring} />
                <span>{ring.name}</span>
              </div>
            ))}
          </div>
          <div className="skills-galaxy-panel" key={group.tone}>
            {group.tone === "cloud" ? (
              <div className="skills-cloud-stage">
                {group.rings.map((ring, ringIndex) => (
                  <div key={ring.name} role="group" aria-label={`${ring.name} services`} className={`skills-cloud-orbit skills-cloud-orbit-${ringIndex}`}>
                    <div className="skills-cloud-ring" aria-hidden="true" />
                    <h4 className="skills-cloud-ring-title"><RingMark ring={ring} />{ring.name}</h4>
                    <div className="skills-cloud-services">
                      {ring.skills.map((skill, index) => (
                        <CloudSatellite key={skill.name} skill={skill} index={index} count={ring.skills.length} ringIndex={ringIndex} />
                      ))}
                    </div>
                  </div>
                ))}
                {group.core ? (
                  <div
                    className="skills-cloud-core"
                    tabIndex={0}
                    aria-label={`${group.core.name} — ${group.core.description}`}
                  >
                    <SkillIcon skill={group.core} />
                    <span className="skills-cloud-core-label">
                      <strong>{group.core.name}</strong>
                      <small>{group.core.description}</small>
                    </span>
                  </div>
                ) : null}
              </div>
            ) : <div className="skills-stack-stage">
              {group.rings.map((ring, ringIndex) => (
                <div key={ring.name} role="group" aria-label={`${ring.name} skills`} className={`skills-stack-orbit skills-stack-orbit-${ringIndex}`}>
                  <h4 className="skills-stack-ring-title"><RingMark ring={ring} />{ring.name}</h4>
                  <div className="skills-galaxy-rotator">
                    {ring.skills.map((skill, index) => (
                      <SkillSatellite key={skill.name} skill={skill} index={index} count={ring.skills.length} ringIndex={ringIndex} />
                    ))}
                  </div>
                </div>
              ))}
              <div className="skills-stack-core" aria-hidden="true">
                <CoreIcon size={23} />
              </div>
            </div>}
          </div>
          <div className="skills-galaxy-toolbar">
            <button
              type="button"
              className="skills-motion-toggle"
              onClick={() => setPaused(!paused)}
            >
              {paused ? <Play size={14} aria-hidden="true" /> : <Pause size={14} aria-hidden="true" />}
              {paused ? "Resume motion" : "Pause motion"}
            </button>
          </div>
      </section>
    </div>
  );
}
