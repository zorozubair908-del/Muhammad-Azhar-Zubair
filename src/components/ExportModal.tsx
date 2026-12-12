import React, { useState } from "react";
import { X, Download, Film, Camera, FileText, Square } from "lucide-react";
import {
  SubtitleLanguageMode,
  TributeChapter,
  TRIBUTE_CHAPTERS,
} from "../film/tributeData";
import {
  formatTimecode,
  generateSrtContent,
  getTotalDuration,
} from "../film/timelineMath";
import {
  EXPORT_PRESETS,
  ExportResolutionPreset,
  VideoRecorderHandle,
  downloadTextFile,
  exportStillFramePng,
  startCanvasVideoExport,
} from "../canvas/videoExporter";
import { Mp4StatusesMap } from "./Mp4DownloadStrip";

interface ExportModalProps {
  open: boolean;
  onClose: () => void;
  activeChapter: TributeChapter;
  localTimeSec: number;
  subtitleMode: SubtitleLanguageMode;
  shortsTitle?: string;
  images: Map<string, HTMLImageElement>;
  getAudioStream: () => MediaStream | null;
  onStartPlaybackAudio: () => void;
  mp4Statuses: Mp4StatusesMap;
  onRequestMp4Build: (aspect: "16:9" | "9:16", force?: boolean) => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  open,
  onClose,
  activeChapter,
  localTimeSec,
  subtitleMode,
  shortsTitle,
  images,
  getAudioStream,
  onStartPlaybackAudio,
  mp4Statuses,
  onRequestMp4Build,
}) => {
  const [selectedPresetId, setSelectedPresetId] = useState<string>("yt-4k");
  const [exportScope, setExportScope] = useState<"chapter" | "full">("chapter");
  const [isRecording, setIsRecording] = useState(false);
  const [progress, setProgress] = useState({ elapsed: 0, total: 0 });
  const [downloadReady, setDownloadReady] = useState<{
    url: string;
    filename: string;
  } | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [recorderHandle, setRecorderHandle] =
    useState<VideoRecorderHandle | null>(null);

  if (!open) return null;

  const preset: ExportResolutionPreset =
    EXPORT_PRESETS.find((p) => p.id === selectedPresetId) ?? EXPORT_PRESETS[0];

  const handleStartVideoRender = () => {
    setExportError(null);
    setDownloadReady(null);
    onStartPlaybackAudio();

    const targetChapters =
      exportScope === "chapter" ? [activeChapter] : TRIBUTE_CHAPTERS;

    setIsRecording(true);
    const handle = startCanvasVideoExport({
      preset,
      chapters: targetChapters,
      subtitleMode,
      images,
      audioStream: getAudioStream(),
      shortsTitle: preset.aspect === "9:16" ? shortsTitle : undefined,
      onProgress: (elapsed, total) => setProgress({ elapsed, total }),
      onComplete: (url, filename) => {
        setIsRecording(false);
        setRecorderHandle(null);
        setDownloadReady({ url, filename });
      },
      onError: (msg) => {
        setIsRecording(false);
        setRecorderHandle(null);
        setExportError(msg);
      },
    });
    setRecorderHandle(handle);
  };

  const handleStopEarly = () => {
    recorderHandle?.stop();
  };

  const handleDownloadSrt = (mode: Exclude<SubtitleLanguageMode, "off">) => {
    const targetChapters =
      exportScope === "chapter" ? [activeChapter] : TRIBUTE_CHAPTERS;
    const srt = generateSrtContent(targetChapters, mode);
    downloadTextFile(`hazrat-ali-tribute-${mode}.srt`, srt, "application/x-subrip");
  };

  const fullRuntime = formatTimecode(getTotalDuration(TRIBUTE_CHAPTERS));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Export 4K Video and Subtitles"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-2xl rounded-xl border border-white/15 bg-[#121115] p-6 space-y-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#F4F1EA]">
              Export 4K 60fps Master, Reels & Subtitles
            </h2>
            <p className="mt-1 text-xs text-[#8D8980]">
              Render burned-in English & Urdu subtitles with smooth Urdu voiceover at 4K UHD (16:9) or Vertical 9:16.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close export modal"
            className="rounded-lg p-1.5 text-[#A19D94] hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Direct Full-Length MP4 Downloads */}
        <div className="rounded-lg border border-[#D4AF37]/30 bg-[#09090B] p-4 space-y-3">
          <div>
            <p className="text-sm font-semibold text-[#F4F1EA]">
              Simple Full-Length 4K MP4 Downloads (All 8 Chapters · {fullRuntime})
            </p>
            <p className="text-xs text-[#8D8980]">
              4K UHD · 60fps · ~6.8 Mbps H.264 + AAC .mp4 with burned-in English & Urdu subtitles.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {(["16:9", "9:16"] as const).map((aspect) => {
              const st = mp4Statuses[aspect];
              const label =
                aspect === "16:9"
                  ? "Download YouTube MP4 (16:9)"
                  : "Download Instagram Reel MP4 (9:16)";
              if (st?.state === "ready") {
                return (
                  <a
                    key={aspect}
                    href={st.downloadUrl}
                    download={st.filename}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#D4AF37] px-3.5 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#E5C158]"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{label}</span>
                  </a>
                );
              }
              return (
                <button
                  key={aspect}
                  type="button"
                  disabled={st?.state === "building"}
                  onClick={() => onRequestMp4Build(aspect, false)}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#D4AF37] px-3.5 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#E5C158] disabled:opacity-60 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {st?.state === "building"
                      ? `Preparing ${aspect} MP4 (${st.progressPct}%)...`
                      : label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scope Selector */}
        <div className="space-y-2">
          <span className="text-xs font-medium text-[#A19D94]">
            Render Scope
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              disabled={isRecording}
              onClick={() => setExportScope("chapter")}
              className={`rounded-lg border p-3 text-left transition-colors cursor-pointer ${
                exportScope === "chapter"
                  ? "border-[#D4AF37] bg-[#D4AF37]/12"
                  : "border-white/10 bg-[#09090B] hover:border-white/25"
              }`}
            >
              <p className="text-xs font-semibold text-[#F4F1EA]">
                Active Chapter / Shorts Clip
              </p>
              <p className="mt-0.5 text-xs text-[#8D8980]">
                {activeChapter.titleEn} · {formatTimecode(activeChapter.durationSec)}
              </p>
            </button>
            <button
              type="button"
              disabled={isRecording}
              onClick={() => setExportScope("full")}
              className={`rounded-lg border p-3 text-left transition-colors cursor-pointer ${
                exportScope === "full"
                  ? "border-[#D4AF37] bg-[#D4AF37]/12"
                  : "border-white/10 bg-[#09090B] hover:border-white/25"
              }`}
            >
              <p className="text-xs font-semibold text-[#F4F1EA]">
                Full Documentary Film
              </p>
              <p className="mt-0.5 text-xs text-[#8D8980]">
                All 8 Chapters · {fullRuntime} Runtime
              </p>
            </button>
          </div>
        </div>

        {/* Resolution & Aspect Presets */}
        <div className="space-y-2">
          <span className="text-xs font-medium text-[#A19D94]">
            Resolution & Aspect Ratio
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {EXPORT_PRESETS.map((p) => {
              const active = p.id === selectedPresetId;
              return (
                <button
                  key={p.id}
                  type="button"
                  disabled={isRecording}
                  onClick={() => setSelectedPresetId(p.id)}
                  className={`rounded-lg border p-3 text-left transition-colors cursor-pointer ${
                    active
                      ? "border-[#D4AF37] bg-[#D4AF37]/12"
                      : "border-white/10 bg-[#09090B] hover:border-white/25"
                  }`}
                >
                  <p className="text-xs font-semibold text-[#F4F1EA]">{p.label}</p>
                  <p className="mt-0.5 text-xs text-[#8D8980]">{p.note}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Video Recording Action & Progress */}
        <div className="rounded-lg border border-white/10 bg-[#09090B] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-[#F4F1EA]">
                Animated Video Master (.webm)
              </p>
              <p className="text-xs text-[#8D8980]">
                {preset.width} × {preset.height} · 60fps · ~6.8 Mbps · Mixed Score & Voiceover
              </p>
            </div>
            <div className="flex items-center gap-2">
              {!isRecording ? (
                <button
                  type="button"
                  onClick={handleStartVideoRender}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#E5C158] cursor-pointer whitespace-nowrap"
                >
                  <Film className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Render Video</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleStopEarly}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#C2847A] px-4 py-2 text-xs font-semibold text-[#09090B] hover:opacity-90 cursor-pointer whitespace-nowrap"
                >
                  <Square className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Stop & Save</span>
                </button>
              )}

              <button
                type="button"
                disabled={isRecording}
                onClick={() =>
                  exportStillFramePng({
                    preset,
                    chapter: activeChapter,
                    localTimeSec,
                    subtitleMode,
                    images,
                    shortsTitle: preset.aspect === "9:16" ? shortsTitle : undefined,
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-[#F4F1EA] hover:bg-white/10 cursor-pointer whitespace-nowrap"
              >
                <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                <span>4K Frame PNG</span>
              </button>
            </div>
          </div>

          {isRecording && (
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-mono tabular-nums text-[#E5C158]">
                <span>Rendering frames & capturing audio...</span>
                <span>
                  {formatTimecode(progress.elapsed)} / {formatTimecode(progress.total)}
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full bg-[#D4AF37] transition-all"
                  style={{
                    width: `${
                      progress.total > 0
                        ? Math.min(100, (progress.elapsed / progress.total) * 100)
                        : 0
                    }%`,
                  }}
                />
              </div>
            </div>
          )}

          {downloadReady && (
            <div className="flex items-center justify-between gap-3 rounded-lg border border-[#D4AF37]/40 bg-[#D4AF37]/10 p-3">
              <span className="text-xs text-[#F4F1EA]">
                Video ready: {downloadReady.filename}
              </span>
              <a
                href={downloadReady.url}
                download={downloadReady.filename}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#D4AF37] px-3 py-1.5 text-xs font-semibold text-[#09090B] hover:bg-[#E5C158]"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Download Video</span>
              </a>
            </div>
          )}

          {exportError && (
            <p className="text-xs text-[#E5989B]">{exportError}</p>
          )}
        </div>

        {/* Subtitles Export (.SRT) */}
        <div className="space-y-2 border-t border-white/10 pt-4">
          <div className="flex items-center gap-2 text-xs font-medium text-[#A19D94]">
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Download Synchronized YouTube Subtitles (.SRT)</span>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => handleDownloadSrt("bilingual")}
              className="rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-[#F4F1EA] hover:bg-white/10 cursor-pointer"
            >
              Bilingual EN + Urdu (.SRT)
            </button>
            <button
              type="button"
              onClick={() => handleDownloadSrt("en")}
              className="rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-[#F4F1EA] hover:bg-white/10 cursor-pointer"
            >
              English (.SRT)
            </button>
            <button
              type="button"
              onClick={() => handleDownloadSrt("ur")}
              className="rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-[#F4F1EA] hover:bg-white/10 cursor-pointer"
            >
              Urdu Only (.SRT)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
