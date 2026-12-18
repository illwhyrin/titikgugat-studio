/**
 * Titik Gugat - Seamless Portfolio Cinema Loop Builder
 * Zero-dependency Node ESM script that renders 5 seamlessly looping 24fps H.264
 * MP4 cinema loops in public/media/ from approved studio WebP plates.
 *
 * Run via: node scripts/build-portfolio-videos.mjs
 */

import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");
const MEDIA_DIR = path.join(ROOT, "public", "media");

const FFMPEG_BIN =
  process.env.FFMPEG_PATH ||
  path.join(os.homedir(), "scoop", "shims", "ffmpeg.exe");
const FFPROBE_BIN =
  process.env.FFPROBE_PATH ||
  path.join(os.homedir(), "scoop", "shims", "ffprobe.exe");

const MAX_VIDEO_BYTES = 1_800_000; // Strictly < 1.8 MB (both decimal and binary)
const FPS = 24;
const SEG_FRAMES = 42; // 1.75s per segment @ 24fps
const FADE_SEC = 0.5; // 12 frames crossfade
// 4 * 1.75 - 3 * 0.50 = 5.50s (132 frames @ 24fps)

const VIDEO_SPECS = [
  {
    output: "case-01-kinetic-loop.mp4",
    plates: ["case-01-videos.webp", "case-01-study-1.webp", "case-01-wide.webp"]
  },
  {
    output: "case-01-kinetic-wide.mp4",
    plates: ["case-01-wide.webp", "case-01-study-2.webp", "case-01-study-1.webp"]
  },
  {
    output: "case-03-obsidian-loop.mp4",
    plates: ["case-03-3d.webp", "case-03-study-1.webp", "case-03-wide.webp"]
  },
  {
    output: "case-04-pulse-loop.mp4",
    plates: ["case-04-stage.webp", "case-04-study-1.webp", "case-04-wide.webp"]
  },
  {
    output: "case-05-latent-loop.mp4",
    plates: ["case-05-ai.webp", "case-05-study-1.webp", "case-05-wide.webp"]
  }
];

function ensureTools() {
  if (!fs.existsSync(FFMPEG_BIN)) {
    throw new Error(`ffmpeg binary not found at: ${FFMPEG_BIN}`);
  }
  if (!fs.existsSync(FFPROBE_BIN)) {
    throw new Error(`ffprobe binary not found at: ${FFPROBE_BIN}`);
  }
}

function buildFilterGraph() {
  const pre =
    "scale=2560:1440:force_original_aspect_ratio=increase,crop=2560:1440,setsar=1";
  const post = `format=yuv420p,settb=1/${FPS},setpts=PTS-STARTPTS`;
  const d = SEG_FRAMES;

  // Seamless loop choreography:
  // v3 (A_end) pushes gently 1.000 -> 1.0293, wrapping directly into v0 (A_start) 1.030 -> 1.060.
  const v0 = `[0:v]${pre},zoompan=z='1.030+0.030*(on/${d})':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${d}:s=1280x720:fps=${FPS},${post}[v0]`;
  const v1 = `[1:v]${pre},zoompan=z='1.060-0.040*(on/${d})':x='iw/2-(iw/zoom/2)+(iw*0.012)*((on/${d})-0.5)':y='ih/2-(ih/zoom/2)':d=${d}:s=1280x720:fps=${FPS},${post}[v1]`;
  const v2 = `[2:v]${pre},zoompan=z='1.015+0.045*(on/${d})':x='iw/2-(iw/zoom/2)-(iw*0.012)*((on/${d})-0.5)':y='ih/2-(ih/zoom/2)':d=${d}:s=1280x720:fps=${FPS},${post}[v2]`;
  const v3 = `[3:v]${pre},zoompan=z='1.000+0.030*(on/${d})':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${d}:s=1280x720:fps=${FPS},${post}[v3]`;

  const segSec = d / FPS;
  const o1 = (segSec - FADE_SEC).toFixed(2);
  const o2 = (segSec * 2 - FADE_SEC * 2).toFixed(2);
  const o3 = (segSec * 3 - FADE_SEC * 3).toFixed(2);

  const xf1 = `[v0][v1]xfade=transition=fade:duration=${FADE_SEC}:offset=${o1}[x1]`;
  const xf2 = `[x1][v2]xfade=transition=fade:duration=${FADE_SEC}:offset=${o2}[x2]`;
  const xf3 = `[x2][v3]xfade=transition=fade:duration=${FADE_SEC}:offset=${o3},format=yuv420p[outv]`;

  return [v0, v1, v2, v3, xf1, xf2, xf3].join(";");
}

