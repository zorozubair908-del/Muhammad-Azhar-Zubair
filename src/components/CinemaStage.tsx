import React, { useEffect, useRef } from "react";
import {
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  Maximize2,
} from "lucide-react";
import {
  AspectRatioMode,
  SubtitleLanguageMode,
  TributeChapter,
} from "../film/tributeData";
import { formatTimecode } from "../film/timelineMath";
import { renderCinematicFrame } from "../canvas/cinematicRenderer";

interface CinemaStageProps {
  chapter: TributeChapter;
  prevChapter?: TributeChapter | null;
  chapterIndex: number;
  totalChapters: number;
  localTimeSec: number;
  globalTimeSec: number;
  totalDurationSec: number;
  isPlaying: boolean;
  aspectMode: AspectRatioMode;
  subtitleMode: SubtitleLanguageMode;
  muted: boolean;
  shortsTitle?: string;
  images: Map<string, HTMLImageElement>;
  imagesVersion: number;
  onTogglePlay: () => void;
  onSeekGlobal: (sec: number) => void;
  onPrevChapter: () => void;
  onNextChapter: () => void;
  onChangeAspect: (mode: AspectRatioMode) => void;
  onChangeSubtitles: (mode: SubtitleLanguageMode) => void;
  onToggleMute: () => void;
}

