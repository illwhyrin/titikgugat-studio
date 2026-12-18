# AGENTS.md

Open-standard instructions for AI coding agents working in `titikgugat-stateform-studio` (Titik Gugat Interactive 3D Loft Studio + 1:1 State Form Portfolio + Sanity CMS v6).

Companion docs in this directory:
- [DESIGN.md](./DESIGN.md): visual tokens, typography, 0px geometry, motion curves, WebGL specs, and media art direction.
- [RULES.md](./RULES.md): strict engineering, accessibility, bilingual, CMS, and QA guardrails.
- [GUIDE.md](./GUIDE.md): step-by-step developer and operator playbooks (media, CMS, testing, cPanel deployment, troubleshooting).
- [studio/AGENTS.md](./studio/AGENTS.md): subpackage instructions scoped to the Sanity Studio v6 TypeScript app in `studio/`.
- [README-CMS.md](./README-CMS.md): editor handbook for non-technical Sanity Studio users.

> Tool compatibility: `AGENTS.md` is read natively by Codex, Cursor, Claude Code, Antigravity, Copilot, Windsurf, and Zed. For tools requiring explicit config, point Aider (`.aider.conf.yml`: `read: AGENTS.md`) or Gemini CLI (`.gemini/settings.json`: `{"context":{"fileName":"AGENTS.md"}}`) here.

---

## Workspace & Scope Boundaries

- **Root directory:** `titikgugat-stateform-studio/` (Node `>= 22.12`, ESM `"type": "module"`).
- **Strict isolation:** Keep all edits inside `titikgugat-stateform-studio/`. Never read from, import from, or modify sibling folders (`titikgugat-web/`, `apartment-portfolio/`, `Kurripu/`, or root files outside this folder).
- **Live endpoints:**
  - Public site: `https://titikgugat.my.id` (deployed from `dist/` to cPanel `public_html/`)
  - Sanity Studio: `https://studio.titikgugat.my.id` (deployed from `studio/dist/` to cPanel subdomain root)
  - Sanity Content Lake: `projectId: "xmnvbh1m"`, `dataset: "production"` (public read, authenticated write), `apiVersion: "2025-02-19"`

---

## Repository Map

```text
titikgugat-stateform-studio/
├── public/
│   ├── sanity-config.js          # Sanity client config (projectId, dataset, timeoutMs, cacheTtlMs)
│   ├── portfolio-config.js       # Bundled fallback manifest + EN/ID i18n runtime (window.TITIK_GUGAT_I18N)
│   ├── media/                    # Fallback .webp plates, .mp4 cinema loops, glossy white logos
│   ├── .htaccess / _redirects    # Apache/LiteSpeed (cPanel) and Cloudflare/Netlify SPA rewrites
│   └── favicon*.png              # Protected orange PNG favicons (do not alter)
├── src/
│   ├── template.html             # HTML shell with <!-- INJECT:* --> build markers
│   ├── styles/loft-base.css      # 3D Loft Room HUD, #menu, #load, #phoneModal styles
│   ├── styles/state-form.css     # Portfolio styles (100% scoped inside #site)
│   ├── cms/sanity-loader.js      # Zero-dependency Sanity CDN loader, GROQ query, SWR cache, mapper
│   ├── loft/loft-engine.js       # Three.js r170 3D Loft Room + deep-link boot + HUD bridge
│   ├── portfolio/sf-motion.js    # WebGL1 curved ribbon, WebGL2 WarpLogo, film grain, blinds, smooth scroll
│   ├── portfolio/state-form-app.js # Portfolio SPA router, views, video/image renderer, Lightbox
│   └── vendor/three-r170.min.js  # Vendored Three.js r170
├── studio/                       # Isolated Sanity Studio v6 TypeScript app (see studio/AGENTS.md)
│   ├── schemaTypes/              # objects/, singletons/, documents/
│   ├── scripts/seed.ts           # Idempotent SHA-1 WebP + MP4 uploader & EN/ID document seeder
│   └── scripts/postbuild.mjs     # Copies static/.htaccess and static/_redirects to studio/dist/
├── scripts/
│   ├── build.mjs                 # Multi-file live build (dist/) & optional standalone (--with-single)
│   ├── build-portfolio-videos.mjs # FFmpeg 24fps H.264 seamless .mp4 loop generator
│   ├── generate-brand-logos.mjs  # Glossy 3D white WebP wordmark, TG mark & 11-glyph atlas generator
│   ├── configure-sanity-cors.mjs # Registers required CORS origins on xmnvbh1m
│   ├── test-cms.mjs              # 18-assertion CMS unit + mock + live xmnvbh1m Chrome E2E suite
│   └── test-smoke.mjs            # 181-assertion full Chrome E2E & visual QA suite
├── dist/                         # Built live web output (gitignored, upload to cPanel public_html/)
└── dist-single/                  # Built offline single-file HTML (gitignored, synced to ~/Downloads)
```

---

## Commands (Run from `titikgugat-stateform-studio/`)

### Build & Local Dev
- Build live multi-file web bundle (`dist/` with `.htaccess` and `_redirects`):
  `npm run build`
- Build live `dist/` plus offline standalone HTML (`dist-single/` and `~/Downloads/titik_gugat_titikgugat_my_id.html`):
  `npm run build:single`
