# GUIDE.md

Hands-on engineering and operations playbook for `titikgugat-stateform-studio`. All commands run from `titikgugat-stateform-studio/` unless stated otherwise. Use `;` instead of `&&` in Windows PowerShell 5.1.

---

## 1. How the Stack Works at Runtime

1. **Boot (`src/template.html` + `src/loft/loft-engine.js`):**
   - Loads `sanity-config.js`, `portfolio-config.js`, inline `sanity-loader.js`, `sf-motion.js`, `state-form-app.js`, and Three.js r170 + `loft-engine.js`.
   - `sanity-loader.js` immediately checks `localStorage("tg_sanity_cache_v1")` (SWR cache, 5-minute TTL) and fetches published content in one GROQ request from `https://xmnvbh1m.apicdn.sanity.io/v2025-02-19/data/query/production` (`2500ms` timeout).
   - If Sanity responds, `window.TITIK_GUGAT_I18N.applyCmsPatch(...)` patches `TITIK_GUGAT_PORTFOLIO` and Loft `EN`/`ID` dictionaries live. If offline, `file://`, `?cms=off`, or HTTP error, bundled `portfolio-config.js` + `dist/media/` runs with zero errors.
   - Deep-link URLs (`/portfolio`, `/work`, `/work/:slug`, `/lab`, `/contact`) open `#site` directly and pause Three.js; `/` boots the interactive 3D Loft Room (`#menu`).
2. **URL Flags for Debugging:**
   - `?preview=1` or `?nocache=1`: bypasses Sanity edge CDN (`api.sanity.io`) and ignores `localStorage` cache.
   - `?cms=off`: disables Sanity fetch and renders bundled `portfolio-config.js` fallback.
   - `?lang=id` or `?lang=en`: forces initial language and persists to `localStorage("tg_lang")`.

---

## 2. Common Engineering Playbooks

### A. Adding or Updating Portfolio Case Studies (Images & Videos)
- **Live CMS path (preferred for editors):** Edit directly at `https://studio.titikgugat.my.id` under **3. Work / Case Studies -> Images & Videos**:
  - Upload still images OR `.mp4` / `.webm` / `.mov` files (or paste HTTPS video URLs) in `cardVideoFile`, `heroVideoFile`, `wideVideoFile`, and polymorphic `images1` / `images2` (`Add item -> Image` or `Video (.mp4 / .webm / .mov)`).
  - Keep a cover image in `cardImage` whenever the project is linked from the Home 3D WebGL Hero Ribbon.
- **Bundled fallback + re-seed path (developers):**
  1. Place new `.webp` plates (`<= 1600px` wide) or `.mp4` loops (`<= 1.8 MB`) in `public/media/`.
  2. Reference them with literal `"./media/<filename>"` paths in `public/portfolio-config.js` (under `CASES` for English + media, and `locales.id.casesBySlug.<slug>` for Indonesian text only).
  3. Run `npm run cms:seed` to upload new assets (deduplicated by SHA-1 hash) and upsert documents to `xmnvbh1m / production`.
  4. Rebuild (`npm run build:single`) and verify (`npm run test:cms` and `npm test`).

### B. Generating Seamless Portfolio `.mp4` Loops
- Edit the scene list in `scripts/build-portfolio-videos.mjs` (each entry combines 3 `.webp` plates with upscaled `2560x1440` `zoompan` + `xfade` seamless dissolve back to frame 0).
- Run `node scripts/build-portfolio-videos.mjs` (requires `ffmpeg` and `ffprobe`).
- Confirm every output reports `h264`, `yuv420p`, `1280x720`, `24fps`, and size `< 1.8 MB`.

### C. Modifying Sanity Studio Schemas
1. Edit files under `studio/schemaTypes/` (`objects/`, `singletons/`, `documents/`) and register new types in `studio/schemaTypes/index.ts`.
2. Update `GROQ_QUERY` and `mapSanityToPortfolioConfig` in `src/cms/sanity-loader.js`.
3. Update rendering in `src/portfolio/state-form-app.js` and/or `studio/scripts/seed.ts`.
4. Validate schemas from inside `studio/`:
   ```powershell
   cd studio; npx sanity schemas validate
   ```
   Must report `0 errors, 0 warnings`.
