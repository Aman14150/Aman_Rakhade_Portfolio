// Small illustrations and screenshots for project cards and case studies. All data in them is made up.
import { BriefcaseBusiness, Database, FileText, Landmark, ScanLine, Search, Sparkles, UserRound } from "lucide-react";
import type { ProjectEntry, ProjectId } from "@/data/portfolio";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

type Variant = "talent" | "civicdesk" | "claims" | "fax";
export const projectVariants: Partial<Record<ProjectId, Variant>> = {
  talentmatch: "talent", civicdesk: "civicdesk", claims: "claims", fax: "fax",
};

export function ProjectVisual({ variant }: { variant: Variant }) {
  if (variant === "talent") {
    return (
      <div className="project-visual project-visual-talent" role="img" aria-label="Illustration of resumes and job requirements becoming an explained shortlist">
        <div className="project-visual-top"><span className="project-visual-light" /> Screening workspace</div>
        <div className="project-visual-stage project-visual-talent-stage">
          <div className="visual-talent-inputs">
            <div className="visual-talent-heading"><span>Source inputs</span><em>OCR + normalize</em></div>
            <div className="visual-talent-input-row"><UserRound size={17} /><span><strong>Candidate resumes</strong><small>Skills and experience</small></span></div>
            <div className="visual-talent-input-row"><FileText size={17} /><span><strong>Job description</strong><small>Role requirements</small></span></div>
          </div>
          <div className="visual-flow-line"><span /><span /><span /></div>
          <div className="visual-talent-shortlist">
            <div className="visual-talent-heading"><span>Ranked shortlist</span><em>For review</em></div>
            <div className="visual-talent-match"><span className="visual-talent-avatar">A</span><span><strong>Profile A</strong><small>Skills aligned</small></span><span className="visual-talent-check">✓</span></div>
            <div className="visual-talent-match"><span className="visual-talent-avatar">B</span><span><strong>Profile B</strong><small>Relevant experience</small></span><span className="visual-talent-check">✓</span></div>
            <div className="visual-talent-explain"><Sparkles size={13} /> Explainable matches</div>
          </div>
        </div>
        <div className="project-visual-bottom"><span>Extract</span><span>Compare</span><span>Explain</span></div>
      </div>
    );
  }
  if (variant === "civicdesk") {
    return (
      <div className="project-visual project-visual-civicdesk" role="img" aria-label="Illustration of residents, staff and imported records served by one platform, with each town's data kept separate">
        <div className="project-visual-top"><span className="project-visual-light" /> Municipal services</div>
        <div className="project-visual-stage project-visual-claims-stage">
          <div className="visual-records"><span><UserRound size={15} /> Residents</span><span><BriefcaseBusiness size={15} /> Staff</span><span><Database size={15} /> Imports</span></div>
          <div className="visual-search-node"><Landmark size={19} /></div>
          <div className="visual-summary-panel"><small>Data kept per town</small><i /><i /><i /><div><span>Town A</span><span>Town B</span></div></div>
        </div>
        <div className="project-visual-bottom"><span>Sign in</span><span>Serve</span><span>Release</span></div>
      </div>
    );
  }
  if (variant === "claims") {
    return (
      <div className="project-visual project-visual-claims" role="img" aria-label="Illustration of linked claims and policy records producing a grounded summary">
        <div className="project-visual-top"><span className="project-visual-light" /> Claims workspace</div>
        <div className="project-visual-stage project-visual-claims-stage">
          <div className="visual-records"><span><FileText size={15} /> Claim</span><span><FileText size={15} /> Policy</span><span><FileText size={15} /> Finance</span></div>
          <div className="visual-search-node"><Search size={19} /></div>
          <div className="visual-summary-panel"><small>Grounded summary</small><i /><i /><i /><div><span>Source 01</span><span>Source 02</span></div></div>
        </div>
        <div className="project-visual-bottom"><span>Connect</span><span>Retrieve</span><span>Summarize</span></div>
      </div>
    );
  }
  return (
    <div className="project-visual project-visual-fax" role="img" aria-label="Illustration of a clinical fax moving through extraction and staff review">
      <div className="project-visual-top"><span className="project-visual-light" /> Clinical intake</div>
      <div className="project-visual-stage project-visual-fax-stage">
        <div className="visual-fax-sheet"><ScanLine size={22} /><i /><i /><i /><small>Incoming fax</small></div>
        <div className="visual-fax-connector"><span /><span /><span /></div>
        <div className="visual-review-panel"><small>Review queue</small><span><b /> Classified</span><span><b /> Fields extracted</span><span><b /> Patient check</span></div>
      </div>
      <div className="project-visual-bottom"><span>Classify</span><span>Match</span><span>Route</span></div>
    </div>
  );
}

export function ProjectShots({ images }: { images: ProjectEntry["images"] }) {
  if (!images) return null;
  return (
    <div className="project-shots">
      {images.map((image) => (
        <figure key={image.src}>
          <a href={`${BASE}${image.src}`} target="_blank" rel="noreferrer" aria-label={`Open full size: ${image.alt}`}>
            {/* eslint-disable-next-line @next/next/no-img-element -- static export: next/image optimisation is off */}
            <img src={`${BASE}${image.src}`} alt={image.alt} width={image.width} height={image.height} loading="lazy" decoding="async" />
          </a>
          <figcaption>{image.caption}</figcaption>
        </figure>
      ))}
    </div>
  );
}
