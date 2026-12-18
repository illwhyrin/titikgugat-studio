/**
 * Titik Gugat - v4 1:1 State Form Headless Chrome E2E, Motion, CMS & Visual QA Suite
 * Zero-dependency Node 22+ ESM test runner using native WebSocket & fetch over CDP.
 *
 * Verifies BOTH:
 *   A. Production HTTP dist/index.html at 1440x900:
 *      - 3D Loft boot, Preloader (0% -> 100%) + lift, WebGL pause while #site is open
 *      - Zero console.error, zero pageerror, zero failed HTTP/media requests
 *      - 100% img.complete && img.naturalWidth > 0, zero horizontal overflow across all 5 active routes
 *      - Sticky First Screen with verbatim State Form withCoverUnder scroll blur/dim/scale behind Our vision
 *        (y=0 crisp, y=450 blur > 5px + brightness < 0.85 + scale < 0.98, y > 2.5*h visibility: hidden, y=0 reset)
 *      - 15-slide 3D Curved Ribbon + Hero Ribbon slide click -> /work/:slug
 *      - Studio route completely removed (zero Studio links in header/dropdown/drawer/footer; /studio falls back to /)
 *      - Tuck-Away Header (ScrollLogo collapse -> TG + hitbox <= 80px + compact white Menu =),
 *        Compact top-right Desktop Dropdown (#sfDesktopMenu, NOT fullscreen #sfDrawer), outside click & Escape close
 *      - Case Stage has NO .sf-case-dots, double-tick wheel entry stays cleanly on Slide 1 (activeIdx === 0),
 *        and 8-slat Venetian blinds animates cleanly on /, /work, /work/:slug
 *      - Home Selected Work "See All" CTA -> /work via #262626 PageCurtain landing at scrollTop === 0
 *      - WebGL2 WarpLogo on / (Our vision), active count <= 2, 0 after close()
 *      - Dynamic CMS Single-Source Auto-Propagation (push temporary 6th case -> /work, /work/:slug, Explore more)
 *      - Pinned Expertise Center-Wheel (centered "EXPERTISE" label, 5:4 preview aspect, .sf-exp-line transform, 6 items)
 *      - Home THE LAB corridor mode with fading center void behind "Made out of curiosity" / "Enter the lab"
 *      - Footer has clean 3-row State Form layout with ZERO #sfBackTop, ZERO 3D Room, and ZERO Room: controls
 *      - Lab (/lab): 4-row asymmetric checkerboard (10 plates + empty cells), pure photo-only Lightbox with 0px scroll jump
 *      - Contact (/contact): sticky rail + regular direct Contact Info (ZERO <form>, ZERO <input>, ZERO <textarea>,
 *        ZERO #sfSuccessModal), literal-@ mailto:, Send an email CTA, Copy email button ("Copied"), disciplines & channels
 *      - Escape priority tiers, Back to 3D Room WebGL resume, Payphone #pBrief -> /contact,
 *        openPC(false) 3D monitor State Form First Screen preview -> portfolio
 *   B. Responsive checks on dist/index.html at 810x1024 (Tablet) & 390x844 (Mobile):
 *      - Zero horizontal overflow, 100% image decode, WebGL count <= 2 across all 5 active routes
 *      - Mobile 390x844: y=0 shows stacked nav (Work/Lab/Contact, zero Studio); scrolled collapses TG >= 16px tall +
 *        Menu = <= 30px tall; First Screen blurs behind Our vision on scroll; tapping Menu = opens fullscreen dark
 *        #sfDrawer (3 links, dashed divider, Get in touch, email, vertical socials)
 *   D. Native Indonesian + live EN/ID switcher across 3D room, portfolio, mobile and standalone
 *   C. Standalone file:// Downloads/titik_gugat_titikgugat_my_id.html at 1440x900:
 *      - Clean boot, Preloader, inline data:image/webp;base64 decode across all 5 active routes,
 *        zero overflow, Blinds & WebGL2 checks, WebGL pause & resume on Back to 3D Room
 */

import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import http from "node:http";
import { spawn, execFileSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");
const DIST_DIR = path.join(ROOT, "dist");

const CHROME_PATH =
  process.env.CHROME_PATH ||
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";

const STANDALONE_HTML =
  process.env.STANDALONE_HTML ||
  path.join(os.homedir(), "Downloads", "titik_gugat_titikgugat_my_id.html");

const SCREENSHOT_DIR =
  process.env.QA_SCREENSHOT_DIR || path.join(ROOT, ".qa-screenshots-v2");

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".json": "application/json; charset=utf-8",
  ".woff2": "font/woff2",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mov": "video/quicktime"
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ============================================================================
 * Assertion Tracker
 * ============================================================================ */

const results = [];
const capturedShots = [];

function record(passed, name, detail = "") {
  results.push({ passed, name, detail });
  const tag = passed ? "[PASS]" : "[FAIL]";
  const suffix = detail ? ` - ${detail}` : "";
  console.log(`${tag} ${name}${suffix}`);
}

function check(cond, name, detail = "") {
  record(Boolean(cond), name, detail);
  return Boolean(cond);
}

function must(cond, name, detail = "") {
  record(Boolean(cond), name, detail);
  if (!cond) {
    throw new Error(`Fatal assertion failed: ${name}${detail ? ` (${detail})` : ""}`);
  }
}

/* ============================================================================
 * Local HTTP Static Server for dist/
 * ============================================================================ */

function startStaticServer(rootDir) {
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
          const match = /^bytes=(\d*)-(\d*)$/i.exec(String(rangeHeader).trim());
          if (!match) {
            res.writeHead(416, {
              "Content-Range": `bytes */${total}`,
              "Accept-Ranges": "bytes",
              "Cache-Control": "no-store"
            });
            res.end();
            return;
          }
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
            res.writeHead(416, {
              "Content-Range": `bytes */${total}`,
              "Accept-Ranges": "bytes",
              "Cache-Control": "no-store"
            });
            res.end();
            return;
          }
          const chunkSize = end - start + 1;
          res.writeHead(206, {
            "Content-Type": contentType,
            "Content-Range": `bytes ${start}-${end}/${total}`,
            "Accept-Ranges": "bytes",
            "Content-Length": chunkSize,
            "Cache-Control": "no-store"
          });
          if (req.method === "HEAD") {
            res.end();
            return;
          }
          fs.createReadStream(filePath, { start, end }).pipe(res);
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
    const ports = [4173, 4174, 0];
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

/* ============================================================================
 * Headless Chrome Launcher & Minimal Native CDP Client
 * ============================================================================ */

function launchChrome() {
  if (!fs.existsSync(CHROME_PATH)) {
    throw new Error(`Chrome binary not found at: ${CHROME_PATH}`);
  }
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "tg-qa-chrome-"));
  const args = [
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
    "--disable-backgrounding-occluded-windows",
    "--disable-renderer-backgrounding",
    "--window-size=1440,900",
    `--user-data-dir=${userDataDir}`,
    "about:blank"
  ];

  const proc = spawn(CHROME_PATH, args, { stdio: ["ignore", "pipe", "pipe"] });

  const ready = new Promise((resolve, reject) => {
    let stderrBuf = "";
    const timer = setTimeout(() => {
      reject(new Error(`Timed out waiting for Chrome DevTools URL. stderr:\n${stderrBuf}`));
    }, 20000);

    proc.stderr.on("data", (chunk) => {
      const text = chunk.toString("utf8");
      stderrBuf += text;
      const m = stderrBuf.match(/DevTools listening on (ws:\/\/127\.0\.0\.1:(\d+)\/[^\s]+)/);
      if (m) {
        clearTimeout(timer);
        resolve({ browserWsUrl: m[1], port: Number(m[2]) });
      }
    });

    proc.on("error", (err) => {
      clearTimeout(timer);
      reject(err);
    });

    proc.on("exit", (code) => {
      clearTimeout(timer);
      reject(new Error(`Chrome exited prematurely with code ${code}. stderr:\n${stderrBuf}`));
    });
  });

  async function cleanup() {
    try {
      if (!proc.killed) {
        proc.kill("SIGTERM");
        await sleep(300);
      }
    } catch {
      /* ignore */
    }
    if (proc.exitCode === null && process.platform === "win32") {
      try {
        execFileSync("taskkill", ["/PID", String(proc.pid), "/T", "/F"], { stdio: "ignore" });
      } catch {
        /* process already exited */
      }
    }
    for (let i = 0; i < 8; i++) {
      try {
        fs.rmSync(userDataDir, { recursive: true, force: true });
        break;
      } catch {
        await sleep(200);
      }
    }
  }

  return { proc, ready, userDataDir, cleanup };
}

class CDPClient {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.ws = null;
    this.nextId = 1;
    this.pending = new Map();
    this.listeners = new Map();
  }

  connect() {
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(this.wsUrl);
      this.ws = ws;
      ws.addEventListener("open", () => resolve());
      ws.addEventListener("error", (ev) => reject(new Error(`CDP WebSocket error: ${ev.message || "unknown"}`)));
      ws.addEventListener("close", () => {
        for (const [, p] of this.pending) {
          p.reject(new Error("CDP WebSocket closed"));
        }
        this.pending.clear();
      });
      ws.addEventListener("message", (ev) => {
        const msg = JSON.parse(typeof ev.data === "string" ? ev.data : ev.data.toString("utf8"));
        if (msg.id) {
          const entry = this.pending.get(msg.id);
          if (entry) {
            this.pending.delete(msg.id);
            if (msg.error) {
              entry.reject(new Error(`CDP ${entry.method} failed: ${msg.error.message} (${msg.error.code})`));
            } else {
              entry.resolve(msg.result);
            }
          }
        } else if (msg.method) {
          const fns = this.listeners.get(msg.method);
          if (fns) {
            for (const fn of fns) fn(msg.params || {});
          }
        }
      });
    });
  }

  send(method, params = {}) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject, method });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  on(method, fn) {
    if (!this.listeners.has(method)) this.listeners.set(method, new Set());
    this.listeners.get(method).add(fn);
  }

  async close() {
    if (this.ws && this.ws.readyState <= WebSocket.OPEN) {
      this.ws.close();
      await sleep(100);
    }
  }
}

/* ============================================================================
 * Page Automation Helpers
 * ============================================================================ */

function createPageHarness(cdp, logBuckets) {
  async function evalJS(expression) {
    const res = await cdp.send("Runtime.evaluate", {
      expression,
      awaitPromise: true,
      returnByValue: true
    });
    if (res.exceptionDetails) {
      const txt =
        res.exceptionDetails.exception?.description ||
        res.exceptionDetails.text ||
        "Runtime.evaluate exception";
      throw new Error(txt);
    }
    return res.result ? res.result.value : undefined;
  }

  async function waitFor(expression, { timeout = 25000, interval = 60, label = expression } = {}) {
    const start = Date.now();
    let lastErr = null;
    while (Date.now() - start < timeout) {
      try {
        const val = await evalJS(expression);
        if (val) return val;
      } catch (err) {
        lastErr = err;
      }
      await sleep(interval);
    }
    throw new Error(
      `Timeout (${timeout}ms) waiting for: ${label}${lastErr ? ` | last error: ${lastErr.message}` : ""}`
    );
  }

  async function setViewport(width, height, mobile = false) {
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width,
      height,
      deviceScaleFactor: 1,
      mobile,
      screenWidth: width,
      screenHeight: height
    });
    await cdp.send(
      "Emulation.setTouchEmulationEnabled",
      mobile ? { enabled: true, maxTouchPoints: 5 } : { enabled: false }
    );
  }

  async function navigate(url) {
    logBuckets.reset();
    const loadDone = new Promise((resolve) => {
      const handler = () => {
        cdp.listeners.get("Page.loadEventFired")?.delete(handler);
        resolve();
      };
      cdp.on("Page.loadEventFired", handler);
    });
    await cdp.send("Page.navigate", { url });
    await Promise.race([loadDone, sleep(15000)]);
  }

  async function waitForLoftReady() {
    await waitFor(
      `Boolean(window.__loft && document.getElementById('load')?.classList.contains('off') && window.__loft.S?.mode === 'menu')`,
      { timeout: 30000, label: "window.__loft ready and #load.off" }
    );
    await evalJS(`document.fonts ? document.fonts.ready.then(() => true) : true`);
    await sleep(300);
  }

  async function moveMouse(x, y) {
    await cdp.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
  }

  async function clickPoint(x, y) {
    const rx = Math.round(x);
    const ry = Math.round(y);
    await cdp.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: rx, y: ry });
    await cdp.send("Input.dispatchMouseEvent", {
      type: "mousePressed",
      x: rx,
      y: ry,
      button: "left",
      clickCount: 1
    });
    await cdp.send("Input.dispatchMouseEvent", {
      type: "mouseReleased",
      x: rx,
      y: ry,
      button: "left",
      clickCount: 1
    });
  }

  async function wheelAt(x, y, deltaY) {
    const rx = Math.round(x);
    const ry = Math.round(y);
    await cdp.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: rx, y: ry });
    await cdp.send("Input.dispatchMouseEvent", {
      type: "mouseWheel",
      x: rx,
      y: ry,
      deltaX: 0,
      deltaY
    });
  }

  async function tapPoint(x, y) {
    const rx = Math.round(x);
    const ry = Math.round(y);
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x: rx, y: ry, id: 1 }]
    });
    await sleep(40);
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: []
    });
  }

  async function clickSelector(selector, { scroll = true, settleMs = 80, touch = false } = {}) {
    const rect = await evalJS(`(() => {
      const el = document.querySelector(${JSON.stringify(selector)});
      if (!el) return { error: 'Element not found: ' + ${JSON.stringify(selector)} };
      const inFixedOrSticky = Boolean(el.closest('#sfHeader, #sfDesktopMenu, #sfDrawer, .sf-modal-backdrop, .sf-first-screen, .sf-cases-stage, .sf-contact-left, .sf-values-left, #menu, #phoneModal, #hud'));
      if (${JSON.stringify(scroll)} && !inFixedOrSticky) {
        el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
      }
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      const x = r.left + r.width / 2;
      const y = r.top + r.height / 2;
      const hit = document.elementFromPoint(x, y);
      const hitOk = Boolean(hit && (hit === el || el.contains(hit) || hit.contains(el)));
      return {
        x,
        y,
        w: r.width,
        h: r.height,
        top: r.top,
        visibility: cs.visibility,
        opacity: cs.opacity,
        pointerEvents: cs.pointerEvents,
        hitOk,
        hitTag: hit ? (hit.tagName + (hit.id ? '#' + hit.id : '') + (hit.className && typeof hit.className === 'string' ? '.' + hit.className.trim().split(/\\s+/).join('.') : '')) : 'null'
      };
    })()`);

    if (!rect || rect.error) {
      throw new Error(rect?.error || `Missing rect for ${selector}`);
    }
    if (rect.w <= 0 || rect.h <= 0) {
      throw new Error(`Zero-sized click target for ${selector}: ${JSON.stringify(rect)}`);
    }
    if (!rect.hitOk) {
      throw new Error(
        `Click target occluded for ${selector} at (${Math.round(rect.x)}, ${Math.round(rect.y)}): hit=${rect.hitTag} rect=${JSON.stringify(rect)}`
      );
    }
    if (settleMs) await sleep(settleMs);
    if (touch) {
      await tapPoint(rect.x, rect.y);
    } else {
      await clickPoint(rect.x, rect.y);
    }
  }

  async function scrollSiteTo(y, settleMs = 350) {
    await evalJS(`(() => {
      const site = document.getElementById('site');
      if (!site) return 0;
      const maxY = Math.max(0, site.scrollHeight - site.clientHeight);
      site.scrollTop = Math.min(Math.max(0, ${Number(y) || 0}), maxY);
      return site.scrollTop;
    })()`);
    if (settleMs > 0) await sleep(settleMs);
  }

  async function dragHorizontal(startX, y, totalDx, steps = 10, stepDelayMs = 14) {
    await cdp.send("Input.dispatchMouseEvent", {
      type: "mouseMoved",
      x: Math.round(startX),
      y: Math.round(y),
      buttons: 0
    });
    await cdp.send("Input.dispatchMouseEvent", {
      type: "mousePressed",
      x: Math.round(startX),
      y: Math.round(y),
      button: "left",
      buttons: 1,
      clickCount: 1
    });
    for (let i = 1; i <= steps; i++) {
      await sleep(stepDelayMs);
      const x = Math.round(startX + (totalDx * i) / steps);
      await cdp.send("Input.dispatchMouseEvent", {
        type: "mouseMoved",
        x,
        y: Math.round(y),
        button: "left",
        buttons: 1
      });
    }
    return {
      endX: Math.round(startX + totalDx),
      y: Math.round(y),
      release: async () => {
        await cdp.send("Input.dispatchMouseEvent", {
          type: "mouseReleased",
          x: Math.round(startX + totalDx),
          y: Math.round(y),
          button: "left",
          buttons: 0,
          clickCount: 1
        });
      }
    };
  }

  async function waitForLogoExpanded(timeout = 2500) {
    await waitFor(
      `(() => {
        const glyphs = Array.from(document.querySelectorAll('#sfScrollLogoBtn [data-sf-ch]'));
        if (glyphs.length !== 11) return false;
        const mark = document.querySelector('#sfScrollLogoBtn .sf-logo-mark');
        const markOp = mark ? parseFloat(getComputedStyle(mark).opacity) : 0;
        return markOp <= 0.05 && glyphs.every((g) => parseFloat(getComputedStyle(g).opacity) >= 0.95);
      })()`,
      { timeout, interval: 40, label: "ScrollLogo all 11 orange glyphs expanded >= 0.95" }
    );
  }

  async function waitForScrolledSettled(timeout = 4500) {
    await waitFor(
      `(() => {
        const h = document.getElementById('sfHeader');
        const mark = document.querySelector('#sfScrollLogoBtn .sf-logo-mark');
        const topNav = document.querySelector('#sfHeader .sf-top-nav');
        const fsEl = document.querySelector('#sfMain .sf-first-screen');
        if (!h || !h.classList.contains('is-scrolled')) return false;
        const markOp = mark ? parseFloat(getComputedStyle(mark).opacity) : 0;
        const navOp = topNav ? parseFloat(getComputedStyle(topNav).opacity) : 0;
        const blurMatch = (fsEl ? getComputedStyle(fsEl).filter : '').match(/blur\\(([\\d.]+)px\\)/);
        const blurPx = blurMatch ? parseFloat(blurMatch[1]) : 0;
        return markOp >= 0.95 && navOp <= 0.05 && blurPx >= 5;
      })()`,
      { timeout, interval: 40, label: "Header TG mark, nav hide & First Screen blur settled" }
    );
    await sleep(120);
  }

  async function inspectLogoGlyphs() {
    return await evalJS(`(() => {
      const glyphs = Array.from(document.querySelectorAll('#sfScrollLogoBtn [data-sf-ch]'));
      const mark = document.querySelector('#sfScrollLogoBtn .sf-logo-mark');
      const markImg = document.querySelector('#sfScrollLogoBtn .sf-logo-mark-img');
      const opacities = glyphs.map((g) => ({
        id: g.getAttribute('data-sf-ch'),
        op: Number(parseFloat(getComputedStyle(g).opacity).toFixed(2))
      }));
      const minOp = opacities.length ? Math.min(...opacities.map((x) => x.op)) : 0;
      const markOp = mark ? Number(parseFloat(getComputedStyle(mark).opacity).toFixed(2)) : 0;
      return {
        count: glyphs.length,
        minOp,
        markOp,
        markImgOk: Boolean(markImg && markImg.complete && markImg.naturalWidth > 0),
        allVisible: glyphs.length === 11 && minOp >= 0.95 && markOp <= 0.05,
        scrollTop: document.getElementById('site')?.scrollTop ?? -1
      };
    })()`);
  }

  async function scrollTopAndExpandHeader() {
    await evalJS(`(() => {
      const site = document.getElementById('site');
      if (site) site.scrollTop = 0;
    })()`);
    await waitFor(
      `(() => {
        const h = document.getElementById('sfHeader');
        if (!h) return true;
        return !h.classList.contains('is-scrolled');
      })()`,
      { timeout: 10000, interval: 40, label: "#sfHeader expanded at top" }
    );
    await waitForLogoExpanded(5000);
    await sleep(160);
  }

  async function pressEscape() {
    await cdp.send("Input.dispatchKeyEvent", {
      type: "rawKeyDown",
      key: "Escape",
      code: "Escape",
      windowsVirtualKeyCode: 27,
      nativeVirtualKeyCode: 27
    });
    await cdp.send("Input.dispatchKeyEvent", {
      type: "keyUp",
      key: "Escape",
      code: "Escape",
      windowsVirtualKeyCode: 27,
      nativeVirtualKeyCode: 27
    });
  }

  async function typeText(text) {
    for (const ch of text) {
      let code = "";
      let vk = ch.toUpperCase().charCodeAt(0);
      if (ch === " ") {
        code = "Space";
        vk = 32;
      } else if (/^[a-zA-Z]$/.test(ch)) {
        code = "Key" + ch.toUpperCase();
      } else if (/^[0-9]$/.test(ch)) {
        code = "Digit" + ch;
      } else if (ch === "@") {
        code = "Digit2";
        vk = 50;
      } else if (ch === ".") {
        code = "Period";
        vk = 190;
      } else if (ch === "-") {
        code = "Minus";
        vk = 189;
      } else if (ch === "/") {
        code = "Slash";
        vk = 191;
      } else if (ch === ":") {
        code = "Semicolon";
        vk = 186;
      }
      await cdp.send("Input.dispatchKeyEvent", {
        type: "rawKeyDown",
        key: ch,
        code,
        windowsVirtualKeyCode: vk,
        nativeVirtualKeyCode: vk
      });
      await cdp.send("Input.dispatchKeyEvent", {
        type: "char",
        text: ch,
        unmodifiedText: ch,
        key: ch,
        code
      });
      await cdp.send("Input.dispatchKeyEvent", {
        type: "keyUp",
        key: ch,
        code,
        windowsVirtualKeyCode: vk,
        nativeVirtualKeyCode: vk
      });
    }
  }

  async function waitForRoute(expectedRoute) {
    await waitFor(
      `(() => {
        const routeOk = window.__loft?.portfolio?.getRoute?.() === ${JSON.stringify(expectedRoute)};
        const curtain = document.getElementById('sfCurtain');
        const curtainIdle = !curtain || (!curtain.classList.contains('is-covering') && !curtain.classList.contains('is-revealing'));
        return routeOk && curtainIdle;
      })()`,
      { timeout: 12000, interval: 40, label: `route ${expectedRoute} + curtain idle` }
    );
    await sleep(160);
  }

  async function navigateWithCurtainCheck(triggerFn, expectedRoute) {
    await triggerFn();
    let curtainSample = null;
    try {
      curtainSample = await waitFor(
        `(() => {
          const c = document.getElementById('sfCurtain');
          if (!c || !c.classList.contains('is-covering')) return false;
          return { covering: true, bg: getComputedStyle(c).backgroundColor };
        })()`,
        { timeout: 1400, interval: 18, label: "#sfCurtain .is-covering" }
      );
    } catch {
      curtainSample = { covering: false, bg: "" };
    }
    await waitForRoute(expectedRoute);
    const landedScrollTop = await evalJS(`document.getElementById('site')?.scrollTop ?? -1`);
    return { curtainSample, landedScrollTop };
  }

  async function waitForAllSiteImages({ requireDataUri = false } = {}) {
    await evalJS(`(async () => {
      const site = document.getElementById('site');
      if (!site) return;
      const orig = site.scrollTop;
      const maxScroll = Math.max(0, site.scrollHeight - site.clientHeight);
      const step = Math.max(320, Math.floor(site.clientHeight * 0.72));
      for (let y = 0; y <= maxScroll; y += step) {
        site.scrollTop = y;
        await new Promise((r) => setTimeout(r, 95));
      }
      site.scrollTop = maxScroll;
      await new Promise((r) => setTimeout(r, 130));
      const pending = Array.from(document.querySelectorAll('#site img')).filter((img) => !img.complete || img.naturalWidth === 0);
      for (const img of pending) {
        img.loading = 'eager';
        img.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
        await new Promise((r) => setTimeout(r, 140));
      }
      site.scrollTop = orig;
    })()`);

    await waitFor(
      `(() => {
        const imgs = Array.from(document.querySelectorAll('#site img'));
        if (!imgs.length) return true;
        return imgs.every((img) => img.complete);
      })()`,
      { timeout: 12000, label: "all #site images complete" }
    );

    return await evalJS(`(() => {
      const imgs = Array.from(document.querySelectorAll('#site img'));
      const broken = imgs
        .filter((img) => !img.complete || img.naturalWidth === 0)
        .map((img) => ({ alt: img.alt, src: (img.src || '').slice(0, 80), naturalWidth: img.naturalWidth }));
      const nonDataUri = ${JSON.stringify(requireDataUri)}
        ? imgs.filter((img) => !(img.getAttribute('src') || '').startsWith('data:image/webp;base64,')).map((img) => ({ alt: img.alt, src: (img.getAttribute('src') || '').slice(0, 48) }))
        : [];
      const fallbacks = document.querySelectorAll('#site .sf-media-fallback').length;
      return { total: imgs.length, broken, nonDataUri, fallbacks };
    })()`);
  }

  async function checkOverflow() {
    return await evalJS(`(() => {
      const site = document.getElementById('site');
      const doc = document.documentElement;
      return {
        siteScrollWidth: site ? site.scrollWidth : 0,
        siteClientWidth: site ? site.clientWidth : 0,
        docScrollWidth: doc.scrollWidth,
        docClientWidth: doc.clientWidth,
        ok: (!site || site.scrollWidth <= site.clientWidth + 1) && doc.scrollWidth <= doc.clientWidth + 1
      };
    })()`);
  }

  async function inspectCoverUnder() {
    return await evalJS(`(() => {
      const hero = document.querySelector('#sfMain .sf-first-screen');
      const vision = document.querySelector('#sfMain .sf-vision');
      const site = document.getElementById('site');
      if (!hero) return { exists: false };
      const cs = getComputedStyle(hero);
      const filterStr = hero.style.filter || cs.filter || '';
      const transformStr = hero.style.transform || cs.transform || '';
      const blurMatch = filterStr.match(/blur\\(([\\d.]+)px\\)/i);
      const brightMatch = filterStr.match(/brightness\\(([\\d.]+)\\)/i);
      const scaleInlineMatch = transformStr.match(/scale\\(([\\d.]+)\\)/i);
      const matrixMatch = cs.transform.match(/^matrix\\(([\\d.eE+-]+),/);
      const scaleVal = scaleInlineMatch
        ? parseFloat(scaleInlineMatch[1])
        : (matrixMatch ? parseFloat(matrixMatch[1]) : 1);
      const hr = hero.getBoundingClientRect();
      const vr = vision ? vision.getBoundingClientRect() : null;
      return {
        exists: true,
        scrollTop: site ? Math.round(site.scrollTop) : 0,
        position: cs.position,
        visibility: cs.visibility,
        filter: filterStr,
        transform: transformStr,
        blurPx: blurMatch ? parseFloat(blurMatch[1]) : 0,
        brightness: brightMatch ? parseFloat(brightMatch[1]) : 1,
        scale: Number(scaleVal.toFixed(4)),
        heroTop: Math.round(hr.top),
        heroHeight: Math.round(hr.height),
        visionTop: vr ? Math.round(vr.top) : 9999
      };
    })()`);
  }

  async function screenshot(filename) {
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
    const outPath = path.join(SCREENSHOT_DIR, filename);
    const isJpeg = /\.jpe?g$/i.test(filename);
    const { data } = await cdp.send(
      "Page.captureScreenshot",
      isJpeg ? { format: "jpeg", quality: 88 } : { format: "png" }
    );
    fs.writeFileSync(outPath, Buffer.from(data, "base64"));
    capturedShots.push(filename);
    console.log(`  [SHOT] ${filename} -> ${outPath}`);
    return outPath;
  }

  return {
    evalJS,
    waitFor,
    setViewport,
    navigate,
    waitForLoftReady,
    moveMouse,
    clickPoint,
    wheelAt,
    tapPoint,
    clickSelector,
    scrollSiteTo,
    dragHorizontal,
    waitForLogoExpanded,
    waitForScrolledSettled,
    inspectLogoGlyphs,
    scrollTopAndExpandHeader,
    pressEscape,
    typeText,
    waitForRoute,
    navigateWithCurtainCheck,
    waitForAllSiteImages,
    checkOverflow,
    inspectCoverUnder,
    screenshot
  };
}

