/**
 * Titik Gugat - Brand Logo & Per-Glyph Atlas Generator
 * Zero-dependency Node script using node:zlib PNG codec + FFmpeg WebP encoding.
 */
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import zlib from "node:zlib";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");
const MEDIA_DIR = path.join(ROOT, "public", "media");

const WORDMARK_SRC =
  process.env.TG_WORDMARK_SRC ||
  "C:\\Users\\CREATIVE MEP\\.gemini\\antigravity\\brain\\d201d17c-e60b-4f97-b544-348efa352b1f\\.user_uploaded\\media_1795683750956_3e910c98.png";

const MARK_SRC =
  process.env.TG_MARK_SRC ||
  "C:\\Users\\CREATIVE MEP\\.gemini\\antigravity\\brain\\d201d17c-e60b-4f97-b544-348efa352b1f\\.user_uploaded\\media_1795683828594_754bbea7.png";

/* ============================================================================
 * Minimal RGBA PNG Decoder & Encoder (8-bit RGBA, colorType 6)
 * ============================================================================ */

function readPngRgba(filePath) {
  const buf = fs.readFileSync(filePath);
  if (buf.subarray(0, 8).toString("hex") !== "89504e470d0a1a0a") {
    throw new Error(`Not a valid PNG: ${filePath}`);
  }
  const w = buf.readUInt32BE(16);
  const h = buf.readUInt32BE(20);
  const bitDepth = buf[24];
  const colorType = buf[25];
  if (bitDepth !== 8 || colorType !== 6) {
    throw new Error(`Expected 8-bit RGBA PNG, got depth=${bitDepth}, colorType=${colorType}`);
  }
  let pos = 8;
  const idats = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.toString("ascii", pos + 4, pos + 8);
    if (type === "IDAT") idats.push(buf.subarray(pos + 8, pos + 8 + len));
    pos += 12 + len;
  }
  const raw = zlib.inflateSync(Buffer.concat(idats));
  const stride = w * 4;
  const px = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) {
    const filter = raw[y * (stride + 1)];
    const rowIn = y * (stride + 1) + 1;
    const rowOut = y * stride;
    for (let x = 0; x < stride; x++) {
      const a = x >= 4 ? px[rowOut + x - 4] : 0;
      const b = y > 0 ? px[rowOut - stride + x] : 0;
      const c = x >= 4 && y > 0 ? px[rowOut - stride + x - 4] : 0;
      let v = raw[rowIn + x];
      if (filter === 1) v = (v + a) & 255;
      else if (filter === 2) v = (v + b) & 255;
      else if (filter === 3) v = (v + ((a + b) >> 1)) & 255;
      else if (filter === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a);
        const pb = Math.abs(p - b);
        const pc = Math.abs(p - c);
        const pr = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
        v = (v + pr) & 255;
      }
      px[rowOut + x] = v;
    }
  }
  return { w, h, px };
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([len, crcInput, crcBuf]);
}

function writePngRgba(filePath, w, h, px) {
  const stride = w * 4;
  const raw = Buffer.alloc(h * (stride + 1));
  for (let y = 0; y < h; y++) {
    const rowOut = y * (stride + 1);
    raw[rowOut] = 0; // filter 0 (None)
    px.copy(raw, rowOut + 1, y * stride, (y + 1) * stride);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const compressed = zlib.deflateSync(raw, { level: 6 });
  const png = Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", compressed),
    pngChunk("IEND", Buffer.alloc(0))
  ]);
  fs.writeFileSync(filePath, png);
}

/* ============================================================================
 * Pixel Cleanup & Crop Helpers
 * ============================================================================ */

function cleanAlphaDust(img, alphaThreshold = 10) {
  const { w, h, px } = img;
  let edgeSample = null;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const a = px[i + 3];
      if (a <= alphaThreshold) {
        px[i] = 0;
        px[i + 1] = 0;
        px[i + 2] = 0;
        px[i + 3] = 0;
      } else {
        // De-fringe faint semi-transparent anti-aliased pixels if RGB was premultiplied dark/light
        if (!edgeSample && a > 20 && a < 160) {
          edgeSample = { x, y, r: px[i], g: px[i + 1], b: px[i + 2], a };
        }
      }
    }
  }
  return edgeSample;
}

