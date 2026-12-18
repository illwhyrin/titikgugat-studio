/**
 * Titik Gugat - Sanity CMS Unit & Headless Chrome Live E2E Suite
 * Runs via: npm run test:cms
 */

import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import vm from "node:vm";
import http from "node:http";
import assert from "node:assert/strict";
import { spawn, execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");
const DIST_DIR = path.join(ROOT, "dist");

const CHROME_PATH =
  process.env.CHROME_PATH ||
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".json": "application/json; charset=utf-8",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mov": "video/quicktime"
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];

function record(passed, name, detail = "") {
  results.push({ passed, name, detail });
  console.log(`${passed ? "[PASS]" : "[FAIL]"} ${name}${detail ? ` - ${detail}` : ""}`);
}

function check(cond, name, detail = "") {
  record(Boolean(cond), name, detail);
  return Boolean(cond);
}

/* ============================================================================
 * 1. Unit Tests for sanity-loader.js + portfolio-config.js
 * ============================================================================ */
function runUnitTests() {
  console.log("\n--- CMS Unit Tests ---");
  const configCode = fs.readFileSync(path.join(ROOT, "public", "portfolio-config.js"), "utf8");
  const loaderCode = fs.readFileSync(path.join(ROOT, "src", "cms", "sanity-loader.js"), "utf8");

  const sandbox = {
    window: {},
    URL,
    URLSearchParams,
    console
  };
  sandbox.globalThis = sandbox;
  vm.runInNewContext(configCode, sandbox);
  vm.runInNewContext(loaderCode, sandbox);

  const cms = sandbox.window.TITIK_GUGAT_CMS;
  const i18n = sandbox.window.TITIK_GUGAT_I18N;
  const basePortfolio = sandbox.window.TITIK_GUGAT_PORTFOLIO;

  assert.ok(cms && i18n && basePortfolio, "Globals initialized in VM");

  /* sanityImageUrl */
  const optimized = cms.sanityImageUrl(
    { url: "https://cdn.sanity.io/images/xmnvbh1m/production/sample-1200x800.webp" },
    { width: 960, quality: 82 }
  );
  const parsedOpt = new URL(optimized);
  check(
    parsedOpt.searchParams.get("auto") === "format" &&
      parsedOpt.searchParams.get("fit") === "max" &&
      parsedOpt.searchParams.get("w") === "960" &&
      parsedOpt.searchParams.get("q") === "82",
    "Unit: sanityImageUrl appends auto=format, fit=max, w, q to cdn.sanity.io",
    optimized
  );

  check(
    cms.sanityImageUrl("https://example.com/custom.webp", { width: 960 }) ===
      "https://example.com/custom.webp",
    "Unit: sanityImageUrl leaves non-Sanity URLs intact"
  );
  check(
    cms.sanityImageUrl("javascript:alert(1)") === "",
    "Unit: sanityImageUrl rejects javascript: URLs"
  );

  /* hotspotToObjectPosition */
  check(
    cms.hotspotToObjectPosition({ x: 0.44, y: 0.28 }) === "44% 28%" &&
      cms.hotspotToObjectPosition({ x: 1.5, y: -0.2 }) === "100% 0%" &&
      cms.hotspotToObjectPosition(null, "50% 25%") === "50% 25%",
    "Unit: hotspotToObjectPosition clamps and formats coordinates cleanly"
  );

  /* mapSanityToPortfolioConfig with partial Indonesian fields & video fallback */
  const mapped = cms.mapSanityToPortfolioConfig(
    {
      settings: {
        name: "Titik Gugat",
        domain: "titikgugat.my.id",
        email: "studio@titikgugat.my.id",
        loftMenuHeadline: { en: "Live 3D Space", id: "" }
      },
      home: {
        heroHeadlineLines: { en: ["Custom", "Headline", "Here"], id: ["Tajuk", "Utama"] },
        heroSlides: [
          {
            slideId: "slide-01",
            title: { en: "AURORA", id: "" },
            discipline: { en: "Stage", id: "Panggung" },
            caseSlug: "aurora",
            image: null,
            caseCardImage: {
              url: "https://cdn.sanity.io/images/xmnvbh1m/production/aurora-1200x800.webp",
              hotspot: { x: 0.3, y: 0.7 }
            }
          }
        ]
      },
      cases: [
        {
          slug: "aurora",
          title: "AURORA",
          year: "2026",
          featured: true,
          category: { en: "Stage Visual", id: "" },
          tags: { en: ["Stage", "Laser"], id: [] },
          cardImage: {
            url: "https://cdn.sanity.io/images/xmnvbh1m/production/aurora-1200x800.webp"
          },
          cardVideoFileUrl: "https://cdn.sanity.io/files/xmnvbh1m/production/clip.mp4",
          conceptHeading: { en: "Spatial rhythm", id: "" }
        }
      ]
    },
    basePortfolio
  );

  const refsMatchBefore = basePortfolio.cases === basePortfolio.projects;
  i18n.applyCmsPatch(mapped);
  const refsMatchAfter = basePortfolio.cases === basePortfolio.projects;
  const resolvedId = i18n.resolvePortfolio(basePortfolio, "id");
  const auroraId = resolvedId.cases.find((c) => c.slug === "aurora");
  const loftEn = i18n.getLoftStrings("en");
  const loftId = i18n.getLoftStrings("id");

  check(
    refsMatchBefore &&
      refsMatchAfter &&
      resolvedId.brand.email === "studio@titikgugat.my.id" &&
      auroraId &&
      auroraId.category === "Stage Visual" &&
      auroraId.tags.length === 2 &&
      auroraId.conceptHeading === "Spatial rhythm" &&
      auroraId.cardVideo.endsWith("/clip.mp4") &&
      resolvedId.hero.slides[0].src.includes("aurora-1200x800.webp") &&
      resolvedId.hero.slides[0].objectPosition === "30% 70%" &&
      loftEn.menuHeadline === "Live 3D Space" &&
      loftId.menuHeadline === "Live 3D Space" &&
      JSON.stringify(loftEn.monitor.headlineLines) === JSON.stringify(["Custom", "Headline", "Here"]),
    "Unit: applyCmsPatch preserves cases===projects ref, falls back id->en cleanly, maps video & monitor lines"
  );

  /* Phase 1 media slots: videoPlate in images1/images2, wideVideoFileUrl, expertise.previewVideoFileUrl, video-only caseStudy */
  const mediaPayload = cms.mapSanityToPortfolioConfig(
    {
      cases: [
        {
          slug: "aurora",
          title: "AURORA",
          year: "2026",
          featured: true,
          cardImage: { url: "https://cdn.sanity.io/images/xmnvbh1m/production/aurora-card.webp" },
          wideImage: null,
          wideVideoFileUrl: "https://cdn.sanity.io/files/xmnvbh1m/production/aurora-wide.mp4",
          images1: [
            {
              _type: "videoPlate",
              videoFileUrl: "https://cdn.sanity.io/files/xmnvbh1m/production/study-1.mp4",
              poster: {
                url: "https://cdn.sanity.io/images/xmnvbh1m/production/study-poster.webp",
                hotspot: { x: 0.25, y: 0.75 }
              },
              caption: { en: "Motion study", id: "Studi gerak" }
            },
            {
              _type: "image",
              url: "https://cdn.sanity.io/images/xmnvbh1m/production/study-2.webp",
              hotspot: { x: 0.6, y: 0.4 }
            }
          ],
          images2: [
            {
              _type: "videoPlate",
              videoUrl: "https://example.com/seq-1.webm",
              caption: { en: "Sequence clip", id: "" }
            },
            {
              _type: "videoPlate"
            }
          ]
        },
        {
          slug: "nova-video-only",
          title: "NOVA",
          year: "2026",
          featured: true,
          cardImage: null,
          cardVideoFileUrl: "https://cdn.sanity.io/files/xmnvbh1m/production/nova-card.mp4",
          wideImage: {
            url: "https://cdn.sanity.io/images/xmnvbh1m/production/nova-wide.webp",
            hotspot: { x: 0.2, y: 0.8 }
          },
          wideVideoFileUrl: "https://cdn.sanity.io/files/xmnvbh1m/production/nova-wide.mp4"
        }
      ],
      expertise: [
        {
          number: "(01)",
          title: { en: "3D & CGI", id: "Grafika 3D" },
          description: { en: "Lookdev.", id: "Olah material." },
          preview: null,
          previewVideoFileUrl: "https://cdn.sanity.io/files/xmnvbh1m/production/exp-01.mp4"
        },
        {
          number: "(02)",
          title: { en: "Stage Visuals", id: "Visual Panggung" },
          description: { en: "Arenas.", id: "Panggung." },
          preview: {
            url: "https://cdn.sanity.io/images/xmnvbh1m/production/exp-02.webp",
            hotspot: { x: 0.35, y: 0.65 }
          },
          previewVideoUrl: "https://example.com/exp-02.mp4"
        }
      ]
    },
    basePortfolio
  );

  const mappedCases = mediaPayload.portfolioPatch.cases || [];
  const auroraMedia = mappedCases.find((c) => c.slug === "aurora");
  const novaMedia = mappedCases.find((c) => c.slug === "nova-video-only");
  const mappedExp = mediaPayload.portfolioPatch.expertise || [];

  check(
    Boolean(auroraMedia) &&
      auroraMedia.wideImage === "" &&
      auroraMedia.wideVideo === "https://cdn.sanity.io/files/xmnvbh1m/production/aurora-wide.mp4" &&
      Array.isArray(auroraMedia.images1) &&
      auroraMedia.images1.length === 2 &&
      auroraMedia.images1[0].videoUrl === "https://cdn.sanity.io/files/xmnvbh1m/production/study-1.mp4" &&
      auroraMedia.images1[0].src.includes("study-poster.webp") &&
      auroraMedia.images1[0].objectPosition === "25% 75%" &&
      auroraMedia.images1[0].captionEn === "Motion study" &&
      auroraMedia.images1[0].captionId === "Studi gerak" &&
      auroraMedia.images1[1].videoUrl === "" &&
      auroraMedia.images1[1].src.includes("study-2.webp") &&
      auroraMedia.images1[1].objectPosition === "60% 40%" &&
      Array.isArray(auroraMedia.images2) &&
      auroraMedia.images2.length === 1 &&
      auroraMedia.images2[0].src === "" &&
      auroraMedia.images2[0].videoUrl === "https://example.com/seq-1.webm" &&
      auroraMedia.images2[0].captionId === "Sequence clip",
    "Unit: videoPlate inside images1/images2 + wideVideoFileUrl without poster map cleanly",
    JSON.stringify({ auroraMedia })
  );

  check(
    Boolean(novaMedia) &&
      novaMedia.cardMedia === "" &&
      novaMedia.heroMedia === "" &&
      novaMedia.cardVideo === "https://cdn.sanity.io/files/xmnvbh1m/production/nova-card.mp4" &&
      novaMedia.wideImage.includes("nova-wide.webp") &&
      novaMedia.wideVideo === "https://cdn.sanity.io/files/xmnvbh1m/production/nova-wide.mp4" &&
      novaMedia.wideObjectPosition === "20% 80%" &&
      mappedExp.length === 2 &&
      mappedExp[0].preview === "" &&
      mappedExp[0].previewVideo === "https://cdn.sanity.io/files/xmnvbh1m/production/exp-01.mp4" &&
      mappedExp[1].preview.includes("exp-02.webp") &&
      mappedExp[1].previewVideo === "https://example.com/exp-02.mp4" &&
      mappedExp[1].previewPosition === "35% 65%",
    "Unit: video-only caseStudy (no cardImage) & expertise.previewVideoFileUrl map cleanly",
    JSON.stringify({ novaMedia, mappedExp })
  );
}