/* ============================================================================
 * Main Test Suite
 * ============================================================================ */

async function runSuite() {
  console.log("=== Titik Gugat v4 1:1 State Form - Headless Chrome E2E & Visual QA ===");
  console.log(`Chrome:      ${CHROME_PATH}`);
  console.log(`dist/:       ${DIST_DIR}`);
  console.log(`Standalone:  ${STANDALONE_HTML}`);
  console.log(`Screenshots: ${SCREENSHOT_DIR}\n`);

  must(fs.existsSync(path.join(DIST_DIR, "index.html")), "dist/index.html exists");
  must(fs.existsSync(STANDALONE_HTML), "Standalone Downloads HTML exists");

  const { server, baseUrl } = await startStaticServer(DIST_DIR);
  const chrome = launchChrome();
  let cdp = null;

  try {
    const { port: cdpPort } = await chrome.ready;
    const targetsRes = await fetch(`http://127.0.0.1:${cdpPort}/json/list`);
    const targets = await targetsRes.json();
    const pageTarget = targets.find((t) => t.type === "page");
    if (!pageTarget?.webSocketDebuggerUrl) {
      throw new Error("Could not find page target WebSocket URL");
    }

    cdp = new CDPClient(pageTarget.webSocketDebuggerUrl);
    await cdp.connect();

    await cdp.send("Page.enable");
    await cdp.send("Runtime.enable");
    await cdp.send("Network.enable");
    await cdp.send("Log.enable");

    const logBuckets = {
      consoleErrors: [],
      exceptions: [],
      localRequestFailures: [],
      externalRequestFailures: [],
      requestsById: new Map(),
      reset() {
        this.consoleErrors = [];
        this.exceptions = [];
        this.localRequestFailures = [];
        this.externalRequestFailures = [];
        this.requestsById.clear();
      }
    };

    const isLocalUrl = (url = "") =>
      url.startsWith("http://127.0.0.1") ||
      url.startsWith("http://localhost") ||
      url.startsWith("file://") ||
      url.startsWith("data:");

    cdp.on("Runtime.consoleAPICalled", (ev) => {
      if (ev.type === "error") {
        const text = (ev.args || []).map((a) => a.value ?? a.description ?? "").join(" ");
        logBuckets.consoleErrors.push(text);
      }
    });

    cdp.on("Runtime.exceptionThrown", (ev) => {
      const desc =
        ev.exceptionDetails?.exception?.description ||
        ev.exceptionDetails?.text ||
        JSON.stringify(ev.exceptionDetails);
      logBuckets.exceptions.push(desc);
    });

    cdp.on("Network.requestWillBeSent", (ev) => {
      logBuckets.requestsById.set(ev.requestId, ev.request?.url || "");
    });

    cdp.on("Network.loadingFailed", (ev) => {
      const url = logBuckets.requestsById.get(ev.requestId) || "";
      if (ev.canceled) return;
      const entry = `${ev.errorText || "failed"} :: ${url}`;
      if (isLocalUrl(url)) {
        logBuckets.localRequestFailures.push(entry);
      } else {
        logBuckets.externalRequestFailures.push(entry);
      }
    });

    cdp.on("Network.responseReceived", (ev) => {
      const url = ev.response?.url || "";
      const status = ev.response?.status || 0;
      if (status >= 400) {
        const entry = `HTTP ${status} :: ${url}`;
        if (isLocalUrl(url)) {
          logBuckets.localRequestFailures.push(entry);
        } else {
          logBuckets.externalRequestFailures.push(entry);
        }
      }
    });

    const page = createPageHarness(cdp, logBuckets);

    /* ========================================================================
     * SUITE A: Production HTTP dist/index.html at 1440x900
     * ======================================================================== */
    console.log("\n--- Suite A: HTTP dist/index.html (1440x900) ---");
    await page.setViewport(1440, 900, false);
    await page.navigate(`${baseUrl}/index.html`);
    await page.waitForLoftReady();

    check(logBuckets.consoleErrors.length === 0, "A1: Zero console.error on 3D loft boot", logBuckets.consoleErrors.join(" | "));
    check(logBuckets.exceptions.length === 0, "A1: Zero pageerror/uncaught exceptions on boot", logBuckets.exceptions.join(" | "));
    check(
      logBuckets.localRequestFailures.length === 0,
      "A1: Zero failed local HTTP/media requests on boot",
      logBuckets.localRequestFailures.join(" | ")
    );
    const bootInert = await page.evalJS(`Boolean(document.getElementById('site')?.inert)`);
    check(bootInert === true, "A1: #site.inert === true when portfolio is closed on boot", `inert=${bootInert}`);

    const fontStatus = await page.evalJS(`(() => {
      const loaded = Array.from(document.fonts || []).filter(f => f.status === 'loaded').map(f => f.family);
      return Array.from(new Set(loaded));
    })()`);
    console.log(`  [INFO] Loaded font families: ${fontStatus.join(", ") || "(fallback only)"}`);
    if (logBuckets.externalRequestFailures.length) {
      console.log(`  [INFO] External request warnings: ${logBuckets.externalRequestFailures.join(" | ")}`);
    }

    /* A1b: 3D Loft #menu & #hud Visuals, 0px Sharp Architectural UI & Escape -> Resume Room */
    await page.waitFor(
      `(() => {
        const m = document.getElementById('menu');
        const img = document.getElementById('mLogoImg');
        return Boolean(m && !m.classList.contains('off') && parseFloat(getComputedStyle(m).opacity) >= 0.98 && img && img.complete && img.naturalWidth > 0);
      })()`,
      { timeout: 25000, interval: 30, label: "#menu visible with decoded #mLogoImg" }
    );
    const menuCheck = await page.evalJS(`(() => {
      const m = document.getElementById('menu');
      const img = document.getElementById('mLogoImg');
      const mWalk = document.getElementById('mWalk');
      const mPort = document.getElementById('mPort');
      const activeShot = document.querySelector('.mshots button.on');
      const topEl = m?.querySelector('.m-top');
      const footEl = m?.querySelector('.m-foot');
      const headEl = m?.querySelector('.m-headline');
      const imgR = img ? img.getBoundingClientRect() : null;
      const topR = topEl ? topEl.getBoundingClientRect() : null;
      const footR = footEl ? footEl.getBoundingClientRect() : null;
      const headR = headEl ? headEl.getBoundingClientRect() : null;
      const topFootOverlap = Boolean(
        topR && footR &&
        !(topR.bottom <= footR.top + 1 || footR.bottom <= topR.top + 1 || topR.right <= footR.left + 1 || footR.right <= topR.left + 1)
      );
      const logoAboveHeadline = Boolean(img?.closest('.m-actions') && imgR && headR && imgR.bottom <= headR.top + 1);
      return {
        logoVisible: Boolean(img && getComputedStyle(img).visibility === 'visible' && imgR && imgR.width > 40 && imgR.height > 15),
        logoDecoded: Boolean(img && img.complete && img.naturalWidth > 0),
        logoAboveHeadline,
        logoW: img?.naturalWidth || 0,
        mWalkRadius: mWalk ? getComputedStyle(mWalk).borderRadius : '',
        mWalkBg: mWalk ? getComputedStyle(mWalk).backgroundColor : '',
        mWalkText: mWalk ? mWalk.textContent.trim() : '',
        mPortRadius: mPort ? getComputedStyle(mPort).borderRadius : '',
        shotOnBg: activeShot ? getComputedStyle(activeShot).backgroundColor : '',
        topFootOverlap,
        topBottom: topR ? Math.round(topR.bottom) : -1,
        footTop: footR ? Math.round(footR.top) : -1
      };
    })()`);
    await page.screenshot("loft-menu.jpg");
    check(
      menuCheck.logoVisible &&
        menuCheck.logoDecoded &&
        menuCheck.logoAboveHeadline &&
        menuCheck.mWalkRadius === "0px" &&
        menuCheck.mWalkBg === "rgb(255, 255, 255)" &&
        menuCheck.mPortRadius === "0px" &&
        menuCheck.shotOnBg === "rgb(255, 255, 255)" &&
        !menuCheck.topFootOverlap,
      "A1b: Desktop #menu renders decoded glossy #mLogoImg bottom-left above text, 0px sharp white #mWalk/#mPort/.mshots.on, zero .m-top/.m-foot overlap",
      JSON.stringify(menuCheck)
    );

    await page.clickSelector("#mWalk");
    await page.waitFor(
      `window.__loft?.S?.mode === 'walk' && !document.getElementById('hud')?.classList.contains('off')`,
      { timeout: 45000, interval: 60, label: "Walk mode #hud active after clicking #mWalk" }
    );
    await page.waitFor(
      `(() => {
        const hud = document.getElementById('hud');
        return Boolean(
          hud && !hud.classList.contains('off') &&
          parseFloat(getComputedStyle(hud).opacity) >= 0.98
        );
      })()`,
      { timeout: 10000, interval: 40, label: "#hud fade-in complete" }
    );
    const hudCheck = await page.evalJS(`(() => {
      const img = document.getElementById('hudLogoImg');
      const tag = document.getElementById('tag');
      const bSnd = document.getElementById('bSnd');
      const bPort = document.getElementById('bPort');
      const bar = document.getElementById('bar');
      const pop = document.getElementById('volPop');
      const barR = bar ? bar.getBoundingClientRect() : null;
      const sndR = bSnd ? bSnd.getBoundingClientRect() : null;
      return {
        mode: window.__loft?.S?.mode || '',
        hudLogoRemoved: !img && !tag,
        sndText: bSnd ? bSnd.textContent.trim() : '',
        sndSvgCount: bSnd ? bSnd.querySelectorAll('svg').length : 0,
        sndCX: sndR ? Math.round(sndR.left + sndR.width / 2) : -1,
        sndCY: sndR ? Math.round(sndR.top + sndR.height / 2) : -1,
        popHiddenOp: pop ? parseFloat(getComputedStyle(pop).opacity) : 99,
        popHiddenVis: pop ? getComputedStyle(pop).visibility : '',
        bPortBg: bPort ? getComputedStyle(bPort).backgroundColor : '',
        bPortRadius: bPort ? getComputedStyle(bPort).borderRadius : '',
        barLeft: barR ? Math.round(barR.left) : -1,
        barRight: barR ? Math.round(barR.right) : 9999
      };
    })()`);
    await page.screenshot("loft-hud.jpg");
    await page.moveMouse(hudCheck.sndCX, hudCheck.sndCY);
    await page.waitFor(
      `(() => {
        const pop = document.getElementById('volPop');
        return Boolean(pop && parseFloat(getComputedStyle(pop).opacity) >= 0.95 && getComputedStyle(pop).visibility === 'visible');
      })()`,
      { timeout: 5000, interval: 30, label: "Volume slider popover revealed on speaker hover" }
    );
    const volHoverCheck = await page.evalJS(`(() => {
      const pop = document.getElementById('volPop');
      const rng = document.getElementById('volRange');
      const pr = pop ? pop.getBoundingClientRect() : null;
      const rr = rng ? rng.getBoundingClientRect() : null;
      return {
        op: pop ? parseFloat(getComputedStyle(pop).opacity) : 0,
        vis: pop ? getComputedStyle(pop).visibility : '',
        popW: pr ? Math.round(pr.width) : 0,
        popH: pr ? Math.round(pr.height) : 0,
        rngW: rr ? Math.round(rr.width) : 0
      };
    })()`);
    await page.screenshot("loft-hud-vol-hover.jpg");
    await page.moveMouse(10, 450);
    await sleep(240);
    check(
      hudCheck.mode === "walk" &&
        hudCheck.hudLogoRemoved &&
        hudCheck.sndText === "" &&
        hudCheck.sndSvgCount === 2 &&
        hudCheck.popHiddenOp <= 0.05 &&
        hudCheck.popHiddenVis === "hidden" &&
        volHoverCheck.op >= 0.95 &&
        volHoverCheck.vis === "visible" &&
        volHoverCheck.rngW >= 50 &&
        hudCheck.bPortBg === "rgb(255, 255, 255)" &&
        hudCheck.bPortRadius === "0px" &&
        hudCheck.barLeft >= 0 &&
        hudCheck.barRight <= 1440,
      "A1b: Walk mode #hud shows speaker-icon-only volume button (slider hidden at rest, revealed on hover), zero top-left logo, white #bPort",
      JSON.stringify({ hudCheck, volHoverCheck })
    );

    await page.pressEscape();
    await page.waitFor(
      `(() => {
        const m = document.getElementById('menu');
        return Boolean(
          window.__loft?.S?.mode === 'menu' &&
          m && !m.classList.contains('off') &&
          parseFloat(getComputedStyle(m).opacity) >= 0.98
        );
      })()`,
      { timeout: 20000, interval: 40, label: "Escape from walk returns cleanly to #menu" }
    );
    const resumeMenuLabel = await page.evalJS(`document.getElementById('mWalk')?.textContent?.trim() || ''`);
    check(
      resumeMenuLabel === "Resume Room",
      "A1b: Escape from walk returns to #menu and updates #mWalk dynamically to 'Resume Room'",
      `label="${resumeMenuLabel}"`
    );

    /* A2: Enter #site -> Preloader (0% -> 100%) + home-preloader.jpg + WebGL Pause */
    await page.clickSelector("#mPort");
    await page.waitFor(
      `Boolean(document.getElementById('site')?.classList.contains('on'))`,
      { timeout: 60000, interval: 25, label: "#site.on after clicking #mPort" }
    );

    const preEarly = await page.evalJS(`(() => {
      const p = document.getElementById('sfPreloader');
      return {
        visible: Boolean(p && !p.classList.contains('is-done')),
        inert: Boolean(p?.inert),
        pct: document.getElementById('sfPreloaderPct')?.textContent || '',
        scramble: document.getElementById('sfPreloaderScramble')?.textContent || ''
      };
    })()`);
    await sleep(140);
    const preMid = await page.evalJS(`(() => {
      const p = document.getElementById('sfPreloader');
      return {
        visible: Boolean(p && !p.classList.contains('is-done') && !p.classList.contains('is-lifted')),
        pct: document.getElementById('sfPreloaderPct')?.textContent || '',
        fillTransform: document.getElementById('sfPreloaderFill')?.style.transform || '',
        scramble: document.getElementById('sfPreloaderScramble')?.textContent || '',
        preLogoCount: document.querySelectorAll('#sfPreloader .sf-preloader-logo').length,
        preImgCount: document.querySelectorAll('#sfPreloader img').length
      };
    })()`);
    await page.screenshot("home-preloader.jpg");

    check(
      preEarly.visible &&
        /^\d+%$/.test(preEarly.pct) &&
        /^\d+%$/.test(preMid.pct) &&
        preMid.preLogoCount === 0 &&
        preMid.preImgCount === 0,
      "A2: Entering #site shows clean progress-only Preloader (0% -> 100%, ZERO logo markup/images)",
      `early=${JSON.stringify(preEarly)}, mid=${JSON.stringify(preMid)}`
    );

    await page.waitFor(
      `(() => {
        const p = document.getElementById('sfPreloader');
        const modeOk = window.__loft?.S?.mode === 'portfolio' && window.__loft?.isRenderPaused?.() === true;
        const doneOk = Boolean(p && p.classList.contains('is-done') && p.inert === true && p.getAttribute('aria-hidden') === 'true');
        return modeOk && doneOk;
      })()`,
      { timeout: 25000, interval: 50, label: "Preloader lifted cleanly & portfolio WebGL paused" }
    );
    await sleep(200);

    const postPreloader = await page.evalJS(`(() => {
      const hit = document.elementFromPoint(720, 450);
      const site = document.getElementById('site');
      const pre = document.getElementById('sfPreloader');
      return {
        finalPct: document.getElementById('sfPreloaderPct')?.textContent || '',
        preDone: Boolean(pre?.classList.contains('is-done')),
        preInert: Boolean(pre?.inert),
        siteInert: Boolean(site?.inert),
        hitInsideSite: Boolean(hit && site && site.contains(hit)),
        hitInsidePreloader: Boolean(hit && pre && pre.contains(hit))
      };
    })()`);
    check(
      postPreloader.finalPct === "100%" &&
        postPreloader.preDone &&
        postPreloader.preInert &&
        !postPreloader.siteInert &&
        postPreloader.hitInsideSite &&
        !postPreloader.hitInsidePreloader,
      "A2: Preloader hits 100%, lifts cleanly, and leaves #site interactive",
      JSON.stringify(postPreloader)
    );

    const pauseInfo = await page.evalJS(`(async () => {
      const paused = window.__loft.isRenderPaused();
      const f0 = window.__loft.getFrameCount();
      const vis = getComputedStyle(document.getElementById('c')).visibility;
      await new Promise((r) => setTimeout(r, 900));
      const f1 = window.__loft.getFrameCount();
      return { paused, f0, f1, vis };
    })()`);
    check(pauseInfo.paused === true, "A2: WebGL isRenderPaused() === true while #site is open");
    check(
      pauseInfo.f0 === pauseInfo.f1,
      "A2: WebGL frame count strictly frozen over 900ms",
      `f0=${pauseInfo.f0}, f1=${pauseInfo.f1}`
    );
    check(pauseInfo.vis === "hidden", "A2: Canvas #c visibility === 'hidden'", `visibility=${pauseInfo.vis}`);

    const beforeNM = await page.evalJS(`(() => {
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      document.getElementById('sfMain')?.focus();
      return { tod: window.__loft.S.tod, sound: window.__loft.S.sound, mode: window.__loft.S.mode };
    })()`);
    await page.typeText("nm");
    await sleep(160);
    const afterNM = await page.evalJS(`({ tod: window.__loft.S.tod, sound: window.__loft.S.sound, mode: window.__loft.S.mode })`);
    check(
      afterNM.tod === beforeNM.tod && afterNM.sound === beforeNM.sound && afterNM.mode === "portfolio",
      "A2: Pressing N and M in portfolio mode leaves room tod & sound unchanged",
      `before=${JSON.stringify(beforeNM)}, after=${JSON.stringify(afterNM)}`
    );

    /* A3: Home (/) - Sticky First Screen, 15-Slide Ribbon, Header/Menu, WarpLogo, Blinds, Expertise */
    const homeImgs = await page.waitForAllSiteImages();
    check(
      homeImgs.total > 0 && homeImgs.broken.length === 0 && homeImgs.fallbacks === 0,
      "A3: All Home <img> elements decode with naturalWidth > 0",
      `total=${homeImgs.total}, broken=${JSON.stringify(homeImgs.broken)}, fallbacks=${homeImgs.fallbacks}`
    );
    const homeOv = await page.checkOverflow();
    check(
      homeOv.ok,
      "A3: Zero horizontal overflow on Home (1440x900)",
      `site=${homeOv.siteScrollWidth}/${homeOv.siteClientWidth}, doc=${homeOv.docScrollWidth}/${homeOv.docClientWidth}`
    );

    await page.scrollTopAndExpandHeader();
    await page.waitFor(
      `(() => {
        const st = window.__loft?.portfolio?.getHeroRibbonController?.()?.getState?.();
        return Boolean(st && st.mode === 'webgl' && st.loadedTextures >= 5);
      })()`,
      { timeout: 10000, interval: 40, label: "Hero WebGL curved ribbon textures uploaded" }
    );
    await page.screenshot("home-y0.jpg");

    const heroChecks = await page.evalJS(`(async () => {
      const fsEl = document.querySelector('#sfMain .sf-first-screen');
      const heroCanvas = document.querySelector('#sfHeroRibbon canvas.sf-ribbon-canvas');
      const heroCtrl = window.__loft.portfolio.getHeroRibbonController?.();
      const s0 = heroCtrl?.getState?.() || null;
      await new Promise((r) => setTimeout(r, 260));
      const heroState = heroCtrl?.getState?.() || null;
      const autoplayDelta = s0 && heroState ? Number(Math.abs(heroState.offset - s0.offset).toFixed(2)) : 0;
      const header = document.getElementById('sfHeader');
      const topNav = document.querySelector('#sfHeader .sf-top-nav');
      const navRoutes = Array.from(document.querySelectorAll('#sfHeader .sf-top-nav [data-sf-route]')).map((b) => b.getAttribute('data-sf-route'));
      const studioLinksEverywhere = document.querySelectorAll('#site [data-sf-route="/studio"]').length;
      const stageEl = document.querySelector('#sfScrollLogoBtn .sf-scroll-logo-stage');
      const stageRect = stageEl ? stageEl.getBoundingClientRect() : null;
      const glyphs = Array.from(document.querySelectorAll('#sfScrollLogoBtn [data-sf-ch]'));
      const mark = document.querySelector('#sfScrollLogoBtn .sf-logo-mark');
      const glyphImgsOk = glyphs.every((g) => {
        const img = g.querySelector('img');
        return img && img.complete && img.naturalWidth > 0;
      });
      const glyphRects = glyphs.map((g) => g.getBoundingClientRect());
      const minGlyphW = glyphRects.length ? Math.round(Math.min(...glyphRects.map((r) => r.width))) : 0;
      const minGlyphH = glyphRects.length ? Math.round(Math.min(...glyphRects.map((r) => r.height))) : 0;
      const allGlyphsVisible =
        glyphs.length === 11 &&
        glyphImgsOk &&
        glyphs.every((g) => parseFloat(getComputedStyle(g).opacity) >= 0.95) &&
        (!mark || parseFloat(getComputedStyle(mark).opacity) <= 0.05);
      return {
        firstScreenPos: fsEl ? getComputedStyle(fsEl).position : '',
        ribbonMode: heroState?.mode || '',
        ribbonActive: Boolean(heroCtrl?.isWebGLActive?.()),
        ribbonCanvasW: heroCanvas ? heroCanvas.width : 0,
        ribbonCanvasH: heroCanvas ? heroCanvas.height : 0,
        slideCount: heroState?.slideCount || 0,
        loadedTextures: heroState?.loadedTextures || 0,
        autoplayDelta,
        idleFlex: heroState?.flex ?? -1,
        idleShift: heroState?.uShift ?? -1,
        idleEdgeScale: heroState?.circleScaleAtEdge ?? -1,
        headerScrolled: Boolean(header?.classList.contains('is-scrolled')),
        topNavOpacity: topNav ? getComputedStyle(topNav).opacity : '',
        navRoutes,
        studioLinksEverywhere,
        stageW: stageRect ? Math.round(stageRect.width) : 0,
        stageH: stageRect ? Math.round(stageRect.height) : 0,
        minGlyphW,
        minGlyphH,
        glyphCount: glyphs.length,
        allGlyphsVisible
      };
    })()`);
    check(
      heroChecks.firstScreenPos === "sticky",
      "A3: First Screen is position: sticky on Desktop (1440px)",
      `position=${heroChecks.firstScreenPos}`
    );
    check(
      heroChecks.ribbonMode === "webgl" &&
        heroChecks.ribbonActive &&
        heroChecks.ribbonCanvasW > 0 &&
        heroChecks.ribbonCanvasH > 0 &&
        heroChecks.slideCount === 15 &&
        heroChecks.loadedTextures >= 5 &&
        heroChecks.autoplayDelta > 4 &&
        heroChecks.idleFlex < 0.05 &&
        heroChecks.idleShift < 0.0005 &&
        heroChecks.idleEdgeScale >= 1.12 &&
        heroChecks.idleEdgeScale <= 1.28,
      "A3: Hero 3D Carousel runs subtle idle circular arc at rest (flex=0, shift=0, edgeScale 1.12..1.28) with 15 decoded textures",
      JSON.stringify(heroChecks)
    );
    check(
      !heroChecks.headerScrolled &&
        heroChecks.topNavOpacity === "1" &&
        heroChecks.allGlyphsVisible &&
        heroChecks.stageW >= 180 &&
        heroChecks.stageH >= 65 &&
        heroChecks.minGlyphW >= 8 &&
        heroChecks.minGlyphH >= 14 &&
        JSON.stringify(heroChecks.navRoutes) === JSON.stringify(["/work", "/lab", "/contact"]) &&
        heroChecks.studioLinksEverywhere === 0,
      "A3: At scrollTop=0, glossy 3D white wordmark (11 non-zero glyphs) + nav (Work/Lab/Contact) are visible with zero Studio links",
      JSON.stringify(heroChecks)
    );

    // Real CDP Horizontal Swipe across WebGL Hero Ribbon -> intensifies circle-illusion scale + chromatic aberration + deterministic settle back to idle arc
    const ribbonBox = await page.evalJS(`(() => {
      const c = document.querySelector('#sfHeroRibbon canvas.sf-ribbon-canvas');
      if (!c) return null;
      const r = c.getBoundingClientRect();
      return { cx: r.left + r.width * 0.5, cy: r.top + r.height * 0.5, w: r.width, h: r.height };
    })()`);
    must(Boolean(ribbonBox && ribbonBox.w > 200), "A3: Located Hero Ribbon canvas bounding box for drag chroma test", JSON.stringify(ribbonBox));
    const dragHandle = await page.dragHorizontal(ribbonBox.cx + 180, ribbonBox.cy, -360, 12, 16);
    const midDragRibbon = await page.evalJS(`window.__loft.portfolio.getHeroRibbonController()?.getState?.() || null`);
    await page.screenshot("home-ribbon-drag-chroma.jpg");
    await dragHandle.release();
    await page.waitFor(
      `(() => {
        const st = window.__loft.portfolio.getHeroRibbonController?.()?.getState?.();
        return Boolean(
          st &&
          st.flex < 0.08 &&
          st.uShift < 0.0008 &&
          st.circleScaleAtEdge >= 1.12 &&
          st.circleScaleAtEdge <= 1.32
        );
      })()`,
      { timeout: 3000, interval: 60, label: "Hero ribbon settles back to idle arc after drag" }
    );
    const settledRibbon = await page.evalJS(`window.__loft.portfolio.getHeroRibbonController()?.getState?.() || null`);
    check(
      midDragRibbon &&
        midDragRibbon.flex > 0.15 &&
        midDragRibbon.circleScaleAtEdge > 1.55 &&
        midDragRibbon.chromaFlex > 0.15 &&
        midDragRibbon.uShift > 0.001 &&
        settledRibbon &&
        settledRibbon.flex < 0.08 &&
        settledRibbon.uShift < 0.0008 &&
        settledRibbon.circleScaleAtEdge >= 1.12 &&
        settledRibbon.circleScaleAtEdge <= 1.32,
      "A3: Dragging Hero Carousel intensifies circle-illusion edge scale (> 1.55x) & chromatic aberration (uShift > 0.001) then settles to idle arc",
      `mid=${JSON.stringify(midDragRibbon)}, settled=${JSON.stringify(settledRibbon)}`
    );

    // Mid-Scroll Glossy Orange Wordmark -> TG Mark Morph Verification (y=140)
    await page.scrollSiteTo(140, 220);
    await page.waitFor(
      `(() => {
        const s = window.__loft.portfolio.getScrollLogoController?.()?.getState?.();
        return Boolean(s && Math.abs(s.morphProgress - s.targetProgress) < 0.05);
      })()`,
      { timeout: 4000, interval: 40, label: "mid-scroll logo morph settle" }
    );
    const midLogoMorph = await page.evalJS(`(() => {
      const ctrl = window.__loft.portfolio.getScrollLogoController?.()?.getState?.() || null;
      const t9 = document.querySelector('#sfScrollLogoBtn [data-sf-ch="T9"]');
      const dot = document.querySelector('#sfScrollLogoBtn [data-sf-ch="DOT"]');
      const dotTransform = dot ? dot.style.transform : '';
      const dotMatch = dotTransform.match(/translate3d\\(\\s*([\\-\\d.]+)px\\s*,\\s*([\\-\\d.]+)px/);
      return {
        ctrl,
        t9Opacity: t9 ? Number(parseFloat(getComputedStyle(t9).opacity).toFixed(2)) : -1,
        dotOpacity: dot ? Number(parseFloat(getComputedStyle(dot).opacity).toFixed(2)) : -1,
        dotTransform,
        dotDx: dotMatch ? parseFloat(dotMatch[1]) : 0,
        dotDy: dotMatch ? parseFloat(dotMatch[2]) : 0
      };
    })()`);
    check(
      midLogoMorph.ctrl &&
        midLogoMorph.ctrl.morphProgress >= 0.2 &&
        midLogoMorph.ctrl.morphProgress <= 0.78 &&
        midLogoMorph.t9Opacity <= 0.5 &&
        midLogoMorph.dotOpacity >= 0.4 &&
        Math.abs(midLogoMorph.dotDx) > 10,
      "A3: At mid-scroll (y=140), outer letters clear RTL while glossy orange sphere arcs visibly toward TG mark",
      JSON.stringify(midLogoMorph)
    );
    await page.screenshot("home-logo-morph-mid.jpg");
    await page.scrollTopAndExpandHeader();

    // Verbatim State Form withCoverUnder Scroll Blur behind Our vision (y=0 crisp -> y=450 blurred/dimmed/scaled)
    const coverAt0 = await page.inspectCoverUnder();
    check(
      coverAt0.exists &&
        coverAt0.position === "sticky" &&
        coverAt0.visibility === "visible" &&
        coverAt0.blurPx === 0 &&
        coverAt0.brightness === 1 &&
        coverAt0.scale === 1,
      "A3: At y=0, First Screen withCoverUnder is sharp (blur 0px, brightness 1, scale 1)",
      JSON.stringify(coverAt0)
    );

    await page.scrollSiteTo(450, 200);
    await page.waitForScrolledSettled();
    const coverAt450 = await page.inspectCoverUnder();
    check(
      coverAt450.exists &&
        coverAt450.position === "sticky" &&
        coverAt450.visibility === "visible" &&
        coverAt450.heroTop <= 2 &&
        coverAt450.visionTop < coverAt450.heroHeight - 100 &&
        coverAt450.blurPx >= 5 &&
        coverAt450.brightness <= 0.85 &&
        coverAt450.scale <= 0.98 &&
        coverAt450.scale >= 0.93,
      "A3: At y=450, sticky First Screen blurs (blur >= 5px), dims (brightness <= 0.85) & scales subtly behind Our vision",
      JSON.stringify(coverAt450)
    );
    await page.screenshot("home-scroll-blur-y450.jpg");

    // Tuck-Away Header, Collapsed Hitbox <= 80px, & Compact Desktop Menu test
    await page.scrollSiteTo(360, 820);
    const headerScrolledInfo = await page.evalJS(`(() => {
      const header = document.getElementById('sfHeader');
      const logoBtn = document.getElementById('sfScrollLogoBtn');
      const compactBar = document.querySelector('#sfHeader .sf-compact-bar');
      const menuBtn = document.getElementById('sfMenuToggle');
      const mark = document.querySelector('#sfScrollLogoBtn .sf-logo-mark');
      const markImg = document.querySelector('#sfScrollLogoBtn .sf-logo-mark-img');
      const markRect = mark ? mark.getBoundingClientRect() : null;
      const glyphs = Array.from(document.querySelectorAll('#sfScrollLogoBtn [data-sf-ch]'));
      const maxGlyphOp = glyphs.length
        ? Math.max(...glyphs.map((el) => parseFloat(getComputedStyle(el).opacity)))
        : 1;
      return {
        isScrolled: Boolean(header?.classList.contains('is-scrolled')),
        collapsedHitboxW: logoBtn ? Math.round(logoBtn.getBoundingClientRect().width) : 999,
        compactOpacity: compactBar ? getComputedStyle(compactBar).opacity : '',
        menuBtnBg: menuBtn ? getComputedStyle(menuBtn).backgroundColor : '',
        menuBtnText: menuBtn ? menuBtn.textContent.trim() : '',
        markOpacity: mark ? Number(parseFloat(getComputedStyle(mark).opacity).toFixed(2)) : 0,
        markImgOk: Boolean(markImg && markImg.complete && markImg.naturalWidth > 0),
        markW: markRect ? Math.round(markRect.width) : 0,
        markH: markRect ? Math.round(markRect.height) : 0,
        maxGlyphOp: Number(maxGlyphOp.toFixed(2)),
        allGlyphsHidden: glyphs.length === 11 && maxGlyphOp <= 0.05
      };
    })()`);
    check(
      headerScrolledInfo.isScrolled &&
        headerScrolledInfo.collapsedHitboxW <= 80 &&
        headerScrolledInfo.compactOpacity === "1" &&
        headerScrolledInfo.menuBtnBg === "rgb(255, 255, 255)" &&
        /Menu/i.test(headerScrolledInfo.menuBtnText) &&
        headerScrolledInfo.allGlyphsHidden &&
        headerScrolledInfo.markOpacity >= 0.95 &&
        headerScrolledInfo.markImgOk &&
        headerScrolledInfo.markW >= 40 &&
        headerScrolledInfo.markH >= 28,
      "A3: Scrolling past 280px smoothly morphs orange wordmark into TG mark (hitbox <= 80px) & shows compact white 'Menu =' button",
      JSON.stringify(headerScrolledInfo)
    );

    // Click Menu = on Desktop (>= 810px) -> opens compact top-right white stacked dropdown (#sfDesktopMenu, NOT #sfDrawer)
    await page.clickSelector("#sfMenuToggle");
    await sleep(300);
    const desktopMenuOpened = await page.evalJS(`(() => {
      const dm = document.getElementById('sfDesktopMenu');
      const dr = document.getElementById('sfDrawer');
      const b = document.getElementById('sfMenuToggle');
      const items = Array.from(document.querySelectorAll('#sfDesktopMenu .sf-dmenu-item'));
      const r = dm ? dm.getBoundingClientRect() : null;
      const itemBg = items[1] ? getComputedStyle(items[1]).backgroundColor : '';
      return {
        dmOpen: Boolean(dm?.classList.contains('is-open')),
        dmInert: Boolean(dm?.inert),
        dmAriaHidden: dm?.getAttribute('aria-hidden'),
        dmWidth: r ? Math.round(r.width) : 0,
        dmRightEdgeGap: r ? Math.round(window.innerWidth - r.right) : 999,
        itemCount: items.length,
        itemBg,
        drawerOpen: Boolean(dr?.classList.contains('is-open')),
        drawerInert: Boolean(dr?.inert),
        expanded: b?.getAttribute('aria-expanded')
      };
    })()`);
    check(
      desktopMenuOpened.dmOpen &&
        desktopMenuOpened.dmInert === false &&
        desktopMenuOpened.dmAriaHidden === "false" &&
        desktopMenuOpened.dmWidth > 0 &&
        desktopMenuOpened.dmWidth <= 120 &&
        desktopMenuOpened.itemBg === "rgb(255, 255, 255)" &&
        desktopMenuOpened.itemCount >= 5 &&
        !desktopMenuOpened.drawerOpen &&
        desktopMenuOpened.drawerInert === true &&
        desktopMenuOpened.expanded === "true",
      "A3: Desktop 'Menu =' opens compact top-right white dropdown (#sfDesktopMenu), NOT fullscreen #sfDrawer",
      JSON.stringify(desktopMenuOpened)
    );

    // Clicking outside #sfDesktopMenu on neutral canvas closes it cleanly without navigating
    await page.clickPoint(120, 180);
    await sleep(260);
    const desktopMenuOutsideClosed = await page.evalJS(`(() => {
      const dm = document.getElementById('sfDesktopMenu');
      return {
        dmOpen: Boolean(dm?.classList.contains('is-open')),
        dmInert: Boolean(dm?.inert),
        mode: window.__loft.S.mode
      };
    })()`);
    check(
      !desktopMenuOutsideClosed.dmOpen && desktopMenuOutsideClosed.dmInert && desktopMenuOutsideClosed.mode === "portfolio",
      "A3: Clicking outside compact Desktop #sfDesktopMenu closes it cleanly",
      JSON.stringify(desktopMenuOutsideClosed)
    );

    // Re-open Desktop Menu = and verify Escape closes cleanly (Tier 3)
    await page.clickSelector("#sfMenuToggle");
    await sleep(260);
    await page.pressEscape();
    await sleep(280);
    const menuClosed = await page.evalJS(`(() => {
      const dm = document.getElementById('sfDesktopMenu');
      const d = document.getElementById('sfDrawer');
      return {
        dmOpen: Boolean(dm?.classList.contains('is-open')),
        dmInert: Boolean(dm?.inert),
        dmAriaHidden: dm?.getAttribute('aria-hidden'),
        drawerOpen: Boolean(d?.classList.contains('is-open')),
        mode: window.__loft.S.mode
      };
    })()`);
    check(
      !menuClosed.dmOpen &&
        menuClosed.dmInert === true &&
        menuClosed.dmAriaHidden === "true" &&
        !menuClosed.drawerOpen &&
        menuClosed.mode === "portfolio",
      "A3: Escape closes Desktop #sfDesktopMenu cleanly without exiting portfolio (Escape Tier 3)",
      JSON.stringify(menuClosed)
    );

    // Blur menu button so screenshots reflect default visual state without lingering focus box
    await page.evalJS(`if (document.activeElement && document.activeElement.blur) document.activeElement.blur();`);

    // Home y=950 (Our vision + WebGL2 WarpLogo + collapsed header)
    await page.scrollSiteTo(950, 1850);
    const homeWarpInfo = await page.evalJS(`(() => {
      const wrap = document.getElementById('sfVisionWarp');
      const canvas = wrap?.querySelector('canvas');
      const fb = wrap?.querySelector('.sf-warp-fallback');
      return {
        webglCount: window.__loft.portfolio.getActiveWebGLCount(),
        hasCanvas: Boolean(canvas),
        canvasW: canvas ? canvas.width : 0,
        canvasH: canvas ? canvas.height : 0,
        fallbackOpacity: fb ? getComputedStyle(fb).opacity : ''
      };
    })()`);
    check(
      homeWarpInfo.webglCount >= 1 &&
        homeWarpInfo.webglCount <= 2 &&
        homeWarpInfo.hasCanvas &&
        homeWarpInfo.canvasW > 0 &&
        homeWarpInfo.canvasH > 0 &&
        homeWarpInfo.fallbackOpacity === "0",
      "A3: WebGL2 WarpLogo mounts cleanly on / (Our vision) with activeWebGLCount <= 2",
      JSON.stringify(homeWarpInfo)
    );
    await page.screenshot("home-y950.jpg");

    // Home y=1700 (Selected Work header + Case Stage)
    await page.scrollSiteTo(1700, 480);
    await page.screenshot("home-y1700.jpg");

    // Home y=2600 (Case Stage slide + First Screen hidden past 2.5 * h)
    await page.scrollSiteTo(2600, 480);
    const coverHiddenCheck = await page.inspectCoverUnder();
    check(
      coverHiddenCheck.exists && coverHiddenCheck.visibility === "hidden",
      "A3: Past 2.5x hero height (y=2600), First Screen hides via visibility: hidden",
      JSON.stringify(coverHiddenCheck)
    );
    await page.screenshot("home-y2600.jpg");

    // Selected Work: 3-Column Square Portfolio Grid + Category Filter Bar + zero .sf-case-dots
    const homeGridInfo = await page.evalJS(`(() => {
      const sec = document.querySelector('#sfMain [data-sf-portfolio-grid="home"]');
      const grid = sec?.querySelector('.sf-work-grid');
      const cards = Array.from(sec?.querySelectorAll('.sf-work-card') || []);
      const filters = Array.from(sec?.querySelectorAll('.sf-work-filter') || []);
      const more = sec?.querySelector('[data-sf-grid-more]');
      const firstRect = cards[0] ? cards[0].getBoundingClientRect() : null;
      const cols = grid ? getComputedStyle(grid).gridTemplateColumns.trim().split(/\\s+/).length : 0;
      return {
        exists: Boolean(sec && grid),
        dotsWrapCount: document.querySelectorAll('#sfMain .sf-case-dots').length,
        dotBtnCount: document.querySelectorAll('#sfMain [data-sf-case-dot]').length,
        cols,
        cardCount: cards.length,
        filterCount: filters.length,
        activeFilter: filters.find((f) => f.getAttribute('aria-pressed') === 'true')?.getAttribute('data-sf-filter-key') || '',
        firstAspect: firstRect && firstRect.height > 0 ? Number((firstRect.width / firstRect.height).toFixed(2)) : 0,
        moreHidden: Boolean(more?.hidden)
      };
    })()`);
    check(
      homeGridInfo.exists &&
        homeGridInfo.dotsWrapCount === 0 &&
        homeGridInfo.dotBtnCount === 0 &&
        homeGridInfo.cols === 3 &&
        homeGridInfo.cardCount === 5 &&
        homeGridInfo.filterCount === 6 &&
        homeGridInfo.activeFilter === "all" &&
        Math.abs(homeGridInfo.firstAspect - 1) <= 0.05 &&
        homeGridInfo.moreHidden === true,
      "A3: Home Selected Work renders 3-column square portfolio grid (5 cards, 1:1 ratio, 6 category filters, See More hidden <= 6)",
      JSON.stringify(homeGridInfo)
    );

    // Home Category Filter interaction: filter to Photography (1 card) -> back to All (5 cards)
    await page.clickSelector('#sfMain [data-sf-portfolio-grid="home"] [data-sf-filter-key="photography"]');
    await sleep(200);
    const homeFiltered = await page.evalJS(`(() => {
      const sec = document.querySelector('#sfMain [data-sf-portfolio-grid="home"]');
      const cards = Array.from(sec?.querySelectorAll('.sf-work-card') || []);
      return {
        slugs: cards.map((c) => c.getAttribute('data-sf-case-slug')),
        pressed: sec?.querySelector('[data-sf-filter-key="photography"]')?.getAttribute('aria-pressed')
      };
    })()`);
    await page.clickSelector('#sfMain [data-sf-portfolio-grid="home"] [data-sf-filter-key="all"]');
    await sleep(200);
    const homeRestoredCount = await page.evalJS(`document.querySelectorAll('#sfMain [data-sf-portfolio-grid="home"] .sf-work-card').length`);
    check(
      JSON.stringify(homeFiltered.slugs) === JSON.stringify(["monolith"]) &&
        homeFiltered.pressed === "true" &&
        homeRestoredCount === 5,
      "A3: Home category filter narrows grid to matching category and restores all 5 cards on 'All'",
      JSON.stringify({ homeFiltered, homeRestoredCount })
    );

    // Home y=3800 & y=5200 (exact ref-stateform scroll positions)
    await page.scrollSiteTo(3800, 480);
    await page.screenshot("home-y3800.jpg");

    await page.scrollSiteTo(5200, 480);
    await page.screenshot("home-y5200.jpg");

    // Pinned Expertise Center-Wheel verification ("EXPERTISE" label + .sf-exp-line transform motion + 6 items)
    await page.evalJS(`(() => {
      const sec = document.getElementById('sfExpertiseSection');
      if (sec) sec.scrollIntoView({ block: 'start', behavior: 'instant' });
    })()`);
    await sleep(320);

    const expMeta = await page.evalJS(`(() => {
      const kickerEl = document.querySelector('#sfExpertiseSection .sf-exp-kicker');
      const stackEl = document.querySelector('#sfExpertiseSection .sf-exp-preview-stack');
      const sr = stackEl ? stackEl.getBoundingClientRect() : null;
      return {
        kicker: kickerEl?.textContent?.trim() || '',
        kickerAlign: kickerEl ? getComputedStyle(kickerEl).textAlign : '',
        count: document.querySelectorAll('#sfExpertiseSection .sf-exp-item').length,
        previewW: sr ? Math.round(sr.width) : 0,
        previewH: sr ? Math.round(sr.height) : 0,
        previewRatio: sr && sr.height > 0 ? Number((sr.width / sr.height).toFixed(3)) : 0
      };
    })()`);
    check(
      expMeta.kicker === "EXPERTISE" &&
        expMeta.kickerAlign === "center" &&
        expMeta.count === 6 &&
        Math.abs(expMeta.previewRatio - 1.25) <= 0.05,
      "A3: Home Expertise renders centered 'EXPERTISE' label, 5:4 preview aspect, and all 6 items",
      JSON.stringify(expMeta)
    );

    const hoverExpBtn = async (idx) => {
      const pt = await page.evalJS(`(() => {
        const el = document.querySelector('[data-sf-exp-btn="${idx}"]');
        if (!el) return null;
        el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
        const r = el.getBoundingClientRect();
        return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };
      })()`);
      if (!pt) throw new Error('Missing [data-sf-exp-btn="' + idx + '"]');
      await page.moveMouse(pt.x, pt.y);
    };
    await hoverExpBtn(0);
    await sleep(260);
    const exp0 = await page.evalJS(`(() => {
      const line = document.querySelector('#sfExpertiseSection .sf-exp-line');
      const expectedCounter = String(window.TITIK_GUGAT_PORTFOLIO?.expertise?.[0]?.number || '(01)').trim();
      return {
        activeBtn: document.querySelector('#sfExpertiseSection .sf-exp-item.is-active')?.getAttribute('data-sf-exp-btn'),
        counter: document.querySelector('#sfExpertiseSection .sf-exp-info-item.is-active .sf-exp-info-num')?.textContent?.trim(),
        expectedCounter,
        lineTop: line ? line.style.top : '',
        lineTransform: line ? line.style.transform : ''
      };
    })()`);

    await hoverExpBtn(2);
    await sleep(480);
    const exp2 = await page.evalJS(`(() => {
      const line = document.querySelector('#sfExpertiseSection .sf-exp-line');
      const activeBtn = document.querySelector('#sfExpertiseSection .sf-exp-item.is-active')?.getAttribute('data-sf-exp-btn');
      const counter = document.querySelector('#sfExpertiseSection .sf-exp-info-item.is-active .sf-exp-info-num')?.textContent?.trim();
      const expectedCounter = String(window.TITIK_GUGAT_PORTFOLIO?.expertise?.[2]?.number || '(03)').trim();
      const prevWrap = document.querySelector('#sfExpertiseSection [data-sf-exp-img="2"]');
      const prevImg = prevWrap?.querySelector('img');
      const prevVid = prevWrap?.querySelector('video');
      const imgOk = Boolean(prevImg && prevImg.complete && prevImg.naturalWidth > 0);
      const vidOk = Boolean(prevVid && !prevVid.error && (prevVid.currentSrc || prevVid.getAttribute('src')));
      return {
        activeBtn,
        counter,
        expectedCounter,
        lineTop: line ? line.style.top : '',
        lineTransform: line ? line.style.transform : '',
        previewOpacity: prevWrap ? getComputedStyle(prevWrap).opacity : '',
        previewZ: prevWrap ? prevWrap.style.zIndex : '',
        imgOk,
        vidOk,
        mediaOk: imgOk || vidOk
      };
    })()`);
    const y0Match = (exp0.lineTransform || "").match(/translate3d\(\s*0(?:px)?\s*,\s*([\-\d.]+)px/i);
    const y2Match = (exp2.lineTransform || "").match(/translate3d\(\s*0(?:px)?\s*,\s*([\-\d.]+)px/i);
    const lineMovedViaTransform =
      exp0.lineTop === "0px" &&
      exp2.lineTop === "0px" &&
      Boolean(y0Match && y2Match) &&
      parseFloat(y2Match[1]) > parseFloat(y0Match[1]);
    check(
      exp0.activeBtn === "0" &&
        exp0.counter === exp0.expectedCounter &&
        exp2.activeBtn === "2" &&
        Boolean(exp2.counter) &&
        exp2.counter === exp2.expectedCounter &&
        exp2.previewOpacity === "1" &&
        exp2.previewZ === "3" &&
        exp2.mediaOk &&
        lineMovedViaTransform,
      "A3: Pinned Expertise updates active index (0 -> 2), preview (image/video), live counter, and moves .sf-exp-line via transform (I2)",
      `exp0=${JSON.stringify(exp0)}, exp2=${JSON.stringify(exp2)}`
    );
    await page.screenshot("home-expertise.jpg");
    await page.moveMouse(10, 450);

    await sleep(980);
    await page.evalJS(`(() => {
      const site = document.getElementById('site');
      const item4 = document.querySelector('[data-sf-exp-btn="4"]');
      if (site && item4) {
        const r = item4.getBoundingClientRect();
        const sr = site.getBoundingClientRect();
        const midY = Math.min(480, site.clientHeight * 0.5);
        site.scrollTop = Math.max(0, site.scrollTop + (r.top + r.height / 2 - sr.top - midY));
      }
    })()`);
    await sleep(550);
    const expScroll = await page.evalJS(`({
      activeBtn: document.querySelector('#sfExpertiseSection .sf-exp-item.is-active')?.getAttribute('data-sf-exp-btn'),
      counter: document.querySelector('#sfExpertiseSection .sf-exp-info-item.is-active .sf-exp-info-num')?.textContent?.trim()
    })`);
    check(
      Number(expScroll.activeBtn) >= 3,
      "A3: Scrolling Expertise center-wheel updates active index automatically",
      JSON.stringify(expScroll)
    );

    // Exact home-lab.jpg (Corridor mode + fading center void) & home-footer.jpg (no #sfBackTop, clean 3-row)
    await page.evalJS(`document.querySelector('#sfMain .sf-home-lab')?.scrollIntoView({ block: 'center', behavior: 'instant' });`);
    await sleep(420);
    const homeLabCorridor = await page.evalJS(`(() => {
      const cards = Array.from(document.querySelectorAll('#sfHomeLabRibbon .sf-ribbon-card'));
      const stage = document.querySelector('#sfHomeLabRibbon .sf-ribbon-stage');
      const headEl = document.querySelector('.sf-home-lab-head');
      const footEl = document.querySelector('.sf-home-lab-foot');
      const headText = (headEl?.innerText || headEl?.textContent || '').replace(/\\s+/g, ' ').trim();
      const footText = (footEl?.innerText || footEl?.textContent || '').replace(/\\s+/g, ' ').trim();
      const fadedCenterCards = cards.filter((c) => parseFloat(c.style.opacity || '1') === 0).length;
      const visibleFlankCards = cards.filter((c) => parseFloat(c.style.opacity || '0') > 0.25).length;
      return {
        cardCount: cards.length,
        perspOrigin: stage ? stage.style.perspectiveOrigin : '',
        fadedCenterCards,
        visibleFlankCards,
        headText,
        hasHeading: /Made out\\s*of curiosity/i.test(headText),
        hasEnterLab: /Enter the lab/i.test(footText)
      };
    })()`);
    check(
      homeLabCorridor.cardCount >= 18 &&
        homeLabCorridor.perspOrigin === "50% 48%" &&
        homeLabCorridor.fadedCenterCards >= 2 &&
        homeLabCorridor.visibleFlankCards >= 4 &&
        homeLabCorridor.hasHeading &&
        homeLabCorridor.hasEnterLab,
      "A3: Home THE LAB renders in corridor mode with fading center void behind 'Made out of curiosity' / 'Enter the lab'",
      JSON.stringify(homeLabCorridor)
    );
    await page.screenshot("home-lab.jpg");

    await page.evalJS(`(() => {
      const site = document.getElementById('site');
      if (site) site.scrollTop = site.scrollHeight;
    })()`);
    await sleep(420);
    const footerCheck = await page.evalJS(`(() => {
      const footer = document.getElementById('sfFooter');
      const backTop = document.getElementById('sfBackTop');
      const topRow = footer?.querySelector('.sf-footer-top');
      const midRow = footer?.querySelector('.sf-footer-mid');
      const botRow = footer?.querySelector('.sf-footer-bottom');
      const backRoomCount = footer ? footer.querySelectorAll('[data-sf-back-room]').length : -1;
      const todBtnCount = footer ? footer.querySelectorAll('[data-sf-tod-btn]').length : -1;
      const footerRoutes = footer
        ? Array.from(footer.querySelectorAll('.sf-footer-col-right [data-sf-route]')).map((b) => b.getAttribute('data-sf-route'))
        : [];
      const footerText = footer?.textContent || '';
      return {
        hasBackTop: Boolean(backTop),
        hasThreeRows: Boolean(topRow && midRow && botRow),
        backRoomCount,
        todBtnCount,
        hasRoomText: /3D Room|Room:/i.test(footerText),
        footerRoutes
      };
    })()`);
    check(
      !footerCheck.hasBackTop &&
        footerCheck.hasThreeRows &&
        footerCheck.backRoomCount === 0 &&
        footerCheck.todBtnCount === 0 &&
        !footerCheck.hasRoomText &&
        JSON.stringify(footerCheck.footerRoutes) === JSON.stringify(["/work", "/lab", "/contact"]),
      "A3: Footer renders clean 3-row State Form layout with ZERO #sfBackTop, ZERO 3D Room/Room: controls & ZERO Studio link",
      JSON.stringify(footerCheck)
    );
    await page.screenshot("home-footer.jpg");

    /* A3b: Hero Ribbon Slide Click -> navigates to /work/:slug (WebGL canvas hit test) */
    await page.scrollTopAndExpandHeader();
    const ribbonTarget = await page.evalJS(`(() => {
      const ctrl = window.__loft.portfolio.getHeroRibbonController?.();
      const center = ctrl?.getVisibleCenterSlide?.() || null;
      if (!center || !center.slug) return null;
      return { slug: center.slug, x: center.screenX, y: center.screenY };
    })()`);
    must(Boolean(ribbonTarget && ribbonTarget.slug), "A3b: Located visible centered Hero Ribbon slide for click test", JSON.stringify(ribbonTarget));
    await page.clickPoint(ribbonTarget.x, ribbonTarget.y);
    await page.waitForRoute(`/work/${ribbonTarget.slug}`);
    const ribbonNavRoute = await page.evalJS(`window.__loft.portfolio.getRoute()`);
    check(
      ribbonNavRoute === `/work/${ribbonTarget.slug}`,
      "A3b: Clicking Hero Ribbon WebGL slide navigates cleanly to /work/:slug",
      `clickedSlug=${ribbonTarget.slug}, route=${ribbonNavRoute}`
    );

    // Return to / to test Expertise -> /work category navigation and then Header "Work" -> /work
    await page.evalJS(`window.__loft.portfolio.navigate('/', true);`);
    await page.waitForRoute("/");

    /* A3c: Expertise Item Click (EN) -> navigates to /work with matching category filter active */
    await page.evalJS(`document.getElementById('sfExpertiseSection')?.scrollIntoView({ block: 'center', behavior: 'instant' });`);
    await sleep(220);
    const expToWork = await page.navigateWithCurtainCheck(
      () => page.clickSelector('[data-sf-exp-btn="0"]'),
      "/work"
    );
    const expWorkEn = await page.evalJS(`(() => {
      const grid = document.querySelector('#sfMain [data-sf-portfolio-grid="work"]');
      const activeFilter = grid?.querySelector('.sf-work-filter.is-active');
      const cards = Array.from(grid?.querySelectorAll('.sf-work-card') || []);
      return {
        route: window.__loft.portfolio.getRoute(),
        filterKey: activeFilter?.getAttribute('data-sf-filter-key') || '',
        ariaPressed: activeFilter?.getAttribute('aria-pressed') || '',
        cardCount: cards.length,
        slugs: cards.map((c) => c.getAttribute('data-sf-case-slug')),
        webglCount: window.__loft.portfolio.getActiveWebGLCount()
      };
    })()`);
    const expWorkEnOv = await page.checkOverflow();
    check(
      expToWork.curtainSample.covering &&
        expWorkEn.route === "/work" &&
        expWorkEn.filterKey === "3d-and-cgi" &&
        expWorkEn.ariaPressed === "true" &&
        expWorkEn.cardCount === 1 &&
        expWorkEn.slugs[0] === "obsidian" &&
        expWorkEn.webglCount === 0 &&
        expWorkEnOv.ok,
      "A3c: Clicking EN Expertise '(01) 3D & CGI' navigates to /work with 3d-and-cgi filter active, 1 card (obsidian), WebGL === 0 & zero overflow",
      JSON.stringify({ expWorkEn, ov: expWorkEnOv })
    );
    await page.clickSelector('#sfMain [data-sf-portfolio-grid="work"] .sf-work-filter[data-sf-filter-key="all"]');
    await sleep(120);
    await page.evalJS(`window.__loft.portfolio.navigate('/', true);`);
    await page.waitForRoute("/");
    await page.scrollTopAndExpandHeader();

    /* A4: PageCurtain Navigation via Header Work Link (/ -> /work) & Work Page (/work) */
    const toWork = await page.navigateWithCurtainCheck(
      () => page.clickSelector('#sfHeader .sf-top-nav [data-sf-route="/work"]'),
      "/work"
    );
    const workLogoOnLand = await page.inspectLogoGlyphs();
    check(
      toWork.curtainSample.covering &&
        toWork.curtainSample.bg === "rgb(38, 38, 38)" &&
        toWork.landedScrollTop === 0,
      "A4: Clicking Header 'Work' triggers #262626 PageCurtain and lands on /work at scrollTop === 0",
      JSON.stringify(toWork)
    );
    check(
      workLogoOnLand.allVisible,
      "A4: ScrollLogo snaps cleanly expanded on route switch to /work (all 11 glyphs >= 0.95)",
      JSON.stringify(workLogoOnLand)
    );

    const workChecks = await page.evalJS(`(() => {
      const sec = document.querySelector('#sfMain [data-sf-portfolio-grid="work"]');
      const grid = sec?.querySelector('.sf-work-grid');
      const cols = grid ? getComputedStyle(grid).gridTemplateColumns.trim().split(/\\s+/).length : 0;
      return {
        cardCount: sec ? sec.querySelectorAll('.sf-work-card').length : 0,
        filterCount: sec ? sec.querySelectorAll('.sf-work-filter').length : 0,
        cols,
        webglCount: window.__loft.portfolio.getActiveWebGLCount()
      };
    })()`);
    check(
      workChecks.cardCount === 5 &&
        workChecks.filterCount === 6 &&
        workChecks.cols === 3 &&
        workChecks.webglCount <= 2,
      "A4: /work renders 3-column portfolio grid with 5 square cards, 6 category filters & WebGL count <= 2",
      JSON.stringify(workChecks)
    );
    const workImgs = await page.waitForAllSiteImages();
    check(
      workImgs.total >= 5 && workImgs.broken.length === 0 && workImgs.fallbacks === 0,
      "A4: All /work images decode cleanly",
      `total=${workImgs.total}, broken=${JSON.stringify(workImgs.broken)}`
    );
    const workOv = await page.checkOverflow();
    check(
      workOv.ok,
      "A4: Zero horizontal overflow on /work (1440x900)",
      `site=${workOv.siteScrollWidth}/${workOv.siteClientWidth}, doc=${workOv.docScrollWidth}/${workOv.docClientWidth}`
    );

    await page.scrollTopAndExpandHeader();
    await page.screenshot("work-y0.jpg");
    await page.scrollSiteTo(520, 480);
    await page.screenshot("work-y900.jpg");

    /* A5: Case Study (/work/kinetic) + Blinds + Screenshots + Escape Tier 4 + Dynamic CMS Auto-Propagation */
    await page.scrollTopAndExpandHeader();
    const toCase = await page.navigateWithCurtainCheck(
      () => page.evalJS(`window.__loft.portfolio.navigate('/work/kinetic');`),
      "/work/kinetic"
    );
    const caseLogoOnLand = await page.inspectLogoGlyphs();
    check(
      toCase.curtainSample.covering && toCase.landedScrollTop === 0,
      "A5: Navigating /work -> /work/kinetic triggers PageCurtain and lands at scrollTop === 0",
      JSON.stringify(toCase)
    );
    check(
      caseLogoOnLand.allVisible,
      "A5: ScrollLogo snaps cleanly expanded on route switch to /work/kinetic (all 11 glyphs >= 0.95)",
      JSON.stringify(caseLogoOnLand)
    );

    const caseCheck = await page.evalJS(`(() => {
      const txt = document.getElementById('sfMain')?.textContent || '';
      const h1 = document.querySelector('#sfMain .sf-cd-title')?.textContent?.trim() || '';
      const otherSlugs = Array.from(document.querySelectorAll('#sfMain .sf-case-slide')).map((s) => s.getAttribute('data-sf-case-slug'));
      return {
        h1,
        hasOverview: /OVERVIEW/i.test(txt),
        hasChallenge: /THE CHALLENGE/i.test(txt),
        hasConcept: /THE CONCEPT/i.test(txt),
        hasMore: /Explore more/i.test(txt) && /projects/i.test(txt),
        hasBlinds: Boolean(window.__loft.portfolio.getActiveBlindsController()),
        webglCount: window.__loft.portfolio.getActiveWebGLCount(),
        otherSlugs
      };
    })()`);
    check(
      caseCheck.h1 === "KINETIC" &&
        caseCheck.hasOverview &&
        caseCheck.hasChallenge &&
        caseCheck.hasConcept &&
        caseCheck.hasMore &&
        caseCheck.hasBlinds &&
        caseCheck.webglCount <= 2 &&
        !caseCheck.otherSlugs.includes("kinetic"),
      "A5: /work/kinetic renders KINETIC detail + Explore more projects blinds excluding self",
      JSON.stringify(caseCheck)
    );

    const caseImgs = await page.waitForAllSiteImages();
    check(
      caseImgs.total >= 6 && caseImgs.broken.length === 0 && caseImgs.fallbacks === 0,
      "A5: All /work/kinetic hero, detail plates & related images decode",
      `total=${caseImgs.total}, broken=${JSON.stringify(caseImgs.broken)}`
    );
    const caseOv = await page.checkOverflow();
    check(
      caseOv.ok,
      "A5: Zero horizontal overflow on /work/kinetic (1440x900)",
      `site=${caseOv.siteScrollWidth}/${caseOv.siteClientWidth}, doc=${caseOv.docScrollWidth}/${caseOv.docClientWidth}`
    );

    await page.scrollTopAndExpandHeader();
    await page.screenshot("case-y0.jpg");
    await page.scrollSiteTo(950, 420);
    await page.screenshot("case-y950.jpg");

    // Case Detail pure photo-only Lightbox + 0px scroll jump verification
    const caseScrollBeforeLb = await page.evalJS(`Math.round(document.getElementById('site')?.scrollTop || 0)`);
    await page.clickSelector('.sf-zoom-plate[data-sf-case-plate="1"]', { scroll: false });
    await page.waitFor(
      `document.getElementById('sfLightbox')?.classList.contains('is-open') && !document.getElementById('sfLightbox')?.inert && document.querySelector('#sfLbStage img')?.naturalWidth > 0`,
      { timeout: 6000, label: "Case detail photo-only lightbox open" }
    );
    await sleep(220);
    await page.clickSelector("#sfLbStage", { scroll: false });
    await sleep(280);
    const caseAfterLbClick = await page.evalJS(`({
      lbOpen: Boolean(document.getElementById('sfLightbox')?.classList.contains('is-open')),
      scrollTop: Math.round(document.getElementById('site')?.scrollTop || 0)
    })`);
    check(
      !caseAfterLbClick.lbOpen && caseAfterLbClick.scrollTop === caseScrollBeforeLb,
      "A5: /work/kinetic photo-only Lightbox closes cleanly on click with 0px scroll jump",
      `before=${caseScrollBeforeLb}, after=${JSON.stringify(caseAfterLbClick)}`
    );

    await page.scrollSiteTo(2100, 420);
    await page.screenshot("case-y2100.jpg");
    await page.scrollSiteTo(3400, 480);
    await page.screenshot("case-y3400.jpg");

    // Escape Tier 4: Escape on /work/kinetic -> /work (staying in portfolio)
    await page.pressEscape();
    await page.waitForRoute("/work");
    const afterCaseEsc = await page.evalJS(`({
      mode: window.__loft.S.mode,
      route: window.__loft.portfolio.getRoute(),
      inert: Boolean(document.getElementById('site')?.inert)
    })`);
    check(
      afterCaseEsc.mode === "portfolio" && afterCaseEsc.route === "/work" && afterCaseEsc.inert === false,
      "A5: Escape on /work/kinetic navigates back to /work while staying in portfolio (Escape Tier 4)",
      JSON.stringify(afterCaseEsc)
    );

    /* Runtime CMS Auto-Propagation Proof */
    const cmsPushed = await page.evalJS(`(() => {
      const testCase = {
        slug: "qa-test-case",
        title: "QA TEST",
        category: "Videos",
        year: "2026",
        featured: true,
        tags: ["QA", "CMS Proof"],
        industry: ["Verification"],
        cardMedia: "./media/case-01-videos.webp",
        cardVideo: "",
        heroMedia: "./media/case-01-videos.webp",
        heroVideo: "",
        headline: "Runtime CMS single-source propagation verification case.",
        overview: ["Single-source CMS array drives /work, /work/:slug, and Explore more projects automatically."],
        images1: ["./media/lab-01-shader.webp", "./media/lab-02-light.webp"],
        challenge: ["Verify zero hardcoded case duplication across views."],
        wideImage: "./media/case-01-videos.webp",
        conceptHeading: "Dynamic single source",
        concept: ["Pushing one entry updates every project showcase route immediately."],
        conceptCaption: "Automated CMS proof.",
        images2: ["./media/lab-03-form.webp", "./media/lab-04-analog.webp"],
        review: {
          label: "QA Note",
          quote: "Runtime CMS auto-propagation verified.",
          author: "QA Harness",
          role: "Automated Check",
          avatar: "./media/team-01-director.webp"
        }
      };
      window.TITIK_GUGAT_PORTFOLIO.cases.push(testCase);
      return window.TITIK_GUGAT_PORTFOLIO.cases.length;
    })()`);
    check(cmsPushed === 6, "A5-CMS: Pushed temporary 6th case into window.TITIK_GUGAT_PORTFOLIO.cases", `len=${cmsPushed}`);

    await page.evalJS(`window.__loft.portfolio.navigate('/work/qa-test-case', true);`);
    await page.waitForRoute("/work/qa-test-case");
    const cmsDetailCheck = await page.evalJS(`(() => {
      const h1 = document.querySelector('#sfMain .sf-cd-title')?.textContent?.trim() || '';
      const otherSlugs = Array.from(document.querySelectorAll('#sfMain .sf-case-slide')).map((s) => s.getAttribute('data-sf-case-slug'));
      return { h1, otherSlugs, excludesSelf: !otherSlugs.includes('qa-test-case') && otherSlugs.length === 3 };
    })()`);
    check(
      cmsDetailCheck.h1 === "QA TEST" && cmsDetailCheck.excludesSelf,
      "A5-CMS: /work/qa-test-case renders 'QA TEST' & 'Explore more projects' excludes qa-test-case",
      JSON.stringify(cmsDetailCheck)
    );

    await page.evalJS(`window.__loft.portfolio.navigate('/work', true);`);
    await page.waitForRoute("/work");
    const cmsWorkCheck = await page.evalJS(`(() => {
      const cards = Array.from(document.querySelectorAll('#sfMain .sf-work-card'));
      const titles = cards.map((c) => c.querySelector('.sf-work-card-title')?.textContent?.trim());
      return { count: cards.length, hasQaTest: titles.includes('QA TEST'), titles };
    })()`);
    check(
      cmsWorkCheck.count === 6 && cmsWorkCheck.hasQaTest,
      "A5-CMS: /work Portfolio Grid automatically includes 'QA TEST' (6 cases)",
      JSON.stringify(cmsWorkCheck)
    );

    // Verify Home 'See More' CTA appears automatically once featured cases exceed maxItems (6 -> 7)
    const homeSeeMoreCheck = await page.evalJS(`(() => {
      const arr = window.TITIK_GUGAT_PORTFOLIO.cases;
      arr.push(Object.assign({}, arr[arr.length - 1], { slug: 'qa-test-case-7', title: 'QA TEST 7' }));
      window.__loft.portfolio.navigate('/', true);
      return arr.length;
    })()`);
    await page.waitForRoute("/");
    const homeMoreBtn = await page.evalJS(`(() => {
      const more = document.querySelector('#sfMain [data-sf-portfolio-grid="home"] [data-sf-grid-more]');
      const btn = more?.querySelector('[data-sf-route="/work"]');
      const cardCount = document.querySelectorAll('#sfMain [data-sf-portfolio-grid="home"] .sf-work-card').length;
      const arr = window.TITIK_GUGAT_PORTFOLIO.cases;
      const idx7 = arr.findIndex((c) => c.slug === 'qa-test-case-7');
      if (idx7 !== -1) arr.splice(idx7, 1);
      return {
        pushedTotal: ${homeSeeMoreCheck},
        visibleCards: cardCount,
        moreVisible: Boolean(more && !more.hidden),
        text: btn ? btn.textContent.replace(/\\s+/g, ' ').trim() : ''
      };
    })()`);
    check(
      homeMoreBtn.visibleCards === 6 &&
        homeMoreBtn.moreVisible &&
        /See More/i.test(homeMoreBtn.text),
      "A5-CMS: Home grid caps at 6 tiles and reveals 'See More' CTA when cases exceed 6",
      JSON.stringify(homeMoreBtn)
    );

    await page.evalJS(`(() => {
      const arr = window.TITIK_GUGAT_PORTFOLIO.cases;
      const popped = arr.pop();
      arr.unshift(popped);
      window.__loft.portfolio.navigate('/work/kinetic', true);
    })()`);
    await page.waitForRoute("/work/kinetic");
    const cmsKineticRelated = await page.evalJS(`(() => {
      const slides = Array.from(document.querySelectorAll('#sfMain .sf-case-slide'));
      const slugs = slides.map((s) => s.getAttribute('data-sf-case-slug'));
      const titles = slides.map((s) => s.querySelector('.sf-case-title')?.textContent?.trim());
      return { slugs, titles, hasQaTest: slugs.includes('qa-test-case') && titles.includes('QA TEST') };
    })()`);
    check(
      cmsKineticRelated.hasQaTest,
      "A5-CMS: /work/kinetic 'Explore more projects' dynamically reflects updated cases ('QA TEST')",
      JSON.stringify(cmsKineticRelated)
    );

    const cmsRestored = await page.evalJS(`(() => {
      const arr = window.TITIK_GUGAT_PORTFOLIO.cases;
      const idx = arr.findIndex((c) => c.slug === 'qa-test-case');
      if (idx !== -1) arr.splice(idx, 1);
      return { len: arr.length, slugs: arr.map((c) => c.slug) };
    })()`);
    check(
      cmsRestored.len === 5 && !cmsRestored.slugs.includes("qa-test-case"),
      "A5-CMS: Removed temporary test case cleanly (restored 5 cases)",
      JSON.stringify(cmsRestored)
    );

    /* A6: Removed /studio Fallback -> falls back cleanly to Home (/) */
    await page.evalJS(`window.__loft.portfolio.navigate('/studio', true);`);
    await page.waitForRoute("/");
    const studioFallbackCheck = await page.evalJS(`({
      route: window.__loft.portfolio.getRoute(),
      hasFirstScreen: Boolean(document.querySelector('#sfMain .sf-first-screen')),
      studioLinks: document.querySelectorAll('#site [data-sf-route="/studio"]').length
    })`);
    check(
      studioFallbackCheck.route === "/" &&
        studioFallbackCheck.hasFirstScreen &&
        studioFallbackCheck.studioLinks === 0,
      "A6: Navigating to removed /studio route falls back cleanly to Home (/) with zero Studio links anywhere",
      JSON.stringify(studioFallbackCheck)
    );

    /* A7: Lab Page (/lab) - 4-Row Asymmetric Checkerboard (10 plates + empty cells), Lightbox + Escape Tier 1 */
    await page.scrollTopAndExpandHeader();
    await page.clickSelector('.sf-top-nav [data-sf-route="/lab"]');
    await page.waitForRoute("/lab");
    const labLogoOnLand = await page.inspectLogoGlyphs();
    check(
      labLogoOnLand.allVisible,
      "A7: ScrollLogo snaps cleanly expanded on route switch to /lab (all 11 glyphs >= 0.95)",
      JSON.stringify(labLogoOnLand)
    );

    const labStructure = await page.evalJS(`(() => {
      const rows = document.querySelectorAll('#sfMain .sf-lab-row').length;
      const plates = document.querySelectorAll('#sfMain [data-sf-lab-idx]').length;
      const emptyCells = Array.from(document.querySelectorAll('#sfMain .sf-lab-empty'));
      const visibleEmpties = emptyCells.filter((e) => {
        const r = e.getBoundingClientRect();
        return r.width > 20 && r.height > 20;
      }).length;
      return {
        rows,
        plates,
        totalEmpties: emptyCells.length,
        visibleEmpties,
        webglCount: window.__loft.portfolio.getActiveWebGLCount()
      };
    })()`);
    check(
      labStructure.rows === 4 &&
        labStructure.plates === 10 &&
        labStructure.visibleEmpties >= 10 &&
        labStructure.webglCount <= 2,
      "A7: /lab renders 4-row asymmetric checkerboard with 10 plates + visible intentional Empty cells",
      JSON.stringify(labStructure)
    );

    const labImgs = await page.waitForAllSiteImages();
    const labPlateImgs = await page.evalJS(`(() => {
      const imgs = Array.from(document.querySelectorAll('#sfMain [data-sf-lab-idx] img'));
      return {
        count: imgs.length,
        allOk: imgs.every((img) => img.complete && img.naturalWidth > 0)
      };
    })()`);
    check(
      labPlateImgs.count === 10 &&
        labPlateImgs.allOk &&
        labImgs.total >= 10 &&
        labImgs.broken.length === 0 &&
        labImgs.fallbacks === 0,
      "A7: All 10 /lab plate images decode cleanly",
      `plateCount=${labPlateImgs.count}, allOk=${labPlateImgs.allOk}, siteTotal=${labImgs.total}, broken=${JSON.stringify(labImgs.broken)}`
    );
    const labOv = await page.checkOverflow();
    check(
      labOv.ok,
      "A7: Zero horizontal overflow on /lab (1440x900)",
      `site=${labOv.siteScrollWidth}/${labOv.siteClientWidth}, doc=${labOv.docScrollWidth}/${labOv.docClientWidth}`
    );

    await page.scrollTopAndExpandHeader();
    await page.screenshot("lab-y0.jpg");
    await page.scrollSiteTo(900, 420);
    await page.screenshot("lab-y900.jpg");

    await page.scrollSiteTo(0, 220);
    const labScrollBeforeLb = await page.evalJS(`Math.round(document.getElementById('site')?.scrollTop || 0)`);
    await page.clickSelector('[data-sf-lab-idx="0"]', { scroll: false });
    await page.waitFor(
      `document.getElementById('sfLightbox')?.classList.contains('is-open') && !document.getElementById('sfLightbox')?.inert && document.querySelector('#sfLbStage img')?.naturalWidth > 0`,
      { timeout: 6000, label: "Lab lightbox open with decoded image" }
    );
    const labPhotoOnlyCheck = await page.evalJS(`(() => {
      const lb = document.getElementById('sfLightbox');
      const closeBtn = document.getElementById('sfLbClose');
      const stage = document.getElementById('sfLbStage');
      const img = stage?.querySelector('img');
      const cr = closeBtn ? closeBtn.getBoundingClientRect() : null;
      return {
        hasPanelChrome: Boolean(lb?.querySelector('.sf-lightbox-panel, .sf-modal-head, .sf-lightbox-foot')),
        closeBtnSrOnly: Boolean(closeBtn?.classList.contains('sf-sr-only')) && (cr ? cr.width <= 2 : false),
        stageCursor: stage ? getComputedStyle(stage).cursor : '',
        imgDecoded: Boolean(img && img.complete && img.naturalWidth > 0)
      };
    })()`);
    check(
      !labPhotoOnlyCheck.hasPanelChrome &&
        labPhotoOnlyCheck.closeBtnSrOnly &&
        labPhotoOnlyCheck.stageCursor === "zoom-out" &&
        labPhotoOnlyCheck.imgDecoded,
      "A7: Clicking Lab plate opens pure photo-only Lightbox with decoded image",
      JSON.stringify(labPhotoOnlyCheck)
    );

    await page.pressEscape();
    await sleep(280);
    const afterLabEsc = await page.evalJS(`({
      lbOpen: document.getElementById('sfLightbox')?.classList.contains('is-open'),
      lbInert: Boolean(document.getElementById('sfLightbox')?.inert),
      lbHidden: document.getElementById('sfLightbox')?.getAttribute('aria-hidden'),
      scrollTop: Math.round(document.getElementById('site')?.scrollTop || 0),
      headerScrolled: Boolean(document.getElementById('sfHeader')?.classList.contains('is-scrolled')),
      mode: window.__loft.S.mode
    })`);
    check(
      !afterLabEsc.lbOpen &&
        afterLabEsc.lbInert &&
        afterLabEsc.lbHidden === "true" &&
        afterLabEsc.scrollTop === labScrollBeforeLb &&
        !afterLabEsc.headerScrolled &&
        afterLabEsc.mode === "portfolio",
      "A7: Escape closes Lab photo-only Lightbox with 0px scroll jump without exiting portfolio (Escape Tier 2)",
      `before=${labScrollBeforeLb}, after=${JSON.stringify(afterLabEsc)}`
    );

    // Also test click-to-close on Lab Lightbox with 0px scroll jump
    await page.clickSelector('[data-sf-lab-idx="0"]', { scroll: false });
    await page.waitFor(`document.getElementById('sfLightbox')?.classList.contains('is-open')`, { timeout: 6000 });
    await sleep(220);
    await page.clickSelector("#sfLbStage", { scroll: false });
    await sleep(260);
    const afterLabClickClose = await page.evalJS(`({
      lbOpen: Boolean(document.getElementById('sfLightbox')?.classList.contains('is-open')),
      scrollTop: Math.round(document.getElementById('site')?.scrollTop || 0)
    })`);
    check(
      !afterLabClickClose.lbOpen && afterLabClickClose.scrollTop === labScrollBeforeLb,
      "A7: Clicking Lab photo-only Lightbox stage closes cleanly with 0px scroll jump",
      `before=${labScrollBeforeLb}, after=${JSON.stringify(afterLabClickClose)}`
    );

    /* A8: Contact Page (/contact) - Regular Direct Contact Info (Zero Forms) */
    await page.scrollTopAndExpandHeader();
    await page.clickSelector('.sf-top-nav [data-sf-route="/contact"]');
    await page.waitForRoute("/contact");
    const contactLogoOnLand = await page.inspectLogoGlyphs();
    check(
      contactLogoOnLand.allVisible,
      "A8: ScrollLogo snaps cleanly expanded on route switch to /contact (all 11 glyphs >= 0.95)",
      JSON.stringify(contactLogoOnLand)
    );

    const contactOv = await page.checkOverflow();
    check(
      contactOv.ok,
      "A8: Zero horizontal overflow on /contact (1440x900)",
      `site=${contactOv.siteScrollWidth}/${contactOv.siteClientWidth}, doc=${contactOv.docScrollWidth}/${contactOv.docClientWidth}`
    );

    await page.scrollTopAndExpandHeader();
    await page.screenshot("contact-y0.jpg");

    const contactInfo = await page.evalJS(`(() => {
      const left = document.querySelector('#sfMain .sf-contact-left');
      const emailLink = document.getElementById('sfContactEmailLink');
      const emailCta = document.querySelector('#sfMain .sf-contact-cta');
      const copyBtn = document.getElementById('sfCopyEmailBtn');
      const disciplines = document.querySelectorAll('#sfMain .sf-contact-discipline-tag').length;
      const channels = document.querySelectorAll('#sfMain .sf-contact-channels a').length;
      const txt = document.getElementById('sfMain')?.textContent || '';
      const expectedEmail = String(window.TITIK_GUGAT_PORTFOLIO?.brand?.email || 'hello@titikgugat.my.id').trim();
      const expectedChannels = Array.isArray(window.TITIK_GUGAT_PORTFOLIO?.brand?.socials)
        ? window.TITIK_GUGAT_PORTFOLIO.brand.socials.length
        : 0;
      return {
        leftPos: left ? getComputedStyle(left).position : '',
        formCount: document.querySelectorAll('#site form').length,
        inputCount: document.querySelectorAll('#site input').length,
        textareaCount: document.querySelectorAll('#site textarea').length,
        hasSuccessModal: Boolean(document.getElementById('sfSuccessModal')),
        emailHref: emailLink?.getAttribute('href') || '',
        emailText: emailLink?.textContent?.trim() || '',
        expectedEmail,
        expectedChannels,
        ctaHref: emailCta?.getAttribute('href') || '',
        copyBtnText: copyBtn?.textContent?.trim() || '',
        disciplines,
        channels,
        hasLocation: /Jakarta, Indonesia/i.test(txt),
        hasAvailability: /Open for commercial commissions/i.test(txt),
        webglCount: window.__loft.portfolio.getActiveWebGLCount()
      };
    })()`);
    check(
      contactInfo.leftPos === "sticky" &&
        contactInfo.formCount === 0 &&
        contactInfo.inputCount === 0 &&
        contactInfo.textareaCount === 0 &&
        !contactInfo.hasSuccessModal &&
        /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(contactInfo.expectedEmail) &&
        contactInfo.emailText === contactInfo.expectedEmail &&
        contactInfo.emailHref === `mailto:${contactInfo.expectedEmail}` &&
        contactInfo.ctaHref === `mailto:${contactInfo.expectedEmail}` &&
        !contactInfo.emailHref.includes("%40") &&
        contactInfo.copyBtnText === "Copy email" &&
        contactInfo.disciplines >= 5 &&
        contactInfo.channels >= 1 &&
        contactInfo.channels === contactInfo.expectedChannels &&
        contactInfo.hasLocation &&
        contactInfo.hasAvailability &&
        contactInfo.webglCount <= 2,
      "A8: Contact renders direct Contact Info (literal-@ mailto, Send an email CTA, Copy email, disciplines, channels) with ZERO form/input/textarea/modal",
      JSON.stringify(contactInfo)
    );

    // Click Copy email button -> switches cleanly to "Copied"
    await page.clickSelector("#sfCopyEmailBtn");
    await sleep(160);
    const copiedLabel = await page.evalJS(`document.getElementById('sfCopyEmailBtn')?.textContent?.trim() || ''`);
    check(
      copiedLabel === "Copied",
      "A8: Clicking #sfCopyEmailBtn updates button text to 'Copied'",
      `label="${copiedLabel}"`
    );

    /* A9: Escape (Back to 3D Room) -> WebGL2 Cleanup (0) + Three.js WebGL Resume */
    await page.pressEscape();
    await page.waitFor(`window.__loft.S.mode === "walk"`, {
      timeout: 30000,
      label: "Escape on /contact returns to 3D room (mode === 'walk')"
    });

    const resumeInfo = await page.evalJS(`(async () => {
      const paused = window.__loft.isRenderPaused();
      const vis = getComputedStyle(document.getElementById('c')).visibility;
      const webglCount = window.__loft.portfolio.getActiveWebGLCount();
      const inert = Boolean(document.getElementById('site')?.inert);
      const f0 = window.__loft.getFrameCount();
      const t0 = performance.now();
      let f1 = f0;
      while (performance.now() - t0 < 2400) {
        await new Promise((r) => setTimeout(r, 150));
        f1 = window.__loft.getFrameCount();
        if (performance.now() - t0 >= 450 && f1 > f0) break;
      }
      return { paused, vis, webglCount, inert, f0, f1, delta: f1 - f0, elapsedMs: Math.round(performance.now() - t0) };
    })()`);
    check(
      resumeInfo.webglCount === 0,
      "A9: After Back to 3D Room (close()), getActiveWebGLCount() === 0",
      `webglCount=${resumeInfo.webglCount}`
    );
    check(
      resumeInfo.paused === false &&
        resumeInfo.vis === "visible" &&
        resumeInfo.inert === true &&
        resumeInfo.f0 > pauseInfo.f1 &&
        resumeInfo.f1 > resumeInfo.f0,
      "A9: Back to 3D Room resumes Three.js WebGL cleanly (Escape Tier 5)",
      JSON.stringify(resumeInfo)
    );

    /* A10: Payphone Modal (no Contact Info / Open Portfolio buttons) & openPC(false) 3D Monitor Preview -> loft-monitor.jpg */
    await page.evalJS(`window.__loft.openPhone();`);
    await page.waitFor(
      `window.__loft.S.mode === "phone" && document.getElementById('phoneModal')?.classList.contains('on')`,
      { timeout: 6000, label: "Payphone modal open" }
    );
    await sleep(300);
    const payphoneCheck = await page.evalJS(`(() => {
      const pm = document.getElementById('phoneModal');
      const pcard = pm?.querySelector('.pcard');
      const pClose = document.getElementById('pClose');
      return {
        open: Boolean(pm?.classList.contains('on')),
        pcardRadius: pcard ? getComputedStyle(pcard).borderRadius : '',
        pcardBg: pcard ? getComputedStyle(pcard).backgroundColor : '',
        pCloseBg: pClose ? getComputedStyle(pClose).backgroundColor : '',
        hasBriefBtn: Boolean(document.getElementById('pBrief')),
        hasPortBtn: Boolean(document.getElementById('pPort')),
        hasActionsWrap: Boolean(pm?.querySelector('.pactions')),
        hasCloseBtn: Boolean(pClose),
        hasCopyBtn: Boolean(document.getElementById('pCopy')),
        webglCount: window.__loft.portfolio.getActiveWebGLCount()
      };
    })()`);
    await page.screenshot("loft-payphone.jpg");
    check(
      payphoneCheck.open &&
        payphoneCheck.pcardRadius === "0px" &&
        payphoneCheck.pcardBg === "rgb(25, 25, 25)" &&
        payphoneCheck.pCloseBg === "rgb(255, 255, 255)" &&
        !payphoneCheck.hasBriefBtn &&
        !payphoneCheck.hasPortBtn &&
        !payphoneCheck.hasActionsWrap &&
        payphoneCheck.hasCloseBtn &&
        payphoneCheck.hasCopyBtn &&
        payphoneCheck.webglCount === 0,
      "A10: Payphone modal renders sharp 0px #191919 card + white #pClose, removing #pBrief/#pPort/.pactions cleanly",
      JSON.stringify(payphoneCheck)
    );
    await page.clickSelector("#pClose");
    await page.waitFor(`window.__loft.S.mode === "walk" && window.__loft.isRenderPaused() === false`, {
      timeout: 30000,
      label: "Payphone #pClose -> walk"
    });
    const postPhoneWebGL = await page.evalJS(`window.__loft.portfolio.getActiveWebGLCount()`);
    check(postPhoneWebGL === 0, "A10: Closing Payphone returns cleanly to 3D room with getActiveWebGLCount() === 0");

    await page.evalJS(`window.__loft.openPC(false);`);
    await page.waitFor(`window.__loft.S.mode === "login"`, {
      timeout: 25000,
      interval: 40,
      label: "openPC(false) enters login mode"
    });
    check(true, "A10: openPC(false) enters 3D monitor login sequence");

    await page.waitFor(`window.__loft.S.screen === "site"`, {
      timeout: 90000,
      interval: 50,
      label: "openPC(false) paints State Form First Screen onto 3D monitor"
    });
    const fAtMonitor = await page.evalJS(`window.__loft.getFrameCount()`);
    await page.waitFor(`window.__loft.getFrameCount() > ${fAtMonitor}`, {
      timeout: 10000,
      interval: 40,
      label: "3D monitor frame rendered with State Form preview"
    });
    const monitorState = await page.evalJS(`({
      screen: window.__loft.S.screen,
      mode: window.__loft.S.mode,
      siteOn: Boolean(document.getElementById('site')?.classList.contains('on'))
    })`);
    await page.screenshot("loft-monitor.jpg");
    check(
      monitorState.screen === "site",
      "A10: 3D monitor renders State Form First Screen preview during zoom-in",
      JSON.stringify(monitorState)
    );

    await page.waitFor(
      `window.__loft.S.mode === "portfolio" && document.getElementById('site')?.classList.contains('on') && window.__loft.isRenderPaused() === true`,
      { timeout: 60000, label: "openPC(false) finishes cleanly into #site portfolio" }
    );
    check(true, "A10: openPC(false) zoom-in transitions cleanly into #site with WebGL paused");

    check(logBuckets.consoleErrors.length === 0, "A11: Zero console.error across entire Suite A", logBuckets.consoleErrors.join(" | "));
    check(logBuckets.exceptions.length === 0, "A11: Zero uncaught pageerror across entire Suite A", logBuckets.exceptions.join(" | "));
    check(
      logBuckets.localRequestFailures.length === 0,
      "A11: Zero failed local HTTP/media requests across entire Suite A",
      logBuckets.localRequestFailures.join(" | ")
    );

    /* ========================================================================
     * SUITE B: Responsive Checks at 810x1024 (Tablet) & 390x844 (Mobile)
     * ======================================================================== */
    const responsiveViewports = [
      { label: "Tablet 810x1024", width: 810, height: 1024, mobile: false, expectedCols: 2 },
      { label: "Mobile 390x844", width: 390, height: 844, mobile: true, expectedCols: 1 }
    ];

    for (const vp of responsiveViewports) {
      console.log(`\n--- Suite B: Responsive ${vp.label} ---`);
      await page.setViewport(vp.width, vp.height, vp.mobile);
      await page.navigate(`${baseUrl}/index.html`);
      await page.waitForLoftReady();

      if (vp.width === 390) {
        await page.waitFor(
          `(() => {
            const m = document.getElementById('menu');
            const img = document.getElementById('mLogoImg');
            return Boolean(m && !m.classList.contains('off') && parseFloat(getComputedStyle(m).opacity) >= 0.98 && img && img.complete && img.naturalWidth > 0);
          })()`,
          { timeout: 10000, interval: 30, label: "Mobile 390x844 #menu visible with decoded #mLogoImg" }
        );
        const mobMenuCheck = await page.evalJS(`(() => {
          const m = document.getElementById('menu');
          const img = document.getElementById('mLogoImg');
          const sels = ['.m-logo', '.m-meta', '.m-headline', '.mb', '.mshots'];
          const boxes = sels.map((sel) => {
            const el = m?.querySelector(sel);
            const r = el ? el.getBoundingClientRect() : null;
            return { sel, r: r ? { left: r.left, right: r.right, top: r.top, bottom: r.bottom, w: r.width, h: r.height } : null };
          });
          const overlaps = [];
          for (let i = 0; i < boxes.length; i++) {
            for (let j = i + 1; j < boxes.length; j++) {
              const a = boxes[i].r;
              const b = boxes[j].r;
              if (!a || !b) continue;
              const hit = !(a.right <= b.left + 1 || b.right <= a.left + 1 || a.bottom <= b.top + 1 || b.bottom <= a.top + 1);
              if (hit) overlaps.push(boxes[i].sel + '<->' + boxes[j].sel);
            }
          }
          return {
            logoDecoded: Boolean(img && img.complete && img.naturalWidth > 0),
            docScrollWidth: document.documentElement.scrollWidth,
            menuScrollWidth: m ? m.scrollWidth : 0,
            overlaps,
            allFound: boxes.every((b) => b.r && b.r.w > 0 && b.r.h > 0)
          };
        })()`);
        await page.screenshot("loft-menu-mobile.jpg");
        check(
          mobMenuCheck.logoDecoded &&
            mobMenuCheck.allFound &&
            mobMenuCheck.overlaps.length === 0 &&
            mobMenuCheck.docScrollWidth <= 390 &&
            mobMenuCheck.menuScrollWidth <= 390,
          "B (Mobile 390x844): 3D #menu renders decoded #mLogoImg with zero overlap and zero horizontal overflow",
          JSON.stringify(mobMenuCheck)
        );

        await page.clickSelector("#mWalk");
        await page.waitFor(
          `window.__loft?.S?.mode === 'walk' && !document.getElementById('hud')?.classList.contains('off')`,
          { timeout: 45000, interval: 60, label: "Mobile 390x844 walk #hud active" }
        );
        await page.waitFor(
          `(() => {
            const hud = document.getElementById('hud');
            return Boolean(
              hud && !hud.classList.contains('off') &&
              parseFloat(getComputedStyle(hud).opacity) >= 0.98
            );
          })()`,
          { timeout: 10000, interval: 40, label: "Mobile 390x844 #hud fade-in complete" }
        );
        const mobHudCheck = await page.evalJS(`(() => {
          const img = document.getElementById('hudLogoImg');
          const tag = document.getElementById('tag');
          const bar = document.getElementById('bar');
          const barR = bar ? bar.getBoundingClientRect() : null;
          return {
            hudLogoRemoved: !img && !tag,
            barLeft: barR ? Math.round(barR.left) : -1,
            barRight: barR ? Math.round(barR.right) : 999,
            docScrollWidth: document.documentElement.scrollWidth
          };
        })()`);
        check(
          mobHudCheck.hudLogoRemoved &&
            mobHudCheck.barLeft >= 0 &&
            mobHudCheck.barRight <= 390 &&
            mobHudCheck.docScrollWidth <= 390,
          "B (Mobile 390x844): 3D #hud removes top-left logo and fits #bar cleanly within 390px",
          JSON.stringify(mobHudCheck)
        );
        await page.pressEscape();
        await page.waitFor(
          `(() => {
            const m = document.getElementById('menu');
            return Boolean(
              window.__loft?.S?.mode === 'menu' &&
              m && !m.classList.contains('off') &&
              parseFloat(getComputedStyle(m).opacity) >= 0.98
            );
          })()`,
          { timeout: 10000, interval: 30, label: "Mobile 390x844 Escape returns cleanly to #menu" }
        );
      }

      await page.clickSelector("#mPort");
      await page.waitFor(
        `window.__loft.S.mode === "portfolio" && document.getElementById('site')?.classList.contains('on') && document.getElementById('sfPreloader')?.classList.contains('is-done')`,
        { timeout: 60000, label: `${vp.label} portfolio open + preloader done` }
      );
      await sleep(260);

      // On Mobile 390x844: verify y=0 stacked nav (Work/Lab/Contact) + scrolled legible TG >= 16px tall & Menu = <= 30px + withCoverUnder blur
      if (vp.width === 390) {
        const mobTopNav = await page.evalJS(`(() => {
          const nav = document.querySelector('#sfHeader .sf-top-nav');
          const compact = document.querySelector('#sfHeader .sf-compact-bar');
          const logo = document.getElementById('sfScrollLogoBtn');
          const links = Array.from(document.querySelectorAll('#sfHeader .sf-top-nav [data-sf-route]')).map((b) => b.getAttribute('data-sf-route'));
          const lr = logo ? logo.getBoundingClientRect() : null;
          const nr = nav ? nav.getBoundingClientRect() : null;
          return {
            navDisplay: nav ? getComputedStyle(nav).display : '',
            navOpacity: nav ? getComputedStyle(nav).opacity : '',
            navInert: Boolean(nav?.inert),
            compactInert: Boolean(compact?.inert),
            links,
            zeroOverlap: Boolean(lr && nr && lr.right < nr.left - 4 && nr.right <= window.innerWidth)
          };
        })()`);
        check(
          mobTopNav.navDisplay === "flex" &&
            mobTopNav.navOpacity === "1" &&
            !mobTopNav.navInert &&
            mobTopNav.compactInert &&
            mobTopNav.zeroOverlap &&
            JSON.stringify(mobTopNav.links) === JSON.stringify(["/work", "/lab", "/contact"]),
          "B (Mobile 390x844): At y=0 renders stacked nav (Work/Lab/Contact, zero Studio) with zero overlap",
          JSON.stringify(mobTopNav)
        );

        await page.scrollSiteTo(420, 200);
        await page.waitForScrolledSettled();
        const mobScrolledGeom = await page.evalJS(`(() => {
          const logo = document.getElementById('sfScrollLogoBtn');
          const menu = document.getElementById('sfMenuToggle');
          const roomFloat = document.getElementById('sfBackRoomFloat');
          const mark = document.querySelector('#sfScrollLogoBtn .sf-logo-mark');
          const markRect = mark?.getBoundingClientRect();
          const lr = logo ? logo.getBoundingClientRect() : null;
          const mr = menu ? menu.getBoundingClientRect() : null;
          return {
            tgW: markRect ? Math.round(markRect.width * 10) / 10 : 0,
            tgH: markRect ? Math.round(markRect.height * 10) / 10 : 0,
            markOp: mark ? Number(parseFloat(getComputedStyle(mark).opacity).toFixed(2)) : 0,
            menuH: mr ? Math.round(mr.height) : 999,
            menuW: mr ? Math.round(mr.width) : 0,
            menuBg: menu ? getComputedStyle(menu).backgroundColor : '',
            roomFloatDisplay: roomFloat ? getComputedStyle(roomFloat).display : '',
            zeroOverlap: Boolean(lr && mr && lr.right < mr.left - 4 && mr.right <= window.innerWidth)
          };
        })()`);
        check(
          mobScrolledGeom.markOp >= 0.95 &&
            mobScrolledGeom.tgH >= 22 &&
            mobScrolledGeom.menuH <= 30 &&
            mobScrolledGeom.menuBg === "rgb(255, 255, 255)" &&
            mobScrolledGeom.roomFloatDisplay === "none" &&
            mobScrolledGeom.zeroOverlap,
          "B (Mobile 390x844): Scrolled header morphs into TG mark (>= 22px tall) + compact white Menu = <= 30px tall with zero overlap",
          JSON.stringify(mobScrolledGeom)
        );

        const mobCover = await page.inspectCoverUnder();
        check(
          mobCover.exists &&
            mobCover.position === "sticky" &&
            mobCover.blurPx >= 5 &&
            mobCover.brightness <= 0.85 &&
            mobCover.scale <= 0.98,
          "B (Mobile 390x844): Sticky First Screen blurs (blur >= 5px), dims & scales behind Our vision on scroll",
          JSON.stringify(mobCover)
        );
        await page.screenshot("mobile-scroll-blur.jpg");
        await page.scrollTopAndExpandHeader();
      }

      const routesToCheck = ["/", "/work", "/work/kinetic", "/lab", "/contact"];
      for (const route of routesToCheck) {
        if (route !== "/") {
          await page.evalJS(`window.__loft.portfolio.navigate(${JSON.stringify(route)}, true);`);
          await page.waitForRoute(route);
        }
        const imgs = await page.waitForAllSiteImages();
        const ov = await page.checkOverflow();
        const wgl = await page.evalJS(`window.__loft.portfolio.getActiveWebGLCount()`);
        check(
          ov.ok,
          `B (${vp.label}): Zero horizontal overflow on ${route}`,
          `site=${ov.siteScrollWidth}/${ov.siteClientWidth}, doc=${ov.docScrollWidth}/${ov.docClientWidth}`
        );
        check(
          imgs.broken.length === 0 && imgs.fallbacks === 0,
          `B (${vp.label}): 100% images decode cleanly on ${route}`,
          `total=${imgs.total}, broken=${JSON.stringify(imgs.broken)}`
        );
        check(wgl <= 2, `B (${vp.label}): Active WebGL2 contexts <= 2 on ${route}`, `count=${wgl}`);

        if (vp.width === 390 && route === "/") {
          await page.scrollTopAndExpandHeader();
          await page.screenshot("mobile-home.jpg");
        }
        if (vp.width === 390 && route === "/lab") {
          await page.scrollTopAndExpandHeader();
          await page.screenshot("mobile-lab.jpg");
        }
        if (vp.width === 390 && route === "/contact") {
          await page.scrollTopAndExpandHeader();
          await page.screenshot("mobile-contact.jpg");
        }
      }

      // Scroll past 80px so compact Menu = is visible on both Tablet (810 -> #sfDesktopMenu) & Mobile (390 -> #sfDrawer)
      await page.scrollSiteTo(320, 520);
      await page.clickSelector("#sfMenuToggle", { scroll: false, touch: vp.mobile });
      await sleep(320);
      if (vp.width <= 809) {
        const drawerOpened = await page.evalJS(`(() => {
          const dr = document.getElementById('sfDrawer');
          const foot = dr?.querySelector('.sf-drawer-foot');
          const links = Array.from(dr?.querySelectorAll('.sf-drawer-link') || []).map((b) => b.getAttribute('data-sf-route'));
          const socials = Array.from(dr?.querySelectorAll('.sf-drawer-socials a') || []);
          const expectedSocials = Array.isArray(window.TITIK_GUGAT_PORTFOLIO?.brand?.socials)
            ? window.TITIK_GUGAT_PORTFOLIO.brand.socials.length
            : 0;
          const socialsStacked = socials.length >= 2 && socials[1].getBoundingClientRect().top > socials[0].getBoundingClientRect().bottom - 2;
          return {
            open: Boolean(dr?.classList.contains('is-open')),
            inert: Boolean(dr?.inert),
            ariaHidden: dr?.getAttribute('aria-hidden'),
            expanded: document.getElementById('sfMenuToggle')?.getAttribute('aria-expanded'),
            bg: dr ? getComputedStyle(dr).backgroundColor : '',
            linkCount: links.length,
            links,
            footBorderTopStyle: foot ? getComputedStyle(foot).borderTopStyle : '',
            hasGetInTouch: Boolean(dr?.querySelector('.sf-drawer-cta')) && /Get in touch/i.test(dr?.querySelector('.sf-drawer-cta')?.textContent || ''),
            hasEmail: Boolean(dr?.querySelector('.sf-drawer-email')?.getAttribute('href')?.startsWith('mailto:')),
            socialsCount: socials.length,
            expectedSocials,
            socialsStacked
          };
        })()`);
        check(
          drawerOpened.open &&
            !drawerOpened.inert &&
            drawerOpened.ariaHidden === "false" &&
            drawerOpened.expanded === "true" &&
            drawerOpened.linkCount === 3 &&
            JSON.stringify(drawerOpened.links) === JSON.stringify(["/work", "/lab", "/contact"]) &&
            drawerOpened.footBorderTopStyle === "dashed" &&
            drawerOpened.hasGetInTouch &&
            drawerOpened.hasEmail &&
            drawerOpened.socialsCount >= 1 &&
            drawerOpened.socialsCount === drawerOpened.expectedSocials &&
            (drawerOpened.socialsCount < 2 || drawerOpened.socialsStacked),
          "B (Mobile 390x844): Tapping Menu = opens fullscreen dark #sfDrawer with 3 links (Work/Lab/Contact), dashed divider, Get in touch, email & vertical socials",
          JSON.stringify(drawerOpened)
        );

        await page.pressEscape();
        await sleep(260);
        const drawerClosed = await page.evalJS(`({
          open: Boolean(document.getElementById('sfDrawer')?.classList.contains('is-open')),
          inert: Boolean(document.getElementById('sfDrawer')?.inert),
          mode: window.__loft.S.mode
        })`);
        check(
          !drawerClosed.open && drawerClosed.inert && drawerClosed.mode === "portfolio",
          `B (${vp.label}): Escape closes Fullscreen Mobile Drawer & stays in portfolio`,
          JSON.stringify(drawerClosed)
        );
      } else {
        const tabMenuOpened = await page.evalJS(`({
          open: Boolean(document.getElementById('sfDesktopMenu')?.classList.contains('is-open')),
          inert: Boolean(document.getElementById('sfDesktopMenu')?.inert),
          ariaHidden: document.getElementById('sfDesktopMenu')?.getAttribute('aria-hidden'),
          expanded: document.getElementById('sfMenuToggle')?.getAttribute('aria-expanded')
        })`);
        check(
          tabMenuOpened.open && !tabMenuOpened.inert && tabMenuOpened.ariaHidden === "false" && tabMenuOpened.expanded === "true",
          `B (${vp.label}): Compact #sfDesktopMenu opens on #sfMenuToggle click`,
          JSON.stringify(tabMenuOpened)
        );

        await page.pressEscape();
        await sleep(260);
        const tabMenuClosed = await page.evalJS(`({
          open: Boolean(document.getElementById('sfDesktopMenu')?.classList.contains('is-open')),
          inert: Boolean(document.getElementById('sfDesktopMenu')?.inert),
          mode: window.__loft.S.mode
        })`);
        check(
          !tabMenuClosed.open && tabMenuClosed.inert && tabMenuClosed.mode === "portfolio",
          `B (${vp.label}): Escape closes compact #sfDesktopMenu & stays in portfolio`,
          JSON.stringify(tabMenuClosed)
        );
      }

      check(
        logBuckets.consoleErrors.length === 0 && logBuckets.exceptions.length === 0 && logBuckets.localRequestFailures.length === 0,
        `B (${vp.label}): Zero console/runtime/local-network errors`,
        `console=${logBuckets.consoleErrors.length}, ex=${logBuckets.exceptions.length}, localFail=${logBuckets.localRequestFailures.length}`
      );
    }

    /* ========================================================================
     * SUITE C: Standalone Single-File file:// HTML Check (1440x900)
     * ======================================================================== */
    console.log("\n--- Suite C: Standalone file:// HTML Check (1440x900) ---");
    await page.setViewport(1440, 900, false);
    const fileUrl = pathToFileURL(STANDALONE_HTML).href;
    await page.navigate(fileUrl);
    await page.waitForLoftReady();

    check(logBuckets.consoleErrors.length === 0, "C1: Standalone zero console.error on boot", logBuckets.consoleErrors.join(" | "));
    check(logBuckets.exceptions.length === 0, "C1: Standalone zero pageerror on boot", logBuckets.exceptions.join(" | "));
    check(
      logBuckets.localRequestFailures.length === 0,
      "C1: Standalone zero failed local/file requests on boot",
      logBuckets.localRequestFailures.join(" | ")
    );
    const standaloneMenuLogo = await page.evalJS(`(() => {
      const img = document.getElementById('mLogoImg');
      const r = img ? img.getBoundingClientRect() : null;
      return {
        srcPrefix: img ? img.getAttribute('src')?.slice(0, 28) : '',
        isDataWebp: Boolean(img && /^data:image\\/webp;base64,/.test(img.getAttribute('src') || '')),
        decoded: Boolean(img && img.complete && img.naturalWidth > 0),
        w: img?.naturalWidth || 0,
        visible: Boolean(r && r.width > 40 && r.height > 15)
      };
    })()`);
    check(
      standaloneMenuLogo.isDataWebp && standaloneMenuLogo.decoded && standaloneMenuLogo.visible,
      "C1: Standalone file:// #mLogoImg decodes inline data:image/webp;base64 cleanly",
      JSON.stringify(standaloneMenuLogo)
    );

    await page.clickSelector("#mPort");
    await page.waitFor(
      `window.__loft.S.mode === "portfolio" && document.getElementById('site')?.classList.contains('on') && document.getElementById('sfPreloader')?.classList.contains('is-done')`,
      { timeout: 60000, label: "Standalone portfolio open + preloader lifted" }
    );
    await sleep(260);

    const standalonePause = await page.evalJS(`(async () => {
      const paused = window.__loft.isRenderPaused();
      const vis = getComputedStyle(document.getElementById('c')).visibility;
      const f0 = window.__loft.getFrameCount();
      await new Promise((r) => setTimeout(r, 900));
      const f1 = window.__loft.getFrameCount();
      return { paused, vis, f0, f1 };
    })()`);
    check(
      standalonePause.paused === true && standalonePause.vis === "hidden" && standalonePause.f0 === standalonePause.f1,
      "C2: Standalone WebGL pauses cleanly over 900ms (frozen frame count & hidden canvas)",
      JSON.stringify(standalonePause)
    );

    const standaloneRoutes = ["/", "/work", "/work/kinetic", "/lab", "/contact"];
    for (const route of standaloneRoutes) {
      if (route !== "/") {
        await page.evalJS(`window.__loft.portfolio.navigate(${JSON.stringify(route)}, true);`);
        await page.waitForRoute(route);
        const stLogo = await page.inspectLogoGlyphs();
        check(
          stLogo.allVisible,
          `C3: Standalone ScrollLogo snapped expanded on ${route}`,
          JSON.stringify(stLogo)
        );
      }
      const imgs = await page.waitForAllSiteImages({ requireDataUri: true });
      const ov = await page.checkOverflow();
      const wgl = await page.evalJS(`window.__loft.portfolio.getActiveWebGLCount()`);
      check(
        imgs.broken.length === 0 && imgs.nonDataUri.length === 0 && imgs.fallbacks === 0,
        `C3: Standalone ${route} inline base64 WebP images decode cleanly`,
        `total=${imgs.total}, broken=${imgs.broken.length}, nonDataUri=${imgs.nonDataUri.length}`
      );
      check(
        ov.ok && wgl <= 2,
        `C3: Standalone ${route} zero overflow & active WebGL2 <= 2`,
        `site=${ov.siteScrollWidth}/${ov.siteClientWidth}, webgl=${wgl}`
      );
      if (route === "/") {
        await page.waitFor(
          `(() => {
            const st = window.__loft?.portfolio?.getHeroRibbonController?.()?.getState?.();
            return Boolean(st && st.mode === 'webgl' && st.loadedTextures >= 5);
          })()`,
          { timeout: 10000, interval: 40, label: "Standalone Hero WebGL curved ribbon textures uploaded" }
        );
        const stRibbon = await page.evalJS(`(() => {
          const ctrl = window.__loft.portfolio.getHeroRibbonController?.();
          return {
            active: Boolean(ctrl?.isWebGLActive?.()),
            state: ctrl?.getState?.() || null
          };
        })()`);
        check(
          stRibbon.active &&
            stRibbon.state?.mode === "webgl" &&
            stRibbon.state?.loadedTextures >= 5 &&
            stRibbon.state?.circleScaleAtEdge >= 1.12 &&
            stRibbon.state?.circleScaleAtEdge <= 1.28,
          "C3: Standalone file:// Home renders WebGL curved ribbon with decoded base64 textures & idle circular arc (1.12..1.28)",
          JSON.stringify(stRibbon)
        );

        await page.scrollSiteTo(450, 200);
        await page.waitForScrolledSettled();
        const stCoverAndLogo = await page.evalJS(`(() => {
          const mark = document.querySelector('#sfScrollLogoBtn .sf-logo-mark');
          const markOp = mark ? Number(parseFloat(getComputedStyle(mark).opacity).toFixed(2)) : 0;
          return { markOp };
        })()`);
        const stCover = await page.inspectCoverUnder();
        check(
          stCover.exists &&
            stCover.blurPx >= 5 &&
            stCover.brightness <= 0.85 &&
            stCover.scale <= 0.98 &&
            stCoverAndLogo.markOp >= 0.95,
          "C3: Standalone Home blurs First Screen & morphs wordmark to TG mark cleanly on scroll",
          JSON.stringify({ stCover, stCoverAndLogo })
        );
        await page.scrollTopAndExpandHeader();
      }
      if (route === "/work") {
        const stWorkGrid = await page.evalJS(`(() => {
          const cards = document.querySelectorAll('#sfMain .sf-work-card').length;
          const filters = document.querySelectorAll('#sfMain .sf-work-filter').length;
          return { ok: cards === 5 && filters === 6, cards, filters };
        })()`);
        check(stWorkGrid.ok, "C3: Standalone /work renders 5 square portfolio cards and 6 category filters", JSON.stringify(stWorkGrid));
      }
    }

    await page.scrollTopAndExpandHeader();
    await page.clickSelector("#sfBackRoom");
    await page.waitFor(`window.__loft.S.mode === "walk"`, {
      timeout: 30000,
      label: "Standalone Back to 3D Room -> walk"
    });

    const standaloneResume = await page.evalJS(`(async () => {
      const paused = window.__loft.isRenderPaused();
      const vis = getComputedStyle(document.getElementById('c')).visibility;
      const webglCount = window.__loft.portfolio.getActiveWebGLCount();
      const f0 = window.__loft.getFrameCount();
      const t0 = performance.now();
      let f1 = f0;
      while (performance.now() - t0 < 2400) {
        await new Promise((r) => setTimeout(r, 150));
        f1 = window.__loft.getFrameCount();
        if (performance.now() - t0 >= 450 && f1 > f0) break;
      }
      return { paused, vis, webglCount, f0, f1, delta: f1 - f0, elapsedMs: Math.round(performance.now() - t0) };
    })()`);
    check(
      standaloneResume.webglCount === 0 &&
        standaloneResume.paused === false &&
        standaloneResume.vis === "visible" &&
        standaloneResume.f0 > standalonePause.f1 &&
        standaloneResume.f1 > standaloneResume.f0,
      "C4: Standalone Back to 3D Room clears WebGL2 (0) & resumes Three.js cleanly",
      JSON.stringify(standaloneResume)
    );

    check(
      logBuckets.consoleErrors.length === 0 && logBuckets.exceptions.length === 0 && logBuckets.localRequestFailures.length === 0,
      "C5: Standalone zero console/runtime/file errors across entire flow",
      `console=${logBuckets.consoleErrors.join(" | ")}, ex=${logBuckets.exceptions.join(" | ")}`
    );

    /* ========================================================================
     * SUITE D: Native Indonesian (ID) + Live EN/ID Language Switcher
     * ======================================================================== */
    {
    console.log("\n--- Suite D: Native Indonesian + Live EN/ID Switcher ---");

    const EN_LEAK_SHELL = ["Get in touch", "Let's make", "All Rights Reserved", "3D Room"];
    const EN_LEAK_HOME = ["Where", "ideas take", "See All", "SELECTED WORK", "EXPERTISE", "THE LAB", "Enter the lab", "Made out", "Explore the case", "Founder"];
    const EN_LEAK_CASE = ["OVERVIEW", "THE CHALLENGE", "THE CONCEPT", "OTHER PROJECTS", "Explore more", "Director's Note"];
    const EN_LEAK_CONTACT = ["DIRECT EMAIL", "AVAILABILITY", "STUDIO BASE", "Send an email", "Copy email", "DISCIPLINES", "CHANNELS", "Have an idea"];
    const EN_LEAK_LOFT = ["Walk the Room", "Resume Room", "Open Portfolio", "Interactive 3D", "Sound o", "Mouse", "Night", "Sunset", "Portfolio", "WASD move", "Click to resume"];

    const leakScan = async (selectors, words) =>
      await page.evalJS(`(() => {
        const sels = ${JSON.stringify(selectors)};
        const words = ${JSON.stringify(words)};
        const text = sels.map((s) => Array.from(document.querySelectorAll(s)).map((el) => el.textContent || '').join(' ')).join(' ');
        return words.filter((w) => text.includes(w));
      })()`);

    const dict = async () =>
      await page.evalJS(`(() => {
        const I = window.TITIK_GUGAT_I18N;
        const ui = I.resolvePortfolio(window.TITIK_GUGAT_PORTFOLIO, 'id').ui;
        const ls = I.getLoftStrings('id');
        return { ui, ls: Object.assign({}, ls, { formatSitHint: null }) };
      })()`);

    const overlapRects = (a, b) =>
      Boolean(a && b && !(a.right <= b.left + 1 || b.right <= a.left + 1 || a.bottom <= b.top + 1 || b.bottom <= a.top + 1));

    /* D1: Fresh HTTP load in EN, manual standalone edits preserved */
    await page.setViewport(1440, 900, false);
    await page.navigate(`${baseUrl}/index.html`);
    await page.evalJS(`(() => { try { localStorage.removeItem('tg_lang'); } catch (e) {} return true; })()`);
    await page.navigate(`${baseUrl}/index.html`);
    await page.waitForLoftReady();
    const enMenu = await page.evalJS(`({
      lang: document.documentElement.lang,
      meta: document.querySelector('#menu .m-meta > span')?.textContent?.trim() || '',
      metaAll: document.querySelector('#menu .m-meta')?.textContent || '',
      headline: document.querySelector('#menu .m-headline')?.textContent?.trim() || '',
      enActive: Boolean(document.querySelector('#mLangSwitch [data-lang-set="en"].is-active'))
    })`);
    check(
      enMenu.lang === "en" && enMenu.meta === "Jakarta" && !/3D Studio/.test(enMenu.metaAll) && enMenu.headline === "Interactive 3D" && enMenu.enActive,
      "D1: EN #menu keeps the manual edits (Jakarta only, 'Interactive 3D') with EN toggle active",
      JSON.stringify(enMenu)
    );

    /* D2: Switch to ID from #menu */
    await page.clickSelector('#mLangSwitch [data-lang-set="id"]');
    await sleep(220);
    const D = await dict();
    const idMenu = await page.evalJS(`(() => {
      const m = document.getElementById('menu');
      const els = ['.m-logo', '.m-meta', '.m-headline', '.mb', '.mshots'].map((s) => m.querySelector(s)).filter(Boolean);
      const rects = els.map((e) => e.getBoundingClientRect());
      let overlaps = 0;
      for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) {
        const a = rects[i], b = rects[j];
        if (!(a.right <= b.left + 1 || b.right <= a.left + 1 || a.bottom <= b.top + 1 || b.bottom <= a.top + 1)) overlaps++;
      }
      return {
        lang: document.documentElement.lang,
        loftLang: window.__loft.getLang ? window.__loft.getLang() : '',
        stored: (() => { try { return localStorage.getItem('tg_lang'); } catch (e) { return 'ERR'; } })(),
        headline: m.querySelector('.m-headline')?.textContent?.trim() || '',
        body: m.querySelector('.m-actions p')?.textContent?.trim() || '',
        walk: document.getElementById('mWalk')?.textContent?.trim() || '',
        port: document.querySelector('#mPort > span')?.textContent?.trim() || '',
        idActive: Boolean(document.querySelector('#mLangSwitch [data-lang-set="id"].is-active')),
        idPressed: document.querySelector('#mLangSwitch [data-lang-set="id"]')?.getAttribute('aria-pressed'),
        overlaps,
        docW: document.documentElement.scrollWidth
      };
    })()`);
    check(
      idMenu.lang === "id" && idMenu.loftLang === "id" && idMenu.stored === "id" &&
        idMenu.headline === D.ls.menuHeadline && idMenu.body === D.ls.menuBody &&
        idMenu.walk === D.ls.walkRoom && idMenu.port === D.ls.openPortfolio &&
        idMenu.idActive && idMenu.idPressed === "true" && idMenu.overlaps === 0 && idMenu.docW <= 1440,
      "D2: Clicking ID on #menu localizes headline/body/CTAs, persists tg_lang=id, sets <html lang=id>, zero overlap",
      JSON.stringify(idMenu)
    );
    const loftMenuLeaks = await leakScan(["#menu"], EN_LEAK_LOFT);
    check(loftMenuLeaks.length === 0, "D2: Zero English leftovers in ID #menu", JSON.stringify(loftMenuLeaks));
    await page.screenshot("loft-menu-id.jpg");

    /* D3: Walk HUD in ID */
    await page.clickSelector("#mWalk");
    await page.waitFor(
      `window.__loft?.S?.mode === 'walk' && !document.getElementById('hud')?.classList.contains('off') && parseFloat(getComputedStyle(document.getElementById('hud')).opacity) >= 0.98`,
      { timeout: 45000, interval: 60, label: "ID walk mode #hud active" }
    );
    const idHud = await page.evalJS(`(() => {
      const first = (id) => document.getElementById(id)?.firstChild?.nodeValue || '';
      const kbd = (id) => document.getElementById(id)?.querySelector('kbd')?.textContent || '';
      const barR = document.getElementById('bar')?.getBoundingClientRect();
      const sw = document.getElementById('hudLangSwitch');
      const swR = sw?.getBoundingClientRect();
      const portR = document.getElementById('bPort')?.getBoundingClientRect();
      const sndBtn = document.getElementById('bSnd');
      return {
        dn: first('bDN'), sndAria: sndBtn?.getAttribute('aria-label') || '', sndText: sndBtn?.textContent?.trim() || '', mouse: first('bMouse'), port: first('bPort'),
        kbds: [kbd('bDN'), kbd('bMouse'), kbd('bPort')],
        help: document.getElementById('help')?.textContent || '',
        use: document.getElementById('use')?.textContent || '',
        idActive: Boolean(document.querySelector('#hudLangSwitch [data-lang-set="id"].is-active')),
        swH: swR ? Math.round(swR.height) : 0,
        portH: portR ? Math.round(portR.height) : 0,
        hudLogoRemoved: !document.getElementById('tag') && !document.getElementById('hudLogoImg'),
        barRight: barR ? Math.round(barR.right) : 9999
      };
    })()`);
    check(
      D.ls.tod.includes(idHud.dn) && (idHud.sndAria.startsWith(D.ls.soundOn) || idHud.sndAria.startsWith(D.ls.soundOff)) && idHud.sndText === "" &&
        (idHud.mouse === D.ls.mouseOn || idHud.mouse === D.ls.mouseOff || idHud.mouse === D.ls.mouseInit) &&
        idHud.port === D.ls.portfolioBtn && JSON.stringify(idHud.kbds) === JSON.stringify(["N", "Ctrl", "P"]) &&
        idHud.use === D.ls.useBtn && idHud.idActive && Math.abs(idHud.swH - idHud.portH) <= 2 &&
        idHud.hudLogoRemoved && idHud.barRight <= 1440,
      "D3: ID #hud localizes Day/Mouse/Portfolio + speaker icon aria-label, removes top-left logo, lang switch matches .hb height",
      JSON.stringify(idHud)
    );
    const hudLeaks = await leakScan(["#bar", "#help", "#use"], EN_LEAK_LOFT);
    check(hudLeaks.length === 0, "D3: Zero English leftovers in ID #hud", JSON.stringify(hudLeaks));
    await page.screenshot("loft-hud-id.jpg");

    /* D3b: Live toggle EN <-> ID from the HUD itself */
    await page.clickSelector('#hudLangSwitch [data-lang-set="en"]');
    await sleep(180);
    const hudEn = await page.evalJS(`({ lang: document.documentElement.lang, port: document.getElementById('bPort')?.firstChild?.nodeValue || '', dn: document.getElementById('bDN')?.firstChild?.nodeValue || '' })`);
    await page.clickSelector('#hudLangSwitch [data-lang-set="id"]');
    await sleep(180);
    const hudId = await page.evalJS(`({ lang: document.documentElement.lang, port: document.getElementById('bPort')?.firstChild?.nodeValue || '' })`);
    check(
      hudEn.lang === "en" && hudEn.port === "Portfolio" && ["Sunset", "Night", "Day"].includes(hudEn.dn) && hudId.lang === "id" && hudId.port === D.ls.portfolioBtn,
      "D3b: HUD lang switch toggles EN <-> ID live without leaving walk mode",
      JSON.stringify({ hudEn, hudId })
    );

    /* D4: Payphone modal in ID */
    await page.evalJS(`window.__loft.openPhone()`);
    await page.waitFor(`document.getElementById('phoneModal')?.classList.contains('on') && window.__loft.S.mode === 'phone'`, { timeout: 8000, label: "ID payphone open" });
    await sleep(300);
    const idPhone = await page.evalJS(`({
      badge: document.getElementById('pBadgeText')?.textContent || '',
      dot: Boolean(document.querySelector('#pBadge > i')),
      close: document.getElementById('pClose')?.textContent?.trim() || '',
      title: document.getElementById('phoneTitle')?.textContent?.trim() || '',
      sub: document.querySelector('#phoneModal .psub')?.textContent?.trim() || '',
      copy: document.getElementById('pCopy')?.textContent?.trim() || '',
      foot: document.querySelector('#phoneModal .pfoot span')?.textContent || ''
    })`);
    await page.screenshot("loft-payphone-id.jpg");
    await page.clickSelector("#pCopy");
    await sleep(260);
    const copiedPhone = await page.evalJS(`document.getElementById('pCopy')?.textContent?.trim() || ''`);
    check(
      idPhone.badge === D.ls.phoneBadge && idPhone.dot && idPhone.close === D.ls.phoneClose && idPhone.title === D.ls.phoneTitle &&
        idPhone.sub === D.ls.phoneSub && idPhone.copy === D.ls.copy && idPhone.foot === D.ls.phoneFoot && copiedPhone === D.ls.copied,
      "D4: ID payphone modal fully localized (badge dot preserved) and Copy flips to localized copied state",
      JSON.stringify({ idPhone, copiedPhone })
    );
    await page.clickSelector("#pClose");
    await page.waitFor(`window.__loft.S.mode === 'walk'`, { timeout: 8000, label: "ID payphone closed -> walk" });

    /* D5: Escape -> #menu shows localized Resume label */
    await page.pressEscape();
    await page.waitFor(`window.__loft?.S?.mode === 'menu' && !document.getElementById('menu')?.classList.contains('off')`, { timeout: 20000, label: "ID Escape -> #menu" });
    const idResume = await page.evalJS(`document.getElementById('mWalk')?.textContent?.trim() || ''`);
    check(idResume === D.ls.resumeRoom, "D5: Escape in ID updates #mWalk to localized resume label", `label="${idResume}"`);

    /* D6: Portfolio opens in ID (language carried from room into #site) */
    await page.clickSelector("#mPort");
    await page.waitFor(
      `window.__loft.S.mode === "portfolio" && document.getElementById('site')?.classList.contains('on') && document.getElementById('sfPreloader')?.classList.contains('is-done')`,
      { timeout: 60000, label: "ID portfolio open + preloader done" }
    );
    await sleep(300);
    await page.scrollTopAndExpandHeader();
    const idHome = await page.evalJS(`(() => {
      const txt = (s) => document.querySelector(s)?.textContent?.replace(/\\s+/g, ' ').trim() || '';
      const navLabels = Array.from(document.querySelectorAll('#sfHeader .sf-top-nav [data-sf-route] .sf-roll-line:first-child')).map((e) => e.textContent);
      const expTitles = Array.from(document.querySelectorAll('#sfMain .sf-exp-item')).map((e) => e.textContent.trim());
      return {
        lang: document.documentElement.lang,
        portLang: window.__loft.portfolio.getLang ? window.__loft.portfolio.getLang() : '',
        navLabels,
        backRoom: document.querySelector('#sfBackRoom .sf-roll-line')?.textContent || '',
        topSwitchActive: Boolean(document.querySelector('#sfTopLangSwitch [data-lang-set="id"].is-active')),
        hero: txt('#sfMain .sf-hero-heading'),
        heroCta: document.querySelector('#sfMain .sf-hero-cta .sf-roll-line')?.textContent || '',
        tags: txt('#sfMain .sf-hero-services'),
        casesLabel: txt('#sfMain .sf-cases-label'),
        filterAll: document.querySelector('#sfMain .sf-work-filter[data-sf-filter-key="all"] span:first-child')?.textContent?.trim() || '',
        expKicker: txt('#sfMain .sf-exp-kicker'),
        expTitles,
        labLabel: txt('#sfMain .sf-home-lab-head .sf-label-upper'),
        labCta: document.querySelector('#sfMain .sf-home-lab-foot .sf-roll-line')?.textContent || '',
        footerCta: txt('#sfFooter .sf-footer-cta-heading'),
        credit: txt('#sfFooter .sf-footer-credit'),
        visionRole: txt('#sfMain .sf-vision .sf-author-role'),
        webgl: window.__loft.portfolio.getActiveWebGLCount(),
        warpActive: Boolean(document.querySelector('#sfVisionWarp canvas'))
      };
    })()`);
    check(
      idHome.lang === "id" && idHome.portLang === "id" &&
        JSON.stringify(idHome.navLabels) === JSON.stringify([D.ui.navWork, D.ui.navLab, D.ui.navContact]) &&
        idHome.backRoom === D.ui.backRoom && idHome.topSwitchActive,
      "D6: ID portfolio header nav (Karya/Eksperimen/Kontak/Ruang 3D) with ID switch active, language carried over from room",
      JSON.stringify({ lang: idHome.lang, nav: idHome.navLabels, backRoom: idHome.backRoom })
    );
    check(
      idHome.hero === "Saat gagasan menemukan wujudnya" && idHome.heroCta === "Hubungi kami" && /DESAIN GERAK/.test(idHome.tags) && /SINEMA/.test(idHome.tags) &&
        idHome.casesLabel === D.ui.selectedWorkLabel && idHome.filterAll === D.ui.workFilterAll && idHome.expKicker === D.ui.expertiseKicker &&
        idHome.expTitles.length === 6 && idHome.expTitles[0] === "Grafika 3D" && idHome.expTitles[5] === "Animasi Generatif" &&
        idHome.labLabel === "RUANG EKSPERIMEN" && idHome.labCta === "Masuk ruang eksperimen" &&
        idHome.footerCta.replace(/\s+/g, "") === D.ui.footerCtaLines.join("").replace(/\s+/g, "") && /Hak Cipta Dilindungi/.test(idHome.credit) && idHome.visionRole === "Pendiri & Pengarah Kreatif",
      "D6: ID Home renders native Indonesian hero, selected work, expertise, lab teaser, vision role and footer",
      JSON.stringify(idHome)
    );
    check(idHome.webgl <= 2 && idHome.webgl >= 1 && idHome.warpActive, "D6: ID Home WebGL warp + ribbon mounted with active contexts <= 2", `webgl=${idHome.webgl}`);
    const homeLeaks = await leakScan(["#sfHeader", "#sfMain", "#sfFooter"], EN_LEAK_SHELL.concat(EN_LEAK_HOME));
    check(homeLeaks.length === 0, "D6: Zero English UI leftovers on ID Home", JSON.stringify(homeLeaks));
    const idHomeImgs = await page.waitForAllSiteImages();
    const idHomeOv = await page.checkOverflow();
    check(idHomeImgs.broken.length === 0 && idHomeImgs.fallbacks === 0 && idHomeOv.ok, "D6: ID Home 100% images decode & zero horizontal overflow", JSON.stringify({ broken: idHomeImgs.broken.length, ov: idHomeOv }));
    await page.scrollTopAndExpandHeader();
    await page.screenshot("home-y0-id.jpg");

    /* D7: Live mid-page toggle ID -> EN -> ID while scrolled; scroll preserved, zero WebGL leaks */
    await page.scrollSiteTo(920, 300);
    await page.waitForScrolledSettled();
    await sleep(500);
    await page.screenshot("home-vision-id.jpg");
    const y0 = await page.evalJS(`document.getElementById('site').scrollTop`);
    await page.clickSelector('#sfCompactLangSwitch [data-lang-set="en"]', { scroll: false });
    await sleep(350);
    const afterEn = await page.evalJS(`({
      lang: document.documentElement.lang,
      y: document.getElementById('site').scrollTop,
      webgl: window.__loft.portfolio.getActiveWebGLCount(),
      hero: document.querySelector('#sfMain .sf-hero-heading')?.textContent?.replace(/\\s+/g, ' ').trim() || '',
      quote: document.querySelector('#sfMain .sf-vision-quote')?.textContent || '',
      mark: Number(parseFloat(getComputedStyle(document.querySelector('#sfScrollLogoBtn .sf-logo-mark')).opacity).toFixed(2)),
      scrolled: document.getElementById('sfHeader')?.classList.contains('is-scrolled'),
      enActive: Boolean(document.querySelector('#sfCompactLangSwitch [data-lang-set="en"].is-active'))
    })`);
    await page.clickSelector('#sfCompactLangSwitch [data-lang-set="id"]', { scroll: false });
    await sleep(350);
    const afterId = await page.evalJS(`({
      lang: document.documentElement.lang,
      y: document.getElementById('site').scrollTop,
      webgl: window.__loft.portfolio.getActiveWebGLCount(),
      quote: document.querySelector('#sfMain .sf-vision-quote')?.textContent || '',
      warps: document.querySelectorAll('#sfVisionWarp canvas').length,
      ribbons: document.querySelectorAll('#sfHeroRibbon canvas').length
    })`);
    check(
      afterEn.lang === "en" && /Where/.test(afterEn.hero) && /^I want every piece/.test(afterEn.quote) && afterEn.enActive &&
        Math.abs(afterEn.y - y0) <= 24 && afterEn.webgl <= 2 && afterEn.mark >= 0.95 && afterEn.scrolled,
      "D7: Live ID -> EN switch while scrolled re-renders copy, keeps scroll (<=24px), keeps TG mark state, WebGL <= 2",
      JSON.stringify({ y0, afterEn })
    );
    check(
      afterId.lang === "id" && /^Setiap karya/.test(afterId.quote) && Math.abs(afterId.y - y0) <= 24 && afterId.webgl <= 2 && afterId.warps <= 1 && afterId.ribbons <= 1,
      "D7: Live EN -> ID switch back keeps scroll and leaves no duplicated canvases or leaked WebGL contexts",
      JSON.stringify({ y0, afterId })
    );

    /* D8: Compact desktop dropdown fits Indonesian labels */
    await page.clickSelector("#sfMenuToggle", { scroll: false });
    await page.waitFor(
      `(() => {
        const m = document.getElementById('sfDesktopMenu');
        const sw = document.getElementById('sfCompactLangSwitch');
        return Boolean(
          m && m.classList.contains('is-open') &&
          sw && sw.inert === true &&
          parseFloat(getComputedStyle(sw).opacity) <= 0.05
        );
      })()`,
      { timeout: 6000, interval: 40, label: "ID compact dropdown open & compact lang switch hidden" }
    );
    const idDmenu = await page.evalJS(`(() => {
      const items = Array.from(document.querySelectorAll('#sfDesktopMenu .sf-dmenu-item'));
      const menu = document.getElementById('sfDesktopMenu');
      const sw = document.getElementById('sfCompactLangSwitch');
      const r = menu.getBoundingClientRect();
      const logoR = document.getElementById('sfScrollLogoBtn').getBoundingClientRect();
      return {
        open: menu.classList.contains('is-open'),
        labels: items.map((i) => i.textContent.replace(/\\s+/g, ' ').trim()),
        clipped: items.filter((i) => i.scrollWidth > i.clientWidth + 1 || i.getBoundingClientRect().height > 24).length,
        right: Math.round(r.right),
        overlapsLogo: !(r.right <= logoR.left || logoR.right <= r.left || r.bottom <= logoR.top || logoR.bottom <= r.top),
        compactLangHidden: Boolean(sw && sw.inert === true && parseFloat(getComputedStyle(sw).opacity) <= 0.05)
      };
    })()`);
    await page.screenshot("home-dmenu-id.jpg");
    check(
      idDmenu.open && idDmenu.clipped === 0 && idDmenu.right <= 1440 && !idDmenu.overlapsLogo && idDmenu.compactLangHidden &&
        idDmenu.labels.some((l) => l.includes("Eksperimen")) && idDmenu.labels.some((l) => l.includes("Ruang 3D")),
      "D8: ID compact dropdown fits Eksperimen/Ruang 3D on one line with zero clipping and hides compact lang switch",
      JSON.stringify(idDmenu)
    );
    await page.pressEscape();
    await page.moveMouse(10, 450);
    await sleep(320);

    /* D8b: Clicking ID Expertise '(03) Film & Video' navigates to /work with 'videos' filter active */
    await page.evalJS(`document.getElementById('sfExpertiseSection')?.scrollIntoView({ block: 'center', behavior: 'instant' });`);
    await sleep(220);
    await page.clickSelector('[data-sf-exp-btn="2"]');
    await page.waitForRoute("/work");
    await sleep(260);
    const expWorkId = await page.evalJS(`(() => {
      const grid = document.querySelector('#sfMain [data-sf-portfolio-grid="work"]');
      const activeFilter = grid?.querySelector('.sf-work-filter.is-active');
      const cards = Array.from(grid?.querySelectorAll('.sf-work-card') || []);
      return {
        lang: document.documentElement.lang,
        route: window.__loft.portfolio.getRoute(),
        filterKey: activeFilter?.getAttribute('data-sf-filter-key') || '',
        filterLabel: activeFilter?.querySelector('span')?.textContent?.trim() || '',
        ariaPressed: activeFilter?.getAttribute('aria-pressed') || '',
        cardCount: cards.length,
        slugs: cards.map((c) => c.getAttribute('data-sf-case-slug')),
        firstCat: cards[0]?.querySelector('.sf-work-card-category')?.textContent?.trim() || '',
        webglCount: window.__loft.portfolio.getActiveWebGLCount()
      };
    })()`);
    const expWorkIdOv = await page.checkOverflow();
    check(
      expWorkId.lang === "id" &&
        expWorkId.route === "/work" &&
        expWorkId.filterKey === "videos" &&
        expWorkId.filterLabel === "Film & Video" &&
        expWorkId.ariaPressed === "true" &&
        expWorkId.cardCount === 1 &&
        expWorkId.slugs[0] === "kinetic" &&
        expWorkId.firstCat === "Film & Video" &&
        expWorkId.webglCount === 0 &&
        expWorkIdOv.ok,
      "D8b: Clicking ID Expertise '(03) Film & Video' navigates to /work with videos filter active (Film & Video), 1 card (kinetic), WebGL === 0 & zero overflow",
      JSON.stringify({ expWorkId, ov: expWorkIdOv })
    );
    await page.clickSelector('#sfMain [data-sf-portfolio-grid="work"] .sf-work-filter[data-sf-filter-key="all"]');
    await sleep(150);

    /* D9: /work and /work/kinetic in ID */
    await page.evalJS(`window.__loft.portfolio.navigate('/work', true);`);
    await page.waitForRoute("/work");
    await sleep(320);
    const idWork = await page.evalJS(`({
      label: document.querySelector('#sfMain .sf-cases-label')?.textContent || '',
      heading: document.querySelector('#sfMain .sf-cases-heading')?.textContent || '',
      filterAll: document.querySelector('#sfMain .sf-work-filter[data-sf-filter-key="all"] span:first-child')?.textContent?.trim() || '',
      firstCategory: document.querySelector('#sfMain .sf-work-card-category')?.textContent?.trim() || '',
      cardCount: document.querySelectorAll('#sfMain .sf-work-card').length
    })`);
    const workOv = await page.checkOverflow();
    check(
      idWork.label === D.ui.workLabel &&
        idWork.heading === D.ui.workHeading.join("") &&
        idWork.filterAll === D.ui.workFilterAll &&
        idWork.firstCategory === "Film & Video" &&
        idWork.cardCount === 5 &&
        workOv.ok,
      "D9: ID /work renders localized label, heading, category filters, and 5 square cards with zero overflow",
      JSON.stringify(idWork)
    );
    await page.screenshot("work-id.jpg");

    await page.evalJS(`window.__loft.portfolio.navigate('/work/kinetic', true);`);
    await page.waitForRoute("/work/kinetic");
    const idCase = await page.evalJS(`(() => {
      const labels = Array.from(document.querySelectorAll('#sfMain .sf-case-detail .sf-label-upper')).map((e) => e.textContent.trim());
      return {
        labels,
        headline: document.querySelector('#sfMain .sf-cd-headline')?.textContent || '',
        concept: document.querySelector('#sfMain .sf-cd-concept-heading')?.textContent || '',
        other: document.querySelector('#sfMain .sf-cases-section .sf-cases-label')?.textContent || ''
      };
    })()`);
    const caseLeaks = await leakScan(["#sfMain"], EN_LEAK_CASE.concat(["Explore the case"]));
    const caseOv = await page.checkOverflow();
    check(
      idCase.labels.includes(D.ui.projectLabel) && idCase.labels.includes(D.ui.overviewLabel) && idCase.labels.includes(D.ui.challengeLabel) &&
        idCase.labels.includes(D.ui.conceptLabel) && /^Koreografi sinema/.test(idCase.headline) && /cahaya/.test(idCase.concept) &&
        idCase.other === D.ui.otherProjectsLabel && caseLeaks.length === 0 && caseOv.ok,
      "D9: ID /work/kinetic renders native case study copy, section labels and other projects with zero English leftovers",
      JSON.stringify({ idCase, caseLeaks })
    );
    await page.screenshot("case-kinetic-id.jpg");

    /* D10: /lab lightbox in ID, live switch while lightbox is open */
    await page.evalJS(`window.__loft.portfolio.navigate('/lab', true);`);
    await page.waitForRoute("/lab");
    const labHead = await page.evalJS(`document.querySelector('#sfMain .sf-lab-header h1')?.textContent || ''`);
    await page.clickSelector('#sfMain .sf-lab-cell[data-sf-lab-idx="0"]');
    await sleep(320);
    const lbId = await page.evalJS(`({
      open: document.getElementById('sfLightbox')?.classList.contains('is-open'),
      title: document.getElementById('sfLbTitle')?.textContent || '',
      caption: document.getElementById('sfLbCaption')?.textContent || '',
      y: document.getElementById('site').scrollTop
    })`);
    await page.evalJS(`window.TITIK_GUGAT_I18N.setLang('en')`);
    await sleep(300);
    const lbEn = await page.evalJS(`({
      open: document.getElementById('sfLightbox')?.classList.contains('is-open'),
      title: document.getElementById('sfLbTitle')?.textContent || '',
      y: document.getElementById('site').scrollTop
    })`);
    await page.evalJS(`window.TITIK_GUGAT_I18N.setLang('id')`);
    await sleep(300);
    await page.pressEscape();
    await sleep(300);
    check(
      labHead === D.ui.labTitle && lbId.open && lbId.title === "Studi Kilau Ferofluida" && /magnetik/.test(lbId.caption) &&
        lbEn.open && lbEn.title === "Ferrofluid Specular Study" && Math.abs(lbEn.y - lbId.y) <= 2,
      "D10: ID /lab lightbox shows Indonesian plate copy and re-localizes live while open with zero scroll jump",
      JSON.stringify({ labHead, lbId, lbEn })
    );

    /* D11: /contact in ID */
    await page.evalJS(`window.__loft.portfolio.navigate('/contact', true);`);
    await page.waitForRoute("/contact");
    const idContact = await page.evalJS(`(() => {
      const labels = Array.from(document.querySelectorAll('#sfMain .sf-contact-layout .sf-label-upper')).map((e) => e.textContent.trim());
      const expectedEmail = String(window.TITIK_GUGAT_PORTFOLIO?.brand?.email || 'hello@titikgugat.my.id').trim();
      return {
        labels,
        heading: document.querySelector('#sfMain .sf-contact-heading')?.textContent || '',
        send: document.querySelector('#sfMain .sf-contact-cta .sf-roll-line')?.textContent || '',
        copy: document.getElementById('sfCopyEmailBtn')?.textContent?.trim() || '',
        mailto: document.getElementById('sfContactEmailLink')?.getAttribute('href') || '',
        expectedMailto: 'mailto:' + expectedEmail,
        forms: document.querySelectorAll('#site form, #site input, #site textarea').length
      };
    })()`);
    await page.screenshot("contact-id.jpg");
    await page.clickSelector("#sfCopyEmailBtn");
    await sleep(260);
    const idCopied = await page.evalJS(`document.getElementById('sfCopyEmailBtn')?.textContent?.trim() || ''`);
    const contactLeaks = await leakScan(["#sfMain"], EN_LEAK_CONTACT);
    const contactOv = await page.checkOverflow();
    check(
      ["KONTAK", "BASIS STUDIO", "KETERSEDIAAN", "SUREL LANGSUNG", D.ui.disciplinesLabel, D.ui.channelsLabel].every((l) => idContact.labels.includes(l)) &&
        idContact.heading === "Punya gagasan?Mari kita wujudkan." && idContact.send === D.ui.sendEmail && idContact.copy === D.ui.copyEmail &&
        idCopied === D.ui.copied && idContact.mailto === idContact.expectedMailto && !idContact.mailto.includes("%40") && idContact.forms === 0 && contactLeaks.length === 0 && contactOv.ok,
      "D11: ID /contact renders native labels, Kirim surel / Salin surel -> Tersalin, zero forms, zero English leftovers",
      JSON.stringify({ idContact, idCopied, contactLeaks })
    );
    check(
      logBuckets.consoleErrors.length === 0 && logBuckets.exceptions.length === 0 && logBuckets.localRequestFailures.length === 0,
      "D11: Zero console/runtime/network errors across desktop ID flow",
      `console=${logBuckets.consoleErrors.join(" | ")}, ex=${logBuckets.exceptions.join(" | ")}`
    );

    /* D12: Back to room in ID clears WebGL and keeps HUD localized */
    await page.evalJS(`window.__loft.portfolio.navigate('/', true);`);
    await page.waitForRoute("/");
    await page.scrollTopAndExpandHeader();
    await page.clickSelector("#sfBackRoom");
    await page.waitFor(`window.__loft.S.mode === "walk"`, { timeout: 30000, label: "ID Back to 3D Room -> walk" });
    const idBack = await page.evalJS(`({ webgl: window.__loft.portfolio.getActiveWebGLCount(), port: document.getElementById('bPort')?.firstChild?.nodeValue || '', lang: document.documentElement.lang })`);
    check(idBack.webgl === 0 && idBack.port === D.ls.portfolioBtn && idBack.lang === "id", "D12: ID Back to 3D Room clears WebGL (0) and HUD stays Indonesian", JSON.stringify(idBack));

    /* D13: Mobile 390x844 in ID (persistence after reload via tg_lang) */
    await page.setViewport(390, 844, true);
    await page.navigate(`${baseUrl}/index.html`);
    await page.waitForLoftReady();
    const mobMenu = await page.evalJS(`(() => {
      const m = document.getElementById('menu');
      const els = ['.m-logo', '.m-meta', '.m-headline', '.mb', '.mshots'].map((s) => m.querySelector(s)).filter(Boolean);
      const rects = els.map((e) => e.getBoundingClientRect());
      let overlaps = 0;
      for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) {
        const a = rects[i], b = rects[j];
        if (!(a.right <= b.left + 1 || b.right <= a.left + 1 || a.bottom <= b.top + 1 || b.bottom <= a.top + 1)) overlaps++;
      }
      return { lang: document.documentElement.lang, headline: m.querySelector('.m-headline')?.textContent || '', overlaps, docW: document.documentElement.scrollWidth, maxRight: Math.max(...rects.map((r) => r.right)) };
    })()`);
    check(
      mobMenu.lang === "id" && mobMenu.headline === D.ls.menuHeadline && mobMenu.overlaps === 0 && mobMenu.docW <= 390 && mobMenu.maxRight <= 390,
      "D13 (Mobile 390x844): ID persists after reload; #menu fits with zero overlap",
      JSON.stringify(mobMenu)
    );
    await page.screenshot("mobile-menu-id.jpg");
    await page.clickSelector("#mPort");
    await page.waitFor(
      `window.__loft.S.mode === "portfolio" && document.getElementById('site')?.classList.contains('on') && document.getElementById('sfPreloader')?.classList.contains('is-done')`,
      { timeout: 60000, label: "Mobile ID portfolio open" }
    );
    await sleep(300);
    await page.scrollTopAndExpandHeader();
    const mobHome = await page.evalJS(`(() => {
      const nav = document.querySelector('#sfHeader .sf-top-nav').getBoundingClientRect();
      const logo = document.getElementById('sfScrollLogoBtn').getBoundingClientRect();
      const hero = document.querySelector('#sfMain .sf-hero-heading').getBoundingClientRect();
      const sw = document.getElementById('sfTopLangSwitch').getBoundingClientRect();
      const ov = (a, b) => !(a.right <= b.left + 1 || b.right <= a.left + 1 || a.bottom <= b.top + 1 || b.bottom <= a.top + 1);
      return {
        navHero: ov(nav, hero), logoNav: ov(logo, nav), logoHero: ov(logo, hero),
        swVisible: sw.width > 20 && sw.right <= 390,
        heroLines: Math.round(hero.height / 30),
        docW: document.documentElement.scrollWidth, siteW: document.getElementById('site').scrollWidth
      };
    })()`);
    check(
      !mobHome.navHero && !mobHome.logoNav && !mobHome.logoHero && mobHome.swVisible && mobHome.docW <= 390 && mobHome.siteW <= 390,
      "D13 (Mobile 390x844): ID Home y=0 header nav + lang switch never overlap logo or hero heading, zero overflow",
      JSON.stringify(mobHome)
    );
    await page.screenshot("mobile-home-id.jpg");
    await page.scrollSiteTo(420, 200);
    await page.waitForScrolledSettled();
    await page.clickSelector("#sfMenuToggle", { scroll: false, touch: true });
    await sleep(360);
    const mobDrawer = await page.evalJS(`(() => {
      const dr = document.getElementById('sfDrawer');
      const sw = document.getElementById('sfDrawerLangSwitch');
      const cl = document.getElementById('sfDrawerClose');
      const swR = sw?.getBoundingClientRect(), clR = cl?.getBoundingClientRect();
      return {
        open: dr.classList.contains('is-open'),
        idActive: Boolean(document.querySelector('#sfDrawerLangSwitch [data-lang-set="id"].is-active')),
        links: Array.from(dr.querySelectorAll('.sf-drawer-link .sf-roll-line:first-child')).map((e) => e.textContent),
        cta: dr.querySelector('.sf-drawer-cta .sf-roll-line')?.textContent || '',
        room: dr.querySelector('.sf-drawer-room')?.textContent || '',
        close: cl?.querySelector('span')?.textContent || '',
        swClose: Boolean(swR && clR && !(swR.right <= clR.left || clR.right <= swR.left || swR.bottom <= clR.top || clR.bottom <= swR.top)),
        swRight: swR ? Math.round(swR.right) : 999
      };
    })()`);
    await page.screenshot("mobile-drawer-id.jpg");
    check(
      mobDrawer.open && mobDrawer.idActive && JSON.stringify(mobDrawer.links) === JSON.stringify([D.ui.navWork, D.ui.navLab, D.ui.navContact]) &&
        mobDrawer.cta === D.ui.getInTouch && mobDrawer.room === D.ui.backRoom && mobDrawer.close === D.ui.close && !mobDrawer.swClose && mobDrawer.swRight <= 390,
      "D13 (Mobile 390x844): ID drawer is localized and holds the lang switch beside Close with zero overlap",
      JSON.stringify(mobDrawer)
    );
    await page.clickSelector('#sfDrawerLangSwitch [data-lang-set="en"]', { scroll: false, touch: true });
    await sleep(320);
    const mobDrawerEn = await page.evalJS(`({
      lang: document.documentElement.lang,
      open: document.getElementById('sfDrawer').classList.contains('is-open'),
      links: Array.from(document.querySelectorAll('#sfDrawer .sf-drawer-link .sf-roll-line:first-child')).map((e) => e.textContent),
      siteW: document.getElementById('site').scrollWidth
    })`);
    check(
      mobDrawerEn.lang === "en" && mobDrawerEn.open && JSON.stringify(mobDrawerEn.links) === JSON.stringify(["Work", "Lab", "Contact"]) && mobDrawerEn.siteW <= 390,
      "D13 (Mobile 390x844): Toggling EN inside the open drawer re-localizes live and keeps the drawer open",
      JSON.stringify(mobDrawerEn)
    );
    await page.pressEscape();
    await sleep(260);
    await page.evalJS(`window.TITIK_GUGAT_I18N.setLang('id')`);
    await sleep(200);
    for (const route of ["/work", "/work/kinetic", "/lab", "/contact"]) {
      await page.evalJS(`window.__loft.portfolio.navigate(${JSON.stringify(route)}, true);`);
      await page.waitForRoute(route);
      const ov = await page.checkOverflow();
      check(ov.ok, `D13 (Mobile 390x844): ID zero horizontal overflow on ${route}`, `site=${ov.siteScrollWidth}/${ov.siteClientWidth}`);
    }
    check(
      logBuckets.consoleErrors.length === 0 && logBuckets.exceptions.length === 0 && logBuckets.localRequestFailures.length === 0,
      "D13 (Mobile 390x844): Zero console/runtime/network errors in ID flow",
      `console=${logBuckets.consoleErrors.join(" | ")}, ex=${logBuckets.exceptions.join(" | ")}`
    );
    await page.evalJS(`(() => { try { localStorage.removeItem('tg_lang'); } catch (e) {} return true; })()`);

    /* D14: Standalone file:// in ID */
    await page.setViewport(1440, 900, false);
    await page.navigate(pathToFileURL(STANDALONE_HTML).href);
    await page.waitForLoftReady();
    await page.clickSelector('#mLangSwitch [data-lang-set="id"]');
    await sleep(220);
    await page.clickSelector("#mPort");
    await page.waitFor(
      `window.__loft.S.mode === "portfolio" && document.getElementById('site')?.classList.contains('on') && document.getElementById('sfPreloader')?.classList.contains('is-done')`,
      { timeout: 60000, label: "Standalone ID portfolio open" }
    );
    await sleep(300);
    const stIdHome = await page.evalJS(`({
      lang: document.documentElement.lang,
      hero: document.querySelector('#sfMain .sf-hero-heading')?.textContent?.replace(/\\s+/g, ' ').trim() || '',
      webgl: window.__loft.portfolio.getActiveWebGLCount()
    })`);
    const stIdImgs = await page.waitForAllSiteImages({ requireDataUri: true });
    check(
      stIdHome.lang === "id" && stIdHome.hero === "Saat gagasan menemukan wujudnya" && stIdHome.webgl <= 2 &&
        stIdImgs.broken.length === 0 && stIdImgs.nonDataUri.length === 0,
      "D14: Standalone file:// ID Home localized with inline base64 images and WebGL <= 2",
      JSON.stringify({ stIdHome, broken: stIdImgs.broken.length, nonData: stIdImgs.nonDataUri.length })
    );
    await page.evalJS(`window.__loft.portfolio.navigate('/contact', true);`);
    await page.waitForRoute("/contact");
    await page.clickSelector("#sfCopyEmailBtn");
    await sleep(260);
    const stIdCopy = await page.evalJS(`document.getElementById('sfCopyEmailBtn')?.textContent?.trim() || ''`);
    check(stIdCopy === D.ui.copied, "D14: Standalone file:// ID /contact Salin surel -> Tersalin", `label="${stIdCopy}"`);
    await page.evalJS(`window.__loft.portfolio.navigate('/', true);`);
    await page.waitForRoute("/");
    await page.scrollTopAndExpandHeader();
    await page.clickSelector("#sfBackRoom");
    await page.waitFor(`window.__loft.S.mode === "walk"`, { timeout: 30000, label: "Standalone ID Back to 3D Room" });
    const stIdBack = await page.evalJS(`({ webgl: window.__loft.portfolio.getActiveWebGLCount(), paused: window.__loft.isRenderPaused() })`);
    check(stIdBack.webgl === 0 && stIdBack.paused === false, "D14: Standalone ID Back to 3D Room clears WebGL (0) and resumes Three.js", JSON.stringify(stIdBack));
    check(
      logBuckets.consoleErrors.length === 0 && logBuckets.exceptions.length === 0 && logBuckets.localRequestFailures.length === 0,
      "D14: Standalone ID zero console/runtime/file errors",
      `console=${logBuckets.consoleErrors.join(" | ")}, ex=${logBuckets.exceptions.join(" | ")}`
    );
    await page.evalJS(`(() => { try { localStorage.removeItem('tg_lang'); } catch (e) {} return true; })()`);
    }
  } finally {
    if (cdp) await cdp.close();
    await chrome.cleanup();
    await new Promise((resolve) => server.close(() => resolve()));
  }
}

runSuite()
  .catch((err) => {
    record(false, "Unhandled test runner error", err?.stack || String(err));
  })
  .finally(() => {
    const passed = results.filter((r) => r.passed).length;
    const failed = results.filter((r) => !r.passed).length;
    console.log(`\nCaptured ${capturedShots.length} screenshots in: ${SCREENSHOT_DIR}`);
    console.log(`=== QA SUMMARY: ${passed} passed, ${failed} failed (total ${results.length}) ===`);
    if (failed > 0) {
      process.exitCode = 1;
    }
  });
