# Aman R. Rakhade Portfolio

Personal portfolio of Aman R. Rakhade, an AI Engineer building production AI workflows on Azure: document extraction, semantic search, and agent-assisted automation.

**Live:** https://aman14150.github.io/Aman_Rakhade_Portfolio/

## Sections

- **About** – hero with role, summary, resume download, and social links
- **Projects** – featured work projects with problem / what I built / result, plus personal projects behind "More projects"
- **Experience** – current role and earlier internships
- **Skills** – interactive orbit view with three tabs: AI & GenAI, Cloud services (Azure-first; AWS and Google Cloud marked as training), and Full stack
- **Certifications & Badges** – Microsoft, AWS, and Google Cloud badges with verification links
- **Contact** – email with copy button, phone, LinkedIn, and GitHub

## Tech Stack

| Area | Choice |
|---|---|
| Framework | Next.js 16 (App Router, static export) |
| UI | React 19, TypeScript (strict) |
| Styling | Tailwind CSS 4 and `src/app/globals.css` |
| Motion | Framer Motion |
| Icons | Lucide React |
| Hosting | GitHub Pages, deployed by GitHub Actions |

## Project Structure

```text
src/
  app/
    layout.tsx            Metadata, JSON-LD, fonts
    page.tsx              Renders the portfolio page
    globals.css           All component styles
    sitemap.ts            Static sitemap
    favicon.ico, apple-icon.png, opengraph-image.png
    fonts/                Self-hosted Inter and IBM Plex Mono
  components/
    portfolio-page.tsx    Page layout, navigation, sections
    skills-galaxy.tsx     Skills orbit view, tabs, pause control
    copy-email-button.tsx Copy email with icon feedback
    download-icon.tsx     Animated download icon for resume buttons
    back-to-top.tsx       Floating back-to-top button
  data/
    portfolio.ts          All content: profile, experience, projects, skills, badges
public/
  Aman_Photo.webp         Portrait (480 px WebP)
  Aman_Rakhade_Resume.pdf Downloadable resume
  badge-*.png             Badge artwork
  skills/                 Skill and cloud service logos
```

## Editing Content

All text lives in `src/data/portfolio.ts`; you rarely need to touch components.

- **`profile`** – name, title, contact details, hero summary, resume path
- **`experiences`** – the first bullet of each role is shown as its summary
- **`projects`** – the first entry is the featured project; the next two show illustrations
- **`skillOrbits`** – one entry per skills tab, in tab order (the first tab is the default). Each has up to three `rings` (inner to outer). A skill uses a `logo` from `public/skills/`, an `icon` key (mapped to a Lucide icon in `skills-galaxy.tsx`), or a short `mark`
- **`certifications`** and **`certificationGroups`** – badges and their related skills

Paths to files in `public/` start with `/` (for example `/Aman_Photo.webp`); components add the base path automatically.

Keep metrics consistent with the resume, and only include numbers you can explain (what was measured, on what data).

## Run Locally

Requires Node.js 20.9 or later.

```bash
npm install
npm run dev
```

Open http://localhost:3000/Aman_Rakhade_Portfolio.

| Script | What it does |
|---|---|
| `npm run dev` | Development server (Webpack) |
| `npm run build` | Static export to `out/` |
| `npm run preview` | Build, then serve `out/` on port 3000 |
| `npm run start` | Serve an existing `out/` build |
| `npm run lint` | ESLint |

### Debugging in VS Code

Open **Run and Debug** (`Ctrl+Shift+D`) and choose:

- **Portfolio: Run and Debug** – starts the dev server and opens Microsoft Edge with browser and Node.js debugging
- **Portfolio: Debug Already Running Site** – attaches to a dev server already running on port 3000

Only one Next.js dev server can run per project, so stop any existing `npm run dev` before using the first option.

## Checks Before Pushing

```bash
npx tsc --noEmit
npm run lint
npm run build
npm audit
```

## Deployment

Every push to `main` runs `.github/workflows/deploy.yml`, which builds the static export and publishes `out/` to GitHub Pages. The workflow can also be started manually from the Actions tab.

The site is served from `/Aman_Rakhade_Portfolio`. If the repository or domain changes, update all of:

- `basePath` and `NEXT_PUBLIC_BASE_PATH` in `next.config.ts`
- `SITE_URL` and `metadataBase` in `src/app/layout.tsx`
- the URL in `src/app/sitemap.ts`

## Accessibility and Motion

- Animations are turned off when the operating system requests reduced motion; the skills orbits become a static list.
- The skills orbits have a pause button and stop while hovered or focused (WCAG 2.2.2).
- Includes a skip link, labelled navigation, and keyboard-reachable controls.
