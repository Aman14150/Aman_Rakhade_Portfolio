import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";

/** Shown by the shared shell for any address that is neither the home page nor a project case study. */
export function NotFoundSection(): React.JSX.Element {
  return (
    <section className="narrative-shell anchor-section case-study-shell" aria-labelledby="not-found-title">
      <div className="narrative-section case-study not-found">
        <Compass size={40} aria-hidden="true" className="not-found-icon" />
        <p className="case-eyebrow">404</p>
        <h1 id="not-found-title" tabIndex={-1}>This page isn&apos;t here</h1>
        <p className="case-lead">The address may be old or mistyped. Every project is listed on the home page.</p>
        <div className="not-found-actions">
          <Link className="hero-secondary-button" href="/#projects"><ArrowLeft size={16} aria-hidden="true" /> See all projects</Link>
          <Link className="project-card-link" href="/">Home</Link>
        </div>
      </div>
    </section>
  );
}
