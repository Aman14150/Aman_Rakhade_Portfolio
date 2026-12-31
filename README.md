# Aman R. Rakhade Portfolio

Personal portfolio of Aman R. Rakhade, an AI Engineer. Nebo, a small 3D robot, floats along the bottom of the page, comments on each section, answers questions and moves the page to the part it is explaining.

**Live:** https://aman14150.github.io/Aman_Rakhade_Portfolio/

## What's on the page

- **Hero** – name, role, summary and resume
- **Projects** – short cards in one order: TalentMatchAI, CivicDesk (current project, shown under a stand-in name with sample data only), AI Fax Processing, Cognitive Claims Intelligence, MediAssist, then the learning projects. **Explore project** opens a case study at `/projects/<id>/`
- **Case studies** – context, my part, an architecture diagram, engineering decisions, screens or an illustrated walkthrough (made-up data), results and limits, and skills you can press to see where else they were used. The header, profile panel, theme and Nebo stay; Back, Previous/Next and Contact lead on
- **Experience** and **education**
- **Skills** – a 3D galaxy: drag to spin it, or tap a skill to see where it was used
- **Badges** and **Contact**
- **Nebo's Galaxy** – an optional game: fly Nebo to nine project-demo planets
- **Nebo** – sleeps in the corner until the visitor scrolls, clicks or presses a key

Dark is the default. The button in the top right corner switches to light, with the new colours spreading out from it.

## How Nebo behaves

- Nebo and its speech bubble stay on the side away from what is being explained or pointed at, and glide across when that changes.
- While the visitor scrolls, the bubble shows three waving dots. When they stop, it says one line about the card they stopped at (`CARD_NOTES` in `nebo.tsx`).
- The bubble holds the short notes, the answers and the question box. The arrow hides an answer; the X closes Nebo and the bubble for the rest of the visit. Tapping Nebo brings them back.
- Nebo can be dragged and thrown. If the browser can't run 3D graphics, a still picture (`public/nebo.webp`) is used.

## Nebo's Galaxy

A third-person game that opens over the page from **Play Nebo's Galaxy**. Nebo wears a winged jetpack, flies between nine planets and protects them from cyber attacks.

- **Planets** – each is a project. Nothing opens by itself: Nebo waits beside a planet until the visitor presses **Open**. Its machine shows the idea with made-up data, then the card shows the real result from `portfolio.ts`.
- **Skills** – every skill that a project used. Each one gives back 10% life (never above 100%), makes the laser quicker (up to 20 skills) and lights up the projects that used it. A skill comes back after 40 seconds, once Nebo is away from it.
- **Attacks** – real threats, such as SQL injection, prompt injection, ransomware and a DDoS flood (`threats.ts`), go for projects that have the part they target. The banner lists the skills that help; collecting one of them doubles the laser. Every fifth attack brings the mothership. There are 20 seconds of flying before each one, with a countdown in the middle of the top bar that stands still while a project is open; after a visit there are always at least 10 seconds left. A red arrow points the way, and only the visitor can fly there. Attackers that are left alone for 20 seconds give up and fly away: this gives no points, and the same attack comes back next time. The time stops while Nebo faces them or flies towards them, and every hit starts it again. An attack never locks a project.
- **Life** – starts at 100%. Red shots, flying into an attacker and hitting an asteroid with a hot orange edge take some away. Asteroids do no harm while Nebo floats, is on autopilot or shows a project. At 0% the game is over: **Restart** or **Exit game**. Visited planets and collected skills are kept until the page is reloaded.
- **Controls** – WASD or the arrow keys to fly, Shift for speed, Space or a click on an attacker to fire, E to open a planet, Escape to leave, M for sound. The mouse aims; without it the laser aims by itself. Phones get a stick, a speed button and a fire button.
- **Sound** – off until the visitor presses **Sound**, then remembered. All effects are made in code, so there are no audio files. They come from the side where things happen, and stop when the page is hidden.
- **Graphics** – planets, metal, stone and sky are painted by code when the game starts, so there are no 3D or picture files to download. Bright parts glow, one sun casts soft shadows, and shiny parts mirror the sky.
- **Loading** – the game is a separate download that starts when someone is about to play. On slow devices it drops the glow and shadows first and then the resolution, but only if that really makes it faster. It says what to do if 3D graphics are off.
- With reduced motion turned on, invaders move slowly, Nebo jumps to a planet and the machine shows its result at once.