function getOpaqueBbox(img, alphaMin = 1) {
  const { w, h, px } = img;
  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (px[(y * w + x) * 4 + 3] >= alphaMin) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX || maxY < minY) {
    throw new Error("Image has no opaque pixels");
  }
  return {
    minX,
    minY,
    maxX,
    maxY,
    w: maxX - minX + 1,
    h: maxY - minY + 1
  };
}

function cropRgba(img, box) {
  const out = Buffer.alloc(box.w * box.h * 4);
  for (let y = 0; y < box.h; y++) {
    const srcStart = ((box.minY + y) * img.w + box.minX) * 4;
    img.px.copy(out, y * box.w * 4, srcStart, srcStart + box.w * 4);
  }
  return { w: box.w, h: box.h, px: out };
}

/* ============================================================================
 * Connected-Component Labeling & Per-Glyph Extraction
 * ============================================================================ */

function findComponents(img, coreAlpha = 24) {
  const { w, h, px } = img;
  const labels = new Int32Array(w * h);
  const comps = [];
  let nextLabel = 1;
  const queue = new Int32Array(w * h);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const start = y * w + x;
      if (labels[start] !== 0 || px[start * 4 + 3] <= coreAlpha) continue;
      const lbl = nextLabel++;
      let qHead = 0;
      let qTail = 0;
      queue[qTail++] = start;
      labels[start] = lbl;
      let minX = x;
      let maxX = x;
      let minY = y;
      let maxY = y;
      let count = 0;

      while (qHead < qTail) {
        const cur = queue[qHead++];
        const cx = cur % w;
        const cy = (cur / w) | 0;
        count++;
        if (cx < minX) minX = cx;
        if (cx > maxX) maxX = cx;
        if (cy < minY) minY = cy;
        if (cy > maxY) maxY = cy;

        if (cx + 1 < w) {
          const ni = cur + 1;
          if (labels[ni] === 0 && px[ni * 4 + 3] > coreAlpha) {
            labels[ni] = lbl;
            queue[qTail++] = ni;
          }
        }
        if (cx - 1 >= 0) {
          const ni = cur - 1;
          if (labels[ni] === 0 && px[ni * 4 + 3] > coreAlpha) {
            labels[ni] = lbl;
            queue[qTail++] = ni;
          }
        }
        if (cy + 1 < h) {
          const ni = cur + w;
          if (labels[ni] === 0 && px[ni * 4 + 3] > coreAlpha) {
            labels[ni] = lbl;
            queue[qTail++] = ni;
          }
        }
        if (cy - 1 >= 0) {
          const ni = cur - w;
          if (labels[ni] === 0 && px[ni * 4 + 3] > coreAlpha) {
            labels[ni] = lbl;
            queue[qTail++] = ni;
          }
        }
      }

      if (count >= 40) {
        comps.push({ label: lbl, minX, minY, maxX, maxY, w: maxX - minX + 1, h: maxY - minY + 1, count });
      } else {
        for (let py = minY; py <= maxY; py++) {
          for (let pxX = minX; pxX <= maxX; pxX++) {
            const idx = py * w + pxX;
            if (labels[idx] === lbl) {
              labels[idx] = 0;
              px[idx * 4 + 3] = 0;
            }
          }
        }
      }
    }
  }

  // Assign soft AA edge pixels (1..coreAlpha) to nearest core component label so outlines stay silky smooth
  const frontier = new Int32Array(w * h);
  let fHead = 0;
  let fTail = 0;
  for (let i = 0; i < labels.length; i++) {
    if (labels[i] > 0) frontier[fTail++] = i;
  }
  while (fHead < fTail) {
    const cur = frontier[fHead++];
    const lbl = labels[cur];
    const cx = cur % w;
    const cy = (cur / w) | 0;
    const tryNeighbor = (ni) => {
      if (labels[ni] === 0 && px[ni * 4 + 3] > 0) {
        labels[ni] = lbl;
        frontier[fTail++] = ni;
      }
    };
    if (cx + 1 < w) tryNeighbor(cur + 1);
    if (cx - 1 >= 0) tryNeighbor(cur - 1);
    if (cy + 1 < h) tryNeighbor(cur + w);
    if (cy - 1 >= 0) tryNeighbor(cur - w);
  }

  // Zero out any completely disconnected 1..coreAlpha dust pixels
  for (let i = 0; i < labels.length; i++) {
    if (labels[i] === 0 && px[i * 4 + 3] > 0) {
      px[i * 4] = 0;
      px[i * 4 + 1] = 0;
      px[i * 4 + 2] = 0;
      px[i * 4 + 3] = 0;
    }
  }

  // Refresh tight bounds after AA fringe assignment
  for (const c of comps) {
    c.minX = w;
    c.minY = h;
    c.maxX = -1;
    c.maxY = -1;
  }
  const byLbl = new Map(comps.map((c) => [c.label, c]));
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const c = byLbl.get(labels[y * w + x]);
      if (c) {
        if (x < c.minX) c.minX = x;
        if (x > c.maxX) c.maxX = x;
        if (y < c.minY) c.minY = y;
        if (y > c.maxY) c.maxY = y;
      }
    }
  }
  for (const c of comps) {
    c.w = c.maxX - c.minX + 1;
    c.h = c.maxY - c.minY + 1;
  }

  return { labels, comps };
}

