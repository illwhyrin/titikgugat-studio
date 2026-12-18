# studio/AGENTS.md

Scoped instructions for AI agents editing the **Sanity Studio v6** TypeScript app in `titikgugat-stateform-studio/studio/` (deployed at `https://studio.titikgugat.my.id`). Inherits repo-wide rules from [../AGENTS.md](../AGENTS.md) and [../RULES.md](../RULES.md).

---

## Stack & Project Identity

- **Sanity Project:** `projectId: "xmnvbh1m"`, `dataset: "production"`, `apiVersion: "2025-02-19"`.
- **Packages:** `sanity@^6.25.0`, `@sanity/vision@^6.25.0`, `@sanity/orderable-document-list@^2.0.30`, `react@^19.2.4`, `typescript@~6.0`.
- **Code Style (Prettier in `studio/package.json`):** `singleQuote: true`, `semi: false`, `bracketSpacing: false`, `printWidth: 100`.

---

## Commands (Run Inside `studio/` or via Root Wrappers)

- Validate all schemas (must report `0 errors, 0 warnings`):
  `npx sanity schemas validate`
- Start local Studio at `http://localhost:3333`:
  `npm run dev` (or from parent: `npm run cms:dev`)
- Build static Studio SPA into `studio/dist/` and copy `.htaccess` + `_redirects`:
  `npm run build` (or from parent: `npm run cms:build`)
- Seed media assets + 23 bilingual documents into `xmnvbh1m / production` using logged-in Sanity CLI token:
  `npm run seed` (or from parent: `npm run cms:seed`)
- Check TypeScript types for `schemaTypes/`:
  `npx tsc --noEmit` (note: `scripts/seed.ts` runs via Sanity CLI bundler; `schemaTypes/` must have `0` TS errors).

---

## Schema Architecture & Guardrails

1. **Desk Structure (`structure.ts` + `sanity.config.ts`):**
   - **Protected Singletons (`singletonTypes`):** `siteSettings` (`1. Brand, Contact & 3D Room`) and `homePage` (`2. Home Page`). Never allow creating duplicates or deleting singletons (`singletonActions = new Set(['publish', 'discardChanges', 'restore'])`).
   - **Orderable Lists:** `caseStudy`, `expertiseItem`, `labItem` all require `orderRankField({type: '...'})` and `orderings: [orderRankOrdering]`.
2. **Bilingual Field Objects (`schemaTypes/objects/`):**
   - Always use `localeString`, `localeText`, `localeStringArray`, and `localeTagArray` (`en` + `id`) for user-facing copy. Never hardcode single-language fields for visible website text.
3. **Polymorphic Image & Video Uploads:**
   - `videoPlate.ts` (`videoFile` accepting `video/mp4,video/webm,video/quicktime`, `videoUrl`, optional `poster` with `hotspot: true`, bilingual `caption`) is used inside `caseStudy.images1` and `caseStudy.images2` alongside standard `image` members.
   - `caseStudy.cardImage`, `expertiseItem.preview`, and `labItem.image` use custom validation requiring *either* an image OR a video file/URL so video-only entries can publish cleanly.
   - Keep `options: {hotspot: true}` on every `image` field so focal points map to CSS `object-position` and WebGL crops.
4. **Static Hosting Post-Build (`scripts/postbuild.mjs`):**
   - `sanity build` places `studio/static/*` under `studio/dist/static/*` instead of `studio/dist/`. `scripts/postbuild.mjs` copies `static/.htaccess` and `static/_redirects` into `studio/dist/`. Never remove `postbuild.mjs` from `npm run build`.
5. **Idempotent Seeding (`scripts/seed.ts`):**
   - Uses SHA-1 deduplication against both `sanity.imageAsset` (`ensureImage`) and `sanity.fileAsset` (`ensureVideo`).
   - Always map local `./media/*.mp4` paths to `file` asset fields (`cardVideoFile`, `heroVideoFile`, `wideVideoFile`, `videoFile`), reserving `*VideoUrl` fields strictly for `http://` or `https://` URLs.
6. **Sync With Frontend Loader:**
   - Whenever you rename or add a schema field here, update `GROQ_QUERY` and `mapSanityToPortfolioConfig` in `../src/cms/sanity-loader.js` and run `npm --prefix .. run test:cms`.