## How the guide works

```text
question -> src/guide/engine.ts -> steps (text + where to go) -> page moves and explains
```

**Built-in answers (default).** `engine.ts` runs in the browser and answers only from `src/data/portfolio.ts`. It is instant, free, private and works on GitHub Pages. It handles spelling mistakes and common Hinglish. If a fact isn't in the portfolio, it says so.

**AI helper (optional).** When the built-in rules can't place a question, `assistant/` can ask a language model which listed question it matches (`KNOWN_QUESTIONS` in `engine.ts`). By default the model only returns a number, so the browser still supplies the approved facts. Optional grounded mode (below) can also rephrase selected short public answers, with deterministic fallbacks and explicit metric/absence handling. If the model is slow or unavailable, the site carries on without it.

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
| `NEXT_PUBLIC_GUIDE_AI_NAME` | none | Model named in Nebo's AI notice, for example `Google Gemini`. Empty: the notice names no model |

A model on a laptop without a graphics card can take longer than 6 seconds. The site then turns the helper off for that visit. Raise `NEXT_PUBLIC_GUIDE_WAIT_MS` to try it anyway. Use Ollama for local testing only: on a laptop without a graphics card answers took 2 to 90 seconds, and a small model picks the right sentence less often. The live site should use a hosted model.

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
  app/projects/[id]/  One static page per project (the body comes from the shared shell)
  components/case-study.tsx     The case-study page body
  components/project-visuals.tsx  Card illustrations and screenshots
  data/
    portfolio.ts  All content: profile, experience, projects (in display order), skills, education, badges
    case-studies.ts  The longer case-study text; facts must agree with portfolio.ts
  guide/
    engine.ts     Question in, answer steps out
    use-guide.ts  Conversation, tour, voice, optional AI helper
    page-motion.ts  Moves the page and draws the marker
  robot/
    nebo.tsx        Behaviour: waking, reactions, dragging, speech bubble
    nebo-model.ts   The 3D model
    nebo-face.ts    Faces for each mood
    flight.ts       Where Nebo and the bubble float
  game/
    planets.ts      The map, the nine demos and where skills float (data only)
    galaxy-game.tsx  Buttons, project card, keyboard and touch
    world.ts        Flying, camera and planets
    station.ts      The machines
    battle.ts       The rules: attacks, life, laser and points
    threats.ts      The attacks: what each one is, what it targets and which skills help
    invaders.ts     The attackers: looks, moves and shots
    meteors.ts      Asteroids that cross Nebo's way
    effects.ts      Laser beams, bursts and floating points
    sound.ts        Sound effects, made in code
    jetpack.ts      Nebo's jetpack, its wings and flames
    smoke.ts        The white smoke behind it
    space.ts        Planets, rings, rocks, stars and skill crystals
    surface.ts      Paints planets, stone and sky on the graphics card
    picture.ts      The glow and the final colours
    merge.ts        Joins parts that never move, for speed
    paint.ts        Pictures drawn in code
    use-game.ts     Downloads the game when it is needed