function findMinSeamX(img, labels, compLabel, xFrom, xTo, yFrom, yTo) {
  let bestX = Math.round((xFrom + xTo) / 2);
  let bestCount = Infinity;
  for (let x = xFrom; x <= xTo; x++) {
    let count = 0;
    for (let y = yFrom; y <= yTo; y++) {
      const idx = y * img.w + x;
      if (labels[idx] === compLabel && img.px[idx * 4 + 3] > 20) count++;
    }
    if (count < bestCount) {
      bestCount = count;
      bestX = x;
    }
  }
  return { seamX: bestX, pxCount: bestCount };
}

function buildPerRowSeamMask(img, labels, compLabel, seamFn) {
  // Returns { g7Mask: Uint8Array, a8Mask: Uint8Array } in cropped wordmark coords for mergedUGA
  const { w, h, px } = img;
  const leftMask = new Uint8Array(w * h);
  const rightMask = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    const sx = seamFn(y);
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      if (labels[idx] !== compLabel || px[idx * 4 + 3] === 0) continue;
      if (x <= sx) leftMask[idx] = 1;
      if (x >= sx) rightMask[idx] = 1;
    }
  }
  return { leftMask, rightMask };
}

function buildGlyphFromMask(img, mask) {
  const { w, h, px } = img;
  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      if (mask[idx] && px[idx * 4 + 3] > 0) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX) throw new Error("Empty glyph mask");
  const gw = maxX - minX + 1;
  const gh = maxY - minY + 1;
  const out = Buffer.alloc(gw * gh * 4);
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const idx = y * w + x;
      if (mask[idx] && px[idx * 4 + 3] > 0) {
        const oi = ((y - minY) * gw + (x - minX)) * 4;
        px.copy(out, oi, idx * 4, idx * 4 + 4);
      }
    }
  }
  return { minX, minY, w: gw, h: gh, px: out };
}

function findGAPlanarSeam(img, labels, compLabel, baseX, yStart, yEnd) {
  // Trace empty valley between G7 right edge and A8 left diagonal leg from top to bottom
  const rowSeam = new Int32Array(img.h);
  let lastValid = baseX;
  const pts = [];
  for (let y = yStart; y <= yEnd; y++) {
    // Search +/-18px around baseX for longest zero/low-alpha horizontal gap
    let inGap = false;
    let gapStart = 0;
    let bestLen = 0;
    let bestMid = -1;
    const xLo = Math.max(0, baseX - 20);
    const xHi = Math.min(img.w - 1, baseX + 24);
    for (let x = xLo; x <= xHi; x++) {
      const idx = y * img.w + x;
      const isEmpty = labels[idx] !== compLabel || img.px[idx * 4 + 3] <= 24;
      if (isEmpty && !inGap) {
        inGap = true;
        gapStart = x;
      } else if ((!isEmpty || x === xHi) && inGap) {
        inGap = false;
        const gapEnd = isEmpty ? x : x - 1;
        const len = gapEnd - gapStart + 1;
        // Require opaque pixels on both sides in search band to ignore pure background rows
        const hasLeft = gapStart > xLo;
        const hasRight = !isEmpty;
        if (hasLeft && hasRight && len > bestLen) {
          bestLen = len;
          bestMid = Math.round((gapStart + gapEnd) * 0.5);
        }
      }
    }
    if (bestMid >= 0 && bestLen >= 2) {
      rowSeam[y] = bestMid;
      lastValid = bestMid;
      if (y >= img.h * 0.65) pts.push({ y, x: bestMid });
    } else {
      rowSeam[y] = -1;
    }
  }
  // Linear slope fit across bottom segment of open diagonal channel
  let slope = -0.35;
  let anchor = { y: Math.round((yStart + yEnd) * 0.7), x: lastValid };
  if (pts.length >= 6) {
    const first = pts[Math.floor(pts.length * 0.25)];
    const last = pts[pts.length - 1];
    if (last.y > first.y) {
      slope = Math.max(-0.6, Math.min(0.0, (last.x - first.x) / (last.y - first.y)));
      anchor = last;
    }
  }
  for (let y = 0; y < img.h; y++) {
    if (y < yStart) {
      rowSeam[y] = baseX;
    } else if (rowSeam[y] < 0) {
      rowSeam[y] = Math.round(anchor.x + slope * (y - anchor.y));
    }
  }
  return (y) => rowSeam[Math.max(0, Math.min(img.h - 1, y))];
}

