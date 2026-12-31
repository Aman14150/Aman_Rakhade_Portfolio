"use client";

// A "Back to projects" button that floats under the header once the page's own back link scrolls out of view,
// so a way back to the project list is always on screen while reading a case study.
import { useEffect, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft } from "lucide-react";

/** Space the fixed header covers at the top of the screen. */
const HEADER_COVER_PX = 96;

interface CaseBackButtonProps {
  /** The back link at the top of the case study. The floating button shows while it is hidden. */
  watch: RefObject<HTMLElement | null>;
}

export function CaseBackButton({ watch }: CaseBackButtonProps): React.JSX.Element | null {
  const [shown, setShown] = useState(false);
  // False until the observer first reports, so the server and the first client render match (both empty).
  const [ready, setReady] = useState(false);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const target = watch.current;
    if (!target) return;
    const observer = new IntersectionObserver(
      ([entry]) => { setReady(true); setShown(!entry.isIntersecting); },
      { rootMargin: `-${HEADER_COVER_PX}px 0px 0px 0px` },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [watch]);

  // Rendered into <body>: a transformed ancestor (reveal animations) would otherwise pin it to the section, not the screen.
  if (!ready) return null;
  return createPortal(
    <AnimatePresence>
      {shown ? (
        <motion.div
          className="case-float-back"
          initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        >
          <Link href="/#projects"><ArrowLeft size={16} aria-hidden="true" /> Back to projects</Link>
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}
