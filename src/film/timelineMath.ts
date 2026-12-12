import { SubtitleCue, SubtitleLanguageMode, TributeChapter } from "./tributeData";

export interface ChapterPlaybackPosition {
  chapter: TributeChapter;
  chapterIndex: number;
  localTimeSec: number;
  chapterProgress: number; // 0..1
  chapterStartSec: number;
}

export interface CropRect {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

export function getTotalDuration(chapters: TributeChapter[]): number {
  return chapters.reduce((acc, ch) => acc + ch.durationSec, 0);
}

export function getChapterStartTimes(chapters: TributeChapter[]): number[] {
  const starts: number[] = [];
  let cursor = 0;
  for (const ch of chapters) {
    starts.push(cursor);
    cursor += ch.durationSec;
  }
  return starts;
}

export function getChapterAtTime(
  chapters: TributeChapter[],
  globalTimeSec: number
): ChapterPlaybackPosition {
  if (chapters.length === 0) {
    throw new Error("Chapters list cannot be empty");
  }
  const total = getTotalDuration(chapters);
  const clamped = Math.max(0, Math.min(globalTimeSec, Math.max(0, total - 0.001)));

  let cursor = 0;
  for (let i = 0; i < chapters.length; i++) {
    const ch = chapters[i];
    const end = cursor + ch.durationSec;
    if (clamped < end || i === chapters.length - 1) {
      const localTimeSec = Math.max(0, Math.min(ch.durationSec, clamped - cursor));
      const chapterProgress =
        ch.durationSec > 0 ? Math.min(1, localTimeSec / ch.durationSec) : 0;
      return {
        chapter: ch,
        chapterIndex: i,
        localTimeSec,
        chapterProgress,
        chapterStartSec: cursor,
      };
    }
    cursor = end;
  }

  const last = chapters[chapters.length - 1];
  return {
    chapter: last,
    chapterIndex: chapters.length - 1,
    localTimeSec: last.durationSec,
    chapterProgress: 1,
    chapterStartSec: Math.max(0, total - last.durationSec),
  };
}

export function getActiveCue(
  cues: SubtitleCue[],
  localTimeSec: number
): SubtitleCue | null {
  for (const cue of cues) {
    if (localTimeSec >= cue.startSec && localTimeSec <= cue.endSec) {
      return cue;
    }
  }
  return null;
}

export function formatTimecode(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function formatSrtTimestamp(seconds: number): string {
  const safeMs = Math.max(0, Math.round(seconds * 1000));
  const hours = Math.floor(safeMs / 3_600_000);
  const mins = Math.floor((safeMs % 3_600_000) / 60_000);
  const secs = Math.floor((safeMs % 60_000) / 1000);
  const ms = safeMs % 1000;
  return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(
    secs
  ).padStart(2, "0")},${String(ms).padStart(3, "0")}`;
}

export function generateSrtContent(
  chapters: TributeChapter[],
  mode: Exclude<SubtitleLanguageMode, "off">
): string {
  const lines: string[] = [];
  let index = 1;
  let globalOffset = 0;

  for (const ch of chapters) {
    for (const cue of ch.cues) {
      const start = formatSrtTimestamp(globalOffset + cue.startSec);
      const end = formatSrtTimestamp(globalOffset + cue.endSec);
      lines.push(String(index++));
      lines.push(`${start} --> ${end}`);
      if (mode === "bilingual") {
        lines.push(cue.en);
        lines.push(cue.ur);
      } else if (mode === "en") {
        lines.push(cue.en);
      } else {
        lines.push(cue.ur);
      }
      lines.push("");
    }
    globalOffset += ch.durationSec;
  }

  return lines.join("\n").trim() + "\n";
}

export function calculateKenBurnsCropRect(
  imgWidth: number,
  imgHeight: number,
  targetWidth: number,
  targetHeight: number,
  focalX: number,
  kenBurns: TributeChapter["kenBurns"],
  progress: number
): CropRect {
  const t = Math.max(0, Math.min(1, progress));
  // Smooth ease-in-out
  const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

  const targetAspect = targetWidth / targetHeight;
  const imgAspect = imgWidth / imgHeight;

  let baseSw: number;
  let baseSh: number;
  if (imgAspect > targetAspect) {
    // Source is wider than target (e.g., 16:9 image cropped to 9:16 portrait)
    baseSh = imgHeight;
    baseSw = imgHeight * targetAspect;
  } else {
    // Source is taller or equal
    baseSw = imgWidth;
    baseSh = imgWidth / targetAspect;
  }

  const scale =
    kenBurns.startScale + (kenBurns.endScale - kenBurns.startScale) * eased;
  const sw = Math.min(imgWidth, baseSw / scale);
  const sh = Math.min(imgHeight, baseSh / scale);

  const panX = kenBurns.startX + (kenBurns.endX - kenBurns.startX) * eased;
  const panY = kenBurns.startY + (kenBurns.endY - kenBurns.startY) * eased;

  const centerX = Math.max(0, Math.min(1, focalX)) * imgWidth + panX * imgWidth;
  const centerY = 0.5 * imgHeight + panY * imgHeight;

  const sx = Math.max(0, Math.min(imgWidth - sw, centerX - sw / 2));
  const sy = Math.max(0, Math.min(imgHeight - sh, centerY - sh / 2));

  return { sx, sy, sw, sh };
}
