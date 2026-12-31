import type { Metadata } from "next";

export const metadata: Metadata = { title: "Page not found" };

// The shared shell in layout.tsx shows the "page not found" panel (src/components/not-found-section.tsx),
// so the header, theme and Nebo stay. This segment renders nothing of its own.
export default function NotFound(): null {
  return null;
}
