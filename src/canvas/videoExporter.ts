import { AspectRatioMode, SubtitleLanguageMode, TributeChapter } from "../film/tributeData";
import { getChapterAtTime, getTotalDuration } from "../film/timelineMath";
import { renderCinematicFrame } from "./cinematicRenderer";

export interface ExportResolutionPreset {
  id: string;
  label: string;
  aspect: AspectRatioMode;
  width: number;
  height: number;
  note: string;
}

export const EXPORT_PRESETS: ExportResolutionPreset[] = [
  {
    id: "yt-4k",
    label: "YouTube 4K UHD (3840 × 2160)",
    aspect: "16:9",
    width: 3840,
    height: 2160,
    note: "Full 4K master · 16:9 Widescreen",
  },
  {
    id: "yt-1080p",
    label: "YouTube Full HD (1920 × 1080)",
    aspect: "16:9",
    width: 1920,
    height: 1080,
    note: "Fast encode · 16:9 Widescreen",
  },
  {
    id: "reels-4k",
    label: "Shorts & Reels 4K Vertical (2160 × 3840)",
    aspect: "9:16",
    width: 2160,
    height: 3840,
    note: "Ultra-crisp 9:16 Portrait",
  },
  {
    id: "reels-1080",
    label: "Shorts & Reels HD (1080 × 1920)",
    aspect: "9:16",
    width: 1080,
    height: 1920,
    note: "Standard YouTube Shorts / Instagram Reels",
  },
];

export function downloadTextFile(filename: string, content: string, mime = "text/plain") {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportStillFramePng(params: {
  preset: ExportResolutionPreset;
  chapter: TributeChapter;
  localTimeSec: number;
  subtitleMode: SubtitleLanguageMode;
  images: Map<string, HTMLImageElement>;
  shortsTitle?: string;
}) {
  const { preset, chapter, localTimeSec, subtitleMode, images, shortsTitle } = params;
  const offscreen = document.createElement("canvas");
  offscreen.width = preset.width;
  offscreen.height = preset.height;
  const ctx = offscreen.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable.");

  renderCinematicFrame({
    ctx,
    width: preset.width,
    height: preset.height,
    chapter,
    localTimeSec,
    chapterProgress: chapter.durationSec > 0 ? localTimeSec / chapter.durationSec : 0,
    aspectMode: preset.aspect,
    subtitleMode,
    images,
    shortsTitle,
  });

  offscreen.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `asadullah-${preset.id}-${chapter.id}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, "image/png");
}

export interface VideoRecorderHandle {
  stop: () => void;
}

export function startCanvasVideoExport(params: {
  preset: ExportResolutionPreset;
  chapters: TributeChapter[];
  subtitleMode: SubtitleLanguageMode;
  images: Map<string, HTMLImageElement>;
  audioStream: MediaStream | null;
  shortsTitle?: string;
  onProgress: (elapsedSec: number, totalSec: number) => void;
  onComplete: (blobUrl: string, filename: string) => void;
  onError: (message: string) => void;
}): VideoRecorderHandle {
  const {
    preset,
    chapters,
    subtitleMode,
    images,
    audioStream,
    shortsTitle,
    onProgress,
    onComplete,
    onError,
  } = params;

  const totalSec = getTotalDuration(chapters);
  const offscreen = document.createElement("canvas");
  offscreen.width = preset.width;
  offscreen.height = preset.height;
  const ctx = offscreen.getContext("2d");

  if (!ctx || typeof offscreen.captureStream !== "function") {
    onError("Video capture is not supported in this browser.");
    return { stop: () => {} };
  }

  const videoStream = offscreen.captureStream(60);
  const combinedTracks = [...videoStream.getVideoTracks()];
  if (audioStream) {
    combinedTracks.push(...audioStream.getAudioTracks());
  }
  const combinedStream = new MediaStream(combinedTracks);

  const preferredMime = MediaRecorder.isTypeSupported("video/webm;codecs=vp9,opus")
    ? "video/webm;codecs=vp9,opus"
    : MediaRecorder.isTypeSupported("video/webm;codecs=vp8,opus")
    ? "video/webm;codecs=vp8,opus"
    : "video/webm";

  let recorder: MediaRecorder;
  try {
    recorder = new MediaRecorder(combinedStream, {
      mimeType: preferredMime,
      videoBitsPerSecond:
        preset.width >= 3840 || preset.height >= 3840 ? 6_800_000 : 4_800_000,
    });
  } catch {
    onError("Could not initialize MediaRecorder with WebM codec.");
    return { stop: () => {} };
  }

  const chunks: Blob[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data.size > 0) chunks.push(ev.data);
  };

  let cancelled = false;
  let rafId = 0;

  recorder.onstop = () => {
    cancelAnimationFrame(rafId);
    if (chunks.length === 0) {
      onError("No video frames were captured.");
      return;
    }
    const blob = new Blob(chunks, { type: preferredMime });
    const url = URL.createObjectURL(blob);
    const filename = `hazrat-ali-tribute-${preset.id}.webm`;
    onComplete(url, filename);
  };

  const startTime = performance.now();
  recorder.start(500);

  const tick = () => {
    if (cancelled) return;
    const elapsedSec = (performance.now() - startTime) / 1000;
    const pos = getChapterAtTime(chapters, elapsedSec);
    const prevChapter =
      pos.chapterIndex > 0 ? chapters[pos.chapterIndex - 1] : null;

    renderCinematicFrame({
      ctx,
      width: preset.width,
      height: preset.height,
      chapter: pos.chapter,
      prevChapter,
      localTimeSec: pos.localTimeSec,
      chapterProgress: pos.chapterProgress,
      aspectMode: preset.aspect,
      subtitleMode,
      images,
      shortsTitle,
    });

    onProgress(Math.min(elapsedSec, totalSec), totalSec);

    if (elapsedSec >= totalSec) {
      cancelled = true;
      if (recorder.state !== "inactive") {
        recorder.stop();
      }
      return;
    }
    rafId = requestAnimationFrame(tick);
  };

  rafId = requestAnimationFrame(tick);

  return {
    stop: () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      if (recorder.state !== "inactive") {
        recorder.stop();
      }
    },
  };
}
