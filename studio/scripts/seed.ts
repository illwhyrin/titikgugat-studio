/**
 * Titik Gugat - Idempotent Bilingual Sanity Content & Media Seeder
 * ================================================================
 * Run via: npm --prefix titikgugat-stateform-studio run cms:seed
 * Uses active Sanity CLI user credentials (--with-user-token).
 * Uploads studio WebP plates and MP4 cinema loops (deduplicated by SHA-1 hash) and seeds:
 *   - siteSettings singleton
 *   - homePage singleton
 *   - 5 caseStudy documents (with LexoRank orderRank)
 *   - 6 expertiseItem documents (with LexoRank orderRank)
 *   - 10 labItem documents (with LexoRank orderRank)
 */
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import {fileURLToPath} from 'node:url'
import {getCliClient} from 'sanity/cli'
import {LexoRank} from 'lexorank'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const STUDIO_ROOT = path.resolve(__dirname, '..')
const REPO_ROOT = path.resolve(STUDIO_ROOT, '..')
const CONFIG_PATH = path.join(REPO_ROOT, 'public', 'portfolio-config.js')
const MEDIA_DIR = path.join(REPO_ROOT, 'public', 'media')

interface ImageAssetRef {
  _type: 'image'
  asset: {_type: 'reference'; _ref: string}
  hotspot?: {
    _type: 'sanity.imageHotspot'
    x: number
    y: number
    width: number
    height: number
  }
}

interface FileAssetRef {
  _type: 'file'
  asset: {_type: 'reference'; _ref: string}
}

const IMAGE_MIME: Record<string, string> = {
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.avif': 'image/avif',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
}

const VIDEO_MIME: Record<string, string> = {
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
}

