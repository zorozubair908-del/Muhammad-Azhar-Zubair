import React, { useCallback, useEffect, useState } from "react";
import { Download, Loader2, RefreshCw, AlertCircle } from "lucide-react";
import { AspectRatioMode, TRIBUTE_CHAPTERS } from "../film/tributeData";
import { formatTimecode, getTotalDuration } from "../film/timelineMath";

export interface Mp4StatusEntry {
  aspect: AspectRatioMode;
  state: "idle" | "building" | "ready" | "error";
  progressPct: number;
  filename: string;
  fileSizeBytes: number;
  downloadUrl: string;
  error: string | null;
}

export type Mp4StatusesMap = Record<AspectRatioMode, Mp4StatusEntry>;

interface Mp4DownloadStripProps {
  statuses: Mp4StatusesMap;
  onRequestBuild: (aspect: AspectRatioMode, force?: boolean) => void;
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "";
  const mb = bytes / (1024 * 1024);
  return `${mb.toFixed(1)} MB`;
}

export const Mp4DownloadStrip: React.FC<Mp4DownloadStripProps> = ({
  statuses,
  onRequestBuild,
}) => {
  const runtimeLabel = formatTimecode(getTotalDuration(TRIBUTE_CHAPTERS));
  const cards: Array<{
    aspect: AspectRatioMode;
    title: string;
    subtitle: string;
    buttonLabel: string;
  }> = [
    {
      aspect: "16:9",
      title: "Full Video · YouTube 4K (16:9)",
      subtitle: `3840 × 2160 4K 60fps MP4 · ~6.8 Mbps · ${runtimeLabel} · Synced Urdu & EN`,
      buttonLabel: "Download YouTube MP4",
    },
    {
      aspect: "9:16",
      title: "Full Reel · Instagram 4K (9:16)",
      subtitle: `2160 × 3840 4K 60fps MP4 · ~6.8 Mbps · ${runtimeLabel} · Synced Urdu & EN`,
      buttonLabel: "Download Instagram Reel MP4",
    },
  ];

  return (
    <section
      id="mp4-downloads"
      aria-label="Direct MP4 Video Downloads"
      className="rounded-xl border border-white/10 bg-[#121115] p-4 sm:p-5 space-y-4"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-white/10 pb-3">
        <div>
          <h2 className="font-display text-xl font-semibold text-[#F4F1EA]">
            Direct Full-Length 4K MP4 Downloads
          </h2>
          <p className="mt-0.5 text-xs text-[#8D8980]">
            Download the complete 8-chapter tribute in 4K 60fps H.264 MP4 (~6.8 Mbps) for YouTube (16:9) and Instagram Reels / Shorts (9:16).
          </p>
        </div>
        <span className="text-xs text-[#D4AF37]">4K 60fps · MP4 H.264 + AAC</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {cards.map((card) => {
          const st = statuses[card.aspect];
          const isReady = st?.state === "ready";
          const isBuilding = st?.state === "building";
          const isError = st?.state === "error";

          return (
            <div
              key={card.aspect}
              className="rounded-lg border border-white/10 bg-[#09090B] p-4 flex flex-col justify-between gap-3"
            >
              <div className="space-y-1">
                <p className="text-sm font-semibold text-[#F4F1EA]">
                  {card.title}
                </p>
                <p className="text-xs text-[#8D8980]">
                  {card.subtitle}
                  {isReady && st.fileSizeBytes > 0
                    ? ` · ${formatBytes(st.fileSizeBytes)}`
                    : ""}
                </p>
              </div>

              {isBuilding && (
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-mono tabular-nums text-[#E5C158]">
                    <span>Encoding MP4 on server...</span>
                    <span>{st.progressPct}%</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full bg-[#D4AF37] transition-all"
                      style={{ width: `${Math.max(4, st.progressPct)}%` }}
                    />
                  </div>
                </div>
              )}

              {isError && st.error && (
                <p className="flex items-start gap-1.5 text-xs text-[#E5989B]">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{st.error}</span>
                </p>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-1">
                {isReady ? (
                  <>
                    <a
                      href={st.downloadUrl}
                      download={st.filename}
                      data-testid={`download-mp4-${card.aspect === "16:9" ? "youtube" : "reels"}`}
                      className="inline-flex items-center gap-2 rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#E5C158] transition-colors whitespace-nowrap"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{card.buttonLabel}</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => onRequestBuild(card.aspect, true)}
                      title="Rebuild MP4 with latest synthesized voiceovers"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-[#D6D0C4] hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <RefreshCw className="h-3 w-3" aria-hidden="true" />
                      <span>Rebuild</span>
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    disabled={isBuilding}
                    onClick={() => onRequestBuild(card.aspect, false)}
                    data-testid={`prepare-mp4-${card.aspect === "16:9" ? "youtube" : "reels"}`}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#E5C158] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {isBuilding ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>
                      {isBuilding
                        ? `Preparing MP4 (${st.progressPct}%)...`
                        : card.buttonLabel}
                    </span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};

export function useMp4Downloads() {
  const [statuses, setStatuses] = useState<Mp4StatusesMap>({
    "16:9": {
      aspect: "16:9",
      state: "idle",
      progressPct: 0,
      filename: "Hazrat-Ali-AS-Tribute-YouTube-16x9.mp4",
      fileSizeBytes: 0,
      downloadUrl: "/api/mp4/download?aspect=16:9",
      error: null,
    },
    "9:16": {
      aspect: "9:16",
      state: "idle",
      progressPct: 0,
      filename: "Hazrat-Ali-AS-Tribute-Instagram-Reel-9x16.mp4",
      fileSizeBytes: 0,
      downloadUrl: "/api/mp4/download?aspect=9:16",
      error: null,
    },
  });

  const [autoDownloadAspect, setAutoDownloadAspect] = useState<AspectRatioMode | null>(
    null
  );

  const fetchStatuses = useCallback(async () => {
    try {
      const res = await fetch("/api/mp4/status");
      if (!res.ok) return;
      const data = (await res.json()) as Mp4StatusesMap;
      setStatuses(data);

      if (autoDownloadAspect && data[autoDownloadAspect]?.state === "ready") {
        const entry = data[autoDownloadAspect];
        setAutoDownloadAspect(null);
        const a = document.createElement("a");
        a.href = entry.downloadUrl;
        a.download = entry.filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      }
    } catch {
      // ignore transient poll errors
    }
  }, [autoDownloadAspect]);

  useEffect(() => {
    void fetchStatuses();
  }, [fetchStatuses]);

  const anyBuilding =
    statuses["16:9"].state === "building" || statuses["9:16"].state === "building";

  useEffect(() => {
    if (!anyBuilding) return;
    const id = window.setInterval(() => {
      void fetchStatuses();
    }, 1200);
    return () => clearInterval(id);
  }, [anyBuilding, fetchStatuses]);

  const requestBuild = useCallback(
    async (aspect: AspectRatioMode, force = false) => {
      setAutoDownloadAspect(aspect);
      try {
        const res = await fetch("/api/mp4/build", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ aspect, force }),
        });
        if (!res.ok) return;
        const entry = (await res.json()) as Mp4StatusEntry;
        setStatuses((prev) => ({ ...prev, [aspect]: entry }));
        if (entry.state === "ready") {
          setAutoDownloadAspect(null);
          const a = document.createElement("a");
          a.href = entry.downloadUrl;
          a.download = entry.filename;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
        }
      } catch {
        // handled on next status poll
      }
    },
    []
  );

  return { statuses, requestBuild };
}
