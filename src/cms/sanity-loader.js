/**
 * Titik Gugat - Zero-Dependency Sanity CMS CDN Loader & Mapper
 * ============================================================
 * Fetches published bilingual content from Sanity Content Lake (apicdn.sanity.io),
 * optimizes image URLs + focal-point hotspots, maintains a localStorage SWR cache
 * with a strict network timeout, and patches window.TITIK_GUGAT_PORTFOLIO + I18N.
 *
 * Exposes window.TITIK_GUGAT_CMS:
 *   { ready, refresh, getStatus, mapSanityToPortfolioConfig, sanityImageUrl, hotspotToObjectPosition, GROQ_QUERY }
 */
(function (root) {
  "use strict";

  var CACHE_KEY = "tg_sanity_cache_v1";

  var GROQ_QUERY = [
    "{",
    '  "settings": *[_id == "siteSettings"][0]{',
    "    name, domain, email, foundedYear, creditText,",
    "    socials[]{ label, href },",
    '    "wordmarkUrl": wordmarkImage.asset->url,',
    '    "markUrl": markImage.asset->url,',
    "    preloaderWords, preloaderDurationMs,",
    "    contactHeading, contactLead, emailLabel, availabilityLabel, availability,",
    "    locationLabel, location, responseNote, disciplines,",
    "    loftCity, loftMenuHeadline, loftMenuBody, loftWalkRoom, loftResumeRoom,",
    "    loftOpenPortfolio, loftPhoneBadge, loftPhoneTitle, loftPhoneSub, loftPhoneClose",
    "  },",
    '  "home": *[_id == "homePage"][0]{',
    "    heroHeadlineLines, heroLead, heroCtaLabel, cornerTags,",
    "    heroSlides[]{",
    "      slideId, title, discipline,",
    '      "caseSlug": caseStudy->slug.current,',
    '      "caseCardImage": caseStudy->cardImage{ hotspot, "url": asset->url },',
    '      image{ hotspot, "url": asset->url },',
    '      "videoFileUrl": videoFile.asset->url,',
    "      videoUrl",
    "    },",
    "    visionQuote, visionAuthor, visionRole,",
    '    visionAvatar{ hotspot, "url": asset->url },',
    "    visionWarpStatement,",
    "    homeLabLabel, homeLabHeadingLines, homeLabBody, homeLabCtaLabel,",
    '    homeLabRingImages[]{ hotspot, "url": asset->url }',
    "  },",
    '  "cases": *[_type == "caseStudy"] | order(orderRank asc, _createdAt asc){',
    "    _id, title,",
    '    "slug": slug.current,',
    "    year, featured, category, tags, industry,",
    '    cardImage{ hotspot, "url": asset->url },',
    '    "cardVideoFileUrl": cardVideoFile.asset->url,',
    "    cardVideoUrl,",
    '    heroImage{ hotspot, "url": asset->url },',
    '    "heroVideoFileUrl": heroVideoFile.asset->url,',
    "    heroVideoUrl,",
    '    images1[]{ _type, hotspot, "url": asset->url, "videoFileUrl": videoFile.asset->url, videoUrl, poster{ hotspot, "url": asset->url }, caption },',
    '    wideImage{ hotspot, "url": asset->url },',
    '    "wideVideoFileUrl": wideVideoFile.asset->url,',
    "    wideVideoUrl,",
    '    images2[]{ _type, hotspot, "url": asset->url, "videoFileUrl": videoFile.asset->url, videoUrl, poster{ hotspot, "url": asset->url }, caption },',
    "    headline, overview, challenge, conceptHeading, concept, conceptCaption,",
    "    review{",
    "      label, quote, author, role,",
    '      avatar{ hotspot, "url": asset->url }',
    "    }",
    "  },",
    '  "expertise": *[_type == "expertiseItem"] | order(orderRank asc, number asc){',
    "    _id, number, title, description,",
    '    preview{ hotspot, "url": asset->url },',
    '    "previewVideoFileUrl": previewVideoFile.asset->url,',
    "    previewVideoUrl",
    "  },",
    '  "lab": *[_type == "labItem"] | order(orderRank asc, _createdAt asc){',
    "    _id, slotId, size, year, title, tag, caption,",
    '    image{ hotspot, "url": asset->url },',
    '    "videoFileUrl": videoFile.asset->url,',
    "    videoUrl",
    "  }",
    "}"
  ].join("\n");

  function clamp01(num) {
    return Math.max(0, Math.min(1, num));
  }

  function cloneVal(val) {
    if (Array.isArray(val)) return val.slice();
    if (val && typeof val === "object") return Object.assign({}, val);
    return val;
  }

  function nonEmptyValue(val) {
    if (typeof val === "string") {
      return val.trim().length > 0 ? val : undefined;
    }
    if (Array.isArray(val)) {
      var list = [];
      for (var i = 0; i < val.length; i++) {
        var s = String(val[i] == null ? "" : val[i]).trim();
        if (s) list.push(s);
      }
      return list.length > 0 ? list : undefined;
    }
    return undefined;
  }

  function pickLocale(field, lang, fallbackVal) {
    if (field === undefined || field === null) return cloneVal(fallbackVal);
    if (typeof field === "string" || Array.isArray(field)) {
      var direct = nonEmptyValue(field);
      return direct !== undefined ? direct : cloneVal(fallbackVal);
    }
    if (typeof field === "object") {
      var enVal = nonEmptyValue(field.en);
      var idVal = nonEmptyValue(field.id);
      if (lang === "id") {
        if (idVal !== undefined) return idVal;
        if (enVal !== undefined) return enVal;
        return cloneVal(fallbackVal);
      }
      if (enVal !== undefined) return enVal;
      if (idVal !== undefined) return idVal;
    }
    return cloneVal(fallbackVal);
  }

  function safeHttpUrl(url) {
    var raw = String(url == null ? "" : url).trim();
    if (!raw) return "";
    if (/^(https?:|\/(?!\/)|\.\/)/i.test(raw)) return raw;
    return "";
  }

  function sanityImageUrl(imgField, opts) {
    var o = opts || {};
    var url = "";
    if (typeof imgField === "string") {
      url = imgField.trim();
    } else if (imgField && typeof imgField.url === "string") {
      url = imgField.url.trim();
    }
    url = safeHttpUrl(url);
    if (!url) return "";

    if (/^https?:\/\/cdn\.sanity\.io\/images\//i.test(url)) {
      try {
        var parsed = new URL(url);
        parsed.searchParams.set("auto", "format");
        parsed.searchParams.set("fit", "max");
        if (o.width) parsed.searchParams.set("w", String(o.width));
        if (o.quality) parsed.searchParams.set("q", String(o.quality));
        return parsed.toString();
      } catch (_err) {
        return url;
      }
    }
    return url;
  }

  function hotspotToObjectPosition(hotspot, fallbackPos) {
    if (
      hotspot &&
      typeof hotspot.x === "number" &&
      !isNaN(hotspot.x) &&
      typeof hotspot.y === "number" &&
      !isNaN(hotspot.y)
    ) {
      var px = Math.round(clamp01(hotspot.x) * 100);
      var py = Math.round(clamp01(hotspot.y) * 100);
      return px + "% " + py + "%";
    }
    return fallbackPos || "50% 50%";
  }

  function splitLeadToTwoLines(text, fallback1, fallback2) {
    var raw = String(text || "").replace(/\s+/g, " ").trim();
    if (!raw) return [fallback1, fallback2];
    if (raw.length <= 36) return [raw, ""];
    var words = raw.split(" ");
    var line1 = "";
    var idx = 0;
    for (; idx < words.length; idx++) {
      var cand = line1 ? line1 + " " + words[idx] : words[idx];
      if (cand.length > 36 && line1) break;
      line1 = cand;
    }
    var rest = words.slice(idx).join(" ");
    if (rest.length > 40) rest = rest.slice(0, 37).replace(/\s+\S*$/, "") + "...";
    return [line1, rest];
  }

  function mapGalleryPlate(item) {
    if (!item) return null;
    if (typeof item === "string") {
      var rawStr = item.trim();
      if (!rawStr) return null;
      if (/\.(mp4|webm|mov)([?#].*)?$/i.test(rawStr) || /^data:video\//i.test(rawStr)) {
        var vUrlOnly = safeHttpUrl(rawStr);
        return vUrlOnly
          ? { src: "", videoUrl: vUrlOnly, objectPosition: "50% 50%", captionEn: "", captionId: "" }
          : null;
      }
      var iUrlOnly = sanityImageUrl(rawStr, { width: 1200, quality: 84 });
      return iUrlOnly
        ? { src: iUrlOnly, videoUrl: "", objectPosition: "50% 50%", captionEn: "", captionId: "" }
        : null;
    }
    if (typeof item !== "object") return null;

    var isVideoPlate = item._type === "videoPlate" || Boolean(item.videoFileUrl || item.videoUrl);
    var captionEn = pickLocale(item.caption, "en", "") || "";
    var captionId = pickLocale(item.caption, "id", captionEn) || "";
    if (isVideoPlate) {
      var videoUrl = safeHttpUrl(item.videoFileUrl || item.videoUrl) || "";
      var posterSrc =
        sanityImageUrl(item.poster, { width: 1200, quality: 84 }) ||
        sanityImageUrl(item.url, { width: 1200, quality: 84 }) ||
        "";
      if (!posterSrc && !videoUrl) return null;
      var hsVid = (item.poster && item.poster.hotspot) || item.hotspot;
      return {
        src: posterSrc,
        videoUrl: videoUrl,
        objectPosition: hotspotToObjectPosition(hsVid),
        captionEn: captionEn,
        captionId: captionId
      };
    }

    var imgSrc = sanityImageUrl(item, { width: 1200, quality: 84 });
    if (!imgSrc) return null;
    return {
      src: imgSrc,
      videoUrl: "",
      objectPosition: hotspotToObjectPosition(item.hotspot),
      captionEn: captionEn,
      captionId: captionId
    };
  }

  function hasUsablePayload(payload) {
    if (!payload || typeof payload !== "object") return false;
    return Boolean(
      payload.settings ||
        payload.home ||
        (Array.isArray(payload.cases) && payload.cases.length > 0) ||
        (Array.isArray(payload.expertise) && payload.expertise.length > 0) ||
        (Array.isArray(payload.lab) && payload.lab.length > 0)
    );
  }

  function mapSanityToPortfolioConfig(payload, fallbackCfg) {
    var base = fallbackCfg || {};
    var fbBrand = base.brand || {};
    var fbPre = base.preloader || {};
    var fbHero = base.hero || {};
    var fbVision = base.vision || {};
    var fbHomeLab = base.homeLab || {};
    var fbContact = base.contact || base.contactOptions || {};
    var fbId = (base.locales && base.locales.id) || {};
    var fbIdBrand = fbId.brand || {};
    var fbIdPre = fbId.preloader || {};
    var fbIdHero = fbId.hero || {};
    var fbIdSlides = fbId.heroSlidesById || {};
    var fbIdVision = fbId.vision || {};
    var fbIdHomeLab = fbId.homeLab || {};
    var fbIdCases = fbId.casesBySlug || {};
    var fbIdExp = fbId.expertiseByNumber || {};
    var fbIdLab = fbId.labById || {};
    var fbIdContact = fbId.contact || {};

    var settings = (payload && payload.settings) || {};
    var home = (payload && payload.home) || {};
    var rawCases = payload && Array.isArray(payload.cases) ? payload.cases : null;
    var rawExp = payload && Array.isArray(payload.expertise) ? payload.expertise : null;
    var rawLab = payload && Array.isArray(payload.lab) ? payload.lab : null;

    var customWordmark = sanityImageUrl(settings.wordmarkUrl, { width: 960, quality: 90 });
    var customMark = sanityImageUrl(settings.markUrl, { width: 420, quality: 90 });
    var socials = Array.isArray(settings.socials) && settings.socials.length
      ? settings.socials
          .map(function (s) {
            var href = safeHttpUrl(s && s.href);
            var label = String((s && s.label) || "").trim();
            return href && label ? { label: label, href: href } : null;
          })
          .filter(Boolean)
      : cloneVal(fbBrand.socials || []);

    var domainVal = String(settings.domain || fbBrand.domain || "titikgugat.my.id").trim();
    var brand = {
      name: String(settings.name || fbBrand.name || "Titik Gugat").trim(),
      wordTop: fbBrand.wordTop || "TITIK",
      wordBottom: fbBrand.wordBottom || "GUGAT",
      monogram: fbBrand.monogram || "TG",
      wordmarkSrc: customWordmark || fbBrand.wordmarkSrc || "",
      wordmarkAtlasSrc: customWordmark ? "" : (fbBrand.wordmarkAtlasSrc || ""),
      markSrc: customMark || fbBrand.markSrc || "",
      domain: domainVal,
      email: String(settings.email || fbBrand.email || "hello@titikgugat.my.id").trim(),
      foundedYear: String(settings.foundedYear || fbBrand.foundedYear || "2026").trim(),
      socials: socials,
      creditText: pickLocale(settings.creditText, "en", fbBrand.creditText)
    };

    var preloader = {
      words: pickLocale(settings.preloaderWords, "en", fbPre.words || []),
      durationMs:
        typeof settings.preloaderDurationMs === "number" && settings.preloaderDurationMs >= 450
          ? settings.preloaderDurationMs
          : fbPre.durationMs || 1050
    };

    /* Cases */
    var mappedCases = null;
    var idCasesBySlug = Object.assign({}, fbIdCases);
    if (rawCases && rawCases.length > 0) {
      mappedCases = [];
      for (var ci = 0; ci < rawCases.length; ci++) {
        var dc = rawCases[ci];
        if (!dc || !dc.slug) continue;
        var slug = String(dc.slug).trim();
        if (!slug) continue;
        var fbCase = (Array.isArray(base.cases) ? base.cases : []).find(function (x) {
          return x && x.slug === slug;
        }) || {};
        var fbCaseId = fbIdCases[slug] || {};

        var cardVideo = safeHttpUrl(dc.cardVideoFileUrl || dc.cardVideoUrl) || "";
        var cardImg =
          sanityImageUrl(dc.cardImage, { width: 1200, quality: 84 }) ||
          (cardVideo ? "" : (fbCase.cardMedia || ""));
        var heroVideo = safeHttpUrl(dc.heroVideoFileUrl || dc.heroVideoUrl) || "";
        var heroImg = sanityImageUrl(dc.heroImage, { width: 1600, quality: 85 }) || cardImg;
        var wideVideo = safeHttpUrl(dc.wideVideoFileUrl || dc.wideVideoUrl) || "";
        var wideImg =
          sanityImageUrl(dc.wideImage, { width: 1600, quality: 85 }) ||
          (wideVideo ? "" : heroImg);
        var wideObjectPosition = hotspotToObjectPosition(dc.wideImage && dc.wideImage.hotspot);

        var mappedImgs1 = Array.isArray(dc.images1)
          ? dc.images1.map(mapGalleryPlate).filter(Boolean)
          : [];
        var imgs1 = mappedImgs1.length > 0 ? mappedImgs1 : cloneVal(fbCase.images1 || []);
        var mappedImgs2 = Array.isArray(dc.images2)
          ? dc.images2.map(mapGalleryPlate).filter(Boolean)
          : [];
        var imgs2 = mappedImgs2.length > 0 ? mappedImgs2 : cloneVal(fbCase.images2 || []);

        var rev = dc.review || {};
        var fbRev = fbCase.review || {};
        var fbIdRev = fbCaseId.review || {};

        mappedCases.push({
          slug: slug,
          title: String(dc.title || fbCase.title || slug.toUpperCase()).trim(),
          category: pickLocale(dc.category, "en", fbCase.category || "Project"),
          year: String(dc.year || fbCase.year || "2026").trim(),
          featured: dc.featured !== false,
          tags: pickLocale(dc.tags, "en", fbCase.tags || []),
          industry: pickLocale(dc.industry, "en", fbCase.industry || []),
          cardMedia: cardImg,
          cardVideo: cardVideo,
          cardObjectPosition: hotspotToObjectPosition(dc.cardImage && dc.cardImage.hotspot),
          heroMedia: heroImg,
          heroVideo: heroVideo,
          heroObjectPosition: hotspotToObjectPosition((dc.heroImage && dc.heroImage.hotspot) || (dc.cardImage && dc.cardImage.hotspot)),
          headline: pickLocale(dc.headline, "en", fbCase.headline || ""),
          overview: pickLocale(dc.overview, "en", fbCase.overview || []),
          images1: imgs1,
          challenge: pickLocale(dc.challenge, "en", fbCase.challenge || []),
          wideImage: wideImg,
          wideVideo: wideVideo,
          wideObjectPosition: wideObjectPosition,
          conceptHeading: pickLocale(dc.conceptHeading, "en", fbCase.conceptHeading || ""),
          concept: pickLocale(dc.concept, "en", fbCase.concept || []),
          conceptCaption: pickLocale(dc.conceptCaption, "en", fbCase.conceptCaption || ""),
          images2: imgs2,
          review: {
            label: pickLocale(rev.label, "en", fbRev.label || "Director's Note"),
            quote: pickLocale(rev.quote, "en", fbRev.quote || ""),
            author: String(rev.author || fbRev.author || brand.name).trim(),
            role: pickLocale(rev.role, "en", fbRev.role || ""),
            avatar: sanityImageUrl(rev.avatar, { width: 256, quality: 85 }) || fbRev.avatar || "",
            avatarPosition: hotspotToObjectPosition(rev.avatar && rev.avatar.hotspot, "50% 25%")
          }
        });

        idCasesBySlug[slug] = {
          category: pickLocale(dc.category, "id", fbCaseId.category || fbCase.category || ""),
          tags: pickLocale(dc.tags, "id", fbCaseId.tags || []),
          industry: pickLocale(dc.industry, "id", fbCaseId.industry || []),
          headline: pickLocale(dc.headline, "id", fbCaseId.headline || ""),
          overview: pickLocale(dc.overview, "id", fbCaseId.overview || []),
          challenge: pickLocale(dc.challenge, "id", fbCaseId.challenge || []),
          conceptHeading: pickLocale(dc.conceptHeading, "id", fbCaseId.conceptHeading || ""),
          concept: pickLocale(dc.concept, "id", fbCaseId.concept || []),
          conceptCaption: pickLocale(dc.conceptCaption, "id", fbCaseId.conceptCaption || ""),
          review: {
            label: pickLocale(rev.label, "id", fbIdRev.label || fbRev.label || "Catatan Sutradara"),
            quote: pickLocale(rev.quote, "id", fbIdRev.quote || fbRev.quote || ""),
            author: String(rev.author || fbIdRev.author || fbRev.author || brand.name).trim(),
            role: pickLocale(rev.role, "id", fbIdRev.role || fbRev.role || "")
          }
        };
      }
    }

    var activeCaseList = mappedCases && mappedCases.length ? mappedCases : (base.cases || []);

    /* Hero & Slides */
    var rawSlides = Array.isArray(home.heroSlides) && home.heroSlides.length ? home.heroSlides : null;
    var mappedSlides = cloneVal(fbHero.slides || []);
    var idHeroSlidesById = Object.assign({}, fbIdSlides);
    if (rawSlides) {
      mappedSlides = rawSlides.map(function (sl, idx) {
        var slideId = String(sl.slideId || "slide-" + String(idx + 1).padStart(2, "0")).trim();
        var fbSlide = (fbHero.slides || [])[idx] || {};
        var fbSlideIdCopy = fbIdSlides[slideId] || {};
        var caseMatch = sl.caseSlug
          ? activeCaseList.find(function (c) { return c.slug === sl.caseSlug; })
          : null;
        var imgUrl =
          sanityImageUrl(sl.image, { width: 960, quality: 82 }) ||
          sanityImageUrl(sl.caseCardImage, { width: 960, quality: 82 }) ||
          (caseMatch && caseMatch.cardMedia) ||
          fbSlide.src ||
          "";
        var hs = (sl.image && sl.image.hotspot) || (sl.caseCardImage && sl.caseCardImage.hotspot);
        idHeroSlidesById[slideId] = {
          title: pickLocale(sl.title, "id", fbSlideIdCopy.title || fbSlide.title || ""),
          discipline: pickLocale(sl.discipline, "id", fbSlideIdCopy.discipline || fbSlide.discipline || "")
        };
        return {
          id: slideId,
          slug: String(sl.caseSlug || fbSlide.slug || "").trim(),
          title: pickLocale(sl.title, "en", fbSlide.title || "Slide " + (idx + 1)),
          discipline: pickLocale(sl.discipline, "en", fbSlide.discipline || ""),
          src: imgUrl,
          videoUrl: safeHttpUrl(sl.videoFileUrl || sl.videoUrl) || "",
          objectPosition: hotspotToObjectPosition(hs, fbSlide.objectPosition || "50% 50%")
        };
      });
    }

    var heroTags = home.cornerTags || {};
    var fbTags = fbHero.cornerTags || {};
    var fbIdTags = fbIdHero.cornerTags || {};

    var hero = {
      headlineLines: pickLocale(home.heroHeadlineLines, "en", fbHero.headlineLines || []),
      lead: pickLocale(home.heroLead, "en", fbHero.lead || ""),
      ctaLabel: pickLocale(home.heroCtaLabel, "en", fbHero.ctaLabel || "Get in touch"),
      cornerTags: {
        row1: pickLocale(heroTags.row1, "en", fbTags.row1 || "MOTION DESIGN"),
        row2: pickLocale(heroTags.row2, "en", fbTags.row2 || "STAGE VISUAL"),
        row3Left: pickLocale(heroTags.row3Left, "en", fbTags.row3Left || "3D"),
        row3Right: pickLocale(heroTags.row3Right, "en", fbTags.row3Right || "CGI")
      },
      slides: mappedSlides
    };

    /* Vision */
    var vision = {
      quote: pickLocale(home.visionQuote, "en", fbVision.quote || ""),
      author: String(home.visionAuthor || fbVision.author || brand.name).trim(),
      role: pickLocale(home.visionRole, "en", fbVision.role || ""),
      avatar: sanityImageUrl(home.visionAvatar, { width: 256, quality: 85 }) || fbVision.avatar || "",
      avatarPosition: hotspotToObjectPosition(home.visionAvatar && home.visionAvatar.hotspot, "50% 25%"),
      warpStatement: pickLocale(home.visionWarpStatement, "en", fbVision.warpStatement || "")
    };

    /* Expertise */
    var mappedExpertise = cloneVal(base.expertise || []);
    var idExpertiseByNumber = Object.assign({}, fbIdExp);
    if (rawExp && rawExp.length > 0) {
      mappedExpertise = rawExp.map(function (ex, idx) {
        var num = String(ex.number || "(" + String(idx + 1).padStart(2, "0") + ")").trim();
        var fbItem = (base.expertise || []).find(function (x) { return x.number === num; }) || {};
        var fbItemId = fbIdExp[num] || {};
        var previewVideo = safeHttpUrl(ex.previewVideoFileUrl || ex.previewVideoUrl) || "";
        idExpertiseByNumber[num] = {
          title: pickLocale(ex.title, "id", fbItemId.title || ""),
          description: pickLocale(ex.description, "id", fbItemId.description || "")
        };
        return {
          number: num,
          title: pickLocale(ex.title, "en", fbItem.title || ""),
          description: pickLocale(ex.description, "en", fbItem.description || ""),
          preview:
            sanityImageUrl(ex.preview, { width: 960, quality: 82 }) ||
            (previewVideo ? "" : (fbItem.preview || "")),
          previewVideo: previewVideo,
          previewPosition: hotspotToObjectPosition(ex.preview && ex.preview.hotspot)
        };
      });
    }

    /* Home Lab */
    var ringUrls = Array.isArray(home.homeLabRingImages) && home.homeLabRingImages.length
      ? home.homeLabRingImages.map(function (im) { return sanityImageUrl(im, { width: 960, quality: 82 }); }).filter(Boolean)
      : cloneVal(fbHomeLab.ringImages || []);

    var homeLab = {
      label: pickLocale(home.homeLabLabel, "en", fbHomeLab.label || "THE LAB"),
      headingLines: pickLocale(home.homeLabHeadingLines, "en", fbHomeLab.headingLines || []),
      body: pickLocale(home.homeLabBody, "en", fbHomeLab.body || ""),
      ctaLabel: pickLocale(home.homeLabCtaLabel, "en", fbHomeLab.ctaLabel || "Enter the lab"),
      ringImages: ringUrls
    };

    /* Lab Plates */
    var mappedLab = cloneVal(base.lab || []);
    var idLabById = Object.assign({}, fbIdLab);
    if (rawLab && rawLab.length > 0) {
      mappedLab = rawLab.map(function (lb, idx) {
        var idKey = String(lb.slotId || "image-" + (idx + 1)).trim();
        var fbPlate = (base.lab || []).find(function (x) { return (x.id || x.slot) === idKey; }) || {};
        var fbPlateId = fbIdLab[idKey] || {};
        var labVideo = safeHttpUrl(lb.videoFileUrl || lb.videoUrl) || "";
        idLabById[idKey] = {
          title: pickLocale(lb.title, "id", fbPlateId.title || ""),
          tag: pickLocale(lb.tag, "id", fbPlateId.tag || ""),
          caption: pickLocale(lb.caption, "id", fbPlateId.caption || "")
        };
        return {
          id: idKey,
          slot: idKey,
          size: lb.size === "big" ? "big" : "cell",
          title: pickLocale(lb.title, "en", fbPlate.title || ""),
          tag: pickLocale(lb.tag, "en", fbPlate.tag || ""),
          year: String(lb.year || fbPlate.year || "2026").trim(),
          src:
            sanityImageUrl(lb.image, { width: 1200, quality: 84 }) ||
            (labVideo ? "" : (fbPlate.src || "")),
          objectPosition: hotspotToObjectPosition(lb.image && lb.image.hotspot),
          videoUrl: labVideo,
          caption: pickLocale(lb.caption, "en", fbPlate.caption || "")
        };
      });
    }

    /* Contact */
    var contact = {
      heading: pickLocale(settings.contactHeading, "en", fbContact.heading || ""),
      lead: pickLocale(settings.contactLead, "en", fbContact.lead || ""),
      emailLabel: pickLocale(settings.emailLabel, "en", fbContact.emailLabel || "DIRECT EMAIL"),
      availabilityLabel: pickLocale(settings.availabilityLabel, "en", fbContact.availabilityLabel || "AVAILABILITY"),
      availability: pickLocale(settings.availability, "en", fbContact.availability || ""),
      locationLabel: pickLocale(settings.locationLabel, "en", fbContact.locationLabel || "STUDIO BASE"),
      location: pickLocale(settings.location, "en", fbContact.location || ""),
      responseNote: pickLocale(settings.responseNote, "en", fbContact.responseNote || ""),
      disciplines: pickLocale(settings.disciplines, "en", fbContact.disciplines || [])
    };

    /* Indonesian Locale Overlay */
    var idLocale = {
      brand: {
        creditText: pickLocale(settings.creditText, "id", fbIdBrand.creditText || brand.creditText)
      },
      preloader: {
        words: pickLocale(settings.preloaderWords, "id", fbIdPre.words || preloader.words)
      },
      hero: {
        headlineLines: pickLocale(home.heroHeadlineLines, "id", fbIdHero.headlineLines || hero.headlineLines),
        lead: pickLocale(home.heroLead, "id", fbIdHero.lead || hero.lead),
        ctaLabel: pickLocale(home.heroCtaLabel, "id", fbIdHero.ctaLabel || hero.ctaLabel),
        cornerTags: {
          row1: pickLocale(heroTags.row1, "id", fbIdTags.row1 || hero.cornerTags.row1),
          row2: pickLocale(heroTags.row2, "id", fbIdTags.row2 || hero.cornerTags.row2),
          row3Left: pickLocale(heroTags.row3Left, "id", fbIdTags.row3Left || hero.cornerTags.row3Left),
          row3Right: pickLocale(heroTags.row3Right, "id", fbIdTags.row3Right || hero.cornerTags.row3Right)
        }
      },
      heroSlidesById: idHeroSlidesById,
      vision: {
        quote: pickLocale(home.visionQuote, "id", fbIdVision.quote || vision.quote),
        author: vision.author,
        role: pickLocale(home.visionRole, "id", fbIdVision.role || vision.role),
        warpStatement: pickLocale(home.visionWarpStatement, "id", fbIdVision.warpStatement || vision.warpStatement)
      },
      casesBySlug: idCasesBySlug,
      expertiseByNumber: idExpertiseByNumber,
      homeLab: {
        label: pickLocale(home.homeLabLabel, "id", fbIdHomeLab.label || homeLab.label),
        headingLines: pickLocale(home.homeLabHeadingLines, "id", fbIdHomeLab.headingLines || homeLab.headingLines),
        body: pickLocale(home.homeLabBody, "id", fbIdHomeLab.body || homeLab.body),
        ctaLabel: pickLocale(home.homeLabCtaLabel, "id", fbIdHomeLab.ctaLabel || homeLab.ctaLabel)
      },
      labById: idLabById,
      contact: {
        heading: pickLocale(settings.contactHeading, "id", fbIdContact.heading || contact.heading),
        lead: pickLocale(settings.contactLead, "id", fbIdContact.lead || contact.lead),
        emailLabel: pickLocale(settings.emailLabel, "id", fbIdContact.emailLabel || contact.emailLabel),
        availabilityLabel: pickLocale(settings.availabilityLabel, "id", fbIdContact.availabilityLabel || contact.availabilityLabel),
        availability: pickLocale(settings.availability, "id", fbIdContact.availability || contact.availability),
        locationLabel: pickLocale(settings.locationLabel, "id", fbIdContact.locationLabel || contact.locationLabel),
        location: pickLocale(settings.location, "id", fbIdContact.location || contact.location),
        responseNote: pickLocale(settings.responseNote, "id", fbIdContact.responseNote || contact.responseNote),
        disciplines: pickLocale(settings.disciplines, "id", fbIdContact.disciplines || contact.disciplines)
      }
    };

    /* 3D Loft Room + 3D Desk Monitor Sync */
    var enLeadSplit = splitLeadToTwoLines(hero.lead, "Film, photography, 3D and stage", "visuals for brands and culture.");
    var idLeadSplit = splitLeadToTwoLines(idLocale.hero.lead, "Film, fotografi, 3D, dan visual", "panggung untuk jenama & budaya.");

    var loftEnPatch = {
      monitor: {
        headlineLines: hero.headlineLines.slice(0, 3),
        cornerRow1: hero.cornerTags.row1,
        cornerRow2: hero.cornerTags.row2,
        cornerRow3Left: hero.cornerTags.row3Left,
        cornerRow3Right: hero.cornerTags.row3Right,
        leadLine1: enLeadSplit[0],
        leadLine2: enLeadSplit[1],
        ctaLabel: hero.ctaLabel
      }
    };
    var loftIdPatch = {
      monitor: {
        headlineLines: idLocale.hero.headlineLines.slice(0, 3),
        cornerRow1: idLocale.hero.cornerTags.row1,
        cornerRow2: idLocale.hero.cornerTags.row2,
        cornerRow3Left: idLocale.hero.cornerTags.row3Left,
        cornerRow3Right: idLocale.hero.cornerTags.row3Right,
        leadLine1: idLeadSplit[0],
        leadLine2: idLeadSplit[1],
        ctaLabel: idLocale.hero.ctaLabel
      }
    };

    function assignOptionalLocale(targetEn, targetId, key, field) {
      var vEn = pickLocale(field, "en", undefined);
      var vId = pickLocale(field, "id", undefined);
      if (vEn !== undefined) targetEn[key] = vEn;
      if (vId !== undefined) targetId[key] = vId;
    }

    assignOptionalLocale(loftEnPatch, loftIdPatch, "city", settings.loftCity);
    assignOptionalLocale(loftEnPatch, loftIdPatch, "menuHeadline", settings.loftMenuHeadline);
    assignOptionalLocale(loftEnPatch, loftIdPatch, "menuBody", settings.loftMenuBody);
    assignOptionalLocale(loftEnPatch, loftIdPatch, "walkRoom", settings.loftWalkRoom);
    assignOptionalLocale(loftEnPatch, loftIdPatch, "resumeRoom", settings.loftResumeRoom);
    assignOptionalLocale(loftEnPatch, loftIdPatch, "openPortfolio", settings.loftOpenPortfolio);
    assignOptionalLocale(loftEnPatch, loftIdPatch, "phoneBadge", settings.loftPhoneBadge);
    assignOptionalLocale(loftEnPatch, loftIdPatch, "phoneTitle", settings.loftPhoneTitle);
    assignOptionalLocale(loftEnPatch, loftIdPatch, "phoneSub", settings.loftPhoneSub);
    assignOptionalLocale(loftEnPatch, loftIdPatch, "phoneClose", settings.loftPhoneClose);

    if (domainVal) {
      loftEnPatch.phoneFoot = domainVal + " \u00B7 Press Esc to close";
      loftIdPatch.phoneFoot = domainVal + " \u00B7 Tekan Esc untuk menutup";
    }

    var portfolioPatch = {
      brand: brand,
      preloader: preloader,
      hero: hero,
      vision: vision,
      expertise: mappedExpertise,
      homeLab: homeLab,
      lab: mappedLab,
      contact: contact,
      idLocale: idLocale
    };
    if (mappedCases && mappedCases.length > 0) {
      portfolioPatch.cases = mappedCases;
    }

    return {
      portfolioPatch: portfolioPatch,
      loftEnPatch: loftEnPatch,
      loftIdPatch: loftIdPatch
    };
  }

  /* =========================================================================
   * Browser Runtime Loader (Content Lake CDN + SWR Cache + Timeout)
   * ========================================================================= */
  var status = {
    source: "fallback",
    reason: "init",
    updatedAt: null,
    error: null,
    preview: false
  };

  function getSearchFlags() {
    var out = { cmsOff: false, preview: false };
    try {
      if (root.location && typeof root.location.search === "string" && typeof URLSearchParams !== "undefined") {
        var sp = new URLSearchParams(root.location.search);
        out.cmsOff = sp.get("cms") === "off" || sp.get("cms") === "0";
        out.preview = sp.get("preview") === "1" || sp.get("nocache") === "1";
      }
    } catch (_e) {}
    return out;
  }

  function applyPayload(payload, sourceLabel, reasonLabel) {
    var i18n = root.TITIK_GUGAT_I18N;
    var base = root.TITIK_GUGAT_PORTFOLIO;
    if (!base) return false;
    var mapped = mapSanityToPortfolioConfig(payload, base);
    if (i18n && typeof i18n.applyCmsPatch === "function") {
      i18n.applyCmsPatch(mapped);
    }
    status.source = sourceLabel;
    status.reason = reasonLabel || "";
    status.updatedAt = Date.now();
    status.error = null;
    return true;
  }

  function readCache(cacheTtlMs) {
    try {
      if (!root.localStorage || typeof root.localStorage.getItem !== "function") return null;
      var raw = root.localStorage.getItem(CACHE_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || !parsed.payload || typeof parsed.ts !== "number") return null;
      if (Date.now() - parsed.ts > Math.max(5000, cacheTtlMs || 300000)) return null;
      return parsed.payload;
    } catch (_e) {
      return null;
    }
  }

  function writeCache(payload) {
    try {
      if (!root.localStorage || typeof root.localStorage.setItem !== "function") return;
      root.localStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), payload: payload }));
    } catch (_e) {}
  }

  function buildQueryUrl(cfg, previewMode) {
    var projectId = String((cfg && cfg.projectId) || "").trim();
    var dataset = String((cfg && cfg.dataset) || "production").trim();
    var apiVersion = String((cfg && cfg.apiVersion) || "2025-02-19").trim();
    var baseOverride = cfg && cfg.apiBaseUrl ? String(cfg.apiBaseUrl).replace(/\/+$/, "") : "";
    var host = baseOverride
      ? baseOverride
      : "https://" +
        projectId +
        "." +
        (!previewMode && cfg && cfg.useCdn !== false ? "apicdn" : "api") +
        ".sanity.io";
    return (
      host +
      "/v" +
      encodeURIComponent(apiVersion) +
      "/data/query/" +
      encodeURIComponent(dataset) +
      "?query=" +
      encodeURIComponent(GROQ_QUERY) +
      "&perspective=published"
    );
  }

  function loadSanityContent(forceFresh) {
    var cfg = root.TITIK_GUGAT_SANITY || {};
    var flags = getSearchFlags();
    status.preview = flags.preview;

    if (!root.location || /^file:$/i.test(root.location.protocol)) {
      status.source = "fallback";
      status.reason = "offline-file";
      return Promise.resolve(Object.assign({}, status));
    }
    if (flags.cmsOff) {
      status.source = "fallback";
      status.reason = "disabled-by-query";
      return Promise.resolve(Object.assign({}, status));
    }
    if (!cfg.projectId && !cfg.apiBaseUrl) {
      status.source = "fallback";
      status.reason = "unconfigured";
      return Promise.resolve(Object.assign({}, status));
    }
    if (typeof fetch !== "function") {
      status.source = "fallback";
      status.reason = "no-fetch";
      return Promise.resolve(Object.assign({}, status));
    }

    var cached = !forceFresh && !flags.preview ? readCache(cfg.cacheTtlMs) : null;
    if (cached && hasUsablePayload(cached)) {
      applyPayload(cached, "sanity-cache", "swr-cache");
    }

    var url = buildQueryUrl(cfg, flags.preview || Boolean(forceFresh));
    var timeoutMs = Math.max(500, Number(cfg.timeoutMs) || 2500);
    var controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    var timer = controller ? setTimeout(function () { controller.abort(); }, timeoutMs) : 0;

    return fetch(url, {
      method: "GET",
      mode: "cors",
      credentials: "omit",
      signal: controller ? controller.signal : undefined
    })
      .then(function (res) {
        if (!res || !res.ok) {
          throw new Error("Sanity HTTP " + (res ? res.status : "error"));
        }
        return res.json();
      })
      .then(function (json) {
        if (timer) clearTimeout(timer);
        var result = json && json.result;
        if (!hasUsablePayload(result)) {
          if (!cached) {
            status.source = "fallback";
            status.reason = "empty-dataset";
          }
          return Object.assign({}, status);
        }
        writeCache(result);
        applyPayload(result, "sanity", flags.preview ? "live-preview" : "live-cdn");
        return Object.assign({}, status);
      })
      .catch(function (err) {
        if (timer) clearTimeout(timer);
        if (!cached) {
          status.source = "fallback";
          status.reason = "network-fallback";
        }
        status.error = err && err.message ? err.message : String(err);
        return Object.assign({}, status);
      });
  }

  var initialPromise = typeof window !== "undefined" ? loadSanityContent(false) : Promise.resolve(status);

  var api = {
    ready: initialPromise,
    refresh: function () {
      initialPromise = loadSanityContent(true);
      api.ready = initialPromise;
      return initialPromise;
    },
    getStatus: function () {
      return Object.assign({}, status);
    },
    GROQ_QUERY: GROQ_QUERY,
    sanityImageUrl: sanityImageUrl,
    hotspotToObjectPosition: hotspotToObjectPosition,
    pickLocale: pickLocale,
    mapSanityToPortfolioConfig: mapSanityToPortfolioConfig
  };

  if (root) {
    root.TITIK_GUGAT_CMS = api;
  }
})(typeof window !== "undefined" ? window : globalThis);
