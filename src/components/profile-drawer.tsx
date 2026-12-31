"use client";

import { useEffect, useRef, type RefObject } from "react";
import { AnimatePresence, motion, useIsPresent, type Variants } from "framer-motion";
import { Mail, MapPin, Phone, X } from "lucide-react";
import { profile } from "@/data/portfolio";
import { DownloadIcon } from "@/components/download-icon";
import { GitHubIcon, LinkedinIcon } from "@/components/social-icons";
import { ThemeToggle } from "@/components/theme-toggle";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const ease = [0.16, 1, 0.3, 1] as const;

// The panel slides in from the left first; its content follows one block at a time, quickly, so the panel never feels slow to settle.
// From 1100px it is a rail beside the page. Below that it lies over the page (80% wide, see globals.css).
const panel: Variants = {
  hidden: { x: "-100%" },
  show: {
    x: 0,
    transition: { duration: 0.34, ease, delayChildren: 0.08, staggerChildren: 0.04 },
  },
  exit: {
    x: "-100%",
    transition: { duration: 0.22, ease: [0.4, 0, 1, 1] },
  },
};

const item: Variants = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0, transition: { duration: 0.26, ease } },
};

// A list that is itself one staggered step and staggers its own rows.
const group: Variants = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0, transition: { duration: 0.26, ease, staggerChildren: 0.04 } },
};

const details = [
  { label: "Email", icon: Mail, href: `mailto:${profile.email}`, value: <>{profile.email.split("@")[0]}<wbr />@{profile.email.split("@")[1]}</> },
  { label: "Phone", icon: Phone, href: `tel:${profile.phone.replace(/\s/g, "")}`, value: profile.phone },
  { label: "Location", icon: MapPin, href: undefined, value: profile.location },
];

export function ProfileDrawer({
  open,
  desktop,
  focusOnOpen = false,
  onClose,
}: {
  open: boolean;
  desktop: boolean;
  /** Move focus in even as a rail (it was opened from the keyboard and the menu button is now hidden). */
  focusOnOpen?: boolean;
  onClose: (fromKeyboard: boolean) => void;
}) {
  const closeButton = useRef<HTMLButtonElement>(null);
  // Over the page it acts as a dialog, so focus moves into it at once.
  useEffect(() => {
    if (open && (!desktop || focusOnOpen)) closeButton.current?.focus({ preventScroll: true });
  }, [open, desktop, focusOnOpen]);
  return (
    <AnimatePresence>
      {/* Below 1100px the panel covers the page: a tap beside it closes it. */}
      {open && !desktop ? (
        <motion.div
          key="profile-scrim"
          className="profile-scrim"
          aria-hidden="true"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: { duration: 0.24 } }}
          exit={{ opacity: 0, transition: { duration: 0.2 } }}
          onClick={() => onClose(false)}
        />
      ) : null}
      {open ? <DrawerPanel key="profile-drawer" desktop={desktop} closeButton={closeButton} onClose={onClose} /> : null}
    </AnimatePresence>
  );
}

function DrawerPanel({ desktop, closeButton, onClose }: {
  desktop: boolean;
  closeButton: RefObject<HTMLButtonElement | null>;
  onClose: (fromKeyboard: boolean) => void;
}) {
  const present = useIsPresent();
  return (
    <motion.aside
      id="profile-sidebar"
      className="profile-drawer"
      aria-label="Profile and contact details"
      // While it slides out it is no longer a dialog and can't take focus.
      inert={!present}
      role={desktop || !present ? undefined : "dialog"}
      aria-modal={desktop || !present ? undefined : true}
      variants={panel}
      initial="hidden"
      animate="show"
      exit="exit"
    >
      <motion.div variants={item} className="profile-drawer-toolbar">
        <span>Profile</span>
        <div className="profile-drawer-tools">
          {/* Phones have no room for it in the top bar, so the theme button lives here. */}
          <span className="profile-theme"><ThemeToggle /></span>
          <button ref={closeButton} type="button" onClick={(event) => onClose(event.detail === 0)} className="profile-close" aria-label="Close profile">
            <X size={20} aria-hidden="true" />
          </button>
        </div>
      </motion.div>

      <div className="identity-rail">
        <motion.div variants={item} className="identity-summary-card">
          <div className="grid gap-4">
            <div className="identity-avatar-shell">
              <div className="identity-avatar-glow" />
              <div className="identity-avatar-wrap">
                {/* CSS shows the one that matches the theme, and hides the other from everyone. */}
                {[["day", profile.portrait], ["night", profile.portraitNight]].map(([time, source]) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={time} src={`${BASE}${source}`} alt={profile.name} width={320} height={320} decoding="async" className={`identity-avatar identity-avatar-${time}`} />
                ))}
              </div>
            </div>
            <div className="identity-name-block">
              <h2 className="identity-name text-white">{profile.name}</h2>
              <p className="identity-role">{profile.title}</p>
            </div>
          </div>
        </motion.div>

        <motion.div variants={group} className="identity-detail-list">
          {details.map(({ label, icon: Icon, href, value }) => (
            <motion.div key={label} variants={item} className="identity-detail-item">
              <Icon className="h-4 w-4 text-orange-200" />
              <div>
                <p className="identity-detail-label">{label}</p>
                {href ? <a href={href} className="identity-detail-value">{value}</a> : <p className="identity-detail-value">{value}</p>}
              </div>
            </motion.div>
          ))}
        </motion.div>

        <motion.div variants={group} className="identity-action-row">
          <motion.a variants={item} href={`${BASE}${profile.resume}`} download className="identity-resume-button">
            <DownloadIcon className="h-4 w-4" />
            Resume
          </motion.a>
          <div className="identity-social-row">
            <motion.a variants={item} href={profile.linkedin} target="_blank" rel="noreferrer" className="identity-social-link" aria-label="LinkedIn profile">
              <LinkedinIcon className="h-4 w-4" />
            </motion.a>
            <motion.a variants={item} href={profile.github} target="_blank" rel="noreferrer" className="identity-social-link" aria-label="GitHub profile">
              <GitHubIcon className="h-4 w-4" />
            </motion.a>
            <motion.a variants={item} href={`mailto:${profile.email}`} className="identity-social-link" aria-label="Send email">
              <Mail className="h-4 w-4" />
            </motion.a>
          </div>
        </motion.div>
      </div>
    </motion.aside>
  );
}
