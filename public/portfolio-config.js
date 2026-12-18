/**
 * Titik Gugat - 1:1 State Form Portfolio CMS Manifest
 * ===================================================
 * Single-source configuration file. Edit any brand detail, hero slide,
 * case study, expertise row, lab plate, or contact detail
 * here without touching application code.
 *
 * Media rules:
 * - Still images: place files in public/media/ and reference with "./media/..."
 *   so both dist/ and the standalone single-file HTML build inline them cleanly.
 * - Video loops: set cardVideo / heroVideo / videoUrl to a relative "./media/*.mp4"
 *   or direct HTTPS .mp4 / .webm URL. Leave "" to display the cover image.
 * - Single CMS collection: adding or reordering an entry inside `cases` updates
 *   Home Selected Work, /work, /work/:slug, and Explore More Projects automatically.
 * - Team stats & production notes are clearly marked starter slots ready to replace
 *   with verified studio milestones and partner quotes whenever ready.
 */

(function () {
  "use strict";

  let ASSET_BASE = "./";
  try {
    if (
      typeof location !== "undefined" &&
      location &&
      /^https?:$/i.test(location.protocol || "")
    ) {
      ASSET_BASE = "/";
      if (
        typeof document !== "undefined" &&
        document.currentScript &&
        document.currentScript.src
      ) {
        ASSET_BASE = new URL(".", document.currentScript.src).pathname;
      }
    }
  } catch (_baseErr) {
    ASSET_BASE = "./";
  }

  function resolveLocalMediaUrl(val) {
    if (typeof val !== "string" || ASSET_BASE === "./") return val;
    if (val.indexOf("./media/") === 0) {
      return ASSET_BASE + val.slice(2);
    }
    return val;
  }

  function rewriteAssetStringsInPlace(node, seen) {
    if (ASSET_BASE === "./" || !node || typeof node !== "object") return node;
    const visited = seen || new Set();
    if (visited.has(node)) return node;
    visited.add(node);
    if (Array.isArray(node)) {
      for (let i = 0; i < node.length; i++) {
        if (typeof node[i] === "string") {
          node[i] = resolveLocalMediaUrl(node[i]);
        } else if (node[i] && typeof node[i] === "object") {
          rewriteAssetStringsInPlace(node[i], visited);
        }
      }
      return node;
    }
    const keys = Object.keys(node);
    for (let k = 0; k < keys.length; k++) {
      const key = keys[k];
      if (key === "locales" || key === "projects" || key === "contactOptions") continue;
      const v = node[key];
      if (typeof v === "string") {
        node[key] = resolveLocalMediaUrl(v);
      } else if (v && typeof v === "object") {
        rewriteAssetStringsInPlace(v, visited);
      }
    }
    return node;
  }

  if (typeof window !== "undefined") {
    window.__TG_ASSET_BASE = ASSET_BASE;
  }

  const CASES = [
    {
      slug: "kinetic",
      title: "KINETIC",
      category: "Videos",
      year: "2026",
      featured: true,
      tags: ["Videos", "24fps", "Brand Film"],
      industry: ["Culture", "Cinema & Broadcast"],
      cardMedia: "./media/case-01-videos.webp",
      cardVideo: "./media/case-01-kinetic-loop.mp4",
      heroMedia: "./media/case-01-videos.webp",
      heroVideo: "./media/case-01-kinetic-loop.mp4",
      headline:
        "Anamorphic film choreography driven by practical tungsten rigs and percussive pacing.",
      overview: [
        "Kinetic frames industrial motion with real camera mass and tactile light falloff. Shot on vintage anamorphic glass over wet concrete floors, every sequence anchors velocity to physical shadow edges.",
        "Offline cuts were locked against custom percussion stems before color grading, allowing lens flares, shutter cadence, and architectural silhouettes to carry rhythm from opening frame to final title."
      ],
      images1: ["./media/case-01-study-1.webp", "./media/case-01-study-2.webp"],
      challenge: [
        "High-tempo commercial reels often dissolve into visual noise when every cut competes for focus. The direction needed unmistakable speed while keeping form and typography sharp at cinema scale.",
        "Tight overnight soundstage windows also demanded pre-visualized lighting cues so track geometry, haze density, and key beam angles locked cleanly on the first take."
      ],
      wideImage: "./media/case-01-wide.webp",
      wideVideo: "./media/case-01-kinetic-wide.mp4",
      conceptHeading: "What if light drove every cut?",
      concept: [
        "We structured the piece into three rising tempo movements: quiet stillness under sodium shadow, accelerating rail sweeps, and an unobstructed tungsten reveal.",
        "Locking camera height to physical dolly tracks and grading shadows toward deep obsidian kept highlights clean without flattening raw surface texture."
      ],
      conceptCaption:
        "Practical gobo beam tests and 35mm silver-gelatin contrast strips used to build the final cinema LUT.",
      images2: [
        "./media/case-01-wide.webp",
        { src: "./media/case-01-study-2.webp", videoUrl: "./media/case-01-kinetic-loop.mp4" }
      ],
      /* Swap review object with a verified partner testimonial whenever ready */
      review: {
        label: "Director's Note",
        quote:
          "Shot on vintage anamorphic glass over wet concrete floors, locking shutter cadence and tungsten falloff directly to custom percussion stems.",
        author: "Titik Gugat",
        role: "Direction & Cinematography",
        avatar: "./media/team-01-director.webp"
      }
    },
    {
      slug: "monolith",
      title: "MONOLITH",
      category: "Photography",
      year: "2026",
      featured: true,
      tags: ["Photography", "Still Life", "Editorial"],
      industry: ["Objects", "Architecture & Design"],
      cardMedia: "./media/case-02-photography.webp",
      cardVideo: "",
      heroMedia: "./media/case-02-photography.webp",
      heroVideo: "",
      headline:
        "Medium-format still life pairing raw basalt stone, brushed metal, and razor-edged light.",
      overview: [
        "Monolith approaches industrial objects with the weight of brutalist architecture. Built inside a controlled dark cyclorama, each plate removes excess styling so mass, grain, and shadow geometry hold the frame.",
        "Hard Fresnel heads and physical negative fill flags carved tonal gradients across matte stone and specular glass in camera with restrained post work."
      ],
      images1: ["./media/case-02-study-1.webp", "./media/case-02-study-2.webp"],
      challenge: [
        "Dark-on-dark studio photography easily loses edge separation once compressed for screens or printed on uncoated stock. Every basalt profile needed precise rim placement to remain readable.",
        "Each frame also had to compose cleanly across wide digital spreads and vertical exhibition monographs without awkward re-cropping."
      ],
      wideImage: "./media/case-02-wide.webp",
      wideVideo: "",
      conceptHeading: "Sculpting silence with one hard light",
      concept: [
        "Each setup was restricted to a single hard Fresnel key and matte black foam cutters, drawing clean architectural shadow bands across every material plane.",
        "Contact sheets were reviewed against a calibrated silver-gelatin tonal curve so highlights roll smoothly from deep black into warm amber rims."
      ],
      conceptCaption:
        "Analog 35mm contact sheet grading paired with directional studio Fresnel tests.",
      images2: ["./media/case-02-seq-1.webp", "./media/lab-04-analog.webp"],
      /* Swap review object with a verified partner testimonial whenever ready */
      review: {
        label: "Director's Note",
        quote:
          "Sculpted inside a dark cyclorama with a single hard Fresnel key and matte black cutters so basalt grain and shadow geometry hold the frame.",
        author: "Titik Gugat",
        role: "Still Life & Optics",
        avatar: "./media/team-04-art.webp"
      }
    },
    {
      slug: "obsidian",
      title: "OBSIDIAN",
      category: "3D & CGI",
      year: "2026",
      featured: true,
      tags: ["3D", "CGI", "Product Film"],
      industry: ["Hardware", "Audio & Consumer Tech"],
      cardMedia: "./media/case-03-3d.webp",
      cardVideo: "./media/case-03-obsidian-loop.mp4",
      heroMedia: "./media/case-03-3d.webp",
      heroVideo: "./media/case-03-obsidian-loop.mp4",
      headline:
        "Physically based 3D lookdev exploring ferrofluid dynamics, smoked glass, and milled alloy.",
      overview: [
        "Obsidian studies how digital surfaces earn photographic credibility. Every micro-bevel, anisotropic brush track, and clearcoat imperfection was built to millimeter tolerances before lighting.",
        "Rendered in ACEScg with custom studio light cards, the film glides from macro surface topology out to poised architectural product silhouettes."
      ],
      images1: ["./media/case-03-study-1.webp", "./media/case-03-study-2.webp"],
      challenge: [
        "Pure CGI product films quickly look sterile when reflections feel mathematically flat. Achieving weight and temperature required custom roughness maps and warm amber subsurface dispersion.",
        "High-frequency ferrofluid meshes also needed strict temporal stability so fine specular glints stayed clean under web video compression."
      ],
      wideImage: "./media/case-03-wide.webp",
      wideVideo: "./media/case-03-obsidian-loop.mp4",
      conceptHeading: "Digital materials obeying physical optics",
      concept: [
        "We built the virtual stage like a real tabletop shoot: overhead silk softboxes, narrow tungsten kicker cards, and physically measured lens breathing.",
        "Procedural displacement rigs let art direction iterate rapidly while keeping macro reflections razor crisp across every camera arc."
      ],
      conceptCaption:
        "Ferrofluid clearcoat studies and smoked amber IOR plates calibrated during look development.",
      images2: [
        "./media/lab-01-shader.webp",
        { src: "./media/case-03-study-1.webp", videoUrl: "./media/case-03-obsidian-loop.mp4" }
      ],
      /* Swap review object with a verified partner testimonial whenever ready */
      review: {
        label: "Director's Note",
        quote:
          "Every micro-bevel, ferrofluid clearcoat and smoked glass IOR plate was calibrated in ACEScg under virtual tabletop softboxes for optical weight.",
        author: "Titik Gugat",
        role: "3D & CGI Direction",
        avatar: "./media/team-02-3d.webp"
      }
    },
    {
      slug: "pulse",
      title: "PULSE",
      category: "Stage Visual",
      year: "2026",
      featured: true,
      tags: ["Stage Visual", "Timecode", "Live Show"],
      industry: ["Music", "Live Touring & Arenas"],
      cardMedia: "./media/case-04-stage.webp",
      cardVideo: "./media/case-04-pulse-loop.mp4",
      heroMedia: "./media/case-04-stage.webp",
      heroVideo: "./media/case-04-pulse-loop.mp4",
      headline:
        "Panoramic LED monolith visuals synced to live audio stems and overhead lighting rigs.",
      overview: [
        "Pulse turns a 28-meter wide arena LED canvas into an active architectural light source. Composed for instant clarity from both front barriers and upper balconies, the show pairs stark negative space with sweeping amber geometry.",
        "Every chapter locks tightly to SMPTE timecode while leaving real-time MIDI triggers open for improvised live breakdowns and encores."
      ],
      images1: ["./media/case-04-study-1.webp", "./media/case-04-study-2.webp"],
      challenge: [
        "Massive LED backdrops easily overpower performers when frames stay overly dense or bright. The visual package needed monumental scale that framed live silhouettes instead of fighting them.",
        "Multi-panel touring pixel maps also called for modular cue templates that scaled smoothly between festival rigs and headline arena stages."
      ],
      wideImage: "./media/case-04-wide.webp",
      wideVideo: "./media/case-04-pulse-loop.mp4",
      conceptHeading: "Treating LED walls as stage lights",
      concept: [
        "We authored minimal monochrome bands, caustic horizon wipes, and crisp geometric shutters that physically illuminate stage haze in sync with bass transients.",
        "Every sequence was pre-visualized in a real-time 3D arena rig beside DMX beam plots so screen motion and overhead trusses moved as one instrument."
      ],
      conceptCaption:
        "Volumetric caustic sweep studies paired with panoramic silhouette framing tests.",
      images2: [
        "./media/lab-02-light.webp",
        { src: "./media/case-04-study-2.webp", videoUrl: "./media/case-04-pulse-loop.mp4" }
      ],
      /* Swap review object with a verified partner testimonial whenever ready */
      review: {
        label: "Director's Note",
        quote:
          "Authored for a 28-meter arena LED wall treated as a physical light instrument, pairing caustic horizon wipes with SMPTE timecode cues.",
        author: "Titik Gugat",
        role: "Live Show Visuals",
        avatar: "./media/team-03-motion.webp"
      }
    },
    {
      slug: "latent",
      title: "LATENT",
      category: "AI Animation",
      year: "2026",
      featured: true,
      tags: ["AI Animation", "3D Hybrid", "Direction"],
      industry: ["Entertainment", "Experimental Film"],
      cardMedia: "./media/case-05-ai.webp",
      cardVideo: "./media/case-05-latent-loop.mp4",
      heroMedia: "./media/case-05-ai.webp",
      heroVideo: "./media/case-05-latent-loop.mp4",
      headline:
        "Camera-directed generative film anchored by 3D depth passes and custom material references.",
      overview: [
        "Latent proves generative animation becomes genuinely authorable when rooted in disciplined 3D pre-production. We blocked camera lenses, depth buffers, and light direction in 3D first to lock spatial continuity before synthesis.",
        "Style-locked passes were then composited, grain-matched, and graded in 16-bit color space to build cohesive surreal worlds with deliberate camera rhythm."
      ],
      images1: ["./media/case-05-study-1.webp", "./media/case-05-study-2.webp"],
      challenge: [
        "Unconstrained generative video drifts across geometry, shifts light temperature between frames, and collapses into plastic texture. Director-level consistency required strict structural conditioning on every shot.",
        "Keeping sweeping camera arcs temporally clean demanded optical-flow stabilization and manual paint cleanup across complex specular edges."
      ],
      wideImage: "./media/case-05-wide.webp",
      wideVideo: "./media/case-05-latent-loop.mp4",
      conceptHeading: "Direction first, synthesis second",
      concept: [
        "Every sequence was anchored to real optical plates: obsidian reflections, warm tungsten dust motes, and subtle anamorphic halation curves.",
        "Locking layout and lighting intent upstream in 3D before generative rendering gave each frame unmistakable studio authorship."
      ],
      conceptCaption:
        "Deterministic 3D shader and amber refraction renders driving the generative synthesis pass.",
      images2: [
        "./media/lab-03-form.webp",
        { src: "./media/case-05-study-1.webp", videoUrl: "./media/case-05-latent-loop.mp4" }
      ],
      /* Swap review object with a verified partner testimonial whenever ready */
      review: {
        label: "Director's Note",
        quote:
          "Camera lenses, depth passes and lighting intent were blocked in 3D before generative synthesis, then composited and graded in 16-bit color.",
        author: "Titik Gugat",
        role: "Generative Cinema",
        avatar: "./media/team-04-art.webp"
      }
    }
  ];

  const CONTACT = {
    heading: "Have an idea?\nLet's make it move.",
    lead:
      "Direct studio contact for commercial film direction, photography, 3D and CGI, live stage visuals, and AI animation.",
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

  window.TITIK_GUGAT_PORTFOLIO = {
    /* =========================================================================
     * 1. BRAND IDENTITY
     * ========================================================================= */
    brand: {
      name: "Titik Gugat",
      wordTop: "TITIK",
      wordBottom: "GUGAT",
      monogram: "TG",
      wordmarkSrc: "./media/logo-wordmark.webp",
      wordmarkAtlasSrc: "./media/logo-glyphs-atlas.webp",
      markSrc: "./media/logo-tg-mark.webp",
      domain: "titikgugat.my.id",
      email: "hello@titikgugat.my.id",
      foundedYear: "2026",
      socials: [
        { label: "Instagram", href: "https://instagram.com" },
        { label: "Vimeo", href: "https://vimeo.com" },
        { label: "Behance", href: "https://behance.net" },
        { label: "YouTube", href: "https://youtube.com" }
      ],
      creditText: "©2026 Titik Gugat. All Rights Reserved."
    },

    /* =========================================================================
     * 2. PRELOADER CURTAIN
     * ========================================================================= */
    preloader: {
      words: [
        "VIDEOS",
        "PHOTOGRAPHY",
        "3D & CGI",
        "STAGE VISUAL",
        "AI ANIMATION"
      ],
      durationMs: 1050
    },

    /* =========================================================================
     * 3. HERO & 15-SLIDE 3D CURVED RIBBON
     * ========================================================================= */
    hero: {
      headlineLines: ["Where", "ideas take", "shape"],
      lead:
        "We bring ideas to life through film, photography, 3D and stage visuals, creating distinctive visual worlds for brands, culture and technology.",
      ctaLabel: "Get in touch",
      cornerTags: {
        row1: "MOTION DESIGN",
        row2: "STAGE VISUAL",
        row3Left: "3D",
        row3Right: "CGI"
      },
      slides: [
        {
          id: "slide-01",
          slug: "kinetic",
          title: "KINETIC",
          discipline: "Videos",
          src: "./media/case-01-videos.webp",
          videoUrl: "",
          objectPosition: "50% 50%"
        },
        {
          id: "slide-02",
          slug: "obsidian",
          title: "FERROFLUID",
          discipline: "3D & CGI",
          src: "./media/lab-01-shader.webp",
          videoUrl: "",
          objectPosition: "50% 42%"
        },
        {
          id: "slide-03",
          slug: "monolith",
          title: "MONOLITH",
          discipline: "Photography",
          src: "./media/case-02-photography.webp",
          videoUrl: "",
          objectPosition: "50% 48%"
        },
        {
          id: "slide-04",
          slug: "pulse",
          title: "PULSE",
          discipline: "Stage Visual",
          src: "./media/case-04-stage.webp",
          videoUrl: "",
          objectPosition: "50% 50%"
        },
        {
          id: "slide-05",
          slug: "kinetic",
          title: "CAUSTICS",
          discipline: "Lighting",
          src: "./media/lab-02-light.webp",
          videoUrl: "",
          objectPosition: "44% 50%"
        },
        {
          id: "slide-06",
          slug: "obsidian",
          title: "OBSIDIAN",
          discipline: "3D & CGI",
          src: "./media/case-03-3d.webp",
          videoUrl: "",
          objectPosition: "50% 50%"
        },
        {
          id: "slide-07",
          slug: "latent",
          title: "LATENT",
          discipline: "AI Animation",
          src: "./media/case-05-ai.webp",
          videoUrl: "",
          objectPosition: "50% 46%"
        },
        {
          id: "slide-08",
          slug: "obsidian",
          title: "AMBER OPTICS",
          discipline: "CGI Optics",
          src: "./media/lab-03-form.webp",
          videoUrl: "",
          objectPosition: "50% 38%"
        },
        {
          id: "slide-09",
          slug: "monolith",
          title: "35MM STRIP",
          discipline: "Photography",
          src: "./media/lab-04-analog.webp",
          videoUrl: "",
          objectPosition: "56% 50%"
        },
        {
          id: "slide-10",
          slug: "kinetic",
          title: "DIRECTION",
          discipline: "Film 24fps",
          src: "./media/team-01-director.webp",
          videoUrl: "",
          objectPosition: "50% 24%"
        },
        {
          id: "slide-11",
          slug: "obsidian",
          title: "LOOKDEV",
          discipline: "3D & CGI",
          src: "./media/team-02-3d.webp",
          videoUrl: "",
          objectPosition: "50% 28%"
        },
        {
          id: "slide-12",
          slug: "pulse",
          title: "ARENA WALL",
          discipline: "Stage Visual",
          src: "./media/case-04-wide.webp",
          videoUrl: "",
          objectPosition: "28% 46%"
        },
        {
          id: "slide-13",
          slug: "pulse",
          title: "KINETIC RIG",
          discipline: "Motion Design",
          src: "./media/team-03-motion.webp",
          videoUrl: "",
          objectPosition: "50% 26%"
        },
        {
          id: "slide-14",
          slug: "kinetic",
          title: "ANAMORPHIC",
          discipline: "Videos",
          src: "./media/case-01-study-1.webp",
          videoUrl: "",
          objectPosition: "74% 48%"
        },
        {
          id: "slide-15",
          slug: "latent",
          title: "ATELIER",
          discipline: "AI Animation",
          src: "./media/team-04-art.webp",
          videoUrl: "",
          objectPosition: "50% 28%"
        }
      ]
    },

    /* =========================================================================
     * 4. VISION & WEBGL2 WARP STATEMENT
     * ========================================================================= */
    vision: {
      quote:
        "I want every piece we make to do two things: make people look, and give them a reason to care.",
      author: "Titik Gugat",
      role: "Founder & Creative Director",
      avatar: "./media/team-01-director.webp",
      warpStatement:
        "We turn creative challenges into visual worlds. Whether launching a film, shaping a stage or crafting 3D CGI, we combine direction, design and motion to make your story impossible to miss."
    },

    /* =========================================================================
     * 5. SINGLE CMS COLLECTION: CASES (5 Titik Gugat Cases; `projects` aliased)
     * ========================================================================= */
    cases: CASES,
    projects: CASES,

    /* =========================================================================
     * 6. EXPERTISE SCROLL MATRIX (6 numbered rows)
     * ========================================================================= */
    expertise: [
      {
        number: "(01)",
        title: "3D & CGI",
        description:
          "Physically based product films, procedural simulations and tactile look development built to sit directly beside live cinema.",
        preview: "./media/case-03-3d.webp"
      },
      {
        number: "(02)",
        title: "Motion Design",
        description:
          "Kinetic identity systems, broadcast graphics and rhythmic visual storytelling designed to hold attention across every screen.",
        preview: "./media/lab-03-form.webp"
      },
      {
        number: "(03)",
        title: "Videos & Film",
        description:
          "Commercial films, music videos and director-led brand pieces guided from visual treatment and lensing through edit and color grade.",
        preview: "./media/case-01-videos.webp"
      },
      {
        number: "(04)",
        title: "Stage Visuals",
        description:
          "Panoramic arena LED monoliths, timecoded touring packages and real-time audio-reactive systems built for live performance.",
        preview: "./media/case-04-stage.webp"
      },
      {
        number: "(05)",
        title: "Photography",
        description:
          "Controlled dark-room still life, architectural campaigns and editorial portraits sculpted with deliberate hard light and tonal depth.",
        preview: "./media/case-02-photography.webp"
      },
      {
        number: "(06)",
        title: "AI Animation",
        description:
          "Hybrid 3D-guided generative pipelines pairing deterministic camera layout and optical references with rapid visual exploration.",
        preview: "./media/case-05-ai.webp"
      }
    ],

    /* =========================================================================
     * 7. HOME LOWER LAB TEASER & CURVED RING
     * ========================================================================= */
    homeLab: {
      label: "THE LAB",
      headingLines: ["Made out", "of curiosity"],
      body: "A space for visual experiments, shader tests and happy accidents.",
      ctaLabel: "Enter the lab",
      ringImages: [
        "./media/lab-01-shader.webp",
        "./media/lab-02-light.webp",
        "./media/lab-03-form.webp",
        "./media/lab-04-analog.webp",
        "./media/case-01-videos.webp",
        "./media/case-02-photography.webp",
        "./media/case-03-3d.webp",
        "./media/case-04-stage.webp",
        "./media/case-05-ai.webp",
        "./media/team-02-3d.webp"
      ]
    },

    /* =========================================================================
     * 8. LAB / R&D CHECKERBOARD ARCHIVE (10 slots: image-1 .. image-10)
     * ========================================================================= */
    lab: [
      {
        id: "image-1",
        slot: "image-1",
        size: "big",
        title: "Ferrofluid Specular Study",
        tag: "3D & Shaders",
        year: "2026",
        src: "./media/lab-01-shader.webp",
        videoUrl: "",
        caption:
          "Real-time magnetic surface displacement lit with dual tungsten rim cards and clearcoat dispersion."
      },
      {
        id: "image-2",
        slot: "image-2",
        size: "cell",
        title: "Architectural Gobo Caustics",
        tag: "Lighting & Stage",
        year: "2026",
        src: "./media/lab-02-light.webp",
        videoUrl: "",
        caption:
          "Hard Fresnel apertures slicing physical stage haze across raw dark concrete."
      },
      {
        id: "image-3",
        slot: "image-3",
        size: "cell",
        title: "Smoked Amber Refraction",
        tag: "CGI Optics",
        year: "2026",
        src: "./media/lab-03-form.webp",
        videoUrl: "",
        caption:
          "Spectral glass absorption and chromatic IOR calibrated against matte obsidian."
      },
      {
        id: "image-4",
        slot: "image-4",
        size: "cell",
        title: "35mm Silver-Gelatin Strip",
        tag: "Analog Photography",
        year: "2026",
        src: "./media/lab-04-analog.webp",
        videoUrl: "",
        caption:
          "Hand-processed monochrome contact strips evaluated on a calibrated warm lightbox."
      },
      {
        id: "image-5",
        slot: "image-5",
        size: "big",
        title: "Obsidian Micro-Bevel Pass",
        tag: "Look Development",
        year: "2026",
        src: "./media/case-03-3d.webp",
        videoUrl: "",
        caption:
          "Anisotropic brushed alloy and smoked glass tolerance calibration rendered in ACEScg."
      },
      {
        id: "image-6",
        slot: "image-6",
        size: "cell",
        title: "Anamorphic Flare Calibration",
        tag: "Cinematography",
        year: "2026",
        src: "./media/case-01-videos.webp",
        videoUrl: "",
        caption:
          "Vintage 2.39:1 lens breathing and warm tungsten streak testing over wet asphalt."
      },
      {
        id: "image-7",
        slot: "image-7",
        size: "cell",
        title: "Panoramic LED Horizon",
        tag: "Stage Visuals",
        year: "2026",
        src: "./media/case-04-stage.webp",
        videoUrl: "",
        caption:
          "Timecoded caustic sweep pre-visualized for a 28-meter live arena wall."
      },
      {
        id: "image-8",
        slot: "image-8",
        size: "big",
        title: "Basalt Single-Key Still",
        tag: "Studio Optics",
        year: "2026",
        src: "./media/case-02-photography.webp",
        videoUrl: "",
        caption:
          "Single hard Fresnel key paired with matte black cutters to carve crisp dark silhouettes."
      },
      {
        id: "image-9",
        slot: "image-9",
        size: "cell",
        title: "Depth-Locked Latent Pass",
        tag: "AI Animation",
        year: "2026",
        src: "./media/case-05-ai.webp",
        videoUrl: "",
        caption:
          "3D camera depth buffers conditioning generative frames for clean temporal continuity."
      },
      {
        id: "image-10",
        slot: "image-10",
        size: "cell",
        title: "Volumetric Room Probe",
        tag: "Environment Lookdev",
        year: "2026",
        src: "./media/team-02-3d.webp",
        videoUrl: "",
        caption:
          "Studio HDRI bounce probe balancing deep charcoal shadows with amber highlights."
      }
    ],

    /* =========================================================================
     * 10. CONTACT BRIEF CONFIGURATOR
     * ========================================================================= */
    contact: CONTACT,
    contactOptions: CONTACT,

    /* =========================================================================
     * 11. LOCALES (Text-only overlays; zero media URLs)
     * ========================================================================= */
    locales: {
      id: {
        brand: {
          creditText: "©2026 Titik Gugat. Hak Cipta Dilindungi."
        },
        preloader: {
          words: [
            "SINEMA",
            "FOTOGRAFI",
            "GRAFIKA 3D",
            "VISUAL PANGGUNG",
            "ANIMASI GENERATIF"
          ]
        },
        hero: {
          headlineLines: ["Saat gagasan", "menemukan", "wujudnya"],
          lead:
            "Kami menghidupkan gagasan lewat film, fotografi, visual 3D, dan tata panggung untuk membangun dunia visual berkarakter bagi jenama, budaya, dan teknologi.",
          ctaLabel: "Hubungi kami",
          cornerTags: {
            row1: "DESAIN GERAK",
            row2: "VISUAL PANGGUNG",
            row3Left: "3D",
            row3Right: "SINEMA"
          }
        },
        heroSlidesById: {
          "slide-01": { title: "KINETIC", discipline: "Film & Video" },
          "slide-02": { title: "FEROFLUIDA", discipline: "Grafika 3D" },
          "slide-03": { title: "MONOLITH", discipline: "Fotografi" },
          "slide-04": { title: "PULSE", discipline: "Visual Panggung" },
          "slide-05": { title: "BIASAN CAHAYA", discipline: "Tata Cahaya" },
          "slide-06": { title: "OBSIDIAN", discipline: "Grafika 3D" },
          "slide-07": { title: "LATENT", discipline: "Animasi Generatif" },
          "slide-08": { title: "OPTIK AMBER", discipline: "Optik 3D" },
          "slide-09": { title: "LEMBAR 35MM", discipline: "Fotografi" },
          "slide-10": { title: "PENYUTRADARAAN", discipline: "Sinema 24fps" },
          "slide-11": { title: "OLAH MATERIAL", discipline: "Grafika 3D" },
          "slide-12": { title: "LAYAR ARENA", discipline: "Visual Panggung" },
          "slide-13": { title: "GERAK KINETIK", discipline: "Desain Gerak" },
          "slide-14": { title: "ANAMORFIK", discipline: "Film & Video" },
          "slide-15": { title: "STUDIO", discipline: "Animasi Generatif" }
        },
        vision: {
          quote:
            "Setiap karya yang kami lahirkan punya dua tugas: membuat orang menoleh, lalu memberi alasan untuk terus menyimak.",
          author: "Titik Gugat",
          role: "Pendiri & Pengarah Kreatif",
          warpStatement:
            "Kami mengolah tantangan kreatif menjadi dunia visual yang utuh. Mulai dari film, tata panggung, hingga grafika 3D, kami memadukan penyutradaraan, desain, dan gerak agar kisah Anda tak mungkin terlewatkan."
        },
        casesBySlug: {
          kinetic: {
            category: "Film & Video",
            tags: ["Film & Video", "24fps", "Film Jenama"],
            industry: ["Budaya", "Sinema & Penyiaran"],
            headline:
              "Koreografi sinema anamorfik dengan tata lampu tungsten di lokasi dan ritme sunting perkusif.",
            overview: [
              "Kinetic merekam gerak ruang industri dengan bobot kamera nyata dan jatuhan cahaya yang bertekstur. Direkam memakai lensa anamorfik klasik di atas lantai beton basah, tiap adegan menambatkan laju gambar pada batas bayangan fisik.",
              "Susunan suntingan awal kami kunci mengikuti ketukan perkusi gubahan khusus sebelum masuk tahap pewarnaan. Kilau lensa, tempo rana, dan siluet bangunan pun menjaga irama sejak adegan pembuka hingga kredit penutup."
            ],
            challenge: [
              "Film komersial bertempo cepat mudah terasa bising ketika tiap potongan gambar berebut perhatian. Penyutradaraan karya ini menuntut laju bertenaga tanpa mengorbankan ketajaman bentuk maupun tipografi di layar lebar.",
              "Jadwal studio yang hanya tersedia semalam suntuk menuntut rancangan pola sorot cahaya yang matang sejak praproduksi. Jalur rel kamera, kepadatan kabut panggung, dan sudut sorot utama harus langsung tepat di pengambilan pertama."
            ],
            conceptHeading: "Bagaimana jika cahaya yang mengatur tiap potongan?",
            concept: [
              "Alur film kami susun dalam tiga babak bertempo menanjak: hening di bawah bayangan lampu natrium, sapuan rel kamera yang kian rapat, lalu bukaan cahaya tungsten penuh tanpa penghalang.",
              "Dengan mengunci ketinggian kamera pada rel dorong fisik dan menarik nada bayangan ke hitam pekat, sorotan cahaya tetap jernih tanpa meratakan tekstur asli permukaan."
            ],
            conceptCaption:
              "Uji berkas cahaya gobo dan lembar kontras perak-gelatin 35mm sebagai acuan profil warna sinema akhir.",
            review: {
              label: "Catatan Sutradara",
              quote:
                "Direkam memakai lensa anamorfik klasik di atas lantai beton basah, menyelaraskan tempo rana dan jatuhan cahaya tungsten langsung dengan ketukan perkusi.",
              author: "Titik Gugat",
              role: "Penyutradaraan & Sinematografi"
            }
          },
          monolith: {
            category: "Fotografi",
            tags: ["Fotografi", "Alam Benda", "Editorial"],
            industry: ["Objek", "Arsitektur & Desain"],
            headline:
              "Fotografi alam benda format medium yang memadukan batu basal mentah, logam sapuan, dan garis cahaya tajam.",
            overview: [
              "Monolith memperlakukan benda industri dengan bobot layaknya arsitektur brutalis. Dipotret di dalam ruang siklorama gelap yang terkendali, tiap bingkai menanggalkan hiasan berlebih agar massa, serat batu, dan geometri bayangan menguasai gambar.",
              "Lampu Fresnel keras dan papan penahan cahaya hitam membentuk gradasi nada langsung di depan lensa, melintasi batu kusam maupun kaca bening dengan olah pascaproduksi seperlunya."
            ],
            challenge: [
              "Pemotretan studio gelap di atas latar gelap rentan kehilangan batas tepi saat dikompresi ke layar atau dicetak pada kertas tanpa pelapis. Tiap profil batu basal memerlukan penempatan cahaya tepi yang presisi agar bentuknya tetap terbaca.",
              "Setiap bingkai juga harus tertata rapi baik pada bentangan layar lebar maupun buku pameran vertikal tanpa pemotongan gambar yang canggung."
            ],
            conceptHeading: "Memahat keheningan lewat satu sumber cahaya",
            concept: [
              "Setiap set kami batasi memakai satu lampu Fresnel utama dan sekat busa hitam kusam, menggaris bidang bayangan arsitektural di atas tiap permukaan material.",
              "Lembar cetak kontak ditinjau terhadap kurva nada perak-gelatin terkalibrasi agar pantulan terang meluncur halus dari hitam pekat menuju tepian amber hangat."
            ],
            conceptCaption:
              "Penyelarasan lembar kontak analog 35mm bersama pengujian arah sorot Fresnel studio.",
            review: {
              label: "Catatan Sutradara",
              quote:
                "Dipahat di dalam siklorama gelap bermodal satu lampu Fresnel tajam dan sekat hitam kusam agar serat basal dan garis bayangan berdiri utuh.",
              author: "Titik Gugat",
              role: "Fotografi Objek & Optik"
            }
          },
          obsidian: {
            category: "Grafika 3D",
            tags: ["Grafika 3D", "Simulasi", "Film Produk"],
            industry: ["Perangkat Keras", "Audio & Teknologi Konsumen"],
            headline:
              "Pengolahan material 3D berbasis fisika yang mengulik gerak ferofluida, kaca asap, dan logam bubut presisi.",
            overview: [
              "Obsidian menguji cara permukaan digital meraih bobot fotografis yang meyakinkan. Setiap lengkung mikro, guratan sapuan logam anisotropik, hingga cacat halus lapisan bening dirancang sepresisi ukuran milimeter sebelum pencahayaan dimulai.",
              "Dirender di ruang warna ACEScg dengan bidang cahaya studio buatan, film ini meluncur tenang dari detail permukaan makro menuju siluet produk yang kokoh."
            ],
            challenge: [
              "Film produk 3D murni kerap tampak kaku ketika pantulan cahayanya terasa terlalu matematis. Untuk menghadirkan bobot serta suhu visual, kami meracik peta kekasaran permukaan khusus dan sebaran cahaya amber di bawah permukaan kaca.",
              "Geometri ferofluida berdetail rapat juga menuntut kestabilan antarbingkai yang ketat agar kilau halus di tepian cairan tetap bersih saat diputar di web."
            ],
            conceptHeading: "Material digital yang patuh pada hukum optik",
            concept: [
              "Set virtual kami tata layaknya pemotretan meja studio sungguhan: kotak cahaya sutra di atas kepala, pemantul tungsten sempit, dan pergeseran fokus lensa yang terukur nyata.",
              "Sistem pergeseran geometri prosedural memudahkan pengarah seni menyetel rupa tanpa merusak ketajaman pantulan makro di tiap lintasan kamera."
            ],
            conceptCaption:
              "Studi lapisan bening ferofluida dan lempeng indeks bias kaca amber yang dikalibrasi saat tahap olah material.",
            review: {
              label: "Catatan Sutradara",
              quote:
                "Setiap lengkung mikro, kilau ferofluida, dan indeks bias kaca asap dikalibrasi di ruang warna ACEScg di bawah kotak cahaya studio virtual demi bobot optik yang nyata.",
              author: "Titik Gugat",
              role: "Pengarahan 3D & CGI"
            }
          },
          pulse: {
            category: "Visual Panggung",
            tags: ["Visual Panggung", "Sinkron Waktu", "Pertunjukan Langsung"],
            industry: ["Musik", "Tur Konser & Arena"],
            headline:
              "Visual dinding LED panoramik yang terhubung langsung dengan jalur audio panggung dan lampu gantung arena.",
            overview: [
              "Pulse mengubah kanvas LED arena selebar 28 meter menjadi sumber cahaya arsitektural yang hidup. Dirancang agar terbaca jelas dari barisan depan maupun tribun atas, visualnya memadukan ruang kosong monokrom dengan sapuan geometris bernuansa amber.",
              "Setiap babak terkunci rapi pada kode waktu SMPTE, namun tetap membuka pemicu MIDI waktu nyata agar musisi leluasa berimprovisasi saat jeda maupun lagu penutup."
            ],
            challenge: [
              "Latar LED raksasa mudah menelan sosok penampil jika gambar di layar terlalu padat atau menyilaukan. Paket visual ini harus terasa megah sekaligus membingkai siluet panggung, bukan menyainginya.",
              "Pemetaan piksel multi-panel untuk rangkaian tur juga menuntut pola tampilan modular agar mudah beradaptasi antara panggung festival dan konser arena."
            ],
            conceptHeading: "Memperlakukan dinding LED sebagai lampu panggung",
            concept: [
              "Kami menyusun pita cahaya monokrom minimalis, sapuan biasan cakrawala, serta bukaan rana geometris tajam yang menembus kabut panggung mengikuti dentuman bas.",
              "Tiap rangkaian adegan diuji lebih dulu di simulasi arena 3D bersisian dengan peta sorot DMX agar gerak visual di layar dan rangka lampu di atas panggung bergerak sebagai satu instrumen."
            ],
            conceptCaption:
              "Uji sapuan cahaya volumetrik di kabut panggung bersama komposisi siluet layar panoramik.",
            review: {
              label: "Catatan Sutradara",
              quote:
                "Dirancang untuk dinding LED arena selebar 28 meter yang diperlakukan layaknya instrumen cahaya fisik, menyatukan sapuan cakrawala dan kode waktu SMPTE.",
              author: "Titik Gugat",
              role: "Visual Pertunjukan Langsung"
            }
          },
          latent: {
            category: "Animasi Generatif",
            tags: ["Animasi Generatif", "Hibrida 3D", "Penyutradaraan"],
            industry: ["Hiburan", "Film Eksperimental"],
            headline:
              "Film generatif arahan sutradara yang ditambatkan pada peta kedalaman 3D dan acuan material khusus.",
            overview: [
              "Latent membuktikan animasi generatif dapat dikendalikan secara penuh ketika bertumpu pada praproduksi 3D yang disiplin. Lensa kamera, peta kedalaman, dan arah cahaya kami susun di ruang 3D lebih dulu untuk mengunci kesinambungan ruang sebelum tahap sintesis.",
              "Lapisan hasil sintesis lalu digabungkan, disamakan tekstur butir filmnya, dan diolah warnanya dalam ruang 16-bit agar dunia surealisnya hadir dengan gerak kamera yang terarah."
            ],
            challenge: [
              "Video generatif tanpa kendali kerap melenceng bentuknya, berubah suhu warnanya antarbingkai, dan berakhir tampak seperti plastik. Konsistensi setara penyutradaraan film menuntut penguncian struktur yang ketat di tiap adegan.",
              "Menjaga lintasan kamera menyapu luas tetap stabil antarbingkai juga membutuhkan perataan aliran optik serta pembersihan manual pada tepian pantulan cahaya yang rumit."
            ],
            conceptHeading: "Arahan sutradara dulu, sintesis kemudian",
            concept: [
              "Setiap sekuens berakar pada acuan pelat optik nyata: pantulan obsidian, debu hangat di bawah lampu tungsten, serta pendar halus lensa anamorfik.",
              "Menetapkan komposisi ruang dan maksud cahaya di 3D sebelum sintesis dimulai memastikan setiap bingkai tetap mencerminkan suara penyutradaraan studio."
            ],
            conceptCaption:
              "Render material 3D terukur dan pembiasan kaca amber yang memandu tahap sintesis generatif.",
            review: {
              label: "Catatan Sutradara",
              quote:
                "Lensa kamera, peta kedalaman, dan arah cahaya dikunci di ruang 3D sebelum sintesis generatif, lalu dikomposisikan dan diolah warnanya dalam kedalaman 16-bit.",
              author: "Titik Gugat",
              role: "Sinema Generatif"
            }
          }
        },
        expertiseByNumber: {
          "(01)": {
            title: "Grafika 3D",
            description:
              "Film produk berbasis fisika, simulasi prosedural, dan olah material taktil yang dirancang agar berdiri sejajar dengan sinema nyata."
          },
          "(02)": {
            title: "Desain Gerak",
            description:
              "Sistem identitas kinetik, grafis penyiaran, dan tuturan visual berirama yang dirancang untuk menjaga perhatian penonton di setiap layar."
          },
          "(03)": {
            title: "Film & Video",
            description:
              "Film komersial, video musik, dan karya jenama berhaluan sutradara yang dikawal sejak konsep visual, pemilihan lensa, hingga sunting dan pewarnaan."
          },
          "(04)": {
            title: "Visual Panggung",
            description:
              "Layar LED arena panoramik, paket visual tur tersinkron kode waktu, dan sistem reaktif audio waktu nyata untuk pertunjukan langsung."
          },
          "(05)": {
            title: "Fotografi",
            description:
              "Fotografi alam benda di ruang gelap terkendali, kampanye arsitektural, serta potret editorial yang dipahat dengan cahaya keras dan kedalaman nada."
          },
          "(06)": {
            title: "Animasi Generatif",
            description:
              "Alur kerja hibrida berbasis 3D yang memadukan tata kamera terukur dan acuan optik nyata dengan eksplorasi visual berkecepatan tinggi."
          }
        },
        homeLab: {
          label: "RUANG EKSPERIMEN",
          headingLines: ["Lahir dari", "rasa ingin tahu"],
          body: "Ruang uji coba visual, olah cahaya digital, dan temuan tak terduga.",
          ctaLabel: "Masuk ruang eksperimen"
        },
        labById: {
          "image-1": {
            title: "Studi Kilau Ferofluida",
            tag: "3D & Material",
            caption:
              "Pergeseran permukaan magnetik waktu nyata dengan dua bidang cahaya tungsten di tepian serta dispersi lapisan bening."
          },
          "image-2": {
            title: "Biasan Gobo Arsitektural",
            tag: "Tata Cahaya & Panggung",
            caption:
              "Bukaan Fresnel tajam yang membelah kabut panggung melintasi permukaan beton gelap mentah."
          },
          "image-3": {
            title: "Pembiasan Kaca Amber Asap",
            tag: "Optik 3D",
            caption:
              "Serapan warna spektral pada kaca dan indeks bias kromatik yang dikalibrasi di atas permukaan obsidian kusam."
          },
          "image-4": {
            title: "Lembar Perak-Gelatin 35mm",
            tag: "Fotografi Analog",
            caption:
              "Lembar kontak monokrom hasil cuci tangan yang diperiksa di atas meja cahaya hangat terkalibrasi."
          },
          "image-5": {
            title: "Uji Tepi Mikro Obsidian",
            tag: "Olah Material",
            caption:
              "Kalibrasi logam sapuan anisotropik dan kaca asap berskala presisi yang dirender di ruang warna ACEScg."
          },
          "image-6": {
            title: "Kalibrasi Pendar Anamorfik",
            tag: "Sinematografi",
            caption:
              "Pengujian napas lensa klasik 2.39:1 dan jejak pendar cahaya tungsten hangat di atas aspal basah."
          },
          "image-7": {
            title: "Cakrawala LED Panoramik",
            tag: "Visual Panggung",
            caption:
              "Pravisualisasi sapuan bias cahaya tersinkron kode waktu untuk dinding layar arena selebar 28 meter."
          },
          "image-8": {
            title: "Potret Basal Satu Lampu",
            tag: "Optik Studio",
            caption:
              "Satu lampu Fresnel utama dipadu sekat hitam kusam untuk memahat siluet gelap yang tegas."
          },
          "image-9": {
            title: "Uji Laten Terkunci Kedalaman",
            tag: "Animasi Generatif",
            caption:
              "Peta kedalaman kamera 3D yang mengarahkan bingkai generatif demi menjaga kesinambungan gerak."
          },
          "image-10": {
            title: "Pengukur Cahaya Ruang Volumetrik",
            tag: "Olah Cahaya Ruang",
            caption:
              "Uji pantulan cahaya HDRI studio untuk menyeimbangkan bayangan arang pekat dengan kilau amber."
          }
        },
        contact: {
          heading: "Punya gagasan?\nMari kita wujudkan.",
          lead:
            "Hubungi studio secara langsung untuk penyutradaraan film komersial, fotografi, grafika 3D, visual panggung langsung, dan animasi generatif.",
          emailLabel: "SUREL LANGSUNG",
          availabilityLabel: "KETERSEDIAAN",
          availability:
            "Terbuka untuk proyek komersial dan kolaborasi kreatif di dalam maupun luar negeri.",
          locationLabel: "BASIS STUDIO",
          location: "Jakarta, Indonesia · Seluruh Dunia",
          responseNote:
            "Balasan langsung dari tim studio dalam 1 hingga 2 hari kerja.",
          disciplines: [
            "Film & Video",
            "Fotografi",
            "Grafika 3D",
            "Visual Panggung",
            "Animasi Generatif",
            "Arahan Kreatif"
          ]
        }
      }
    }
  };

  /* ===========================================================================
   * 12. SHARED BILINGUAL I18N CONTROLLER (EN / ID, VM-SANDBOX SAFE)
   * =========================================================================== */
  const STORAGE_KEY = "tg_lang";

  const EN_UI = {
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

  const ID_UI = {
    navWork: "Karya",
    navLab: "Eksperimen",
    navContact: "Kontak",
    backRoom: "Ruang 3D",
    menu: "Menu",
    close: "Tutup",
    closeMenuAria: "Tutup menu",
    closeNavAria: "Tutup menu navigasi",
    drawerLabel: "MENU",
    primaryNavAria: "Navigasi utama",
    compactNavAria: "Navigasi ringkas",
    mobileNavAria: "Navigasi seluler",
    homeAriaSuffix: "Beranda",
    langGroupAria: "Bahasa",
    getInTouch: "Hubungi kami",
    footerCtaLines: ["Mari wujudkan", "karya yang", "bernyawa"],
    selectedWorkLabel: "KARYA PILIHAN",
    selectedWorkHeading: ["Inilah wujud", "dari tantangan itu"],
    seeAll: "Lihat Semua",
    expertiseKicker: "KEAHLIAN",
    workLabel: "KARYA",
    workHeading: ["Sepenuh hati", "di tiap karya"],
    workFilterAll: "Semua",
    workFilterAria: "Filter proyek berdasarkan kategori",
    workSeeMore: "Lihat Semua",
    tagsKey: "Kategori",
    industryKey: "Industri",
    defaultReviewLabel: "Catatan Produksi",
    exploreCase: "Bedah karya",
    projectLabel: "PROYEK",
    overviewLabel: "RINGKASAN",
    challengeLabel: "TANTANGAN",
    conceptLabel: "KONSEP",
    otherProjectsLabel: "KARYA LAINNYA",
    otherProjectsHeading: ["Telusuri karya", "lainnya"],
    noCases: "Belum ada studi karya yang tersimpan.",
    labTitle: "RUANG EKSPERIMEN",
    labGridAria: "Arsip riset dan eksperimen visual",
    contactKicker: "KONTAK",
    sendEmail: "Kirim surel",
    copyEmail: "Salin surel",
    copied: "Tersalin",
    disciplinesLabel: "BIDANG GARAPAN",
    channelsLabel: "KANAL",
    heroReelAria: "Sorotan karya Titik Gugat",
    lightboxArchive: "Arsip",
    lightboxPlate: "Lembar Visual",
    lightboxClose: "Tutup",
    lightboxCloseAria: "Tutup pratinjau",
    lightboxPrev: "Sebelumnya",
    lightboxPrevAria: "Visual sebelumnya",
    lightboxNext: "Berikutnya",
    lightboxNextAria: "Visual berikutnya",
    mediaUnavailable:
      "Berkas media belum tersedia. Perbarui tautan di portfolio-config.js.",
    plateKeyVisual: "Visual Utama",
    plateStudy: "Studi",
    plateWide: "Bingkai Lebar",
    plateSequence: "Sekuens"
  };

  const LOFT_EN = {
    langGroupLabel: "Language",
    city: "Jakarta",
    menuHeadline: "Interactive 3D",
    menuBody:
      "An interactive 3D studio and portfolio by Titik Gugat. Walk the room in first person, or go straight to the work.",
    walkRoom: "Walk the Room",
    resumeRoom: "Resume Room",
    openPortfolio: "Open Portfolio",
    cameraShotsAria: "Camera shots",
    shotAriaPrefix: "Shot",
    tod: ["Sunset", "Night", "Day"],
    soundOn: "Sound on",
    soundOff: "Sound off",
    volTitle: "Master Volume",
    volLabel: "Vol",
    mouseInit: "Mouse",
    mouseOn: "Mouse on",
    mouseOff: "Mouse off",
    portfolioBtn: "Portfolio",
    helpHtml:
      "WASD move &middot; Mouse look (Ctrl lock/unlock) &middot; Shift faster<br>E or click interact / sit &middot; N time of day &middot; M sound &middot; P portfolio &middot; Esc menu",
    pauseText: "Click to resume",
    useBtn: "USE",
    tapKey: "TAP",
    sitHintDefault: "Seated · Press WASD, Space, or E to stand",
    formatSitHint: function (label) {
      return "Seated at " + label + " · WASD, Space, or E to stand";
    },
    phoneBadge: "Titik Gugat · Direct Line",
    phoneClose: "Hang Up",
    phoneTitle: "Get in Touch",
    phoneSub:
      "Available for commercial direction, 3D visual worlds, stage visuals, and AI film production.",
    copy: "Copy",
    copied: "Copied!",
    phoneFoot: "titikgugat.my.id · Press Esc to close",
    failedStart: "Failed to start: ",
    loaderSteps: {
      starting: "Starting",
      synthesizing: "Synthesizing PBR surfaces",
      baking: "Baking lighting and IBL",
      assembling: "Assembling the loft",
      compiling: "Compiling shaders",
      ready: "Ready"
    },
    prompts: {
      clapperboard: "Snap clapperboard",
      workstation: "Use workstation",
      sit: "Sit",
      music: "Play / stop music",
      payphone: "Pick up payphone",
      channel: "Change channel",
      espresso: "Steam the wand",
      bathroomDoor: "Bathroom door",
      darkroomDoor: "Darkroom door",
      lobbyDoor: "Lobby door (locked)"
    },
    seats: {
      workstation: "Workstation desk",
      cornerChair: "Corner chair",
      loungeSofa: "Lounge sofa",
      coffeeBar: "Coffee bar"
    },
    monitor: {
      editTopBar: "TITIKGUGAT_reel_v12   ·   Edit   Color   Fairlight   Deliver",
      signingIn: "Signing in",
      enterPassword: "Enter password",
      nav: ["Work", "Lab", "Contact"],
      headlineLines: ["Where", "ideas take", "shape"],
      cornerRow1: "MOTION DESIGN",
      cornerRow2: "STAGE VISUAL",
      cornerRow3Left: "3D",
      cornerRow3Right: "CGI",
      leadLine1: "Film, photography, 3D and stage",
      leadLine2: "visuals for brands and culture.",
      ctaLabel: "Get in touch"
    }
  };

  const LOFT_ID = {
    langGroupLabel: "Bahasa",
    city: "Jakarta",
    menuHeadline: "3D Interaktif",
    menuBody:
      "Ruang 3D interaktif sekaligus portofolio Titik Gugat. Jelajahi sudut ruangan secara langsung, atau simak karya kami.",
    walkRoom: "Masuk ke Ruangan",
    resumeRoom: "Lanjutkan Jelajah",
    openPortfolio: "Buka Portofolio",
    cameraShotsAria: "Sudut kamera",
    shotAriaPrefix: "Sudut",
    tod: ["Senja", "Malam", "Siang"],
    soundOn: "Suara aktif",
    soundOff: "Suara mati",
    volTitle: "Volume Utama",
    volLabel: "Vol",
    mouseInit: "Kursor",
    mouseOn: "Kursor aktif",
    mouseOff: "Kursor mati",
    portfolioBtn: "Portofolio",
    helpHtml:
      "WASD gerak &middot; Arahkan kursor (Ctrl kunci/lepas) &middot; Shift lari<br>E atau klik untuk interaksi / duduk &middot; N ganti waktu &middot; M suara &middot; P portofolio &middot; Esc menu",
    pauseText: "Klik untuk lanjut",
    useBtn: "PAKAI",
    tapKey: "KETUK",
    sitHintDefault: "Sedang duduk · Tekan WASD, Spasi, atau E untuk berdiri",
    formatSitHint: function (label) {
      return (
        "Duduk di " + label + " · Tekan WASD, Spasi, atau E untuk berdiri"
      );
    },
    phoneBadge: "Titik Gugat · Jalur Langsung",
    phoneClose: "Tutup Telepon",
    phoneTitle: "Hubungi Kami",
    phoneSub:
      "Tersedia untuk penyutradaraan komersial, dunia visual 3D, visual panggung, serta produksi film generatif.",
    copy: "Salin",
    copied: "Tersalin!",
    phoneFoot: "titikgugat.my.id · Tekan Esc untuk menutup",
    failedStart: "Gagal memuat: ",
    loaderSteps: {
      starting: "Memulai",
      synthesizing: "Menyusun tekstur permukaan",
      baking: "Meracik pencahayaan ruang",
      assembling: "Menata ruang studio",
      compiling: "Menyiapkan olah grafis",
      ready: "Siap"
    },
    prompts: {
      clapperboard: "Bunyikan papan adegan",
      workstation: "Gunakan meja kerja",
      sit: "Duduk",
      music: "Putar / hentikan musik",
      payphone: "Angkat telepon umum",
      channel: "Ganti saluran",
      espresso: "Nyalakan uap mesin kopi",
      bathroomDoor: "Pintu kamar mandi",
      darkroomDoor: "Pintu ruang cetak gelap",
      lobbyDoor: "Pintu lobi (terkunci)"
    },
    seats: {
      workstation: "Meja kerja",
      cornerChair: "Kursi sudut",
      loungeSofa: "Sofa santai",
      coffeeBar: "Bar kopi"
    },
    monitor: {
      editTopBar: "TITIKGUGAT_reel_v12   ·   Sunting   Warna   Audio   Kirim",
      signingIn: "Sedang masuk",
      enterPassword: "Masukkan sandi",
      nav: ["Karya", "Eksperimen", "Kontak"],
      headlineLines: ["Saat gagasan", "menemukan", "wujudnya"],
      cornerRow1: "DESAIN GERAK",
      cornerRow2: "VISUAL PANGGUNG",
      cornerRow3Left: "3D",
      cornerRow3Right: "SINEMA",
      leadLine1: "Film, fotografi, 3D, dan visual",
      leadLine2: "panggung untuk jenama & budaya.",
      ctaLabel: "Hubungi kami"
    }
  };

  function normalizeLang(val) {
    return String(val || "").toLowerCase().startsWith("id") ? "id" : "en";
  }

  function detectInitialLang() {
    try {
      if (
        typeof location !== "undefined" &&
        location &&
        typeof location.search === "string" &&
        typeof URLSearchParams !== "undefined"
      ) {
        const params = new URLSearchParams(location.search);
        const q = params.get("lang");
        if (q) return normalizeLang(q);
      }
    } catch (_err) {}

    try {
      if (
        typeof localStorage !== "undefined" &&
        localStorage &&
        typeof localStorage.getItem === "function"
      ) {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) return normalizeLang(saved);
      }
    } catch (_err2) {}

    return "en";
  }

  function syncDocumentLang(lang) {
    try {
      if (
        typeof document !== "undefined" &&
        document &&
        document.documentElement
      ) {
        document.documentElement.lang = lang;
        if (document.documentElement.dataset) {
          document.documentElement.dataset.lang = lang;
        } else if (typeof document.documentElement.setAttribute === "function") {
          document.documentElement.setAttribute("data-lang", lang);
        }
      }
    } catch (_err) {}
  }

  let currentLang = detectInitialLang();
  syncDocumentLang(currentLang);
  const subscribers = [];

  function getLang() {
    return currentLang;
  }

  function setLang(next) {
    const normalized = normalizeLang(next);
    const changed = normalized !== currentLang;
    currentLang = normalized;

    try {
      if (
        typeof localStorage !== "undefined" &&
        localStorage &&
        typeof localStorage.setItem === "function"
      ) {
        localStorage.setItem(STORAGE_KEY, currentLang);
      }
    } catch (_err) {}

    syncDocumentLang(currentLang);

    if (changed) {
      const snapshot = subscribers.slice();
      for (let i = 0; i < snapshot.length; i++) {
        try {
          snapshot[i](currentLang);
        } catch (_subErr) {}
      }
    }

    return currentLang;
  }

  function toggleLang() {
    return setLang(currentLang === "id" ? "en" : "id");
  }

  function subscribe(fn) {
    if (typeof fn !== "function") return function () {};
    if (!subscribers.includes(fn)) {
      subscribers.push(fn);
    }
    return function unsubscribe() {
      const idx = subscribers.indexOf(fn);
      if (idx !== -1) subscribers.splice(idx, 1);
    };
  }

  function resolvePortfolio(baseCfg, lang) {
    const cfg =
      baseCfg ||
      (typeof window !== "undefined" && window.TITIK_GUGAT_PORTFOLIO) ||
      {};
    const targetLang =
      lang === undefined ? currentLang : normalizeLang(lang);

    if (targetLang !== "id") {
      return { ...cfg, ui: EN_UI };
    }

    const idLocale = (cfg.locales && cfg.locales.id) || {};
    const resolvedBrand = Object.assign(
      {},
      cfg.brand || {},
      idLocale.brand || {}
    );
    const resolvedPreloader = Object.assign(
      {},
      cfg.preloader || {},
      idLocale.preloader || {}
    );
    if (Array.isArray(resolvedPreloader.words)) {
      resolvedPreloader.words = resolvedPreloader.words.slice();
    }

    const baseHero = cfg.hero || {};
    const idHero = idLocale.hero || {};
    const slideMap = idLocale.heroSlidesById || {};
    const baseSlides = Array.isArray(baseHero.slides) ? baseHero.slides : [];
    const resolvedSlides = baseSlides.map(function (slide) {
      if (!slide || typeof slide !== "object") return slide;
      const ov = slide.id && slideMap[slide.id];
      if (!ov) return Object.assign({}, slide);
      return Object.assign({}, slide, {
        title: ov.title !== undefined ? ov.title : slide.title,
        discipline:
          ov.discipline !== undefined ? ov.discipline : slide.discipline
      });
    });

    const resolvedHero = Object.assign({}, baseHero, {
      headlineLines: Array.isArray(idHero.headlineLines)
        ? idHero.headlineLines.slice()
        : Array.isArray(baseHero.headlineLines)
          ? baseHero.headlineLines.slice()
          : [],
      lead: idHero.lead !== undefined ? idHero.lead : baseHero.lead,
      ctaLabel:
        idHero.ctaLabel !== undefined ? idHero.ctaLabel : baseHero.ctaLabel,
      cornerTags: Object.assign(
        {},
        baseHero.cornerTags || {},
        idHero.cornerTags || {}
      ),
      slides: resolvedSlides
    });

    const resolvedVision = Object.assign(
      {},
      cfg.vision || {},
      idLocale.vision || {}
    );

    const baseCases =
      Array.isArray(cfg.cases) && cfg.cases.length
        ? cfg.cases
        : Array.isArray(cfg.projects)
          ? cfg.projects
          : [];
    const casesMap = idLocale.casesBySlug || {};
    const resolvedCases = baseCases.map(function (c) {
      if (!c || typeof c !== "object") return c;
      const ov = c.slug && casesMap[c.slug];
      if (!ov) return c;
      const next = Object.assign({}, c);
      if (ov.category !== undefined) next.category = ov.category;
      if (Array.isArray(ov.tags)) next.tags = ov.tags.slice();
      if (Array.isArray(ov.industry)) next.industry = ov.industry.slice();
      if (ov.headline !== undefined) next.headline = ov.headline;
      if (Array.isArray(ov.overview)) next.overview = ov.overview.slice();
      if (Array.isArray(ov.challenge)) next.challenge = ov.challenge.slice();
      if (ov.conceptHeading !== undefined)
        next.conceptHeading = ov.conceptHeading;
      if (Array.isArray(ov.concept)) next.concept = ov.concept.slice();
      if (ov.conceptCaption !== undefined)
        next.conceptCaption = ov.conceptCaption;
      if (ov.review && typeof ov.review === "object") {
        next.review = Object.assign({}, c.review || {}, {
          label:
            ov.review.label !== undefined
              ? ov.review.label
              : c.review && c.review.label,
          quote:
            ov.review.quote !== undefined
              ? ov.review.quote
              : c.review && c.review.quote,
          author:
            ov.review.author !== undefined
              ? ov.review.author
              : c.review && c.review.author,
          role:
            ov.review.role !== undefined
              ? ov.review.role
              : c.review && c.review.role
        });
      }
      return next;
    });

    const baseExpertise = Array.isArray(cfg.expertise) ? cfg.expertise : [];
    const expMap = idLocale.expertiseByNumber || {};
    const resolvedExpertise = baseExpertise.map(function (item) {
      if (!item || typeof item !== "object") return item;
      const ov = item.number && expMap[item.number];
      if (!ov) return Object.assign({}, item);
      return Object.assign({}, item, {
        title: ov.title !== undefined ? ov.title : item.title,
        description:
          ov.description !== undefined ? ov.description : item.description
      });
    });

    const baseHomeLab = cfg.homeLab || {};
    const idHomeLab = idLocale.homeLab || {};
    const resolvedHomeLab = Object.assign({}, baseHomeLab, {
      label:
        idHomeLab.label !== undefined ? idHomeLab.label : baseHomeLab.label,
      headingLines: Array.isArray(idHomeLab.headingLines)
        ? idHomeLab.headingLines.slice()
        : Array.isArray(baseHomeLab.headingLines)
          ? baseHomeLab.headingLines.slice()
          : [],
      body: idHomeLab.body !== undefined ? idHomeLab.body : baseHomeLab.body,
      ctaLabel:
        idHomeLab.ctaLabel !== undefined
          ? idHomeLab.ctaLabel
          : baseHomeLab.ctaLabel
    });

    const baseLab = Array.isArray(cfg.lab) ? cfg.lab : [];
    const labMap = idLocale.labById || {};
    const resolvedLab = baseLab.map(function (item) {
      if (!item || typeof item !== "object") return item;
      const key = item.id || item.slot;
      const ov = key && labMap[key];
      if (!ov) return Object.assign({}, item);
      return Object.assign({}, item, {
        title: ov.title !== undefined ? ov.title : item.title,
        tag: ov.tag !== undefined ? ov.tag : item.tag,
        caption: ov.caption !== undefined ? ov.caption : item.caption
      });
    });

    const baseContact = cfg.contact || cfg.contactOptions || {};
    const idContact = idLocale.contact || {};
    const resolvedContact = Object.assign({}, baseContact, idContact);
    if (Array.isArray(idContact.disciplines)) {
      resolvedContact.disciplines = idContact.disciplines.slice();
    } else if (Array.isArray(baseContact.disciplines)) {
      resolvedContact.disciplines = baseContact.disciplines.slice();
    }

    return {
      ...cfg,
      brand: resolvedBrand,
      preloader: resolvedPreloader,
      hero: resolvedHero,
      vision: resolvedVision,
      cases: resolvedCases,
      projects: resolvedCases,
      expertise: resolvedExpertise,
      homeLab: resolvedHomeLab,
      lab: resolvedLab,
      contact: resolvedContact,
      contactOptions: resolvedContact,
      ui: ID_UI
    };
  }

  function getLoftStrings(lang) {
    const target = lang === undefined ? currentLang : normalizeLang(lang);
    return target === "id" ? LOFT_ID : LOFT_EN;
  }

  function notifySubscribers() {
    const snapshot = subscribers.slice();
    for (let i = 0; i < snapshot.length; i++) {
      try {
        snapshot[i](currentLang);
      } catch (_subErr) {}
    }
  }

  function mergePlainObject(target, src) {
    if (!target || !src || typeof src !== "object") return target;
    const keys = Object.keys(src);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      const v = src[k];
      if (v === undefined) continue;
      if (Array.isArray(v)) {
        target[k] = v.slice();
      } else if (
        v &&
        typeof v === "object" &&
        target[k] &&
        typeof target[k] === "object" &&
        !Array.isArray(target[k])
      ) {
        mergePlainObject(target[k], v);
      } else {
        target[k] = v;
      }
    }
    return target;
  }

  function applyCmsPatch(patch) {
    if (!patch || typeof patch !== "object") return false;
    const baseCfg =
      typeof window !== "undefined" ? window.TITIK_GUGAT_PORTFOLIO : null;
    const p = patch.portfolioPatch || patch;

    if (baseCfg && p && typeof p === "object") {
      if (p.brand) {
        baseCfg.brand = rewriteAssetStringsInPlace(
          Object.assign({}, baseCfg.brand || {}, p.brand)
        );
      }
      if (p.preloader) {
        baseCfg.preloader = Object.assign({}, baseCfg.preloader || {}, p.preloader);
      }
      if (p.hero) {
        baseCfg.hero = rewriteAssetStringsInPlace(
          Object.assign({}, baseCfg.hero || {}, p.hero)
        );
      }
      if (p.vision) {
        baseCfg.vision = rewriteAssetStringsInPlace(
          Object.assign({}, baseCfg.vision || {}, p.vision)
        );
      }
      if (Array.isArray(p.cases)) {
        const nextCases = rewriteAssetStringsInPlace(p.cases.slice());
        if (Array.isArray(baseCfg.cases)) {
          baseCfg.cases.splice(0, baseCfg.cases.length, ...nextCases);
          baseCfg.projects = baseCfg.cases;
        } else {
          baseCfg.cases = nextCases;
          baseCfg.projects = nextCases;
        }
      }
      if (Array.isArray(p.expertise)) {
        baseCfg.expertise = rewriteAssetStringsInPlace(p.expertise.slice());
      }
      if (p.homeLab) {
        baseCfg.homeLab = rewriteAssetStringsInPlace(
          Object.assign({}, baseCfg.homeLab || {}, p.homeLab)
        );
      }
      if (Array.isArray(p.lab)) {
        baseCfg.lab = rewriteAssetStringsInPlace(p.lab.slice());
      }
      if (p.contact) {
        const nextContact = Object.assign({}, baseCfg.contact || {}, p.contact);
        baseCfg.contact = nextContact;
        baseCfg.contactOptions = nextContact;
      }
      if (p.idLocale) {
        baseCfg.locales = baseCfg.locales || {};
        baseCfg.locales.id = mergePlainObject(
          Object.assign({}, baseCfg.locales.id || {}),
          p.idLocale
        );
      }
    }

    if (patch.loftEnPatch) mergePlainObject(LOFT_EN, patch.loftEnPatch);
    if (patch.loftIdPatch) mergePlainObject(LOFT_ID, patch.loftIdPatch);
    notifySubscribers();
    return true;
  }

  if (typeof window !== "undefined") {
    rewriteAssetStringsInPlace(window.TITIK_GUGAT_PORTFOLIO);
    window.TITIK_GUGAT_I18N = {
      normalizeLang: normalizeLang,
      getLang: getLang,
      setLang: setLang,
      toggleLang: toggleLang,
      subscribe: subscribe,
      notifySubscribers: notifySubscribers,
      applyCmsPatch: applyCmsPatch,
      resolvePortfolio: resolvePortfolio,
      getLoftStrings: getLoftStrings
    };
  }
})();