assistant/        Optional AI helper: handler.ts (rules), server.ts (local), worker.ts (Cloudflare), mock-model.ts (no key)
tests/            190 visitor questions, the server checks and the game map
public/           Portrait, resume, badges, app screens, logos
```

## Editing Content

Change facts in `src/data/portfolio.ts`; the page and the guide both read from it.

- **`projects`** – the order here is the order of the cards, the case studies' Previous/Next, Nebo's tour of projects and the game's guided **Next**. `images` adds pictures to the case study
- **CivicDesk's name** – change `CIVICDESK_NAME` in `portfolio.ts`; the card, case study, planet and Nebo all follow
- **`case-studies.ts`** – one entry per project. Walkthrough values are made up and are never sent to the AI model
- **`skillGroups`** – `evidence` lists where a skill was used. Only add a project or job that really used it
- New project: also add a line to `CARD_NOTES` in `src/robot/nebo.tsx`, and its everyday names to `projectAliases` and `PLAIN_WORDS` in `engine.ts`. Give it a planet in `src/game/planets.ts`; `npm test` checks that it has one and that nothing overlaps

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
| `npm test` | Guide questions, server checks and the game map |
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

## Nebo with Gemini (optional, free tier)

The rule-based engine (`src/guide/engine.ts`) always answers first and stays the fallback. **The model never writes text a visitor reads**: it only picks from lists, and the helper shows the picked text word for word.

- Default: for a question the rules can't place, it picks the listed question that asks the same thing.
- With `GUIDE_NATURAL_ANSWERS=true`, on a case study it may instead pick the approved sentence of that project (from `portfolio.ts` and `case-studies.ts`, never the made-up walkthrough) that answers the question (`factLines` in `assistant/handler.ts`).

Always deterministic: anything the rules can place, figures (accuracy, precision, recall, percentages, counts), missing facts ("not listed"), contact details, links and the tour. A reply that isn't a valid pick is ignored. If the model is slow, fails or hits a rate limit, the site turns it off for the visit and carries on with the built-in answers. If the visitor opens another page while waiting, the late answer is not used. When it is on, the question box shows a short notice that an AI model processes some answers, and picked answers are marked.

### Check it locally without a key

```bash
npm run mock:ai                                   # pretend model on http://localhost:11500/v1
GUIDE_MODEL_URL=http://localhost:11500/v1 GUIDE_MODEL=mock GUIDE_NATURAL_ANSWERS=true npm run dev:ai
```

Open a case study, ask Nebo something the rules don't know (for example "describe the login split"), and the answer is one of the project's approved sentences. `MOCK_MODEL=fail npm run mock:ai` shows the fallback; `MOCK_MODEL=invent npm run mock:ai` shows a model's own wording being dropped. `npm test` covers the same cases with a fake model.

### Turn it on with Gemini (owner's decision, nothing here deploys)

1. In Google AI Studio, create an API key in a project **without billing**, so the free quota is the hard cost limit. Check the model's current free limits on the AI Studio rate-limit page; they change.
2. Try it locally first (the key stays in your shell, never in a file):
   ```bash
   export GUIDE_MODEL_URL=https://generativelanguage.googleapis.com/v1beta/openai
   export GUIDE_MODEL=gemini-3.5-flash-lite
   export GUIDE_NATURAL_ANSWERS=true
   read -s GUIDE_API_KEY && export GUIDE_API_KEY
   npm run dev:ai
   ```
   If the model rejects `reasoning_effort`, the helper retries without it; `GUIDE_REASONING_EFFORT=low` sets another value.
3. To host it: `npx wrangler login`, then `npx wrangler secret put GUIDE_API_KEY`, then `npx wrangler deploy` (uses `wrangler.toml`: 6 questions a minute per visitor, 12 for the whole site, only `https://aman14150.github.io` allowed). Cloudflare counts these limits per location and only approximately, so they slow floods rather than enforce an exact quota; the key from a project without billing is what keeps the cost at zero.
4. In GitHub, add the repository **variable** (not a secret, it is a public URL) `NEXT_PUBLIC_GUIDE_URL` = the Worker URL. The deploy workflow passes it to the build. Without it, the live site uses only the built-in answers. Also add the variable `NEXT_PUBLIC_GUIDE_AI_NAME` = `Google Gemini`, so Nebo's AI notice names the model.

Never put the Gemini key in the site, in GitHub, in `.env` files that are committed, or in any `NEXT_PUBLIC_` setting.