/* ============================================================================
 * 2. Local Servers + CDP Helpers
 * ============================================================================ */
function parseByteRange(rangeHeader, total) {
  const match = /^bytes=(\d*)-(\d*)$/i.exec(String(rangeHeader || "").trim());
  if (!match) return { invalid: true };
  const startStr = match[1];
  const endStr = match[2];
  let start = 0;
  let end = total - 1;
  if (startStr === "" && endStr !== "") {
    const suffix = parseInt(endStr, 10);
    start = Math.max(0, total - suffix);
    end = total - 1;
  } else {
    start = startStr === "" ? 0 : parseInt(startStr, 10);
    end = endStr === "" ? total - 1 : Math.min(total - 1, parseInt(endStr, 10));
  }
  if (total === 0 || Number.isNaN(start) || Number.isNaN(end) || start < 0 || start >= total || end < start) {
    return { invalid: true };
  }
  return { invalid: false, start, end, chunkSize: end - start + 1 };
}

function sendBufferWithRange(req, res, buf, contentType) {
  const total = buf.length;
  const rangeHeader = req.headers.range;
  if (rangeHeader) {
    const parsed = parseByteRange(rangeHeader, total);
    if (parsed.invalid) {
      res.writeHead(416, {
        "Content-Range": `bytes */${total}`,
        "Accept-Ranges": "bytes",
        "Cache-Control": "no-store"
      });
      res.end();
      return;
    }
    res.writeHead(206, {
      "Content-Type": contentType,
      "Content-Range": `bytes ${parsed.start}-${parsed.end}/${total}`,
      "Accept-Ranges": "bytes",
      "Content-Length": parsed.chunkSize,
      "Cache-Control": "no-store"
    });
    if (req.method === "HEAD") {
      res.end();
      return;
    }
    res.end(buf.subarray(parsed.start, parsed.end + 1));
    return;
  }
  res.writeHead(200, {
    "Content-Type": contentType,
    "Accept-Ranges": "bytes",
    "Content-Length": total,
    "Cache-Control": "no-store"
  });
  if (req.method === "HEAD") {
    res.end();
    return;
  }
  res.end(buf);
}

