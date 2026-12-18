# Titik Gugat Live Web + Sanity CMS Guide

The live website runs as a fast multi-file static site backed by **Sanity CMS v6** (`projectId: "xmnvbh1m"`, `dataset: "production"`). Non-technical team members can upload images and video loops, adjust focal-point cropping, reorder work by dragging cards, and edit English + Native Indonesian copy through `https://studio.titikgugat.my.id` without touching source code.

---

## Architecture Summary

- **Public Website (`https://titikgugat.my.id`):** Built from `titikgugat-stateform-studio/` into `dist/`. Loads published documents in one edge-cached GROQ query from `https://xmnvbh1m.apicdn.sanity.io` while keeping `portfolio-config.js` + `localStorage` as an instant offline fallback.
- **Editor Studio (`https://studio.titikgugat.my.id`):** Built from `titikgugat-stateform-studio/studio/` into `studio/dist/`. Compiles as a static SPA with OAuth login via Sanity (`--credentials` CORS origin registered on `https://studio.titikgugat.my.id`).
- **Media CDN:** Images uploaded in Sanity are automatically delivered via `https://cdn.sanity.io/images/xmnvbh1m/production/...` with WebP/AVIF auto-formatting and dimension resizing (`?auto=format&fit=max&w=...`).

---

## Deploying to Production (\$0/Month)

### Option A: Cloudflare Pages (Recommended)

Create two static Pages projects connected to this repository:

1. **Public Portfolio (`titikgugat.my.id`)**
   - **Root directory:** `titikgugat-stateform-studio`
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
   - **Custom domain:** `titikgugat.my.id` (and optional `www.titikgugat.my.id`)

2. **Sanity Studio (`studio.titikgugat.my.id`)**
   - **Root directory:** `titikgugat-stateform-studio/studio`
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
   - **Custom domain:** `studio.titikgugat.my.id` (Cloudflare Pages creates the `CNAME` record automatically if DNS is on Cloudflare; otherwise point `studio` CNAME at the `.pages.dev` target).

### Option B: Vercel

Create two Vercel projects from the same repository:

1. **Public Portfolio (`titikgugat.my.id`)**
   - **Root Directory:** `titikgugat-stateform-studio`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
   - Uses `titikgugat-stateform-studio/vercel.json` for SPA clean URLs (`/work`, `/work/:slug`, `/lab`, `/contact`, `/portfolio`).

2. **Sanity Studio (`studio.titikgugat.my.id`)**
   - **Root Directory:** `titikgugat-stateform-studio/studio`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
   - Uses `titikgugat-stateform-studio/studio/vercel.json` for Studio routing.

---

### Option C: cPanel Shared Hosting (Apache / LiteSpeed)

Upload the two prebuilt production folders (both include `.htaccess` SPA fallback rules):

1. **Public Portfolio (`https://titikgugat.my.id`):**
   - Run `npm run build` inside `titikgugat-stateform-studio/`.
   - Upload **all contents** (enable *Show Hidden Files* so `.htaccess` is included) of `titikgugat-stateform-studio/dist/` to `public_html/`.
2. **Sanity Studio (`https://studio.titikgugat.my.id`):**
   - Run `npm run cms:build` inside `titikgugat-stateform-studio/`.
   - Upload **all contents** (including `.htaccess`) of `titikgugat-stateform-studio/studio/dist/` to the subdomain root for `studio.titikgugat.my.id`.

---

## Local Development & CLI Scripts

Run commands from `titikgugat-stateform-studio/`:

| Command | Purpose |
| :--- | :--- |
| `npm run build` | Build production multi-file `dist/` for `titikgugat.my.id` (with `.htaccess`) |
| `npm run cms:dev` | Start local Sanity Studio editor at `http://localhost:3333` |
| `npm run cms:build` | Build Sanity Studio static bundle into `studio/dist/` (with `.htaccess`) |
| `npm run cms:cors` | Verify/add CORS origins on project `xmnvbh1m` |
| `npm run cms:seed` | Upload studio WebP images & MP4 videos and upsert EN/ID docs into `xmnvbh1m / production` |
| `npm run test:cms` | Run unit + Headless Chrome CMS & video playback E2E tests |
| `npm test` | Run full 181-assertion Chrome E2E suite across Desktop, Tablet, Mobile & Standalone |

---

## Handbook for Content Editors (`studio.titikgugat.my.id`)

### 1. Inviting Team Members
1. Open [Sanity Project Settings (`xmnvbh1m`)](https://www.sanity.io/manage/project/xmnvbh1m/members).
2. Click **Invite member**, enter their Google/email address, and choose **Editor** or **Administrator**.
3. They sign in directly at `https://studio.titikgugat.my.id` with that email.

### 2. Where Each Part of the Website Is Edited
- **1. Brand, Contact & 3D Room:** Studio name, email (`hello@titikgugat.my.id`), social links, footer copyright, Contact page details, and 3D Loft Room menu/payphone text.
- **2. Home Page (Hero, Vision & Lab):** Hero headline, lead text, the 3D curved hero carousel slides, founder quote + warp statement, and Home Lab ring images.
- **3. Work / Case Studies:** Add new projects, upload still images OR `.mp4`/`.webm`/`.mov` videos across every slot (**Card Video**, **Hero Video**, **Full-Width Break Video**, and **Overview / Concept Two-Up Galleries** via **Add item -> Image or Video (.mp4 / .webm / .mov)**), toggle **Show in Home "Selected Work"?**, and **drag rows** in the sidebar to change display order across the entire site.
- **4. Expertise Rows:** Edit the 6 discipline descriptions and hover preview images or optional preview video loops, or drag to reorder.
- **5. Lab / R&D Archive:** Add/edit experiments (still images or video loops) in the asymmetric Lab grid and lightbox.

### 3. Tips for Great Results
- **Uploading videos vs. images:** Video-focused categories (such as **Videos**, **3D & CGI**, **Stage Visual**, and **AI Animation**) can upload `.mp4` / `.webm` / `.mov` files directly (or paste an HTTPS video URL) on the Card, Hero, Full-Width Break Frame, and any Overview or Concept gallery tile, without requiring a cover image on the Card slot. Photography categories can stay pure still images.
- **Cover poster for the 3D WebGL hero carousel:** The Home 3D WebGL ribbon uses still textures, so keep an image in **Card Image / Poster** (or assign an image on each Hero Slide) whenever linking a Case Study from the Home 3D carousel.
- **Focal-point cropping (Hotspot):** Click the pencil/edit icon on any uploaded image and drag the circle over the subject's face or main focus so portraits and 3D WebGL ribbon cards never crop awkwardly.
- **Lightbox video playback:** Clicking any inline muted looping video tile opens the fullscreen Lightbox with playback controls (play/pause, scrub, unmute, fullscreen). Clicking the backdrop outside the video or pressing `Escape` closes it cleanly.
- **Immediate live preview after publishing:** Sanity CDN updates within a few seconds after clicking **Publish**. To bypass cache immediately and inspect your publish right away, add `?preview=1` to the site URL (for example `https://titikgugat.my.id/?preview=1`).
- **Offline safety check:** To compare against the bundled fallback without CMS changes, open `https://titikgugat.my.id/?cms=off`.
