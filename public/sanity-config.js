/**
 * Titik Gugat - Live Sanity CMS Public Client Configuration
 * ==========================================================
 * Loaded before portfolio-config.js on the live multi-file web build (dist/).
 * Allows ?cms=off (offline fallback mode) or ?preview=1 / ?nocache=1 (bypass edge CDN cache).
 */
(function () {
  "use strict";

  var existing =
    (typeof window !== "undefined" && window.TITIK_GUGAT_SANITY) || {};

  var cfg = Object.assign(
    {
      projectId: "xmnvbh1m",
      dataset: "production",
      apiVersion: "2025-02-19",
      useCdn: true,
      studioUrl: "https://studio.titikgugat.my.id",
      timeoutMs: 2500,
      cacheTtlMs: 300000
    },
    existing
  );

  if (typeof window !== "undefined") {
    window.TITIK_GUGAT_SANITY = cfg;
  }
})();
