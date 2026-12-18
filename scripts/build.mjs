/**
 * Titik Gugat - Live Multi-File Production & Optional Standalone Build Pipeline
 * Zero-dependency Node ESM build script.
 *
 * Outputs:
 * 1. dist/ (Default Live Web Build: `npm run build` / `npm run build:web`)
 *    - dist/index.html (root-safe URLs + Sanity CDN loader + Three.js + State Form)
 *    - dist/sanity-config.js (stamped with SANITY_PROJECT_ID / SANITY_DATASET env overrides if set)
 *    - dist/portfolio-config.js (instant fallback seed + bilingual EN/ID runtime)
 *    - dist/media/* (all local image & video assets synced cleanly)
 *    - dist/_redirects (SPA rewrite for Cloudflare Pages / Netlify)
 * 2. dist-single/titik_gugat_titikgugat_my_id.html (Only when `--with-single` is passed: `npm run build:single`)
 *    - 100% offline standalone single-file HTML with deduplicated base64 assets (no remote CMS calls).
 *    - Synced automatically to <homedir>/Downloads/titik_gugat_titikgugat_my_id.html
 */

import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import vm from "node:vm";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");

const WITH_SINGLE = process.argv.includes("--with-single");

const IMAGE_MIME = {
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".avif": "image/avif",
  ".gif": "image/gif",
  ".svg": "image/svg+xml"
};

const VIDEO_MIME = {
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mov": "video/quicktime"
};

const MAX_INLINE_VIDEO_BYTES = 4 * 1024 * 1024;

const PATHS = {
  template: path.join(ROOT, "src", "template.html"),
  loftCss: path.join(ROOT, "src", "styles", "loft-base.css"),
  stateFormCss: path.join(ROOT, "src", "styles", "state-form.css"),
  sanityConfigJs: path.join(ROOT, "public", "sanity-config.js"),
  configJs: path.join(ROOT, "public", "portfolio-config.js"),
  redirectsFile: path.join(ROOT, "public", "_redirects"),
  htaccessFile: path.join(ROOT, "public", ".htaccess"),
  sanityLoaderJs: path.join(ROOT, "src", "cms", "sanity-loader.js"),
  sfMotionJs: path.join(ROOT, "src", "portfolio", "sf-motion.js"),
  portfolioAppJs: path.join(ROOT, "src", "portfolio", "state-form-app.js"),
  threeJs: path.join(ROOT, "src", "vendor", "three-r170.min.js"),
  loftEngineJs: path.join(ROOT, "src", "loft", "loft-engine.js"),
  favicon32: path.join(ROOT, "public", "favicon-32x32.png"),
  favicon64: path.join(ROOT, "public", "favicon.png"),
  appleTouchIcon: path.join(ROOT, "public", "apple-touch-icon.png"),
  mediaDir: path.join(ROOT, "public", "media"),
  distDir: path.join(ROOT, "dist"),
  distMediaDir: path.join(ROOT, "dist", "media"),
  distHtml: path.join(ROOT, "dist", "index.html"),
  distSanityConfig: path.join(ROOT, "dist", "sanity-config.js"),
  distConfig: path.join(ROOT, "dist", "portfolio-config.js"),
  distRedirects: path.join(ROOT, "dist", "_redirects"),
  distHtaccess: path.join(ROOT, "dist", ".htaccess"),
  distFavicon32: path.join(ROOT, "dist", "favicon-32x32.png"),
  distFavicon64: path.join(ROOT, "dist", "favicon.png"),
  distAppleTouchIcon: path.join(ROOT, "dist", "apple-touch-icon.png"),
  singleDir: path.join(ROOT, "dist-single"),
  singleHtml: path.join(ROOT, "dist-single", "titik_gugat_titikgugat_my_id.html"),
  downloadsSyncHtml: path.join(os.homedir(), "Downloads", "titik_gugat_titikgugat_my_id.html")
};

