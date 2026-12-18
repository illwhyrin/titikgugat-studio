# DESIGN.md

Visual, typographic, motion, 3D, and media art-direction specification for **Titik Gugat** (`titikgugat-stateform-studio`). Both the Three.js r170 3D Loft Room chrome (`src/styles/loft-base.css`) and the portfolio overlay (`src/styles/state-form.css`) share one monochrome architectural language modeled 1:1 on State Form.

---

## 1. Color Palette & Surface Hierarchy

Strictly dark monochrome UI chrome; warm tungsten amber lives inside photography, 3D renders, and video plates rather than UI paint.

| Token (`#site`) | Token (Loft) | Hex / Value | Usage |
| :--- | :--- | :--- | :--- |
| `--sf-bg` | `--bg` | `#0f0f0f` | Primary page canvas, hero, case detail, lab, contact |
| `--sf-surface` | `--surface` | `#191919` | Preloader, Expertise band, Footer, Vision contrast panels |
| `--sf-card-deck` | `--card` | `#232323` | Avatar fallbacks, subtle recessed containers |
| `--sf-curtain` | N/A | `#262626` | Fullscreen route transition PageCurtain (`rgb(38, 38, 38)`) |
| `--sf-border` | N/A | `#303030` | Solid hairline borders where required |
| `--sf-divider` | `--border` | `rgba(255, 255, 255, 0.2)` | `1px dashed` architectural section dividers |
| `--sf-ink` | `--ink` | `#ffffff` | Primary display headings, active states, inverted bar fill |
| `--sf-muted-strong` | `--muted-strong` | `rgba(255, 255, 255, 0.78)` | Secondary emphasis copy |
| `--sf-muted` | `--muted` | `rgba(255, 255, 255, 0.6)` | Body paragraphs, preloader %, footer metadata |
| `--sf-subtle` | `--subtle` | `rgba(255, 255, 255, 0.4)` | Uppercase micro-labels, indices `(01)`, inactive labels |
| `--sf-inverse-bg` | N/A | `#ffffff` | Primary CTA bars, compact `Menu =` button, desktop dropdown |
| `--sf-inverse-ink` | N/A | `#191919` | Text on inverted white surfaces |

