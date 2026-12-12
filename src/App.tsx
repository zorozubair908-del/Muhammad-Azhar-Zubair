/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AspectRatioMode,
  SHORTS_CLIPS,
  ShortsClip,
  SubtitleLanguageMode,
  TRIBUTE_CHAPTERS,
  VO_LEAD_IN_SEC,
} from "./film/tributeData";
import {
  getChapterAtTime,
  getChapterStartTimes,
  getTotalDuration,
} from "./film/timelineMath";
import { MixerLevels, SoundscapeEngine } from "./audio/soundscapeEngine";
import { TopBar } from "./components/TopBar";
import { CinemaStage } from "./components/CinemaStage";
import { StudioTimeline } from "./components/StudioTimeline";
import {
  AudioVoicePanel,
  VoiceoverLanguage,
  VoiceoverStatus,
} from "./components/AudioVoicePanel";
import { PoetryArchive } from "./components/PoetryArchive";
import { ExportModal } from "./components/ExportModal";
import { Mp4DownloadStrip, useMp4Downloads } from "./components/Mp4DownloadStrip";

export default function App() {
  const totalDurationSec = useMemo(
    () => getTotalDuration(TRIBUTE_CHAPTERS),
    []
  );
  const chapterStarts = useMemo(
    () => getChapterStartTimes(TRIBUTE_CHAPTERS),
    []
  );

  const [globalTimeSec, setGlobalTimeSec] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(() => {
    if (typeof window !== "undefined") {
      return new URLSearchParams(window.location.search).get("autostart") === "1";
    }
    return false;
  });
  const [aspectMode, setAspectMode] = useState<AspectRatioMode>("16:9");
  const [subtitleMode, setSubtitleMode] =
    useState<SubtitleLanguageMode>("bilingual");
  const [activeShortsId, setActiveShortsId] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<
    "theater" | "shorts" | "verses" | "audio"
  >("theater");
  const [exportOpen, setExportOpen] = useState<boolean>(false);
  const { statuses: mp4Statuses, requestBuild: requestMp4Build } =
    useMp4Downloads();

  const [mixerLevels, setMixerLevels] = useState<MixerLevels>({
    music: 0.72,
    ambience: 0.45,
    voiceover: 0.95,
    muted: false,
  });
  const [selectedVoice, setSelectedVoice] = useState<string>("Charon");
  const [voiceoverLanguage, setVoiceoverLanguage] =
    useState<VoiceoverLanguage>("ur");
  const [voiceoverStatus, setVoiceoverStatus] =
    useState<VoiceoverStatus>("idle");
  const [voiceoverError, setVoiceoverError] = useState<string | null>(null);
  const [readyChapters, setReadyChapters] = useState<Set<string>>(
    () => new Set()
  );

  // Preload photographic symbolic assets once
  const [imagesLoadedTick, setImagesLoadedTick] = useState(0);
  const imagesRef = useRef<Map<string, HTMLImageElement>>(new Map());
  useEffect(() => {
    const uniqueSrcs = Array.from(
      new Set(
        TRIBUTE_CHAPTERS.map((c) => c.imageSrc).filter(
          (s): s is string => Boolean(s)
        )
      )
    );
    uniqueSrcs.forEach((src) => {
      if (imagesRef.current.has(src)) return;
      const img = new Image();
      img.onload = () => setImagesLoadedTick((n) => n + 1);
      img.src = src;
      imagesRef.current.set(src, img);
    });
  }, []);

  // Audio engine lifecycle
  const audioRef = useRef<SoundscapeEngine | null>(null);
  const getAudio = useCallback(() => {
    if (!audioRef.current) {
      audioRef.current = new SoundscapeEngine();
      audioRef.current.setLevels(mixerLevels);
    }
    return audioRef.current;
  }, [mixerLevels]);

  useEffect(() => {
    return () => {
      audioRef.current?.dispose();
      audioRef.current = null;
    };
  }, []);

  const position = useMemo(
    () => getChapterAtTime(TRIBUTE_CHAPTERS, globalTimeSec),
    [globalTimeSec]
  );

  // Keep imagesLoadedTick referenced so initial image load triggers re-paint
  void imagesLoadedTick;

  const activeShortsClip = useMemo(
    () => SHORTS_CLIPS.find((c) => c.id === activeShortsId) ?? null,
    [activeShortsId]
  );

  // Sync server-cached voiceovers list for current language
  useEffect(() => {
    let active = true;
    fetch(`/api/voiceover/cached?language=${voiceoverLanguage}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { chapterIds?: string[] } | null) => {
        if (!active || !data?.chapterIds) return;
        setReadyChapters(new Set(data.chapterIds));
        if (data.chapterIds.includes(position.chapter.id)) {
          setVoiceoverStatus("ready");
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [voiceoverLanguage, position.chapter.id]);

  const ensureVoiceoverLoadedAndPlay = useCallback(
    async (chapterId: string, offsetSec: number) => {
      const engine = audioRef.current;
      if (!engine) return;
      const key = `${chapterId}:${voiceoverLanguage}`;
      if (engine.hasCachedVoiceover(key)) {
        engine.playCachedVoiceover(key, offsetSec, VO_LEAD_IN_SEC);
        return;
      }
      if (!readyChapters.has(chapterId)) {
        engine.stopVoiceover();
        return;
      }
      try {
        const res = await fetch(
          `/api/voiceover/audio/${encodeURIComponent(chapterId)}?language=${voiceoverLanguage}`
        );
        if (!res.ok) return;
        const data = (await res.json()) as { audioBase64?: string };
        if (data.audioBase64) {
          await engine.decodeAndCacheVoiceover(key, data.audioBase64);
          if (isPlayingRef.current) {
            engine.playCachedVoiceover(key, offsetSec, VO_LEAD_IN_SEC);
          }
        }
      } catch {
        // ignore transient audio fetch error
      }
    },
    [voiceoverLanguage, readyChapters]
  );

  // Sync audio mood & chapter transition chimes/voiceover when chapter changes during playback
  const lastChapterIdRef = useRef<string>(position.chapter.id);
  useEffect(() => {
    const engine = audioRef.current;
    if (!engine) return;
    engine.setMood(position.chapter.mood);

    if (lastChapterIdRef.current !== position.chapter.id) {
      lastChapterIdRef.current = position.chapter.id;
      if (isPlaying) {
        engine.playTransitionChime();
        void ensureVoiceoverLoadedAndPlay(
          position.chapter.id,
          position.localTimeSec
        );
      }
    }
  }, [
    position.chapter.id,
    position.chapter.mood,
    position.localTimeSec,
    isPlaying,
    ensureVoiceoverLoadedAndPlay,
  ]);

  // Animation playback loop
  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;

  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - lastTs) / 1000);
      lastTs = now;
      setGlobalTimeSec((prev) => {
        const next = prev + dt;
        if (next >= totalDurationSec) {
          setIsPlaying(false);
          audioRef.current?.pause();
          return totalDurationSec;
        }
        return next;
      });
      if (isPlayingRef.current) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, totalDurationSec]);

  const handleTogglePlay = useCallback(() => {
    const engine = getAudio();
    setIsPlaying((prev) => {
      const next = !prev;
      if (next) {
        const restarting = globalTimeSec >= totalDurationSec - 0.1;
        const targetPos = restarting
          ? getChapterAtTime(TRIBUTE_CHAPTERS, 0)
          : position;
        if (restarting) {
          setGlobalTimeSec(0);
          lastChapterIdRef.current = targetPos.chapter.id;
        }
        engine.setMood(targetPos.chapter.mood);
        engine.start();
        void ensureVoiceoverLoadedAndPlay(
          targetPos.chapter.id,
          targetPos.localTimeSec
        );
      } else {
        engine.pause();
      }
      return next;
    });
  }, [
    getAudio,
    globalTimeSec,
    totalDurationSec,
    position,
    ensureVoiceoverLoadedAndPlay,
  ]);

  const handleSeekGlobal = useCallback(
    (sec: number) => {
      const clamped = Math.max(0, Math.min(totalDurationSec, sec));
      setGlobalTimeSec(clamped);
      const nextPos = getChapterAtTime(TRIBUTE_CHAPTERS, clamped);
      if (audioRef.current && isPlaying) {
        void ensureVoiceoverLoadedAndPlay(
          nextPos.chapter.id,
          nextPos.localTimeSec
        );
      }
    },
    [totalDurationSec, isPlaying, ensureVoiceoverLoadedAndPlay]
  );

  const handleSelectChapter = useCallback(
    (chapterId: string) => {
      const idx = TRIBUTE_CHAPTERS.findIndex((c) => c.id === chapterId);
      if (idx === -1) return;
      setActiveShortsId(null);
      handleSeekGlobal(chapterStarts[idx]);
    },
    [chapterStarts, handleSeekGlobal]
  );

  const handleSelectShortsClip = useCallback(
    (clip: ShortsClip) => {
      const idx = TRIBUTE_CHAPTERS.findIndex(
        (c) => c.id === clip.sourceChapterId
      );
      if (idx === -1) return;
      setAspectMode("9:16");
      setActiveShortsId(clip.id);
      handleSeekGlobal(chapterStarts[idx]);
    },
    [chapterStarts, handleSeekGlobal]
  );

  const handlePrevChapter = useCallback(() => {
    const prevIdx = Math.max(0, position.chapterIndex - 1);
    setActiveShortsId(null);
    handleSeekGlobal(chapterStarts[prevIdx]);
  }, [position.chapterIndex, chapterStarts, handleSeekGlobal]);

  const handleNextChapter = useCallback(() => {
    const nextIdx = Math.min(
      TRIBUTE_CHAPTERS.length - 1,
      position.chapterIndex + 1
    );
    setActiveShortsId(null);
    handleSeekGlobal(chapterStarts[nextIdx]);
  }, [position.chapterIndex, chapterStarts, handleSeekGlobal]);

  const handleChangeLevel = useCallback(
    (key: keyof Omit<MixerLevels, "muted">, value: number) => {
      setMixerLevels((prev) => {
        const next = { ...prev, [key]: value };
        audioRef.current?.setLevels(next);
        return next;
      });
    },
    []
  );

  const handleToggleMute = useCallback(() => {
    setMixerLevels((prev) => {
      const next = { ...prev, muted: !prev.muted };
      getAudio().setLevels(next);
      return next;
    });
  }, [getAudio]);

  const synthesizeChapterVoiceover = useCallback(
    async (
      chapterId: string,
      script: string,
      voice: string,
      lang: VoiceoverLanguage
    ) => {
      const cacheKey = `${chapterId}:${lang}`;
      const engine = getAudio();

      const res = await fetch("/api/voiceover", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chapterId,
          language: lang,
          text: script,
          voiceName: voice,
          style:
            lang === "ur"
              ? "Deep, commanding, dignified (ba-raub) Urdu documentary narrator with warm baritone resonance, smooth unhurried cadence, clear Urdu pronunciation, and reverent poetic gravity"
              : "Deep, solemn, reverent documentary narrator with measured poetic cadence and emotional gravity",
        }),
      });
      const data = (await res.json()) as {
        audioBase64?: string;
        error?: string;
      };
      if (!res.ok || !data.audioBase64) {
        throw new Error(data.error || "Voiceover synthesis failed.");
      }
      await engine.decodeAndCacheVoiceover(cacheKey, data.audioBase64);
      setReadyChapters((prev) => new Set(prev).add(chapterId));
    },
    [getAudio]
  );

  const handleSynthesizeCurrent = useCallback(async () => {
    setVoiceoverStatus("generating");
    setVoiceoverError(null);
    const script =
      voiceoverLanguage === "ur"
        ? position.chapter.narrationScriptUr
        : position.chapter.narrationScriptEn;
    try {
      await synthesizeChapterVoiceover(
        position.chapter.id,
        script,
        selectedVoice,
        voiceoverLanguage
      );
      setVoiceoverStatus("ready");
      if (isPlaying) {
        getAudio().playCachedVoiceover(
          `${position.chapter.id}:${voiceoverLanguage}`,
          position.localTimeSec,
          VO_LEAD_IN_SEC
        );
      }
    } catch (err: unknown) {
      setVoiceoverStatus("error");
      setVoiceoverError(
        err instanceof Error ? err.message : "Could not synthesize voiceover."
      );
    }
  }, [
    synthesizeChapterVoiceover,
    position.chapter.id,
    position.chapter.narrationScriptUr,
    position.chapter.narrationScriptEn,
    position.localTimeSec,
    selectedVoice,
    voiceoverLanguage,
    isPlaying,
    getAudio,
  ]);

  const handleSynthesizeAll = useCallback(async () => {
    setVoiceoverStatus("generating");
    setVoiceoverError(null);
    try {
      for (const ch of TRIBUTE_CHAPTERS) {
        const script =
          voiceoverLanguage === "ur"
            ? ch.narrationScriptUr
            : ch.narrationScriptEn;
        for (let attempt = 1; attempt <= 2; attempt++) {
          try {
            await synthesizeChapterVoiceover(
              ch.id,
              script,
              selectedVoice,
              voiceoverLanguage
            );
            break;
          } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : "";
            if (attempt === 1 && (msg.includes("429") || msg.includes("RESOURCE_EXHAUSTED"))) {
              await new Promise((r) => setTimeout(r, 38_000));
              continue;
            }
            throw err;
          }
        }
      }
      setVoiceoverStatus("ready");
    } catch (err: unknown) {
      setVoiceoverStatus("error");
      setVoiceoverError(
        err instanceof Error ? err.message : "Could not synthesize voiceovers."
      );
    }
  }, [synthesizeChapterVoiceover, selectedVoice, voiceoverLanguage]);

  const handleNavigate = useCallback(
    (section: "theater" | "shorts" | "verses" | "audio") => {
      setActiveSection(section);
      if (section === "shorts") {
        setAspectMode("9:16");
      } else if (section === "theater") {
        setAspectMode("16:9");
        setActiveShortsId(null);
      }
      const el = document.getElementById(section);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    },
    []
  );

  return (
    <div className="min-h-screen bg-[#09090B] text-[#F4F1EA]">
      <TopBar
        activeSection={activeSection}
        onNavigate={handleNavigate}
        onOpenExport={() => setExportOpen(true)}
      />

      <main className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8 space-y-8">
        {/* Primary Theater + Chapters / Reels Rail */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <div className="xl:col-span-8">
            <CinemaStage
              chapter={position.chapter}
              prevChapter={
                position.chapterIndex > 0
                  ? TRIBUTE_CHAPTERS[position.chapterIndex - 1]
                  : null
              }
              chapterIndex={position.chapterIndex}
              totalChapters={TRIBUTE_CHAPTERS.length}
              localTimeSec={position.localTimeSec}
              globalTimeSec={globalTimeSec}
              totalDurationSec={totalDurationSec}
              isPlaying={isPlaying}
              aspectMode={aspectMode}
              subtitleMode={subtitleMode}
              muted={mixerLevels.muted}
              shortsTitle={activeShortsClip?.titleEn}
              images={imagesRef.current}
              imagesVersion={imagesLoadedTick}
              onTogglePlay={handleTogglePlay}
              onSeekGlobal={handleSeekGlobal}
              onPrevChapter={handlePrevChapter}
              onNextChapter={handleNextChapter}
              onChangeAspect={(mode) => {
                setAspectMode(mode);
                if (mode === "16:9") setActiveShortsId(null);
              }}
              onChangeSubtitles={setSubtitleMode}
              onToggleMute={handleToggleMute}
            />

            <Mp4DownloadStrip
              statuses={mp4Statuses}
              onRequestBuild={requestMp4Build}
            />
          </div>

          <div className="xl:col-span-4">
            <StudioTimeline
              chapters={TRIBUTE_CHAPTERS}
              shortsClips={SHORTS_CLIPS}
              activeChapterId={position.chapter.id}
              activeShortsId={activeShortsId}
              aspectMode={aspectMode}
              onSelectChapter={handleSelectChapter}
              onSelectShortsClip={handleSelectShortsClip}
            />
          </div>
        </div>

        {/* Poetic Verses & Historical Milestones */}
        <PoetryArchive
          chapter={position.chapter}
          chapterStartSec={position.chapterStartSec}
          localTimeSec={position.localTimeSec}
          onSeekGlobal={handleSeekGlobal}
        />

        {/* Sound Design & Voiceover Synthesis */}
        <AudioVoicePanel
          chapter={position.chapter}
          levels={mixerLevels}
          selectedVoice={selectedVoice}
          voiceoverLanguage={voiceoverLanguage}
          voiceoverStatus={voiceoverStatus}
          voiceoverError={voiceoverError}
          readyChaptersCount={readyChapters.size}
          totalChaptersCount={TRIBUTE_CHAPTERS.length}
          onChangeLevel={handleChangeLevel}
          onChangeVoice={(v) => {
            setSelectedVoice(v);
            setVoiceoverStatus("idle");
          }}
          onChangeLanguage={(lang) => {
            setVoiceoverLanguage(lang);
            setVoiceoverStatus("idle");
          }}
          onSynthesizeCurrent={handleSynthesizeCurrent}
          onSynthesizeAll={handleSynthesizeAll}
        />

        <footer className="border-t border-white/10 pt-6 pb-8 flex flex-wrap items-center justify-between gap-4 text-xs text-[#8D8980]">
          <span>
            Asadullah Tribute Film Studio · Hazrat Ali ibn Abi Talib (AS)
          </span>
          <span>
            Aniconic Symbolic & Architectural Visuals · 4K 16:9 YouTube & 9:16 Reels
          </span>
        </footer>
      </main>

      <ExportModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        activeChapter={position.chapter}
        localTimeSec={position.localTimeSec}
        subtitleMode={subtitleMode}
        shortsTitle={activeShortsClip?.titleEn}
        images={imagesRef.current}
        getAudioStream={() => getAudio().getAudioStream()}
        mp4Statuses={mp4Statuses}
        onRequestMp4Build={requestMp4Build}
        onStartPlaybackAudio={() => {
          const eng = getAudio();
          eng.setMood(position.chapter.mood);
          eng.start();
          void ensureVoiceoverLoadedAndPlay(position.chapter.id, 0);
        }}
      />
    </div>
  );
}
