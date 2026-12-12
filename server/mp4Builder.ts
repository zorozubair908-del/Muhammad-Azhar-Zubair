import fs from "fs";
import os from "os";
import path from "path";
import { execFileSync, spawn } from "child_process";
import { fileURLToPath } from "url";
import {
  AspectRatioMode,
  MusicMood,
  TRIBUTE_CHAPTERS,
  TributeChapter,
  VO_LEAD_IN_SEC,
} from "../src/film/tributeData";
import { getTotalDuration } from "../src/film/timelineMath";
import { buildProceduralSceneSvg, generateAssSubtitles } from "./mp4Ass";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");

// Heavy runtime render artifacts live in os.tmpdir() so builds never bundle multi-hundred-MB MP4s/WAVs
const CACHE_DIR = path.join(os.tmpdir(), "asadullah-studio-cache");
const ASSETS_DIR = path.join(CACHE_DIR, "assets");
const VIDEOS_DIR = path.join(CACHE_DIR, "videos");
// Pre-synthesized lightweight MP3 voiceovers ship in .cache/voiceovers (~1.9 MB total)
const VOICEOVERS_DIR = path.join(ROOT_DIR, ".cache", "voiceovers");

export interface Mp4JobStatus {
  aspect: AspectRatioMode;
  state: "idle" | "building" | "ready" | "error";
  progressPct: number;
  filename: string;
  fileSizeBytes: number;
  downloadUrl: string;
  error: string | null;
}

const MOOD_FREQS: Record<MusicMood, number[]> = {
  reverent: [73.42, 110.0, 146.83, 220.0, 277.18],
  contemplative: [73.42, 110.0, 146.83, 174.61, 233.08],
  heroic: [73.42, 110.0, 146.83, 185.0, 220.0],
  elegiac: [65.41, 98.0, 146.83, 155.56, 220.0],
};

function ensureDirs() {
  fs.mkdirSync(ASSETS_DIR, { recursive: true });
  fs.mkdirSync(VIDEOS_DIR, { recursive: true });
  fs.mkdirSync(VOICEOVERS_DIR, { recursive: true });
}

export function getMp4FileInfo(aspect: AspectRatioMode): {
  filePath: string;
  filename: string;
} {
  if (aspect === "9:16") {
    return {
      filePath: path.join(VIDEOS_DIR, "hazrat-ali-tribute-instagram-9x16.mp4"),
      filename: "Hazrat-Ali-AS-Tribute-Instagram-Reel-4K-9x16.mp4",
    };
  }
  return {
    filePath: path.join(VIDEOS_DIR, "hazrat-ali-tribute-youtube-16x9.mp4"),
    filename: "Hazrat-Ali-AS-Tribute-YouTube-4K-16x9.mp4",
  };
}

export function saveCachedVoiceoverWav(
  chapterId: string,
  base64Wav: string,
  language: "ur" | "en" = "ur"
) {
  ensureDirs();
  const safeId = chapterId.replace(/[^a-zA-Z0-9_-]/g, "");
  if (!safeId) return;
  const buf = Buffer.from(base64Wav, "base64");
  const wavTmp = path.join(CACHE_DIR, `${safeId}.${language}.tmp.wav`);
  const mp3Out = path.join(VOICEOVERS_DIR, `${safeId}.${language}.mp3`);
  try {
    fs.writeFileSync(wavTmp, buf);
    execFileSync(
      "ffmpeg",
      ["-y", "-loglevel", "error", "-i", wavTmp, "-c:a", "libmp3lame", "-b:a", "64k", "-ar", "24000", "-ac", "1", mp3Out],
      { stdio: "ignore" }
    );
    fs.rmSync(wavTmp, { force: true });
    // Remove legacy uncompressed WAV copies if present
    fs.rmSync(path.join(VOICEOVERS_DIR, `${safeId}.${language}.wav`), { force: true });
    fs.rmSync(path.join(VOICEOVERS_DIR, `${safeId}.wav`), { force: true });
  } catch {
    fs.rmSync(wavTmp, { force: true });
    fs.writeFileSync(path.join(VOICEOVERS_DIR, `${safeId}.${language}.wav`), buf);
  }
}