function readUtf8(filePath) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Missing required source file: ${filePath}`);
  }
  return fs.readFileSync(filePath, "utf8");
}

function safeInlineScript(code) {
  return code.replace(/<\/script/gi, "<\\/script");
}

function injectMarker(html, marker, replacement) {
  if (!html.includes(marker)) {
    throw new Error(`Template missing required marker: ${marker}`);
  }
  return html.replace(marker, () => replacement);
}

function runNodeCheck(filePath, label) {
  execFileSync(process.execPath, ["--check", filePath], { stdio: "pipe" });
  console.log(`  [PASS] node --check ${label}`);
}

function runNodeCheckInline(code, ext, label) {
  const tmpFile = path.join(
    os.tmpdir(),
    `tg-build-check-${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`
  );
  fs.writeFileSync(tmpFile, code, "utf8");
  try {
    execFileSync(process.execPath, ["--check", tmpFile], { stdio: "pipe" });
    console.log(`  [PASS] node --check ${label}`);
  } finally {
    if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
  }
}

function formatKB(bytes) {
  return `${(bytes / 1024).toFixed(1)} KB (${bytes.toLocaleString("en-US")} bytes)`;
}

function getMediaKindAndMime(filename) {
  const ext = path.extname(filename).toLowerCase();
  if (Object.prototype.hasOwnProperty.call(IMAGE_MIME, ext)) {
    return { kind: "image", mime: IMAGE_MIME[ext] };
  }
  if (Object.prototype.hasOwnProperty.call(VIDEO_MIME, ext)) {
    return { kind: "video", mime: VIDEO_MIME[ext] };
  }
  return null;
}

function main() {
  console.log(
    WITH_SINGLE
      ? "Building Titik Gugat State Form Studio (Live Web dist/ + Standalone dist-single/)..."
      : "Building Titik Gugat State Form Studio (Live Web dist/)..."
  );

  // 1. Read all sources
  const templateHtml = readUtf8(PATHS.template);
  const loftCss = readUtf8(PATHS.loftCss);
  const stateFormCss = readUtf8(PATHS.stateFormCss);
  let sanityConfigJs = readUtf8(PATHS.sanityConfigJs);
  const configJs = readUtf8(PATHS.configJs);
  const sanityLoaderJs = readUtf8(PATHS.sanityLoaderJs);
  const sfMotionJs = readUtf8(PATHS.sfMotionJs);
  const portfolioAppJs = readUtf8(PATHS.portfolioAppJs);
  const threeJs = readUtf8(PATHS.threeJs);
  const loftEngineJs = readUtf8(PATHS.loftEngineJs);

  if (process.env.SANITY_PROJECT_ID || process.env.SANITY_DATASET) {
    const envOverrides = {
      ...(process.env.SANITY_PROJECT_ID ? { projectId: process.env.SANITY_PROJECT_ID } : {}),
      ...(process.env.SANITY_DATASET ? { dataset: process.env.SANITY_DATASET } : {})
    };
    sanityConfigJs =
      `${sanityConfigJs.trimEnd()}\nwindow.TITIK_GUGAT_SANITY = Object.assign(window.TITIK_GUGAT_SANITY || {}, ${JSON.stringify(envOverrides)});\n`;
  }

  const readBuf = (filePath) => {
    if (!fs.existsSync(filePath)) {
      throw new Error(`Missing required asset file: ${filePath}`);
    }
    return fs.readFileSync(filePath);
  };
  const favicon32Buf = readBuf(PATHS.favicon32);
  const favicon64Buf = readBuf(PATHS.favicon64);
  const appleTouchIconBuf = readBuf(PATHS.appleTouchIcon);

  // Root-relative paths ensure nested routes like /work/kinetic never 404 on assets
  const distFaviconTag =
    `<link rel="icon" type="image/png" sizes="64x64" href="/favicon.png">\n` +
    `<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">\n` +
    `<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">`;
  const singleFaviconTag =
    `<link rel="icon" type="image/png" sizes="64x64" href="data:image/png;base64,${favicon64Buf.toString("base64")}">\n` +
    `<link rel="icon" type="image/png" sizes="32x32" href="data:image/png;base64,${favicon32Buf.toString("base64")}">\n` +
    `<link rel="apple-touch-icon" sizes="180x180" href="data:image/png;base64,${appleTouchIconBuf.toString("base64")}">`;

  const combinedCss = `${loftCss.trimEnd()}\n${stateFormCss.trimEnd()}`;
  const combinedModuleJs = `${threeJs}\n${loftEngineJs}`;

  // 2. Discover all supported media assets in public/media/
  if (!fs.existsSync(PATHS.mediaDir)) {
    throw new Error(`Missing media directory: ${PATHS.mediaDir}`);
  }
  const mediaFiles = fs
    .readdirSync(PATHS.mediaDir)
    .filter((f) => {
      const full = path.join(PATHS.mediaDir, f);
      return fs.statSync(full).isFile() && getMediaKindAndMime(f) !== null;
    })
    .sort();

  const mediaInfo = new Map();
  for (const filename of mediaFiles) {
    const absPath = path.join(PATHS.mediaDir, filename);
    const meta = getMediaKindAndMime(filename);
    const buf = fs.readFileSync(absPath);
    mediaInfo.set(filename, {
      kind: meta.kind,
      mime: meta.mime,
      bytes: buf.length,
      buf
    });
  }

  // 3. Build shared style & script injection blocks
  const stylesTag = `<style>\n${combinedCss}\n</style>`;
  const webScriptsTag =
    `<script>\n${safeInlineScript(sanityLoaderJs)}\n</script>\n` +
    `<script>\n${safeInlineScript(sfMotionJs)}\n</script>\n` +
    `<script>\n${safeInlineScript(portfolioAppJs)}\n</script>\n` +
    `<script type="module">\n${safeInlineScript(combinedModuleJs)}\n</script>`;

  // 4. Output 1: Live Web multi-file dist/
  fs.rmSync(PATHS.distMediaDir, { recursive: true, force: true });
  fs.mkdirSync(PATHS.distMediaDir, { recursive: true });
  for (const filename of mediaFiles) {
    fs.copyFileSync(
      path.join(PATHS.mediaDir, filename),
      path.join(PATHS.distMediaDir, filename)
    );
  }
  fs.writeFileSync(PATHS.distSanityConfig, sanityConfigJs, "utf8");
  fs.copyFileSync(PATHS.configJs, PATHS.distConfig);
  fs.copyFileSync(PATHS.favicon32, PATHS.distFavicon32);
  fs.copyFileSync(PATHS.favicon64, PATHS.distFavicon64);
  fs.copyFileSync(PATHS.appleTouchIcon, PATHS.distAppleTouchIcon);
  if (fs.existsSync(PATHS.redirectsFile)) {
    fs.copyFileSync(PATHS.redirectsFile, PATHS.distRedirects);
  }
  if (fs.existsSync(PATHS.htaccessFile)) {
    fs.copyFileSync(PATHS.htaccessFile, PATHS.distHtaccess);
  }

  let distHtml = templateHtml;
  distHtml = injectMarker(distHtml, "<!-- INJECT:FAVICON -->", distFaviconTag);
  distHtml = injectMarker(distHtml, "<!-- INJECT:STYLES -->", stylesTag);
  distHtml = injectMarker(
    distHtml,
    "<!-- INJECT:CONFIG -->",
    '<script src="/sanity-config.js"></script>\n<script src="/portfolio-config.js"></script>'
  );
  distHtml = injectMarker(distHtml, "<!-- INJECT:SCRIPTS -->", webScriptsTag);
  fs.writeFileSync(PATHS.distHtml, distHtml, "utf8");

  // 5. Optional Output 2: Standalone offline single-file HTML (no remote Sanity fetch)
  let singleSize = 0;
  let inlinedConfigJs = "";
  const inlinedAssets = new Set();

  if (WITH_SINGLE) {
    const singleScriptsTag =
      `<script>\n${safeInlineScript(sfMotionJs)}\n</script>\n` +
      `<script>\n${safeInlineScript(portfolioAppJs)}\n</script>\n` +
      `<script type="module">\n${safeInlineScript(combinedModuleJs)}\n</script>`;

    const externalVideos = new Set();
    const missingAssets = new Set();
    const tokenRegex =
      /\/\*[\s\S]*?\*\/|\/\/[^\n]*|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|`(?:\\.|[^`\\])*`/g;
    const exactMediaLiteral =
      /^(["'])\.\/media\/([A-Za-z0-9._-]+\.(?:webp|png|jpe?g|avif|gif|svg|mp4|webm|mov))\1$/i;

    const replacedConfigJs = configJs.replace(tokenRegex, (token, quoted) => {
      if (!quoted) return token;
      const match = quoted.match(exactMediaLiteral);
      if (!match) return token;
      const filename = match[2];
      const info = mediaInfo.get(filename);
      if (!info) {
        missingAssets.add(filename);
        return token;
      }
      if (info.kind === "video" && info.bytes > MAX_INLINE_VIDEO_BYTES) {
        externalVideos.add(filename);
        return token;
      }
      inlinedAssets.add(filename);
      return `__SF_MEDIA[${JSON.stringify(filename)}]`;
    });

    if (missingAssets.size > 0) {
      throw new Error(
        `Missing media files referenced in portfolio-config.js: ${Array.from(missingAssets).join(", ")}`
      );
    }
    for (const vid of externalVideos) {
      const sizeMB = (mediaInfo.get(vid).bytes / (1024 * 1024)).toFixed(2);
      console.warn(
        `  [WARN] Local video ./media/${vid} (${sizeMB} MB) exceeds 4 MB inline limit; preserving relative path in standalone HTML.`
      );
    }

    const mediaMapObj = {};
    for (const filename of Array.from(inlinedAssets).sort()) {
      const info = mediaInfo.get(filename);
      mediaMapObj[filename] = `data:${info.mime};base64,${info.buf.toString("base64")}`;
    }
    inlinedConfigJs =
      `(function () {\n` +
      `  const __SF_MEDIA = ${JSON.stringify(mediaMapObj)};\n` +
      `${replacedConfigJs}\n` +
      `})();`;

    let singleHtml = templateHtml;
    singleHtml = injectMarker(singleHtml, "<!-- INJECT:FAVICON -->", singleFaviconTag);
    singleHtml = injectMarker(singleHtml, "<!-- INJECT:STYLES -->", stylesTag);
    singleHtml = injectMarker(
      singleHtml,
      "<!-- INJECT:CONFIG -->",
      `<script>\n${safeInlineScript(inlinedConfigJs)}\n</script>`
    );
    singleHtml = injectMarker(singleHtml, "<!-- INJECT:SCRIPTS -->", singleScriptsTag);

    fs.mkdirSync(PATHS.singleDir, { recursive: true });
    fs.writeFileSync(PATHS.singleHtml, singleHtml, "utf8");

    fs.mkdirSync(path.dirname(PATHS.downloadsSyncHtml), { recursive: true });
    fs.copyFileSync(PATHS.singleHtml, PATHS.downloadsSyncHtml);

    if (/<!--\s*INJECT:/i.test(singleHtml)) {
      throw new Error("Leftover <!-- INJECT: marker detected in standalone HTML");
    }

    const singleHead = singleHtml.slice(0, singleHtml.indexOf("</head>"));
    const singleIconHits = (
      singleHead.match(/<link rel="(?:icon|apple-touch-icon)"[^>]+href="data:image\/png;base64,/g) ||
      []
    ).length;
    if (singleIconHits !== 3 || singleHead.includes('rel="icon" type="image/svg+xml"')) {
      throw new Error("Standalone favicon injection validation failed");
    }

    const sandbox = { window: {} };
    vm.runInNewContext(inlinedConfigJs, sandbox);
    const resolvedPortfolio = sandbox.window.TITIK_GUGAT_PORTFOLIO;
    if (
      !resolvedPortfolio ||
      !Array.isArray(resolvedPortfolio.cases) ||
      resolvedPortfolio.cases.length < 1 ||
      !Array.isArray(resolvedPortfolio.projects) ||
      resolvedPortfolio.projects.length < 1
    ) {
      throw new Error("Standalone portfolio config did not populate cases/projects cleanly");
    }
    const serializedPortfolio = JSON.stringify(resolvedPortfolio);
    if (/\.\/media\/[^"']+\.(?:webp|png|jpe?g|avif|gif|svg)/i.test(serializedPortfolio)) {
      throw new Error("Uninlined ./media/ image reference remained after standalone config evaluation");
    }
    const dataUriHits = (serializedPortfolio.match(/data:(?:image|video)\/[a-z0-9.+-]+;base64,/gi) || []).length;
    console.log(
      `  [PASS] ${inlinedAssets.size} unique assets deduplicated into ${dataUriHits} resolved data URIs (${resolvedPortfolio.cases.length} cases)`
    );

    const singleBuf = fs.readFileSync(PATHS.singleHtml);
    const downloadsBuf = fs.readFileSync(PATHS.downloadsSyncHtml);
    if (!singleBuf.equals(downloadsBuf)) {
      throw new Error("Downloads sync HTML does not match dist-single HTML");
    }
    console.log("  [PASS] Downloads sync verified byte-identical to dist-single");
    singleSize = singleBuf.length;
  }

  // 6. Post-build validation for dist/
  console.log("Running post-build validations...");

  if (/<!--\s*INJECT:/i.test(distHtml)) {
    throw new Error("Leftover <!-- INJECT: marker detected in dist/index.html");
  }
  console.log("  [PASS] Zero leftover <!-- INJECT: markers in dist/index.html");

  const distHead = distHtml.slice(0, distHtml.indexOf("</head>"));
  if (
    !fs.existsSync(PATHS.distFavicon64) ||
    !fs.existsSync(PATHS.distFavicon32) ||
    !fs.existsSync(PATHS.distAppleTouchIcon) ||
    !fs.existsSync(PATHS.distSanityConfig) ||
    !fs.existsSync(PATHS.distRedirects) ||
    !fs.existsSync(PATHS.distHtaccess) ||
    !distHead.includes('href="/favicon.png"') ||
    !distHead.includes('href="/favicon-32x32.png"') ||
    !distHead.includes('href="/apple-touch-icon.png"') ||
    distHead.includes('rel="icon" type="image/svg+xml"')
  ) {
    throw new Error("dist/ static asset or favicon injection validation failed");
  }
  console.log("  [PASS] Root-safe favicons, _redirects, .htaccess, and sanity-config.js verified in dist/");

  const distMediaFound = fs
    .readdirSync(PATHS.distMediaDir)
    .filter((f) => fs.statSync(path.join(PATHS.distMediaDir, f)).isFile());
  if (distMediaFound.length !== mediaFiles.length) {
    throw new Error(
      `dist/media/ count (${distMediaFound.length}) does not match public/media/ (${mediaFiles.length})`
    );
  }
  console.log(`  [PASS] ${distMediaFound.length} media assets synced cleanly to dist/media/`);

  runNodeCheck(PATHS.sanityConfigJs, "public/sanity-config.js");
  runNodeCheck(PATHS.configJs, "public/portfolio-config.js");
  runNodeCheck(PATHS.sanityLoaderJs, "src/cms/sanity-loader.js");
  runNodeCheck(PATHS.sfMotionJs, "src/portfolio/sf-motion.js");
  runNodeCheck(PATHS.portfolioAppJs, "src/portfolio/state-form-app.js");
  if (WITH_SINGLE) {
    runNodeCheckInline(inlinedConfigJs, ".js", "standalone inlined portfolio-config.js");
  }
  runNodeCheckInline(combinedModuleJs, ".mjs", "combined Three.js + loft-engine.js ESM bundle");

  const distSize = fs.statSync(PATHS.distHtml).size;
  const distSanitySize = fs.statSync(PATHS.distSanityConfig).size;
  const distConfigSize = fs.statSync(PATHS.distConfig).size;

  console.log("\nBuild summary:");
  console.log(`  dist/index.html:            ${formatKB(distSize)}`);
  console.log(`  dist/sanity-config.js:      ${formatKB(distSanitySize)}`);
  console.log(`  dist/portfolio-config.js:   ${formatKB(distConfigSize)}`);
  console.log(`  dist/media/:                ${distMediaFound.length} media files`);
  if (WITH_SINGLE) {
    console.log(`  dist-single HTML:           ${formatKB(singleSize)}`);
    console.log(`  Downloads synced HTML:      ${PATHS.downloadsSyncHtml}`);
  }
  console.log("\nBUILD SUCCEEDED.");
}

try {
  main();
} catch (err) {
  console.error("\nBUILD FAILED:", err && err.message ? err.message : err);
  process.exit(1);
}