function startStaticSpaServer(rootDir, preferredPorts = [4173, 4174, 0]) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      try {
        const urlObj = new URL(req.url || "/", "http://127.0.0.1");
        let relPath = decodeURIComponent(urlObj.pathname);
        if (relPath === "/") relPath = "/index.html";
        let filePath = path.resolve(rootDir, "." + relPath);
        if (!filePath.startsWith(path.resolve(rootDir))) {
          res.writeHead(403);
          res.end("Forbidden");
          return;
        }
        if ((!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) && !path.extname(relPath)) {
          filePath = path.join(path.resolve(rootDir), "index.html");
        }
        if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
          res.writeHead(404);
          res.end("Not Found");
          return;
        }
        const ext = path.extname(filePath).toLowerCase();
        const contentType = MIME_TYPES[ext] || "application/octet-stream";
        const total = fs.statSync(filePath).size;
        const rangeHeader = req.headers.range;
        if (rangeHeader) {
          const parsed = parseByteRange(rangeHeader, total);
          if (parsed.invalid) {
            res.writeHead(416, {
              "Content-Range": `bytes */${total}`,
              "Accept-Ranges": "bytes",
              "Cache-Control": "no-store"
            });
            res.end();
            return;
          }
          res.writeHead(206, {
            "Content-Type": contentType,
            "Content-Range": `bytes ${parsed.start}-${parsed.end}/${total}`,
            "Accept-Ranges": "bytes",
            "Content-Length": parsed.chunkSize,
            "Cache-Control": "no-store"
          });
          if (req.method === "HEAD") {
            res.end();
            return;
          }
          fs.createReadStream(filePath, { start: parsed.start, end: parsed.end }).pipe(res);
          return;
        }
        res.writeHead(200, {
          "Content-Type": contentType,
          "Accept-Ranges": "bytes",
          "Content-Length": total,
          "Cache-Control": "no-store"
        });
        if (req.method === "HEAD") {
          res.end();
          return;
        }
        fs.createReadStream(filePath).pipe(res);
      } catch (err) {
        res.writeHead(500);
        res.end(String(err));
      }
    });
    const ports = Array.isArray(preferredPorts) ? preferredPorts.slice() : [0];
    const tryListen = () => {
      const nextPort = ports.length ? ports.shift() : 0;
      server.once("error", (err) => {
        if (err && err.code === "EADDRINUSE" && ports.length > 0) {
          tryListen();
        } else {
          reject(err);
        }
      });
      server.listen(nextPort, "127.0.0.1", () => {
        const addr = server.address();
        resolve({ server, port: addr.port, baseUrl: `http://127.0.0.1:${addr.port}` });
      });
    };
    tryListen();
  });
}