export function listCachedVoiceovers(language: "ur" | "en" = "ur"): string[] {
  ensureDirs();
  const ready: string[] = [];
  for (const ch of TRIBUTE_CHAPTERS) {
    const mp3Path = path.join(VOICEOVERS_DIR, `${ch.id}.${language}.mp3`);
    const langPath = path.join(VOICEOVERS_DIR, `${ch.id}.${language}.wav`);
    const fallbackPath = path.join(VOICEOVERS_DIR, `${ch.id}.wav`);
    if (
      fs.existsSync(mp3Path) ||
      fs.existsSync(langPath) ||
      (language === "ur" && fs.existsSync(fallbackPath))
    ) {
      ready.push(ch.id);
    }
  }
  return ready;
}

export function getCachedVoiceoverAudio(
  chapterId: string,
  language: "ur" | "en" = "ur"
): { audioBase64: string; mimeType: "audio/mpeg" | "audio/wav" } | null {
  ensureDirs();
  const safeId = chapterId.replace(/[^a-zA-Z0-9_-]/g, "");
  if (!safeId) return null;
  const mp3Path = path.join(VOICEOVERS_DIR, `${safeId}.${language}.mp3`);
  if (fs.existsSync(mp3Path)) {
    return {
      audioBase64: fs.readFileSync(mp3Path).toString("base64"),
      mimeType: "audio/mpeg",
    };
  }
  const langPath = path.join(VOICEOVERS_DIR, `${safeId}.${language}.wav`);
  if (fs.existsSync(langPath)) {
    return {
      audioBase64: fs.readFileSync(langPath).toString("base64"),
      mimeType: "audio/wav",
    };
  }
  const fallbackPath = path.join(VOICEOVERS_DIR, `${safeId}.wav`);
  if (language === "ur" && fs.existsSync(fallbackPath)) {
    return {
      audioBase64: fs.readFileSync(fallbackPath).toString("base64"),
      mimeType: "audio/wav",
    };
  }
  return null;
}

export function getCachedVoiceoverBase64(
  chapterId: string,
  language: "ur" | "en" = "ur"
): string | null {
  return getCachedVoiceoverAudio(chapterId, language)?.audioBase64 ?? null;
}

function readAudioSamplesAsFloat(audioPath: string): {
  sampleRate: number;
  samples: Float32Array;
} | null {
  if (!fs.existsSync(audioPath)) return null;
  if (audioPath.endsWith(".mp3")) {
    try {
      const pcm = execFileSync(
        "ffmpeg",
        ["-v", "error", "-i", audioPath, "-f", "s16le", "-ac", "1", "-ar", "48000", "pipe:1"],
        { maxBuffer: 32 * 1024 * 1024 }
      );
      const frameCount = Math.floor(pcm.length / 2);
      const out = new Float32Array(frameCount);
      for (let i = 0; i < frameCount; i++) {
        out[i] = pcm.readInt16LE(i * 2) / 32768;
      }
      return { sampleRate: 48000, samples: out };
    } catch {
      return null;
    }
  }

  const buf = fs.readFileSync(audioPath);
  if (buf.length < 44) return null;
  const sampleRate = buf.readUInt32LE(24);
  const channels = buf.readUInt16LE(22);
  const bitsPerSample = buf.readUInt16LE(34);
  if (bitsPerSample !== 16) return null;

  let offset = 12;
  while (offset + 8 <= buf.length) {
    const chunkId = buf.toString("ascii", offset, offset + 4);
    const chunkSize = buf.readUInt32LE(offset + 4);
    if (chunkId === "data") {
      const dataStart = offset + 8;
      const dataEnd = Math.min(buf.length, dataStart + chunkSize);
      const frameCount = Math.floor((dataEnd - dataStart) / (2 * channels));
      const out = new Float32Array(frameCount);
      for (let i = 0; i < frameCount; i++) {
        out[i] = buf.readInt16LE(dataStart + i * 2 * channels) / 32768;
      }
      return { sampleRate, samples: out };
    }
    offset += 8 + chunkSize;
  }
  return null;
}

