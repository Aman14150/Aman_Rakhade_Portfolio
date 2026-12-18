"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Copy } from "lucide-react";

const RESET_MS = 2000;

export function CopyEmailButton({ email }: { email: string }) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");
  const resetTimer = useRef<number | null>(null);

  useEffect(() => () => {
    if (resetTimer.current !== null) window.clearTimeout(resetTimer.current);
  }, []);

  const copy = async () => {
    if (resetTimer.current !== null) window.clearTimeout(resetTimer.current);
    try {
      await navigator.clipboard.writeText(email);
      setStatus("copied");
      resetTimer.current = window.setTimeout(() => setStatus("idle"), RESET_MS);
    } catch {
      // Clipboard access can be blocked (permissions, insecure context); keep the message until the next try.
      setStatus("failed");
    }
  };

  return (
    <div className="contact-feature-footer">
      <button type="button" className="contact-copy-button" onClick={copy}>
        <span className="copy-icon-swap" aria-hidden="true">
          <AnimatePresence initial={false} mode="popLayout">
            <motion.span
              key={status === "copied" ? "check" : "copy"}
              className="copy-icon"
              initial={{ opacity: 0, scale: 0.6, filter: "blur(4px)" }}
              animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
              exit={{ opacity: 0, scale: 0.6, filter: "blur(4px)" }}
              transition={{ duration: 0.18 }}
            >
              {status === "copied" ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            </motion.span>
          </AnimatePresence>
        </span>
        {status === "copied" ? "Copied" : "Copy email"}
      </button>
      <p role="status" className="contact-copy-status">
        {status === "copied" ? "Email copied." : status === "failed" ? "Copy unavailable. Select the email address above to copy it manually." : ""}
      </p>
    </div>
  );
}
