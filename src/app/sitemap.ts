import type { MetadataRoute } from "next";

// Required for `output: "export"`: the sitemap is generated once at build time.
export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: "https://aman14150.github.io/Aman_Rakhade_Portfolio/",
      changeFrequency: "monthly",
      priority: 1,
    },
  ];
}