function startMockSanityServer(sampleWebpPath) {
  let mode = "ok";
  const imgBuf = fs.readFileSync(sampleWebpPath);
  const mediaDir = path.join(ROOT, "public", "media");
  const sampleMp4Name = fs.existsSync(mediaDir)
    ? fs.readdirSync(mediaDir).find((f) => f.toLowerCase().endsWith(".mp4"))
    : null;
  const mp4Buf = sampleMp4Name ? fs.readFileSync(path.join(mediaDir, sampleMp4Name)) : null;

  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const urlObj = new URL(req.url || "/", "http://127.0.0.1");
      res.setHeader("Access-Control-Allow-Origin", "*");
      res.setHeader("Access-Control-Allow-Methods", "GET, HEAD, OPTIONS");
      res.setHeader("Access-Control-Allow-Headers", "*");
      res.setHeader("Access-Control-Expose-Headers", "Accept-Ranges, Content-Range, Content-Length");
      if (req.method === "OPTIONS") {
        res.writeHead(204);
        res.end();
        return;
      }
      if (urlObj.pathname.startsWith("/assets/")) {
        if (urlObj.pathname.toLowerCase().endsWith(".mp4")) {
          if (!mp4Buf) {
            res.writeHead(404);
            res.end("No sample mp4 available");
            return;
          }
          sendBufferWithRange(req, res, mp4Buf, "video/mp4");
          return;
        }
        sendBufferWithRange(req, res, imgBuf, "image/webp");
        return;
      }
      if (mode === "503") {
        res.writeHead(503, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: "Simulated outage" }));
        return;
      }
      const origin = `http://127.0.0.1:${server.address().port}`;
      const mkImg = (x = 0.42, y = 0.36) => ({
        url: `${origin}/assets/mock-plate.webp`,
        hotspot: { x, y }
      });
      const result = {
        settings: {
          name: "Titik Gugat",
          domain: "live.titikgugat.my.id",
          email: "cms@titikgugat.my.id",
          foundedYear: "2026",
          creditText: { en: "©2026 Titik Gugat Live CMS.", id: "©2026 Titik Gugat CMS Langsung." },
          socials: [
            { label: "Instagram", href: "https://instagram.com" },
            { label: "Vimeo", href: "https://vimeo.com" }
          ],
          preloaderWords: { en: ["SANITY", "LIVE", "CMS"], id: ["SANITY", "LANGSUNG", "CMS"] },
          preloaderDurationMs: 600,
          loftMenuHeadline: { en: "Sanity Live 3D", id: "3D Langsung Sanity" },
          loftMenuBody: {
            en: "Powered by live Sanity CMS.",
            id: "Ditenagai langsung oleh Sanity CMS."
          },
          loftCity: { en: "Jakarta", id: "Jakarta" }
        },
        home: {
          heroHeadlineLines: { en: ["Sanity", "Powers", "Motion"], id: ["Sanity", "Gerak", "Langsung"] },
          heroLead: {
            en: "Live editorial and 3D direction streamed from Sanity.",
            id: "Arahan visual 3D langsung dari Sanity CMS."
          },
          heroCtaLabel: { en: "Get in touch", id: "Hubungi kami" },
          cornerTags: {
            row1: { en: "MOTION DESIGN", id: "DESAIN GERAK" },
            row2: { en: "STAGE VISUAL", id: "VISUAL PANGGUNG" },
            row3Left: { en: "3D", id: "3D" },
            row3Right: { en: "CGI", id: "SINEMA" }
          },
          heroSlides: Array.from({ length: 8 }, (_, idx) => ({
            slideId: `slide-0${idx + 1}`,
            title: { en: `AURORA ${idx + 1}`, id: `AURORA ${idx + 1}` },
            discipline: { en: "Stage Visual", id: "Visual Panggung" },
            caseSlug: idx === 0 ? "aurora" : "kinetic",
            image: mkImg(0.45, 0.35)
          })),
          visionQuote: {
            en: "Live CMS quote synced seamlessly.",
            id: "Kutipan langsung dari Sanity CMS."
          },
          visionAuthor: "Titik Gugat",
          visionRole: { en: "Founder", id: "Pendiri" },
          visionAvatar: mkImg(0.5, 0.25),
          visionWarpStatement: {
            en: "Interactive WebGL statement updated via Sanity CMS.",
            id: "Pernyataan WebGL interaktif diperbarui dari Sanity CMS."
          },
          homeLabLabel: { en: "THE LAB", id: "RUANG EKSPERIMEN" },
          homeLabHeadingLines: { en: ["Live", "experiments"], id: ["Eksperimen", "langsung"] },
          homeLabBody: { en: "Curated studies.", id: "Rangkaian studi visual." },
          homeLabCtaLabel: { en: "Enter the lab", id: "Masuk ruang eksperimen" },
          homeLabRingImages: [mkImg(), mkImg(), mkImg(), mkImg()]
        },
        cases: [
          {
            slug: "aurora",
            title: "AURORA",
            year: "2026",
            featured: true,
            category: { en: "Stage Visual", id: "Visual Panggung" },
            tags: { en: ["Laser", "Timecode"], id: ["Laser", "Kode Waktu"] },
            industry: { en: ["Concerts"], id: ["Konser"] },
            cardImage: mkImg(0.4, 0.4),
            heroImage: mkImg(0.5, 0.5),
            images1: [mkImg(), mkImg()],
            wideImage: mkImg(),
            images2: [mkImg(), mkImg()],
            headline: { en: "Aurora volumetric stage rig.", id: "Tata panggung volumetrik Aurora." },
            overview: { en: ["Aurora overview paragraph."], id: ["Ringkasan karya Aurora."] },
            challenge: { en: ["Aurora challenge paragraph."], id: ["Tantangan produksi Aurora."] },
            conceptHeading: { en: "Spatial light instrument", id: "" },
            concept: { en: ["Aurora concept paragraph."], id: ["Konsep tata cahaya Aurora."] },
            conceptCaption: { en: "Calibration plate.", id: "Lembar kalibrasi." },
            review: {
              label: { en: "Director's Note", id: "Catatan Sutradara" },
              quote: { en: "Live CMS verified.", id: "Terverifikasi langsung." },
              author: "Titik Gugat",
              role: { en: "Live Show", id: "Pertunjukan" },
              avatar: mkImg(0.5, 0.25)
            }
          },
          {
            slug: "kinetic",
            title: "KINETIC",
            year: "2026",
            featured: true,
            category: { en: "Videos", id: "Film & Video" },
            tags: { en: ["Videos", "24fps"], id: ["Film & Video", "24fps"] },
            industry: { en: ["Culture"], id: ["Budaya"] },
            cardImage: mkImg(),
            heroImage: mkImg(),
            ...(mp4Buf
              ? {
                  images1: [
                    {
                      _type: "videoPlate",
                      videoFileUrl: `${origin}/assets/mock-plate.mp4`,
                      poster: mkImg(),
                      caption: { en: "Mock kinetic plate", id: "Klip kinetic mock" }
                    },
                    mkImg()
                  ]
                }
              : {}),
            headline: { en: "Kinetic headline from Sanity.", id: "Tajuk Kinetic dari Sanity." },
            overview: { en: ["Kinetic overview."], id: ["Ringkasan Kinetic."] },
            challenge: { en: ["Kinetic challenge."], id: ["Tantangan Kinetic."] },
            conceptHeading: { en: "Light cuts", id: "Potongan cahaya" },
            concept: { en: ["Kinetic concept."], id: ["Konsep Kinetic."] }
          }
        ],
        expertise: [
          { number: "(01)", title: { en: "3D & CGI", id: "Grafika 3D" }, description: { en: "Lookdev.", id: "Olah material." }, preview: mkImg() },
          { number: "(02)", title: { en: "Stage Visuals", id: "Visual Panggung" }, description: { en: "Arenas.", id: "Panggung." }, preview: mkImg() }
        ],
        lab: Array.from({ length: 10 }, (_, idx) => ({
          slotId: `image-${idx + 1}`,
          size: idx === 0 || idx === 4 || idx === 7 ? "big" : "cell",
          year: "2026",
          title: { en: `Live Plate ${idx + 1}`, id: `Lembar ${idx + 1}` },
          tag: { en: "Sanity R&D", id: "Riset Sanity" },
          caption: { en: `Caption ${idx + 1}`, id: `Takarir ${idx + 1}` },
          image: mkImg()
        }))
      };
      res.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
      res.end(JSON.stringify({ ms: 4, query: "mock", result }));
    });
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      resolve({
        server,
        port: addr.port,
        baseUrl: `http://127.0.0.1:${addr.port}`,
        setMode(next) { mode = next; }
      });
    });
  });
}