function encodeLoop(spec, crf) {
  const [plateA, plateB, plateC] = spec.plates.map((name) => {
    const abs = path.join(MEDIA_DIR, name);
    if (!fs.existsSync(abs)) {
      throw new Error(`Missing source plate for ${spec.output}: ${abs}`);
    }
    return abs;
  });

  const outPath = path.join(MEDIA_DIR, spec.output);
  const args = [
    "-y",
    "-hide_banner",
    "-loglevel",
    "error",
    "-i",
    plateA,
    "-i",
    plateB,
    "-i",
    plateC,
    "-i",
    plateA,
    "-filter_complex",
    buildFilterGraph(),
    "-map",
    "[outv]",
    "-c:v",
    "libx264",
    "-profile:v",
    "main",
    "-level",
    "3.1",
    "-pix_fmt",
    "yuv420p",
    "-r",
    String(FPS),
    "-g",
    String(FPS * 2),
    "-crf",
    String(crf),
    "-preset",
    "medium",
    "-movflags",
    "+faststart",
    "-an",
    outPath
  ];

  execFileSync(FFMPEG_BIN, args, { stdio: "pipe" });
  return outPath;
}

function probeVideo(videoPath) {
  const raw = execFileSync(
    FFPROBE_BIN,
    [
      "-v",
      "error",
      "-select_streams",
      "v:0",
      "-show_entries",
      "stream=codec_name,pix_fmt,width,height,r_frame_rate,nb_frames:format=duration,size",
      "-of",
      "json",
      videoPath
    ],
    { encoding: "utf8" }
  );
  const parsed = JSON.parse(raw);
  const stream = (parsed.streams && parsed.streams[0]) || {};
  const format = parsed.format || {};
  return {
    codec: stream.codec_name || "",
    pixFmt: stream.pix_fmt || "",
    width: Number(stream.width || 0),
    height: Number(stream.height || 0),
    fps: stream.r_frame_rate || "",
    frames: Number(stream.nb_frames || 0),
    duration: Number(format.duration || 0),
    bytes: fs.statSync(videoPath).size
  };
}

function main() {
  ensureTools();
  console.log("Building 5 seamless H.264 cinema loops in public/media/...\n");

  for (const spec of VIDEO_SPECS) {
    let crf = 24;
    let outPath = encodeLoop(spec, crf);
    let info = probeVideo(outPath);

    if (info.bytes >= MAX_VIDEO_BYTES) {
      console.log(
        `  [RETRY] ${spec.output} at CRF 24 was ${(info.bytes / (1024 * 1024)).toFixed(2)} MB; re-encoding with CRF 26...`
      );
      crf = 26;
      outPath = encodeLoop(spec, crf);
      info = probeVideo(outPath);
    }

    if (
      info.codec !== "h264" ||
      info.pixFmt !== "yuv420p" ||
      info.width !== 1280 ||
      info.height !== 720 ||
      info.duration < 4.5 ||
      info.duration > 6.5 ||
      info.bytes >= MAX_VIDEO_BYTES
    ) {
      throw new Error(
        `Video validation failed for ${spec.output}: ${JSON.stringify(info)}`
      );
    }

    const mb = (info.bytes / (1024 * 1024)).toFixed(2);
    console.log(
      `  [PASS] ${spec.output} (CRF ${crf}): ${info.codec}, ${info.pixFmt}, ${info.width}x${info.height}, ${info.fps}fps (${info.frames}f), ${info.duration.toFixed(2)}s, ${info.bytes.toLocaleString("en-US")} bytes (${mb} MB)`
    );
  }

  console.log("\nAll 5 cinema loops built and verified.");
}

main();
