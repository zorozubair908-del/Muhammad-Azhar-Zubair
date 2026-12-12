import React from "react";
import { AspectRatioMode, ShortsClip, TributeChapter } from "../film/tributeData";
import { formatTimecode, getTotalDuration } from "../film/timelineMath";

interface StudioTimelineProps {
  chapters: TributeChapter[];
  shortsClips: ShortsClip[];
  activeChapterId: string;
  activeShortsId: string | null;
  aspectMode: AspectRatioMode;
  onSelectChapter: (chapterId: string) => void;
  onSelectShortsClip: (clip: ShortsClip) => void;
}

export const StudioTimeline: React.FC<StudioTimelineProps> = ({
  chapters,
  shortsClips,
  activeChapterId,
  activeShortsId,
  aspectMode,
  onSelectChapter,
  onSelectShortsClip,
}) => {
  const totalSec = getTotalDuration(chapters);
  const mins = Math.floor(totalSec / 60);
  const secs = Math.floor(totalSec % 60);
  return (
    <aside className="space-y-6">
      {/* Full Documentary Chapters */}
      <div className="rounded-xl border border-white/10 bg-[#121115] p-4 sm:p-5">
        <div className="flex items-baseline justify-between gap-3 border-b border-white/10 pb-3">
          <h2 className="font-display text-xl font-semibold text-[#F4F1EA]">
            Documentary Chapters
          </h2>
          <span className="font-mono tabular-nums text-xs text-[#8D8980]">
            {chapters.length} Chapters · {mins}m {String(secs).padStart(2, "0")}s
          </span>
        </div>

        <div className="mt-3 divide-y divide-white/8">
          {chapters.map((ch) => {
            const isActive = ch.id === activeChapterId && activeShortsId === null;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => onSelectChapter(ch.id)}
                className={`w-full text-left py-3 px-2.5 rounded-lg transition-colors cursor-pointer flex items-start justify-between gap-3 ${
                  isActive
                    ? "bg-[#D4AF37]/12 text-[#F4F1EA]"
                    : "hover:bg-white/5 text-[#A19D94]"
                }`}
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 text-xs">
                    <span
                      className={`font-mono tabular-nums ${
                        isActive ? "text-[#E5C158] font-medium" : "text-[#8D8980]"
                      }`}
                    >
                      {String(ch.index).padStart(2, "0")}
                    </span>
                    <span aria-hidden="true" className="text-white/25">
                      ·
                    </span>
                    <span className="truncate text-[#8D8980]">
                      {ch.milestoneDate}
                    </span>
                  </div>
                  <p
                    className={`text-sm font-medium leading-snug ${
                      isActive ? "text-[#F4F1EA]" : "text-[#D6D0C4]"
                    }`}
                  >
                    {ch.titleEn}
                  </p>
                </div>
                <span className="font-mono tabular-nums text-xs text-[#8D8980] shrink-0 pt-0.5">
                  {formatTimecode(ch.durationSec)}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Curated 9:16 Vertical Shorts & Reels Cuts */}
      <div
        id="shorts"
        className="rounded-xl border border-white/10 bg-[#121115] p-4 sm:p-5"
      >
        <div className="flex items-baseline justify-between gap-3 border-b border-white/10 pb-3">
          <h2 className="font-display text-xl font-semibold text-[#F4F1EA]">
            Shorts & Reels Cuts
          </h2>
          <span className="text-xs text-[#D4AF37]">
            {aspectMode === "9:16" ? "9:16 Active" : "9:16 Portrait"}
          </span>
        </div>

        <p className="mt-2.5 text-xs text-[#8D8980] leading-relaxed">
          Pre-framed vertical tribute cuts tailored for YouTube Shorts and Instagram Reels with centered Urdu and English captions.
        </p>

        <div className="mt-3 divide-y divide-white/8">
          {shortsClips.map((clip, i) => {
            const isSelected = activeShortsId === clip.id;
            return (
              <button
                key={clip.id}
                type="button"
                onClick={() => onSelectShortsClip(clip)}
                className={`w-full text-left py-3 px-2.5 rounded-lg transition-colors cursor-pointer flex items-start justify-between gap-3 ${
                  isSelected
                    ? "bg-[#D4AF37]/14 text-[#F4F1EA]"
                    : "hover:bg-white/5 text-[#A19D94]"
                }`}
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 text-xs text-[#8D8980]">
                    <span className="font-mono tabular-nums">
                      R{String(i + 1).padStart(2, "0")}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{clip.tag}</span>
                  </div>
                  <p className="text-sm font-medium text-[#F4F1EA]">
                    {clip.titleEn}
                  </p>
                  <p className="text-xs text-[#8D8980]">{clip.hookEn}</p>
                </div>
                <span className="font-mono tabular-nums text-xs text-[#8D8980] shrink-0">
                  {formatTimecode(clip.durationSec)}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </aside>
  );
};
