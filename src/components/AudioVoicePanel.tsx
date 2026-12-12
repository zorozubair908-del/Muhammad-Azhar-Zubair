import React from "react";
import { Mic, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { MixerLevels } from "../audio/soundscapeEngine";
import { TributeChapter } from "../film/tributeData";

export type VoiceoverStatus = "idle" | "generating" | "ready" | "error";
export type VoiceoverLanguage = "ur" | "en";

interface AudioVoicePanelProps {
  chapter: TributeChapter;
  levels: MixerLevels;
  selectedVoice: string;
  voiceoverLanguage: VoiceoverLanguage;
  voiceoverStatus: VoiceoverStatus;
  voiceoverError: string | null;
  readyChaptersCount: number;
  totalChaptersCount: number;
  onChangeLevel: (key: keyof Omit<MixerLevels, "muted">, value: number) => void;
  onChangeVoice: (voice: string) => void;
  onChangeLanguage: (lang: VoiceoverLanguage) => void;
  onSynthesizeCurrent: () => void;
  onSynthesizeAll: () => void;
}

const VOICES = [
  { id: "Charon", label: "Charon · Deep Commanding Baritone (Ba-Raub)" },
  { id: "Fenrir", label: "Fenrir · Resonant Elder Narrator" },
  { id: "Kore", label: "Kore · Smooth Contemplative Voice" },
];

export const AudioVoicePanel: React.FC<AudioVoicePanelProps> = ({
  chapter,
  levels,
  selectedVoice,
  voiceoverLanguage,
  voiceoverStatus,
  voiceoverError,
  readyChaptersCount,
  totalChaptersCount,
  onChangeLevel,
  onChangeVoice,
  onChangeLanguage,
  onSynthesizeCurrent,
  onSynthesizeAll,
}) => {
  const activeScript =
    voiceoverLanguage === "ur"
      ? chapter.narrationScriptUr
      : chapter.narrationScriptEn;

  return (
    <section
      id="audio"
      aria-label="Sound Design and Voiceover Studio"
      className="rounded-xl border border-white/10 bg-[#121115] p-5 sm:p-6 space-y-6"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#F4F1EA]">
            Sound Design & Profound Voiceover
          </h2>
          <p className="mt-1 text-xs text-[#8D8980]">
            Adaptive D-Hijaz orchestral drone, frame-drum pulse, sanctuary wind ambience, and smooth baritone Urdu & English narration with automatic music ducking.
          </p>
        </div>
        <span className="font-mono tabular-nums text-xs text-[#D4AF37]">
          Voiceovers Ready: {readyChaptersCount}/{totalChaptersCount}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Soundscape Mixer */}
        <div className="space-y-4">
          <h3 className="text-sm font-semibold text-[#F4F1EA]">
            Acoustic Mix Levels
          </h3>

          <div className="space-y-3">
            <label className="block space-y-1.5">
              <div className="flex justify-between text-xs text-[#A19D94]">
                <span>Emotional Score (Maqam Hijaz Strings & Drone)</span>
                <span className="font-mono tabular-nums">
                  {Math.round(levels.music * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={levels.music}
                onChange={(e) => onChangeLevel("music", Number(e.target.value))}
                className="h-1.5 w-full cursor-pointer accent-[#D4AF37] bg-white/15 rounded-lg"
              />
            </label>

            <label className="block space-y-1.5">
              <div className="flex justify-between text-xs text-[#A19D94]">
                <span>Sanctuary & Desert Wind Ambience</span>
                <span className="font-mono tabular-nums">
                  {Math.round(levels.ambience * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={levels.ambience}
                onChange={(e) => onChangeLevel("ambience", Number(e.target.value))}
                className="h-1.5 w-full cursor-pointer accent-[#D4AF37] bg-white/15 rounded-lg"
              />
            </label>

            <label className="block space-y-1.5">
              <div className="flex justify-between text-xs text-[#A19D94]">
                <span>Narrator Voiceover</span>
                <span className="font-mono tabular-nums">
                  {Math.round(levels.voiceover * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={levels.voiceover}
                onChange={(e) =>
                  onChangeLevel("voiceover", Number(e.target.value))
                }
                className="h-1.5 w-full cursor-pointer accent-[#D4AF37] bg-white/15 rounded-lg"
              />
            </label>
          </div>
        </div>

        {/* Studio Voiceover Synthesis */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-[#F4F1EA]">
              Studio Narration Synthesis
            </h3>

            <div
              role="group"
              aria-label="Voiceover language"
              className="flex items-center gap-1 rounded-lg bg-[#09090B] p-1 border border-white/10"
            >
              <button
                type="button"
                onClick={() => onChangeLanguage("ur")}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  voiceoverLanguage === "ur"
                    ? "bg-[#D4AF37] text-[#09090B]"
                    : "text-[#A19D94] hover:text-[#F4F1EA]"
                }`}
              >
                Urdu (Ba-Raub)
              </button>
              <button
                type="button"
                onClick={() => onChangeLanguage("en")}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  voiceoverLanguage === "en"
                    ? "bg-[#D4AF37] text-[#09090B]"
                    : "text-[#A19D94] hover:text-[#F4F1EA]"
                }`}
              >
                English
              </button>
            </div>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs text-[#A19D94]">Narrator Persona</span>
            <select
              value={selectedVoice}
              onChange={(e) => onChangeVoice(e.target.value)}
              className="w-full rounded-lg border border-white/12 bg-[#09090B] px-3 py-2 text-xs text-[#F4F1EA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
            >
              {VOICES.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label}
                </option>
              ))}
            </select>
          </label>

          <p
            dir={voiceoverLanguage === "ur" ? "rtl" : "ltr"}
            className={`border border-white/8 rounded-lg bg-[#09090B]/70 p-3.5 ${
              voiceoverLanguage === "ur"
                ? "font-urdu text-sm text-[#F4F1EA] text-right"
                : "text-xs text-[#A19D94] leading-relaxed"
            }`}
          >
            {activeScript}
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={voiceoverStatus === "generating"}
              onClick={onSynthesizeCurrent}
              className="inline-flex items-center gap-2 rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#E5C158] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {voiceoverStatus === "generating" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Mic className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>
                {voiceoverStatus === "generating"
                  ? "Synthesizing Voiceover..."
                  : `Generate ${voiceoverLanguage === "ur" ? "Urdu" : "English"} Voiceover · Ch. ${String(chapter.index).padStart(2, "0")}`}
              </span>
            </button>

            <button
              type="button"
              disabled={voiceoverStatus === "generating"}
              onClick={onSynthesizeAll}
              className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-[#F4F1EA] hover:bg-white/10 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>Synthesize All 8 Chapters</span>
            </button>
          </div>

          {voiceoverStatus === "ready" && (
            <p className="flex items-center gap-2 text-xs text-[#A3C9A8]">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                Studio voiceover synced for Chapter {String(chapter.index).padStart(2, "0")}. Press Play Tribute to audition or Rebuild MP4 to bake it into your download.
              </span>
            </p>
          )}

          {voiceoverStatus === "error" && voiceoverError && (
            <p className="flex items-start gap-2 text-xs text-[#E5989B]">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{voiceoverError}</span>
            </p>
          )}
        </div>
      </div>
    </section>
  );
};
