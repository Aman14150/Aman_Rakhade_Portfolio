import { useEffect } from "react";

/** Parts that appear one after another as they scroll into view. Styles are in depth.css. */
const PARTS = [
  ".project-card",
  ".experience-entry", ".experience-points li", "#education h3", "#education li",
  ".certification-card", ".certification-credential", ".certification-skills li", ".certification-collection-row",
  ".contact-intro p", ".contact-feature", ".contact-row",
].join(",");

export function useReveal(route: string): void {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Parts already on screen stay as they are, and without JavaScript everything is simply visible.
    const parts = [...document.querySelectorAll<HTMLElement>(PARTS)].filter((part) => !part.offsetHeight || part.getBoundingClientRect().top > window.innerHeight * 0.92);
    const watcher = new IntersectionObserver((entries) => {
      entries.filter((entry) => entry.isIntersecting).forEach(({ target }, order) => {
        const part = target as HTMLElement;
        watcher.unobserve(part);
        part.style.setProperty("--order", String(Math.min(order, 9)));
        part.dataset.reveal = "in";
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -5% 0px" });
    for (const part of parts) {
      part.dataset.reveal = "wait";
      watcher.observe(part);
    }
    return () => {
      watcher.disconnect();
      for (const part of parts) delete part.dataset.reveal;
    };
  }, [route]);
}
