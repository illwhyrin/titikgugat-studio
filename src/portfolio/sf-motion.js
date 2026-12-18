/**
 * Titik Gugat - 1:1 State Form Motion & WebGL2 Shader Primitives
 * ==============================================================
 * Zero-dependency browser runtime exposing window.SFMotion:
 *   1. buildWordmarkSVG(opts) & mountScrollLogo(container, scrollEl, opts)
 *   2. mountWarpSurface(container, opts)        (WebGL2 FBM + lens + 7-tap chromatic shader)
 *   3. mountFilmGrain(hostEl, opts)             (25fps 128x128 monochrome noise overlay)
 *   4. createSmoothScroller(scrollEl, opts)     (0.87 frame-decay smooth wheel engine)
 *   5. mountCurvedRibbon(el, slides, opts)      (3D concave cylindrical wall carousel)
 *   6. mountCaseBlindsStage(wrap, scrollEl, sfSmooth, opts) (8-slat Venetian blinds stage)
 *   7. mountExpertiseScroll(sectionEl, scrollEl, opts)      (3-col synchronized glide + clip reveal)
 *   8. mountValuesScroll(sectionEl, scrollEl, opts) & runScramble(el, words, opts)
 */

(function () {
  "use strict";

  var EASE_UI = "cubic-bezier(0.23, 1, 0.32, 1)";
  var EASE_GLIDE = "cubic-bezier(0.22, 1, 0.36, 1)";
  var EASE_REVEAL = "cubic-bezier(0.77, 0, 0.175, 1)";
  var EASE_SCALE = "cubic-bezier(0.16, 1, 0.3, 1)";

  function prefersReducedMotion() {
    return (
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  }

  function hasFineHoverPointer() {
    return (
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(hover: hover) and (pointer: fine)").matches
    );
  }

  function hasFinePointer() {
    return (
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(pointer: fine)").matches
    );
  }

  function clamp(val, min, max) {
    return Math.min(max, Math.max(min, val));
  }

  function cubicInOut(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function smoothstepRange(v, start, end) {
    return cubicInOut(clamp((v - start) / Math.max(0.0001, end - start), 0, 1));
  }

  function isWindowTarget(el) {
    return !el || el === window || el === document || el === document.documentElement || el === document.body;
  }

  function getScrollTop(scrollEl) {
    if (isWindowTarget(scrollEl)) {
      return window.scrollY || window.pageYOffset || document.documentElement.scrollTop || 0;
    }
    return scrollEl.scrollTop || 0;
  }

  function setScrollTop(scrollEl, y) {
    if (isWindowTarget(scrollEl)) {
      window.scrollTo(0, y);
    } else {
      scrollEl.scrollTop = y;
    }
  }

  function getMaxScroll(scrollEl) {
    if (isWindowTarget(scrollEl)) {
      return Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    }
    return Math.max(0, scrollEl.scrollHeight - scrollEl.clientHeight);
  }

  function getViewportHeight(scrollEl) {
    if (isWindowTarget(scrollEl)) {
      return window.innerHeight || 900;
    }
    return scrollEl.clientHeight || window.innerHeight || 900;
  }

  function getViewportTop(scrollEl) {
    if (isWindowTarget(scrollEl)) {
      return 0;
    }
    return scrollEl.getBoundingClientRect().top;
  }

  function addScrollListener(scrollEl, fn, opts) {
    var target = isWindowTarget(scrollEl) ? window : scrollEl;
    target.addEventListener("scroll", fn, opts || { passive: true });
    return function () {
      target.removeEventListener("scroll", fn, opts || { passive: true });
    };
  }

  /* =========================================================================
   * 1. GLOSSY ORANGE BRAND WORDMARK + PER-GLYPH SPRITE MORPH TO TG MARK
   * ========================================================================= */

  var G_PATH_LOCAL =
    "M 248 48.2 L 236.2 48.2 C 234.6 45.2 230.4 43.4 223.8 43.4 " +
    "C 214.2 43.4 208 49.4 208 59 C 208 68.8 214.2 74.6 224.2 74.6 " +
    "C 231.4 74.6 236.4 71.8 237.6 66.2 L 237.6 64.5 L 223 64.5 " +
    "L 223 55.2 L 249 55.2 L 249 84 L 239.2 84 L 238.2 77.6 " +
    "C 234.6 82.2 229 84.6 221.8 84.6 C 206.4 84.6 196 74.4 196 59 " +
    "C 196 43.6 206.8 33.4 223.8 33.4 C 237.4 33.4 246.4 39.4 248 48.2 Z";

  var WORDMARK_GLYPHS = [
    { id: "T0", paths: ["M 2 12 H 46 V 22.5 H 30 V 62 H 18 V 22.5 H 2 Z"] },
    { id: "I1", paths: ["M 53 12 H 65 V 62 H 53 Z"] },
    { id: "T2", paths: ["M 72 12 H 116 V 22.5 H 100 V 62 H 88 V 22.5 H 72 Z"] },
    { id: "I3", paths: ["M 123 12 H 135 V 62 H 123 Z"] },
    {
      id: "K4",
      paths: [
        "M 143 12 H 155 V 62 H 143 Z",
        "M 155 33 L 174 12 H 188 L 167 35.5 L 189 62 H 174.5 L 155 39 Z"
      ]
    },
    { id: "G5", paths: [G_PATH_LOCAL] },
    {
      id: "U6",
      paths: [
        "M 257 34 H 269 V 64 C 269 70.8 273.5 74.2 281 74.2 " +
          "C 288.5 74.2 293 70.8 293 64 V 34 H 305 V 64.5 " +
          "C 305 77.5 296 84.5 281 84.5 C 266 84.5 257 77.5 257 64.5 Z"
      ]
    },
    { id: "G7", tx: 117, paths: [G_PATH_LOCAL] },
    {
      id: "A8",
      paths: [
        "M 392 34 H 404 L 424.5 84 H 411.5 L 398 48.5 L 384.5 84 H 371.5 Z",
        "M 382 64.5 H 414 V 74 H 382 Z"
      ]
    },
    { id: "T9", paths: ["M 424 34 H 468 V 44.5 H 452 V 84 H 440 V 44.5 H 424 Z"] }
  ];

  var MIDDLE_GLYPH_IDS = ["I1", "T2", "I3", "K4", "U6", "G7", "A8", "T9"];

  var BRAND_WORD_W = 873;
  var BRAND_WORD_H = 338;
  var BRAND_ATLAS_W = 1022;
  var BRAND_ATLAS_H = 376;
  var BRAND_MARK_W = 360;
  var BRAND_MARK_H = 268;
  var BRAND_MARK_DOT_X = 0.549;
  var BRAND_MARK_DOT_Y = 0.4654;

  var BRAND_ATLAS_GLYPHS = [
    { id: "T0", ax: 16, ay: 16, w: 160, h: 150, gx: 67, gy: 0 },
    { id: "I1", ax: 192, ay: 16, w: 56, h: 150, gx: 233, gy: 0 },
    { id: "T2", ax: 264, ay: 16, w: 143, h: 150, gx: 297, gy: 0 },
    { id: "I3", ax: 423, ay: 16, w: 56, h: 150, gx: 445, gy: 0 },
    { id: "K4", ax: 495, ay: 16, w: 181, h: 151, gx: 511, gy: 0 },
    { id: "DOT", ax: 692, ay: 16, w: 89, h: 87, gx: 680, gy: 67 },
    { id: "G5", ax: 16, ay: 183, w: 203, h: 177, gx: 0, gy: 161 },
    { id: "U6", ax: 235, ay: 183, w: 181, h: 173, gx: 203, gy: 165 },
    { id: "G7", ax: 432, ay: 183, w: 188, h: 177, gx: 383, gy: 161 },
    { id: "A8", ax: 636, ay: 183, w: 200, h: 169, gx: 559, gy: 165 },
    { id: "T9", ax: 852, ay: 183, w: 154, h: 169, gx: 719, gy: 165 }
  ];

  var BRAND_EXIT_ORDER = ["T9", "A8", "G7", "U6", "K4", "I3", "T2", "I1"];

  function safeMediaSrc(url) {
    var raw = String(url == null ? "" : url).trim();
    if (!raw) return "";
    if (/^(https?:|data:(image|video)\/)/i.test(raw)) return raw;
    if (
      raw.indexOf("./media/") === 0 &&
      typeof window !== "undefined" &&
      window.location &&
      /^https?:$/i.test(window.location.protocol || "")
    ) {
      return (window.__TG_ASSET_BASE || "/") + raw.slice(2);
    }
    if (/^(\/(?!\/)|\.\/)/i.test(raw)) return raw;
    return "";
  }

  function isOverlayElement(node) {
    return Boolean(
      node &&
      node.closest &&
      node.closest(".sf-drawer.is-open, .sf-modal-backdrop.is-open")
    );
  }

  function isPreloaderElement(node) {
    return Boolean(
      node &&
      node.closest &&
      node.closest(".sf-preloader:not(.is-done)")
    );
  }

  function escapeAttr(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/"/g, "&quot;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function buildWordmarkSVG(opts) {
    var cfg = opts || {};
    var color = cfg.color || "#ffffff";
    var label = cfg.ariaLabel || "Titik Gugat";
    var standalone = Boolean(cfg.standalone);
    var className = cfg.className ? ' class="' + escapeAttr(cfg.className) + '"' : "";
    var sizeAttrs = standalone
      ? ' xmlns="http://www.w3.org/2000/svg" width="470" height="97"'
      : ' width="100%"';

    var body = WORDMARK_GLYPHS.map(function (glyph) {
      var groupTransform = glyph.tx ? ' transform="translate(' + glyph.tx + ' 0)"' : "";
      var willChange = glyph.id === "G5" ? ' style="will-change:transform"' : "";
      var paths = glyph.paths
        .map(function (d) {
          return '<path d="' + d + '" fill="' + escapeAttr(color) + '"/>';
        })
        .join("");
      return '<g data-sf-ch="' + glyph.id + '"' + willChange + ">" +
        (groupTransform ? "<g" + groupTransform + ">" + paths + "</g>" : paths) +
        "</g>";
    }).join("");

    return (
      "<svg" +
      sizeAttrs +
      className +
      ' viewBox="0 0 470 97" fill="none" style="display:block;overflow:visible"' +
      ' role="img" aria-label="' + escapeAttr(label) + '">' +
      body +
      "</svg>"
    );
  }

  function buildMonogramSVG(opts) {
    var cfg = opts || {};
    var color = cfg.color || "#ffffff";
    var label = cfg.ariaLabel || "Titik Gugat";
    var className = cfg.className ? ' class="' + escapeAttr(cfg.className) + '"' : "";
    var tPath = WORDMARK_GLYPHS[0].paths[0];
    return (
      "<svg" +
      className +
      ' viewBox="0 10 95 76" width="100%" fill="none" style="display:block;overflow:visible"' +
      ' role="img" aria-label="' + escapeAttr(label) + '">' +
      '<path d="' + tPath + '" fill="' + escapeAttr(color) + '"/>' +
      '<g transform="translate(-158 0)"><path d="' + G_PATH_LOCAL + '" fill="' + escapeAttr(color) + '"/></g>' +
      "</svg>"
    );
  }

  function buildWordmarkHTML(opts) {
    var cfg = opts || {};
    var label = cfg.ariaLabel || "Titik Gugat";
    var src = safeMediaSrc(cfg.src);
    if (src) {
      var cls = cfg.className ? "sf-brand-wordmark-img " + cfg.className : "sf-brand-wordmark-img";
      return (
        '<img class="' +
        escapeAttr(cls) +
        '" src="' +
        escapeAttr(src) +
        '" alt="' +
        escapeAttr(label) +
        '" width="' +
        BRAND_WORD_W +
        '" height="' +
        BRAND_WORD_H +
        '" draggable="false">'
      );
    }
    return buildWordmarkSVG(cfg);
  }

  function buildMonogramHTML(opts) {
    var cfg = opts || {};
    var label = cfg.ariaLabel || "Titik Gugat";
    var src = safeMediaSrc(cfg.src);
    if (src) {
      var cls = cfg.className ? "sf-brand-mark-img " + cfg.className : "sf-brand-mark-img";
      return (
        '<img class="' +
        escapeAttr(cls) +
        '" src="' +
        escapeAttr(src) +
        '" alt="' +
        escapeAttr(label) +
        '" width="' +
        BRAND_MARK_W +
        '" height="' +
        BRAND_MARK_H +
        '" draggable="false">'
      );
    }
    return buildMonogramSVG(cfg);
  }

  function mountScrollLogo(container, scrollEl, opts) {
    if (!container) {
      return {
        update: function () {},
        snapExpanded: function () {},
        getState: function () { return { morphProgress: 0, targetProgress: 0, glyphCount: 0 }; },
        destroy: function () {}
      };
    }
    var cfg = opts || {};
    var atlasSrc = safeMediaSrc(cfg.atlasSrc);
    var markSrc = safeMediaSrc(cfg.markSrc);
    var threshold = typeof cfg.threshold === "number" ? cfg.threshold : 80;
    var distance = typeof cfg.distance === "number" ? cfg.distance : 280;
    var morphStart = typeof cfg.morphStart === "number" ? cfg.morphStart : 24;
    var reduced = prefersReducedMotion();
    var ariaLabel = cfg.ariaLabel || "Titik Gugat";

    /* Use uploaded glossy orange wordmark sprite atlas + TG mark when available */
    if (atlasSrc && markSrc) {
      var stage = container.querySelector(".sf-scroll-logo-stage");
      if (!stage) {
        stage = document.createElement("span");
        stage.className = "sf-scroll-logo-stage";
        stage.style.display = "block";
        stage.setAttribute("role", "img");
        stage.setAttribute("aria-label", ariaLabel);

        var glyphHTML = BRAND_ATLAS_GLYPHS.map(function (g) {
          var leftPct = ((g.gx / BRAND_WORD_W) * 100).toFixed(4);
          var topPct = ((g.gy / BRAND_WORD_H) * 100).toFixed(4);
          var widthPct = ((g.w / BRAND_WORD_W) * 100).toFixed(4);
          var heightPct = ((g.h / BRAND_WORD_H) * 100).toFixed(4);
          var imgLeftPct = ((-g.ax / g.w) * 100).toFixed(4);
          var imgTopPct = ((-g.ay / g.h) * 100).toFixed(4);
          var imgWidthPct = ((BRAND_ATLAS_W / g.w) * 100).toFixed(4);
          var imgHeightPct = ((BRAND_ATLAS_H / g.h) * 100).toFixed(4);
          return (
            '<span class="sf-logo-glyph" data-sf-ch="' +
            g.id +
            '" style="left:' +
            leftPct +
            "%;top:" +
            topPct +
            "%;width:" +
            widthPct +
            "%;height:" +
            heightPct +
            '%;">' +
            '<img class="sf-logo-glyph-img" src="' +
            escapeAttr(atlasSrc) +
            '" alt="" aria-hidden="true" draggable="false" style="left:' +
            imgLeftPct +
            "%;top:" +
            imgTopPct +
            "%;width:" +
            imgWidthPct +
            "%;height:" +
            imgHeightPct +
            '%;">' +
            "</span>"
          );
        }).join("");

        var markHTML =
          '<span class="sf-logo-mark">' +
          '<img class="sf-logo-mark-img" src="' +
          escapeAttr(markSrc) +
          '" alt="" aria-hidden="true" width="' +
          BRAND_MARK_W +
          '" height="' +
          BRAND_MARK_H +
          '" draggable="false">' +
          "</span>";

        stage.innerHTML = glyphHTML + markHTML;
        container.innerHTML = "";
        container.appendChild(stage);
      }

      var glyphMap = {};
      BRAND_ATLAS_GLYPHS.forEach(function (g) {
        var el = stage.querySelector('[data-sf-ch="' + g.id + '"]');
        if (el) {
          glyphMap[g.id] = { meta: g, el: el };
        }
      });
      var markEl = stage.querySelector(".sf-logo-mark");

      var rafSpriteId = 0;
      var morphP = 0;
      var targetP = 0;
      var spriteLastTs = 0;
      var spriteBootGraceUntil = performance.now() + 280;
      var spriteDestroyed = false;

      function applySpriteMorph(p) {
        var stageW = stage.offsetWidth || container.offsetWidth || 240;
        var s = stageW / BRAND_WORD_W;
        var stageH = stageW * (BRAND_WORD_H / BRAND_WORD_W);
        var markW = (markEl && markEl.offsetWidth) || (stageW < 190 ? 42 : 48);
        var markH = (markEl && markEl.offsetHeight) || (stageW < 190 ? 31 : 36);

        if (reduced) {
          var collapsedNow = p >= 0.5;
          for (var rg = 0; rg < BRAND_ATLAS_GLYPHS.length; rg++) {
            var rEntry = glyphMap[BRAND_ATLAS_GLYPHS[rg].id];
            if (rEntry) {
              rEntry.el.style.opacity = collapsedNow ? "0" : "1";
              rEntry.el.style.transform = "translate3d(0px,0px,0px) scale(1)";
            }
          }
          if (markEl) {
            markEl.style.opacity = collapsedNow ? "1" : "0";
            markEl.style.transform = "scale(1)";
          }
          return;
        }

        /* Phase 1: inner 8 glyphs stagger out cleanly right-to-left */
        for (var i = 0; i < BRAND_EXIT_ORDER.length; i++) {
          var gid = BRAND_EXIT_ORDER[i];
          var entry = glyphMap[gid];
          if (!entry) continue;
          var wStart = i * 0.042;
          var wEnd = wStart + 0.24;
          var u = smoothstepRange(p, wStart, wEnd);
          var op = 1 - u;
          var exitDx = -u * (12 + i * 2.4);
          var exitSc = 1 - 0.26 * u;
          entry.el.style.opacity = op.toFixed(4);
          entry.el.style.transform =
            "translate3d(" + exitDx.toFixed(2) + "px,0px,0px) scale(" + exitSc.toFixed(4) + ")";
        }

        /* Phase 2: T0 and G5 converge smoothly into the TG mark frame */
        var tConverge = smoothstepRange(p, 0.1, 0.78);
        var tAnchorFade = 1 - smoothstepRange(p, 0.56, 0.86);

        var t0 = glyphMap.T0;
        if (t0) {
          var t0Cx = (t0.meta.gx + t0.meta.w * 0.5) * s;
          var t0Cy = (t0.meta.gy + t0.meta.h * 0.5) * s;
          var t0TargetSc = clamp((markH * 0.48) / Math.max(12, t0.meta.h * s), 0.28, 0.58);
          var t0Dx = (markW * 0.34 - t0Cx) * tConverge;
          var t0Dy = (markH * 0.28 - t0Cy) * tConverge;
          var t0Sc = 1 + (t0TargetSc - 1) * tConverge;
          t0.el.style.opacity = tAnchorFade.toFixed(4);
          t0.el.style.transform =
            "translate3d(" + t0Dx.toFixed(2) + "px," + t0Dy.toFixed(2) + "px,0px) scale(" + t0Sc.toFixed(4) + ")";
        }

        var g5Entry = glyphMap.G5;
        if (g5Entry) {
          var g5Cx = (g5Entry.meta.gx + g5Entry.meta.w * 0.5) * s;
          var g5Cy = (g5Entry.meta.gy + g5Entry.meta.h * 0.5) * s;
          var g5TargetSc = clamp((markH * 0.68) / Math.max(12, g5Entry.meta.h * s), 0.3, 0.64);
          var g5Dx = (markW * 0.53 - g5Cx) * tConverge;
          var g5Dy = (markH * 0.54 - g5Cy) * tConverge;
          var g5Sc = 1 + (g5TargetSc - 1) * tConverge;
          g5Entry.el.style.opacity = tAnchorFade.toFixed(4);
          g5Entry.el.style.transform =
            "translate3d(" + g5Dx.toFixed(2) + "px," + g5Dy.toFixed(2) + "px,0px) scale(" + g5Sc.toFixed(4) + ")";
        }

        /* Phase 3: signature glossy orange sphere arcs cleanly into the TG mark's core */
        var dotEntry = glyphMap.DOT;
        if (dotEntry) {
          var dotCx = (dotEntry.meta.gx + dotEntry.meta.w * 0.5) * s;
          var dotCy = (dotEntry.meta.gy + dotEntry.meta.h * 0.5) * s;
          var tDot = smoothstepRange(p, 0.06, 0.82);
          var dotTargetSc = clamp((markH * 0.25) / Math.max(10, dotEntry.meta.h * s), 0.26, 0.6);
          var dotDx = (markW * BRAND_MARK_DOT_X - dotCx) * tDot;
          var dotArcLift = Math.sin(tDot * Math.PI) * (-0.2 * stageH);
          var dotDy = (markH * BRAND_MARK_DOT_Y - dotCy) * tDot + dotArcLift;
          var dotSc = 1 + (dotTargetSc - 1) * tDot;
          var dotFade = 1 - smoothstepRange(p, 0.74, 0.94);
          dotEntry.el.style.opacity = dotFade.toFixed(4);
          dotEntry.el.style.transform =
            "translate3d(" + dotDx.toFixed(2) + "px," + dotDy.toFixed(2) + "px,0px) scale(" + dotSc.toFixed(4) + ")";
        }

        /* Seamless TG mark reveal & micro-settle */
        if (markEl) {
          var markOp = smoothstepRange(p, 0.56, 0.88);
          var markT = smoothstepRange(p, 0.56, 0.94);
          var markSc = 0.88 + 0.12 * markT;
          markEl.style.opacity = markOp.toFixed(4);
          markEl.style.transform = "scale(" + markSc.toFixed(4) + ")";
        }
      }

      function stepSpriteFrame(now) {
        rafSpriteId = 0;
        if (spriteDestroyed) return;

        var ts = typeof now === "number" ? now : performance.now();
        var dt = spriteLastTs ? clamp(ts - spriteLastTs, 4, 250) : 16.67;
        spriteLastTs = ts;

        var y = getScrollTop(scrollEl);
        if (reduced) {
          targetP = y > threshold ? 1 : 0;
        } else if (y <= morphStart) {
          targetP = 0;
        } else {
          targetP = clamp((y - morphStart) / Math.max(80, distance - morphStart), 0, 1);
        }

        var inBoot = ts < spriteBootGraceUntil;
        var factor = reduced || inBoot ? 1 : 1 - Math.pow(1 - 0.2, dt / 16.67);
        morphP += (targetP - morphP) * factor;
        if (Math.abs(targetP - morphP) < 0.001) {
          morphP = targetP;
        }

        applySpriteMorph(morphP);

        if (morphP !== targetP) {
          scheduleSprite();
        } else {
          spriteLastTs = 0;
        }
      }

      function snapSpriteExpanded() {
        if (spriteDestroyed) return;
        cancelAnimationFrame(rafSpriteId);
        rafSpriteId = 0;
        spriteLastTs = 0;
        morphP = 0;
        targetP = 0;
        spriteBootGraceUntil = performance.now() + 200;
        applySpriteMorph(0);
      }

      function scheduleSprite() {
        if (!rafSpriteId && !spriteDestroyed) {
          rafSpriteId = requestAnimationFrame(stepSpriteFrame);
        }
      }

      var removeSpriteScroll = addScrollListener(scrollEl, scheduleSprite, { passive: true });
      window.addEventListener("resize", scheduleSprite, { passive: true });
      applySpriteMorph(0);
      scheduleSprite();
      var spriteInitTimers = [60, 180].map(function (ms) {
        return setTimeout(scheduleSprite, ms);
      });

      return {
        update: scheduleSprite,
        snapExpanded: snapSpriteExpanded,
        getState: function () {
          return {
            mode: "sprite",
            morphProgress: morphP,
            targetProgress: targetP,
            glyphCount: Object.keys(glyphMap).length,
            reduced: reduced
          };
        },
        destroy: function () {
          spriteDestroyed = true;
          cancelAnimationFrame(rafSpriteId);
          spriteInitTimers.forEach(clearTimeout);
          removeSpriteScroll();
          window.removeEventListener("resize", scheduleSprite);
        }
      };
    }

    /* Fallback SVG vector morph when no raster sprite atlas is configured */
    var color = cfg.color || "#ffffff";
    var baseEndScale = typeof cfg.endScale === "number" ? cfg.endScale : 0.32;
    var slideX = typeof cfg.slideX === "number" ? cfg.slideX : -158;
    var staggerMs = typeof cfg.staggerMs === "number" ? cfg.staggerMs : 35;

    var scaleWrap = container.querySelector(".sf-scroll-logo-scale");
    if (!scaleWrap) {
      scaleWrap = document.createElement("div");
      scaleWrap.className = "sf-scroll-logo-scale";
      scaleWrap.style.width = "100%";
      scaleWrap.style.transformOrigin = "0 0";
      scaleWrap.style.willChange = "transform";
      scaleWrap.innerHTML = buildWordmarkSVG({
        color: color,
        ariaLabel: ariaLabel
      });
      container.innerHTML = "";
      container.appendChild(scaleWrap);
    }

    var g5 = scaleWrap.querySelector('[data-sf-ch="G5"]');
    var middleEls = MIDDLE_GLYPH_IDS.map(function (id) {
      return scaleWrap.querySelector('[data-sf-ch="' + id + '"]');
    }).filter(Boolean);

    var rafId = 0;
    var collapsedState = null;
    var readyToSlide = false;
    var staggerTimers = [];
    var slideProgress = 0;
    var scaleProgress = 0;
    var lerpFactor = 0.22;
    var lastFrameTs = 0;
    var bootGraceUntil = performance.now() + 300;
    var destroyed = false;

    function clearTimers() {
      for (var i = 0; i < staggerTimers.length; i++) {
        clearTimeout(staggerTimers[i]);
      }
      staggerTimers = [];
    }

    function snapCollapsed() {
      clearTimers();
      collapsedState = true;
      readyToSlide = true;
      for (var i = 0; i < middleEls.length; i++) {
        middleEls[i].style.transition = "none";
        middleEls[i].style.opacity = "0";
      }
    }

    function setMiddleCollapsed(collapsed) {
      if (collapsed === collapsedState) return;
      collapsedState = collapsed;
      readyToSlide = false;
      clearTimers();

      var order = collapsed
        ? middleEls.map(function (_, idx) { return idx; })
        : middleEls.map(function (_, idx) { return middleEls.length - 1 - idx; });

      order.forEach(function (elIndex, step) {
        var timer = setTimeout(function () {
          if (destroyed) return;
          var node = middleEls[elIndex];
          if (node) {
            node.style.transition = reduced ? "none" : "opacity 0.06s linear";
            node.style.opacity = collapsed ? "0" : "1";
          }
          if (collapsed && step === order.length - 1) {
            readyToSlide = true;
            schedule();
          }
        }, reduced ? 0 : step * staggerMs);
        staggerTimers.push(timer);
      });

      if (order.length === 0 && collapsed) {
        readyToSlide = true;
      }
    }

    function stepFrame(now) {
      rafId = 0;
      if (destroyed) return;

      var ts = typeof now === "number" ? now : performance.now();
      var dt = lastFrameTs ? clamp(ts - lastFrameTs, 4, 250) : 16.67;
      lastFrameTs = ts;

      var y = getScrollTop(scrollEl);
      var ratio = clamp(y / Math.max(1, distance), 0, 1);
      var past = y > threshold;
      var inBoot = ts < bootGraceUntil;

      if (past && inBoot && !readyToSlide) {
        snapCollapsed();
      }
      if (past) {
        setMiddleCollapsed(true);
      }

      var targetSlide = past ? 1 : 0;
      var targetScale = reduced ? targetSlide : (past ? smoothstepRange(ratio, 0.25, 1) : 0);

      if (!readyToSlide && past) {
        targetSlide = 0;
        targetScale = 0;
      }

      var factor = reduced || inBoot ? 1 : 1 - Math.pow(1 - lerpFactor, dt / 16.67);
      slideProgress += (targetSlide - slideProgress) * factor;
      scaleProgress += (targetScale - scaleProgress) * factor;

      if (Math.abs(targetSlide - slideProgress) < 0.001) slideProgress = targetSlide;
      if (Math.abs(targetScale - scaleProgress) < 0.001) scaleProgress = targetScale;

      if (!past && slideProgress < 0.35) {
        setMiddleCollapsed(false);
      }

      if (g5) {
        g5.style.transform = "translateX(" + (slideX * slideProgress).toFixed(2) + "px)";
      }
      var logoBtnWidth = (scaleWrap && scaleWrap.offsetWidth) || container.offsetWidth || 452;
      var effectiveEndScale = Math.min(0.68, Math.max(baseEndScale, 138 / Math.max(120, logoBtnWidth)));
      var currentScale = 1 - (1 - effectiveEndScale) * scaleProgress;
      scaleWrap.style.transform = "scale(" + currentScale.toFixed(4) + ")";

      if (
        slideProgress !== targetSlide ||
        scaleProgress !== targetScale ||
        (!past && collapsedState)
      ) {
        schedule();
      } else {
        lastFrameTs = 0;
      }
    }

    function snapExpanded() {
      if (destroyed) return;
      cancelAnimationFrame(rafId);
      rafId = 0;
      lastFrameTs = 0;
      clearTimers();
      collapsedState = false;
      readyToSlide = false;
      slideProgress = 0;
      scaleProgress = 0;
      bootGraceUntil = performance.now() + 200;
      for (var i = 0; i < middleEls.length; i++) {
        middleEls[i].style.transition = "none";
        middleEls[i].style.opacity = "1";
      }
      if (g5) {
        g5.style.transform = "translateX(0px)";
      }
      scaleWrap.style.transform = "scale(1)";
    }

    function schedule() {
      if (!rafId && !destroyed) {
        rafId = requestAnimationFrame(stepFrame);
      }
    }

    var removeScroll = addScrollListener(scrollEl, schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    schedule();
    var initTimers = [60, 180].map(function (ms) {
      return setTimeout(schedule, ms);
    });

    return {
      update: schedule,
      snapExpanded: snapExpanded,
      destroy: function () {
        destroyed = true;
        cancelAnimationFrame(rafId);
        clearTimers();
        initTimers.forEach(clearTimeout);
        removeScroll();
        window.removeEventListener("resize", schedule);
      }
    };
  }

  /* =========================================================================
   * 2. WEBGL2 LIQUID & CHROMATIC WARP SURFACE (Exact WarpLogo.CFfFBxCU.mjs)
   * ========================================================================= */

  var WARP_LENS_MAP = { bulge: 0, pinch: 1, swirl: 2 };
  var WARP_INTRO_MS = 1600;
  var WARP_CLICK_LIFE = 1.6;
  var WARP_MAX_CLICKS = 4;

  var WARP_VERT_SRC = [
    "#version 300 es",
    "in vec2 position;",
    "out vec2 vUv;",
    "void main() {",
    "  vUv = position * 0.5 + 0.5;",
    "  gl_Position = vec4(position, 0.0, 1.0);",
    "}"
  ].join("\n");

  var WARP_FRAG_SRC = [
    "#version 300 es",
    "precision highp float;",
    "uniform sampler2D uTex;",
    "uniform vec2 uResolution;",
    "uniform vec2 uPointer;",
    "uniform float uPointerActive;",
    "uniform float uTime;",
    "uniform float uWarpStrength;",
    "uniform float uWarpScale;",
    "uniform float uSpeed;",
    "uniform float uPointerInfluence;",
    "uniform float uPointerStrength;",
    "uniform float uRefraction;",
    "uniform float uChromatic;",
    "uniform float uRipple;",
    "uniform float uMotion;",
    "uniform float uLens;",
    "uniform float uIntro;",
    "uniform float uReveal;",
    "uniform float uBackdrop;",
    "uniform vec4 uClicks[4];",
    "in vec2 vUv;",
    "out vec4 fragColor;",
    "float hash(vec2 p) {",
    "  p = fract(p * vec2(123.34, 456.21));",
    "  p += dot(p, p + 45.32);",
    "  return fract(p.x * p.y);",
    "}",
    "float noise(vec2 p) {",
    "  vec2 i = floor(p);",
    "  vec2 f = fract(p);",
    "  vec2 u = f * f * (3.0 - 2.0 * f);",
    "  float a = hash(i);",
    "  float b = hash(i + vec2(1.0, 0.0));",
    "  float c = hash(i + vec2(0.0, 1.0));",
    "  float d = hash(i + vec2(1.0, 1.0));",
    "  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);",
    "}",
    "float fbm(vec2 p) {",
    "  float value = 0.0;",
    "  float amplitude = 0.5;",
    "  for (int i = 0; i < 4; i++) {",
    "    value += amplitude * noise(p);",
    "    p *= 2.02;",
    "    amplitude *= 0.5;",
    "  }",
    "  return value;",
    "}",
    "vec4 sampleTex(vec2 uv) {",
    "  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return vec4(0.0);",
    "  return texture(uTex, uv);",
    "}",
    "void main() {",
    "  vec2 uv = vUv;",
    "  float aspect = uResolution.x / max(uResolution.y, 1.0);",
    "  float time = uTime * uSpeed;",
    "  float scale = max(uWarpScale, 0.001);",
    "  vec2 drift = vec2(time * 0.055, -time * 0.045);",
    "  float n1 = fbm(uv * scale * 3.1 + drift);",
    "  float n2 = fbm((uv + 19.17) * scale * 3.4 - drift.yx);",
    "  vec2 ambient = (vec2(n1, n2) - 0.5) * (uWarpStrength * 0.045 * uMotion + uIntro * 0.18);",
    "  vec2 pointerDelta = uv - uPointer;",
    "  vec2 aspectDelta = vec2(pointerDelta.x * aspect, pointerDelta.y);",
    "  float dist = length(aspectDelta);",
    "  float radius = max(uPointerInfluence, 0.001);",
    "  float t = clamp(dist / radius, 0.0, 1.0);",
    "  float lens = smoothstep(radius, 0.0, dist) * uPointerActive;",
    "  float bulge = t * (1.0 - t) * (1.0 - t) * 6.75 * uPointerActive;",
    "  vec2 dir = dist > 0.0001 ? vec2(aspectDelta.x / aspect, aspectDelta.y) / dist : vec2(0.0);",
    "  float rippleWave = sin(dist * 28.0 - time * 4.2) * 0.5 + 0.5;",
    "  float rippleRing = (rippleWave - 0.5) * uRipple;",
    "  vec2 pointerWarp = dir * rippleRing * bulge * uPointerStrength * 0.016;",
    "  if (uLens > 1.5) {",
    "    float twist = (1.0 - t) * (1.0 - t) * uPointerActive * uPointerStrength * 2.4;",
    "    float s = sin(twist);",
    "    float c = cos(twist);",
    "    vec2 turned = vec2(aspectDelta.x * c - aspectDelta.y * s, aspectDelta.x * s + aspectDelta.y * c);",
    "    pointerWarp += vec2(turned.x / aspect, turned.y) - pointerDelta;",
    "  } else {",
    "    float side = uLens > 0.5 ? -1.0 : 1.0;",
    "    pointerWarp -= dir * side * bulge * uPointerStrength * 0.045;",
    "  }",
    "  vec2 shock = vec2(0.0);",
    "  float shockLight = 0.0;",
    "  for (int i = 0; i < 4; i++) {",
    "    vec4 click = uClicks[i];",
    "    if (click.w <= 0.0) continue;",
    "    vec2 clickDelta = uv - click.xy;",
    "    vec2 clickAspect = vec2(clickDelta.x * aspect, clickDelta.y);",
    "    float clickDist = length(clickAspect);",
    "    float age = click.z;",
    "    float offset = (clickDist - age * 0.9) / (0.06 + age * 0.06);",
    "    float fade = 1.0 - smoothstep(0.0, 1.6, age);",
    "    float energy = exp(-offset * offset) * fade * smoothstep(0.0, 0.08, age) * click.w;",
    "    vec2 clickDir = clickDist > 0.0001 ? vec2(clickAspect.x / aspect, clickAspect.y) / clickDist : vec2(0.0);",
    "    shock -= clickDir * offset * energy * 0.09;",
    "    shockLight += energy;",
    "  }",
    "  vec2 bend = pointerWarp + shock;",
    "  vec2 rest = uv + ambient;",
    "  vec2 splitDir = ambient + bend;",
    "  float splitLen = length(splitDir);",
    "  splitDir = splitLen > 0.00001 ? splitDir / splitLen : vec2(0.7071, 0.7071);",
    "  vec2 split = splitDir * uRefraction * 0.16 * (0.35 + lens * 1.65 + uIntro * 3.0);",
    "  float dispersion = uChromatic * 0.5;",
    "  vec3 ink = vec3(0.0);",
    "  vec3 cover = vec3(0.0);",
    "  vec3 weight = vec3(0.0);",
    "  for (int i = 0; i < 7; i++) {",
    "    float k = 1.0 - float(i) / 3.0;",
    "    vec4 tap = sampleTex(rest + bend * (1.0 + dispersion * k) + split * k);",
    "    vec3 band = vec3(max(k, 0.0), 1.0 - abs(k), max(-k, 0.0));",
    "    ink += tap.rgb * band;",
    "    cover += tap.a * band;",
    "    weight += band;",
    "  }",
    "  ink /= weight;",
    "  cover /= weight;",
    "  float a = max(max(cover.r, cover.g), cover.b);",
    "  vec3 color = ink + (a - cover) * uBackdrop;",
    "  color = min(color + (lens + shockLight * 0.5) * cover.g * 0.055, vec3(a));",
    "  fragColor = vec4(color, a) * uReveal;",
    "}"
  ].join("\n");

  function smoothHermite(e) {
    return e * e * (3 - 2 * e);
  }

  function formatFontFamily(name) {
    return '"' + name + '", "Inter", "Helvetica Neue", Helvetica, Arial, sans-serif';
  }

  function formatCanvasFont(cfg) {
    return cfg.fontWeight + " " + cfg.fontSize + "px " + formatFontFamily(cfg.fontFamily);
  }

  function drawWrappedTextToCanvas(ctx, width, height, pad, cfg) {
    ctx.font = formatCanvasFont(cfg);
    ctx.fillStyle = cfg.color;
    ctx.textBaseline = "middle";

    var trackingPx = cfg.letterSpacing * cfg.fontSize;
    var hasNativeTracking = "letterSpacing" in ctx;
    if (hasNativeTracking) {
      ctx.letterSpacing = trackingPx + "px";
    }

    function measureLine(str) {
      if (hasNativeTracking) return ctx.measureText(str).width;
      var chars = Array.from(str);
      var sum = 0;
      for (var i = 0; i < chars.length; i++) {
        sum += ctx.measureText(chars[i]).width;
      }
      return sum + Math.max(0, chars.length - 1) * trackingPx;
    }

    var maxW = Math.max(1, width - pad * 2);
    var lines = [];
    var paragraphs = String(cfg.text || "").split("\n");
    for (var pIdx = 0; pIdx < paragraphs.length; pIdx++) {
      var words = paragraphs[pIdx].split(/[ \t]+/).filter(Boolean);
      var current = "";
      for (var wIdx = 0; wIdx < words.length; wIdx++) {
        var next = current ? current + " " + words[wIdx] : words[wIdx];
        if (current && measureLine(next) > maxW) {
          lines.push(current);
          current = words[wIdx];
        } else {
          current = next;
        }
      }
      lines.push(current);
    }

    var lh = cfg.lineHeight;
    var startY = (height - lh * lines.length) / 2 + lh / 2;

    for (var lIdx = 0; lIdx < lines.length; lIdx++) {
      var line = lines[lIdx];
      var lw = measureLine(line);
      var x =
        cfg.align === "center"
          ? (width - lw) / 2
          : cfg.align === "right"
            ? width - pad - lw
            : pad;
      var y = startY + lIdx * lh;
      if (hasNativeTracking) {
        ctx.fillText(line, x, y);
      } else {
        var glyphs = Array.from(line);
        for (var gIdx = 0; gIdx < glyphs.length; gIdx++) {
          ctx.fillText(glyphs[gIdx], x, y);
          x += ctx.measureText(glyphs[gIdx]).width + trackingPx;
        }
      }
    }
  }

  function mountWarpSurface(container, opts) {
    if (!container) {
      return {
        setPaused: function () {},
        resize: function () {},
        isWebGLActive: function () { return false; },
        destroy: function () {}
      };
    }

    var cfg = Object.assign(
      {
        source: "svg",
        svg: "",
        text: "",
        label: "Titik Gugat",
        fontFamily: "Inter",
        fontSize: 40,
        fontWeight: 600,
        lineHeight: 48,
        letterSpacing: -0.04,
        color: "#ffffff",
        align: "left",
        padding: 16,
        warpStrength: 0.08,
        warpScale: 1.7,
        speed: 0.55,
        pointerInfluence: 0.42,
        pointerStrength: 0.38,
        refraction: 0.018,
        chromatic: 0,
        ripple: true,
        clickRipple: true,
        idleDrift: 0.2,
        lens: "bulge",
        intro: true,
        introTrigger: "inView",
        introDelay: 0.08
      },
      opts || {}
    );

    var isText = cfg.source === "text";
    var pad = Math.max(0, Number(cfg.padding) || 0);
    var reduced = prefersReducedMotion();
    var svgString =
      cfg.svg && cfg.svg.trim()
        ? cfg.svg.trim()
        : buildWordmarkSVG({ standalone: true, color: cfg.color, ariaLabel: cfg.label });
    var svgDataUri = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svgString);

    if (getComputedStyle(container).position === "static") {
      container.style.position = "relative";
    }

    var fallbackNode = null;
    if (isText) {
      fallbackNode = document.createElement("p");
      fallbackNode.className = "sf-warp-fallback";
      fallbackNode.textContent = cfg.text;
      fallbackNode.style.setProperty("--sf-warp-size", cfg.fontSize + "px");
      fallbackNode.style.setProperty("--sf-warp-lh", cfg.lineHeight + "px");
      Object.assign(fallbackNode.style, {
        position: "relative",
        margin: "0",
        padding: pad + "px",
        boxSizing: "border-box",
        width: "100%",
        fontFamily: formatFontFamily(cfg.fontFamily),
        fontWeight: String(cfg.fontWeight),
        letterSpacing: cfg.letterSpacing + "em",
        color: cfg.color,
        textAlign: cfg.align,
        pointerEvents: "none"
      });
      container.innerHTML = "";
      container.appendChild(fallbackNode);
    } else {
      container.setAttribute("role", "img");
      container.setAttribute("aria-label", cfg.label);
      fallbackNode = document.createElement("div");
      fallbackNode.className = "sf-warp-fallback";
      Object.assign(fallbackNode.style, {
        position: "relative",
        width: "100%",
        height: "100%",
        padding: pad + "px",
        boxSizing: "border-box",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        pointerEvents: "none"
      });
      fallbackNode.innerHTML = svgString;
      container.innerHTML = "";
      container.appendChild(fallbackNode);
    }

    /* Strictly skip WebGL2 allocation when user prefers reduced motion */
    if (reduced) {
      return {
        setPaused: function () {},
        resize: function () {},
        isWebGLActive: function () { return false; },
        destroy: function () {
          if (fallbackNode && fallbackNode.parentNode === container) {
            container.removeChild(fallbackNode);
          }
        }
      };
    }

    var canvas = document.createElement("canvas");
    Object.assign(canvas.style, {
      position: "absolute",
      inset: "0",
      width: "100%",
      height: "100%",
      display: "block",
      pointerEvents: "none"
    });
    canvas.setAttribute("aria-hidden", "true");

    var gl = null;
    try {
      gl = canvas.getContext("webgl2", {
        alpha: true,
        premultipliedAlpha: true,
        antialias: true
      });
    } catch (_err) {
      gl = null;
    }

    if (!gl) {
      return {
        setPaused: function () {},
        resize: function () {},
        isWebGLActive: function () { return false; },
        destroy: function () {}
      };
    }

    function compileShader(type, source) {
      var shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        var info = gl.getShaderInfoLog(shader) || "WebGL2 shader compile error";
        gl.deleteShader(shader);
        throw new Error(info);
      }
      return shader;
    }

    var program = gl.createProgram();
    var vShader = null;
    var fShader = null;
    try {
      vShader = compileShader(gl.VERTEX_SHADER, WARP_VERT_SRC);
      fShader = compileShader(gl.FRAGMENT_SHADER, WARP_FRAG_SRC);
      gl.attachShader(program, vShader);
      gl.attachShader(program, fShader);
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        throw new Error(gl.getProgramInfoLog(program) || "WebGL2 link error");
      }
      gl.deleteShader(vShader);
      gl.deleteShader(fShader);
    } catch (_linkErr) {
      try {
        if (vShader) gl.deleteShader(vShader);
        if (fShader) gl.deleteShader(fShader);
        gl.deleteProgram(program);
        var loseExtFail = gl.getExtension("WEBGL_lose_context");
        if (loseExtFail) loseExtFail.loseContext();
      } catch (_e) {}
      return {
        setPaused: function () {},
        resize: function () {},
        isWebGLActive: function () { return false; },
        destroy: function () {}
      };
    }

    container.appendChild(canvas);
    gl.useProgram(program);

    var vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    var vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var posLoc = gl.getAttribLocation(program, "position");
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    var uLoc = function (name) {
      return gl.getUniformLocation(program, name);
    };
    var uniforms = {
      tex: uLoc("uTex"),
      res: uLoc("uResolution"),
      ptr: uLoc("uPointer"),
      act: uLoc("uPointerActive"),
      time: uLoc("uTime"),
      ws: uLoc("uWarpStrength"),
      wsc: uLoc("uWarpScale"),
      spd: uLoc("uSpeed"),
      pi: uLoc("uPointerInfluence"),
      ps: uLoc("uPointerStrength"),
      refr: uLoc("uRefraction"),
      chr: uLoc("uChromatic"),
      rip: uLoc("uRipple"),
      mot: uLoc("uMotion"),
      lens: uLoc("uLens"),
      intro: uLoc("uIntro"),
      rev: uLoc("uReveal"),
      back: uLoc("uBackdrop"),
      clicks: uLoc("uClicks")
    };

    var tex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.uniform1i(uniforms.tex, 0);
    gl.uniform1f(uniforms.back, 0);
    gl.uniform1f(uniforms.mot, 1);

    var disposed = false;
    var contextLost = false;
    var cleanedUp = false;
    var textureReady = false;
    var rafId = 0;
    var inView = true;
    var externallyPaused = false;
    var svgImage = new Image();

    function syncComputedTypography() {
      if (!isText || !fallbackNode) return;
      var cs = getComputedStyle(fallbackNode);
      var parsedSize = parseFloat(cs.fontSize);
      var parsedLh = parseFloat(cs.lineHeight);
      if (parsedSize > 0) cfg.fontSize = parsedSize;
      if (parsedLh > 0) cfg.lineHeight = parsedLh;
    }

    function uploadTexture() {
      if (disposed) return;
      if (!isText && (!svgImage.complete || !svgImage.naturalWidth)) return;
      var rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var pxW = Math.max(1, Math.floor(rect.width * dpr));
      var pxH = Math.max(1, Math.floor(rect.height * dpr));
      var off = document.createElement("canvas");
      off.width = pxW;
      off.height = pxH;
      var ctx2d = off.getContext("2d");
      if (!ctx2d) return;

      if (isText) {
        syncComputedTypography();
        ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
        drawWrappedTextToCanvas(ctx2d, rect.width, rect.height, pad, cfg);
      } else {
        var padPx = pad * dpr;
        var scale = Math.min(
          Math.max(1, pxW - padPx * 2) / svgImage.naturalWidth,
          Math.max(1, pxH - padPx * 2) / svgImage.naturalHeight
        );
        var drawW = svgImage.naturalWidth * scale;
        var drawH = svgImage.naturalHeight * scale;
        ctx2d.imageSmoothingQuality = "high";
        ctx2d.drawImage(svgImage, (pxW - drawW) / 2, (pxH - drawH) / 2, drawW, drawH);
      }

      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, off);
      textureReady = true;
      if (fallbackNode) {
        fallbackNode.style.opacity = "0";
      }
    }

    function resize() {
      if (disposed) return;
      var rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uniforms.res, canvas.width, canvas.height);
      uploadTexture();
    }

    if (isText) {
      resize();
      if (document.fonts) {
        if (typeof document.fonts.load === "function") {
          document.fonts.load(formatCanvasFont(cfg)).catch(function () {}).then(resize);
        }
        if (document.fonts.ready) {
          document.fonts.ready.then(resize);
        }
      }
    } else {
      svgImage.onload = resize;
      svgImage.src = svgDataUri;
    }

    var pointer = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, active: 0, target: 0 };
    var clicks = new Float32Array(WARP_MAX_CLICKS * 4);
    var clickCursor = 0;

    function mapPointer(ev) {
      var rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      var x = (ev.clientX - rect.left) / rect.width;
      var y = 1 - (ev.clientY - rect.top) / rect.height;
      return { x: x, y: y, inside: x >= 0 && x <= 1 && y >= 0 && y <= 1 };
    }

    function onPointerMove(ev) {
      if (ev.pointerType === "touch") return;
      var pt = mapPointer(ev);
      if (!pt) return;
      if (pt.inside) {
        pointer.tx = pt.x;
        pointer.ty = pt.y;
        pointer.target = 1;
      } else {
        pointer.target = 0;
      }
    }

    function onPointerLeave() {
      pointer.target = 0;
    }

    function onPointerDown(ev) {
      if (!cfg.clickRipple) return;
      var pt = mapPointer(ev);
      if (!pt || !pt.inside) return;
      var idx = clickCursor * 4;
      clickCursor = (clickCursor + 1) % WARP_MAX_CLICKS;
      clicks[idx] = pt.x;
      clicks[idx + 1] = pt.y;
      clicks[idx + 2] = 0;
      clicks[idx + 3] = 1;
    }

    var startTime = performance.now();
    var introStartAt =
      cfg.introTrigger === "inView" && typeof IntersectionObserver !== "undefined"
        ? Infinity
        : startTime + Math.max(0, cfg.introDelay) * 1000;
    var introProgress = cfg.intro ? 0 : 1;
    var lastFrame = 0;

    function renderFrame(now) {
      rafId = 0;
      if (disposed || !inView || externallyPaused) return;

      var sec = (now - startTime) * 0.001;
      var dt = lastFrame ? Math.min(now - lastFrame, 50) : 16;
      lastFrame = now;

      if (textureReady && introProgress < 1 && now >= introStartAt) {
        introProgress = Math.min(1, introProgress + dt / WARP_INTRO_MS);
      }
      var invIntro = 1 - introProgress;
      var driftAmt = clamp(cfg.idleDrift, 0, 1);
      var hovering = pointer.target > 0;
      var idleX = 0.5 + Math.sin(sec * 0.33) * (0.08 + driftAmt * 0.2);
      var idleY = 0.5 + Math.cos(sec * 0.27) * (0.06 + driftAmt * 0.2);
      var easePtr = 1 - Math.exp(-dt / (hovering ? 130 : 470));

      pointer.x += ((hovering ? pointer.tx : idleX) - pointer.x) * easePtr;
      pointer.y += ((hovering ? pointer.ty : idleY) - pointer.y) * easePtr;
      pointer.active += ((hovering ? 1 : driftAmt) - pointer.active) * (1 - Math.exp(-dt / 270));

      for (var i = 0; i < WARP_MAX_CLICKS; i++) {
        var o = i * 4;
        if (clicks[o + 3] > 0) {
          clicks[o + 2] += dt / 1000;
          if (clicks[o + 2] > WARP_CLICK_LIFE) {
            clicks[o + 3] = 0;
          }
        }
      }

      gl.uniform1f(uniforms.ws, cfg.warpStrength);
      gl.uniform1f(uniforms.wsc, cfg.warpScale);
      gl.uniform1f(uniforms.spd, cfg.speed);
      gl.uniform1f(uniforms.pi, cfg.pointerInfluence);
      gl.uniform1f(uniforms.ps, cfg.pointerStrength);
      gl.uniform1f(uniforms.refr, cfg.refraction);
      gl.uniform1f(uniforms.chr, cfg.chromatic);
      gl.uniform1f(uniforms.rip, cfg.ripple ? 1 : 0);
      gl.uniform1f(uniforms.lens, WARP_LENS_MAP[cfg.lens] != null ? WARP_LENS_MAP[cfg.lens] : 0);
      gl.uniform2f(uniforms.ptr, pointer.x, pointer.y);
      gl.uniform1f(uniforms.act, pointer.active);
      gl.uniform1f(uniforms.time, sec);
      gl.uniform1f(uniforms.intro, invIntro * invIntro * invIntro);
      gl.uniform1f(uniforms.rev, textureReady ? smoothHermite(Math.min(1, introProgress / 0.45)) : 0);
      gl.uniform4fv(uniforms.clicks, clicks);

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      rafId = requestAnimationFrame(renderFrame);
    }

    function ensureLoop() {
      if (!disposed && inView && !externallyPaused && !rafId) {
        lastFrame = 0;
        rafId = requestAnimationFrame(renderFrame);
      }
    }

    var resizeObserver =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    if (resizeObserver) resizeObserver.observe(container);

    var intersectionObserver =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(function (entries) {
            var entry = entries[0];
            if (!entry) return;
            inView = entry.isIntersecting;
            if (inView && introStartAt === Infinity) {
              introStartAt = performance.now() + Math.max(0, cfg.introDelay) * 1000;
            }
            if (inView && !externallyPaused) {
              ensureLoop();
            } else if (rafId) {
              cancelAnimationFrame(rafId);
              rafId = 0;
            }
          })
        : null;
    if (intersectionObserver) intersectionObserver.observe(container);

    function detachAll() {
      if (cleanedUp) return;
      cleanedUp = true;
      cancelAnimationFrame(rafId);
      rafId = 0;
      if (resizeObserver) resizeObserver.disconnect();
      if (intersectionObserver) intersectionObserver.disconnect();
      canvas.removeEventListener("webglcontextlost", onContextLost);
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("pointerdown", onPointerDown);
    }

    function onContextLost(ev) {
      ev.preventDefault();
      contextLost = true;
      disposed = true;
      detachAll();
      if (fallbackNode) fallbackNode.style.opacity = "1";
      if (canvas.parentNode === container) container.removeChild(canvas);
    }

    canvas.addEventListener("webglcontextlost", onContextLost);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("pointerleave", onPointerLeave);
    window.addEventListener("pointerdown", onPointerDown, { passive: true });

    ensureLoop();

    return {
      setPaused: function (paused) {
        externallyPaused = Boolean(paused);
        if (externallyPaused) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        } else {
          ensureLoop();
        }
      },
      resize: resize,
      isWebGLActive: function () {
        return !disposed && !contextLost;
      },
      destroy: function () {
        if (disposed && cleanedUp) return;
        var shouldReleaseGL = !contextLost && !disposed;
        disposed = true;
        detachAll();
        if (shouldReleaseGL) {
          try {
            gl.deleteTexture(tex);
            gl.deleteBuffer(vbo);
            if (vao) gl.deleteVertexArray(vao);
            gl.deleteProgram(program);
            var loseExt = gl.getExtension("WEBGL_lose_context");
            if (loseExt) loseExt.loseContext();
          } catch (_err) {}
        }
        if (canvas.parentNode === container) {
          container.removeChild(canvas);
        }
      }
    };
  }

  /* =========================================================================
   * 3. 25FPS FILM GRAIN OVERLAY (Exact Noise from shared-lib)
   * ========================================================================= */

  var GRAIN_TILE = 128;
  var GRAIN_STEPS = 10;
  var grainDataUrlCache = {};

  function getGrainDataUrl(contrast) {
    var key = String(contrast);
    if (grainDataUrlCache[key]) return grainDataUrlCache[key];
    if (typeof document === "undefined") return "";
    var canvas = document.createElement("canvas");
    canvas.width = GRAIN_TILE;
    canvas.height = GRAIN_TILE;
    var ctx = canvas.getContext("2d");
    if (!ctx) return "";
    var img = ctx.createImageData(GRAIN_TILE, GRAIN_TILE);
    var data = img.data;
    var amp = 255 * contrast;
    for (var i = 0; i < data.length; i += 4) {
      var v = Math.round(128 + (Math.random() - 0.5) * amp);
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
      data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    var url = canvas.toDataURL("image/png");
    grainDataUrlCache[key] = url;
    return url;
  }

  function mountFilmGrain(hostEl, opts) {
    var host = hostEl || (typeof document !== "undefined" ? document.body : null);
    if (!host) {
      return { setActive: function () {}, destroy: function () {} };
    }

    var cfg = Object.assign(
      {
        opacity: 0.54,
        fps: 25,
        contrast: 0.25,
        zIndex: 40
      },
      opts || {}
    );

    var dataUrl = getGrainDataUrl(cfg.contrast);
    var keyframes = [];
    for (var i = 0; i <= GRAIN_STEPS; i++) {
      var ox = -Math.round(Math.random() * GRAIN_TILE);
      var oy = -Math.round(Math.random() * GRAIN_TILE);
      keyframes.push(
        ((i / GRAIN_STEPS) * 100).toFixed(2) +
          "%{transform:translate3d(" + ox + "px," + oy + "px,0)}"
      );
    }
    var durationSec = (GRAIN_STEPS / Math.max(1, cfg.fps)).toFixed(3);

    var wrap = document.createElement("div");
    wrap.className = "sf-film-grain-layer";
    wrap.setAttribute("aria-hidden", "true");
    Object.assign(wrap.style, {
      position: "fixed",
      inset: "0",
      overflow: "hidden",
      pointerEvents: "none",
      mixBlendMode: "overlay",
      zIndex: String(cfg.zIndex)
    });

    var styleEl = document.createElement("style");
    styleEl.textContent =
      "@keyframes sf-grain-jump{" +
      keyframes.join("") +
      "}" +
      "@media (prefers-reduced-motion: reduce){#site .sf-film-grain-tile{animation:none!important;}}";

    var tile = document.createElement("div");
    tile.className = "sf-film-grain-tile";
    Object.assign(tile.style, {
      position: "absolute",
      top: "0",
      left: "0",
      width: "calc(100% + " + GRAIN_TILE + "px)",
      height: "calc(100% + " + GRAIN_TILE + "px)",
      backgroundImage: dataUrl ? "url(" + dataUrl + ")" : "none",
      backgroundSize: GRAIN_TILE + "px " + GRAIN_TILE + "px",
      backgroundRepeat: "repeat",
      imageRendering: "pixelated",
      opacity: String(cfg.opacity),
      willChange: "transform",
      animation: "sf-grain-jump " + durationSec + "s steps(1, end) infinite",
      pointerEvents: "none"
    });

    wrap.appendChild(styleEl);
    wrap.appendChild(tile);
    host.appendChild(wrap);

    function setActive(active) {
      if (active) {
        wrap.style.display = "";
        tile.style.animationPlayState = "running";
      } else {
        tile.style.animationPlayState = "paused";
        wrap.style.display = "none";
      }
    }

    return {
      setActive: setActive,
      destroy: function () {
        if (wrap.parentNode) {
          wrap.parentNode.removeChild(wrap);
        }
      }
    };
  }

  /* =========================================================================
   * 4. SMOOTH SCROLLER (Exact 0.87 frame decay from SmoothScroll.DHcZ5VUP.mjs)
   * ========================================================================= */

  function createSmoothScroller(scrollEl, opts) {
    var cfg = Object.assign({ gain: 1 }, opts || {});
    var isWin = isWindowTarget(scrollEl);
    var disabled = prefersReducedMotion() || !hasFinePointer();

    if (disabled) {
      return {
        active: false,
        get target() {
          return getScrollTop(scrollEl);
        },
        scrollTo: function (y) {
          var clamped = clamp(y, 0, getMaxScroll(scrollEl));
          setScrollTop(scrollEl, clamped);
        },
        sync: function () {},
        destroy: function () {}
      };
    }

    var targetNode = isWin ? window : scrollEl;
    var rootEl = isWin ? document.documentElement : scrollEl;
    var prevScrollBehavior = rootEl.style.scrollBehavior;
    rootEl.style.scrollBehavior = "auto";

    var current = getScrollTop(scrollEl);
    var target = current;
    var written = current;
    var rafId = 0;
    var running = false;
    var lastTs = 0;

    function tick(now) {
      var dt = lastTs ? Math.min(64, now - lastTs) : 16.67;
      lastTs = now;
      var decay = 1 - Math.pow(0.87, dt / 16.67);
      current += (target - current) * decay;
      if (Math.abs(target - current) < 0.4) {
        current = target;
      }
      written = Math.round(current * 100) / 100;
      setScrollTop(scrollEl, written);

      if (current === target) {
        running = false;
        lastTs = 0;
        rafId = 0;
      } else {
        rafId = requestAnimationFrame(tick);
      }
    }

    function start() {
      if (!running) {
        running = true;
        lastTs = 0;
        rafId = requestAnimationFrame(tick);
      }
    }

    function sync() {
      cancelAnimationFrame(rafId);
      rafId = 0;
      running = false;
      lastTs = 0;
      current = target = written = getScrollTop(scrollEl);
    }

    function hasInnerScrollable(node, deltaY) {
      var el = node;
      var stopAt = isWin ? document.documentElement : scrollEl;
      while (el && el !== stopAt && el !== document.body && el !== document.documentElement) {
        if (el.nodeType === 1) {
          var oy = getComputedStyle(el).overflowY;
          if (/(auto|scroll)/.test(oy) && el.scrollHeight > el.clientHeight + 1) {
            if (deltaY > 0) {
              if (el.scrollTop + el.clientHeight < el.scrollHeight - 1) return true;
            } else if (el.scrollTop > 0) {
              return true;
            }
          }
        }
        el = el.parentElement;
      }
      return false;
    }

    function onWheel(ev) {
      if (ev.defaultPrevented || ev.ctrlKey || Math.abs(ev.deltaX) > Math.abs(ev.deltaY)) {
        return;
      }
      var preActive =
        (typeof cfg.isPreloaderActive === "function" && cfg.isPreloaderActive()) ||
        isPreloaderElement(ev.target);
      if (preActive) {
        if (ev.cancelable) ev.preventDefault();
        current = target = written = 0;
        setScrollTop(scrollEl, 0);
        return;
      }
      if (
        (typeof cfg.isBlocked === "function" && cfg.isBlocked()) ||
        isOverlayElement(ev.target)
      ) {
        if (!hasInnerScrollable(ev.target, ev.deltaY) && ev.cancelable) {
          ev.preventDefault();
        }
        return;
      }
      var vh = getViewportHeight(scrollEl);
      var dy =
        ev.deltaY *
        (ev.deltaMode === 1 ? 16 : ev.deltaMode === 2 ? vh : 1) *
        cfg.gain;
      if (!dy) return;
      if (hasInnerScrollable(ev.target, dy)) return;

      ev.preventDefault();
      if (!running) {
        current = target = getScrollTop(scrollEl);
      }
      target = clamp(target + dy, 0, getMaxScroll(scrollEl));
      start();
    }

    function onNativeScroll() {
      if (Math.abs(getScrollTop(scrollEl) - written) > 2) {
        sync();
      }
    }

    targetNode.addEventListener("wheel", onWheel, { passive: false });
    targetNode.addEventListener("scroll", onNativeScroll, { passive: true });
    window.addEventListener("resize", sync, { passive: true });

    var api = {
      active: true,
      get target() {
        return running ? target : getScrollTop(scrollEl);
      },
      scrollTo: function (y, instant) {
        if (!running) {
          current = getScrollTop(scrollEl);
        }
        target = clamp(y, 0, getMaxScroll(scrollEl));
        if (instant) {
          current = written = target;
          setScrollTop(scrollEl, target);
          cancelAnimationFrame(rafId);
          rafId = 0;
          running = false;
          lastTs = 0;
        } else {
          start();
        }
      },
      sync: sync,
      destroy: function () {
        cancelAnimationFrame(rafId);
        rafId = 0;
        targetNode.removeEventListener("wheel", onWheel);
        targetNode.removeEventListener("scroll", onNativeScroll);
        window.removeEventListener("resize", sync);
        rootEl.style.scrollBehavior = prevScrollBehavior;
      }
    };

    return api;
  }

  /* =========================================================================
   * 5. 3D CONCAVE CYLINDRICAL RIBBON CAROUSEL (Hero Band & Home Lab Wall)
   * ========================================================================= */

  function normalizeSlide(item, index) {
    if (typeof item === "string") {
      return {
        id: "plate-" + (index + 1),
        src: safeMediaSrc(item),
        videoUrl: "",
        title: "Plate " + (index + 1),
        discipline: "",
        slug: "",
        objectPosition: "50% 50%"
      };
    }
    return {
      id: item.id || "slide-" + (index + 1),
      src: safeMediaSrc(item.src || ""),
      videoUrl: safeMediaSrc(item.videoUrl || ""),
      title: item.title || "Slide " + (index + 1),
      discipline: item.discipline || "",
      slug: item.slug || "",
      objectPosition: item.objectPosition || "50% 50%"
    };
  }

  function parseObjectPosition(str) {
    var raw = String(str || "50% 50%").trim().split(/\s+/);
    function parseAxis(tok, fallback) {
      if (!tok) return fallback;
      if (tok === "left" || tok === "top") return 0;
      if (tok === "center") return 0.5;
      if (tok === "right" || tok === "bottom") return 1;
      var num = parseFloat(tok);
      if (isNaN(num)) return fallback;
      return clamp(num / 100, 0, 1);
    }
    return [parseAxis(raw[0], 0.5), parseAxis(raw[1], 0.5)];
  }

  function mountWebGLCurvedRibbon(el, items, cfg) {
    var canvas = document.createElement("canvas");
    canvas.className = "sf-ribbon-canvas";
    canvas.setAttribute("role", "region");
    canvas.setAttribute("aria-label", "Featured projects curved showcase");
    canvas.tabIndex = 0;

    var gl = null;
    try {
      var glOpts = {
        alpha: true,
        antialias: true,
        depth: false,
        stencil: false,
        powerPreference: "high-performance",
        preserveDrawingBuffer: false
      };
      gl = canvas.getContext("webgl", glOpts) || canvas.getContext("experimental-webgl", glOpts);
    } catch (_e) {
      gl = null;
    }
    if (!gl) return null;

    var VERT_SRC = [
      "attribute vec2 aLocal;",
      "uniform vec2 uView;",
      "uniform vec2 uCardSize;",
      "uniform float uCardX;",
      "uniform float uEdgeScale;",
      "uniform float uSpeedFlare;",
      "uniform float uArcMix;",
      "varying vec2 vUv;",
      "varying float vEdgeT;",
      "varying float vWorldX;",
      "void main() {",
      "  float wxRaw = uCardX + aLocal.x * uCardSize.x;",
      "  float halfViewW = max(1.0, uView.x * 0.5);",
      "  float u = clamp(abs(wxRaw) / halfViewW, 0.0, 1.35);",
      "  float r = min(u * 0.88, 0.96);",
      "  float rawArc = 1.0 - sqrt(max(0.06, 1.0 - r * r));",
      "  float edgeRef = 1.0 - sqrt(max(0.06, 1.0 - 0.88 * 0.88));",
      "  float circleArc = rawArc / max(0.001, edgeRef);",
      "  float centerPull = 1.0 - 0.12 * uArcMix;",
      "  float outerGrow = max(0.0, uEdgeScale - 1.0) * circleArc * uArcMix * uSpeedFlare;",
      "  float scaleY = centerPull + outerGrow;",
      "  float wx = wxRaw * (1.0 - 0.075 * circleArc * uArcMix);",
      "  float wy = aLocal.y * uCardSize.y * scaleY;",
      "  gl_Position = vec4(wx / halfViewW, wy / max(1.0, uView.y * 0.5), 0.0, 1.0);",
      "  vUv = vec2(aLocal.x + 0.5, 0.5 - aLocal.y);",
      "  vEdgeT = clamp(circleArc, 0.0, 1.35);",
      "  vWorldX = wx;",
      "}"
    ].join("\n");

    var FRAG_SRC = [
      "precision mediump float;",
      "uniform sampler2D uTex;",
      "uniform float uReady;",
      "uniform float uAlpha;",
      "uniform float uCardAspect;",
      "uniform float uTexAspect;",
      "uniform vec2 uObjPos;",
      "uniform float uShift;",
      "uniform float uChromaFlex;",
      "uniform float uFringe;",
      "varying vec2 vUv;",
      "varying float vEdgeT;",
      "varying float vWorldX;",
      "vec2 fitCoverUv(vec2 uv, float cAsp, float tAsp, vec2 objPos) {",
      "  vec2 res = uv;",
      "  if (tAsp > cAsp) {",
      "    float s = cAsp / max(0.001, tAsp);",
      "    res.x = objPos.x * (1.0 - s) + uv.x * s;",
      "  } else if (tAsp < cAsp) {",
      "    float s = tAsp / max(0.001, cAsp);",
      "    res.y = objPos.y * (1.0 - s) + uv.y * s;",
      "  }",
      "  return res;",
      "}",
      "void main() {",
      "  if (uAlpha <= 0.005) discard;",
      "  if (uReady < 0.5) {",
      "    gl_FragColor = vec4(0.086, 0.086, 0.086, uAlpha);",
      "    return;",
      "  }",
      "  vec2 baseUv = fitCoverUv(vUv, uCardAspect, uTexAspect, uObjPos);",
      "  vec3 col;",
      "  if (uShift > 0.00025) {",
      "    float sideSign = vWorldX >= 0.0 ? 1.0 : -1.0;",
      "    float edgeBoost = 0.28 + 0.92 * vEdgeT;",
      "    vec2 offset = vec2(uShift * edgeBoost, uShift * 0.24 * (vUv.y - 0.5) * sideSign);",
      "    float r = texture2D(uTex, clamp(baseUv + offset, 0.002, 0.998)).r;",
      "    float g = texture2D(uTex, clamp(baseUv, 0.002, 0.998)).g;",
      "    float b = texture2D(uTex, clamp(baseUv - offset, 0.002, 0.998)).b;",
      "    col = vec3(r, g, b);",
      "  } else {",
      "    col = texture2D(uTex, clamp(baseUv, 0.001, 0.999)).rgb;",
      "  }",
      "  if (uFringe > 0.0 && uChromaFlex > 0.005 && vEdgeT > 0.05) {",
      "    float cornerFactor = pow(clamp(vEdgeT, 0.0, 1.0), 1.35) * pow(abs(vUv.y - 0.5) * 2.0, 1.55);",
      "    vec3 rimCol = vWorldX >= 0.0 ? vec3(0.627, 0.773, 0.965) : vec3(0.957, 0.780, 0.573);",
      "    col = mix(col, rimCol, clamp(cornerFactor * uChromaFlex * 0.24 * uFringe, 0.0, 0.35));",
      "  }",
      "  gl_FragColor = vec4(col, uAlpha);",
      "}"
    ].join("\n");

    function compileShader(type, src) {
      var sh = gl.createShader(type);
      if (!sh) return null;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    }

    var vs = compileShader(gl.VERTEX_SHADER, VERT_SRC);
    var fs = compileShader(gl.FRAGMENT_SHADER, FRAG_SRC);
    var program = vs && fs ? gl.createProgram() : null;
    if (!program) {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      return null;
    }
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      return null;
    }
    gl.deleteShader(vs);
    gl.deleteShader(fs);

    /* Subdivided quad grid (20x6) so every card corners flare smoothly along the optical curve */
    var SEGS_X = 20;
    var SEGS_Y = 6;
    var verts = [];
    var indices = [];
    var r, c;
    for (r = 0; r <= SEGS_Y; r++) {
      var ly = 0.5 - r / SEGS_Y;
      for (c = 0; c <= SEGS_X; c++) {
        var lx = -0.5 + c / SEGS_X;
        verts.push(lx, ly);
      }
    }
    for (r = 0; r < SEGS_Y; r++) {
      for (c = 0; c < SEGS_X; c++) {
        var i0 = r * (SEGS_X + 1) + c;
        var i1 = i0 + 1;
        var i2 = i0 + (SEGS_X + 1);
        var i3 = i2 + 1;
        indices.push(i0, i2, i1, i1, i2, i3);
      }
    }

    var vbo = gl.createBuffer();
    var ibo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);

    var aLocal = gl.getAttribLocation(program, "aLocal");
    var uView = gl.getUniformLocation(program, "uView");
    var uCardSize = gl.getUniformLocation(program, "uCardSize");
    var uCardX = gl.getUniformLocation(program, "uCardX");
    var uEdgeScale = gl.getUniformLocation(program, "uEdgeScale");
    var uSpeedFlare = gl.getUniformLocation(program, "uSpeedFlare");
    var uArcMix = gl.getUniformLocation(program, "uArcMix");
    var uTex = gl.getUniformLocation(program, "uTex");
    var uReady = gl.getUniformLocation(program, "uReady");
    var uAlpha = gl.getUniformLocation(program, "uAlpha");
    var uCardAspect = gl.getUniformLocation(program, "uCardAspect");
    var uTexAspect = gl.getUniformLocation(program, "uTexAspect");
    var uObjPos = gl.getUniformLocation(program, "uObjPos");
    var uShift = gl.getUniformLocation(program, "uShift");
    var uChromaFlex = gl.getUniformLocation(program, "uChromaFlex");
    var uFringe = gl.getUniformLocation(program, "uFringe");

    el.innerHTML = "";
    el.style.overflow = "hidden";
    if (getComputedStyle(el).position === "static") {
      el.style.position = "relative";
    }
    el.style.touchAction = "pan-y";
    el.style.userSelect = "none";
    el.style.webkitUserSelect = "none";
    el.appendChild(canvas);

    var reduced = prefersReducedMotion();
    var count = items.length;
    var slideTexCache = {};
    var loadedTextureCount = 0;
    var destroyed = false;
    var contextLost = false;
    var inView = true;
    var externallyPaused = false;
    var rafId = 0;
    var lastTs = 0;

    var autoplaySpeed = reduced ? 0 : (typeof cfg.autoplay === "number" ? cfg.autoplay : cfg.speed || 56);
    var idleArc = typeof cfg.idleArc === "number" ? clamp(cfg.idleArc, 0, 1) : 0.22;
    var edgeScale = typeof cfg.edgeScale === "number" ? cfg.edgeScale : 1.93;
    var speedFlare = typeof cfg.speedFlare === "number" ? cfg.speedFlare : 1.0;
    var split = typeof cfg.split === "number" ? cfg.split : 1.5;
    var fringe = typeof cfg.fringe === "number" ? cfg.fringe : 1.0;

    var viewW = 1280;
    var viewH = 460;
    var cardW = cfg.cardWidth;
    var cardH = cfg.cardHeight;
    var step = cardW + cfg.gap;
    var trackW = Math.max(1, count * step);

    var offset = 0;
    var velocity = 0;
    var dragInstSpeed = 0;
    var flex = 0;
    var chromaFlex = 0;
    var lastUShift = 0;
    var dragging = false;
    var dragLastX = 0;
    var dragLastTs = 0;
    var dragMoved = 0;
    var downSlideIdx = -1;

    var slideRecords = items.map(function (slide) {
      var rec = {
        slide: slide,
        objPos: parseObjectPosition(slide.objectPosition),
        tex: null,
        ready: false,
        texAspect: 1.25
      };
      var rawSrc = slide.src || "";
      var src = rawSrc && !/\.(mp4|webm|mov)([?#].*)?$/i.test(rawSrc) && !/^data:video\//i.test(rawSrc)
        ? rawSrc
        : "";
      if (!src) return rec;
      if (slideTexCache[src]) {
        return {
          slide: slide,
          objPos: rec.objPos,
          cached: slideTexCache[src]
        };
      }
      var cacheEntry = { tex: null, ready: false, texAspect: 1.25 };
      slideTexCache[src] = cacheEntry;
      var img = new Image();
      if (/^https?:\/\//i.test(src) && typeof window !== "undefined" && window.location && src.indexOf(window.location.origin) !== 0) {
        img.crossOrigin = "anonymous";
      }
      img.decoding = "async";
      img.onload = function () {
        if (destroyed || contextLost) return;
        var tex = gl.createTexture();
        if (!tex) return;
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        try {
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        } catch (_err) {
          gl.deleteTexture(tex);
          return;
        }
        cacheEntry.tex = tex;
        cacheEntry.ready = true;
        cacheEntry.texAspect = img.naturalWidth > 0 && img.naturalHeight > 0
          ? img.naturalWidth / img.naturalHeight
          : 1.25;
        loadedTextureCount++;
        renderFrame();
      };
      img.src = src;
      return {
        slide: slide,
        objPos: rec.objPos,
        cached: cacheEntry
      };
    });

    function recalcMetrics() {
      viewW = Math.max(320, el.clientWidth || window.innerWidth || 1280);
      viewH = Math.max(240, el.clientHeight || 460);
      var dpr = clamp(window.devicePixelRatio || 1, 1, 2);
      var targetW = Math.round(viewW * dpr);
      var targetH = Math.round(viewH * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      var scaleW = clamp(viewW / 1440, viewW <= 600 ? 0.62 : 0.58, 1.08);
      var rawW = Math.round(cfg.cardWidth * scaleW);
      var rawH = Math.round(cfg.cardHeight * scaleW);
      var maxAmp = Math.max(1.0, 0.88 + Math.max(0, edgeScale - 1.0) * 1.18);
      var maxAllowedH = Math.floor((viewH - 12) / maxAmp);
      cardH = Math.max(118, Math.min(rawH, maxAllowedH));
      cardW = Math.max(136, Math.round(rawW * (cardH / Math.max(1, rawH))));
      var gapPx = Math.max(8, Math.round(cfg.gap * scaleW));
      step = cardW + gapPx;
      trackW = Math.max(1, count * step);
      renderFrame();
    }

    function getWrappedDx(idx) {
      var raw = idx * step - offset;
      return (((raw % trackW) + trackW * 1.5) % trackW) - trackW * 0.5;
    }

    function findSlideAtClient(clientX, clientY) {
      var rect = canvas.getBoundingClientRect();
      var localX = clientX - rect.left - rect.width * 0.5;
      var localY = clientY - rect.top - rect.height * 0.5;
      var halfViewW = Math.max(1, viewW * 0.5);
      var edgeRef = 1 - Math.sqrt(Math.max(0.06, 1 - 0.88 * 0.88));
      var arcMix = clamp(idleArc + (1.0 - idleArc) * (reduced ? 0 : flex), 0, 1);
      var bestIdx = -1;
      var bestDist = Infinity;
      for (var i = 0; i < count; i++) {
        var cxRaw = getWrappedDx(i);
        var u = clamp(Math.abs(cxRaw) / halfViewW, 0, 1.35);
        var r = Math.min(u * 0.88, 0.96);
        var rawArc = 1 - Math.sqrt(Math.max(0.06, 1 - r * r));
        var circleArc = rawArc / Math.max(0.001, edgeRef);
        var cx = cxRaw * (1 - 0.075 * circleArc * arcMix);
        var distX = Math.abs(localX - cx);
        if (distX <= cardW * 0.54) {
          var centerPull = 1 - 0.12 * arcMix;
          var outerGrow = Math.max(0, edgeScale - 1) * circleArc * arcMix * speedFlare;
          var halfH = cardH * 0.5 * (centerPull + outerGrow);
          if (Math.abs(localY) <= halfH + 8 && distX < bestDist) {
            bestDist = distX;
            bestIdx = i;
          }
        }
      }
      return bestIdx;
    }

    function getVisibleCenterSlide() {
      var bestIdx = 0;
      var bestAbs = Infinity;
      for (var i = 0; i < count; i++) {
        var dx = getWrappedDx(i);
        var absDx = Math.abs(dx);
        if (absDx < bestAbs) {
          bestAbs = absDx;
          bestIdx = i;
        }
      }
      var rect = canvas.getBoundingClientRect();
      return {
        index: bestIdx,
        slug: items[bestIdx].slug || "",
        title: items[bestIdx].title || "",
        screenX: rect.left + rect.width * 0.5 + getWrappedDx(bestIdx),
        screenY: rect.top + rect.height * 0.5
      };
    }

    function renderFrame() {
      if (destroyed || contextLost) return;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
      gl.enableVertexAttribArray(aLocal);
      gl.vertexAttribPointer(aLocal, 2, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);

      var halfViewW = Math.max(1, viewW * 0.5);
      var arcMix = clamp(idleArc + (1.0 - idleArc) * (reduced ? 0 : flex), 0, 1);
      var shift = reduced ? 0 : chromaFlex * 0.0095 * split;
      lastUShift = shift;

      gl.uniform2f(uView, viewW, viewH);
      gl.uniform2f(uCardSize, cardW, cardH);
      gl.uniform1f(uEdgeScale, edgeScale);
      gl.uniform1f(uSpeedFlare, speedFlare);
      gl.uniform1f(uArcMix, arcMix);
      gl.uniform1f(uCardAspect, cardW / Math.max(1, cardH));
      gl.uniform1f(uShift, shift);
      gl.uniform1f(uChromaFlex, reduced ? 0 : chromaFlex);
      gl.uniform1f(uFringe, reduced ? 0 : fringe);
      gl.uniform1i(uTex, 0);

      for (var i = 0; i < count; i++) {
        var cx = getWrappedDx(i);
        var absU = Math.abs(cx) / halfViewW;
        if (absU > 1.72) continue;
        var alpha = absU > 1.32 ? clamp(1 - (absU - 1.32) / 0.38, 0, 1) : 1;
        var rec = slideRecords[i];
        var entry = rec.cached;
        var hasTex = Boolean(entry && entry.ready && entry.tex);

        gl.uniform1f(uCardX, cx);
        gl.uniform1f(uAlpha, alpha);
        gl.uniform1f(uReady, hasTex ? 1.0 : 0.0);
        gl.uniform1f(uTexAspect, entry ? entry.texAspect : 1.25);
        gl.uniform2f(uObjPos, rec.objPos[0], rec.objPos[1]);
        if (hasTex) {
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, entry.tex);
        }
        gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
      }
    }

    function frame(now) {
      rafId = 0;
      if (destroyed || !inView || externallyPaused || contextLost) return;
      var ts = typeof now === "number" ? now : performance.now();
      var dtMs = lastTs ? clamp(ts - lastTs, 4, 48) : 16.67;
      var dtSec = dtMs / 1000;
      lastTs = ts;

      if (!dragging) {
        if (autoplaySpeed !== 0) {
          offset += autoplaySpeed * dtSec;
        }
        if (Math.abs(velocity) > 0.04) {
          offset += velocity * (dtMs / 16.67);
          velocity *= Math.pow(0.92, dtMs / 16.67);
        } else {
          velocity = 0;
        }
        dragInstSpeed *= Math.pow(0.84, dtMs / 16.67);
        if (dragInstSpeed < 2) dragInstSpeed = 0;
      }

      if (offset > trackW || offset < -trackW) {
        offset = offset % trackW;
      }

      var momentumSpeed = Math.abs(velocity) * 60;
      var activeDrive = Math.max(dragInstSpeed, momentumSpeed);
      var targetFlex = reduced
        ? 0
        : (dragging || activeDrive > 20
            ? clamp((dragging ? 0.24 : 0) + activeDrive / 640, 0, 1)
            : 0);

      if (reduced) {
        flex = 0;
        chromaFlex = 0;
      } else {
        flex += (targetFlex - flex) * (1 - Math.exp(-dtSec * 8));
        var chromaRate = targetFlex > chromaFlex ? 14 : 6;
        chromaFlex += (targetFlex - chromaFlex) * (1 - Math.exp(-dtSec * chromaRate));
        if (Math.abs(targetFlex - flex) < 0.002 && targetFlex === 0) flex = 0;
        if (Math.abs(targetFlex - chromaFlex) < 0.002 && targetFlex === 0) chromaFlex = 0;
      }

      renderFrame();

      if (!reduced || dragging || Math.abs(velocity) > 0.04 || flex > 0.002 || chromaFlex > 0.002) {
        rafId = requestAnimationFrame(frame);
      }
    }

    function ensureLoop() {
      if (!destroyed && inView && !externallyPaused && !contextLost && !rafId) {
        lastTs = 0;
        rafId = requestAnimationFrame(frame);
      }
    }

    function onPointerDown(ev) {
      if (ev.button !== 0 && ev.pointerType === "mouse") return;
      downSlideIdx = findSlideAtClient(ev.clientX, ev.clientY);
      dragging = true;
      dragLastX = ev.clientX;
      dragLastTs = performance.now();
      dragMoved = 0;
      velocity = 0;
      dragInstSpeed = 0;
      canvas.style.cursor = "grabbing";
      if (canvas.setPointerCapture) {
        try {
          canvas.setPointerCapture(ev.pointerId);
        } catch (_e) {}
      }
      ensureLoop();
    }

    function onPointerMove(ev) {
      if (!dragging) return;
      var now = performance.now();
      var dx = ev.clientX - dragLastX;
      var dtSec = Math.max(0.006, (now - dragLastTs) / 1000);
      dragLastX = ev.clientX;
      dragLastTs = now;
      dragMoved += Math.abs(dx);
      offset -= dx * 1.18;
      velocity = clamp(-dx * 0.92, -55, 55);
      dragInstSpeed = clamp((Math.abs(dx) * 1.18) / dtSec, 0, 1800);
      if (offset > trackW || offset < -trackW) {
        offset = offset % trackW;
      }
      ensureLoop();
    }

    function onPointerUp(ev) {
      var candidateIdx = downSlideIdx;
      downSlideIdx = -1;
      if (!dragging) return;
      dragging = false;
      canvas.style.cursor = "grab";
      if (canvas.releasePointerCapture) {
        try {
          canvas.releasePointerCapture(ev.pointerId);
        } catch (_e) {}
      }
      if (ev.type === "pointerup" && dragMoved < 6 && candidateIdx >= 0 && typeof cfg.onSlideClick === "function") {
        cfg.onSlideClick(items[candidateIdx], candidateIdx);
      }
      ensureLoop();
    }

    function onWheel(ev) {
      if (Math.abs(ev.deltaX) > Math.abs(ev.deltaY) && Math.abs(ev.deltaX) > 2) {
        offset += ev.deltaX * 0.85;
        velocity = clamp(ev.deltaX * 0.4, -40, 40);
        dragInstSpeed = Math.max(dragInstSpeed, Math.min(1200, Math.abs(ev.deltaX) * 24));
        ensureLoop();
      }
    }

    function onKeyDown(ev) {
      if (ev.key === "ArrowRight") {
        ev.preventDefault();
        velocity = 14;
        dragInstSpeed = 420;
        ensureLoop();
      } else if (ev.key === "ArrowLeft") {
        ev.preventDefault();
        velocity = -14;
        dragInstSpeed = 420;
        ensureLoop();
      } else if (ev.key === "Enter" || ev.key === " ") {
        if (typeof cfg.onSlideClick === "function") {
          ev.preventDefault();
          var center = getVisibleCenterSlide();
          cfg.onSlideClick(items[center.index], center.index);
        }
      }
    }

    function onContextLost(ev) {
      if (ev && typeof ev.preventDefault === "function") ev.preventDefault();
      contextLost = true;
      cancelAnimationFrame(rafId);
      rafId = 0;
    }

    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", onPointerUp);
    canvas.addEventListener("pointercancel", onPointerUp);
    canvas.addEventListener("keydown", onKeyDown);
    canvas.addEventListener("webglcontextlost", onContextLost);
    el.addEventListener("wheel", onWheel, { passive: true });

    var resizeObserver =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(recalcMetrics) : null;
    if (resizeObserver) resizeObserver.observe(el);

    var intersectionObserver =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(function (entries) {
            var entry = entries[0];
            if (!entry) return;
            inView = entry.isIntersecting;
            if (inView && !externallyPaused) {
              ensureLoop();
            } else if (rafId) {
              cancelAnimationFrame(rafId);
              rafId = 0;
            }
          })
        : null;
    if (intersectionObserver) intersectionObserver.observe(el);

    recalcMetrics();
    if (!reduced) {
      ensureLoop();
    }

    return {
      setPaused: function (paused) {
        externallyPaused = Boolean(paused);
        if (externallyPaused) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        } else if (!reduced) {
          ensureLoop();
        }
      },
      isWebGLActive: function () {
        return !destroyed && !contextLost;
      },
      getVisibleCenterSlide: getVisibleCenterSlide,
      getState: function () {
        var arcMix = clamp(idleArc + (1.0 - idleArc) * (reduced ? 0 : flex), 0, 1);
        return {
          mode: "webgl",
          offset: offset,
          velocity: velocity,
          flex: flex,
          idleArc: idleArc,
          arcMix: arcMix,
          chromaFlex: chromaFlex,
          uShift: lastUShift,
          circleScaleAtEdge: Number(((1 - 0.12 * arcMix) + Math.max(0, edgeScale - 1) * arcMix * speedFlare).toFixed(4)),
          loadedTextures: loadedTextureCount,
          slideCount: count,
          viewW: viewW,
          viewH: viewH,
          cardW: cardW,
          cardH: cardH
        };
      },
      destroy: function () {
        destroyed = true;
        cancelAnimationFrame(rafId);
        rafId = 0;
        if (resizeObserver) resizeObserver.disconnect();
        if (intersectionObserver) intersectionObserver.disconnect();
        canvas.removeEventListener("pointerdown", onPointerDown);
        canvas.removeEventListener("pointermove", onPointerMove);
        canvas.removeEventListener("pointerup", onPointerUp);
        canvas.removeEventListener("pointercancel", onPointerUp);
        canvas.removeEventListener("keydown", onKeyDown);
        canvas.removeEventListener("webglcontextlost", onContextLost);
        el.removeEventListener("wheel", onWheel);
        if (!contextLost) {
          Object.keys(slideTexCache).forEach(function (k) {
            if (slideTexCache[k] && slideTexCache[k].tex) {
              gl.deleteTexture(slideTexCache[k].tex);
            }
          });
          if (vbo) gl.deleteBuffer(vbo);
          if (ibo) gl.deleteBuffer(ibo);
          if (program) gl.deleteProgram(program);
          var loseExt = gl.getExtension("WEBGL_lose_context");
          if (loseExt && typeof loseExt.loseContext === "function") {
            loseExt.loseContext();
          }
        }
        el.innerHTML = "";
      }
    };
  }

  function mountCurvedRibbon(el, slides, opts) {
    if (!el || !Array.isArray(slides) || slides.length === 0) {
      return {
        setPaused: function () {},
        isWebGLActive: function () { return false; },
        getState: function () { return { mode: "empty" }; },
        destroy: function () {}
      };
    }

    var cfg = Object.assign(
      {
        mode: "cylinder",
        speed: 48,
        autoplay: 56,
        perspective: 1100,
        cardWidth: 256,
        cardHeight: 204,
        gap: 18,
        flatPct: 50,
        idleArc: 0.22,
        edgeScale: 1.93,
        speedFlare: 1.0,
        split: 1.5,
        fringe: 1.0,
        maxAngleDeg: 44,
        onSlideClick: null
      },
      opts || {}
    );
    var isCorridor = cfg.mode === "corridor";

    var reduced = prefersReducedMotion();
    var items = slides.map(normalizeSlide);
    var count = items.length;

    if (!isCorridor) {
      var webglRibbon = mountWebGLCurvedRibbon(el, items, cfg);
      if (webglRibbon) {
        return webglRibbon;
      }
    }

    el.innerHTML = "";
    el.style.overflow = "hidden";
    if (getComputedStyle(el).position === "static") {
      el.style.position = "relative";
    }
    el.style.touchAction = "pan-y";
    el.style.userSelect = "none";
    el.style.webkitUserSelect = "none";

    var stage = document.createElement("div");
    stage.className = "sf-ribbon-stage";
    Object.assign(stage.style, {
      position: "relative",
      width: "100%",
      height: "100%",
      perspective: cfg.perspective + "px",
      perspectiveOrigin: "50% 50%",
      transformStyle: isCorridor ? "flat" : "preserve-3d",
      cursor: "grab"
    });
    el.appendChild(stage);

    var cards = items.map(function (slide, idx) {
      var card = document.createElement("div");
      card.className = "sf-ribbon-card";
      card.dataset.sfSlide = String(idx);
      if (slide.slug) card.dataset.sfSlug = slide.slug;
      Object.assign(card.style, {
        position: "absolute",
        left: "50%",
        top: "50%",
        overflow: "hidden",
        background: "#161616",
        transformOrigin: "center center",
        backfaceVisibility: "hidden",
        willChange: "transform, opacity"
      });

      var mediaEl;
      if (slide.videoUrl) {
        mediaEl = document.createElement("video");
        mediaEl.src = slide.videoUrl;
        if (slide.src) mediaEl.poster = slide.src;
        mediaEl.muted = true;
        mediaEl.loop = true;
        mediaEl.playsInline = true;
        mediaEl.autoplay = !reduced;
        mediaEl.setAttribute("aria-label", slide.title);
        mediaEl.dataset.sfAlt = slide.title || "";
      } else {
        mediaEl = document.createElement("img");
        mediaEl.src = slide.src;
        mediaEl.alt = slide.title;
        mediaEl.dataset.sfAlt = slide.title || "";
        mediaEl.loading = idx < 7 ? "eager" : "lazy";
        mediaEl.decoding = "async";
        mediaEl.draggable = false;
      }
      Object.assign(mediaEl.style, {
        width: "100%",
        height: "100%",
        objectFit: "cover",
        objectPosition: slide.objectPosition,
        display: "block",
        pointerEvents: "none"
      });
      card.appendChild(mediaEl);
      stage.appendChild(card);
      return card;
    });

    var viewportW = Math.max(320, el.clientWidth || window.innerWidth || 1280);
    var cardW = cfg.cardWidth;
    var cardH = cfg.cardHeight;
    var step = cardW + cfg.gap;
    var trackW = Math.max(1, count * step);
    var cylRadius = Math.max(520, viewportW * 0.64);
    var offset = 0;
    var velocity = 0;
    var dragging = false;
    var dragStartX = 0;
    var dragLastX = 0;
    var dragMoved = 0;
    var inView = true;
    var externallyPaused = false;
    var destroyed = false;
    var rafId = 0;
    var lastTs = 0;

    function recalcMetrics() {
      viewportW = Math.max(320, el.clientWidth || window.innerWidth || 1280);
      var useCorridor = isCorridor && viewportW >= 810;
      var minScale = useCorridor ? 0.52 : (viewportW <= 600 ? 0.62 : 0.56);
      var scaleW = clamp(viewportW / 1440, minScale, 1.08);
      cardW = Math.round(cfg.cardWidth * scaleW);
      cardH = Math.round(cfg.cardHeight * scaleW);
      var gapPx = Math.max(8, Math.round(cfg.gap * scaleW));
      step = useCorridor ? Math.max(82, Math.round(cardW * 0.68)) : (cardW + gapPx);
      trackW = Math.max(1, count * step);
      cylRadius = useCorridor
        ? Math.max(320, viewportW * 0.55)
        : Math.max(viewportW <= 600 ? 250 : 340, viewportW * (viewportW <= 600 ? 0.58 : 0.62));
      stage.style.transformStyle = useCorridor ? "flat" : "preserve-3d";
      stage.style.perspectiveOrigin = useCorridor ? "50% 48%" : "50% 50%";

      for (var i = 0; i < cards.length; i++) {
        cards[i].style.width = cardW + "px";
        cards[i].style.height = cardH + "px";
      }
      layoutCards();
    }

    function layoutCards() {
      var halfTrack = trackW * 0.5;
      var maxAngleRad = (cfg.maxAngleDeg * Math.PI) / 180;
      var edgeBoost = Math.max(0, cfg.edgeScale - 1);
      var useCorridor = isCorridor && viewportW >= 810;

      for (var i = 0; i < count; i++) {
        var raw = i * step - offset;
        var dx = (((raw % trackW) + trackW * 1.5) % trackW) - halfTrack;
        var u = dx / Math.max(1, viewportW * 0.5);
        var absU = Math.abs(u);

        if (useCorridor) {
          if (absU > 1.55 || absU < 0.22) {
            cards[i].style.opacity = "0";
            cards[i].style.pointerEvents = "none";
            continue;
          }
          var sign = u < 0 ? -1 : 1;
          var t = clamp((absU - 0.22) / 0.94, 0, 1.35);
          var x3dCor = sign * (viewportW * (0.14 + 0.43 * Math.pow(t, 1.18)));
          var y3dCor = 16 * t * t;
          var z3dCor = -230 + 350 * clamp(t, 0, 1.12);
          var rotYCor = -sign * (30 + 28 * clamp(t, 0, 1.05));
          var scCor = 0.42 + 1.16 * Math.pow(clamp(t, 0, 1.14), 1.16);
          var innerFade = smoothstepRange(absU, 0.22, 0.44);
          var outerFade = absU > 1.32 ? clamp(1 - (absU - 1.32) / 0.23, 0, 1) : 1;
          var alphaCor = innerFade * outerFade;

          cards[i].style.zIndex = String(Math.round(absU * 100));
          cards[i].style.opacity = alphaCor.toFixed(3);
          cards[i].style.pointerEvents = alphaCor > 0.25 ? "auto" : "none";
          cards[i].style.transform =
            "translate3d(calc(-50% + " +
            x3dCor.toFixed(2) +
            "px), calc(-50% + " +
            y3dCor.toFixed(2) +
            "px), " +
            z3dCor.toFixed(2) +
            "px) rotateY(" +
            rotYCor.toFixed(2) +
            "deg) scale3d(" +
            scCor.toFixed(4) +
            ", " +
            scCor.toFixed(4) +
            ", 1)";
          continue;
        }

        cards[i].style.zIndex = "";
        if (absU > 1.75) {
          cards[i].style.opacity = "0";
          cards[i].style.pointerEvents = "none";
          continue;
        }

        /* Concave horizontal cylinder: center flat, outer flanks angle inward & flare taller */
        var phi = clamp(dx / cylRadius, -maxAngleRad, maxAngleRad);
        var x3d = cylRadius * Math.sin(phi) + (dx - cylRadius * phi) * 0.55;
        var z3d = Math.min(cfg.perspective * 0.44, cylRadius * (1 - Math.cos(phi)) * 1.35);
        var rotYDeg = -(phi * 180) / Math.PI;
        var curveT = clamp((absU - 0.12) / 0.88, 0, 1.25);
        var flareY = 1 + edgeBoost * 0.32 * curveT * curveT;
        var flareX = 1 + edgeBoost * 0.08 * curveT * curveT;
        var alpha = absU > 1.38 ? clamp(1 - (absU - 1.38) / 0.35, 0, 1) : 1;

        cards[i].style.opacity = alpha.toFixed(3);
        cards[i].style.pointerEvents = alpha > 0.2 ? "auto" : "none";
        cards[i].style.transform =
          "translate3d(calc(-50% + " +
          x3d.toFixed(2) +
          "px), -50%, " +
          z3d.toFixed(2) +
          "px) rotateY(" +
          rotYDeg.toFixed(2) +
          "deg) scale3d(" +
          flareX.toFixed(4) +
          ", " +
          flareY.toFixed(4) +
          ", 1)";
      }
    }

    function frame(now) {
      rafId = 0;
      if (destroyed || !inView || externallyPaused) return;
      var dt = lastTs ? Math.min(48, now - lastTs) : 16.67;
      lastTs = now;

      if (!dragging) {
        if (!reduced) {
          offset += (cfg.speed * dt) / 1000;
        }
        if (Math.abs(velocity) > 0.04) {
          offset += velocity * (dt / 16.67);
          velocity *= Math.pow(0.92, dt / 16.67);
        } else {
          velocity = 0;
        }
      }

      if (offset > trackW || offset < -trackW) {
        offset = offset % trackW;
      }

      layoutCards();

      if (!reduced || dragging || Math.abs(velocity) > 0.04) {
        rafId = requestAnimationFrame(frame);
      }
    }

    function ensureLoop() {
      if (!destroyed && inView && !externallyPaused && !rafId) {
        lastTs = 0;
        rafId = requestAnimationFrame(frame);
      }
    }

    var downCardEl = null;

    function onPointerDown(ev) {
      if (ev.button !== 0 && ev.pointerType === "mouse") return;
      downCardEl = ev.target && ev.target.closest ? ev.target.closest(".sf-ribbon-card") : null;
      dragging = true;
      dragStartX = ev.clientX;
      dragLastX = ev.clientX;
      dragMoved = 0;
      velocity = 0;
      stage.style.cursor = "grabbing";
      if (stage.setPointerCapture) {
        try {
          stage.setPointerCapture(ev.pointerId);
        } catch (_e) {}
      }
      ensureLoop();
    }

    function onPointerMove(ev) {
      if (!dragging) return;
      var dx = ev.clientX - dragLastX;
      dragLastX = ev.clientX;
      dragMoved += Math.abs(dx);
      offset -= dx * 1.15;
      velocity = -dx * 0.9;
      layoutCards();
    }

    function onPointerUp(ev) {
      var clickedCard = downCardEl;
      downCardEl = null;
      if (!dragging) return;
      dragging = false;
      stage.style.cursor = "grab";
      if (stage.releasePointerCapture) {
        try {
          stage.releasePointerCapture(ev.pointerId);
        } catch (_e) {}
      }
      if (ev.type === "pointerup" && dragMoved < 6 && clickedCard && typeof cfg.onSlideClick === "function") {
        var idx = parseInt(clickedCard.dataset.sfSlide, 10);
        if (!isNaN(idx) && items[idx]) {
          cfg.onSlideClick(items[idx], idx);
        }
      }
      ensureLoop();
    }

    function onWheel(ev) {
      if (Math.abs(ev.deltaX) > Math.abs(ev.deltaY) && Math.abs(ev.deltaX) > 2) {
        offset += ev.deltaX * 0.85;
        layoutCards();
      }
    }

    stage.addEventListener("pointerdown", onPointerDown);
    stage.addEventListener("pointermove", onPointerMove);
    stage.addEventListener("pointerup", onPointerUp);
    stage.addEventListener("pointercancel", onPointerUp);
    el.addEventListener("wheel", onWheel, { passive: true });

    var resizeObserver =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(recalcMetrics) : null;
    if (resizeObserver) resizeObserver.observe(el);

    var intersectionObserver =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(function (entries) {
            var entry = entries[0];
            if (!entry) return;
            inView = entry.isIntersecting;
            if (inView && !externallyPaused) {
              ensureLoop();
            } else if (rafId) {
              cancelAnimationFrame(rafId);
              rafId = 0;
            }
          })
        : null;
    if (intersectionObserver) intersectionObserver.observe(el);

    recalcMetrics();
    if (!reduced) {
      ensureLoop();
    }

    return {
      setPaused: function (paused) {
        externallyPaused = Boolean(paused);
        if (externallyPaused) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        } else if (!reduced) {
          ensureLoop();
        }
      },
      isWebGLActive: function () {
        return false;
      },
      getState: function () {
        return {
          mode: isCorridor ? "corridor" : "css-fallback",
          offset: offset,
          velocity: velocity,
          slideCount: count
        };
      },
      destroy: function () {
        destroyed = true;
        cancelAnimationFrame(rafId);
        rafId = 0;
        if (resizeObserver) resizeObserver.disconnect();
        if (intersectionObserver) intersectionObserver.disconnect();
        stage.removeEventListener("pointerdown", onPointerDown);
        stage.removeEventListener("pointermove", onPointerMove);
        stage.removeEventListener("pointerup", onPointerUp);
        stage.removeEventListener("pointercancel", onPointerUp);
        el.removeEventListener("wheel", onWheel);
      }
    };
  }

  /* =========================================================================
   * 6. 8-SLAT VENETIAN BLINDS CASE STAGE (Exact Parallax.CIWauh23.mjs)
   * ========================================================================= */

  var BLIND_SLATS = 8;
  var BLIND_STAGGER = 0.07;
  var BLIND_DURATION = 800;
  var BLIND_HYSTERESIS = 0.15;
  var BLIND_BOOT_MS = 900;
  var BLIND_SETTLE_MS = 200;
  var BLIND_ENTRY_ZONE = 0.14;
  var BLIND_EXIT_PUSH = 0.6;

  function applyBlindsMask(el, progress, goingDown) {
    if (!el || !el.style) return;
    var st = el.style;
    if (progress >= 1) {
      st.maskImage = st.webkitMaskImage = "none";
      st.maskSize = st.webkitMaskSize = "";
      st.maskPosition = st.webkitMaskPosition = "";
      st.maskRepeat = st.webkitMaskRepeat = "";
      return;
    }
    var span = 1 - 7 * BLIND_STAGGER;
    var layers = [];
    var sizes = [];
    var positions = [];
    for (var i = 0; i < BLIND_SLATS; i++) {
      var order = goingDown ? i : 7 - i;
      var o = clamp((progress - order * BLIND_STAGGER) / span, 0, 1);
      var pct = (cubicInOut(o) * 100).toFixed(2);
      layers.push(
        "linear-gradient(" +
          (goingDown ? "to bottom" : "to top") +
          ", #000 " +
          pct +
          "%, transparent " +
          pct +
          "%)"
      );
      sizes.push("100% " + (12.8).toFixed(3) + "%");
      positions.push("0% " + ((i / 7) * 100).toFixed(3) + "%");
    }
    st.maskImage = st.webkitMaskImage = layers.join(",");
    st.maskSize = st.webkitMaskSize = sizes.join(",");
    st.maskPosition = st.webkitMaskPosition = positions.join(",");
    st.maskRepeat = st.webkitMaskRepeat = "no-repeat";
  }

  function setCardVideosPlaying(card, playing) {
    var vids = card.querySelectorAll("video");
    for (var i = 0; i < vids.length; i++) {
      var vid = vids[i];
      if (playing) {
        vid.muted = true;
        var p = vid.play();
        if (p && typeof p.catch === "function") p.catch(function () {});
      } else {
        vid.pause();
      }
    }
  }

  function mountCaseBlindsStage(stageWrapper, scrollEl, sfSmooth, opts) {
    if (!stageWrapper) {
      return {
        goToCase: function () {},
        getActiveIndex: function () { return 0; },
        applyBlindsMask: applyBlindsMask,
        destroy: function () {}
      };
    }

    var cfg = opts || {};
    var reduced = prefersReducedMotion();
    var isWin = isWindowTarget(scrollEl);
    var wheelTarget = isWin ? window : scrollEl;

    var evalRaf = 0;
    var animRaf = 0;
    var activeIndex = -1;
    var targetIndex = 0;
    var animating = false;
    var stickyEnabled = null;
    var lockUntil = 0;
    var wheelLocked = false;
    var lastWheelTs = 0;
    var queuedDir = 0;
    var queuedAt = 0;
    var snappedIdx = -1;
    var snappedUntil = 0;
    var bootUntil = performance.now() + BLIND_BOOT_MS;
    var destroyed = false;
    var queuedTimer = 0;

    function getRefs() {
      var stage =
        stageWrapper.querySelector(".sf-cases-stage") || stageWrapper.firstElementChild;
      if (!stage) return null;
      var slides = Array.from(stage.querySelectorAll(".sf-case-slide"));
      if (!slides.length) slides = Array.from(stage.children);
      return { track: stageWrapper, stage: stage, cards: slides };
    }

    function getMetrics() {
      var refs = getRefs();
      if (!refs || !refs.cards.length) return null;
      var vh = getViewportHeight(scrollEl);
      var rect = refs.track.getBoundingClientRect();
      var relTop = rect.top - getViewportTop(scrollEl);
      return {
        T: getScrollTop(scrollEl) + relTop,
        dist: rect.height - vh,
        n: refs.cards.length,
        vh: vh
      };
    }

    function isBusy() {
      return animating || performance.now() < lockUntil;
    }

    function isStageCentered() {
      if (!stickyEnabled) return false;
      var rect = stageWrapper.getBoundingClientRect();
      var top = rect.top - getViewportTop(scrollEl);
      var bottom = rect.bottom - getViewportTop(scrollEl);
      var vh = getViewportHeight(scrollEl);
      return top < vh * 0.5 && bottom > vh * 0.5;
    }

    function notifyChange(idx, count) {
      var dots = stageWrapper.querySelectorAll("[data-sf-case-dot]");
      for (var i = 0; i < dots.length; i++) {
        var dotIdx = parseInt(dots[i].getAttribute("data-sf-case-dot"), 10);
        dots[i].classList.toggle("is-active", dotIdx === idx);
        dots[i].setAttribute("aria-current", dotIdx === idx ? "true" : "false");
      }
      if (typeof cfg.onChange === "function") {
        cfg.onChange(idx, count);
      }
    }

    function scrollTargetForStep(dir, currentY) {
      var m = getMetrics();
      if (!m || m.dist <= 0) return null;
      var T = m.T;
      var dist = m.dist;
      var n = m.n;
      var vh = m.vh;
      var inside = currentY >= T - 1 && currentY <= T + dist + 1;
      var posDown = function (idx) {
        return T + (dist * (idx + 1 + BLIND_HYSTERESIS + 0.05)) / n;
      };
      var posUp = function (idx) {
        return T + (dist * (idx - BLIND_HYSTERESIS - 0.05)) / n;
      };

      if (dir > 0) {
        if (currentY < T - 1) return T;
        if (inside && activeIndex >= 0 && activeIndex < n - 1) return posDown(activeIndex);
        if (inside && activeIndex === n - 1) return T + dist + vh * BLIND_EXIT_PUSH;
      } else {
        if (currentY > T + dist + 1) return T + dist;
        if (inside && activeIndex > 0) return posUp(activeIndex);
        if (inside && activeIndex === 0) return Math.max(0, T - vh * BLIND_EXIT_PUSH);
      }
      return null;
    }

    function scrollToY(destY) {
      var rounded = Math.round(destY);
      if (sfSmooth && sfSmooth.active) {
        sfSmooth.scrollTo(rounded);
      } else {
        setScrollTop(scrollEl, rounded);
      }
    }

    function snapToY(destY, isEntrySnap) {
      scrollToY(destY);
      wheelLocked = true;
      var now = performance.now();
      var m = getMetrics();
      if (!m || m.dist <= 0) return;
      var idx = clamp(Math.floor(((destY - m.T) / m.dist) * m.n), 0, m.n - 1);
      snappedIdx = idx;
      snappedUntil = now + 1500;
      targetIndex = idx;
      if (isEntrySnap) {
        lockUntil = Math.max(lockUntil, now + 480);
      }
      if (!animating && activeIndex !== -1 && idx !== activeIndex) {
        revealSlide(activeIndex + (idx > activeIndex ? 1 : -1));
      }
    }

    function drainQueuedStep() {
      if (!queuedDir || destroyed) return;
      if (performance.now() - queuedAt > 1600) {
        queuedDir = 0;
        return;
      }
      if (isBusy()) return;
      var curY = sfSmooth && sfSmooth.active ? sfSmooth.target : getScrollTop(scrollEl);
      var dest = scrollTargetForStep(queuedDir, curY);
      queuedDir = 0;
      if (dest !== null) snapToY(dest);
    }

    function revealSlide(nextIdx) {
      var refs = getRefs();
      if (!refs || !refs.cards.length) return;
      var cards = refs.cards;
      var clampedIdx = clamp(nextIdx, 0, cards.length - 1);
      var prevIdx = activeIndex;
      activeIndex = clampedIdx;
      cancelAnimationFrame(animRaf);
      animRaf = 0;

      if (prevIdx !== -1 && cards[prevIdx]) {
        applyBlindsMask(cards[prevIdx], 1, true);
      }
      for (var i = 0; i < cards.length; i++) {
        cards[i].style.zIndex = i === clampedIdx ? "3" : i === prevIdx ? "2" : "1";
        if (i !== clampedIdx && i !== prevIdx) {
          cards[i].style.visibility = "hidden";
          setCardVideosPlaying(cards[i], false);
        }
      }

      var incoming = cards[clampedIdx];
      if (!incoming) return;
      var goingDown = clampedIdx >= prevIdx;

      if (prevIdx !== -1 && !reduced) {
        applyBlindsMask(incoming, 0, goingDown);
      }
      incoming.style.visibility = "visible";
      setCardVideosPlaying(incoming, true);
      notifyChange(clampedIdx, cards.length);

      if (prevIdx === -1 || prevIdx === clampedIdx || reduced) {
        applyBlindsMask(incoming, 1, true);
        if (prevIdx !== -1 && prevIdx !== clampedIdx && cards[prevIdx]) {
          cards[prevIdx].style.visibility = "hidden";
          setCardVideosPlaying(cards[prevIdx], false);
        }
        return;
      }

      var t0 = performance.now();
      var dur = Math.abs(targetIndex - clampedIdx) > 0 ? BLIND_DURATION * 0.55 : BLIND_DURATION;
      animating = true;

      function stepMask(now) {
        if (destroyed) return;
        var prog = Math.min(1, (now - t0) / dur);
        applyBlindsMask(incoming, prog, goingDown);
        if (prog < 1) {
          animRaf = requestAnimationFrame(stepMask);
        } else {
          if (cards[prevIdx] && activeIndex === clampedIdx) {
            cards[prevIdx].style.visibility = "hidden";
            setCardVideosPlaying(cards[prevIdx], false);
          }
          animating = false;
          lockUntil = performance.now() + BLIND_SETTLE_MS;
          evaluate();
          clearTimeout(queuedTimer);
          queuedTimer = setTimeout(drainQueuedStep, 220);
        }
      }

      animRaf = requestAnimationFrame(stepMask);
    }

    function snapImmediate(idx) {
      var refs = getRefs();
      if (!refs || !refs.cards.length) return;
      cancelAnimationFrame(animRaf);
      animRaf = 0;
      animating = false;
      activeIndex = clamp(idx, 0, refs.cards.length - 1);
      for (var i = 0; i < refs.cards.length; i++) {
        refs.cards[i].style.zIndex = i === activeIndex ? "3" : "1";
        applyBlindsMask(refs.cards[i], 1, true);
        refs.cards[i].style.visibility = i === activeIndex ? "visible" : "hidden";
        setCardVideosPlaying(refs.cards[i], i === activeIndex);
      }
      notifyChange(activeIndex, refs.cards.length);
    }

    function resetToStacked() {
      cancelAnimationFrame(animRaf);
      animRaf = 0;
      animating = false;
      var refs = getRefs();
      if (refs) {
        for (var i = 0; i < refs.cards.length; i++) {
          refs.cards[i].style.visibility = "";
          refs.cards[i].style.zIndex = "";
          applyBlindsMask(refs.cards[i], 1, true);
        }
      }
      activeIndex = -1;
    }

    function evaluate() {
      if (destroyed) return;
      var refs = getRefs();
      if (!refs || !refs.cards.length) return;

      var desktopSticky =
        window.innerWidth >= 1200 && getComputedStyle(refs.stage).position === "sticky";

      if (desktopSticky !== stickyEnabled) {
        stickyEnabled = desktopSticky;
        if (!desktopSticky) {
          resetToStacked();
        }
      }
      if (!desktopSticky) return;

      var n = refs.cards.length;
      var vh = getViewportHeight(scrollEl);
      var rect = refs.track.getBoundingClientRect();
      var relTop = rect.top - getViewportTop(scrollEl);
      var relBottom = rect.bottom - getViewportTop(scrollEl);
      var offscreen = relBottom < 0 || relTop > vh;
      var dist = rect.height - vh;
      var progress = (dist > 0 ? clamp(-relTop / dist, 0, 0.9999) : 0) * n;
      var idx = clamp(Math.floor(progress), 0, n - 1);

      if (idx > targetIndex && progress < targetIndex + 1 + BLIND_HYSTERESIS) idx = targetIndex;
      if (idx < targetIndex && progress > targetIndex - BLIND_HYSTERESIS) idx = targetIndex;
      targetIndex = idx;

      if (snappedIdx >= 0) {
        if (performance.now() < snappedUntil && idx !== snappedIdx) {
          targetIndex = snappedIdx;
        } else {
          snappedIdx = -1;
        }
      }

      if (offscreen || performance.now() < bootUntil) {
        if (targetIndex !== activeIndex) snapImmediate(targetIndex);
      } else if (targetIndex !== activeIndex && !animating) {
        revealSlide(
          activeIndex === -1
            ? targetIndex
            : activeIndex + (targetIndex > activeIndex ? 1 : -1)
        );
      }
    }

    function scheduleEvaluate() {
      if (destroyed) return;
      cancelAnimationFrame(evalRaf);
      evalRaf = requestAnimationFrame(evaluate);
    }

    function onWheel(ev) {
      var preActive =
        (typeof cfg.isPreloaderActive === "function" && cfg.isPreloaderActive()) ||
        isPreloaderElement(ev.target);
      if (preActive) {
        if (ev.cancelable) ev.preventDefault();
        setScrollTop(scrollEl, 0);
        return;
      }
      if (
        (typeof cfg.isBlocked === "function" && cfg.isBlocked()) ||
        isOverlayElement(ev.target)
      ) {
        return;
      }
      if (!stickyEnabled || reduced) return;
      var now = performance.now();
      var gap = now - lastWheelTs;
      lastWheelTs = now;
      var freshGesture = gap > 160;
      if (wheelLocked && freshGesture && !isBusy()) {
        wheelLocked = false;
      }

      var m = getMetrics();
      if (!m || m.dist <= 0) return;
      var dy = ev.deltaY * (ev.deltaMode === 1 ? 16 : ev.deltaMode === 2 ? m.vh : 1);
      if (!dy) return;

      var curY = sfSmooth && sfSmooth.active ? sfSmooth.target : getScrollTop(scrollEl);
      var inside = curY >= m.T - 1 && curY <= m.T + m.dist + 1;
      var projected = curY + dy;
      var outsideZone =
        !inside &&
        (dy > 0
          ? curY > m.T + m.dist + 1 || projected < m.T - m.vh * BLIND_ENTRY_ZONE
          : curY < m.T - 1 || projected > m.T + m.dist + m.vh * BLIND_ENTRY_ZONE);

      if ((inside || (!outsideZone && now < lockUntil)) && (isBusy() || wheelLocked)) {
        if (ev.cancelable) ev.preventDefault();
        if (freshGesture && animating) {
          queuedDir = dy > 0 ? 1 : -1;
          queuedAt = now;
        }
        return;
      }

      var dest = scrollTargetForStep(dy > 0 ? 1 : -1, curY);
      if (dest === null) return;
      if (outsideZone) return;

      if (ev.cancelable) ev.preventDefault();
      snapToY(dest, !inside);
    }

    function onTouchBlock(ev) {
      var preActive =
        (typeof cfg.isPreloaderActive === "function" && cfg.isPreloaderActive()) ||
        isPreloaderElement(ev.target);
      if (preActive) {
        if (ev.cancelable) ev.preventDefault();
        return;
      }
      if (
        (typeof cfg.isBlocked === "function" && cfg.isBlocked()) ||
        isOverlayElement(ev.target)
      ) {
        return;
      }
      if (isBusy() && isStageCentered() && ev.cancelable) {
        ev.preventDefault();
      }
    }

    var NAV_KEYS = [" ", "PageDown", "PageUp", "ArrowDown", "ArrowUp", "Home", "End", "Spacebar"];
    function onKeyDown(ev) {
      if (NAV_KEYS.indexOf(ev.key) === -1) return;
      var t = ev.target;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      onTouchBlock(ev);
    }

    function goToCase(index, shouldScroll) {
      var refs = getRefs();
      if (!refs || !refs.cards.length) return;
      var idx = clamp(Number(index) || 0, 0, refs.cards.length - 1);
      targetIndex = idx;
      snappedIdx = idx;
      snappedUntil = performance.now() + 1400;
      bootUntil = 0;

      if (shouldScroll !== false && stickyEnabled) {
        var m = getMetrics();
        if (m && m.dist > 0) {
          var destY = m.T + (m.dist * (idx + 0.35)) / m.n;
          scrollToY(destY);
        }
      }
      revealSlide(idx);
    }

    evaluate();
    var initTimers = [0, 80, 250, 600].map(function (ms) {
      return setTimeout(evaluate, ms);
    });

    var removeScroll = addScrollListener(scrollEl, scheduleEvaluate, { passive: true });
    window.addEventListener("resize", scheduleEvaluate, { passive: true });
    wheelTarget.addEventListener("wheel", onWheel, { passive: false, capture: true });
    wheelTarget.addEventListener("touchmove", onTouchBlock, { passive: false, capture: true });
    window.addEventListener("keydown", onKeyDown);

    return {
      goToCase: goToCase,
      getActiveIndex: function () {
        return activeIndex < 0 ? 0 : activeIndex;
      },
      applyBlindsMask: applyBlindsMask,
      destroy: function () {
        destroyed = true;
        cancelAnimationFrame(evalRaf);
        cancelAnimationFrame(animRaf);
        clearTimeout(queuedTimer);
        initTimers.forEach(clearTimeout);
        removeScroll();
        window.removeEventListener("resize", scheduleEvaluate);
        wheelTarget.removeEventListener("wheel", onWheel, { capture: true });
        wheelTarget.removeEventListener("touchmove", onTouchBlock, { capture: true });
        window.removeEventListener("keydown", onKeyDown);
      }
    };
  }

  /* =========================================================================
   * 7. EXPERTISE 3-COLUMN SYNCHRONIZED SCROLL + CLIP-PATH REVEAL
   * ========================================================================= */

  var EXP_COLOR_ACTIVE = "#ffffff";
  var EXP_COLOR_MUTED = "rgba(255, 255, 255, 0.34)";
  var EXP_HYSTERESIS_PX = 14;
  var EXP_STEP_MS = 110;
  var EXP_REVEAL_MS = 820;
  var EXP_SCALE_MS = 1050;
  var EXP_SCALE_FROM = 1.12;

  function mountExpertiseScroll(sectionEl, scrollEl, opts) {
    if (!sectionEl) {
      return { setActive: function () {}, getActive: function () { return 0; }, destroy: function () {} };
    }

    var cfg = opts || {};
    var reduced = prefersReducedMotion();
    var fineHover = hasFineHoverPointer();

    var items = Array.from(sectionEl.querySelectorAll(".sf-exp-item"));
    var lineEl = sectionEl.querySelector(".sf-exp-line");
    var previewCol = sectionEl.querySelector(".sf-exp-preview-col");
    var previewStack =
      sectionEl.querySelector(".sf-exp-preview-stack") || previewCol;
    var previewImgs = Array.from(sectionEl.querySelectorAll(".sf-exp-preview-img"));
    var infoCol = sectionEl.querySelector(".sf-exp-info-col");
    var infoItems = Array.from(sectionEl.querySelectorAll(".sf-exp-info-item"));

    if (!items.length) {
      return { setActive: function () {}, getActive: function () { return 0; }, destroy: function () {} };
    }

    var activeIdx = -1;
    var targetIdx = 0;
    var fastMode = false;
    var stepTimer = 0;
    var rafId = 0;
    var manualLockUntil = 0;
    var destroyed = false;

    function updatePositions() {
      var desktop = window.innerWidth >= 1024;
      var activeItem = items[activeIdx >= 0 ? activeIdx : 0];
      if (!activeItem) return;

      if (!desktop) {
        if (previewCol) {
          previewCol.style.transition = "";
          previewCol.style.transform = "";
        }
        if (infoCol) {
          infoCol.style.transition = "";
          infoCol.style.transform = "";
        }
        return;
      }

      var itemRect = activeItem.getBoundingClientRect();
      var itemCenterY = itemRect.top + itemRect.height / 2;

      if (lineEl && lineEl.parentElement) {
        var lineParentRect = lineEl.parentElement.getBoundingClientRect();
        var lineTop = Math.round(itemCenterY - lineParentRect.top - lineEl.offsetHeight / 2);
        lineEl.style.top = "0px";
        lineEl.style.transition = reduced ? "none" : "transform 0.5s " + EASE_GLIDE;
        lineEl.style.transform = "translate3d(0," + lineTop + "px,0)";
      }

      if (previewCol && previewStack) {
        var colParent = previewCol.parentElement || sectionEl;
        var parentRect = colParent.getBoundingClientRect();
        var stackH = previewStack.offsetHeight || 260;
        var desiredTop = itemCenterY - parentRect.top - stackH / 2;
        var maxDy = Math.max(0, parentRect.height - stackH);
        var dyPrev = clamp(Math.round(desiredTop), 0, maxDy);
        previewCol.style.transition = reduced ? "none" : "transform 0.5s " + EASE_GLIDE;
        previewCol.style.transform = "translate3d(0," + dyPrev + "px,0)";
      }

      if (infoCol) {
        var infoParent = infoCol.parentElement || sectionEl;
        var infoParentRect = infoParent.getBoundingClientRect();
        var infoH = infoCol.offsetHeight || 160;
        var desiredInfoTop = itemCenterY - infoParentRect.top - infoH / 2;
        var maxInfoDy = Math.max(0, infoParentRect.height - infoH);
        var dyInfo = clamp(Math.round(desiredInfoTop), 0, maxInfoDy);
        infoCol.style.transition = reduced ? "none" : "transform 0.5s " + EASE_GLIDE;
        infoCol.style.transform = "translate3d(0," + dyInfo + "px,0)";
      }
    }

    function applyVisualState(nextIdx, prevIdx) {
      var dir = prevIdx < 0 ? 1 : nextIdx >= prevIdx ? 1 : -1;

      for (var i = 0; i < items.length; i++) {
        var isCurrent = i === nextIdx;
        items[i].classList.toggle("is-active", isCurrent);
        items[i].setAttribute("aria-current", isCurrent ? "true" : "false");
        items[i].style.transition = reduced
          ? "none"
          : fastMode
            ? "color 0.18s ease"
            : "color 0.35s ease";
        items[i].style.color = isCurrent ? EXP_COLOR_ACTIVE : EXP_COLOR_MUTED;
      }

      for (var k = 0; k < infoItems.length; k++) {
        var activeInfo = k === nextIdx;
        infoItems[k].classList.toggle("is-active", activeInfo);
        infoItems[k].style.transition = reduced
          ? "none"
          : "opacity 0.32s " + EASE_UI + ", filter 0.32s " + EASE_UI;
        infoItems[k].style.opacity = activeInfo ? "1" : "0";
        infoItems[k].style.filter = reduced ? "none" : (activeInfo ? "blur(0px)" : "blur(6px)");
        infoItems[k].style.pointerEvents = activeInfo ? "auto" : "none";
      }

      for (var m = 0; m < previewImgs.length; m++) {
        var img = previewImgs[m];
        var isTarget = m === nextIdx;
        var isPrev = m === prevIdx;
        img.style.pointerEvents = isTarget ? "auto" : "none";
        img.setAttribute("aria-hidden", isTarget ? "false" : "true");
        if (img.tagName === "BUTTON" || img.hasAttribute("tabindex")) {
          img.tabIndex = isTarget ? 0 : -1;
        }

        if (isTarget) {
          img.style.zIndex = "3";
          img.style.opacity = "1";
          if (!reduced && prevIdx >= 0 && prevIdx !== nextIdx && typeof img.animate === "function") {
            if (typeof img.getAnimations === "function") {
              img.getAnimations().forEach(function (a) { a.cancel(); });
            }
            var startClip = dir > 0 ? "inset(100% 0% 0% 0%)" : "inset(0% 0% 100% 0%)";
            var mul = fastMode ? 0.45 : 1;
            var revealAnim = img.animate(
              [{ clipPath: startClip }, { clipPath: "inset(0% 0% 0% 0%)" }],
              { duration: EXP_REVEAL_MS * mul, easing: EASE_REVEAL, fill: "both" }
            );
            img.animate(
              [{ transform: "scale(" + EXP_SCALE_FROM + ")" }, { transform: "scale(1)" }],
              { duration: EXP_SCALE_MS * mul, easing: EASE_SCALE, fill: "both" }
            );
            (function (capturedIdx) {
              if (revealAnim && revealAnim.finished) {
                revealAnim.finished
                  .then(function () {
                    if (destroyed) return;
                    if (activeIdx === capturedIdx) {
                      for (var j = 0; j < previewImgs.length; j++) {
                        if (j !== capturedIdx) previewImgs[j].style.opacity = "0";
                      }
                    }
                  })
                  .catch(function () {});
              }
            })(nextIdx);
          } else {
            img.style.clipPath = "inset(0% 0% 0% 0%)";
            img.style.transform = "scale(1)";
          }
        } else if (isPrev && !reduced) {
          img.style.zIndex = "2";
          img.style.opacity = "1";
        } else {
          img.style.zIndex = "1";
          img.style.opacity = "0";
        }
      }

      updatePositions();
      if (typeof cfg.onChange === "function") {
        cfg.onChange(nextIdx);
      }
    }

    function commitActive(idx) {
      var clamped = clamp(idx, 0, items.length - 1);
      if (clamped === activeIdx) return;
      var prev = activeIdx;
      activeIdx = clamped;
      applyVisualState(activeIdx, prev);
    }

    function stepTowardTarget() {
      if (destroyed) return;
      if (activeIdx === targetIdx) {
        stepTimer = 0;
        fastMode = false;
        return;
      }
      fastMode = Math.abs(targetIdx - activeIdx) > 1;
      commitActive(activeIdx + (targetIdx > activeIdx ? 1 : -1));
      stepTimer = setTimeout(stepTowardTarget, EXP_STEP_MS);
    }

    function evaluateScroll() {
      rafId = 0;
      if (destroyed) return;
      if (performance.now() < manualLockUntil) {
        updatePositions();
        return;
      }

      var vh = getViewportHeight(scrollEl);
      var midY = getViewportTop(scrollEl) + Math.min(480, vh * 0.5);
      var distances = items.map(function (el) {
        var r = el.getBoundingClientRect();
        return Math.abs(r.top + r.height / 2 - midY);
      });

      var best = 0;
      for (var i = 1; i < distances.length; i++) {
        if (distances[i] < distances[best]) best = i;
      }

      var cur = clamp(targetIdx, 0, items.length - 1);
      if (best !== cur && distances[best] > distances[cur] - EXP_HYSTERESIS_PX) {
        best = cur;
      }

      targetIdx = best;
      if (activeIdx === -1) {
        commitActive(targetIdx);
      } else if (targetIdx !== activeIdx && !stepTimer) {
        stepTowardTarget();
      } else {
        updatePositions();
      }
    }

    function schedule() {
      if (destroyed) return;
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(evaluateScroll);
    }

    var itemListeners = [];
    items.forEach(function (item, idx) {
      function selectManual() {
        manualLockUntil = performance.now() + 900;
        clearTimeout(stepTimer);
        stepTimer = 0;
        fastMode = false;
        targetIdx = idx;
        commitActive(idx);
      }
      item.addEventListener("click", selectManual);
      itemListeners.push({ el: item, evt: "click", fn: selectManual });

      if (fineHover) {
        item.addEventListener("mouseenter", selectManual);
        itemListeners.push({ el: item, evt: "mouseenter", fn: selectManual });
      }
    });

    commitActive(0);
    var initTimer = setTimeout(schedule, 220);
    var removeScroll = addScrollListener(scrollEl, schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });

    return {
      setActive: function (idx) {
        manualLockUntil = performance.now() + 900;
        clearTimeout(stepTimer);
        stepTimer = 0;
        fastMode = false;
        targetIdx = clamp(Number(idx) || 0, 0, items.length - 1);
        commitActive(targetIdx);
      },
      getActive: function () {
        return activeIdx < 0 ? 0 : activeIdx;
      },
      destroy: function () {
        destroyed = true;
        cancelAnimationFrame(rafId);
        clearTimeout(stepTimer);
        clearTimeout(initTimer);
        removeScroll();
        window.removeEventListener("resize", schedule);
        itemListeners.forEach(function (entry) {
          entry.el.removeEventListener(entry.evt, entry.fn);
        });
      }
    };
  }

  /* =========================================================================
   * 8A. STUDIO VALUES SCROLL HIGHLIGHT (WHAT MATTERS TO US)
   * ========================================================================= */

  function mountValuesScroll(sectionEl, scrollEl, opts) {
    if (!sectionEl) {
      return { setActive: function () {}, destroy: function () {} };
    }

    var cfg = opts || {};
    var reduced = prefersReducedMotion();
    var rows = Array.from(
      sectionEl.querySelectorAll(".sf-value-row, [data-sf-value-item]")
    );
    var visualImg = sectionEl.querySelector(".sf-values-visual-img");

    if (!rows.length) {
      return { setActive: function () {}, destroy: function () {} };
    }

    var activeIdx = -1;
    var rafId = 0;
    var destroyed = false;

    function applyRowState(idx) {
      var clamped = clamp(idx, 0, rows.length - 1);
      if (clamped === activeIdx) return;
      activeIdx = clamped;

      for (var i = 0; i < rows.length; i++) {
        var isPastOrCurrent = i <= activeIdx;
        var isCurrent = i === activeIdx;
        rows[i].classList.toggle("is-active", isCurrent);
        rows[i].style.transition = reduced ? "none" : "opacity 0.3s " + EASE_UI;
        rows[i].style.opacity = isPastOrCurrent ? "1" : "0.32";
      }

      if (visualImg) {
        var nextSrc = rows[activeIdx].getAttribute("data-sf-visual");
        if (nextSrc && visualImg.getAttribute("src") !== nextSrc) {
          visualImg.setAttribute("src", nextSrc);
        }
      }

      if (typeof cfg.onChange === "function") {
        cfg.onChange(activeIdx);
      }
    }

    function evaluate() {
      rafId = 0;
      if (destroyed) return;
      var vh = getViewportHeight(scrollEl);
      var focusY = getViewportTop(scrollEl) + vh * 0.48;
      var best = 0;
      var bestDist = Infinity;

      for (var i = 0; i < rows.length; i++) {
        var r = rows[i].getBoundingClientRect();
        var center = r.top + r.height * 0.5;
        var d = Math.abs(center - focusY);
        if (d < bestDist) {
          bestDist = d;
          best = i;
        }
      }
      applyRowState(best);
    }

    function schedule() {
      if (destroyed) return;
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(evaluate);
    }

    applyRowState(0);
    var removeScroll = addScrollListener(scrollEl, schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });

    return {
      setActive: applyRowState,
      destroy: function () {
        destroyed = true;
        cancelAnimationFrame(rafId);
        removeScroll();
        window.removeEventListener("resize", schedule);
      }
    };
  }

  /* =========================================================================
   * 8B. CHARACTER SCRAMBLE TICKER (Exact me() / he() from shared-lib)
   * ========================================================================= */

  var SCRAMBLE_GLYPHS = "!@#$%^&*+=?<>~";

  function randomScrambleGlyph() {
    return SCRAMBLE_GLYPHS[Math.floor(Math.random() * SCRAMBLE_GLYPHS.length)];
  }

  function scrambleSlice(word, cursor, tail) {
    var out = [];
    for (var i = 0; i < word.length; i++) {
      var ch = word[i];
      if (i < cursor - tail) {
        out.push({ ch: ch, o: 1 });
      } else if (i < cursor) {
        var frac = (cursor - i) / Math.max(1, tail);
        out.push({ ch: ch === " " ? " " : randomScrambleGlyph(), o: 0.25 + 0.6 * frac });
      } else {
        break;
      }
    }
    return out;
  }

  function runScramble(el, words, opts) {
    if (!el) {
      return { stop: function () {}, destroy: function () {} };
    }

    var cfg = Object.assign(
      {
        uppercase: true,
        typeIn: 0.28,
        hold: 0.18,
        typeOut: 0.12,
        tail: 4,
        loop: true,
        effect: "scramble",
        interval: 0.35,
        onWordChange: null
      },
      opts || {}
    );

    var list = (Array.isArray(words) && words.length ? words : ["VIDEOS"]).map(function (w) {
      var s = String(w || "");
      return cfg.uppercase ? s.toUpperCase() : s;
    });

    var reduced = prefersReducedMotion();
    var rafId = 0;
    var stopped = false;
    var startTs = null;
    var lastDraw = -Infinity;
    var lastWordIdx = -1;

    function renderChars(chars) {
      while (el.childNodes.length > chars.length) {
        el.removeChild(el.lastChild);
      }
      for (var i = 0; i < chars.length; i++) {
        var span = el.childNodes[i];
        if (!span || span.nodeType !== 1) {
          span = document.createElement("span");
          el.appendChild(span);
        }
        span.textContent = chars[i].ch;
        span.style.opacity = chars[i].o.toFixed(2);
      }
    }

    function renderPlainWord(word) {
      renderChars(
        word.split("").map(function (c) {
          return { ch: c, o: 1 };
        })
      );
    }

    renderPlainWord(list[0]);

    if (cfg.effect === "swap" || reduced) {
      var stepMs = Math.max(80, (cfg.effect === "swap" ? cfg.interval : cfg.typeIn + cfg.hold + cfg.typeOut) * 1000);
      var tickSwap = function (now) {
        if (stopped) return;
        if (startTs === null) startTs = now;
        var rawIdx = Math.floor(Math.max(0, now - startTs) / stepMs);
        var idx = !cfg.loop && rawIdx >= list.length - 1 ? list.length - 1 : rawIdx % list.length;
        if (idx !== lastWordIdx) {
          lastWordIdx = idx;
          renderPlainWord(list[idx]);
          if (typeof cfg.onWordChange === "function") cfg.onWordChange(list[idx], idx);
        }
        if (cfg.loop || idx !== list.length - 1) {
          rafId = requestAnimationFrame(tickSwap);
        }
      };
      rafId = requestAnimationFrame(tickSwap);
    } else {
      var inMs = Math.max(40, cfg.typeIn * 1000);
      var holdMs = Math.max(20, cfg.hold * 1000);
      var outMs = Math.max(40, cfg.typeOut * 1000);
      var cycleMs = inMs + holdMs + outMs;

      var tickScramble = function (now) {
        if (stopped) return;
        if (startTs === null) startTs = now;
        var elapsed = Math.max(0, now - startTs);
        var wordNum = Math.floor(elapsed / cycleMs);

        if (!cfg.loop && wordNum >= list.length) {
          renderPlainWord(list[list.length - 1]);
          return;
        }

        var idx = wordNum % list.length;
        var word = list[idx];
        var isFinalHold = !cfg.loop && idx === list.length - 1;
        var phase = elapsed % cycleMs;
        var maxCursor = word.length + cfg.tail;

        if (idx !== lastWordIdx) {
          lastWordIdx = idx;
          if (typeof cfg.onWordChange === "function") cfg.onWordChange(word, idx);
        }

        if (now - lastDraw > 45) {
          lastDraw = now;
          var cursor;
          if (phase < inMs) {
            cursor = (phase / inMs) * maxCursor;
          } else if (phase < inMs + holdMs || isFinalHold) {
            cursor = maxCursor;
          } else {
            cursor = (1 - (phase - inMs - holdMs) / outMs) * maxCursor;
          }
          renderChars(scrambleSlice(word, cursor, cfg.tail));
        }
        rafId = requestAnimationFrame(tickScramble);
      };
      rafId = requestAnimationFrame(tickScramble);
    }

    function stop() {
      stopped = true;
      cancelAnimationFrame(rafId);
      rafId = 0;
    }

    return {
      stop: stop,
      destroy: stop
    };
  }

  /* =========================================================================
   * PUBLIC EXPORT
   * ========================================================================= */

  var SFMotion = {
    buildWordmarkSVG: buildWordmarkSVG,
    buildMonogramSVG: buildMonogramSVG,
    buildWordmarkHTML: buildWordmarkHTML,
    buildMonogramHTML: buildMonogramHTML,
    mountScrollLogo: mountScrollLogo,
    mountWarpSurface: mountWarpSurface,
    mountFilmGrain: mountFilmGrain,
    createSmoothScroller: createSmoothScroller,
    mountCurvedRibbon: mountCurvedRibbon,
    mountCaseBlindsStage: mountCaseBlindsStage,
    mountExpertiseScroll: mountExpertiseScroll,
    mountValuesScroll: mountValuesScroll,
    runScramble: runScramble,
    applyBlindsMask: applyBlindsMask
  };

  if (typeof window !== "undefined") {
    window.SFMotion = SFMotion;
  }
})();