function launchChrome() {
  if (!fs.existsSync(CHROME_PATH)) throw new Error(`Chrome not found: ${CHROME_PATH}`);
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "tg-cms-chrome-"));
  const proc = spawn(
    CHROME_PATH,
    [
      "--headless=new",
      "--remote-debugging-port=0",
      "--disable-gpu-sandbox",
      "--enable-webgl",
      "--use-gl=angle",
      "--use-angle=swiftshader",
      "--enable-unsafe-swiftshader",
      "--no-first-run",
      "--no-default-browser-check",
      "--disable-background-timer-throttling",
      "--window-size=1440,900",
      `--user-data-dir=${userDataDir}`,
      "about:blank"
    ],
    { stdio: ["ignore", "pipe", "pipe"] }
  );

  const ready = new Promise((resolve, reject) => {
    let stderr = "";
    const timer = setTimeout(() => reject(new Error(`Chrome startup timeout: ${stderr}`)), 20000);
    proc.stderr.on("data", (c) => {
      stderr += c.toString("utf8");
      const m = stderr.match(/DevTools listening on (ws:\/\/127\.0\.0\.1:(\d+)\/[^\s]+)/);
      if (m) {
        clearTimeout(timer);
        resolve({ port: Number(m[2]), wsUrl: m[1] });
      }
    });
    proc.on("error", (e) => { clearTimeout(timer); reject(e); });
  });

  async function cleanup() {
    try { if (!proc.killed) { proc.kill("SIGTERM"); await sleep(250); } } catch {}
    if (proc.exitCode === null && process.platform === "win32") {
      try { execFileSync("taskkill", ["/PID", String(proc.pid), "/T", "/F"], { stdio: "ignore" }); } catch {}
    }
    for (let i = 0; i < 6; i++) {
      try { fs.rmSync(userDataDir, { recursive: true, force: true }); break; } catch { await sleep(200); }
    }
  }
  return { ready, cleanup };
}

class CDP {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.id = 1;
    this.pending = new Map();
    this.listeners = new Map();
  }
  connect() {
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(this.wsUrl);
      this.ws = ws;
      ws.addEventListener("open", () => resolve());
      ws.addEventListener("error", (e) => reject(new Error(e.message || "WS error")));
      ws.addEventListener("message", (ev) => {
        const msg = JSON.parse(typeof ev.data === "string" ? ev.data : ev.data.toString("utf8"));
        if (msg.id) {
          const p = this.pending.get(msg.id);
          if (p) {
            this.pending.delete(msg.id);
            msg.error ? p.reject(new Error(msg.error.message)) : p.resolve(msg.result);
          }
        } else if (msg.method && this.listeners.has(msg.method)) {
          for (const fn of this.listeners.get(msg.method)) fn(msg.params || {});
        }
      });
    });
  }
  send(method, params = {}) {
    const id = this.id++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  on(method, fn) {
    if (!this.listeners.has(method)) this.listeners.set(method, new Set());
    this.listeners.get(method).add(fn);
  }
  async evalJS(expression) {
    const res = await this.send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (res.exceptionDetails) {
      throw new Error(res.exceptionDetails.exception?.description || res.exceptionDetails.text || "Eval error");
    }
    return res.result ? res.result.value : undefined;
  }
  async waitFor(expression, timeout = 30000) {
    const start = Date.now();
    while (Date.now() - start < timeout) {
      try {
        const v = await this.evalJS(expression);
        if (v) return v;
      } catch {}
      await sleep(60);
    }
    throw new Error(`Timeout waiting for: ${expression}`);
  }
  async close() {
    try { if (this.ws && this.ws.readyState <= WebSocket.OPEN) { this.ws.close(); await sleep(80); } } catch {}
  }
}