- Start local Sanity Studio (`http://localhost:3333`):
  `npm run cms:dev`
- Build Sanity Studio static bundle (`studio/dist/` with `.htaccess` and `_redirects`):
  `npm run cms:build`

### Media & Sanity CMS
- Validate Sanity schemas (must run inside `studio/`):
  `cd studio; npx sanity schemas validate`
- Upload local `public/media/` WebP images + MP4 videos and upsert EN/ID docs into `xmnvbh1m / production`:
  `npm run cms:seed`
- Verify/register Sanity CORS origins on `xmnvbh1m`:
  `npm run cms:cors`
- Regenerate the 5 seamless 24fps H.264 `.mp4` portfolio loops via FFmpeg:
  `node scripts/build-portfolio-videos.mjs`
- Regenerate glossy 3D white brand logos (preserves orange PNG favicons):
  `node scripts/generate-brand-logos.mjs`

### Verification & Tests
- Syntax-check JS modules before building:
  `node --check public/sanity-config.js; node --check public/portfolio-config.js; node --check src/cms/sanity-loader.js; node --check src/portfolio/sf-motion.js; node --check src/portfolio/state-form-app.js`
- Run CMS unit + mock + live Sanity CDN Chrome E2E suite (`18 / 18` must pass):
  `npm run test:cms`
- Run full multi-viewport + bilingual + standalone Chrome E2E suite (`181 / 181` must pass; requires `npm run build:single` first if source changed):
  `npm test`

### Shell & Environment Notes (Windows)
- Default shell on this workstation is Windows PowerShell 5.1. Never chain commands with `&&` or `||`; separate statements with `;` and check `$LASTEXITCODE`.
- Do not run `npm run cms:build` while `npm run cms:dev` is actively running in the same directory.
- Local E2E test servers bind to loopback port `4173` (fallback `4174`), which are explicitly registered in Sanity CORS on `xmnvbh1m`.
- Local Chrome binary defaults to `C:\Program Files\Google\Chrome\Application\chrome.exe` (override with `CHROME_PATH`).

---

## Critical Architectural Contracts

1. **Zero-Build-Bundler Vanilla Runtime:** The web app uses zero webpack/Vite overhead. `scripts/build.mjs` injects CSS, scripts, and favicons directly into `src/template.html` markers (`<!-- INJECT:FAVICON -->`, `<!-- INJECT:STYLES -->`, `<!-- INJECT:CONFIG -->`, `<!-- INJECT:SCRIPTS -->`).
2. **Active Routes Only:** `/`, `/portfolio`, `/work`, `/work/:slug`, `/lab`, `/contact`. `/studio` was removed and falls back to `/`. Never re-add `/studio` links anywhere in `#site`.
3. **WebGL Context Budget:**
   - While `#site` (portfolio) is open, the 3D Loft Three.js loop (`#c`) is strictly paused and hidden.
   - Inside `#site`, active WebGL contexts must stay `<= 2` on `/` (Hero curved ribbon + Vision WarpLogo) and `0` on other routes and after `close()`.
   - Always run `cleanupRouteEffects()` before re-rendering a route (including on live EN/ID language switch).
4. **Bilingual EN / Native Indonesian (`ID`) Overlay:**
   - `public/portfolio-config.js` exposes `window.TITIK_GUGAT_I18N` (`?lang=id|en`, `localStorage("tg_lang")`).
   - `locales.id` overlays text-only fields onto base objects; never duplicate `./media/` paths or base64 blobs inside `locales.id`.
   - `applyCmsPatch()` must mutate `baseCfg.cases` in place so `baseCfg.cases === baseCfg.projects` remains true.
5. **Polymorphic Image & Video Media:**
   - Case studies support images OR `.mp4`/`.webm`/`.mov` videos across `card`, `hero`, `images1`, `wideImage`/`wideVideo`, and `images2` (`videoPlate` schema type).
   - The Home 3D WebGL Hero Ribbon uses WebGL1 `new Image()` textures and filters out video URLs, so `hero.slides` must retain raster `.webp` `src` values.
   - Local fallback media paths inside `public/portfolio-config.js` must use literal `"./media/<file>"` strings so `scripts/build.mjs --with-single` can deduplicate and inline them (videos must stay `< 4 MB` for `MAX_INLINE_VIDEO_BYTES`).
6. **Protected Assets & Invariants:**
   - Never overwrite `public/media/logo-wordmark.webp`, `logo-tg-mark.webp`, `logo-glyphs-atlas.webp`, or `public/favicon*.png` / `apple-touch-icon.png` unless explicitly requested.
   - Read [RULES.md](./RULES.md) before modifying seeded media slots, Lightbox markup, or `#menu`/`#hud` DOM contracts gated by `test-smoke.mjs`.

---

## Pre-Finish Checklist

Before reporting work complete:
1. If Sanity schemas changed, run `cd studio; npx sanity schemas validate` (`0 errors, 0 warnings`) and `npm run cms:build`.
2. If web source or config changed, run `npm run build:single` (when verifying standalone) or `npm run build`.
3. Run `npm run test:cms` (`18 / 18` passing, `0` console/CORS/404 errors) and `npm test` (`181 / 181` passing, `0` failures).
4. Remind the user to re-upload `dist/` (`public_html/`) and/or `studio/dist/` (studio subdomain root) to cPanel whenever production bundles change.
