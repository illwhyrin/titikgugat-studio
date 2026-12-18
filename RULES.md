# RULES.md

Strict non-negotiable rules for AI agents editing `titikgugat-stateform-studio`. Violating any item below will break visual parity, WebGL stability, Sanity CMS hydration, or the automated Chrome QA suites (`test:cms` and `test`).

---

## 1. Scope & File Hygiene

- **MUST** restrict all code, config, media, and documentation edits to `titikgugat-stateform-studio/`.
- **NEVER** import assets, copy, styles, or scripts from sibling directories (`titikgugat-web/`, `apartment-portfolio/`, `Kurripu/`).
- **NEVER** commit or print Sanity auth tokens, `.env` secrets, or private keys.
- **NEVER** overwrite these protected brand files unless the user explicitly asks:
  - `public/media/logo-wordmark.webp`
  - `public/media/logo-tg-mark.webp`
  - `public/media/logo-glyphs-atlas.webp`
  - `public/favicon.png`, `public/favicon-32x32.png`, `public/apple-touch-icon.png`
- **NEVER** commit generated artifacts (`dist/`, `dist-single/`, `studio/dist/`, `studio/.sanity/`, `node_modules/`).

---

## 2. Shell & Tooling Rules (Windows)

- **NEVER** use `&&` or `||` in Windows PowerShell 5.1; use `;` and check `$LASTEXITCODE`.
- **NEVER** run `npx sanity ...` from `titikgugat-stateform-studio/` expecting it to detect `studio/` automatically; change into `studio/` first (`cd studio; npx sanity schemas validate`) or use the root `npm run cms:*` scripts.
- **NEVER** run `npm run cms:build` while `npm run cms:dev` is running.
- **MUST** check syntax with `node --check <file>` after editing any `.js` or `.mjs` file.

---

## 3. CSS, Layout & Visual Parity Rules

- **MUST** keep 100% of portfolio styles scoped under `#site` inside `src/styles/state-form.css` so nothing leaks into `#menu`, `#hud`, `#phoneModal`, or `#load`.
- **MUST** enforce `0px` horizontal overflow (`scrollWidth <= clientWidth + 1`) across Desktop (`1440x900`), Tablet (`810x1024`), and Mobile (`390x844`) on all 5 routes (`/`, `/work`, `/work/:slug`, `/lab`, `/contact`) in both `EN` and `ID`.
- **MUST** keep sharp `0px` architectural corners across all surfaces, buttons, cards, and modals; the ONLY allowed radii are `50%` circular avatars/HUD reticle/joystick and `4px` discipline tags on `/contact`.
- **NEVER** add eyebrow pill badges, CSS gradients on UI chrome, icon-topped feature cards, or forms/inputs on `/contact` (the Contact page is strictly direct contact info with zero `<form>`, `<input>`, `<textarea>`, or `#sfSuccessModal`).
- **NEVER** add logos or images inside `#sfPreloader` or a top-left logo inside `#hud` walk mode.
- **NEVER** add `.sf-case-dots` / `[data-sf-case-dot]` to the Case Stage, `#sfBackTop` or `3D Room` controls to `#sfFooter`, or `/studio` links anywhere in `#site`.
- **MUST** gate hover styles behind `@media (hover: hover) and (pointer: fine)` and animate only GPU-composited `transform` and `opacity` properties, respecting `prefers-reduced-motion`.

---

## 4. 3D Loft Room & WebGL Lifecycle Rules

- **MUST** pause the Three.js `#c` render loop and set `#c` `visibility: hidden` whenever `#site` is open (`window.__loft.isRenderPaused() === true`).
- **MUST** keep `window.__loft.portfolio.getActiveWebGLCount() <= 2` on `/` and `=== 0` on `/work`, `/work/:slug`, `/lab`, `/contact`, and after returning to the 3D room.
- **MUST** call `cleanupRouteEffects()` before re-rendering a route in place (especially on live language switch).
- **MUST** preserve user edits in `src/template.html`: `.m-meta` shows `<span>Jakarta</span>` (without `3D Studio`), `.m-headline` reads `Interactive 3D` in EN (`3D Interaktif` in ID), and `.m-logo` sits inside `.m-actions` above `.m-headline`.
- **MUST** keep `userData.labelKey` and `userData.isSit` language-independent in `src/loft/loft-engine.js`, and update `#bDN`, `#bMouse`, `#bPort` via `.firstChild.nodeValue` so trailing `<kbd>` elements remain intact.