function resampleAndCleanVoice(
  samples: Float32Array,
  srcRate: number,
  dstRate: number
): Float32Array {
  const ratio = srcRate / dstRate;
  const outLen = Math.floor(samples.length / ratio);
  const out = new Float32Array(outLen);

  // Gentle 75Hz high-pass filter state to remove sub-bass boominess while keeping baritone warmth
  const rc = 1 / (2 * Math.PI * 75);
  const dt = 1 / dstRate;
  const alpha = rc / (rc + dt);
  let prevIn = 0;
  let prevOut = 0;

  const edgeSamples = Math.floor(0.04 * dstRate);

  for (let i = 0; i < outLen; i++) {
    const srcPos = i * ratio;
    const idx = Math.floor(srcPos);
    const frac = srcPos - idx;
    const s0 = samples[idx] ?? 0;
    const s1 = samples[Math.min(samples.length - 1, idx + 1)] ?? s0;
    const interp = s0 + (s1 - s0) * frac;

    const hp = alpha * (prevOut + interp - prevIn);
    prevIn = interp;
    prevOut = hp;

    const fadeIn = i < edgeSamples ? i / edgeSamples : 1;
    const fadeOut = outLen - 1 - i < edgeSamples ? (outLen - 1 - i) / edgeSamples : 1;
    out[i] = hp * Math.min(fadeIn, fadeOut);
  }
  return out;
}

