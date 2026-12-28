# Aman R. Rakhade Portfolio

Personal portfolio of Aman R. Rakhade, an AI Engineer. Nebo, a small 3D robot, floats along the bottom of the page, comments on each section, answers questions and moves the page to the part it is explaining.

**Live:** https://aman14150.github.io/Aman_Rakhade_Portfolio/

## What's on the page

- **Hero** – name, role, summary and resume
- **Projects** – open **Explore project** for the problem, the solution, the result and pictures. TalentMatchAI shows app screens with made-up candidates; the claims and fax pictures are illustrations with sample data
- **Experience** and **education**
- **Skills** – a 3D galaxy: drag to spin it, or tap a skill to see where it was used
- **Badges** and **Contact**
- **Nebo** – sleeps in the corner until the visitor scrolls, clicks or presses a key

Dark is the default. The button in the top right corner switches to light, with the new colours spreading out from it.

## How Nebo behaves

- Nebo and its speech bubble stay on the side away from what is being explained or pointed at, and glide across when that changes.
- While the visitor scrolls, the bubble shows three waving dots. When they stop, it says one line about the card they stopped at (`CARD_NOTES` in `nebo.tsx`).
- The bubble holds the short notes, the answers and the question box. The arrow hides an answer; the X closes Nebo and the bubble for the rest of the visit. Tapping Nebo brings them back.
- Nebo can be dragged and thrown. If the browser can't run 3D graphics, a still picture (`public/nebo.webp`) is used.

## How the guide works

```text
question -> src/guide/engine.ts -> steps (text + where to go) -> page moves and explains
```

**Built-in answers (default).** `engine.ts` runs in the browser and answers only from `src/data/portfolio.ts`. It is instant, free, private and works on GitHub Pages. It handles spelling mistakes and common Hinglish. If a fact isn't in the portfolio, it says so.

**AI helper (optional).** When the built-in rules can't place a question, `assistant/` can ask a language model which listed question it matches (`KNOWN_QUESTIONS` in `engine.ts`). The model only returns a number. Every word the visitor reads still comes from the portfolio, so the model can't invent facts, links or promises. If it is slow or down, the site carries on without it.

### Turn on the AI helper

```bash
npm run dev:ai
```

| Setting | Default | Meaning |
|---|---|---|
| `GUIDE_MODEL_URL` | `http://localhost:11434/v1` | Any OpenAI-compatible API; the default is Ollama on this computer |
| `GUIDE_MODEL` | `qwen2.5:3b` | Model name |
| `GUIDE_API_KEY` | none | Key for a hosted API. Keep it on the server, never in a `NEXT_PUBLIC_` setting |
| `GUIDE_ALLOWED_ORIGINS` | `http://localhost:3000` | Sites allowed to use the helper, separated by commas |
| `NEXT_PUBLIC_GUIDE_WAIT_MS` | `6000` | How long the site waits for the helper |

A model on a laptop without a graphics card can take longer than 6 seconds. The site then turns the helper off for that visit. Raise `NEXT_PUBLIC_GUIDE_WAIT_MS` to try it anyway.

### Before hosting the helper

GitHub Pages can't run a server or keep a key secret, so host `createHandler` from `assistant/handler.ts` elsewhere and set `NEXT_PUBLIC_GUIDE_URL` when building the site. The adapter you write must:

- pass a **trusted client address** as the second argument (from the host, not from a header a visitor can set); the limit of 12 questions a minute is counted per address
- add the host's own **shared rate limit** and a spending cap, because the built-in count is kept in memory by each running copy

## Tech Stack

| Area | Choice |
|---|---|
| Framework | Next.js 16 (App Router, static export) |
| UI | React 19, TypeScript (strict) |
| Styling | Tailwind CSS 4 and plain CSS in `src/app/` |
| Motion | Framer Motion for the page; CSS 3D for the galaxy and pictures |
| Robot | Three.js, loaded after the page is ready |
| Icons | Lucide React |
| Tests | Node's built-in test runner |
| Hosting | GitHub Pages, deployed by GitHub Actions |

## Project Structure

```text
src/
  app/            Layout, metadata, fonts and styles:
                  globals.css, depth.css (3D look), nebo.css, header.css, light.css
  components/     Page sections, skills galaxy, profile panel, theme button
  data/
    portfolio.ts  All content: profile, experience, projects, skills, education, badges
  guide/
    engine.ts     Question in, answer steps out
    use-guide.ts  Conversation, tour, voice, optional AI helper
    page-motion.ts  Moves the page and draws the marker
  robot/
    nebo.tsx        Behaviour: waking, reactions, dragging, speech bubble
    nebo-model.ts   The 3D model
    nebo-face.ts    Faces for each mood
    flight.ts       Where Nebo and the bubble float
assistant/        Optional AI helper
tests/            190 visitor questions and the server checks
public/           Portrait, resume, badges, app screens, logos
```

## Editing Content

Change facts in `src/data/portfolio.ts`; the page and the guide both read from it.

- **`projects`** – `images` adds pictures to **Explore project**
- **`skillGroups`** – `evidence` lists where a skill was used. Only add a project or job that really used it
- New project: also add a line to `CARD_NOTES` in `src/robot/nebo.tsx`, and its everyday names to `projectAliases` and `PLAIN_WORDS` in `engine.ts`

Paths to files in `public/` start with `/`; components add the base path.

Keep metrics consistent with the resume, and only include numbers you can explain.

## Run Locally

Requires Node.js 22.18 or later for the tests and `dev:ai` (20.9 is enough for the site alone).

```bash
npm install
npm run dev
```

Open http://localhost:3000/Aman_Rakhade_Portfolio.

| Script | What it does |
|---|---|
| `npm run dev` | Development server (Webpack) |
| `npm run dev:ai` | Development server plus the optional AI helper |
| `npm test` | Guide questions and server checks |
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
npm test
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

- With reduced motion turned on, the page jumps instead of scrolling, Nebo keeps still and the theme changes at once.
- The guide can be paused, skipped or stopped. It pauses by itself if the visitor scrolls.
- Everything works with a keyboard; Escape closes the guide.
