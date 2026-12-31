import type { MetadataRoute } from "next";
import { projects } from "@/data/portfolio";

// Required for `output: "export"`: the sitemap is generated once at build time.
export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: "https://aman14150.github.io/Aman_Rakhade_Portfolio/",
      changeFrequency: "monthly",
      priority: 1,
    },
    ...projects.map(project => ({ url: `https://aman14150.github.io/Aman_Rakhade_Portfolio/projects/${project.id}/`, priority: 0.8 })),
  ];
}
