import React from "react";
import { TributeChapter } from "../film/tributeData";
import { formatTimecode } from "../film/timelineMath";

interface PoetryArchiveProps {
  chapter: TributeChapter;
  chapterStartSec: number;
  localTimeSec: number;
  onSeekGlobal: (sec: number) => void;
}

export const PoetryArchive: React.FC<PoetryArchiveProps> = ({
  chapter,
  chapterStartSec,
  localTimeSec,
  onSeekGlobal,
}) => {
  return (
    <section
      id="verses"
      aria-label="Poetic Verses and Historical Milestones"
      className="rounded-xl border border-white/10 bg-[#121115] p-5 sm:p-6 space-y-6"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <p className="text-xs font-medium text-[#D4AF37]">
            Historical Milestone · {chapter.milestoneDate} · {chapter.milestoneLocation}
          </p>
          <h2 className="font-display mt-1 text-2xl font-semibold text-[#F4F1EA]">
            Poetic Verses & Bilingual Script
          </h2>
        </div>
        <span className="text-xs text-[#8D8980]">
          Strictly symbolic & architectural cinematography
        </span>
      </div>

      {/* Featured Poetic Couplet + Historical Context */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-4 border-b lg:border-b-0 lg:border-r border-white/10 pb-5 lg:pb-0 lg:pr-6">
          <p className="font-display text-xl sm:text-2xl italic text-[#F3D98B] leading-relaxed">
            “{chapter.poeticCoupletEn}”
          </p>
          <p
            dir="rtl"
            className="font-urdu text-lg sm:text-xl text-[#F4F1EA]"
          >
            {chapter.poeticCoupletUr}
          </p>
        </div>

        <div className="lg:col-span-5 space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#A19D94]">
            Historical Context
          </h3>
          <p className="text-sm text-[#D6D0C4] leading-relaxed">
            {chapter.historicalNote}
          </p>
        </div>
      </div>

      {/* Synchronized Cue Transcript */}
      <div className="space-y-2 border-t border-white/10 pt-5">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#A19D94]">
          Synchronized Subtitles & Narration Cues
        </h3>
        <div className="divide-y divide-white/8">
          {chapter.cues.map((cue) => {
            const isActive =
              localTimeSec >= cue.startSec && localTimeSec <= cue.endSec;
            return (
              <button
                key={cue.id}
                type="button"
                onClick={() => onSeekGlobal(chapterStartSec + cue.startSec + 0.05)}
                className={`w-full text-left py-3 px-3 rounded-lg transition-colors cursor-pointer grid grid-cols-1 md:grid-cols-12 gap-3 items-baseline ${
                  isActive ? "bg-[#D4AF37]/12" : "hover:bg-white/5"
                }`}
              >
                <div className="md:col-span-2 flex items-center gap-2 text-xs font-mono tabular-nums text-[#8D8980]">
                  <span className={isActive ? "text-[#E5C158]" : ""}>
                    {formatTimecode(chapterStartSec + cue.startSec)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="capitalize">{cue.speakerType}</span>
                </div>
                <div className="md:col-span-5 text-sm text-[#F4F1EA] leading-relaxed">
                  {cue.en}
                </div>
                <div
                  dir="rtl"
                  className="md:col-span-5 font-urdu text-sm text-[#D6D0C4] text-right"
                >
                  {cue.ur}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