---

## 5. Bilingual (`EN` / `ID`) Rules

- **MUST** keep `locales.id` in `public/portfolio-config.js` strictly text-only (zero media paths or data URIs).
- **MUST** translate all visible Indonesian copy natively (zero English UI leaks on `EN_LEAK_SHELL`, `EN_LEAK_HOME`, `EN_LEAK_CASE`, `EN_LEAK_CONTACT`, `EN_LEAK_LOFT` lists in `scripts/test-smoke.mjs`).
- **MUST** keep `baseCfg.cases === baseCfg.projects` pointing to the same array reference inside `applyCmsPatch()`.
- **MUST** keep `#sfDesktopMenu` sized to fit Indonesian labels (`Eksperimen`, `Ruang 3D`) on a single line without clipping.

---

## 6. Sanity CMS, Media & Video Rules

- **MUST** keep `public/sanity-config.js` free of write tokens (public CDN read only).
- **MUST** keep standalone builds (`npm run build:single`) completely offline with zero remote Sanity fetches and zero uninlined `./media/` image references.
- **MUST** keep all local `.mp4` loops under `4 MB` (`MAX_INLINE_VIDEO_BYTES`, target `< 1.8 MB`), encoded H.264 Main `yuv420p` with `-movflags +faststart` and `-an` (muted).
- **MUST** keep raster `.webp` `src` values on `hero.slides` because the WebGL1 curved ribbon uses `new Image()` textures.
- **MUST** preserve these exact test-gated media invariants on seeded placeholder documents (even though Sanity schemas allow videos in all slots for editors):
  1. `expertise[2]` (`(03) Videos & Film`): seeded preview stays `.webp` (`test-smoke.mjs` A3 queries `[data-sf-exp-img="2"] img`).
  2. `KINETIC.images1[0]` (plate `1` on `/work/kinetic`): seeded plate stays `.webp` (`test-smoke.mjs` A5 clicks `[data-sf-case-plate="1"]` expecting `#sfLbStage img`).
  3. `lab[0..9]`: seeded plates stay `.webp` (`test-smoke.mjs` A7 asserts 10 decoded `<img>` plates).
- **MUST** keep `#sfLightbox` chrome-free: no `.sf-lightbox-panel`, `.sf-modal-head`, or `.sf-lightbox-foot`; keep `#sfLbClose` `.sf-sr-only`; keep `#sfLbStage` `cursor: zoom-out`; exclude `#sfLbStage video` from click-to-close so native `<video controls>` remain usable while clicking backdrop or pressing `Escape` closes with `0px` scroll jump.

---

## 7. Copywriting & Agent Output Rules

- **NEVER** use em-dashes (`U+2014`), "not X, but Y" contrasts, staged filler openers ("Let's dive in", "Here's the thing"), or AI buzzwords ("delve", "tapestry", "testament", "underscores") in site copy or documentation.
- **NEVER** place text, watermarks, logos, or UI frames inside generated portfolio imagery or video plates.

---

## 8. Mandatory Verification Gate

- **NEVER** declare a code, schema, or media change finished without running fresh verification commands and observing exit code `0`:
  1. Schema changes: `cd studio; npx sanity schemas validate` (`0 errors, 0 warnings`) + `npm run cms:build`.
  2. Web / CMS / media changes: `npm run build:single` (or `npm run build`), `npm run test:cms` (`18 / 18` passed), `npm test` (`181 / 181` passed).
  3. Visual changes: inspect rendered screenshots in headless Chrome before signing off.