function convertOrangeToGlossyWhite(img) {
  const { w, h, px } = img;
  const hist = new Uint32Array(256);
  let opaqueCount = 0;

  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] > 200) {
      const lum = (0.24 * px[i] + 0.66 * px[i + 1] + 0.1 * px[i + 2]) / 255;
      const bin = Math.max(0, Math.min(255, Math.round(lum * 255)));
      hist[bin]++;
      opaqueCount++;
    }
  }

  let lo = 0.25;
  let hi = 0.72;
  if (opaqueCount > 0) {
    const targetLo = opaqueCount * 0.05;
    const targetHi = opaqueCount * 0.98;
    let cum = 0;
    let foundLo = false;
    for (let b = 0; b < 256; b++) {
      cum += hist[b];
      if (!foundLo && cum >= targetLo) {
        lo = b / 255;
        foundLo = true;
      }
      if (cum >= targetHi) {
        hi = b / 255;
        break;
      }
    }
  }
  const span = Math.max(0.05, hi - lo);

  let sample = null;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const a = px[i + 3];
      if (a <= 10) continue;
      const rawLum = (0.24 * px[i] + 0.66 * px[i + 1] + 0.1 * px[i + 2]) / 255;
      const t = Math.max(0, Math.min(1, (rawLum - lo) / span));
      const s = Math.pow(t, 0.78);
      let v = 168 + s * (255 - 168);
      if (a < 235) {
        v = v + (246 - v) * (1 - a / 235) * 0.65;
      }
      const c = Math.max(0, Math.min(255, Math.round(v)));
      px[i] = c;
      px[i + 1] = c;
      px[i + 2] = c;
      if (!sample && a > 20 && a < 160) {
        sample = { x, y, r: c, g: c, b: c, a };
      }
    }
  }
  return sample;
}

function encodeWebpWithFfmpeg(pngPath, webpPath, scaleArg = null) {
  const args = ["-y", "-i", pngPath];
  if (scaleArg) {
    args.push("-vf", `scale=${scaleArg}:flags=lanczos`);
  }
  args.push("-c:v", "libwebp", "-lossless", "0", "-q:v", "95", "-compression_level", "6", webpPath);
  execFileSync("ffmpeg", args, { stdio: "pipe" });
}

