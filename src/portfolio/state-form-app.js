/**
 * Titik Gugat - 1:1 State Form Portfolio Runtime
 * ==============================================
 * Wires all active routes (/, /work, /work/:slug, /lab, /contact),
 * Preloader, PageCurtain, Film Grain, SmoothScroll, ScrollLogo, WebGL2 WarpLogo,
 * 3D Concave Cylindrical Ribbons, 8-Slat Venetian Blinds Case Stage,
 * 3-Column Expertise Scroll Matrix, Asymmetric Lab Checkerboard + Lightbox,
 * and Editorial Direct Contact Info.
 *
 * Exposes window.createStateFormPortfolio({ container, config, onBackToRoom, onToggleDayNight, getTod })
 * Returns { open, close, handleEscape, syncTheme, getRoute, navigate, getActiveBlindsController, getActiveWebGLCount }
 */
(function () {
  "use strict";

  var BENT_ARROW_SVG =
    '<svg width="15" height="15" viewBox="0 0 15 15" fill="none" aria-hidden="true">' +
      '<path d="M3 2.5V8.5H11.5M11.5 8.5L8.5 5.5M11.5 8.5L8.5 11.5" stroke="currentColor" stroke-width="1.3" stroke-linecap="square" stroke-linejoin="miter"/>' +
    "</svg>";

  var MENU_EQ_SVG =
    '<svg width="12" height="8" viewBox="0 0 12 8" fill="none" aria-hidden="true">' +
      '<path d="M0 1.5H12M0 6.5H12" stroke="currentColor" stroke-width="1.3"/>' +
    "</svg>";

  var CLOSE_X_SVG =
    '<svg width="10" height="10" viewBox="0 0 11 11" fill="none" aria-hidden="true">' +
      '<path d="M1 1L10 10M10 1L1 10" stroke="currentColor" stroke-width="1.35"/>' +
    "</svg>";

  function focusNoScroll(el) {
    if (!el || typeof el.focus !== "function") return;
    try {
      el.focus({ preventScroll: true });
    } catch (_err) {
      el.focus();
    }
  }

  function esc(val) {
    return String(val == null ? "" : val)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function safeHref(url) {
    var raw = String(url == null ? "" : url).trim();
    if (!raw) return "#";
    if (/^(https?:|mailto:|\/(?!\/)|\.\/|#)/i.test(raw)) return raw;
    return "#";
  }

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

  function safeEmailAddress(email) {
    return String(email == null ? "" : email).replace(/[\r\n\s]+/g, "").trim();
  }

  function normalizeRoute(route) {
    var r = String(route || "/").trim() || "/";
    if (r.charAt(0) !== "/") r = "/" + r;
    if (r.length > 1 && r.charAt(r.length - 1) === "/") r = r.slice(0, -1);
    return r;
  }

  function isVideoSource(src) {
    if (!src) return false;
    return /\.(mp4|webm|mov)([?#].*)?$/i.test(src) || /^data:video\//i.test(src);
  }

  function rollupText(label) {
    var safe = esc(label);
    return (
      '<span class="sf-roll-clip">' +
        '<span class="sf-roll-track">' +
          '<span class="sf-roll-line">' + safe + "</span>" +
          '<span class="sf-roll-line" aria-hidden="true">' + safe + "</span>" +
        "</span>" +
      "</span>"
    );
  }

  function rollupArrow(svgMarkup) {
    var icon = svgMarkup || BENT_ARROW_SVG;
    return (
      '<span class="sf-arrow-clip" aria-hidden="true">' +
        '<span class="sf-arrow-track">' +
          '<span class="sf-arrow-icon">' + icon + "</span>" +
          '<span class="sf-arrow-icon">' + icon + "</span>" +
        "</span>" +
      "</span>"
    );
  }

  function renderMedia(src, videoUrl, alt, eager, extraClass, fallbackMsg, objectPosition, showControls) {
    var safeAlt = esc(alt || "Titik Gugat visual");
    var cleanVideo = safeMediaSrc(videoUrl);
    var cleanSrc = safeMediaSrc(src);
    var cls = "sf-media-el" + (extraClass ? " " + extraClass : "");
    var posStyle = objectPosition ? ' style="object-position:' + esc(objectPosition) + ';"' : "";
    if (!cleanVideo && !cleanSrc) {
      return (
        '<div class="sf-media-fallback">' +
          "<strong>" + safeAlt + "</strong>" +
          "<span>" + esc(fallbackMsg || "Asset unavailable. Update path in portfolio-config.js.") + "</span>" +
        "</div>"
      );
    }
    var useVideo = isVideoSource(cleanVideo) || (!cleanVideo && isVideoSource(cleanSrc));
    if (useVideo) {
      var vSrc = cleanVideo || cleanSrc;
      var posterAttr =
        cleanVideo && cleanSrc && !isVideoSource(cleanSrc) ? ' poster="' + esc(cleanSrc) + '"' : "";
      var controlsAttr = showControls ? " controls" : "";
      var preloadAttr = showControls ? "auto" : "metadata";
      return (
        '<video class="' + cls + '" src="' + esc(vSrc) + '"' + posterAttr + posStyle +
        ' autoplay muted loop playsinline' + controlsAttr + ' preload="' + preloadAttr + '" aria-label="' + safeAlt +
        '" data-sf-alt="' + safeAlt + '"></video>'
      );
    }
    var loadAttr = eager ? "eager" : "lazy";
    return (
      '<img class="' + cls + '" src="' + esc(cleanSrc) + '" alt="' + safeAlt +
      '" loading="' + loadAttr + '" decoding="async"' + posStyle + ' data-sf-alt="' + safeAlt + '">'
    );
  }

  function normalizePlateEntry(entry, lang) {
    if (typeof entry === "string") {
      return isVideoSource(entry)
        ? { src: "", videoUrl: entry, objectPosition: "", caption: "" }
        : { src: entry, videoUrl: "", objectPosition: "", caption: "" };
    }
    if (entry && typeof entry === "object") {
      var caption =
        lang === "id"
          ? (entry.captionId || entry.caption || entry.captionEn || "")
          : (entry.captionEn || entry.caption || entry.captionId || "");
      return {
        src: entry.src || entry.poster || "",
        videoUrl: entry.videoUrl || "",
        objectPosition: entry.objectPosition || "",
        caption: caption
      };
    }
    return { src: "", videoUrl: "", objectPosition: "", caption: "" };
  }

  function legacyCopy(text) {
    var area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    area.style.left = "-9999px";
    document.body.appendChild(area);
    area.select();
    try {
      document.execCommand("copy");
    } catch (_err) {
      /* ignore blocked clipboard fallback */
    }
    area.remove();
  }

  function copyToClipboard(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(function () {
        return legacyCopy(text);
      });
    }
    return Promise.resolve(legacyCopy(text));
  }

  function easeInOutQuad(t) {
    return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  }

  function buildLangSwitchHTML(id, extraClass, ariaLabel) {
    var cls = "sf-lang-switch" + (extraClass ? " " + extraClass : "");
    return (
      '<div class="' + cls + '" id="' + esc(id) + '" role="group" aria-label="' + esc(ariaLabel || "Language") + '">' +
        '<button type="button" class="sf-lang-btn is-active" data-lang-set="en" aria-pressed="true">EN</button>' +
        '<button type="button" class="sf-lang-btn" data-lang-set="id" aria-pressed="false">ID</button>' +
      "</div>"
    );
  }

  window.createStateFormPortfolio = function createStateFormPortfolio(options) {
    var opts = options || {};
    var container = opts.container;
    if (!container) {
      return {
        open: function () {},
        close: function () {},
        handleEscape: function () { return false; },
        syncTheme: function () {},
        getRoute: function () { return "/"; },
        navigate: function () {},
        getLang: function () { return "en"; },
        setLang: function () { return "en"; },
        getActiveBlindsController: function () { return null; },
        getActiveWebGLCount: function () { return 0; }
      };
    }

    var SF = window.SFMotion || {};
    var initialGlobalConfig = window.TITIK_GUGAT_PORTFOLIO;
    var onBackToRoom = typeof opts.onBackToRoom === "function" ? opts.onBackToRoom : function () {};
    var getTod = typeof opts.getTod === "function" ? opts.getTod : function () { return 1; };

    var DEFAULT_UI = {
      navWork: "Work",
      navLab: "Lab",
      navContact: "Contact",
      backRoom: "3D Room",
      menu: "Menu",
      close: "Close",
      closeMenuAria: "Close menu",
      closeNavAria: "Close navigation menu",
      drawerLabel: "MENU",
      primaryNavAria: "Primary navigation",
      compactNavAria: "Compact navigation",
      mobileNavAria: "Mobile navigation",
      homeAriaSuffix: "Home",
      langGroupAria: "Language",
      getInTouch: "Get in touch",
      footerCtaLines: ["Let's make", "something", "move"],
      selectedWorkLabel: "SELECTED WORK",
      selectedWorkHeading: ["And here are", "those challenges"],
      seeAll: "See All",
      expertiseKicker: "EXPERTISE",
      workLabel: "WORK",
      workHeading: ["We love", "every project"],
      workFilterAll: "All",
      workFilterAria: "Filter projects by category",
      workSeeMore: "See More",
      tagsKey: "Tags",
      industryKey: "Industry",
      defaultReviewLabel: "Production Note",
      exploreCase: "Explore the case",
      projectLabel: "PROJECT",
      overviewLabel: "OVERVIEW",
      challengeLabel: "THE CHALLENGE",
      conceptLabel: "THE CONCEPT",
      otherProjectsLabel: "OTHER PROJECTS",
      otherProjectsHeading: ["Explore more", "projects"],
      noCases: "No cases configured.",
      labTitle: "LAB",
      labGridAria: "Visual R&D archive",
      contactKicker: "CONTACT",
      sendEmail: "Send an email",
      copyEmail: "Copy email",
      copied: "Copied",
      disciplinesLabel: "DISCIPLINES",
      channelsLabel: "CHANNELS",
      heroReelAria: "Featured Titik Gugat reel",
      lightboxArchive: "Archive",
      lightboxPlate: "Visual Plate",
      lightboxClose: "Close",
      lightboxCloseAria: "Close lightbox",
      lightboxPrev: "Previous",
      lightboxPrevAria: "Previous visual",
      lightboxNext: "Next",
      lightboxNextAria: "Next visual",
      mediaUnavailable: "Asset unavailable. Update path in portfolio-config.js.",
      plateKeyVisual: "Key Visual",
      plateStudy: "Study",
      plateWide: "Widescreen Frame",
      plateSequence: "Sequence"
    };

    function getI18n() {
      return window.TITIK_GUGAT_I18N || null;
    }

    function getLang() {
      var api = getI18n();
      if (api && typeof api.getLang === "function") {
        return api.getLang() === "id" ? "id" : "en";
      }
      return document.documentElement.lang === "id" ? "id" : "en";
    }

    function setLang(lang) {
      var api = getI18n();
      if (api && typeof api.setLang === "function") {
        return api.setLang(lang);
      }
      return getLang();
    }

    function getRawConfig() {
      if (opts.config && opts.config !== initialGlobalConfig) return opts.config;
      return window.TITIK_GUGAT_PORTFOLIO || opts.config || {};
    }

    function getConfig() {
      var raw = getRawConfig();
      var api = getI18n();
      if (api && typeof api.resolvePortfolio === "function") {
        return api.resolvePortfolio(raw, getLang()) || raw;
      }
      return raw;
    }

    function getUI() {
      var cfg = getConfig();
      var rawUi = (cfg && cfg.ui) || {};
      var out = {};
      for (var k in DEFAULT_UI) {
        if (Object.prototype.hasOwnProperty.call(DEFAULT_UI, k)) {
          out[k] = rawUi[k] !== undefined && rawUi[k] !== null ? rawUi[k] : DEFAULT_UI[k];
        }
      }
      return out;
    }

    function getNavLinks(ui) {
      var u = ui || getUI();
      return [
        { route: "/work", label: u.navWork },
        { route: "/lab", label: u.navLab },
        { route: "/contact", label: u.navContact }
      ];
    }

    function getCases() {
      var activeCfg = getConfig();
      return Array.isArray(activeCfg.cases) && activeCfg.cases.length
        ? activeCfg.cases
        : (Array.isArray(activeCfg.projects) ? activeCfg.projects : []);
    }

    function getBrand() {
      var activeCfg = getConfig();
      return activeCfg.brand || {
        name: "Titik Gugat",
        wordTop: "TITIK",
        wordBottom: "GUGAT",
        monogram: "TG",
        domain: "titikgugat.my.id",
        email: "hello@titikgugat.my.id",
        foundedYear: "2026",
        socials: [],
        creditText: "©2026 Titik Gugat. All Rights Reserved."
      };
    }

    function getContactConfig() {
      var activeCfg = getConfig();
      return activeCfg.contact || activeCfg.contactOptions || {
        heading: "Have an idea?\nLet's make it move.",
        lead: "Direct studio contact for commercial film direction, photography, 3D and CGI, live stage visuals, and AI animation.",
        emailLabel: "DIRECT EMAIL",
        availabilityLabel: "AVAILABILITY",
        availability: "Open for commercial commissions and creative collaborations worldwide.",
        locationLabel: "STUDIO BASE",
        location: "Jakarta, Indonesia · Worldwide",
        responseNote: "Direct replies from the studio within 1 to 2 business days.",
        disciplines: [
          "Videos & Film",
          "Photography",
          "3D & CGI",
          "Stage Visuals",
          "AI Animation",
          "Creative Direction"
        ]
      };
    }

    function normalizeMediaHref(url) {
      return safeMediaSrc(url || "");
    }

    function isHttpHistoryAvailable() {
      return (
        typeof window !== "undefined" &&
        window.location &&
        /^https?:$/i.test(window.location.protocol || "") &&
        window.history &&
        typeof window.history.pushState === "function"
      );
    }

    function routeToUrlPath(route) {
      var clean = normalizeRoute(route);
      return clean === "/" ? "/portfolio" : clean;
    }

    function syncBrowserUrl(route, syncOpts) {
      if (!isHttpHistoryAvailable()) return;
      var o = syncOpts || {};
      if (o.skipHistory) return;
      try {
        var curUrl = new URL(window.location.href);
        var targetPath = o.view === "room" ? "/" : routeToUrlPath(route);
        if (o.view !== "room") {
          curUrl.searchParams.delete("site");
        }
        var nextSearch = curUrl.searchParams.toString();
        var nextHref = targetPath + (nextSearch ? "?" + nextSearch : "");
        var currentHref = window.location.pathname + window.location.search;
        if (nextHref === currentHref) return;
        var st = { tgView: o.view || "portfolio", route: normalizeRoute(route) };
        if (o.replaceUrl && typeof window.history.replaceState === "function") {
          window.history.replaceState(st, "", nextHref);
        } else {
          window.history.pushState(st, "", nextHref);
        }
      } catch (_histErr) {}
    }

    var reduceMotionQuery = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
    function prefersReducedMotion() {
      return !!(reduceMotionQuery && reduceMotionQuery.matches);
    }

    /* Runtime State */
    var isOpen = false;
    var currentRoute = "/";
    var currentTod = getTod();
    var drawerOpen = false;
    var desktopMenuOpen = false;
    var lightboxOpen = false;
    var lightboxItems = [];
    var lightboxIndex = 0;
    var lastFocusedEl = null;
    var navSeq = 0;
    var pendingRoute = null;
    var curtainRaf = 0;
    var curtainTimers = [];
    var preloaderBooted = false;
    var preloaderActive = false;
    var preloaderSeq = 0;
    var preloaderRaf = 0;
    var preloaderTimer = 0;
    var preloaderScramble = null;
    var copyEmailTimer = 0;

    /* Lifecycle Controller Handles */
    var filmGrain = null;
    var sfSmooth = null;
    var scrollLogo = null;
    var mountedLogoSig = "";
    var activeWarps = [];
    var warpResizeTimer = 0;
    var activeRibbons = [];
    var heroRibbon = null;
    var activeBlinds = null;
    var activeExpertise = null;
    var activeGridCleanups = [];
    var portfolioFilterState = { home: "all", work: "all" };
    var currentCaseDetailPlates = [];

    var brandInit = getBrand();
    var uiInit = getUI();
    var navLinks = getNavLinks(uiInit);
    var footerLinesInit = Array.isArray(uiInit.footerCtaLines) && uiInit.footerCtaLines.length
      ? uiInit.footerCtaLines
      : DEFAULT_UI.footerCtaLines;

    function buildWordmarkMarkup(ariaLabel) {
      var b = getBrand();
      var wSrc = normalizeMediaHref(b.wordmarkSrc || brandInit.wordmarkSrc || "");
      if (typeof SF.buildWordmarkHTML === "function") {
        return SF.buildWordmarkHTML({
          src: wSrc,
          color: "#ffffff",
          ariaLabel: ariaLabel || b.name || "Titik Gugat"
        });
      }
      if (typeof SF.buildWordmarkSVG === "function") {
        return SF.buildWordmarkSVG({
          color: "#ffffff",
          ariaLabel: ariaLabel || b.name || "Titik Gugat"
        });
      }
      return "<span>" + esc(b.name || "Titik Gugat") + "</span>";
    }

    function buildMonogramMarkup(ariaLabel) {
      var b = getBrand();
      var mSrc = normalizeMediaHref(b.markSrc || brandInit.markSrc || "");
      if (typeof SF.buildMonogramHTML === "function") {
        return SF.buildMonogramHTML({
          src: mSrc,
          color: "#ffffff",
          ariaLabel: ariaLabel || b.name || "Titik Gugat"
        });
      }
      if (typeof SF.buildMonogramSVG === "function") {
        return SF.buildMonogramSVG({
          color: "#ffffff",
          ariaLabel: ariaLabel || b.name || "Titik Gugat"
        });
      }
      return "<span>" + esc(b.monogram || "TG") + "</span>";
    }

    /* Mount Persistent State Form Shell inside #site */
    container.innerHTML =
      '<div class="sf-preloader is-done" id="sfPreloader" aria-hidden="true" inert>' +
        '<div class="sf-preloader-progress">' +
          '<div class="sf-preloader-pct" id="sfPreloaderPct">0%</div>' +
          '<div class="sf-preloader-track"><span class="sf-preloader-fill" id="sfPreloaderFill"></span></div>' +
        "</div>" +
        '<div class="sf-preloader-scramble" id="sfPreloaderScramble"></div>' +
      "</div>" +
      '<div class="sf-curtain" id="sfCurtain" aria-hidden="true"></div>' +
      '<header class="sf-header" id="sfHeader">' +
        '<button type="button" class="sf-scroll-logo-btn" id="sfScrollLogoBtn" data-sf-route="/" aria-label="' + esc(brandInit.name) + ' ' + esc(uiInit.homeAriaSuffix) + '">' +
          buildWordmarkMarkup(brandInit.name) +
        "</button>" +
        '<div class="sf-header-right">' +
          '<nav class="sf-top-nav" aria-label="' + esc(uiInit.primaryNavAria) + '">' +
            navLinks.map(function (item) {
              return (
                '<button type="button" class="sf-nav-rollup" data-sf-route="' + item.route + '">' +
                  rollupText(item.label) +
                "</button>"
              );
            }).join("") +
            '<button type="button" class="sf-nav-rollup is-subtle" id="sfBackRoom" data-sf-back-room>' +
              rollupText(uiInit.backRoom) +
            "</button>" +
            buildLangSwitchHTML("sfTopLangSwitch", "", uiInit.langGroupAria) +
          "</nav>" +
          '<div class="sf-compact-bar">' +
            buildLangSwitchHTML("sfCompactLangSwitch", "sf-compact-lang", uiInit.langGroupAria) +
            '<button type="button" class="sf-room-float" id="sfBackRoomFloat" data-sf-back-room>' + esc(uiInit.backRoom) + "</button>" +
            '<div class="sf-menu-anchor">' +
              '<button type="button" class="sf-menu-btn" id="sfMenuToggle" aria-expanded="false" aria-haspopup="menu" aria-controls="sfDesktopMenu">' +
                "<span>" + esc(uiInit.menu) + "</span>" + MENU_EQ_SVG +
              "</button>" +
              '<div class="sf-desktop-menu" id="sfDesktopMenu" role="menu" aria-hidden="true" inert aria-label="' + esc(uiInit.compactNavAria) + '">' +
                '<button type="button" class="sf-dmenu-item is-close" id="sfDesktopMenuClose" role="menuitem" aria-label="' + esc(uiInit.closeMenuAria) + '">' +
                  "<span>" + esc(uiInit.menu) + "</span>" + CLOSE_X_SVG +
                "</button>" +
                navLinks.map(function (item) {
                  return (
                    '<button type="button" class="sf-dmenu-item" role="menuitem" data-sf-route="' + item.route + '">' +
                      rollupText(item.label) +
                    "</button>"
                  );
                }).join("") +
                '<button type="button" class="sf-dmenu-item" role="menuitem" data-sf-back-room>' +
                  rollupText(uiInit.backRoom) +
                "</button>" +
              "</div>" +
            "</div>" +
          "</div>" +
        "</div>" +
      "</header>" +
      '<div class="sf-drawer" id="sfDrawer" aria-hidden="true" inert role="dialog" aria-modal="true" aria-label="' + esc(uiInit.mobileNavAria) + '">' +
        '<div class="sf-drawer-top">' +
          '<button type="button" class="sf-drawer-logo" data-sf-route="/" aria-label="' + esc(brandInit.name) + ' ' + esc(uiInit.homeAriaSuffix) + '">' +
            buildMonogramMarkup(brandInit.name) +
          "</button>" +
          '<div class="sf-drawer-top-right">' +
            buildLangSwitchHTML("sfDrawerLangSwitch", "sf-drawer-lang", uiInit.langGroupAria) +
            '<button type="button" class="sf-menu-btn" id="sfDrawerClose" aria-label="' + esc(uiInit.closeNavAria) + '">' +
              "<span>" + esc(uiInit.close) + "</span>" + CLOSE_X_SVG +
            "</button>" +
          "</div>" +
        "</div>" +
        '<div class="sf-drawer-body">' +
          '<div class="sf-drawer-label sf-label-upper">' + esc(uiInit.drawerLabel) + "</div>" +
          '<nav class="sf-drawer-nav" aria-label="' + esc(uiInit.mobileNavAria) + '">' +
            navLinks.map(function (item) {
              return (
                '<button type="button" class="sf-drawer-link" data-sf-route="' + item.route + '">' +
                  rollupText(item.label) +
                "</button>"
              );
            }).join("") +
          "</nav>" +
        "</div>" +
        '<div class="sf-drawer-foot">' +
          '<div class="sf-drawer-actions">' +
            '<button type="button" class="sf-btn-primary sf-drawer-cta" data-sf-route="/contact">' +
              rollupText(uiInit.getInTouch) + rollupArrow(BENT_ARROW_SVG) +
            "</button>" +
            '<button type="button" class="sf-btn-ghost sf-drawer-room" data-sf-back-room>' + esc(uiInit.backRoom) + "</button>" +
          "</div>" +
          '<div class="sf-drawer-meta">' +
            '<a class="sf-drawer-email" href="mailto:' + esc(safeEmailAddress(brandInit.email)) + '">' + esc(brandInit.email) + "</a>" +
            '<div class="sf-drawer-socials">' +
              (brandInit.socials || []).map(function (s) {
                return (
                  '<a href="' + esc(safeHref(s.href)) + '" target="_blank" rel="noopener noreferrer">' +
                    esc(s.label) +
                  "</a>"
                );
              }).join("") +
            "</div>" +
          "</div>" +
        "</div>" +
      "</div>" +
      '<main class="sf-main" id="sfMain" tabindex="-1"></main>' +
      '<footer class="sf-footer" id="sfFooter">' +
        '<div class="sf-footer-top">' +
          '<div class="sf-footer-col-left">' +
            (brandInit.socials || []).map(function (s) {
              return (
                '<a class="sf-nav-rollup" href="' + esc(safeHref(s.href)) + '" target="_blank" rel="noopener noreferrer">' +
                  rollupText(s.label) +
                "</a>"
              );
            }).join("") +
          "</div>" +
          '<div class="sf-footer-col-center">' +
            '<a class="sf-nav-rollup" href="mailto:' + esc(safeEmailAddress(brandInit.email)) + '">' +
              rollupText(brandInit.email) +
            "</a>" +
          "</div>" +
          '<div class="sf-footer-col-right">' +
            navLinks.map(function (item) {
              return (
                '<button type="button" class="sf-nav-rollup" data-sf-route="' + item.route + '">' +
                  rollupText(item.label) +
                "</button>"
              );
            }).join("") +
          "</div>" +
        "</div>" +
        '<div class="sf-footer-mid">' +
          '<div class="sf-footer-mid-spacer" aria-hidden="true"></div>' +
          '<div class="sf-footer-cta-heading">' +
            footerLinesInit.map(function (line) { return "<span>" + esc(line) + "</span>"; }).join("") +
          "</div>" +
          '<div class="sf-footer-cta-wrap">' +
            '<button type="button" class="sf-btn-primary" data-sf-route="/contact">' +
              rollupText(uiInit.getInTouch) + rollupArrow(BENT_ARROW_SVG) +
            "</button>" +
          "</div>" +
        "</div>" +
        '<div class="sf-footer-bottom">' +
          '<div class="sf-footer-wordmark">' + buildWordmarkMarkup(brandInit.name) + "</div>" +
          '<div class="sf-footer-credit">' +
            "<span>" + esc(brandInit.creditText || "©2026 Titik Gugat. All Rights Reserved.") + "</span>" +
            "<span>" + esc(brandInit.domain || "titikgugat.my.id") + "</span>" +
          "</div>" +
          '<div class="sf-footer-spacer" aria-hidden="true"></div>' +
        "</div>" +
      "</footer>" +
      '<div class="sf-modal-backdrop sf-lightbox-backdrop" id="sfLightbox" aria-hidden="true" inert role="dialog" aria-modal="true" aria-labelledby="sfLbTitle">' +
        '<span class="sf-sr-only" id="sfLbTag">' + esc(uiInit.lightboxArchive) + "</span>" +
        '<span class="sf-sr-only" id="sfLbTitle">' + esc(uiInit.lightboxPlate) + "</span>" +
        '<span class="sf-sr-only" id="sfLbCaption"></span>' +
        '<span class="sf-sr-only" id="sfLbCounter" aria-live="polite">01 / 01</span>' +
        '<button type="button" class="sf-sr-only sf-lb-a11y-btn" id="sfLbClose" aria-label="' + esc(uiInit.lightboxCloseAria) + '">' + esc(uiInit.lightboxClose) + "</button>" +
        '<button type="button" class="sf-sr-only sf-lb-a11y-btn" id="sfLbPrev" aria-label="' + esc(uiInit.lightboxPrevAria) + '">' + esc(uiInit.lightboxPrev) + "</button>" +
        '<button type="button" class="sf-sr-only sf-lb-a11y-btn" id="sfLbNext" aria-label="' + esc(uiInit.lightboxNextAria) + '">' + esc(uiInit.lightboxNext) + "</button>" +
        '<div class="sf-lightbox-stage" id="sfLbStage"></div>' +
      "</div>";

    var elPreloader = container.querySelector("#sfPreloader");
    var elPreloaderPct = container.querySelector("#sfPreloaderPct");
    var elPreloaderFill = container.querySelector("#sfPreloaderFill");
    var elPreloaderScramble = container.querySelector("#sfPreloaderScramble");
    var elCurtain = container.querySelector("#sfCurtain");
    var elHeader = container.querySelector("#sfHeader");
    var elTopNav = container.querySelector(".sf-top-nav");
    var elCompactBar = container.querySelector(".sf-compact-bar");
    var elScrollLogoBtn = container.querySelector("#sfScrollLogoBtn");
    var elCompactLangSwitch = container.querySelector("#sfCompactLangSwitch");
    var elBackRoomFloat = container.querySelector("#sfBackRoomFloat");
    var elMenuToggle = container.querySelector("#sfMenuToggle");
    var elDesktopMenu = container.querySelector("#sfDesktopMenu");
    var elDrawer = container.querySelector("#sfDrawer");
    var elMain = container.querySelector("#sfMain");
    var elFooter = container.querySelector("#sfFooter");
    var elLightbox = container.querySelector("#sfLightbox");

    if (elPreloader) elPreloader.inert = true;
    if (elDesktopMenu) elDesktopMenu.inert = true;
    if (elDrawer) elDrawer.inert = true;
    if (elLightbox) elLightbox.inert = true;

    /* Film grain overlay disabled per design preference */

    function pauseAllVideos() {
      var vids = container.querySelectorAll("video");
      for (var i = 0; i < vids.length; i++) {
        try {
          vids[i].pause();
        } catch (_err) {}
      }
    }

    function isOverlayBlocked() {
      return drawerOpen || lightboxOpen;
    }

    function isPreloaderBlocked() {
      return preloaderActive;
    }

    function syncOverlayInert() {
      var blocked = drawerOpen || lightboxOpen || preloaderActive;
      container.classList.toggle("is-overlay-locked", blocked);
      if (elHeader) {
        elHeader.inert = blocked;
        elHeader.setAttribute("aria-hidden", blocked ? "true" : "false");
      }
      if (elMain) {
        elMain.inert = blocked;
        elMain.setAttribute("aria-hidden", blocked ? "true" : "false");
      }
      if (elFooter) {
        elFooter.inert = blocked;
        elFooter.setAttribute("aria-hidden", blocked ? "true" : "false");
      }
    }

    function clearCurtainTimers() {
      cancelAnimationFrame(curtainRaf);
      curtainRaf = 0;
      for (var i = 0; i < curtainTimers.length; i++) {
        clearTimeout(curtainTimers[i]);
      }
      curtainTimers = [];
    }

    function resetCurtain() {
      clearCurtainTimers();
      pendingRoute = null;
      if (elCurtain) {
        elCurtain.classList.remove("is-covering", "is-revealing");
      }
    }

    function stopPreloader() {
      preloaderSeq++;
      preloaderActive = false;
      cancelAnimationFrame(preloaderRaf);
      preloaderRaf = 0;
      clearTimeout(preloaderTimer);
      preloaderTimer = 0;
      if (preloaderScramble && typeof preloaderScramble.destroy === "function") {
        preloaderScramble.destroy();
      }
      preloaderScramble = null;
      if (elPreloader) {
        elPreloader.classList.remove("is-lifted");
        elPreloader.classList.add("is-done");
        elPreloader.setAttribute("aria-hidden", "true");
        elPreloader.inert = true;
      }
      syncOverlayInert();
    }

    function runPreloaderOnce() {
      if (preloaderBooted || prefersReducedMotion() || !elPreloader) {
        preloaderBooted = true;
        stopPreloader();
        return;
      }
      preloaderBooted = true;
      preloaderActive = true;
      var seq = ++preloaderSeq;
      var activeCfg = getConfig();
      var preCfg = activeCfg.preloader || {};
      var words = Array.isArray(preCfg.words) && preCfg.words.length
        ? preCfg.words
        : ["VIDEOS", "PHOTOGRAPHY", "3D & CGI", "STAGE VISUAL", "AI ANIMATION"];
      var duration = Math.max(450, Number(preCfg.durationMs) || 1050);

      container.scrollTop = 0;
      elPreloader.classList.remove("is-done", "is-lifted");
      elPreloader.setAttribute("aria-hidden", "false");
      elPreloader.inert = false;
      syncOverlayInert();
      if (elPreloaderPct) elPreloaderPct.textContent = "0%";
      if (elPreloaderFill) elPreloaderFill.style.transform = "scaleX(0)";

      if (elPreloaderScramble && typeof SF.runScramble === "function") {
        preloaderScramble = SF.runScramble(elPreloaderScramble, words, {
          uppercase: true,
          effect: "swap",
          interval: Math.max(0.16, duration / Math.max(1, words.length) / 1000),
          loop: true
        });
      }

      var t0 = performance.now();
      function step(now) {
        if (seq !== preloaderSeq || !isOpen) return;
        var raw = Math.min(1, (now - t0) / duration);
        var eased = easeInOutQuad(raw);
        if (elPreloaderPct) elPreloaderPct.textContent = Math.round(eased * 100) + "%";
        if (elPreloaderFill) elPreloaderFill.style.transform = "scaleX(" + eased.toFixed(4) + ")";

        if (raw < 1) {
          preloaderRaf = requestAnimationFrame(step);
        } else {
          if (preloaderScramble && typeof preloaderScramble.destroy === "function") {
            preloaderScramble.destroy();
            preloaderScramble = null;
          }
          preloaderActive = false;
          syncOverlayInert();
          elPreloader.classList.add("is-lifted");
          preloaderTimer = setTimeout(function () {
            if (seq !== preloaderSeq) return;
            elPreloader.classList.add("is-done");
            elPreloader.setAttribute("aria-hidden", "true");
            elPreloader.inert = true;
          }, 780);
        }
      }
      preloaderRaf = requestAnimationFrame(step);
    }

    function cleanupRouteEffects() {
      clearTimeout(warpResizeTimer);
      warpResizeTimer = 0;
      clearTimeout(copyEmailTimer);
      copyEmailTimer = 0;
      for (var w = 0; w < activeWarps.length; w++) {
        try { activeWarps[w].destroy(); } catch (_e1) {}
      }
      activeWarps = [];

      for (var r = 0; r < activeRibbons.length; r++) {
        try { activeRibbons[r].destroy(); } catch (_e2) {}
      }
      activeRibbons = [];
      heroRibbon = null;

      if (activeBlinds) {
        try { activeBlinds.destroy(); } catch (_e3) {}
        activeBlinds = null;
      }

      if (activeExpertise) {
        try { activeExpertise.destroy(); } catch (_e4) {}
        activeExpertise = null;
      }

      for (var g = 0; g < activeGridCleanups.length; g++) {
        try { activeGridCleanups[g](); } catch (_e5) {}
      }
      activeGridCleanups = [];

      pauseAllVideos();
    }

    function updateHeaderScrollState() {
      if (!elHeader) return;
      var scrolled = container.scrollTop > 80;
      var mobile = window.innerWidth <= 809;
      elHeader.classList.toggle("is-scrolled", scrolled);
      if (elTopNav) {
        elTopNav.inert = scrolled;
        elTopNav.setAttribute("aria-hidden", scrolled ? "true" : "false");
      }
      if (elCompactBar) {
        elCompactBar.inert = !scrolled;
        elCompactBar.setAttribute("aria-hidden", !scrolled ? "true" : "false");
      }
      if (elMenuToggle) {
        elMenuToggle.setAttribute("aria-controls", mobile ? "sfDrawer" : "sfDesktopMenu");
        elMenuToggle.setAttribute("aria-haspopup", mobile ? "dialog" : "menu");
      }
      if (desktopMenuOpen && (mobile || !scrolled)) {
        setDesktopMenu(false, true);
      }
      if (drawerOpen && !mobile) {
        setDrawer(false, true);
      }
    }

    /* Verbatim State Form withCoverUnder scroll blur, dim, and subtle scale behind next section */
    function updateHeroCoverUnder() {
      if (currentRoute !== "/") return;
      var heroEl = elMain && elMain.querySelector(".sf-first-screen");
      if (!heroEl) return;
      var h = heroEl.offsetHeight || container.clientHeight || window.innerHeight || 900;
      var y = container.scrollTop;
      var hidden = y > h * 2.5;
      var wasHidden = heroEl.dataset.sfCoverHidden === "1";

      if (hidden !== wasHidden) {
        heroEl.dataset.sfCoverHidden = hidden ? "1" : "0";
        heroEl.style.visibility = hidden ? "hidden" : "";
        if (hidden) {
          heroEl.style.filter = "";
          heroEl.style.transform = "";
          heroEl.style.willChange = "";
        }
        var heroVids = heroEl.querySelectorAll("video");
        for (var v = 0; v < heroVids.length; v++) {
          try {
            if (hidden) {
              heroVids[v].pause();
            } else {
              var playP = heroVids[v].play();
              if (playP && typeof playP.catch === "function") playP.catch(function () {});
            }
          } catch (_ve) {}
        }
      }

      if (heroRibbon && typeof heroRibbon.setPaused === "function") {
        heroRibbon.setPaused(y >= h);
      }
      if (hidden) return;

      var c = Math.max(0, Math.min(1, y / Math.max(1, h)));
      var eased = 1 - Math.pow(1 - c, 2);
      if (prefersReducedMotion()) {
        heroEl.style.transform = "";
        heroEl.style.willChange = c > 0 ? "filter" : "";
        heroEl.style.filter = c > 0 ? "brightness(" + (1 - 0.35 * eased).toFixed(3) + ")" : "";
      } else {
        heroEl.style.transformOrigin = "50% 0%";
        heroEl.style.willChange = c > 0 ? "transform, filter" : "";
        heroEl.style.transform = c > 0 ? "scale(" + (1 - 0.06 * eased).toFixed(4) + ")" : "";
        heroEl.style.filter =
          c > 0
            ? "blur(" + (10 * eased).toFixed(2) + "px) brightness(" + (1 - 0.35 * eased).toFixed(3) + ")"
            : "";
      }
    }

    function onContainerScroll() {
      if (preloaderActive && container.scrollTop !== 0) {
        container.scrollTop = 0;
        return;
      }
      updateHeaderScrollState();
      updateHeroCoverUnder();
    }
    function onViewportResize() {
      updateHeaderScrollState();
      updateHeroCoverUnder();
    }
    container.addEventListener("scroll", onContainerScroll, { passive: true });
    window.addEventListener("resize", onViewportResize, { passive: true });
    var mobileHeaderMql = window.matchMedia ? window.matchMedia("(max-width: 809px)") : null;
    if (mobileHeaderMql && typeof mobileHeaderMql.addEventListener === "function") {
      mobileHeaderMql.addEventListener("change", onViewportResize);
    }
    updateHeaderScrollState();

    /* Media Error Capture Fallback (poster swap for broken video -> fallback box) */
    container.addEventListener("error", function (ev) {
      var target = ev.target;
      if (!target || (target.tagName !== "IMG" && target.tagName !== "VIDEO")) return;
      if (target.tagName === "VIDEO" && target.poster && !target.dataset.sfPosterSwapped) {
        target.dataset.sfPosterSwapped = "1";
        var posterImg = document.createElement("img");
        posterImg.className = target.className || "sf-media-el";
        posterImg.src = target.poster;
        posterImg.alt = target.dataset.sfAlt || target.getAttribute("aria-label") || "Visual preview";
        posterImg.dataset.sfAlt = posterImg.alt;
        posterImg.decoding = "async";
        if (target.style.width) posterImg.style.width = target.style.width;
        if (target.style.height) posterImg.style.height = target.style.height;
        if (target.style.objectFit) posterImg.style.objectFit = target.style.objectFit;
        if (target.style.objectPosition) posterImg.style.objectPosition = target.style.objectPosition;
        if (target.style.display) posterImg.style.display = target.style.display;
        if (target.style.pointerEvents) posterImg.style.pointerEvents = target.style.pointerEvents;
        target.replaceWith(posterImg);
        return;
      }
      if (target.dataset.sfFallbackApplied) return;
      target.dataset.sfFallbackApplied = "1";
      target.style.display = "none";
      var parent = target.parentElement;
      if (!parent || parent.querySelector(".sf-media-fallback")) return;
      if (getComputedStyle(parent).position === "static") {
        parent.style.position = "relative";
      }
      var fb = document.createElement("div");
      fb.className = "sf-media-fallback";
      fb.innerHTML =
        "<strong>" + esc(target.dataset.sfAlt || target.getAttribute("alt") || "Media placeholder") + "</strong>" +
        "<span>" + esc(getUI().mediaUnavailable) + "</span>";
      parent.appendChild(fb);
    }, true);

    /* Compact Desktop Stacked Dropdown Menu Controls */
    function setDesktopMenu(openState, skipFocusRestore) {
      var next = !!openState;
      if (next === desktopMenuOpen) return;
      desktopMenuOpen = next;
      if (elDesktopMenu) {
        elDesktopMenu.classList.toggle("is-open", desktopMenuOpen);
        elDesktopMenu.setAttribute("aria-hidden", desktopMenuOpen ? "false" : "true");
        elDesktopMenu.inert = !desktopMenuOpen;
      }
      if (elHeader) {
        elHeader.classList.toggle("is-desktop-menu-open", desktopMenuOpen);
      }
      if (elCompactLangSwitch) {
        elCompactLangSwitch.inert = desktopMenuOpen;
        elCompactLangSwitch.setAttribute("aria-hidden", desktopMenuOpen ? "true" : "false");
      }
      if (elBackRoomFloat) {
        elBackRoomFloat.inert = desktopMenuOpen;
        elBackRoomFloat.setAttribute("aria-hidden", desktopMenuOpen ? "true" : "false");
      }
      if (elMenuToggle) {
        elMenuToggle.inert = desktopMenuOpen;
        elMenuToggle.setAttribute("aria-expanded", desktopMenuOpen ? "true" : "false");
      }
      if (desktopMenuOpen) {
        lastFocusedEl = document.activeElement;
        var closeDesktopBtn = elDesktopMenu && elDesktopMenu.querySelector("#sfDesktopMenuClose");
        focusNoScroll(closeDesktopBtn);
      } else if (!skipFocusRestore && lastFocusedEl && container.contains(lastFocusedEl)) {
        var restoreEl = lastFocusedEl;
        lastFocusedEl = null;
        focusNoScroll(restoreEl);
      } else {
        lastFocusedEl = null;
      }
    }

    /* Fullscreen Mobile Drawer Controls */
    function setDrawer(openState, skipFocusRestore) {
      var next = !!openState;
      if (next === drawerOpen) return;
      drawerOpen = next;
      if (!elDrawer) return;
      elDrawer.classList.toggle("is-open", drawerOpen);
      elDrawer.setAttribute("aria-hidden", drawerOpen ? "false" : "true");
      elDrawer.inert = !drawerOpen;
      syncOverlayInert();
      if (elMenuToggle) {
        elMenuToggle.setAttribute("aria-expanded", drawerOpen ? "true" : "false");
      }
      if (drawerOpen) {
        lastFocusedEl = document.activeElement;
        var closeBtn = elDrawer.querySelector("#sfDrawerClose");
        focusNoScroll(closeBtn);
      } else if (!skipFocusRestore && lastFocusedEl && container.contains(lastFocusedEl)) {
        var restoreEl = lastFocusedEl;
        lastFocusedEl = null;
        focusNoScroll(restoreEl);
      } else {
        lastFocusedEl = null;
      }
    }

    /* Lightbox Controls */
    function renderLightboxFrame() {
      var item = lightboxItems[lightboxIndex];
      if (!item || !elLightbox) return;
      var ui = getUI();
      var tagEl = elLightbox.querySelector("#sfLbTag");
      var titleEl = elLightbox.querySelector("#sfLbTitle");
      var stageEl = elLightbox.querySelector("#sfLbStage");
      var capEl = elLightbox.querySelector("#sfLbCaption");
      var countEl = elLightbox.querySelector("#sfLbCounter");
      var prevBtn = elLightbox.querySelector("#sfLbPrev");
      var nextBtn = elLightbox.querySelector("#sfLbNext");

      if (tagEl) tagEl.textContent = (item.tag || ui.lightboxArchive) + (item.year ? " / " + item.year : "");
      if (titleEl) titleEl.textContent = item.title || ui.lightboxPlate;
      if (stageEl) {
        var prevVids = stageEl.querySelectorAll("video");
        for (var pv = 0; pv < prevVids.length; pv++) {
          try { prevVids[pv].pause(); } catch (_err) {}
        }
        stageEl.innerHTML = renderMedia(
          item.src,
          item.videoUrl,
          item.title,
          true,
          "",
          ui.mediaUnavailable,
          item.objectPosition,
          true
        );
      }
      if (capEl) capEl.textContent = item.caption || "";
      if (countEl) {
        countEl.textContent =
          String(lightboxIndex + 1).padStart(2, "0") + " / " + String(lightboxItems.length).padStart(2, "0");
      }
      var multi = lightboxItems.length > 1;
      if (prevBtn) prevBtn.style.display = multi ? "" : "none";
      if (nextBtn) nextBtn.style.display = multi ? "" : "none";
    }

    function openLightbox(items, startIndex) {
      if (!Array.isArray(items) || !items.length || !elLightbox) return;
      if (desktopMenuOpen) setDesktopMenu(false, true);
      lightboxItems = items;
      lightboxIndex = Math.max(0, Math.min(startIndex || 0, items.length - 1));
      lightboxOpen = true;
      lastFocusedEl = document.activeElement;
      renderLightboxFrame();
      elLightbox.inert = false;
      elLightbox.classList.add("is-open");
      elLightbox.setAttribute("aria-hidden", "false");
      syncOverlayInert();
      var closeBtn = elLightbox.querySelector("#sfLbClose");
      focusNoScroll(closeBtn);
    }

    function closeLightbox() {
      if (!lightboxOpen || !elLightbox) return;
      lightboxOpen = false;
      var stageEl = elLightbox.querySelector("#sfLbStage");
      if (stageEl) {
        var vids = stageEl.querySelectorAll("video");
        for (var i = 0; i < vids.length; i++) {
          try { vids[i].pause(); } catch (_err) {}
        }
        stageEl.innerHTML = "";
      }
      elLightbox.classList.remove("is-open");
      elLightbox.setAttribute("aria-hidden", "true");
      elLightbox.inert = true;
      syncOverlayInert();
      if (lastFocusedEl && container.contains(lastFocusedEl)) {
        var restoreEl = lastFocusedEl;
        lastFocusedEl = null;
        focusNoScroll(restoreEl);
      } else {
        lastFocusedEl = null;
      }
    }

    function updateActiveNav(route) {
      var base = route.indexOf("/work/") === 0 ? "/work" : route;
      var els = container.querySelectorAll(".sf-top-nav [data-sf-route], .sf-drawer-link[data-sf-route], .sf-dmenu-item[data-sf-route]");
      for (var i = 0; i < els.length; i++) {
        var r = els[i].getAttribute("data-sf-route");
        var active = r === base;
        els[i].classList.toggle("is-active", active);
        if (active) {
          els[i].setAttribute("aria-current", "page");
        } else {
          els[i].removeAttribute("aria-current");
        }
      }
    }

    function scrollToTop(instant) {
      if (sfSmooth && sfSmooth.active) {
        sfSmooth.scrollTo(0, Boolean(instant));
      } else {
        container.scrollTop = 0;
      }
      if (instant) {
        container.scrollTop = 0;
      }
    }

    /* =====================================================================
     * SHARED VIEW BUILDERS (Cases Blinds Stage)
     * ===================================================================== */

    function renderCaseSlide(item, idx) {
      var ui = getUI();
      var brand = getBrand();
      var review = item.review || {};
      var tags = Array.isArray(item.tags) ? item.tags : [];
      var industries = Array.isArray(item.industry) ? item.industry : [];
      return (
        '<article class="sf-case-slide" data-sf-case-slug="' + esc(item.slug) + '">' +
          '<div class="sf-case-bg">' +
            renderMedia(item.cardMedia || item.heroMedia, item.cardVideo || item.heroVideo, item.title + " showcase frame", idx === 0, "", ui.mediaUnavailable, item.cardObjectPosition) +
          "</div>" +
          '<div class="sf-case-blackout" aria-hidden="true"></div>' +
          '<h3 class="sf-case-title">' + esc(item.title) + "</h3>" +
          '<div class="sf-case-rail">' +
            '<div class="sf-case-glass">' +
              '<div class="sf-case-meta-row">' +
                '<span class="sf-case-meta-key">' + esc(ui.tagsKey) + "</span>" +
                '<div class="sf-case-meta-vals">' +
                  tags.map(function (t) { return "<span>" + esc(t) + "</span>"; }).join("") +
                "</div>" +
              "</div>" +
              '<div class="sf-case-meta-row">' +
                '<span class="sf-case-meta-key">' + esc(ui.industryKey) + "</span>" +
                '<div class="sf-case-meta-vals">' +
                  industries.map(function (ind) { return "<span>" + esc(ind) + "</span>"; }).join("") +
                "</div>" +
              "</div>" +
            "</div>" +
            '<div class="sf-case-review-wrap">' +
              '<div class="sf-case-glass">' +
                '<div class="sf-case-review-label">' + esc(review.label || ui.defaultReviewLabel) + "</div>" +
                '<p class="sf-case-review-quote">' + esc(review.quote || item.headline || "") + "</p>" +
                '<div class="sf-case-review-author">' +
                  '<div class="sf-avatar-38">' +
                    renderMedia(review.avatar || "", "", review.author || item.title, false, "", ui.mediaUnavailable, review.avatarPosition) +
                  "</div>" +
                  '<div>' +
                    '<div class="sf-author-name">' + esc(review.author || brand.name || "Titik Gugat") + "</div>" +
                    '<div class="sf-author-role">' + esc(review.role || item.category || "") + "</div>" +
                  "</div>" +
                "</div>" +
              "</div>" +
              '<button type="button" class="sf-btn-primary is-full" data-sf-route="/work/' + esc(item.slug) + '">' +
                rollupText(ui.exploreCase) + rollupArrow(BENT_ARROW_SVG) +
              "</button>" +
            "</div>" +
          "</div>" +
        "</article>"
      );
    }

    function renderCasesSection(labelText, headingLines, caseList) {
      var list = Array.isArray(caseList) ? caseList : [];
      var count = Math.max(1, list.length);
      return (
        '<section class="sf-cases-section">' +
          '<div class="sf-cases-header">' +
            '<div class="sf-cases-label">' + esc(labelText) + "</div>" +
            '<h2 class="sf-cases-heading">' +
              headingLines.map(function (line) { return "<span>" + esc(line) + "</span>"; }).join("") +
            "</h2>" +
          "</div>" +
          '<div class="sf-cases-track" data-sf-blinds-track style="--sf-case-count:' + count + '">' +
            '<div class="sf-cases-stage">' +
              list.map(renderCaseSlide).join("") +
            "</div>" +
          "</div>" +
        "</section>"
      );
    }

    /* =====================================================================
     * SHARED VIEW BUILDERS (3-Column Square Portfolio Grid + Category Filter)
     * ===================================================================== */

    function normalizeCategoryKey(raw) {
      return String(raw || "")
        .toLowerCase()
        .replace(/&/g, " and ")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "") || "uncategorized";
    }

    function buildBaseCategoryMap() {
      var raw = getRawConfig();
      var baseList = Array.isArray(raw.cases) && raw.cases.length
        ? raw.cases
        : (Array.isArray(raw.projects) ? raw.projects : []);
      var map = {};
      for (var i = 0; i < baseList.length; i++) {
        var c = baseList[i];
        if (c && c.slug) {
          map[c.slug] = normalizeCategoryKey(c.category || (Array.isArray(c.tags) && c.tags[0]) || "");
        }
      }
      return map;
    }

    function getCaseCategoryKey(item, baseMap) {
      if (!item || typeof item !== "object") return "uncategorized";
      if (item.slug && baseMap && baseMap[item.slug]) {
        return baseMap[item.slug];
      }
      return normalizeCategoryKey(item.categoryKey || item.category || (Array.isArray(item.tags) && item.tags[0]) || "");
    }

    function deriveCategories(caseList, ui, baseMap) {
      var cats = [{ key: "all", label: ui.workFilterAll || "All", count: caseList.length }];
      var byKey = {};
      for (var i = 0; i < caseList.length; i++) {
        var item = caseList[i];
        if (!item) continue;
        var key = getCaseCategoryKey(item, baseMap);
        if (!byKey[key]) {
          var label = String(item.category || "").trim() || key;
          var entry = { key: key, label: label, count: 1 };
          byKey[key] = entry;
          cats.push(entry);
        } else {
          byKey[key].count += 1;
        }
      }
      return cats;
    }

    function singularizeCategoryToken(token) {
      if (!token || token.length <= 3) return token;
      if (token.slice(-3) === "ies") return token.slice(0, -3) + "y";
      if (token.slice(-1) === "s" && token.slice(-2) !== "ss") return token.slice(0, -1);
      return token;
    }

    function tokenizeCategoryKey(key) {
      return String(key || "")
        .split("-")
        .filter(function (t) { return t && t !== "and"; })
        .map(singularizeCategoryToken);
    }

    function resolveExpertiseCategoryKey(expItem, idx, rawExpertise, availableKeys) {
      if (!Array.isArray(availableKeys) || !availableKeys.length) return "all";

      var baseItem = null;
      if (Array.isArray(rawExpertise)) {
        if (expItem && expItem.number) {
          for (var r = 0; r < rawExpertise.length; r++) {
            if (rawExpertise[r] && rawExpertise[r].number === expItem.number) {
              baseItem = rawExpertise[r];
              break;
            }
          }
        }
        if (!baseItem && rawExpertise[idx]) {
          baseItem = rawExpertise[idx];
        }
      }

      var rawCandidate =
        (baseItem && baseItem.category) ||
        (expItem && expItem.category) ||
        (baseItem && baseItem.title) ||
        (expItem && expItem.title) ||
        "";

      var expKey = normalizeCategoryKey(rawCandidate);
      if (!expKey || expKey === "uncategorized") return "all";

      /* Tier 1: Exact normalized key match */
      for (var i = 0; i < availableKeys.length; i++) {
        if (availableKeys[i] === expKey) return availableKeys[i];
      }

      /* Tier 2: Singularized key match (e.g. "stage-visuals" -> "stage-visual") */
      var expTokens = tokenizeCategoryKey(expKey);
      var expNorm = expTokens.join("-");
      for (var j = 0; j < availableKeys.length; j++) {
        if (tokenizeCategoryKey(availableKeys[j]).join("-") === expNorm) {
          return availableKeys[j];
        }
      }

      /* Tier 3: Token subset match (e.g. "videos-and-film" -> "videos") */
      var bestKey = "";
      var bestScore = 0;
      for (var k = 0; k < availableKeys.length; k++) {
        var catTokens = tokenizeCategoryKey(availableKeys[k]);
        if (!catTokens.length) continue;
        var allCatInExp = catTokens.every(function (t) { return expTokens.indexOf(t) !== -1; });
        var allExpInCat = expTokens.length > 0 && expTokens.every(function (t) { return catTokens.indexOf(t) !== -1; });
        if (allCatInExp || allExpInCat) {
          var score = Math.min(catTokens.length, expTokens.length) * 10 + (expTokens[0] === catTokens[0] ? 5 : 0);
          if (score > bestScore) {
            bestScore = score;
            bestKey = availableKeys[k];
          }
        }
      }

      return bestKey || "all";
    }

    function formatGridCount(n) {
      return n < 10 ? "0" + String(n) : String(n);
    }

    function renderPortfolioGridCard(item, idx, baseMap, ui) {
      var catKey = getCaseCategoryKey(item, baseMap);
      var catLabel = String(item.category || "").trim();
      var yearLabel = String(item.year || "2026").trim();
      var mediaHtml = renderMedia(
        item.cardMedia || item.heroMedia,
        item.cardVideo || item.heroVideo,
        (item.title || "Project") + " showcase frame",
        idx < 3,
        "",
        ui.mediaUnavailable,
        item.cardObjectPosition
      );
      return (
        '<button type="button" class="sf-work-card" data-sf-route="/work/' + esc(item.slug) +
        '" data-sf-case-slug="' + esc(item.slug) +
        '" data-sf-cat-key="' + esc(catKey) + '">' +
          '<div class="sf-work-card-media">' +
            mediaHtml +
          "</div>" +
          '<div class="sf-work-card-overlay">' +
            '<div class="sf-work-card-panel">' +
              '<div class="sf-work-card-meta">' +
                '<span class="sf-work-card-category">' + esc(catLabel) + "</span>" +
                '<span class="sf-work-card-year sf-num">' + esc(yearLabel) + "</span>" +
              "</div>" +
              '<div class="sf-work-card-head">' +
                '<h3 class="sf-work-card-title">' + esc(item.title || "") + "</h3>" +
                '<span class="sf-work-card-arrow" aria-hidden="true">' + rollupArrow(BENT_ARROW_SVG) + "</span>" +
              "</div>" +
            "</div>" +
          "</div>" +
        "</button>"
      );
    }

    function renderPortfolioGridMoreButton(ui) {
      return (
        '<button type="button" class="sf-btn-primary" data-sf-route="/work">' +
          rollupText(ui.workSeeMore || "See More") + rollupArrow(BENT_ARROW_SVG) +
        "</button>"
      );
    }

    function renderPortfolioGridSection(labelText, headingLines, caseList, options) {
      var ui = getUI();
      var optsGrid = options || {};
      var list = Array.isArray(caseList) ? caseList.filter(Boolean) : [];
      var sectionId = optsGrid.sectionId || "work";
      var maxItems = typeof optsGrid.maxItems === "number" ? optsGrid.maxItems : Infinity;
      var showMoreWhenExceeded = Boolean(optsGrid.showMoreWhenExceeded);
      var showFilter = optsGrid.showFilter !== false;
      var baseMap = buildBaseCategoryMap();
      var categories = deriveCategories(list, ui, baseMap);

      var activeKey = portfolioFilterState[sectionId] || "all";
      var keyExists = false;
      for (var ci = 0; ci < categories.length; ci++) {
        if (categories[ci].key === activeKey) {
          keyExists = true;
          break;
        }
      }
      if (!keyExists) {
        activeKey = "all";
        portfolioFilterState[sectionId] = "all";
      }

      var filtered = activeKey === "all"
        ? list
        : list.filter(function (item) {
            return getCaseCategoryKey(item, baseMap) === activeKey;
          });
      var visible = isFinite(maxItems) ? filtered.slice(0, maxItems) : filtered;
      var hasMore = showMoreWhenExceeded && filtered.length > maxItems;

      var filterHtml = showFilter && categories.length > 1
        ? '<div class="sf-work-filters" role="group" aria-label="' + esc(ui.workFilterAria) + '">' +
            categories.map(function (cat) {
              var isAct = cat.key === activeKey;
              return (
                '<button type="button" class="sf-work-filter' + (isAct ? " is-active" : "") +
                '" data-sf-filter-key="' + esc(cat.key) +
                '" aria-pressed="' + (isAct ? "true" : "false") + '">' +
                  '<span>' + esc(cat.label) + '</span>' +
                  '<span class="sf-work-filter-count sf-num">' + formatGridCount(cat.count) + '</span>' +
                "</button>"
              );
            }).join("") +
          "</div>"
        : "";

      var cardsHtml = visible.length
        ? visible.map(function (item, idx) {
            return renderPortfolioGridCard(item, idx, baseMap, ui);
          }).join("")
        : '<p class="sf-work-empty sf-label-upper">' + esc(ui.noCases) + "</p>";

      var moreHtml =
        '<div class="sf-work-more" data-sf-grid-more' + (hasMore ? "" : " hidden") + ">" +
          (hasMore ? renderPortfolioGridMoreButton(ui) : "") +
        "</div>";

      return (
        '<section class="sf-work-section" data-sf-portfolio-grid="' + esc(sectionId) +
        '" data-sf-grid-max="' + (isFinite(maxItems) ? String(maxItems) : "all") +
        '" data-sf-grid-show-more="' + (showMoreWhenExceeded ? "1" : "0") + '">' +
          '<div class="sf-cases-header">' +
            '<div class="sf-cases-label">' + esc(labelText) + "</div>" +
            '<h2 class="sf-cases-heading">' +
              headingLines.map(function (line) { return "<span>" + esc(line) + "</span>"; }).join("") +
            "</h2>" +
          "</div>" +
          filterHtml +
          '<div class="sf-work-grid" data-sf-grid-cards>' +
            cardsHtml +
          "</div>" +
          moreHtml +
        "</section>"
      );
    }

    function pauseVideosIn(root) {
      if (!root) return;
      var vids = root.querySelectorAll("video");
      for (var i = 0; i < vids.length; i++) {
        try { vids[i].pause(); } catch (_err) {}
      }
    }

    function playVisibleVideosIn(root) {
      if (!root) return;
      var vids = root.querySelectorAll("video");
      for (var i = 0; i < vids.length; i++) {
        var vid = vids[i];
        try {
          vid.muted = true;
          vid.loop = true;
          vid.playsInline = true;
          var p = vid.play();
          if (p && typeof p.catch === "function") p.catch(function () {});
        } catch (_err) {}
      }
    }

    function getCasesForGridSection(sectionId) {
      var allCases = getCases();
      if (sectionId === "home") {
        var featured = allCases.filter(function (c) { return c && c.featured !== false; });
        return featured.length ? featured : allCases;
      }
      return allCases;
    }

    function mountPortfolioGrids() {
      var sections = elMain ? elMain.querySelectorAll("[data-sf-portfolio-grid]") : [];
      for (var s = 0; s < sections.length; s++) {
        (function (sec) {
          var sectionId = sec.getAttribute("data-sf-portfolio-grid") || "work";
          var maxAttr = sec.getAttribute("data-sf-grid-max");
          var maxItems = maxAttr === "all" || !maxAttr ? Infinity : (parseInt(maxAttr, 10) || Infinity);
          var showMoreWhenExceeded = sec.getAttribute("data-sf-grid-show-more") === "1";
          var gridEl = sec.querySelector("[data-sf-grid-cards]");
          var moreEl = sec.querySelector("[data-sf-grid-more]");
          var filterBar = sec.querySelector(".sf-work-filters");

          playVisibleVideosIn(gridEl);

          if (!filterBar) return;

          function onFilterClick(ev) {
            var btn = ev.target && ev.target.closest ? ev.target.closest("[data-sf-filter-key]") : null;
            if (!btn || !filterBar.contains(btn)) return;
            ev.preventDefault();

            var nextKey = btn.getAttribute("data-sf-filter-key") || "all";
            if (portfolioFilterState[sectionId] === nextKey) return;
            portfolioFilterState[sectionId] = nextKey;

            var btns = filterBar.querySelectorAll("[data-sf-filter-key]");
            for (var bi = 0; bi < btns.length; bi++) {
              var isAct = btns[bi].getAttribute("data-sf-filter-key") === nextKey;
              btns[bi].classList.toggle("is-active", isAct);
              btns[bi].setAttribute("aria-pressed", isAct ? "true" : "false");
            }

            pauseVideosIn(gridEl);

            var ui = getUI();
            var baseMap = buildBaseCategoryMap();
            var sourceList = getCasesForGridSection(sectionId);
            var filtered = nextKey === "all"
              ? sourceList
              : sourceList.filter(function (item) {
                  return getCaseCategoryKey(item, baseMap) === nextKey;
                });
            var visible = isFinite(maxItems) ? filtered.slice(0, maxItems) : filtered;
            var hasMore = showMoreWhenExceeded && filtered.length > maxItems;

            if (gridEl) {
              gridEl.innerHTML = visible.length
                ? visible.map(function (item, idx) {
                    return renderPortfolioGridCard(item, idx, baseMap, ui);
                  }).join("")
                : '<p class="sf-work-empty sf-label-upper">' + esc(ui.noCases) + "</p>";
              playVisibleVideosIn(gridEl);
            }

            if (moreEl) {
              if (hasMore) {
                moreEl.innerHTML = renderPortfolioGridMoreButton(ui);
                moreEl.hidden = false;
              } else {
                moreEl.innerHTML = "";
                moreEl.hidden = true;
              }
            }

            if (sfSmooth && typeof sfSmooth.sync === "function") {
              sfSmooth.sync();
            }
          }

          filterBar.addEventListener("click", onFilterClick);
          activeGridCleanups.push(function () {
            filterBar.removeEventListener("click", onFilterClick);
            pauseVideosIn(gridEl);
          });
        })(sections[s]);
      }
    }

    /* =====================================================================
     * PAGE 1: HOME (/)
     * ===================================================================== */

    function renderHome() {
      var activeCfg = getConfig();
      var ui = getUI();
      var hero = activeCfg.hero || {};
      var vision = activeCfg.vision || {};
      var expertise = Array.isArray(activeCfg.expertise) ? activeCfg.expertise : [];
      var homeLab = activeCfg.homeLab || {};
      var allCases = getCases();
      var featured = allCases.filter(function (c) { return c && c.featured !== false; });
      var homeCases = featured.length ? featured : allCases;
      var rawCfg = getRawConfig();
      var rawExpertise = Array.isArray(rawCfg.expertise) ? rawCfg.expertise : [];
      var baseCatMap = buildBaseCategoryMap();
      var workCategoryKeys = [];
      for (var ck = 0; ck < allCases.length; ck++) {
        var cKey = getCaseCategoryKey(allCases[ck], baseCatMap);
        if (cKey && workCategoryKeys.indexOf(cKey) === -1) {
          workCategoryKeys.push(cKey);
        }
      }
      var expertiseFilterKeys = expertise.map(function (item, idx) {
        return resolveExpertiseCategoryKey(item, idx, rawExpertise, workCategoryKeys);
      });
      var headlineLines = Array.isArray(hero.headlineLines) && hero.headlineLines.length
        ? hero.headlineLines
        : ["Where", "ideas take", "shape"];
      var tags = hero.cornerTags || {
        row1: "MOTION DESIGN",
        row2: "STAGE VISUAL",
        row3Left: "3D",
        row3Right: "CGI"
      };
      var labLines = Array.isArray(homeLab.headingLines) && homeLab.headingLines.length
        ? homeLab.headingLines
        : ["Made out", "of curiosity"];
      var selectedHeading = Array.isArray(ui.selectedWorkHeading) && ui.selectedWorkHeading.length
        ? ui.selectedWorkHeading
        : DEFAULT_UI.selectedWorkHeading;

      return (
        '<section class="sf-first-screen">' +
          '<h1 class="sf-hero-heading">' +
            headlineLines.map(function (line) { return "<span>" + esc(line) + "</span>"; }).join(" ") +
          "</h1>" +
          '<div class="sf-hero-ribbon" id="sfHeroRibbon" aria-label="' + esc(ui.heroReelAria) + '"></div>' +
          '<div class="sf-hero-services" aria-hidden="true">' +
            '<span class="sf-hero-srv-row1">' + esc(tags.row1 || "MOTION DESIGN") + "</span>" +
            '<span class="sf-hero-srv-row2">' + esc(tags.row2 || "STAGE VISUAL") + "</span>" +
            '<div class="sf-hero-srv-row3">' +
              "<span>" + esc(tags.row3Left || "3D") + "</span>" +
              "<span>" + esc(tags.row3Right || "CGI") + "</span>" +
            "</div>" +
          "</div>" +
          '<div class="sf-hero-desc">' +
            '<p class="sf-hero-lead">' + esc(hero.lead || "") + "</p>" +
            '<button type="button" class="sf-btn-primary is-full sf-hero-cta" data-sf-route="/contact">' +
              rollupText(hero.ctaLabel || ui.getInTouch) + rollupArrow(BENT_ARROW_SVG) +
            "</button>" +
          "</div>" +
        "</section>" +
        '<div class="sf-home-body">' +
          '<section class="sf-vision">' +
            '<div class="sf-vision-quote-col">' +
              '<p class="sf-vision-quote">' + esc(vision.quote || "") + "</p>" +
              '<div class="sf-author-row">' +
                '<div class="sf-avatar-46">' +
                  renderMedia(vision.avatar || "", "", vision.author || "Titik Gugat", false, "", ui.mediaUnavailable, vision.avatarPosition) +
                "</div>" +
                '<div>' +
                  '<div class="sf-author-name">' + esc(vision.author || "Titik Gugat") + "</div>" +
                  '<div class="sf-author-role">' + esc(vision.role || "Founder & Creative Director") + "</div>" +
                "</div>" +
              "</div>" +
            "</div>" +
            '<div class="sf-vision-statement-col">' +
              '<div class="sf-vision-warp" id="sfVisionWarp"></div>' +
            "</div>" +
          "</section>" +
          renderPortfolioGridSection(ui.selectedWorkLabel, selectedHeading, homeCases, {
            sectionId: "home",
            maxItems: 6,
            showMoreWhenExceeded: true
          }) +
          '<section class="sf-expertise" id="sfExpertiseSection">' +
            '<div class="sf-exp-kicker sf-label-upper">' + esc(ui.expertiseKicker) + "</div>" +
            '<div class="sf-expertise-grid">' +
              '<div class="sf-exp-line" aria-hidden="true"></div>' +
              '<div class="sf-exp-preview-col">' +
                '<div class="sf-exp-preview-stack">' +
                  expertise.map(function (item, idx) {
                    var filterKey = expertiseFilterKeys[idx] || "all";
                    return (
                      '<button type="button" class="sf-exp-preview-img" data-sf-exp-img="' + idx +
                      '" data-sf-route="/work" data-sf-work-filter="' + esc(filterKey) +
                      '" aria-label="' + esc(item.title) + ' - ' + esc(ui.navWork) +
                      '" tabindex="' + (idx === 0 ? "0" : "-1") +
                      '" aria-hidden="' + (idx === 0 ? "false" : "true") + '">' +
                        renderMedia(item.preview, item.previewVideo || "", item.title, true, "", ui.mediaUnavailable, item.previewPosition) +
                      "</button>"
                    );
                  }).join("") +
                "</div>" +
              "</div>" +
              '<div class="sf-exp-list-col" role="list">' +
                expertise.map(function (item, idx) {
                  var filterKey = expertiseFilterKeys[idx] || "all";
                  return (
                    '<button type="button" class="sf-exp-item' + (idx === 0 ? " is-active" : "") +
                    '" data-sf-exp-btn="' + idx +
                    '" data-sf-route="/work" data-sf-work-filter="' + esc(filterKey) + '">' +
                      esc(item.title) +
                    "</button>"
                  );
                }).join("") +
              "</div>" +
              '<div class="sf-exp-info-col">' +
                expertise.map(function (item, idx) {
                  return (
                    '<div class="sf-exp-info-item' + (idx === 0 ? " is-active" : "") + '">' +
                      '<p class="sf-exp-info-desc">' + esc(item.description) + "</p>" +
                      '<span class="sf-exp-info-num">' + esc(item.number) + "</span>" +
                    "</div>"
                  );
                }).join("") +
              "</div>" +
            "</div>" +
          "</section>" +
          '<section class="sf-home-lab">' +
            '<div class="sf-home-lab-ribbon" id="sfHomeLabRibbon" aria-hidden="true"></div>' +
            '<div class="sf-home-lab-head">' +
              '<div class="sf-label-upper">' + esc(homeLab.label || "THE LAB") + "</div>" +
              '<h2 class="sf-home-lab-heading">' +
                labLines.map(function (line) { return "<span>" + esc(line) + "</span>"; }).join("") +
              "</h2>" +
            "</div>" +
            '<div class="sf-home-lab-foot">' +
              '<p class="sf-home-lab-body">' + esc(homeLab.body || "") + "</p>" +
              '<button type="button" class="sf-link-btn" data-sf-route="/lab">' +
                rollupText(homeLab.ctaLabel || "Enter the lab") + rollupArrow(BENT_ARROW_SVG) +
              "</button>" +
            "</div>" +
          "</section>" +
        "</div>"
      );
    }

    /* =====================================================================
     * PAGE 2: WORK (/work)
     * ===================================================================== */

    function renderWork() {
      var ui = getUI();
      var workHeading = Array.isArray(ui.workHeading) && ui.workHeading.length
        ? ui.workHeading
        : DEFAULT_UI.workHeading;
      return renderPortfolioGridSection(ui.workLabel, workHeading, getCases(), {
        sectionId: "work",
        maxItems: Infinity,
        showMoreWhenExceeded: false
      });
    }

    /* =====================================================================
     * PAGE 3: CASE DETAIL (/work/:slug)
     * ===================================================================== */

    function renderCaseDetail(slug) {
      var ui = getUI();
      var cases = getCases();
      var item = null;
      for (var i = 0; i < cases.length; i++) {
        if (cases[i].slug === slug) {
          item = cases[i];
          break;
        }
      }
      if (!item) item = cases[0];
      if (!item) {
        return '<section class="sf-case-detail"><p class="sf-label-upper">' + esc(ui.noCases) + "</p></section>";
      }

      var lang = getLang();
      var imgs1List = (item.images1 || []).map(function (entry) {
        return normalizePlateEntry(entry, lang);
      });
      var imgs2List = (item.images2 || []).map(function (entry) {
        return normalizePlateEntry(entry, lang);
      });

      var plates = [];
      plates.push({
        title: item.title + " " + ui.plateKeyVisual,
        tag: item.category || ui.projectLabel,
        year: item.year || "2026",
        src: item.heroMedia || item.cardMedia,
        videoUrl: item.heroVideo || item.cardVideo || "",
        objectPosition: item.heroObjectPosition || item.cardObjectPosition || "",
        caption: item.headline || ""
      });
      imgs1List.forEach(function (p, idx) {
        plates.push({
          title: item.title + " " + ui.plateStudy + " 0" + (idx + 1),
          tag: item.category || ui.projectLabel,
          year: item.year || "2026",
          src: p.src,
          videoUrl: p.videoUrl,
          objectPosition: p.objectPosition,
          caption: p.caption || (item.overview && item.overview[idx]) || item.headline || ""
        });
      });
      var wideIndex = -1;
      if (item.wideImage || item.wideVideo) {
        wideIndex = plates.length;
        plates.push({
          title: item.title + " " + ui.plateWide,
          tag: item.category || ui.projectLabel,
          year: item.year || "2026",
          src: item.wideImage || "",
          videoUrl: item.wideVideo || "",
          objectPosition: item.wideObjectPosition || "",
          caption: item.conceptCaption || ""
        });
      }
      var img2Start = plates.length;
      imgs2List.forEach(function (p, idx) {
        plates.push({
          title: item.title + " " + ui.plateSequence + " 0" + (idx + 1),
          tag: item.category || ui.projectLabel,
          year: item.year || "2026",
          src: p.src,
          videoUrl: p.videoUrl,
          objectPosition: p.objectPosition,
          caption: p.caption || (item.concept && item.concept[idx]) || ""
        });
      });
      currentCaseDetailPlates = plates;

      var others = cases.filter(function (c) { return c.slug !== item.slug; }).slice(0, 3);
      var otherHeading = Array.isArray(ui.otherProjectsHeading) && ui.otherProjectsHeading.length
        ? ui.otherProjectsHeading
        : DEFAULT_UI.otherProjectsHeading;

      return (
        '<article class="sf-case-detail">' +
          '<div class="sf-cd-intro">' +
            '<div class="sf-cd-intro-left">' +
              '<div class="sf-cd-top-meta">' +
                '<span class="sf-label-upper">' + esc(ui.projectLabel) + "</span>" +
                '<span class="sf-label-upper sf-num">' + esc(item.year || "2026") + "</span>" +
              "</div>" +
              '<h1 class="sf-cd-title">' + esc(item.title) + "</h1>" +
              '<div class="sf-cd-tags-grid">' +
                '<div class="sf-case-meta-row">' +
                  '<span class="sf-case-meta-key">' + esc(ui.tagsKey) + "</span>" +
                  '<div class="sf-case-meta-vals">' +
                    (item.tags || []).map(function (t) { return "<span>" + esc(t) + "</span>"; }).join("") +
                  "</div>" +
                "</div>" +
                '<div class="sf-case-meta-row">' +
                  '<span class="sf-case-meta-key">' + esc(ui.industryKey) + "</span>" +
                  '<div class="sf-case-meta-vals">' +
                    (item.industry || []).map(function (ind) { return "<span>" + esc(ind) + "</span>"; }).join("") +
                  "</div>" +
                "</div>" +
              "</div>" +
            "</div>" +
            '<div class="sf-cd-intro-right">' +
              '<button type="button" class="sf-zoom-plate" data-sf-case-plate="0" aria-label="' + esc(item.title + " " + ui.plateKeyVisual) + '">' +
                renderMedia(item.heroMedia || item.cardMedia, item.heroVideo || item.cardVideo, item.title + " " + ui.plateKeyVisual, true, "", ui.mediaUnavailable, item.heroObjectPosition || item.cardObjectPosition) +
              "</button>" +
              '<p class="sf-cd-headline">' + esc(item.headline || "") + "</p>" +
            "</div>" +
          "</div>" +
          '<div class="sf-cd-text-band">' +
            '<div class="sf-label-upper">' + esc(ui.overviewLabel) + "</div>" +
            '<div class="sf-cd-paragraphs">' +
              (item.overview || []).map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("") +
            "</div>" +
          "</div>" +
          (imgs1List.length
            ? '<div class="sf-cd-two-up">' +
                imgs1List.map(function (p, idx) {
                  var studyLbl = item.title + " " + ui.plateStudy + " " + (idx + 1);
                  return (
                    '<button type="button" class="sf-zoom-plate" data-sf-case-plate="' + (idx + 1) + '" aria-label="' + esc(studyLbl) + '">' +
                      renderMedia(p.src, p.videoUrl, studyLbl, false, "", ui.mediaUnavailable, p.objectPosition) +
                    "</button>"
                  );
                }).join("") +
              "</div>"
            : "") +
          '<div class="sf-cd-text-band">' +
            '<div class="sf-label-upper">' + esc(ui.challengeLabel) + "</div>" +
            '<div class="sf-cd-paragraphs">' +
              (item.challenge || []).map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("") +
            "</div>" +
          "</div>" +
          (wideIndex >= 0
            ? '<div class="sf-cd-wide">' +
                '<button type="button" class="sf-zoom-plate" data-sf-case-plate="' + wideIndex + '" aria-label="' + esc(item.title + " " + ui.plateWide) + '">' +
                  renderMedia(item.wideImage || "", item.wideVideo || "", item.title + " " + ui.plateWide, false, "", ui.mediaUnavailable, item.wideObjectPosition) +
                "</button>" +
              "</div>"
            : "") +
          '<div class="sf-cd-concept">' +
            '<div class="sf-cd-concept-left">' +
              '<div class="sf-label-upper">' + esc(ui.conceptLabel) + "</div>" +
              (item.conceptCaption ? '<p class="sf-cd-concept-caption">' + esc(item.conceptCaption) + "</p>" : "") +
            "</div>" +
            '<div class="sf-cd-concept-right">' +
              '<h2 class="sf-cd-concept-heading">' + esc(item.conceptHeading || "") + "</h2>" +
              '<div class="sf-cd-paragraphs">' +
                (item.concept || []).map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("") +
              "</div>" +
            "</div>" +
          "</div>" +
          (imgs2List.length
            ? '<div class="sf-cd-two-up">' +
                imgs2List.map(function (p, idx) {
                  var seqLbl = item.title + " " + ui.plateSequence + " " + (idx + 1);
                  return (
                    '<button type="button" class="sf-zoom-plate" data-sf-case-plate="' + (img2Start + idx) + '" aria-label="' + esc(seqLbl) + '">' +
                      renderMedia(p.src, p.videoUrl, seqLbl, false, "", ui.mediaUnavailable, p.objectPosition) +
                    "</button>"
                  );
                }).join("") +
              "</div>"
            : "") +
        "</article>" +
        (others.length
          ? renderCasesSection(ui.otherProjectsLabel, otherHeading, others)
          : "")
      );
    }

    /* =====================================================================
     * PAGE 4: LAB (/lab - 4-Row Asymmetric Checkerboard)
     * ===================================================================== */

    function renderLabCell(item, idx, isBig, ui) {
      if (!item) return '<div class="sf-lab-empty" aria-hidden="true"></div>';
      var u = ui || getUI();
      return (
        '<button type="button" class="sf-lab-cell sf-zoom-plate' + (isBig ? " is-big" : "") +
        '" data-sf-lab-idx="' + idx + '" aria-label="' + esc(item.title || u.labTitle) + '">' +
          renderMedia(item.src, item.videoUrl, item.title || u.labTitle, idx < 3, "", u.mediaUnavailable, item.objectPosition) +
        "</button>"
      );
    }

    function renderLab() {
      var activeCfg = getConfig();
      var ui = getUI();
      var items = Array.isArray(activeCfg.lab) ? activeCfg.lab : [];

      /* Row 1: Big[0] | 2x2([1], empty, empty, [2]) */
      var row1 =
        '<div class="sf-lab-row">' +
          renderLabCell(items[0], 0, true, ui) +
          '<div class="sf-lab-half">' +
            renderLabCell(items[1], 1, false, ui) +
            '<div class="sf-lab-empty" aria-hidden="true"></div>' +
            '<div class="sf-lab-empty" aria-hidden="true"></div>' +
            renderLabCell(items[2], 2, false, ui) +
          "</div>" +
        "</div>";

      /* Row 2: 2x2(empty, empty, [3], empty) | Big[4] */
      var row2 =
        '<div class="sf-lab-row">' +
          '<div class="sf-lab-half">' +
            '<div class="sf-lab-empty" aria-hidden="true"></div>' +
            '<div class="sf-lab-empty" aria-hidden="true"></div>' +
            renderLabCell(items[3], 3, false, ui) +
            '<div class="sf-lab-empty" aria-hidden="true"></div>' +
          "</div>" +
          renderLabCell(items[4], 4, true, ui) +
        "</div>";

      /* Row 3: Big[7] | 2x2([5], empty, empty, [6]) */
      var row3 =
        '<div class="sf-lab-row">' +
          renderLabCell(items[7], 7, true, ui) +
          '<div class="sf-lab-half">' +
            renderLabCell(items[5], 5, false, ui) +
            '<div class="sf-lab-empty" aria-hidden="true"></div>' +
            '<div class="sf-lab-empty" aria-hidden="true"></div>' +
            renderLabCell(items[6], 6, false, ui) +
          "</div>" +
        "</div>";

      /* Row 4: 2x2(empty, [8], [9], empty) | 2x2 extra items or negative space */
      var extras = items.slice(10);
      var row4 =
        '<div class="sf-lab-row">' +
          '<div class="sf-lab-half">' +
            '<div class="sf-lab-empty" aria-hidden="true"></div>' +
            renderLabCell(items[8], 8, false, ui) +
            renderLabCell(items[9], 9, false, ui) +
            '<div class="sf-lab-empty" aria-hidden="true"></div>' +
          "</div>" +
          '<div class="sf-lab-half">' +
            renderLabCell(extras[0], 10, false, ui) +
            '<div class="sf-lab-empty" aria-hidden="true"></div>' +
            '<div class="sf-lab-empty" aria-hidden="true"></div>' +
            renderLabCell(extras[1], 11, false, ui) +
          "</div>" +
        "</div>";

      return (
        '<section class="sf-lab-header">' +
          '<h1 class="sf-label-upper">' + esc(ui.labTitle) + "</h1>" +
        "</section>" +
        '<section class="sf-lab-grid" aria-label="' + esc(ui.labGridAria) + '">' +
          row1 + row2 + row3 + row4 +
        "</section>"
      );
    }

    /* =====================================================================
     * PAGE 5: CONTACT (/contact - Direct Studio Contact Info)
     * ===================================================================== */

    function renderContact() {
      var brand = getBrand();
      var ui = getUI();
      var contact = getContactConfig();
      var headingLines = String(contact.heading || "Have an idea?\nLet's make it move.").split("\n");
      var cleanEmail = safeEmailAddress(brand.email || "hello@titikgugat.my.id");
      var disciplines = Array.isArray(contact.disciplines) && contact.disciplines.length
        ? contact.disciplines
        : ["Videos & Film", "Photography", "3D & CGI", "Stage Visuals", "AI Animation", "Creative Direction"];

      return (
        '<section class="sf-contact-layout">' +
          '<div class="sf-contact-left">' +
            '<div class="sf-label-upper">' + esc(ui.contactKicker) + "</div>" +
            '<div class="sf-contact-socials">' +
              (brand.socials || []).map(function (s) {
                return (
                  '<a class="sf-nav-rollup" href="' + esc(safeHref(s.href)) + '" target="_blank" rel="noopener noreferrer">' +
                    rollupText(s.label) +
                  "</a>"
                );
              }).join("") +
            "</div>" +
            '<div class="sf-contact-direct">' +
              '<div class="sf-contact-meta-block">' +
                '<div class="sf-label-upper">' + esc(contact.locationLabel || "STUDIO BASE") + "</div>" +
                '<p class="sf-contact-meta-val">' + esc(contact.location || "Jakarta, Indonesia · Worldwide") + "</p>" +
              "</div>" +
              '<div class="sf-contact-meta-block">' +
                '<div class="sf-label-upper">' + esc(contact.availabilityLabel || "AVAILABILITY") + "</div>" +
                '<p class="sf-contact-meta-val">' + esc(contact.availability || "Open for commercial commissions and creative collaborations worldwide.") + "</p>" +
              "</div>" +
            "</div>" +
          "</div>" +
          '<div class="sf-contact-right">' +
            '<h1 class="sf-contact-heading">' +
              headingLines.map(function (l) { return "<span>" + esc(l) + "</span>"; }).join("") +
            "</h1>" +
            '<p class="sf-contact-lead">' + esc(contact.lead || "") + "</p>" +
            '<div class="sf-contact-blocks">' +
              '<div class="sf-contact-block">' +
                '<div class="sf-label-upper">' + esc(contact.emailLabel || "DIRECT EMAIL") + "</div>" +
                '<a class="sf-contact-email" id="sfContactEmailLink" href="mailto:' + esc(cleanEmail) + '">' + esc(brand.email || cleanEmail) + "</a>" +
                '<p class="sf-contact-note">' + esc(contact.responseNote || "Direct replies from the studio within 1 to 2 business days.") + "</p>" +
                '<div class="sf-contact-actions">' +
                  '<a class="sf-btn-primary sf-contact-cta" href="mailto:' + esc(cleanEmail) + '">' +
                    rollupText(ui.sendEmail) + rollupArrow(BENT_ARROW_SVG) +
                  "</a>" +
                  '<button type="button" class="sf-btn-ghost sf-contact-copy" id="sfCopyEmailBtn" data-sf-copy-email>' + esc(ui.copyEmail) + "</button>" +
                "</div>" +
              "</div>" +
              '<div class="sf-contact-block">' +
                '<div class="sf-label-upper">' + esc(ui.disciplinesLabel) + "</div>" +
                '<div class="sf-contact-disciplines">' +
                  disciplines.map(function (d) {
                    return '<span class="sf-contact-discipline-tag">' + esc(d) + "</span>";
                  }).join("") +
                "</div>" +
              "</div>" +
              '<div class="sf-contact-block">' +
                '<div class="sf-label-upper">' + esc(ui.channelsLabel) + "</div>" +
                '<div class="sf-contact-channels">' +
                  (brand.socials || []).map(function (s) {
                    return (
                      '<a class="sf-link-btn" href="' + esc(safeHref(s.href)) + '" target="_blank" rel="noopener noreferrer">' +
                        rollupText(s.label) + rollupArrow(BENT_ARROW_SVG) +
                      "</a>"
                    );
                  }).join("") +
                "</div>" +
                '<p class="sf-contact-domain">' + esc(brand.domain || "titikgugat.my.id") + "</p>" +
              "</div>" +
            "</div>" +
          "</div>" +
        "</section>"
      );
    }

    /* =====================================================================
     * ROUTE MOUNTING & MOTION PRIMITIVE WIRING
     * ===================================================================== */

    function mountRouteEffects(route) {
      var activeCfg = getConfig();

      /* Mount Venetian Blinds Case Stage on /work/:slug (Explore more projects) */
      var blindsTrack = elMain.querySelector("[data-sf-blinds-track]");
      if (blindsTrack && typeof SF.mountCaseBlindsStage === "function") {
        activeBlinds = SF.mountCaseBlindsStage(blindsTrack, container, sfSmooth, {
          isBlocked: isOverlayBlocked,
          isPreloaderActive: isPreloaderBlocked
        });
      }

      mountPortfolioGrids();

      if (route === "/") {
        var heroEl = elMain.querySelector("#sfHeroRibbon");
        var heroSlides = (activeCfg.hero && activeCfg.hero.slides) || [];
        if (heroEl && heroSlides.length && typeof SF.mountCurvedRibbon === "function") {
          heroRibbon = SF.mountCurvedRibbon(heroEl, heroSlides, {
            speed: 56,
            autoplay: 56,
            perspective: 1100,
            cardWidth: 228,
            cardHeight: 174,
            gap: 18,
            flatPct: 50,
            idleArc: 0.22,
            edgeScale: 2.05,
            speedFlare: 1.0,
            split: 1.15,
            fringe: 1.0,
            maxAngleDeg: 44,
            onSlideClick: function (slide) {
              if (slide && slide.slug) navigate("/work/" + slide.slug);
            }
          });
          activeRibbons.push(heroRibbon);
        }

        var visionWarpEl = elMain.querySelector("#sfVisionWarp");
        var visionStatement = (activeCfg.vision && activeCfg.vision.warpStatement) || "";
        if (visionWarpEl && visionStatement && typeof SF.mountWarpSurface === "function") {
          activeWarps.push(
            SF.mountWarpSurface(visionWarpEl, {
              source: "text",
              text: visionStatement,
              fontFamily: "Inter",
              fontSize: 40,
              fontWeight: 600,
              lineHeight: 48,
              letterSpacing: -0.04,
              color: "#ffffff",
              align: "left",
              padding: 12,
              warpStrength: 0.09,
              warpScale: 1.7,
              speed: 0.55,
              pointerInfluence: 0.42,
              pointerStrength: 0.4,
              refraction: 0.026,
              chromatic: 0.62,
              ripple: true,
              clickRipple: true,
              idleDrift: 0.36,
              lens: "bulge",
              intro: true,
              introTrigger: "inView",
              introDelay: 0.08
            })
          );
        }

        var expSec = elMain.querySelector("#sfExpertiseSection");
        if (expSec && typeof SF.mountExpertiseScroll === "function") {
          activeExpertise = SF.mountExpertiseScroll(expSec, container, {});
        }

        var labRibbonEl = elMain.querySelector("#sfHomeLabRibbon");
        var labRing = (activeCfg.homeLab && activeCfg.homeLab.ringImages) || [];
        if (labRibbonEl && labRing.length && typeof SF.mountCurvedRibbon === "function") {
          var corridorRing = labRing.slice();
          var shift = Math.max(1, Math.floor(labRing.length / 2) - 1);
          while (corridorRing.length < 22) {
            var nextPick = (corridorRing.length * 3 + shift) % labRing.length;
            corridorRing.push(labRing[nextPick]);
          }
          activeRibbons.push(
            SF.mountCurvedRibbon(labRibbonEl, corridorRing, {
              mode: "corridor",
              speed: 24,
              perspective: 900,
              cardWidth: 214,
              cardHeight: 286,
              gap: 12,
              edgeScale: 1.65,
              maxAngleDeg: 58,
              onSlideClick: function () {
                navigate("/lab");
              }
            })
          );
        }

        updateHeroCoverUnder();
      }

      if (activeWarps.length > 0) {
        warpResizeTimer = setTimeout(function () {
          for (var wi = 0; wi < activeWarps.length; wi++) {
            try { activeWarps[wi].resize(); } catch (_e) {}
          }
        }, 320);
      }
    }

    function safeDecodeSlug(rawSlug) {
      try {
        return decodeURIComponent(rawSlug);
      } catch (_err) {
        return rawSlug;
      }
    }

    function renderRouteContent(route) {
      var clean = normalizeRoute(route);
      currentRoute = clean;
      currentCaseDetailPlates = [];

      if (clean === "/") {
        elMain.innerHTML = renderHome();
      } else if (clean === "/work") {
        elMain.innerHTML = renderWork();
      } else if (clean.indexOf("/work/") === 0) {
        elMain.innerHTML = renderCaseDetail(safeDecodeSlug(clean.slice(6)));
      } else if (clean === "/lab") {
        elMain.innerHTML = renderLab();
      } else if (clean === "/contact") {
        elMain.innerHTML = renderContact();
      } else {
        currentRoute = "/";
        elMain.innerHTML = renderHome();
      }
    }

    function getBrandLogoSignature(b) {
      var wSrc = normalizeMediaHref((b && b.wordmarkSrc) || brandInit.wordmarkSrc || "");
      var aSrc = normalizeMediaHref((b && b.wordmarkAtlasSrc) || "");
      var mSrc = normalizeMediaHref((b && b.markSrc) || brandInit.markSrc || "");
      return wSrc + "|" + aSrc + "|" + mSrc + "|" + ((b && b.name) || "Titik Gugat");
    }

    function mountHeaderScrollLogo(force) {
      if (!elScrollLogoBtn) return;
      var activeBrand = getBrand();
      var sig = getBrandLogoSignature(activeBrand);
      if (!force && scrollLogo && sig === mountedLogoSig) return;
      if (scrollLogo && typeof scrollLogo.destroy === "function") {
        scrollLogo.destroy();
      }
      scrollLogo = null;
      mountedLogoSig = sig;
      elScrollLogoBtn.innerHTML = buildWordmarkMarkup(activeBrand.name);
      if (isOpen && typeof SF.mountScrollLogo === "function") {
        scrollLogo = SF.mountScrollLogo(elScrollLogoBtn, container, {
          color: "#ffffff",
          src: normalizeMediaHref(activeBrand.wordmarkSrc || ""),
          atlasSrc: normalizeMediaHref(activeBrand.wordmarkAtlasSrc || ""),
          markSrc: normalizeMediaHref(activeBrand.markSrc || ""),
          morphStart: 24,
          threshold: 80,
          distance: 280,
          endScale: 0.32,
          slideX: -158,
          staggerMs: 35,
          ariaLabel: activeBrand.name || "Titik Gugat"
        });
      }
    }

    function syncShellCopy() {
      var brand = getBrand();
      var ui = getUI();
      var lang = getLang();
      var navItems = getNavLinks(ui);
      var navMap = {};
      for (var ni = 0; ni < navItems.length; ni++) {
        navMap[navItems[ni].route] = navItems[ni].label;
      }

      if (elScrollLogoBtn) {
        elScrollLogoBtn.setAttribute("aria-label", brand.name + " " + ui.homeAriaSuffix);
        if (getBrandLogoSignature(brand) !== mountedLogoSig) {
          mountHeaderScrollLogo(true);
        }
      }
      if (elTopNav) {
        elTopNav.setAttribute("aria-label", ui.primaryNavAria);
      }
      var navEls = container.querySelectorAll(
        ".sf-top-nav [data-sf-route], .sf-desktop-menu [data-sf-route], .sf-drawer-link[data-sf-route], .sf-footer-col-right [data-sf-route]"
      );
      for (var nsi = 0; nsi < navEls.length; nsi++) {
        var nr = navEls[nsi].getAttribute("data-sf-route");
        if (Object.prototype.hasOwnProperty.call(navMap, nr)) {
          navEls[nsi].innerHTML = rollupText(navMap[nr]);
        }
      }

      var backRoomTop = container.querySelector("#sfBackRoom");
      if (backRoomTop) backRoomTop.innerHTML = rollupText(ui.backRoom);
      if (elBackRoomFloat) elBackRoomFloat.textContent = ui.backRoom;
      var desktopBack = container.querySelector("#sfDesktopMenu [data-sf-back-room]");
      if (desktopBack) desktopBack.innerHTML = rollupText(ui.backRoom);
      var drawerRoom = container.querySelector(".sf-drawer-room");
      if (drawerRoom) drawerRoom.textContent = ui.backRoom;

      if (elMenuToggle) {
        var menuToggleSpan = elMenuToggle.querySelector("span");
        if (menuToggleSpan) menuToggleSpan.textContent = ui.menu;
      }
      if (elDesktopMenu) {
        elDesktopMenu.setAttribute("aria-label", ui.compactNavAria);
        var dClose = elDesktopMenu.querySelector("#sfDesktopMenuClose");
        if (dClose) {
          dClose.setAttribute("aria-label", ui.closeMenuAria);
          var dCloseSpan = dClose.querySelector("span");
          if (dCloseSpan) dCloseSpan.textContent = ui.menu;
        }
      }

      if (elDrawer) {
        elDrawer.setAttribute("aria-label", ui.mobileNavAria);
        var drLogo = elDrawer.querySelector(".sf-drawer-logo");
        if (drLogo) {
          drLogo.setAttribute("aria-label", brand.name + " " + ui.homeAriaSuffix);
          drLogo.innerHTML = buildMonogramMarkup(brand.name);
        }
        var drClose = elDrawer.querySelector("#sfDrawerClose");
        if (drClose) {
          drClose.setAttribute("aria-label", ui.closeNavAria);
          var drCloseSpan = drClose.querySelector("span");
          if (drCloseSpan) drCloseSpan.textContent = ui.close;
        }
        var drLabel = elDrawer.querySelector(".sf-drawer-label");
        if (drLabel) drLabel.textContent = ui.drawerLabel;
        var drNav = elDrawer.querySelector(".sf-drawer-nav");
        if (drNav) drNav.setAttribute("aria-label", ui.mobileNavAria);
        var drCta = elDrawer.querySelector(".sf-drawer-cta");
        if (drCta) drCta.innerHTML = rollupText(ui.getInTouch) + rollupArrow(BENT_ARROW_SVG);
        var drEmail = elDrawer.querySelector(".sf-drawer-email");
        if (drEmail) {
          drEmail.href = "mailto:" + safeEmailAddress(brand.email || "hello@titikgugat.my.id");
          drEmail.textContent = brand.email || "hello@titikgugat.my.id";
        }
        var drSocials = elDrawer.querySelector(".sf-drawer-socials");
        if (drSocials) {
          drSocials.innerHTML = (brand.socials || []).map(function (s) {
            return (
              '<a href="' + esc(safeHref(s.href)) + '" target="_blank" rel="noopener noreferrer">' +
                esc(s.label) +
              "</a>"
            );
          }).join("");
        }
      }

      if (elFooter) {
        var footerSocials = elFooter.querySelector(".sf-footer-col-left");
        if (footerSocials) {
          footerSocials.innerHTML = (brand.socials || []).map(function (s) {
            return (
              '<a class="sf-nav-rollup" href="' + esc(safeHref(s.href)) + '" target="_blank" rel="noopener noreferrer">' +
                rollupText(s.label) +
              "</a>"
            );
          }).join("");
        }
        var footerEmail = elFooter.querySelector(".sf-footer-col-center a");
        if (footerEmail) {
          footerEmail.href = "mailto:" + safeEmailAddress(brand.email || "hello@titikgugat.my.id");
          footerEmail.innerHTML = rollupText(brand.email || "hello@titikgugat.my.id");
        }
        var footerCtaHead = elFooter.querySelector(".sf-footer-cta-heading");
        if (footerCtaHead) {
          var footerLines = Array.isArray(ui.footerCtaLines) && ui.footerCtaLines.length
            ? ui.footerCtaLines
            : DEFAULT_UI.footerCtaLines;
          footerCtaHead.innerHTML = footerLines.map(function (line) {
            return "<span>" + esc(line) + "</span>";
          }).join("");
        }
        var footerCtaBtn = elFooter.querySelector(".sf-footer-cta-wrap .sf-btn-primary");
        if (footerCtaBtn) {
          footerCtaBtn.innerHTML = rollupText(ui.getInTouch) + rollupArrow(BENT_ARROW_SVG);
        }
        var footerWordmark = elFooter.querySelector(".sf-footer-wordmark");
        if (footerWordmark) {
          footerWordmark.innerHTML = buildWordmarkMarkup(brand.name);
        }
        var footerCredit = elFooter.querySelector(".sf-footer-credit");
        if (footerCredit) {
          footerCredit.innerHTML =
            "<span>" + esc(brand.creditText || "©2026 Titik Gugat. All Rights Reserved.") + "</span>" +
            "<span>" + esc(brand.domain || "titikgugat.my.id") + "</span>";
        }
      }

      if (elLightbox) {
        var lbClose = elLightbox.querySelector("#sfLbClose");
        var lbPrev = elLightbox.querySelector("#sfLbPrev");
        var lbNext = elLightbox.querySelector("#sfLbNext");
        if (lbClose) {
          lbClose.textContent = ui.lightboxClose;
          lbClose.setAttribute("aria-label", ui.lightboxCloseAria);
        }
        if (lbPrev) {
          lbPrev.textContent = ui.lightboxPrev;
          lbPrev.setAttribute("aria-label", ui.lightboxPrevAria);
        }
        if (lbNext) {
          lbNext.textContent = ui.lightboxNext;
          lbNext.setAttribute("aria-label", ui.lightboxNextAria);
        }
        if (!lightboxOpen) {
          var lbTag = elLightbox.querySelector("#sfLbTag");
          var lbTitle = elLightbox.querySelector("#sfLbTitle");
          if (lbTag) lbTag.textContent = ui.lightboxArchive;
          if (lbTitle) lbTitle.textContent = ui.lightboxPlate;
        }
      }

      var switches = container.querySelectorAll(".sf-lang-switch");
      for (var si = 0; si < switches.length; si++) {
        switches[si].setAttribute("aria-label", ui.langGroupAria);
      }
      var langBtns = container.querySelectorAll(".sf-lang-btn[data-lang-set]");
      for (var bi = 0; bi < langBtns.length; bi++) {
        var btn = langBtns[bi];
        var active = btn.getAttribute("data-lang-set") === lang;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", active ? "true" : "false");
      }
    }

    function rerenderCurrentRouteInPlace() {
      syncShellCopy();
      if (!isOpen || !elMain) return;
      var savedTop = container.scrollTop;
      cleanupRouteEffects();
      renderRouteContent(currentRoute);
      var maxScroll = Math.max(0, container.scrollHeight - container.clientHeight);
      var clampedTop = Math.max(0, Math.min(savedTop, maxScroll));
      container.scrollTop = clampedTop;
      if (sfSmooth && typeof sfSmooth.sync === "function") {
        sfSmooth.sync();
      }
      updateActiveNav(currentRoute);
      updateHeaderScrollState();
      if (scrollLogo && typeof scrollLogo.update === "function") {
        scrollLogo.update();
      }
      updateHeroCoverUnder();
      mountRouteEffects(currentRoute);
      if (lightboxOpen) {
        if (currentRoute === "/lab") {
          var labList = getConfig().lab;
          if (Array.isArray(labList) && labList.length) {
            lightboxItems = labList;
          }
        } else if (currentRoute.indexOf("/work/") === 0 && currentCaseDetailPlates.length) {
          lightboxItems = currentCaseDetailPlates;
        }
        lightboxIndex = Math.max(0, Math.min(lightboxIndex, Math.max(0, lightboxItems.length - 1)));
        renderLightboxFrame();
      }
    }

    function mountRoute(route, syncOpts) {
      cleanupRouteEffects();
      pendingRoute = null;
      renderRouteContent(route);
      syncBrowserUrl(currentRoute, syncOpts);

      scrollToTop(true);
      updateActiveNav(currentRoute);
      updateHeaderScrollState();
      if (scrollLogo) {
        if (typeof scrollLogo.snapExpanded === "function") {
          scrollLogo.snapExpanded();
        } else if (typeof scrollLogo.update === "function") {
          scrollLogo.update();
        }
      }
      if (isOpen) {
        mountRouteEffects(currentRoute);
      }
    }

    function navigate(nextRoute, instant, navOpts) {
      var target = normalizeRoute(nextRoute);
      if (target === "/work" && navOpts && typeof navOpts.workFilter === "string") {
        portfolioFilterState.work = navOpts.workFilter || "all";
      }
      if (preloaderActive) stopPreloader();
      if (desktopMenuOpen) setDesktopMenu(false, true);
      if (drawerOpen) setDrawer(false, true);
      if (lightboxOpen) closeLightbox();

      if (pendingRoute !== null) {
        if (target === currentRoute) {
          navSeq++;
          resetCurtain();
          scrollToTop(Boolean(instant));
          syncBrowserUrl(currentRoute, navOpts);
          return;
        }
        if (target === pendingRoute) {
          return;
        }
      } else if (target === currentRoute && elMain.childNodes.length > 0) {
        scrollToTop(Boolean(instant));
        syncBrowserUrl(currentRoute, navOpts);
        return;
      }

      var seq = ++navSeq;
      if (instant || !isOpen || prefersReducedMotion() || !elCurtain) {
        resetCurtain();
        mountRoute(target, navOpts);
        return;
      }

      resetCurtain();
      pendingRoute = target;
      void elCurtain.offsetWidth;
      elCurtain.classList.add("is-covering");

      var tCover = setTimeout(function () {
        if (seq !== navSeq || !isOpen) return;
        mountRoute(target, navOpts);
        curtainRaf = requestAnimationFrame(function () {
          curtainRaf = 0;
          if (seq !== navSeq || !isOpen) return;
          elCurtain.classList.remove("is-covering");
          elCurtain.classList.add("is-revealing");
          var tReveal = setTimeout(function () {
            if (seq !== navSeq) return;
            elCurtain.classList.remove("is-revealing");
          }, 820);
          curtainTimers.push(tReveal);
        });
      }, 560);
      curtainTimers.push(tCover);
    }

    /* =====================================================================
     * EVENT DELEGATION
     * ===================================================================== */

    /* Dismiss compact desktop dropdown cleanly on outside press/click without triggering underlying targets */
    container.addEventListener("pointerdown", function (ev) {
      if (!desktopMenuOpen) return;
      var target = ev.target;
      if (!target || !target.closest) return;
      if (!target.closest("#sfDesktopMenu") && !target.closest("#sfMenuToggle")) {
        ev.preventDefault();
        ev.stopPropagation();
      }
    }, true);

    container.addEventListener("click", function (ev) {
      if (!desktopMenuOpen) return;
      var target = ev.target;
      if (!target || !target.closest) return;
      if (!target.closest("#sfDesktopMenu") && !target.closest("#sfMenuToggle")) {
        ev.preventDefault();
        ev.stopPropagation();
        setDesktopMenu(false, true);
      }
    }, true);

    container.addEventListener("click", function (ev) {
      var target = ev.target;
      if (!target || !target.closest) return;

      /* Back to 3D Room */
      if (target.closest("[data-sf-back-room]")) {
        ev.preventDefault();
        if (desktopMenuOpen) setDesktopMenu(false, true);
        if (drawerOpen) setDrawer(false, true);
        onBackToRoom(false);
        return;
      }

      /* Menu toggle: compact desktop stacked dropdown (>=810px) vs fullscreen mobile drawer (<=809px) */
      if (target.closest("#sfMenuToggle")) {
        ev.preventDefault();
        if (window.innerWidth <= 809) {
          setDrawer(!drawerOpen);
        } else {
          setDesktopMenu(!desktopMenuOpen);
        }
        return;
      }
      if (target.closest("#sfDesktopMenuClose")) {
        ev.preventDefault();
        setDesktopMenu(false);
        return;
      }
      if (target.closest("#sfDrawerClose")) {
        ev.preventDefault();
        setDrawer(false);
        return;
      }

      /* Language toggle (EN / ID) */
      var langBtn = target.closest("[data-lang-set]");
      if (langBtn) {
        ev.preventDefault();
        setLang(langBtn.getAttribute("data-lang-set"));
        return;
      }

      /* Route links */
      var routeBtn = target.closest("[data-sf-route]");
      if (routeBtn) {
        ev.preventDefault();
        var nextRoute = routeBtn.getAttribute("data-sf-route");
        var workFilterAttr = routeBtn.getAttribute("data-sf-work-filter");
        if (workFilterAttr !== null) {
          navigate(nextRoute, false, { workFilter: workFilterAttr || "all" });
        } else {
          navigate(nextRoute);
        }
        return;
      }

      /* Direct email copy button on /contact */
      var copyEmailBtn = target.closest("[data-sf-copy-email]");
      if (copyEmailBtn) {
        ev.preventDefault();
        var addr = safeEmailAddress(getBrand().email || "hello@titikgugat.my.id");
        copyToClipboard(addr).then(function () {
          copyEmailBtn.textContent = getUI().copied;
          clearTimeout(copyEmailTimer);
          copyEmailTimer = setTimeout(function () {
            if (copyEmailBtn && container.contains(copyEmailBtn)) {
              copyEmailBtn.textContent = getUI().copyEmail;
            }
          }, 2000);
        });
        return;
      }

      /* Case Detail zoom plate */
      var casePlate = target.closest("[data-sf-case-plate]");
      if (casePlate) {
        ev.preventDefault();
        var plateIdx = parseInt(casePlate.getAttribute("data-sf-case-plate"), 10) || 0;
        openLightbox(currentCaseDetailPlates, plateIdx);
        return;
      }

      /* Lab zoom cell */
      var labCell = target.closest("[data-sf-lab-idx]");
      if (labCell) {
        ev.preventDefault();
        var activeCfg = getConfig();
        var labList = Array.isArray(activeCfg.lab) ? activeCfg.lab : [];
        var labIdx = parseInt(labCell.getAttribute("data-sf-lab-idx"), 10) || 0;
        openLightbox(labList, labIdx);
        return;
      }

      /* Lightbox controls (pure photo-only click-to-close on backdrop or stage) */
      if (target.closest("#sfLbPrev")) {
        ev.preventDefault();
        if (lightboxItems.length > 1) {
          lightboxIndex = (lightboxIndex - 1 + lightboxItems.length) % lightboxItems.length;
          renderLightboxFrame();
        }
        return;
      }
      if (target.closest("#sfLbNext")) {
        ev.preventDefault();
        if (lightboxItems.length > 1) {
          lightboxIndex = (lightboxIndex + 1) % lightboxItems.length;
          renderLightboxFrame();
        }
        return;
      }
      if (target.closest && target.closest("#sfLbStage video")) {
        return;
      }
      if (target.closest("#sfLbClose") || target === elLightbox || target.closest("#sfLbStage")) {
        ev.preventDefault();
        closeLightbox();
        return;
      }
    });

    window.addEventListener("keydown", function (ev) {
      if (!isOpen || !lightboxOpen) return;
      if (ev.key === "ArrowLeft" && lightboxItems.length > 1) {
        ev.preventDefault();
        lightboxIndex = (lightboxIndex - 1 + lightboxItems.length) % lightboxItems.length;
        renderLightboxFrame();
      } else if (ev.key === "ArrowRight" && lightboxItems.length > 1) {
        ev.preventDefault();
        lightboxIndex = (lightboxIndex + 1) % lightboxItems.length;
        renderLightboxFrame();
      }
    });

    /* =====================================================================
     * PUBLIC LIFECYCLE BRIDGE CONTRACT
     * ===================================================================== */

    function syncTheme(tod) {
      currentTod = typeof tod === "number" ? tod : getTod();
    }

    function open(route, openOpts) {
      var targetRoute = normalizeRoute(route || currentRoute || "/");
      syncTheme(getTod());

      if (isOpen) {
        navigate(targetRoute, false, openOpts);
        return;
      }

      isOpen = true;
      navSeq++;
      resetCurtain();

      if (filmGrain && typeof filmGrain.setActive === "function") {
        filmGrain.setActive(true);
      }
      if (typeof SF.createSmoothScroller === "function") {
        sfSmooth = SF.createSmoothScroller(container, {
          gain: 1,
          isBlocked: isOverlayBlocked,
          isPreloaderActive: isPreloaderBlocked
        });
      }
      mountHeaderScrollLogo(true);

      syncShellCopy();
      mountRoute(targetRoute, openOpts);

      if (targetRoute === "/" && !preloaderBooted) {
        runPreloaderOnce();
      } else {
        preloaderBooted = true;
        stopPreloader();
      }
    }

    function close(closeOpts) {
      if (!isOpen) return;
      isOpen = false;
      navSeq++;
      clearTimeout(copyEmailTimer);
      copyEmailTimer = 0;
      resetCurtain();
      stopPreloader();

      if (desktopMenuOpen) setDesktopMenu(false, true);
      if (drawerOpen) setDrawer(false, true);
      if (lightboxOpen) closeLightbox();
      syncOverlayInert();

      cleanupRouteEffects();
      portfolioFilterState.home = "all";
      portfolioFilterState.work = "all";

      if (scrollLogo && typeof scrollLogo.destroy === "function") {
        scrollLogo.destroy();
      }
      scrollLogo = null;
      mountedLogoSig = "";
      if (elScrollLogoBtn) {
        elScrollLogoBtn.innerHTML = buildWordmarkMarkup(getBrand().name);
      }

      if (sfSmooth && typeof sfSmooth.destroy === "function") {
        sfSmooth.destroy();
      }
      sfSmooth = null;

      if (filmGrain && typeof filmGrain.setActive === "function") {
        filmGrain.setActive(false);
      }

      syncBrowserUrl("/", {
        view: "room",
        skipHistory: Boolean(closeOpts && closeOpts.skipHistory),
        replaceUrl: Boolean(closeOpts && closeOpts.replaceUrl)
      });
    }

    function handleEscape() {
      if (lightboxOpen) {
        closeLightbox();
        return true;
      }
      if (drawerOpen) {
        setDrawer(false);
        return true;
      }
      if (desktopMenuOpen) {
        setDesktopMenu(false);
        return true;
      }
      if (currentRoute.indexOf("/work/") === 0) {
        navigate("/work");
        return true;
      }
      return false;
    }

    var i18nApi = getI18n();
    if (i18nApi && typeof i18nApi.subscribe === "function") {
      i18nApi.subscribe(function () {
        if (isOpen) {
          rerenderCurrentRouteInPlace();
        } else {
          syncShellCopy();
        }
      });
    }
    syncShellCopy();

    return {
      open: open,
      close: close,
      handleEscape: handleEscape,
      syncTheme: syncTheme,
      getRoute: function () {
        return currentRoute;
      },
      navigate: navigate,
      getLang: getLang,
      setLang: setLang,
      getActiveBlindsController: function () {
        return activeBlinds;
      },
      getHeroRibbonController: function () {
        return heroRibbon;
      },
      getScrollLogoController: function () {
        return scrollLogo;
      },
      getActiveWebGLCount: function () {
        var count = 0;
        for (var i = 0; i < activeWarps.length; i++) {
          var w = activeWarps[i];
          if (w && (typeof w.isWebGLActive !== "function" || w.isWebGLActive())) {
            count++;
          }
        }
        for (var r = 0; r < activeRibbons.length; r++) {
          var rb = activeRibbons[r];
          if (rb && typeof rb.isWebGLActive === "function" && rb.isWebGLActive()) {
            count++;
          }
        }
        return count;
      }
    };
  };
})();