**Glass panels (Case Stage metadata & Director's Note rail):**
- `background: rgba(0, 0, 0, 0.36); backdrop-filter: blur(16px); border-radius: 0;`

---

## 2. Typography

Loaded from Google Fonts in `src/template.html`:
- **Display Font (`--sf-font-display`):** `"Unbounded", "Inter", "Helvetica Neue", Helvetica, Arial, sans-serif` (weights `500`, `600`, `700`) for uppercase project titles (`KINETIC`, `MONOLITH`, `OBSIDIAN`, `PULSE`, `LATENT`) and monumental section marks.
- **Body & Editorial UI Font (`--sf-font-body`):** `"Inter", "Helvetica Neue", Helvetica, Arial, sans-serif` (weights `400`, `500`, `600`) with `font-feature-settings: "cv03" 1, "cv04" 1, "cv09" 1, "cv11" 1`.
- **Numeric Precision:** Apply `font-variant-numeric: tabular-nums` (`.sf-num`) to years, preloader percentages, shot counters (`01 / 05`), and expertise numbers (`(01)` .. `(06)`).

### Type Scale
- **Case Stage Hero Title (`.sf-case-title`):** `clamp(42px, 5.28vw, 76px)`, `line-height: 1.24`, `weight: 600`, `letter-spacing: -0.04em`, uppercase.
- **Expertise Wheel Item (`.sf-exp-item`):** `clamp(34px, 4.16vw, 60px)`, `line-height: 1.14`, `weight: 600`, `letter-spacing: -0.04em`.
- **Editorial Statement / Case Headline:** `clamp(28px, 2.78vw, 40px)`, `line-height: 1.2`, `weight: 600`, `letter-spacing: -0.04em`.
- **Section Heading (`.sf-h2-editorial`, `.sf-cd-title`):** `32px / 40px`, `weight: 600`, `letter-spacing: -0.04em`.
- **Body Copy:** `14px / 20px`, `weight: 400`, max measure `~350px–460px` (`max-width: 26ch–55ch`).
- **Micro Kicker Label (`.sf-label-upper`):** `12px / 16px`, uppercase, `letter-spacing: 0.02em`, `color: var(--sf-subtle)`.

---

## 3. Geometry & Component Language

- **Sharp `0px` Architecture:** Every container, button, media frame, glass rail, scrollbar thumb, dropdown, and modal uses `border-radius: 0`.
- **Allowed Radius Exceptions Only:**
  - Circular avatars (`.sf-avatar-38`, `.sf-avatar-46`): `border-radius: 50%`
  - `/contact` discipline tags (`.sf-contact-discipline-tag`): `border-radius: 4px`, `1px dashed rgba(255, 255, 255, 0.22)`
  - 3D HUD reticle `#dot`, mobile joystick `#joy`, `#use` button, and payphone status indicator `.pbadge i`
- **No UI Slop:** Zero gradients on buttons/cards, zero eyebrow pills above headlines, zero 3-column icon-topped feature grids, zero decorative fake stats.
- **Dividers:** Use `1px dashed var(--sf-divider)` for editorial horizontal/vertical separations (Vision columns, Expertise tracking line, Contact blocks, Footer top band, Mobile drawer footer).
- **Inverted Action Bars (`.sf-btn-primary`):** Solid white `#ffffff` background, `#191919` text, vertical text-rollup + bent-arrow hover track (`.sf-roll-clip` + `.sf-arrow-clip`), `0px` corners.

---

## 4. Brand Marks & Favicons

Generated deterministically by `scripts/generate-brand-logos.mjs`:
- **Wordmark (`logo-wordmark.webp`):** `873x338` glossy 3D white extruded `TITIK GUGAT` wordmark with sphere dot. Shown in `#menu .m-actions` (above `.m-headline`) and `#sfFooter`.
- **Compact Mark (`logo-tg-mark.webp`):** `360x268` glossy 3D white `TG` monogram (dot center `0.549, 0.4654`).
- **Scroll-Morph Glyph Atlas (`logo-glyphs-atlas.webp`):** `1022x376` 11-glyph sprite sheet driving `#sfScrollLogoBtn` in `#sfHeader`. At `scrollTop = 0`, all 11 glyphs display expanded; scrolling past `80px`–`280px` clears outer letters right-to-left while arcing the sphere into the compact `<= 80px` `TG` mark.
- **Favicons (`favicon.png`, `favicon-32x32.png`, `apple-touch-icon.png`):** Distinctively **orange** PNGs (do not convert to monochrome or SVG).
- **Zero Logo Zones:** `#sfPreloader` (progress percentage + 1px bar + scrambled discipline word only) and `#hud` walk mode (clean viewport, no top-left logo).

---

## 5. Motion, Interaction & Shader System

### Easing Curves
- `--sf-ease`: `cubic-bezier(0.23, 1, 0.32, 1)` (snappy UI transitions, `< 300ms`)
- `--sf-ease-roll`: `cubic-bezier(0.7, 0, 0.2, 1)` (roll-up text, PageCurtain `550ms` cover / `800ms` reveal)
- `--sf-ease-glide`: `cubic-bezier(0.22, 1, 0.36, 1)` (editorial zoom plates, Expertise glide)
- `--sf-ease-lift`: `cubic-bezier(0.76, 0, 0.24, 1)` (preloader curtain lift `750ms`)

### Interaction Micro-Rules
- Hover effects are gated behind `@media (hover: hover) and (pointer: fine)`.
- Tactile press feedback uses `transform: scale(0.97)` on `:active`.
- Respect `prefers-reduced-motion: reduce` (disables hero scale/blur transform, preloader animation, and curtain transitions).
- Focus rings: `outline: 2px solid #ffffff; outline-offset: 2px;` on `:focus-visible`.

### Signature Motion Primitives (`src/portfolio/sf-motion.js`)
1. **Hero 3D Curved Ribbon (`mountCurvedRibbon` / WebGL1):** 15 landscape `.webp` slides orbiting a concave cylindrical wall. Rests at `idleArc: 0.22` (`~1.20x` subtle circular edge arc, `0` chromatic aberration), deepens on drag/wheel/fling (`> 1.55x` edge scale + optical RGB chromatic shift `uShift`), and settles smoothly back to idle. Clicking any slide navigates to `/work/:slug`.
2. **Sticky First Screen Cover-Under (`updateHeroCoverUnder`):** Sticky hero progressively blurs (`0px -> 10px`), dims (`brightness 1.0 -> 0.65`), and scales (`1.0 -> 0.94`) behind the incoming Vision section, then sets `visibility: hidden` past `2.5x` viewport height.
3. **WebGL2 WarpLogo (`mountWarpSurface`):** Interactive FBM + lens + 7-tap chromatic shader rendering the Vision statement on `/`.
4. **3-Column Square Portfolio Grid + Category Filter Bar (`.sf-work-section` on `/` and `/work`):** Sharp `0px` square (`1:1`) case cards with hover-reveal dark glass metadata panel (`backdrop-filter: blur(16px)`, persistent bottom strip on touch devices), tabular category filter counts (`All`, `Videos`, `Photography`, `3D & CGI`, `Stage Visual`, `AI Animation` / localized in `ID`), 3 columns on desktop (`>= 1200px`), 2 on tablet (`810–1199px`), 1 on mobile (`<= 809px`), capped at 6 tiles on Home with a `See More` CTA when featured cases exceed 6.
5. **8-Slat Venetian Blinds Case Stage (`mountCaseBlindsStage` on `/work/:slug` "Explore more projects"):** Full-viewport sticky case switcher driven by wheel/scroll with 8 animated `linear-gradient` mask slats.
6. **Pinned 3-Column Expertise Matrix (`mountExpertiseScroll`):** Left 5:4 clickable preview stack, center clickable discipline wheel, right description + index, tied together by a GPU-translated dashed `.sf-exp-line`. Clicking any discipline or its active preview navigates to `/work` with that discipline's matching category filter active.
7. **Home Lab Corridor:** Perspective receding card ring (`perspectiveOrigin: 50% 48%`) with a faded center void behind `Made out of curiosity`.
8. **Film Grain (`mountFilmGrain`):** Disabled by default in `state-form-app.js` per studio visual preference (primitive remains available in `sf-motion.js`).
9. **Fullscreen Lightbox (`#sfLightbox`):** Minimal backdrop (`rgba(10, 10, 10, 0.92)`, `blur(8px)`), zero chrome bars. Images close on backdrop/stage click or `Escape` with `0px` scroll jump. Videos render with native `controls` (`max-width: min(92vw, 1360px); max-height: 86vh; cursor: default;`) and ignore clicks inside `<video>` so scrubbing/unmuting never dismisses the modal.

---

## 6. Responsive Breakpoints

| Breakpoint | Range | Key Layout Behavior |
| :--- | :--- | :--- |
| Ultrawide | `>= 1920px` | Vision statement scales up (`44px / 52px`) |
| Desktop | `1200px – 1919px` | Full sticky First Screen, sticky 8-slat Blinds stage, 3-col Expertise, compact top-right white `#sfDesktopMenu` when scrolled (`> 80px`) |
| Tablet | `810px – 1199px` | Case Stage stacks vertically (`min-height: 76vh` cards), Vision stacks 1-column; scrolled header still uses compact `#sfDesktopMenu` |
| Phone | `<= 809px` | Stacked hero flow (`100svh`), compact TG mark (`42x31`), `#sfMenuToggle` opens fullscreen dark `#sfDrawer` (3 nav links, dashed divider, CTA, email, vertical socials, embedded `EN|ID` toggle) |

---

## 7. Portfolio Photography & Video Art Direction

Every portfolio image or video plate added to `public/media/` or Sanity Studio should match the studio aesthetic:
- **Color & Mood:** Deep obsidian shadows (`#0D0D0D`–`#141414`), raw concrete, volcanic basalt, brushed dark titanium, smoked optical glass, and warm tungsten amber (`2800K–3200K`) specular accents.
- **Framing:** Landscape `16:9` for case studies and hero slides; `5:4` for expertise previews; `0.822:1` vertical-leaning cells for `/lab`.
- **Clean Plates Only:** Strictly zero baked-in text, typography, watermarks, brand logos, or browser mockups inside images or videos.
- **Category Showcase Split:** Motion disciplines (`Videos`, `3D & CGI`, `Stage Visual`, `AI Animation`) combine looping `.mp4` reels with bespoke still frames; `Photography` stays pure high-contrast medium-format stills.
- **Encoding Standards:**
  - Still images: `.webp`, max width `1600px`, quality `84–86` (`ffmpeg -c:v libwebp -quality 86`).
  - Video loops: `.mp4`, `1280x720`, `24fps`, `5–6s` seamless crossfade loop, H.264 Main L3.1 `yuv420p`, `-movflags +faststart`, muted (`-an`), target `< 1.0 MB` (hard ceiling `< 1.8 MB` for fast streaming and `< 4.0 MB` standalone inline limit).