5. Rebuild Studio (`npm run cms:build`) and verify `studio/dist/.htaccess` and `studio/dist/_redirects` exist.

### D. Editing Bilingual Copy (`EN` + Native `ID`)
- Edit English defaults and `locales.id` in `public/portfolio-config.js` (`LOFT_EN`/`LOFT_ID` for 3D room, `EN_UI`/`ID_UI` for UI chrome, `locales.id.*` for content).
- Run `npm run cms:seed` if syncing copy into Sanity `xmnvbh1m / production`.
- Run `npm test` to ensure Suite D (`D1`..`D14`) passes with zero English leak strings and zero layout overflow on Desktop and Mobile (`390x844`).

### E. Running Verification Suites
1. Always build first if you edited `src/` or `public/`:
   ```powershell
   npm run build:single
   ```
2. Run Sanity CMS unit + mock + live E2E (`18 / 18` assertions):
   ```powershell
   npm run test:cms
   ```
3. Run full 3D Loft + State Form + Responsive + Standalone + Bilingual Chrome E2E (`181 / 181` assertions):
   ```powershell
   npm test
   ```
4. For production-only builds after verification (skips writing `dist-single/`):
   ```powershell
   npm run build
   ```

---

## 3. Deploying Updates to Production (cPanel)

cPanel serves static files and does not pull from git automatically. After building locally:

1. **Public Website (`https://titikgugat.my.id`):**
   - Run `npm run build`.
   - Enable **Show Hidden Files** in cPanel File Manager.
   - Upload all contents of `titikgugat-stateform-studio/dist/` into `public_html/` (`index.html`, `portfolio-config.js`, `sanity-config.js`, `media/`, `.htaccess`, `_redirects`, `favicon*.png`, `apple-touch-icon.png`).
2. **Sanity Studio (`https://studio.titikgugat.my.id`):**
   - Run `npm run cms:build`.
   - Upload all contents of `titikgugat-stateform-studio/studio/dist/` into the subdomain root (`index.html`, `static/`, `vendor/`, `.htaccess`, `_redirects`, `favicon.ico`).
3. **Post-Upload Smoke Check:**
   - Verify `https://titikgugat.my.id/?preview=1` loads cleanly and plays case videos.
   - Verify `https://titikgugat.my.id/work/kinetic` deep-links directly without HTTP 404 (confirms `.htaccess` is active).
   - Verify `https://studio.titikgugat.my.id` opens and signs in cleanly.

*(Alternative zero-config hosts: Cloudflare Pages uses `public/_redirects` and `studio/static/_redirects`; Vercel uses `vercel.json` and `studio/vercel.json`.)*

---

## 4. Troubleshooting Quick Reference

| Symptom | Likely Cause | Fix |
| :--- | :--- | :--- |
| `PROJECT_ROOT_NOT_FOUND` running `npx sanity` | Ran Sanity CLI from repo root instead of `studio/` | `cd studio; npx sanity <cmd>` or use `npm run cms:*` |
| Deep link `/work/kinetic` returns 404 on cPanel | Hidden `.htaccess` was skipped during upload | Enable **Show Hidden Files** in File Manager and upload `dist/.htaccess` |
| Live site still shows old Sanity text | 5-minute `localStorage` SWR cache or CDN cache | Open `https://titikgugat.my.id/?preview=1` or wait ~60s and hard reload |
| Sanity Studio login blocked by CORS | Origin missing `--credentials` flag on `xmnvbh1m` | Run `npm run cms:cors` |
| `test-smoke.mjs` fails on Suite C / D14 | Forgot to rebuild `dist-single/` after code edit | Run `npm run build:single`, then re-run `npm test` |
| `build:single` warns about external video | An `.mp4` in `public/media/` exceeds `4 MB` | Re-encode video with higher `-crf` (target `< 1.8 MB`) via `scripts/build-portfolio-videos.mjs` |
| `test-cms.mjs` fails to reach live Sanity | Local server port not in Sanity CORS | Ensure port `4173` or `4174` is free (both are registered on `xmnvbh1m`) |