function isVideoPath(val: string): boolean {
  return /\.(mp4|webm|mov)([?#].*)?$/i.test(val.trim())
}

function isLocalMediaRef(val: string): boolean {
  const trimmed = val.trim()
  if (!trimmed) return false
  if (/^\.?\/media\//i.test(trimmed) || /^media\//i.test(trimmed)) return true
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed)) return false
  return fs.existsSync(path.join(MEDIA_DIR, path.basename(trimmed)))
}

function parseHotspot(objectPosition?: string): ImageAssetRef['hotspot'] | undefined {
  if (!objectPosition) return undefined
  const parts = String(objectPosition).trim().split(/\s+/)
  if (parts.length < 2) return undefined
  const px = parseFloat(parts[0])
  const py = parseFloat(parts[1])
  if (Number.isNaN(px) || Number.isNaN(py)) return undefined
  const x = Math.max(0, Math.min(1, px / 100))
  const y = Math.max(0, Math.min(1, py / 100))
  return {
    _type: 'sanity.imageHotspot',
    x: Number(x.toFixed(4)),
    y: Number(y.toFixed(4)),
    width: 0.5,
    height: 0.5,
  }
}

function generateRanks(count: number): string[] {
  const ranks: string[] = []
  let current = LexoRank.middle()
  for (let i = 0; i < count; i++) {
    ranks.push(current.toString())
    current = current.genNext()
  }
  return ranks
}

function loadLegacySeed(): {
  portfolio: Record<string, any>
  loftEn: Record<string, any>
  loftId: Record<string, any>
} {
  const code = fs.readFileSync(CONFIG_PATH, 'utf8')
  const sandbox: Record<string, any> = {
    window: {},
    URL,
    URLSearchParams,
    console,
  }
  vm.runInNewContext(code, sandbox)
  const portfolio = sandbox.window.TITIK_GUGAT_PORTFOLIO
  const i18n = sandbox.window.TITIK_GUGAT_I18N
  if (!portfolio || !i18n) {
    throw new Error(`Failed to evaluate seed config at ${CONFIG_PATH}`)
  }
  return {
    portfolio,
    loftEn: i18n.getLoftStrings('en'),
    loftId: i18n.getLoftStrings('id'),
  }
}

async function main() {
  const client = getCliClient({apiVersion: '2025-02-19'})
  const {portfolio, loftEn, loftId} = loadLegacySeed()
  const idLoc = portfolio.locales?.id || {}

  console.log('Uploading studio WebP and MP4 assets (deduplicated by SHA-1)...')
  const assetCache = new Map<string, string>()

  function resolveMediaFile(mediaPath: string): string {
    const cleanRel = mediaPath.trim().replace(/^\.?\//, '').replace(/^media\//, '')
    return path.join(MEDIA_DIR, path.basename(cleanRel))
  }

  async function ensureImage(mediaPath?: string, objectPosition?: string): Promise<ImageAssetRef | undefined> {
    if (!mediaPath || typeof mediaPath !== 'string') return undefined
    const absPath = resolveMediaFile(mediaPath)
    if (!fs.existsSync(absPath)) {
      throw new Error(`Seed image missing on disk: ${absPath}`)
    }
    const filename = path.basename(absPath)
    const cacheKey = `image:${filename}`
    let assetId = assetCache.get(cacheKey)
    if (!assetId) {
      const buf = fs.readFileSync(absPath)
      const sha1 = crypto.createHash('sha1').update(buf).digest('hex')
      const existingId = await client.fetch<string | null>(
        `*[_type == "sanity.imageAsset" && sha1hash == $sha1][0]._id`,
        {sha1},
      )
      if (existingId) {
        assetId = existingId
        console.log(`  [REUSE] ${filename} -> ${assetId}`)
      } else {
        const ext = path.extname(filename).toLowerCase()
        const contentType = IMAGE_MIME[ext] || 'image/webp'
        const uploaded = await client.assets.upload('image', buf, {
          filename,
          contentType,
        })
        assetId = uploaded._id
        console.log(`  [UPLOAD] ${filename} -> ${assetId}`)
      }
      assetCache.set(cacheKey, assetId)
    }

    const hotspot = parseHotspot(objectPosition)
    return {
      _type: 'image',
      asset: {_type: 'reference', _ref: assetId},
      ...(hotspot ? {hotspot} : {}),
    }
  }

  async function ensureVideo(mediaPath?: string): Promise<FileAssetRef | undefined> {
    if (!mediaPath || typeof mediaPath !== 'string') return undefined
    const absPath = resolveMediaFile(mediaPath)
    if (!fs.existsSync(absPath)) {
      throw new Error(`Seed video missing on disk: ${absPath}`)
    }
    const filename = path.basename(absPath)
    const ext = path.extname(filename).toLowerCase()
    const contentType = VIDEO_MIME[ext]
    if (!contentType) {
      throw new Error(`Unsupported seed video extension for ${filename}: ${ext}`)
    }

    const cacheKey = `file:${filename}`
    let assetId = assetCache.get(cacheKey)
    if (!assetId) {
      const buf = fs.readFileSync(absPath)
      const sha1 = crypto.createHash('sha1').update(buf).digest('hex')
      const existingId = await client.fetch<string | null>(
        `*[_type == "sanity.fileAsset" && sha1hash == $sha1][0]._id`,
        {sha1},
      )
      if (existingId) {
        assetId = existingId
        console.log(`  [REUSE] ${filename} -> ${assetId}`)
      } else {
        const uploaded = await client.assets.upload('file', buf, {
          filename,
          contentType,
        })
        assetId = uploaded._id
        console.log(`  [UPLOAD] ${filename} -> ${assetId}`)
      }
      assetCache.set(cacheKey, assetId)
    }

    return {
      _type: 'file',
      asset: {_type: 'reference', _ref: assetId},
    }
  }

  async function resolveVideoFields(
    val: unknown,
    fileFieldName: string,
    urlFieldName: string,
  ): Promise<Record<string, any>> {
    if (typeof val !== 'string') return {}
    const trimmed = val.trim()
    if (!trimmed) return {}
    if (isLocalMediaRef(trimmed)) {
      const fileRef = await ensureVideo(trimmed)
      return fileRef ? {[fileFieldName]: fileRef} : {}
    }
    if (/^https?:\/\//i.test(trimmed)) {
      return {[urlFieldName]: trimmed}
    }
    return {}
  }

  function buildCaptionLocale(entry: any): Record<string, any> | undefined {
    if (!entry || typeof entry !== 'object') return undefined
    if (entry.caption && typeof entry.caption === 'object') {
      const en = String(entry.caption.en || '').trim()
      const id = String(entry.caption.id || '').trim()
      if (!en && !id) return undefined
      return {_type: 'localeString', en, id}
    }
    const en = String(entry.captionEn ?? (typeof entry.caption === 'string' ? entry.caption : '') ?? '').trim()
    const id = String(entry.captionId || '').trim()
    if (!en && !id) return undefined
    return {_type: 'localeString', en, id}
  }

  async function buildGalleryItems(list: any[], prefix: string): Promise<Array<Record<string, any>>> {
    const items: Array<Record<string, any>> = []
    for (let idx = 0; idx < list.length; idx++) {
      const entry = list[idx]
      const key = `${prefix}-${idx}`
      if (typeof entry === 'string') {
        if (isVideoPath(entry)) {
          const videoFields = await resolveVideoFields(entry, 'videoFile', 'videoUrl')
          if (Object.keys(videoFields).length > 0) {
            items.push({_key: key, _type: 'videoPlate', ...videoFields})
          }
        } else {
          const img = await ensureImage(entry)
          if (img) {
            items.push({_key: key, ...img})
          }
        }
        continue
      }
      if (entry && typeof entry === 'object') {
        const rawVideo =
          entry.videoUrl ||
          (typeof entry.src === 'string' && isVideoPath(entry.src) ? entry.src : undefined)
        const posterPath =
          entry.poster ||
          (typeof entry.src === 'string' && !isVideoPath(entry.src) ? entry.src : undefined)
        const poster = posterPath ? await ensureImage(posterPath, entry.objectPosition) : undefined
        const caption = buildCaptionLocale(entry)
        if (rawVideo) {
          const videoFields = await resolveVideoFields(rawVideo, 'videoFile', 'videoUrl')
          if (Object.keys(videoFields).length > 0) {
            items.push({
              _key: key,
              _type: 'videoPlate',
              ...videoFields,
              ...(poster ? {poster} : {}),
              ...(caption ? {caption} : {}),
            })
            continue
          }
        }
        if (poster) {
          items.push({_key: key, ...poster})
        }
      }
    }
    return items
  }

  /* 1. Seed Case Studies (5 docs) */
  const casesList = Array.isArray(portfolio.cases) ? portfolio.cases : []
  const caseRanks = generateRanks(casesList.length)
  console.log(`\nSeeding ${casesList.length} caseStudy documents...`)

  for (let i = 0; i < casesList.length; i++) {
    const c = casesList[i]
    const cid = idLoc.casesBySlug?.[c.slug] || {}
    const docId = `case-${c.slug}`

    const cardImage = await ensureImage(c.cardMedia)
    const cardVideoFields = await resolveVideoFields(c.cardVideo, 'cardVideoFile', 'cardVideoUrl')
    const heroImage =
      c.heroMedia && c.heroMedia !== c.cardMedia
        ? await ensureImage(c.heroMedia)
        : await ensureImage(c.heroMedia || c.cardMedia)
    const heroVideoFields = await resolveVideoFields(c.heroVideo, 'heroVideoFile', 'heroVideoUrl')
    const wideImage = c.wideImage ? await ensureImage(c.wideImage) : undefined
    const wideVideoFields = await resolveVideoFields(c.wideVideo, 'wideVideoFile', 'wideVideoUrl')
    const images1 = await buildGalleryItems(Array.isArray(c.images1) ? c.images1 : [], 'img1')
    const images2 = await buildGalleryItems(Array.isArray(c.images2) ? c.images2 : [], 'img2')
    const reviewAvatar = await ensureImage(c.review?.avatar, '50% 25%')

    const doc = {
      _id: docId,
      _type: 'caseStudy',
      orderRank: caseRanks[i],
      title: c.title,
      slug: {_type: 'slug', current: c.slug},
      year: String(c.year || '2026'),
      featured: c.featured !== false,
      category: {
        _type: 'localeString',
        en: c.category || '',
        id: cid.category || '',
      },
      tags: {
        _type: 'localeTagArray',
        en: c.tags || [],
        id: cid.tags || [],
      },
      industry: {
        _type: 'localeTagArray',
        en: c.industry || [],
        id: cid.industry || [],
      },
      ...(cardImage ? {cardImage} : {}),
      ...cardVideoFields,
      ...(heroImage ? {heroImage} : {}),
      ...heroVideoFields,
      images1,
      ...(wideImage ? {wideImage} : {}),
      ...wideVideoFields,
      images2,
      headline: {
        _type: 'localeText',
        en: c.headline || '',
        id: cid.headline || '',
      },
      overview: {
        _type: 'localeStringArray',
        en: c.overview || [],
        id: cid.overview || [],
      },
      challenge: {
        _type: 'localeStringArray',
        en: c.challenge || [],
        id: cid.challenge || [],
      },
      conceptHeading: {
        _type: 'localeString',
        en: c.conceptHeading || '',
        id: cid.conceptHeading || '',
      },
      concept: {
        _type: 'localeStringArray',
        en: c.concept || [],
        id: cid.concept || [],
      },
      conceptCaption: {
        _type: 'localeText',
        en: c.conceptCaption || '',
        id: cid.conceptCaption || '',
      },
      review: {
        label: {
          _type: 'localeString',
          en: c.review?.label || "Director's Note",
          id: cid.review?.label || 'Catatan Sutradara',
        },
        quote: {
          _type: 'localeText',
          en: c.review?.quote || '',
          id: cid.review?.quote || '',
        },
        author: c.review?.author || 'Titik Gugat',
        role: {
          _type: 'localeString',
          en: c.review?.role || '',
          id: cid.review?.role || '',
        },
        ...(reviewAvatar ? {avatar: reviewAvatar} : {}),
      },
    }

    await client.createOrReplace(doc)
    console.log(`  [UPSERT] ${docId} (${c.title})`)
  }

  /* 2. Seed Expertise Items (6 docs) */
  const expList = Array.isArray(portfolio.expertise) ? portfolio.expertise : []
  const expRanks = generateRanks(expList.length)
  console.log(`\nSeeding ${expList.length} expertiseItem documents...`)

  for (let i = 0; i < expList.length; i++) {
    const ex = expList[i]
    const eid = idLoc.expertiseByNumber?.[ex.number] || {}
    const cleanNum = String(ex.number || `0${i + 1}`).replace(/[^0-9]/g, '') || String(i + 1).padStart(2, '0')
    const docId = `expertise-${cleanNum}`
    const preview = await ensureImage(ex.preview)
    const previewVideoFields = await resolveVideoFields(ex.previewVideo, 'previewVideoFile', 'previewVideoUrl')

    await client.createOrReplace({
      _id: docId,
      _type: 'expertiseItem',
      orderRank: expRanks[i],
      number: ex.number,
      title: {
        _type: 'localeString',
        en: ex.title || '',
        id: eid.title || '',
      },
      description: {
        _type: 'localeText',
        en: ex.description || '',
        id: eid.description || '',
      },
      ...(preview ? {preview} : {}),
      ...previewVideoFields,
    })
    console.log(`  [UPSERT] ${docId} (${ex.number} ${ex.title})`)
  }

  /* 3. Seed Lab Archive (10 docs) */
  const labList = Array.isArray(portfolio.lab) ? portfolio.lab : []
  const labRanks = generateRanks(labList.length)
  console.log(`\nSeeding ${labList.length} labItem documents...`)

  for (let i = 0; i < labList.length; i++) {
    const lb = labList[i]
    const lid = idLoc.labById?.[lb.id] || {}
    const docId = `lab-${lb.id || `image-${i + 1}`}`
    const image = await ensureImage(lb.src)
    const labVideoFields = await resolveVideoFields(lb.videoUrl, 'videoFile', 'videoUrl')

    await client.createOrReplace({
      _id: docId,
      _type: 'labItem',
      orderRank: labRanks[i],
      slotId: lb.id || `image-${i + 1}`,
      size: lb.size === 'big' ? 'big' : 'cell',
      year: String(lb.year || '2026'),
      title: {
        _type: 'localeString',
        en: lb.title || '',
        id: lid.title || '',
      },
      tag: {
        _type: 'localeString',
        en: lb.tag || '',
        id: lid.tag || '',
      },
      caption: {
        _type: 'localeText',
        en: lb.caption || '',
        id: lid.caption || '',
      },
      ...(image ? {image} : {}),
      ...labVideoFields,
    })
    console.log(`  [UPSERT] ${docId} (${lb.title})`)
  }

  /* 4. Seed Home Page Singleton */
  console.log('\nSeeding homePage singleton...')
  const hero = portfolio.hero || {}
  const idHero = idLoc.hero || {}
  const idSlides = idLoc.heroSlidesById || {}
  const vision = portfolio.vision || {}
  const idVision = idLoc.vision || {}
  const homeLab = portfolio.homeLab || {}
  const idHomeLab = idLoc.homeLab || {}

  const heroSlides = await Promise.all(
    (hero.slides || []).map(async (sl: any, idx: number) => {
      const slIdCopy = idSlides[sl.id] || {}
      const image = await ensureImage(sl.src, sl.objectPosition)
      const slideVideoFields = await resolveVideoFields(sl.videoUrl, 'videoFile', 'videoUrl')
      return {
        _key: sl.id || `slide-${idx + 1}`,
        slideId: sl.id || `slide-${String(idx + 1).padStart(2, '0')}`,
        title: {
          _type: 'localeString',
          en: sl.title || '',
          id: slIdCopy.title || sl.title || '',
        },
        discipline: {
          _type: 'localeString',
          en: sl.discipline || '',
          id: slIdCopy.discipline || '',
        },
        ...(sl.slug ? {caseStudy: {_type: 'reference', _ref: `case-${sl.slug}`}} : {}),
        ...(image ? {image} : {}),
        ...slideVideoFields,
      }
    }),
  )

  const visionAvatar = await ensureImage(vision.avatar, '50% 25%')
  const homeLabRingImages = (
    await Promise.all(
      (homeLab.ringImages || []).map(async (src: string, idx: number) => {
        const img = await ensureImage(src)
        return img ? {_key: `ring-${idx}`, ...img} : null
      }),
    )
  ).filter((x): x is {_key: string} & ImageAssetRef => x !== null)

  await client.createOrReplace({
    _id: 'homePage',
    _type: 'homePage',
    heroHeadlineLines: {
      _type: 'localeTagArray',
      en: hero.headlineLines || [],
      id: idHero.headlineLines || [],
    },
    heroLead: {
      _type: 'localeText',
      en: hero.lead || '',
      id: idHero.lead || '',
    },
    heroCtaLabel: {
      _type: 'localeString',
      en: hero.ctaLabel || 'Get in touch',
      id: idHero.ctaLabel || 'Hubungi kami',
    },
    cornerTags: {
      row1: {
        _type: 'localeString',
        en: hero.cornerTags?.row1 || 'MOTION DESIGN',
        id: idHero.cornerTags?.row1 || 'DESAIN GERAK',
      },
      row2: {
        _type: 'localeString',
        en: hero.cornerTags?.row2 || 'STAGE VISUAL',
        id: idHero.cornerTags?.row2 || 'VISUAL PANGGUNG',
      },
      row3Left: {
        _type: 'localeString',
        en: hero.cornerTags?.row3Left || '3D',
        id: idHero.cornerTags?.row3Left || '3D',
      },
      row3Right: {
        _type: 'localeString',
        en: hero.cornerTags?.row3Right || 'CGI',
        id: idHero.cornerTags?.row3Right || 'SINEMA',
      },
    },
    heroSlides,
    visionQuote: {
      _type: 'localeText',
      en: vision.quote || '',
      id: idVision.quote || '',
    },
    visionAuthor: vision.author || 'Titik Gugat',
    visionRole: {
      _type: 'localeString',
      en: vision.role || '',
      id: idVision.role || '',
    },
    visionAvatar,
    visionWarpStatement: {
      _type: 'localeText',
      en: vision.warpStatement || '',
      id: idVision.warpStatement || '',
    },
    homeLabLabel: {
      _type: 'localeString',
      en: homeLab.label || 'THE LAB',
      id: idHomeLab.label || 'RUANG EKSPERIMEN',
    },
    homeLabHeadingLines: {
      _type: 'localeTagArray',
      en: homeLab.headingLines || [],
      id: idHomeLab.headingLines || [],
    },
    homeLabBody: {
      _type: 'localeText',
      en: homeLab.body || '',
      id: idHomeLab.body || '',
    },
    homeLabCtaLabel: {
      _type: 'localeString',
      en: homeLab.ctaLabel || 'Enter the lab',
      id: idHomeLab.ctaLabel || 'Masuk ruang eksperimen',
    },
    homeLabRingImages,
  })
  console.log('  [UPSERT] homePage')

  /* 5. Seed Site Settings Singleton */
  console.log('\nSeeding siteSettings singleton...')
  const brand = portfolio.brand || {}
  const pre = portfolio.preloader || {}
  const contact = portfolio.contact || {}
  const idContact = idLoc.contact || {}

  await client.createOrReplace({
    _id: 'siteSettings',
    _type: 'siteSettings',
    name: brand.name || 'Titik Gugat',
    domain: brand.domain || 'titikgugat.my.id',
    email: brand.email || 'hello@titikgugat.my.id',
    foundedYear: String(brand.foundedYear || '2026'),
    creditText: {
      _type: 'localeString',
      en: brand.creditText || '©2026 Titik Gugat. All Rights Reserved.',
      id: idLoc.brand?.creditText || '©2026 Titik Gugat. Hak Cipta Dilindungi.',
    },
    socials: (brand.socials || []).map((s: any, idx: number) => ({
      _key: `social-${idx}`,
      label: s.label,
      href: s.href,
    })),
    preloaderWords: {
      _type: 'localeTagArray',
      en: pre.words || [],
      id: idLoc.preloader?.words || [],
    },
    preloaderDurationMs: pre.durationMs || 1050,
    contactHeading: {
      _type: 'localeText',
      en: contact.heading || '',
      id: idContact.heading || '',
    },
    contactLead: {
      _type: 'localeText',
      en: contact.lead || '',
      id: idContact.lead || '',
    },
    emailLabel: {
      _type: 'localeString',
      en: contact.emailLabel || 'DIRECT EMAIL',
      id: idContact.emailLabel || 'SUREL LANGSUNG',
    },
    availabilityLabel: {
      _type: 'localeString',
      en: contact.availabilityLabel || 'AVAILABILITY',
      id: idContact.availabilityLabel || 'KETERSEDIAAN',
    },
    availability: {
      _type: 'localeText',
      en: contact.availability || '',
      id: idContact.availability || '',
    },
    locationLabel: {
      _type: 'localeString',
      en: contact.locationLabel || 'STUDIO BASE',
      id: idContact.locationLabel || 'BASIS STUDIO',
    },
    location: {
      _type: 'localeString',
      en: contact.location || '',
      id: idContact.location || '',
    },
    responseNote: {
      _type: 'localeString',
      en: contact.responseNote || '',
      id: idContact.responseNote || '',
    },
    disciplines: {
      _type: 'localeTagArray',
      en: contact.disciplines || [],
      id: idContact.disciplines || [],
    },
    loftCity: {
      _type: 'localeString',
      en: loftEn.city || 'Jakarta',
      id: loftId.city || 'Jakarta',
    },
    loftMenuHeadline: {
      _type: 'localeString',
      en: loftEn.menuHeadline || 'Interactive 3D',
      id: loftId.menuHeadline || '3D Interaktif',
    },
    loftMenuBody: {
      _type: 'localeText',
      en: loftEn.menuBody || '',
      id: loftId.menuBody || '',
    },
    loftWalkRoom: {
      _type: 'localeString',
      en: loftEn.walkRoom || 'Walk the Room',
      id: loftId.walkRoom || 'Masuk ke Ruangan',
    },
    loftResumeRoom: {
      _type: 'localeString',
      en: loftEn.resumeRoom || 'Resume Room',
      id: loftId.resumeRoom || 'Lanjutkan Jelajah',
    },
    loftOpenPortfolio: {
      _type: 'localeString',
      en: loftEn.openPortfolio || 'Open Portfolio',
      id: loftId.openPortfolio || 'Buka Portofolio',
    },
    loftPhoneBadge: {
      _type: 'localeString',
      en: loftEn.phoneBadge || 'Titik Gugat · Direct Line',
      id: loftId.phoneBadge || 'Titik Gugat · Jalur Langsung',
    },
    loftPhoneTitle: {
      _type: 'localeString',
      en: loftEn.phoneTitle || 'Get in Touch',
      id: loftId.phoneTitle || 'Hubungi Kami',
    },
    loftPhoneSub: {
      _type: 'localeText',
      en: loftEn.phoneSub || '',
      id: loftId.phoneSub || '',
    },
    loftPhoneClose: {
      _type: 'localeString',
      en: loftEn.phoneClose || 'Hang Up',
      id: loftId.phoneClose || 'Tutup Telepon',
    },
  })
  console.log('  [UPSERT] siteSettings')
  console.log('\nSANITY SEED COMPLETED SUCCESSFULLY.')
}

main().catch((err) => {
  console.error('Sanity seed failed:', err)
  process.exit(1)
})