function synthesizeSoundtrackWav(outPath: string, chapters: TributeChapter[]) {
  const sampleRate = 48000;
  const totalSec = getTotalDuration(chapters);
  const totalSamples = Math.ceil(totalSec * sampleRate);
  const musicMix = new Float32Array(totalSamples);
  const voiceMix = new Float32Array(totalSamples);
  const duckEnvelope = new Float32Array(totalSamples);
  duckEnvelope.fill(1.0);

  // Pre-build chapter start times for smooth chord interpolation
  const chapterStarts: number[] = [];
  let acc = 0;
  for (const ch of chapters) {
    chapterStarts.push(acc);
    acc += ch.durationSec;
  }

  // Continuous phase accumulators across whole film (prevents phase clicks between chapters)
  const phases = [0, 0, 0, 0, 0];
  let windLP = 0;
  let noiseState = 123456789;

  for (let s = 0; s < totalSamples; s++) {
    const gTime = s / sampleRate;

    // Locate current chapter and interpolate smoothly toward next chapter over final 1.6s
    let chIdx = chapters.length - 1;
    for (let i = 0; i < chapters.length; i++) {
      if (gTime < chapterStarts[i] + chapters[i].durationSec) {
        chIdx = i;
        break;
      }
    }
    const ch = chapters[chIdx];
    const chLocal = gTime - chapterStarts[chIdx];
    const nextCh = chapters[Math.min(chapters.length - 1, chIdx + 1)];

    const curFreqs = MOOD_FREQS[ch.mood];
    const nxtFreqs = MOOD_FREQS[nextCh.mood];
    const morphWindow = 1.6;
    const timeToEnd = ch.durationSec - chLocal;
    const morph =
      chIdx < chapters.length - 1 && timeToEnd < morphWindow
        ? 0.5 - 0.5 * Math.cos(Math.PI * (1 - timeToEnd / morphWindow))
        : 0;

    // Smooth global film fade in/out
    const filmFadeIn = Math.min(1, gTime / 1.5);
    const filmFadeOut = Math.min(1, (totalSec - gTime) / 2.0);
    const env = filmFadeIn * filmFadeOut;

    let harmonic = 0;
    const weights = [0.16, 0.11, 0.08, 0.055, 0.038];
    for (let k = 0; k < 5; k++) {
      const freq = curFreqs[k] + (nxtFreqs[k] - curFreqs[k]) * morph;
      phases[k] += (2 * Math.PI * freq) / sampleRate;
      if (phases[k] > Math.PI * 2) phases[k] -= Math.PI * 2;
      const shimmer =
        k >= 3 ? 1 + 0.35 * Math.sin(2 * Math.PI * (0.08 + k * 0.03) * gTime) : 1;
      harmonic += Math.sin(phases[k]) * weights[k] * shimmer;
    }

    // Soft chapter transition breath (warm low chime at t=0.05..1.4s, well clear of echo)
    if (chLocal < 1.8) {
      const bellEnv = Math.sin((Math.PI * Math.min(1, chLocal / 0.15)) / 2) * Math.exp(-chLocal * 1.9);
      harmonic += Math.sin(2 * Math.PI * 293.66 * chLocal) * 0.035 * bellEnv;
    }

    // Smooth warm pink-filtered sanctuary wind ambience
    noiseState = (1664525 * noiseState + 1013904223) >>> 0;
    const white = (noiseState / 0xffffffff) * 2 - 1;
    windLP = windLP * 0.985 + white * 0.015;

    musicMix[s] = (harmonic + windLP * 0.065) * env;
  }

  // Mix in clean dry voiceovers (no echo) + smooth cosine ducking envelope
  const duckInSamples = Math.floor(0.75 * sampleRate);
  const duckOutSamples = Math.floor(0.95 * sampleRate);

  for (let i = 0; i < chapters.length; i++) {
    const ch = chapters[i];
    const chStartSample = Math.floor(chapterStarts[i] * sampleRate);
    const mp3Path = path.join(VOICEOVERS_DIR, `${ch.id}.ur.mp3`);
    const urPath = path.join(VOICEOVERS_DIR, `${ch.id}.ur.wav`);
    const fallbackPath = path.join(VOICEOVERS_DIR, `${ch.id}.wav`);
    const voPath = fs.existsSync(mp3Path)
      ? mp3Path
      : fs.existsSync(urPath)
      ? urPath
      : fallbackPath;
    const rawVo = readAudioSamplesAsFloat(voPath);
    if (!rawVo) continue;

    const cleanVo = resampleAndCleanVoice(rawVo.samples, rawVo.sampleRate, sampleRate);
    const voStart = chStartSample + Math.floor(VO_LEAD_IN_SEC * sampleRate);
    const voEnd = Math.min(totalSamples, voStart + cleanVo.length);
    const len = voEnd - voStart;

    for (let s = voStart; s < voEnd; s++) {
      voiceMix[s] += cleanVo[s - voStart];
    }

    // Smooth ducking lead-in before voice begins and smooth release after voice ends
    const rampStart = Math.max(0, voStart - Math.floor(0.35 * sampleRate));
    const rampEnd = Math.min(totalSamples, voEnd + duckOutSamples);
    for (let s = rampStart; s < rampEnd; s++) {
      let depth = 1;
      if (s < voStart + duckInSamples) {
        const p = Math.max(0, Math.min(1, (s - rampStart) / (duckInSamples + Math.floor(0.35 * sampleRate))));
        depth = 0.5 - 0.5 * Math.cos(Math.PI * p);
      } else if (s > voEnd) {
        const p = Math.max(0, Math.min(1, (s - voEnd) / duckOutSamples));
        depth = 0.5 + 0.5 * Math.cos(Math.PI * p);
      }
      const targetGain = 1.0 - 0.76 * depth;
      if (targetGain < duckEnvelope[s]) {
        duckEnvelope[s] = targetGain;
      }
    }
    void len;
  }

  // Write 16-bit 48kHz PCM WAV with smooth tanh limiting
  const dataBytes = totalSamples * 2;
  const wav = Buffer.alloc(44 + dataBytes);
  wav.write("RIFF", 0);
  wav.writeUInt32LE(36 + dataBytes, 4);
  wav.write("WAVE", 8);
  wav.write("fmt ", 12);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(sampleRate, 24);
  wav.writeUInt32LE(sampleRate * 2, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write("data", 36);
  wav.writeUInt32LE(dataBytes, 40);

  for (let i = 0; i < totalSamples; i++) {
    const combined = musicMix[i] * duckEnvelope[i] + voiceMix[i] * 0.96;
    const warmLimited = Math.tanh(combined * 0.92);
    wav.writeInt16LE(Math.round(warmLimited * 32767), 44 + i * 2);
  }

  fs.writeFileSync(outPath, wav);
}

function runFfmpeg(args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const proc = spawn("ffmpeg", args, { stdio: ["ignore", "pipe", "pipe"] });
    let stderr = "";
    proc.stderr.on("data", (d) => {
      stderr += d.toString();
    });
    proc.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(stderr.slice(-600) || `ffmpeg exited with code ${code}`));
    });
    proc.on("error", reject);
  });
}

async function ensureChapterPlatePath(chapter: TributeChapter): Promise<string> {
  if (chapter.visualKind === "image" && chapter.imageSrc) {
    const rel = chapter.imageSrc.replace(/^\/+/, "");
    const abs = path.join(ROOT_DIR, rel);
    if (fs.existsSync(abs)) return abs;
  }

  const kind =
    chapter.visualKind === "image" ? "procedural-constellation" : chapter.visualKind;
  const pngPath = path.join(ASSETS_DIR, `${kind}.png`);
  const svgPath = path.join(ASSETS_DIR, `${kind}.svg`);
  fs.writeFileSync(svgPath, buildProceduralSceneSvg(kind), "utf-8");
  await runFfmpeg(["-y", "-f", "svg_pipe", "-i", svgPath, "-frames:v", "1", pngPath]);
  return pngPath;
}