async function main() {
  console.log("=== Titik Gugat Sanity CMS Live E2E & Unit Suite ===");
  runUnitTests();

  const spa = await startStaticSpaServer(DIST_DIR);
  const mockSanity = await startMockSanityServer(path.join(ROOT, "public", "media", "case-04-stage.webp"));
  const chrome = launchChrome();
  let cdp = null;

  try {
    const { port: cdpPort } = await chrome.ready;
    const targets = await (await fetch(`http://127.0.0.1:${cdpPort}/json/list`)).json();
    const target = targets.find((t) => t.type === "page");
    cdp = new CDP(target.webSocketDebuggerUrl);
    await cdp.connect();
    await cdp.send("Page.enable");
    await cdp.send("Runtime.enable");
    await cdp.send("Network.enable");

    const logs = { consoleErrors: [], exceptions: [], local404: [], reqUrls: new Map() };
    const resetLogs = () => {
      logs.consoleErrors = [];
      logs.exceptions = [];
      logs.local404 = [];
      logs.reqUrls.clear();
    };
    cdp.on("Runtime.consoleAPICalled", (e) => {
      if (e.type === "error") logs.consoleErrors.push((e.args || []).map((a) => a.value ?? a.description ?? "").join(" "));
    });
    cdp.on("Runtime.exceptionThrown", (e) => {
      logs.exceptions.push(e.exceptionDetails?.exception?.description || e.exceptionDetails?.text || "exception");
    });
    cdp.on("Network.requestWillBeSent", (e) => logs.reqUrls.set(e.requestId, e.request?.url || ""));
    cdp.on("Network.responseReceived", (e) => {
      if (e.response?.status >= 400 && e.response?.url?.startsWith(spa.baseUrl)) {
        logs.local404.push(`${e.response.status} :: ${e.response.url}`);
      }
    });

    const goto = async (url) => {
      resetLogs();
      await cdp.send("Page.navigate", { url });
      await sleep(250);
    };

    /* E2E 1: Mock Sanity Server + Cross-origin WebGL Ribbon + Bilingual Live Override */
    console.log("\n--- E2E 1: Mock Sanity CDN + Cross-Origin WebGL + EN/ID ---");
    const mockScript = await cdp.send("Page.addScriptToEvaluateOnNewDocument", {
      source: `window.TITIK_GUGAT_SANITY = { projectId: "xmnvbh1m", dataset: "production", apiBaseUrl: "${mockSanity.baseUrl}", timeoutMs: 2500 }; try { localStorage.removeItem("tg_sanity_cache_v1"); localStorage.removeItem("tg_lang"); } catch (e) {}`
    });
    await goto(`${spa.baseUrl}/`);
    await cdp.waitFor(`Boolean(window.__loft && document.getElementById('load')?.classList.contains('off') && window.__loft.S?.mode === 'menu')`);
    await sleep(300);

    const mockMenu = await cdp.evalJS(`({
      cms: window.__loft.getCmsStatus(),
      headline: document.querySelector('#menu .m-headline')?.textContent?.trim() || '',
      email: document.querySelector('#phoneModal .prow a')?.textContent?.trim() || ''
    })`);
    check(
      mockMenu.cms?.source === "sanity" &&
        mockMenu.headline === "Sanity Live 3D" &&
        mockMenu.email === "cms@titikgugat.my.id",
      "E2E-1: 3D #menu and payphone reflect live mock Sanity override",
      JSON.stringify(mockMenu)
    );

    await cdp.evalJS(`document.getElementById('mPort').click()`);
    await cdp.waitFor(`window.__loft.S.mode === 'portfolio' && document.getElementById('site')?.classList.contains('on') && document.getElementById('sfPreloader')?.classList.contains('is-done')`, 60000);
    await sleep(350);

    const mockHome = await cdp.evalJS(`({
      pathname: location.pathname,
      hero: document.querySelector('#sfMain .sf-hero-heading')?.textContent?.replace(/\\s+/g, ' ').trim() || '',
      ribbonTex: window.__loft.portfolio.getHeroRibbonController()?.getState?.()?.loadedTextures || 0,
      firstSlideSrc: (window.TITIK_GUGAT_PORTFOLIO.hero.slides[0] || {}).src || ''
    })`);
    check(
      mockHome.pathname === "/portfolio" &&
        mockHome.hero === "Sanity Powers Motion" &&
        mockHome.ribbonTex >= 1 &&
        mockHome.firstSlideSrc.startsWith(mockSanity.baseUrl),
      "E2E-1: Portfolio Home pushes /portfolio, mounts cross-origin WebGL ribbon textures cleanly",
      JSON.stringify(mockHome)
    );

    /* Switch language to ID and check partial ID fallback on AURORA */
    await cdp.evalJS(`window.__loft.setLang('id')`);
    await sleep(260);
    await cdp.evalJS(`window.__loft.portfolio.navigate('/work/aurora', true)`);
    await cdp.waitFor(`window.__loft.portfolio.getRoute() === '/work/aurora'`);
    await cdp.evalJS(`Array.from(document.querySelectorAll('#site img')).forEach((img) => { img.loading = 'eager'; })`);
    await cdp.waitFor(`Array.from(document.querySelectorAll('#site img')).every((img) => img.complete && img.naturalWidth > 0)`, 12000);
    const mockAurora = await cdp.evalJS(`({
      pathname: location.pathname,
      title: document.querySelector('#sfMain .sf-cd-title')?.textContent?.trim() || '',
      conceptHeading: document.querySelector('#sfMain .sf-cd-concept-heading')?.textContent?.trim() || '',
      headline: document.querySelector('#sfMain .sf-cd-headline')?.textContent?.trim() || '',
      brokenImgs: Array.from(document.querySelectorAll('#site img')).filter((i) => !i.complete || i.naturalWidth === 0).length
    })`);
    check(
      mockAurora.pathname === "/work/aurora" &&
        mockAurora.title === "AURORA" &&
        mockAurora.headline === "Tata panggung volumetrik Aurora." &&
        mockAurora.conceptHeading === "Spatial light instrument" &&
        mockAurora.brokenImgs === 0,
      "E2E-1: /work/aurora decodes cross-origin images and falls back partial ID fields to EN cleanly",
      JSON.stringify(mockAurora)
    );
    check(
      logs.consoleErrors.length === 0 && logs.exceptions.length === 0 && logs.local404.length === 0,
      "E2E-1: Zero console, WebGL/CORS, or 404 errors during live mock Sanity flow",
      JSON.stringify(logs)
    );

    /* E2E 2: Direct Deep-Link /work/aurora + Browser Back/Forward + Back to 3D Room */
    console.log("\n--- E2E 2: Deep-Link /work/aurora + Popstate History ---");
    await goto(`${spa.baseUrl}/work/aurora`);
    await cdp.waitFor(`window.__loft && window.__loft.S?.mode === 'portfolio' && document.getElementById('load')?.classList.contains('off') && window.__loft.portfolio?.getRoute() === '/work/aurora'`);
    await sleep(250);
    const deepState = await cdp.evalJS(`({
      pathname: location.pathname,
      siteOn: document.getElementById('site')?.classList.contains('on'),
      preloaderDone: document.getElementById('sfPreloader')?.classList.contains('is-done'),
      h1: document.querySelector('#sfMain .sf-cd-title')?.textContent?.trim() || '',
      faviconOk: Boolean(document.querySelector('link[href="/favicon.png"]'))
    })`);
    check(
      deepState.pathname === "/work/aurora" &&
        deepState.siteOn &&
        deepState.preloaderDone &&
        deepState.h1 === "AURORA" &&
        deepState.faviconOk &&
        logs.local404.length === 0,
      "E2E-2: Direct load on /work/aurora bypasses #menu/preloader and loads all root assets without 404",
      JSON.stringify({ deepState, local404: logs.local404 })
    );

    await cdp.evalJS(`window.__loft.portfolio.navigate('/lab', true)`);
    await cdp.waitFor(`window.__loft.portfolio.getRoute() === '/lab'`);
    await sleep(200);
    const labPath = await cdp.evalJS(`location.pathname`);
    await cdp.evalJS(`window.history.back()`);
    await cdp.waitFor(`(() => {
      const c = document.getElementById('sfCurtain');
      const idle = !c || (!c.classList.contains('is-covering') && !c.classList.contains('is-revealing'));
      return window.__loft.portfolio.getRoute() === '/work/aurora' && idle;
    })()`, 15000);
    await cdp.evalJS(`(() => { const s = document.getElementById('site'); if (s) s.scrollTop = 0; return true; })()`);
    await sleep(160);
    const backPath = await cdp.evalJS(`location.pathname`);
    await cdp.evalJS(`document.getElementById('sfBackRoom').click()`);
    try {
      await cdp.waitFor(`window.__loft.S.mode === 'walk' && location.pathname === '/'`, 60000);
    } catch (waitErr) {
      const diag = await cdp.evalJS(`({ mode: window.__loft?.S?.mode, pathname: location.pathname, siteOn: Boolean(document.getElementById('site')?.classList.contains('on')) })`).catch(() => ({}));
      throw new Error(`${waitErr.message} | diag=${JSON.stringify(diag)}`);
    }
    check(
      labPath === "/lab" && backPath === "/work/aurora",
      "E2E-2: history.back() returns /lab -> /work/aurora and 3D Room CTA returns cleanly to '/' walk mode",
      JSON.stringify({ labPath, backPath })
    );

    /* E2E 3: Simulated Sanity 503 Outage -> Graceful Fallback */
    console.log("\n--- E2E 3: Simulated Sanity 503 Fallback ---");
    mockSanity.setMode("503");
    await goto(`${spa.baseUrl}/`);
    await cdp.waitFor(`Boolean(window.__loft && document.getElementById('load')?.classList.contains('off') && window.__loft.S?.mode === 'menu')`);
    await sleep(250);
    const fallbackState = await cdp.evalJS(`({
      cms: window.__loft.getCmsStatus(),
      headline: document.querySelector('#menu .m-headline')?.textContent?.trim() || '',
      firstSlug: window.TITIK_GUGAT_PORTFOLIO.cases[0]?.slug || ''
    })`);
    check(
      fallbackState.cms?.source === "fallback" &&
        fallbackState.headline === "Interactive 3D" &&
        fallbackState.firstSlug === "kinetic" &&
        logs.exceptions.length === 0,
      "E2E-3: Sanity HTTP 503 falls back silently to bundled portfolio-config.js with zero exceptions",
      JSON.stringify(fallbackState)
    );

    /* E2E 4: Real Live Sanity CDN (xmnvbh1m.apicdn.sanity.io) */
    console.log("\n--- E2E 4: Live Production Sanity CDN (xmnvbh1m) ---");
    await cdp.send("Page.removeScriptToEvaluateOnNewDocument", { identifier: mockScript.identifier });
    await goto(`${spa.baseUrl}/`);
    await cdp.waitFor(`Boolean(window.__loft && document.getElementById('load')?.classList.contains('off') && window.__loft.S?.mode === 'menu')`);
    await cdp.evalJS(`(() => { try { localStorage.removeItem('tg_sanity_cache_v1'); } catch (e) {} return window.TITIK_GUGAT_CMS.refresh(); })()`);
    await cdp.waitFor(`window.TITIK_GUGAT_CMS?.getStatus()?.source === 'sanity'`, 15000);
    await cdp.evalJS(`document.getElementById('mPort').click()`);
    await cdp.waitFor(`window.__loft.S.mode === 'portfolio' && document.getElementById('sfPreloader')?.classList.contains('is-done')`, 60000);
    await cdp.evalJS(`(async () => {
      const site = document.getElementById('site');
      if (!site) return;
      const orig = site.scrollTop;
      const maxScroll = Math.max(0, site.scrollHeight - site.clientHeight);
      const step = Math.max(360, Math.floor(site.clientHeight * 0.8));
      for (let y = 0; y <= maxScroll; y += step) {
        site.scrollTop = y;
        await new Promise((r) => setTimeout(r, 110));
      }
      site.scrollTop = maxScroll;
      await new Promise((r) => setTimeout(r, 160));
      for (const img of Array.from(document.querySelectorAll('#site img'))) {
        img.loading = 'eager';
        if (!img.complete || img.naturalWidth === 0) {
          img.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
          await new Promise((r) => setTimeout(r, 140));
        }
      }
      site.scrollTop = orig;
    })()`);
    await cdp.waitFor(`Array.from(document.querySelectorAll('#site img')).every((img) => img.complete && img.naturalWidth > 0)`, 30000);
    const liveSanity = await cdp.evalJS(`(() => {
      const imgs = Array.from(document.querySelectorAll('#site img'));
      const cdnImgs = imgs.filter((i) => (i.src || '').includes('cdn.sanity.io'));
      return {
        source: window.TITIK_GUGAT_CMS.getStatus().source,
        hero: document.querySelector('#sfMain .sf-hero-heading')?.textContent?.replace(/\\s+/g, ' ').trim() || '',
        ribbonTex: window.__loft.portfolio.getHeroRibbonController()?.getState?.()?.loadedTextures || 0,
        cdnCount: cdnImgs.length,
        cdnBroken: cdnImgs.filter((i) => !i.complete || i.naturalWidth === 0).length,
        webgl: window.__loft.portfolio.getActiveWebGLCount()
      };
    })()`);
    check(
      liveSanity.source === "sanity" &&
        liveSanity.hero === "Where ideas take shape" &&
        liveSanity.ribbonTex >= 1 &&
        liveSanity.cdnCount >= 3 &&
        liveSanity.cdnBroken === 0 &&
        liveSanity.webgl <= 2 &&
        logs.consoleErrors.length === 0 &&
        logs.exceptions.length === 0,
      "E2E-4: Live https://xmnvbh1m.apicdn.sanity.io hydrates Home, WebGL Ribbon & cdn.sanity.io images with zero errors",
      JSON.stringify({ liveSanity, consoleErrors: logs.consoleErrors, exceptions: logs.exceptions })
    );

    const clickPoint = async (x, y) => {
      const rx = Math.round(x);
      const ry = Math.round(y);
      await cdp.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: rx, y: ry });
      await cdp.send("Input.dispatchMouseEvent", { type: "mousePressed", x: rx, y: ry, button: "left", clickCount: 1 });
      await cdp.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: rx, y: ry, button: "left", clickCount: 1 });
    };

    /* Live /work/kinetic video playback + Lightbox <video controls> click guard */
    await cdp.evalJS(`window.__loft.portfolio.navigate('/work/kinetic', true)`);
    await cdp.waitFor(`window.__loft.portfolio.getRoute() === '/work/kinetic'`, 15000);
    await sleep(300);
    const kineticVideoCount = await cdp.evalJS(`document.querySelectorAll('#sfMain .sf-case-detail video').length`);
    for (let vi = 0; vi < kineticVideoCount; vi++) {
      try {
        await cdp.waitFor(
          `(() => {
            const v = document.querySelectorAll('#sfMain .sf-case-detail video')[${vi}];
            return Boolean(v && v.error === null && v.readyState >= 1 && v.videoWidth > 0);
          })()`,
          8000
        );
      } catch {
        /* handled below by diagnostic check */
      }
    }
    const liveKinetic = await cdp.evalJS(`(() => {
      const videos = Array.from(document.querySelectorAll('#sfMain .sf-case-detail video'));
      const readyVideos = videos.filter((v) => v.error === null && v.readyState >= 1 && v.videoWidth > 0).length;
      const brokenVideos = videos.filter((v) => v.error !== null).length;
      return {
        route: window.__loft.portfolio.getRoute(),
        videoCount: videos.length,
        readyVideos,
        brokenVideos,
        details: videos.map((v) => ({
          src: (v.getAttribute('src') || '').slice(0, 96),
          readyState: v.readyState,
          videoWidth: v.videoWidth,
          error: v.error ? v.error.code : 0
        }))
      };
    })()`);
    check(
      liveKinetic.route === "/work/kinetic" &&
        liveKinetic.videoCount >= 1 &&
        liveKinetic.readyVideos === liveKinetic.videoCount &&
        liveKinetic.brokenVideos === 0,
      "E2E-4: Live /work/kinetic plays all Sanity <video> elements with metadata & frames decoded",
      JSON.stringify(liveKinetic)
    );

    await cdp.evalJS(`(() => {
      const btn = Array.from(document.querySelectorAll('#sfMain .sf-case-detail .sf-zoom-plate[data-sf-case-plate]')).find((b) => Boolean(b.querySelector('video')));
      if (btn) btn.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
      return Boolean(btn);
    })()`);
    await sleep(160);
    const kineticVideoPlate = await cdp.evalJS(`(() => {
      const btn = Array.from(document.querySelectorAll('#sfMain .sf-case-detail .sf-zoom-plate[data-sf-case-plate]')).find((b) => Boolean(b.querySelector('video')));
      if (!btn) return null;
      const r = btn.getBoundingClientRect();
      return { plateIdx: btn.getAttribute('data-sf-case-plate'), x: r.left + r.width / 2, y: r.top + r.height / 2 };
    })()`);
    if (kineticVideoPlate) {
      await clickPoint(kineticVideoPlate.x, kineticVideoPlate.y);
      await cdp.waitFor(
        `(() => {
          const lb = document.getElementById('sfLightbox');
          const v = document.querySelector('#sfLbStage video[controls]');
          if (!lb || !lb.classList.contains('is-open') || lb.inert || !v) return false;
          const r = v.getBoundingClientRect();
          return v.error === null && v.readyState >= 1 && r.width > 120 && r.height > 80;
        })()`,
        10000
      );
      await sleep(300);
      const lbVideoInfo = await cdp.evalJS(`(() => {
        const v = document.querySelector('#sfLbStage video');
        const r = v ? v.getBoundingClientRect() : null;
        const cx = r ? r.left + r.width * 0.5 : 0;
        const cy = r ? r.top + r.height * 0.5 : 0;
        const hit = r && r.width > 0 && r.height > 0 ? document.elementFromPoint(cx, cy) : null;
        return {
          controls: Boolean(v && v.controls),
          preload: v ? v.getAttribute('preload') : '',
          readyState: v ? v.readyState : -1,
          hasError: Boolean(v && v.error !== null),
          width: r ? Math.round(r.width) : 0,
          height: r ? Math.round(r.height) : 0,
          hitIsVideo: Boolean(v && hit && (hit === v || v.contains(hit))),
          x: cx,
          y: cy
        };
      })()`);
      await clickPoint(lbVideoInfo.x, lbVideoInfo.y);
      await sleep(250);
      const stillOpenAfterVideoClick = await cdp.evalJS(`Boolean(document.getElementById('sfLightbox')?.classList.contains('is-open'))`);
      await clickPoint(10, 10);
      await sleep(300);
      const closedAfterBackdropClick = await cdp.evalJS(`({
        open: Boolean(document.getElementById('sfLightbox')?.classList.contains('is-open')),
        inert: Boolean(document.getElementById('sfLightbox')?.inert)
      })`);
      check(
        lbVideoInfo.controls &&
          lbVideoInfo.preload === "auto" &&
          !lbVideoInfo.hasError &&
          lbVideoInfo.readyState >= 1 &&
          lbVideoInfo.width > 120 &&
          lbVideoInfo.height > 80 &&
          lbVideoInfo.hitIsVideo &&
          stillOpenAfterVideoClick &&
          !closedAfterBackdropClick.open &&
          closedAfterBackdropClick.inert,
        "E2E-4: Lightbox renders <video controls preload=\"auto\">, keeps modal open when clicking video, and closes on backdrop click",
        JSON.stringify({ lbVideoInfo, stillOpenAfterVideoClick, closedAfterBackdropClick })
      );
    } else {
      check(
        false,
        "E2E-4: Lightbox renders <video controls preload=\"auto\">, keeps modal open when clicking video, and closes on backdrop click",
        "No zoom-plate <video> found on live /work/kinetic"
      );
    }

    /* Live /work/monolith pure images check */
    await cdp.evalJS(`window.__loft.portfolio.navigate('/work/monolith', true)`);
    await cdp.waitFor(`window.__loft.portfolio.getRoute() === '/work/monolith'`, 15000);
    await cdp.evalJS(`(async () => {
      const site = document.getElementById('site');
      if (!site) return;
      const orig = site.scrollTop;
      const maxScroll = Math.max(0, site.scrollHeight - site.clientHeight);
      const step = Math.max(360, Math.floor(site.clientHeight * 0.8));
      for (let y = 0; y <= maxScroll; y += step) {
        site.scrollTop = y;
        await new Promise((r) => setTimeout(r, 90));
      }
      for (const img of Array.from(document.querySelectorAll('#sfMain .sf-case-detail img'))) {
        img.loading = 'eager';
      }
      site.scrollTop = orig;
    })()`);
    try {
      await cdp.waitFor(`Array.from(document.querySelectorAll('#sfMain .sf-case-detail img')).every((img) => img.complete && img.naturalWidth > 0)`, 15000);
    } catch {
      /* reported below */
    }
    const liveMonolith = await cdp.evalJS(`(() => {
      const imgs = Array.from(document.querySelectorAll('#sfMain .sf-case-detail img'));
      const vids = Array.from(document.querySelectorAll('#sfMain .sf-case-detail video'));
      return {
        route: window.__loft.portfolio.getRoute(),
        videoCount: vids.length,
        imgCount: imgs.length,
        brokenImgs: imgs.filter((i) => !i.complete || i.naturalWidth === 0).length
      };
    })()`);
    check(
      liveMonolith.route === "/work/monolith" &&
        liveMonolith.videoCount === 0 &&
        liveMonolith.imgCount >= 4 &&
        liveMonolith.brokenImgs === 0 &&
        logs.consoleErrors.length === 0 &&
        logs.exceptions.length === 0 &&
        logs.local404.length === 0,
      "E2E-4: Live /work/monolith renders pure images with zero videos and zero errors",
      JSON.stringify({ liveMonolith, logs })
    );
  } finally {
    if (cdp) await cdp.close();
    await chrome.cleanup();
    await new Promise((r) => spa.server.close(r));
    await new Promise((r) => mockSanity.server.close(r));
  }

  const passed = results.filter((r) => r.passed).length;
  const failed = results.filter((r) => !r.passed).length;
  console.log(`\n=== CMS QA SUMMARY: ${passed} passed, ${failed} failed (total ${results.length}) ===`);
  if (failed > 0) process.exitCode = 1;
}

main().catch((err) => {
  console.error("Fatal CMS test error:", err);
  process.exit(1);
});
