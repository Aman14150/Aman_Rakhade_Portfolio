"use client";

// The profile sidebar's open state lives in this small store, not in PortfolioPage. Opening or closing it then
// re-renders only the pieces below (scene class, drawer, toggle), not the whole page,
// so the slide starts on the next frame instead of after a full page render.
import { useEffect, useRef, useSyncExternalStore, type ReactNode } from "react";
import { Menu } from "lucide-react";
import { ProfileDrawer } from "@/components/profile-drawer";

interface ProfileState {
  open: boolean;
  /** From 1100px the drawer is a rail beside the page; below that it covers the page as a dialog. */
  desktop: boolean;
}

const SERVER_STATE: ProfileState = { open: false, desktop: true };
let state: ProfileState = SERVER_STATE;
const listeners = new Set<() => void>();
/** The menu button, so focus can return to it when the drawer closes. */
const toggle: { element: HTMLButtonElement | null; focusNext: boolean; openedByKeyboard: boolean } = { element: null, focusNext: false, openedByKeyboard: false };

function update(next: Partial<ProfileState>): void {
  const merged = { ...state, ...next };
  if (merged.open === state.open && merged.desktop === state.desktop) return;
  state = merged;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function useProfile(): ProfileState {
  return useSyncExternalStore(subscribe, () => state, () => SERVER_STATE);
}

/** Closes the drawer from anywhere (Nebo moving somewhere, a route change) without re-rendering the caller. */
export function closeProfile(): void {
  update({ open: false });
}

/** The page wrapper: carries the open class and owns the drawer's screen-size, focus and Escape behaviour. */
export function ProfileScene({ children }: { children: ReactNode }): React.JSX.Element {
  const { open, desktop } = useProfile();

  // Rail or overlay follows the screen as it changes, also while the drawer is open (a window made narrower, a tablet turned).
  useEffect(() => {
    const wide = window.matchMedia("(min-width: 1100px)");
    const sync = () => update({ desktop: wide.matches });
    sync();
    wide.addEventListener("change", sync);
    return () => wide.removeEventListener("change", sync);
  }, []);

  // Over the page, the drawer is a dialog: focus comes back to the menu button when it closes.
  // The menu button is hidden while the drawer is open, so focus can only go back to it once it shows again.
  const covers = open && !desktop;
  const coveredBefore = useRef(false);
  const scene = useRef<HTMLDivElement>(null);
  // While it covers the page, everything else in the scene (skip link, page, Nebo, game) is inert,
  // so Tab and screen readers stay inside the drawer.
  useEffect(() => {
    if (!covers || !scene.current) return;
    const others = Array.from(scene.current.children).filter((element): element is HTMLElement =>
      element instanceof HTMLElement && !element.matches(".profile-drawer, .profile-scrim"));
    const before = others.map((element) => element.inert);
    others.forEach((element) => { element.inert = true; });
    return () => others.forEach((element, index) => { element.inert = before[index]; });
  }, [covers]);
  useEffect(() => {
    if (!open && (toggle.focusNext || coveredBefore.current)) toggle.element?.focus({ preventScroll: true });
    if (!open) toggle.focusNext = false;
    coveredBefore.current = covers;
  }, [covers, open]);

  useEffect(() => {
    if (!open) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || document.documentElement.dataset.playing) return; // the game takes Escape while it is open
      toggle.focusNext = true;
      update({ open: false });
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [open]);

  return <div ref={scene} className={`portfolio-scene ${open ? "profile-is-open" : ""}`}>{children}</div>;
}

export function ProfileSidebar(): React.JSX.Element {
  const { open, desktop } = useProfile();
  return (
    <ProfileDrawer
      open={open}
      desktop={desktop}
      focusOnOpen={toggle.openedByKeyboard}
      onClose={(fromKeyboard) => { toggle.focusNext = fromKeyboard; update({ open: false }); }}
    />
  );
}

export function ProfileToggle(): React.JSX.Element {
  const { open } = useProfile();
  return (
    <button
      type="button"
      className="profile-toggle"
      ref={(element) => { toggle.element = element; }}
      aria-label={open ? "Close profile sidebar" : "Open profile"}
      aria-expanded={open}
      aria-controls="profile-sidebar"
      // Opened from the keyboard, focus moves into the drawer, because this button hides while it is open.
      onClick={(event) => { toggle.openedByKeyboard = event.detail === 0; update({ open: !state.open }); if (event.detail > 0) event.currentTarget.blur(); }}
    >
      <Menu size={20} aria-hidden="true" /><span>Profile</span>
    </button>
  );
}