const jobs: Record<AspectRatioMode, Mp4JobStatus> = {
  "16:9": {
    aspect: "16:9",
    state: "idle",
    progressPct: 0,
    filename: getMp4FileInfo("16:9").filename,
    fileSizeBytes: 0,
    downloadUrl: "/api/mp4/download?aspect=16:9",
    error: null,
  },
  "9:16": {
    aspect: "9:16",
    state: "idle",
    progressPct: 0,
    filename: getMp4FileInfo("9:16").filename,
    fileSizeBytes: 0,
    downloadUrl: "/api/mp4/download?aspect=9:16",
    error: null,
  },
};

export function getMp4Statuses(): Record<AspectRatioMode, Mp4JobStatus> {
  ensureDirs();
  (["16:9", "9:16"] as const).forEach((aspect) => {
    const { filePath } = getMp4FileInfo(aspect);
    if (jobs[aspect].state !== "building" && fs.existsSync(filePath)) {
      const stat = fs.statSync(filePath);
      if (stat.size > 10_000) {
        jobs[aspect] = {
          ...jobs[aspect],
          state: "ready",
          progressPct: 100,
          fileSizeBytes: stat.size,
          error: null,
        };
      }
    }
  });
  return {
    "16:9": { ...jobs["16:9"] },
    "9:16": { ...jobs["9:16"] },
  };
}