export const CinemaStage: React.FC<CinemaStageProps> = ({
  chapter,
  prevChapter,
  chapterIndex,
  totalChapters,
  localTimeSec,
  globalTimeSec,
  totalDurationSec,
  isPlaying,
  aspectMode,
  subtitleMode,
  muted,
  shortsTitle,
  images,
  imagesVersion,
  onTogglePlay,
  onSeekGlobal,
  onPrevChapter,
  onNextChapter,
  onChangeAspect,
  onChangeSubtitles,
  onToggleMute,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageContainerRef = useRef<HTMLDivElement | null>(null);

  const canvasWidth = aspectMode === "16:9" ? 1280 : 720;
  const canvasHeight = aspectMode === "16:9" ? 720 : 1280;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    renderCinematicFrame({
      ctx,
      width: canvasWidth,
      height: canvasHeight,
      chapter,
      prevChapter,
      localTimeSec,
      chapterProgress:
        chapter.durationSec > 0 ? localTimeSec / chapter.durationSec : 0,
      aspectMode,
      subtitleMode,
      images,
      shortsTitle,
    });
  }, [
    canvasWidth,
    canvasHeight,
    chapter,
    prevChapter,
    localTimeSec,
    aspectMode,
    subtitleMode,
    images,
    imagesVersion,
    shortsTitle,
  ]);

  const handleFullscreen = () => {
    const el = stageContainerRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen();
    } else if (el.requestFullscreen) {
      void el.requestFullscreen();
    }
  };

  return (
    <section
      id="theater"
      aria-label="Cinematic Tribute Theater"
      className="space-y-4"
    >
      {/* Clean unboxed editorial metadata strip */}
      <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-white/10 pb-3">
        <div>
          <p className="text-xs font-medium tracking-wider uppercase text-[#D4AF37]">
            Chapter {String(chapterIndex + 1).padStart(2, "0")} of{" "}
            {String(totalChapters).padStart(2, "0")} · {chapter.milestoneDate} ·{" "}
            {chapter.milestoneLocation}
          </p>
          <h1 className="font-display mt-1 text-2xl sm:text-3xl font-semibold text-[#F4F1EA]">
            {shortsTitle ?? chapter.titleEn}
          </h1>
        </div>
        <p className="font-urdu text-base sm:text-lg text-[#D6D0C4]" dir="rtl">
          {chapter.titleUr}
        </p>
      </div>

      {/* Viewport Frame: 16:9 YouTube Master OR 9:16 Vertical Shorts/Reels */}
      <div
        ref={stageContainerRef}
        className="relative flex w-full items-center justify-center rounded-xl border border-white/10 bg-[#050507] p-2 sm:p-4"
      >
        <div
          className={
            aspectMode === "16:9"
              ? "relative w-full aspect-video overflow-hidden rounded-lg bg-black"
              : "relative w-full max-w-[360px] aspect-[9/16] overflow-hidden rounded-lg bg-black ring-1 ring-white/15"
          }
        >
          <canvas
            ref={canvasRef}
            width={canvasWidth}
            height={canvasHeight}
            data-testid="tribute-canvas"
            data-aspect={aspectMode}
            data-playing={String(isPlaying)}
            className="h-full w-full block object-contain"
          />
        </div>
      </div>

      {/* Transport & Studio Controls Bar */}
      <div className="rounded-xl border border-white/10 bg-[#121115] p-3 sm:p-4 space-y-3">
        {/* Timeline Scrubber */}
        <div className="flex items-center gap-3">
          <span
            data-testid="timecode-display"
            className="font-mono tabular-nums text-xs text-[#D6D0C4] min-w-[44px]"
          >
            {formatTimecode(globalTimeSec)}
          </span>
          <input
            type="range"
            min={0}
            max={Math.max(1, totalDurationSec)}
            step={0.1}
            value={Math.min(globalTimeSec, totalDurationSec)}
            onChange={(e) => onSeekGlobal(Number(e.target.value))}
            aria-label="Film timeline scrubber"
            className="h-1.5 w-full cursor-pointer accent-[#D4AF37] bg-white/15 rounded-lg"
          />
          <span className="font-mono tabular-nums text-xs text-[#8D8980] min-w-[44px] text-right">
            {formatTimecode(totalDurationSec)}
          </span>
        </div>

        {/* Playback + Format + Subtitle Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Transport Buttons */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onTogglePlay}
              className="inline-flex items-center gap-2 rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#E5C158] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {isPlaying ? (
                <>
                  <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Play Tribute</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onPrevChapter}
              aria-label="Previous chapter"
              className="rounded-lg border border-white/10 bg-white/5 p-2 text-[#D6D0C4] hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
            >
              <SkipBack className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onNextChapter}
              aria-label="Next chapter"
              className="rounded-lg border border-white/10 bg-white/5 p-2 text-[#D6D0C4] hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
            >
              <SkipForward className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? "Unmute soundscape" : "Mute soundscape"}
              className="rounded-lg border border-white/10 bg-white/5 p-2 text-[#D6D0C4] hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
            >
              {muted ? (
                <VolumeX className="h-4 w-4 text-[#C2847A]" aria-hidden="true" />
              ) : (
                <Volume2 className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={handleFullscreen}
              aria-label="Toggle fullscreen theater"
              className="rounded-lg border border-white/10 bg-white/5 p-2 text-[#D6D0C4] hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
            >
              <Maximize2 className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Aspect Ratio + Subtitle Mode Segmented Selectors */}
          <div className="flex flex-wrap items-center gap-3">
            <div
              role="group"
              aria-label="Aspect ratio mode"
              className="flex items-center gap-1 rounded-lg bg-[#09090B] p-1 border border-white/10"
            >
              <button
                type="button"
                onClick={() => onChangeAspect("16:9")}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  aspectMode === "16:9"
                    ? "bg-[#D4AF37] text-[#09090B]"
                    : "text-[#A19D94] hover:text-[#F4F1EA]"
                }`}
              >
                16:9 YouTube 4K
              </button>
              <button
                type="button"
                onClick={() => onChangeAspect("9:16")}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  aspectMode === "9:16"
                    ? "bg-[#D4AF37] text-[#09090B]"
                    : "text-[#A19D94] hover:text-[#F4F1EA]"
                }`}
              >
                9:16 Shorts & Reels
              </button>
            </div>

            <div
              role="group"
              aria-label="Subtitle language"
              className="flex items-center gap-1 rounded-lg bg-[#09090B] p-1 border border-white/10"
            >
              {(
                [
                  { id: "bilingual", label: "Bilingual" },
                  { id: "en", label: "English" },
                  { id: "ur", label: "Urdu" },
                  { id: "off", label: "Off" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeSubtitles(opt.id)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    subtitleMode === opt.id
                      ? "bg-white/15 text-[#F4F1EA]"
                      : "text-[#8D8980] hover:text-[#F4F1EA]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
