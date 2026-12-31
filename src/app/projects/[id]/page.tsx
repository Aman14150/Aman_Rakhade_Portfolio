import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { projects } from "@/data/portfolio";

export const dynamicParams = false;
export function generateStaticParams() {
  return projects.map(project => ({ id: project.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const project = projects.find(item => item.id === id);
  if (!project) notFound();
  const canonical = `https://aman14150.github.io/Aman_Rakhade_Portfolio/projects/${project.id}/`;
  return {
    title: project.title,
    description: project.description,
    alternates: { canonical },
    openGraph: { title: project.title, description: project.description, url: canonical, type: "article" },
  };
}

// The persistent portfolio shell renders the route's case study while keeping
// the navigation, profile, theme and Nebo instance alive across routes.
export default function ProjectPage() {
  return null;
}