export async function triggerMp4Build(
  aspect: AspectRatioMode,
  forceRebuild = false
): Promise<Mp4JobStatus> {
  ensureDirs();
  const { filePath, filename } = getMp4FileInfo(aspect);

  if (!forceRebuild && fs.existsSync(filePath) && jobs[aspect].state !== "building") {
    const stat = fs.statSync(filePath);
    if (stat.size > 10_000) {
      jobs[aspect] = {
        ...jobs[aspect],
        state: "ready",
        progressPct: 100,
        fileSizeBytes: stat.size,
        error: null,
      };
      return { ...jobs[aspect] };
    }
  }

  if (jobs[aspect].state === "building") {
    return { ...jobs[aspect] };
  }

  jobs[aspect] = {
    aspect,
    state: "building",
    progressPct: 2,
    filename,
    fileSizeBytes: 0,
    downloadUrl: `/api/mp4/download?aspect=${encodeURIComponent(aspect)}`,
    error: null,
  };

  void (async () => {
    const workDir = path.join(
      CACHE_DIR,
      `work-${aspect === "9:16" ? "9x16" : "16x9"}`
    );
    try {
      const fps = 60;
      const xfadeFrames = 48; // 0.80s exact at 60fps
      const xfadeSec = xfadeFrames / fps;
      const isVertical = aspect === "9:16";

      const preW = isVertical ? 1440 : 2560;
      const preH = isVertical ? 2560 : 1440;
      const outW = isVertical ? 2160 : 3840;
      const outH = isVertical ? 3840 : 2160;

      fs.rmSync(workDir, { recursive: true, force: true });
      fs.mkdirSync(workDir, { recursive: true });

      // 1. Prepare all 8 chapter image plates
      const platePaths: string[] = [];
      for (const ch of TRIBUTE_CHAPTERS) {
        platePaths.push(await ensureChapterPlatePath(ch));
      }
      jobs[aspect].progressPct = 6;

      // 2. Generate verbatim ASS subtitles & smooth echo-free 48kHz soundtrack WAV
      const assPath = path.join(
        CACHE_DIR,
        `subtitles-${isVertical ? "9x16" : "16x9"}.ass`
      );
      fs.writeFileSync(assPath, generateAssSubtitles(TRIBUTE_CHAPTERS, aspect), "utf-8");

      const wavPath = path.join(CACHE_DIR, "soundtrack-full.wav");
      synthesizeSoundtrackWav(wavPath, TRIBUTE_CHAPTERS);
      jobs[aspect].progressPct = 12;

      const escapedAss = assPath.replace(/\\/g, "/").replace(/:/g, "\\:");

      const buildMotionChain = (
        inputIdx: number,
        ch: TributeChapter,
        idx: number,
        motionStartFrame: number,
        segFrames: number,
        totalChFrames: number,
        outLabel: string
      ): string => {
        const panDir = idx % 2 === 0 ? 1 : -1;
        const zoomSpan = ch.desertFx || ch.zulfiqarFx ? 0.22 : 0.18;
        const tExpr = `((on+${motionStartFrame})/${totalChFrames})`;
        const zExpr = `1+${zoomSpan.toFixed(2)}*${tExpr}`;

        let xExpr = `iw/2-(iw/zoom/2)+(${tExpr}-0.5)*120*${panDir}`;
        let yExpr = `ih/2-(ih/zoom/2)+(${tExpr}-0.5)*36*${-panDir}`;
        let fxSuffix = "";

        if (ch.desertFx) {
          xExpr = `iw/2-(iw/zoom/2)+sin((on+${motionStartFrame})/90)*48*${panDir}+(${tExpr}-0.5)*135*${panDir}`;
          yExpr = `ih/2-(ih/zoom/2)+cos((on+${motionStartFrame})/120)*20`;
          const tOff = (motionStartFrame / fps).toFixed(3);
          fxSuffix = `,eq=brightness='0.022*sin(2*PI*(t+${tOff})/6.0)':saturation='1.08+0.06*sin(2*PI*(t+${tOff})/4.5)':eval=frame`;
        } else if (ch.zulfiqarFx) {
          xExpr = `iw/2-(iw/zoom/2)+(${tExpr}-0.5)*88*${panDir}`;
          yExpr = `ih/2-(ih/zoom/2)+(0.5-${tExpr})*92`;
          const tOff = (motionStartFrame / fps).toFixed(3);
          fxSuffix = `,eq=contrast='1.05+0.04*sin(2*PI*(t+${tOff})/4.5)':brightness='0.018*sin(2*PI*(t+${tOff})/3.8)':eval=frame`;
        }

        const prep = isVertical
          ? `[${inputIdx}:v]crop=ih*9/16:ih:(iw-ih*9/16)*${ch.focalX.toFixed(
              2
            )}:0,scale=${preW}:${preH}:flags=lanczos,format=yuv420p`
          : `[${inputIdx}:v]scale=${preW}:${preH}:force_original_aspect_ratio=increase:flags=lanczos,crop=${preW}:${preH},format=yuv420p`;

        return `${prep},zoompan=z='${zExpr}':x='${xExpr}':y='${yExpr}':d=${segFrames}:s=${outW}x${outH}:fps=${fps}${fxSuffix},setsar=1${outLabel}`;
      };

      const encodeArgsBase = [
        "-c:v",
        "libx264",
        "-preset",
        "ultrafast",
        "-b:v",
        "6800k",
        "-minrate",
        "5200k",
        "-maxrate",
        "8200k",
        "-bufsize",
        "13600k",
        "-r",
        String(fps),
        "-pix_fmt",
        "yuv420p",
        "-threads",
        "2",
        "-video_track_timescale",
        "60000",
        "-an",
      ];

      // 3. Plan & render 8 native-4K chapter segments + 7 smooth 0.8s xfade junctions (2-way parallel)
      const totalSteps = TRIBUTE_CHAPTERS.length * 2 - 1;
      let completedSteps = 0;
      let cursorSec = 0;
      const segmentFiles: string[] = [];
      const tasks: Array<() => Promise<void>> = [];

      for (let idx = 0; idx < TRIBUTE_CHAPTERS.length; idx++) {
        const ch = TRIBUTE_CHAPTERS[idx];
        const totalChFrames = Math.round(ch.durationSec * fps);
        const isFirst = idx === 0;
        const isLast = idx === TRIBUTE_CHAPTERS.length - 1;

        const bodyFrames = isLast ? totalChFrames : totalChFrames - xfadeFrames;
        const bodyMotionStart = isFirst ? 0 : xfadeFrames;
        const bodyStartSec = cursorSec;
        const segPath = path.join(workDir, `seg-${idx}.mp4`);
        segmentFiles.push(segPath);

        const motionChain = buildMotionChain(
          0,
          ch,
          idx,
          bodyMotionStart,
          bodyFrames,
          totalChFrames,
          "[m]"
        );

        let fadeFilter = "";
        if (isFirst) {
          fadeFilter = "fade=t=in:st=0:d=0.65,";
        } else if (isLast) {
          const outStart = Math.max(0, bodyFrames / fps - 1.5).toFixed(3);
          fadeFilter = `fade=t=out:st=${outStart}:d=1.5,`;
        }

        const shiftExpr =
          bodyStartSec > 0
            ? `setpts=PTS+${bodyStartSec.toFixed(4)}/TB,ass='${escapedAss}',setpts=PTS-${bodyStartSec.toFixed(4)}/TB`
            : `ass='${escapedAss}'`;

        tasks.push(async () => {
          await runFfmpeg([
            "-y",
            "-i",
            platePaths[idx],
            "-filter_complex",
            `${motionChain};[m]${fadeFilter}${shiftExpr},setsar=1[vout]`,
            "-map",
            "[vout]",
            ...encodeArgsBase,
            segPath,
          ]);
          completedSteps++;
          jobs[aspect].progressPct = Math.min(
            95,
            12 + Math.round((completedSteps / totalSteps) * 82)
          );
        });

        cursorSec += bodyFrames / fps;

        if (!isLast) {
          const nextCh = TRIBUTE_CHAPTERS[idx + 1];
          const nextTotalFrames = Math.round(nextCh.durationSec * fps);
          const xfStartSec = cursorSec;
          const xfPath = path.join(workDir, `xf-${idx}.mp4`);
          segmentFiles.push(xfPath);

          const chainA = buildMotionChain(
            0,
            ch,
            idx,
            bodyMotionStart + bodyFrames,
            xfadeFrames,
            totalChFrames,
            "[a]"
          );
          const chainB = buildMotionChain(
            1,
            nextCh,
            idx + 1,
            0,
            xfadeFrames,
            nextTotalFrames,
            "[b]"
          );

          tasks.push(async () => {
            await runFfmpeg([
              "-y",
              "-i",
              platePaths[idx],
              "-i",
              platePaths[idx + 1],
              "-filter_complex",
              `${chainA};${chainB};[a][b]xfade=transition=fade:duration=${xfadeSec.toFixed(
                2
              )}:offset=0,setpts=PTS+${xfStartSec.toFixed(
                4
              )}/TB,ass='${escapedAss}',setpts=PTS-${xfStartSec.toFixed(
                4
              )}/TB,setsar=1[vout]`,
              "-map",
              "[vout]",
              ...encodeArgsBase,
              xfPath,
            ]);
            completedSteps++;
            jobs[aspect].progressPct = Math.min(
              95,
              12 + Math.round((completedSteps / totalSteps) * 82)
            );
          });

          cursorSec += xfadeFrames / fps;
        }
      }

      let nextTask = 0;
      const runWorker = async () => {
        while (nextTask < tasks.length) {
          const myTask = nextTask++;
          await tasks[myTask]();
        }
      };
      await Promise.all([runWorker(), runWorker()]);

      // 4. Lossless concat of all 4K 60fps segments + 48kHz broadcast audio mux
      const concatListPath = path.join(workDir, "concat.txt");
      fs.writeFileSync(
        concatListPath,
        segmentFiles.map((f) => `file '${f.replace(/'/g, "'\\''")}'`).join("\n"),
        "utf-8"
      );

      const tmpPath = `${filePath}.tmp.mp4`;
      await runFfmpeg([
        "-y",
        "-f",
        "concat",
        "-safe",
        "0",
        "-i",
        concatListPath,
        "-i",
        wavPath,
        "-c:v",
        "copy",
        "-c:a",
        "aac",
        "-b:a",
        "192k",
        "-ar",
        "48000",
        "-movflags",
        "+faststart",
        "-shortest",
        tmpPath,
      ]);

      fs.renameSync(tmpPath, filePath);
      fs.rmSync(workDir, { recursive: true, force: true });
      fs.rmSync(wavPath, { force: true });
      fs.rmSync(assPath, { force: true });
      const stat = fs.statSync(filePath);
      jobs[aspect] = {
        ...jobs[aspect],
        state: "ready",
        progressPct: 100,
        fileSizeBytes: stat.size,
        error: null,
      };
    } catch (err: unknown) {
      fs.rmSync(workDir, { recursive: true, force: true });
      const message =
        err instanceof Error ? err.message : "MP4 encoding failed on server.";
      console.error(`MP4 build (${aspect}) failed:`, message);
      jobs[aspect] = {
        ...jobs[aspect],
        state: "error",
        error: message,
      };
    }
  })();

  return { ...jobs[aspect] };
}
