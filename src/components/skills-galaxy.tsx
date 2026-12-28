"use client";

import { useRef, useState } from "react";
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
import { useGalaxy } from "@/components/use-galaxy";
import { skillOrbits, type OrbitSkill, type SkillIconKey, type SkillOrbitTone, type SkillRing } from "@/data/portfolio";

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

function SkillIcon({ skill }: { skill: OrbitSkill }) {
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

type SatelliteProps = { skill: OrbitSkill; index: number; count: number; ringIndex: number; cloud: boolean; onPick: (name: string) => void };

/** One skill. use-galaxy.ts moves it around its orbit; without that it falls back to the plain list layout. */
function Satellite({ skill, index, count, ringIndex, cloud, onPick }: SatelliteProps) {
  return (
    <button
      type="button"
      className={cloud ? "skills-cloud-satellite" : "skills-galaxy-satellite"}
      data-skill={skill.name}
      data-ring={ringIndex}
      data-start={index / count}
      aria-label={`${skill.name}: ask where Aman used it`}
      onClick={() => onPick(skill.name)}
    >
      <SkillIcon skill={skill} />
      <span className="skills-galaxy-satellite-name">{skill.name}</span>
    </button>
  );
}

const toneOf = (name: string) => skillOrbits.find((orbit) => orbit.core?.name === name || orbit.rings.some((ring) => ring.skills.some((skill) => skill.name === name)))?.tone;

/** `focus` is the skill Nebo is explaining: its orbit comes forward and waits. `id` changes each time one is asked for. */
export function SkillsGalaxy({ focus, onPick }: { focus: { name: string; id: number } | null; onPick: (name: string) => void }) {
  const [selectedTone, setSelectedTone] = useState<SkillOrbitTone>(skillOrbits[0].tone);
  // WCAG 2.2.2: the orbits move continuously, so visitors need a way to stop them.
  const [paused, setPaused] = useState(false);
  const group = skillOrbits.find((orbit) => orbit.tone === selectedTone) ?? skillOrbits[0];
  const CoreIcon = tabIcons[group.tone];
  const [shownFocus, setShownFocus] = useState(focus?.id);
  if (focus && focus.id !== shownFocus) {
    // Open the galaxy that holds the skill being explained.
    setShownFocus(focus.id);
    setSelectedTone(toneOf(focus.name) ?? selectedTone);
  }
  const stage = useRef<HTMLDivElement>(null);
  useGalaxy(stage, { paused, focus: focus?.name, tone: selectedTone });

  return (
    <div id="galaxy" className={`skills-galaxy ${paused ? "skills-galaxy-paused" : ""}`}>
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
              <div ref={stage} className="skills-cloud-stage">
                {group.rings.map((ring, ringIndex) => (
                  <div key={ring.name} role="group" aria-label={`${ring.name} services`} className={`skills-cloud-orbit skills-cloud-orbit-${ringIndex}`}>
                    <div className="skills-cloud-ring" aria-hidden="true" />
                    <h4 className="skills-cloud-ring-title"><RingMark ring={ring} />{ring.name}</h4>
                    <div className="skills-cloud-services">
                      {ring.skills.map((skill, index) => (
                        <Satellite key={skill.name} cloud skill={skill} index={index} count={ring.skills.length} ringIndex={ringIndex} onPick={onPick} />
                      ))}
                    </div>
                  </div>
                ))}
                {group.core ? (
                  <button
                    type="button"
                    className="skills-cloud-core"
                    data-skill={group.core.name}
                    aria-label={`${group.core.name}, ${group.core.description}: ask where Aman used it`}
                    onClick={() => onPick(group.core!.name)}
                  >
                    <SkillIcon skill={group.core} />
                    <span className="skills-cloud-core-label">
                      <strong>{group.core.name}</strong>
                      <small>{group.core.description}</small>
                    </span>
                  </button>
                ) : null}
              </div>
            ) : <div ref={stage} className="skills-stack-stage">
              {group.rings.map((ring, ringIndex) => (
                <div key={ring.name} role="group" aria-label={`${ring.name} skills`} className={`skills-stack-orbit skills-stack-orbit-${ringIndex}`}>
                  <h4 className="skills-stack-ring-title"><RingMark ring={ring} />{ring.name}</h4>
                  <div className="skills-galaxy-rotator">
                    {ring.skills.map((skill, index) => (
                      <Satellite key={skill.name} cloud={false} skill={skill} index={index} count={ring.skills.length} ringIndex={ringIndex} onPick={onPick} />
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
            <span className="skills-galaxy-hint">Drag to spin. Tap a skill to ask Nebo about it.</span>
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