function main() {
  fs.mkdirSync(MEDIA_DIR, { recursive: true });
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "tg-brand-"));

  try {
    // 1. Decode & clean Wordmark + Mark
    const wordmarkRaw = readPngRgba(WORDMARK_SRC);
    const wmEdge = cleanAlphaDust(wordmarkRaw, 10);

    const markRaw = readPngRgba(MARK_SRC);
    const mkEdge = cleanAlphaDust(markRaw, 10);

    // 2. Find clean tight crops & components on wordmark
    const wordBbox = getOpaqueBbox(wordmarkRaw, 1);
    const wordCropped = cropRgba(wordmarkRaw, wordBbox);
    const { labels, comps } = findComponents(wordCropped);

    // Sort components visually: top row vs bottom row
    const midY = wordCropped.h * 0.45;
    const topComps = comps.filter((c) => c.minY + c.h * 0.5 < midY).sort((a, b) => a.minX - b.minX);
    const botComps = comps.filter((c) => c.minY + c.h * 0.5 >= midY).sort((a, b) => a.minX - b.minX);

    if (topComps.length !== 6 || botComps.length !== 3) {
      throw new Error(
        `Unexpected wordmark component layout: top=${topComps.length}, bot=${botComps.length}`
      );
    }

    // Check U6+G7+A8 seam in cropped wordmark coordinates
    const mergedUGA = botComps[1];
    const relOffset = wordBbox.minX;
    const seamUG = findMinSeamX(
      wordCropped,
      labels,
      mergedUGA.label,
      Math.max(mergedUGA.minX + 40, 440 - relOffset),
      Math.min(mergedUGA.maxX - 40, 475 - relOffset),
      mergedUGA.minY,
      mergedUGA.maxY
    );
    const seamGA = findMinSeamX(
      wordCropped,
      labels,
      mergedUGA.label,
      Math.max(mergedUGA.minX + 40, 630 - relOffset),
      Math.min(mergedUGA.maxX - 40, 665 - relOffset),
      mergedUGA.minY,
      mergedUGA.maxY
    );

    const gaSeamFn = findGAPlanarSeam(
      wordCropped,
      labels,
      mergedUGA.label,
      seamGA.seamX,
      mergedUGA.minY,
      mergedUGA.maxY
    );

    convertOrangeToGlossyWhite(wordCropped);
    let whiteWmEdge = null;
    for (let y = 0; y < wordCropped.h && !whiteWmEdge; y++) {
      for (let x = 0; x < wordCropped.w; x++) {
        const i = (y * wordCropped.w + x) * 4;
        const a = wordCropped.px[i + 3];
        if (a > 20 && a < 160) {
          whiteWmEdge = { x, y, r: wordCropped.px[i], g: wordCropped.px[i + 1], b: wordCropped.px[i + 2], a };
          break;
        }
      }
    }

    const buildComp = (lbl, fn) => {
      const mask = new Uint8Array(wordCropped.w * wordCropped.h);
      for (let y = 0; y < wordCropped.h; y++) {
        for (let x = 0; x < wordCropped.w; x++) {
          const idx = y * wordCropped.w + x;
          if (labels[idx] === lbl && (!fn || fn(x, y))) mask[idx] = 1;
        }
      }
      return buildGlyphFromMask(wordCropped, mask);
    };

    const glyphs = [
      { id: "T0", ...buildComp(topComps[0].label) },
      { id: "I1", ...buildComp(topComps[1].label) },
      { id: "T2", ...buildComp(topComps[2].label) },
      { id: "I3", ...buildComp(topComps[3].label) },
      { id: "K4", ...buildComp(topComps[4].label) },
      { id: "DOT", ...buildComp(topComps[5].label) },
      { id: "G5", ...buildComp(botComps[0].label) },
      // 1px overlap guard on shared seams prevents subpixel seams on GPU scaling
      { id: "U6", ...buildComp(mergedUGA.label, (x) => x <= seamUG.seamX) },
      { id: "G7", ...buildComp(mergedUGA.label, (x, y) => x >= seamUG.seamX && x <= gaSeamFn(y)) },
      { id: "A8", ...buildComp(mergedUGA.label, (x, y) => x >= gaSeamFn(y)) },
      { id: "T9", ...buildComp(botComps[2].label) }
    ];

    // Re-export full wordmark after removing any <40px dust islands
    const wmPng = path.join(tmpDir, "logo-wordmark.png");
    const wmWebp = path.join(MEDIA_DIR, "logo-wordmark.webp");
    writePngRgba(wmPng, wordCropped.w, wordCropped.h, wordCropped.px);
    encodeWebpWithFfmpeg(wmPng, wmWebp);

    // 3. Measure inner 3D sphere center BEFORE converting mark to glossy 3D white
    const markBbox = getOpaqueBbox(markRaw, 1);
    const markCropped = cropRgba(markRaw, markBbox);

    // Measure sphere highlight/center inside cropped TG mark (inner middle region x: 0.35..0.60, y: 0.35..0.65)
    let sphereSumX = 0;
    let sphereSumY = 0;
    let sphereWeight = 0;
    for (let y = Math.round(markCropped.h * 0.36); y <= Math.round(markCropped.h * 0.60); y++) {
      for (let x = Math.round(markCropped.w * 0.35); x <= Math.round(markCropped.w * 0.56); x++) {
        const i = (y * markCropped.w + x) * 4;
        const r = markCropped.px[i];
        const g = markCropped.px[i + 1];
        const a = markCropped.px[i + 3];
        if (a > 200) {
          // Brightest inner circular area corresponds to the glossy orange sphere highlight
          const bright = r + g * 1.4;
          if (bright > 440) {
            const w = bright - 440;
            sphereSumX += x * w;
            sphereSumY += y * w;
            sphereWeight += w;
          }
        }
      }
    }
    const markDotCx = sphereWeight > 0 ? Math.round((sphereSumX / sphereWeight) * 10) / 10 : Math.round(markCropped.w * 0.45);
    const markDotCy = sphereWeight > 0 ? Math.round((sphereSumY / sphereWeight) * 10) / 10 : Math.round(markCropped.h * 0.47);

    const whiteMkEdge = convertOrangeToGlossyWhite(markCropped);
    const mkPng = path.join(tmpDir, "logo-tg-mark.png");
    const mkWebp = path.join(MEDIA_DIR, "logo-tg-mark.webp");
    writePngRgba(mkPng, markCropped.w, markCropped.h, markCropped.px);
    const MARK_OUT_W = 360;
    const MARK_OUT_H = 268;
    encodeWebpWithFfmpeg(mkPng, mkWebp, `${MARK_OUT_W}:${MARK_OUT_H}`);

    // 4. Pack all 11 isolated pixel-masked glyphs into 2-row sprite atlas with 16px transparent gutter
    const PAD = 16;
    const row1 = glyphs.slice(0, 6);
    const row2 = glyphs.slice(6);
    const row1W = PAD + row1.reduce((acc, g) => acc + g.w + PAD, 0);
    const row2W = PAD + row2.reduce((acc, g) => acc + g.w + PAD, 0);
    const row1H = Math.max(...row1.map((g) => g.h));
    const row2H = Math.max(...row2.map((g) => g.h));
    const atlasW = Math.max(row1W, row2W);
    const atlasH = PAD + row1H + PAD + row2H + PAD;
    const atlasPx = Buffer.alloc(atlasW * atlasH * 4);

    const atlasMeta = [];
    let curX = PAD;
    let curY = PAD;
    for (const g of row1) {
      for (let y = 0; y < g.h; y++) {
        const srcRow = y * g.w * 4;
        const dstStart = ((curY + y) * atlasW + curX) * 4;
        g.px.copy(atlasPx, dstStart, srcRow, srcRow + g.w * 4);
      }
      atlasMeta.push({
        id: g.id,
        ax: curX,
        ay: curY,
        w: g.w,
        h: g.h,
        gx: g.minX,
        gy: g.minY
      });
      curX += g.w + PAD;
    }

    curX = PAD;
    curY = PAD + row1H + PAD;
    for (const g of row2) {
      for (let y = 0; y < g.h; y++) {
        const srcRow = y * g.w * 4;
        const dstStart = ((curY + y) * atlasW + curX) * 4;
        g.px.copy(atlasPx, dstStart, srcRow, srcRow + g.w * 4);
      }
      atlasMeta.push({
        id: g.id,
        ax: curX,
        ay: curY,
        w: g.w,
        h: g.h,
        gx: g.minX,
        gy: g.minY
      });
      curX += g.w + PAD;
    }

    const atlasPng = path.join(tmpDir, "logo-glyphs-atlas.png");
    const atlasWebp = path.join(MEDIA_DIR, "logo-glyphs-atlas.webp");
    writePngRgba(atlasPng, atlasW, atlasH, atlasPx);
    encodeWebpWithFfmpeg(atlasPng, atlasWebp);

    const out = {
      wordW: wordCropped.w,
      wordH: wordCropped.h,
      markOrigW: markCropped.w,
      markOrigH: markCropped.h,
      markW: MARK_OUT_W,
      markH: MARK_OUT_H,
      markDotNormX: Number((markDotCx / markCropped.w).toFixed(4)),
      markDotNormY: Number((markDotCy / markCropped.h).toFixed(4)),
      atlasW,
      atlasH,
      pad: PAD,
      seams: {
        UG: { origX: seamUG.seamX + relOffset, pxCount: seamUG.pxCount },
        GA: { origX: seamGA.seamX + relOffset, pxCount: seamGA.pxCount }
      },
      edges: { wmEdge: whiteWmEdge || wmEdge, mkEdge: whiteMkEdge || mkEdge },
      sizesBytes: {
        wordmarkWebp: fs.statSync(wmWebp).size,
        markWebp: fs.statSync(mkWebp).size,
        atlasWebp: fs.statSync(atlasWebp).size
      },
      glyphs: atlasMeta
    };
    console.log(JSON.stringify(out, null, 2));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

main();
