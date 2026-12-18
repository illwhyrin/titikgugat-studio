# Titik Gugat Studio

Interactive 3D Loft Room, 1:1 State Form editorial portfolio, and Sanity CMS v6 publishing studio for **Titik Gugat** (`titikgugat.my.id`).

- **Live Website:** [https://titikgugat.my.id](https://titikgugat.my.id)
- **Sanity Studio:** [https://studio.titikgugat.my.id](https://studio.titikgugat.my.id)

---

## Highlights

- **Interactive 3D Loft Room:** Real-time Three.js r170 first-person architectural room with day/sunset/night lighting, ambient audio + hover volume slider, interactive props, desk monitor preview, and payphone direct line. Three.js pauses cleanly while the portfolio is open.
- **Editorial Portfolio (`#site`):** WebGL1 15-slide curved hero carousel, sticky cover-under blur/dim/scale transition, WebGL2 WarpLogo statement, 3-column square portfolio grid with category filter bar on `/` and `/work`, 8-slat Venetian blinds stage on case study "Explore more projects", pinned 3-column Expertise matrix, asymmetric Lab archive, and fullscreen photo/video Lightbox.
- **Sanity CMS v6 (`xmnvbh1m / production`):** Edge-cached GROQ hydration (`apicdn.sanity.io`) with `localStorage` SWR cache, focal-point hotspot cropping, drag-and-drop ordering, `?preview=1` cache bypass, and zero-dependency bundled fallback (`portfolio-config.js`).
- **Flexible Image & Video Uploads:** Upload still images or `.mp4` / `.webm` / `.mov` videos across every case study slot (stage card, hero, widescreen break frame, Overview/Concept 2-up galleries, Expertise previews, and Lab archive). Inline videos loop muted and open in the Lightbox with full playback controls.
- **Bilingual (`EN` / Native `ID`):** Live language switcher across both the 3D Loft Room and the portfolio (`?lang=en|id`, persisted in `localStorage`).

---

## Quick Start

Requires **Node.js `>= 22.12`**.

```bash
# Build live production bundle -> dist/ (includes .htaccess & _redirects)
npm run build

# Build live dist/ plus offline standalone single-file HTML -> dist-single/
npm run build:single

# Run Sanity Studio locally at http://localhost:3333
cd studio && npm install && cd ..
npm run cms:dev

# Build Sanity Studio static bundle -> studio/dist/
npm run cms:build
```

*(On Windows PowerShell 5.1, separate commands with `;` instead of `&&`.)*

---

## Scripts

| Command | Description |
| :--- | :--- |
| `npm run build` | Build multi-file live web bundle into `dist/` |
| `npm run build:single` | Build `dist/` plus offline single-file HTML into `dist-single/` |
| `npm run cms:dev` | Start local Sanity Studio editor (`http://localhost:3333`) |
| `npm run cms:build` | Build Sanity Studio SPA into `studio/dist/` |
| `npm run cms:seed` | Upload local WebP images & MP4 videos and upsert EN/ID docs into Sanity `xmnvbh1m / production` |
| `npm run cms:cors` | Verify or register CORS origins on Sanity project `xmnvbh1m` |
| `npm run test:cms` | Run 18-assertion CMS unit, mock CDN, and live Sanity video E2E tests |
| `npm test` | Run 181-assertion headless Chrome QA suite (Desktop, Tablet, Mobile, EN/ID, Standalone) |
| `node scripts/build-portfolio-videos.mjs` | Regenerate the 5 seamless 24fps H.264 `.mp4` showcase loops via FFmpeg |
| `node scripts/generate-brand-logos.mjs` | Regenerate glossy 3D white brand wordmark, TG mark, and glyph atlas |

---

## Repository Structure

```text
.
├── public/                 # Sanity config, fallback portfolio manifest, media assets, .htaccess, _redirects
├── src/
│   ├── template.html       # Main HTML shell with build injection markers
│   ├── styles/             # loft-base.css (3D room) & state-form.css (scoped under #site)
│   ├── cms/                # Zero-dependency Sanity CDN loader & mapper
│   ├── loft/               # Three.js r170 3D Loft Room runtime
│   ├── portfolio/          # State Form SPA router, views, and WebGL motion primitives
│   └── vendor/             # Vendored Three.js r170
├── studio/                 # Isolated TypeScript Sanity Studio v6 app
├── scripts/                # Build, media encoding, CORS, and Chrome CDP E2E test suites
└── vercel.json             # SPA rewrites & immutable media cache headers
```

---

## Deployment

- **cPanel (Apache / LiteSpeed):** Upload all contents of `dist/` (including hidden `.htaccess`) to `public_html/` for `titikgugat.my.id`, and all contents of `studio/dist/` (including `.htaccess`) to the subdomain root for `studio.titikgugat.my.id`.
- **Cloudflare Pages / Vercel:** Supported via `public/_redirects`, `studio/static/_redirects`, `vercel.json`, and `studio/vercel.json`.

---

## Documentation

- [README-CMS.md](./README-CMS.md): Content editor handbook for `studio.titikgugat.my.id`
- [GUIDE.md](./GUIDE.md): Developer playbooks, deployment steps, and troubleshooting
- [DESIGN.md](./DESIGN.md): Visual tokens, typography, `0px` geometry, motion curves, and media specs
- [AGENTS.md](./AGENTS.md) & [studio/AGENTS.md](./studio/AGENTS.md): Open-standard instructions for AI coding agents
- [RULES.md](./RULES.md): Strict engineering, WebGL, bilingual, CMS, and QA guardrails
