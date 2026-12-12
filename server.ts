import "dotenv/config";
import fs from "fs";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import {
  getCachedVoiceoverAudio,
  getMp4FileInfo,
  getMp4Statuses,
  listCachedVoiceovers,
  saveCachedVoiceoverWav,
  triggerMp4Build,
} from "./server/mp4Builder";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);

// speechMetadata and speechConfig require v1beta on SDK 3.0+
const ttsAi = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      apiVersion: "v1beta",
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    })
  : null;

const ALLOWED_VOICES = new Set(["Charon", "Fenrir", "Kore", "Puck", "Zephyr"]);

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "1mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({
      ok: true,
      voiceoverConfigured: Boolean(process.env.GEMINI_API_KEY),
    });
  });

  app.get("/api/mp4/status", (_req, res) => {
    res.json(getMp4Statuses());
  });

  app.post("/api/mp4/build", async (req, res) => {
    const aspect = req.body?.aspect === "9:16" ? "9:16" : "16:9";
    const force = Boolean(req.body?.force);
    const status = await triggerMp4Build(aspect, force);
    res.json(status);
  });

  app.get("/api/mp4/download", (req, res) => {
    const aspect = req.query.aspect === "9:16" ? "9:16" : "16:9";
    const { filePath, filename } = getMp4FileInfo(aspect);
    if (!fs.existsSync(filePath)) {
      res.status(404).json({
        error: "MP4 file has not been rendered yet. Click Prepare MP4 first.",
      });
      return;
    }
    res.setHeader("Content-Type", "video/mp4");
    res.download(filePath, filename);
  });

  app.get("/api/voiceover/cached", (req, res) => {
    const language = req.query.language === "en" ? "en" : "ur";
    res.json({ language, chapterIds: listCachedVoiceovers(language) });
  });

  app.get("/api/voiceover/audio/:chapterId", (req, res) => {
    const language = req.query.language === "en" ? "en" : "ur";
    const cached = getCachedVoiceoverAudio(req.params.chapterId, language);
    if (!cached) {
      res.status(404).json({ error: "Cached voiceover not found." });
      return;
    }
    res.json({ audioBase64: cached.audioBase64, mimeType: cached.mimeType, language });
  });

  app.post("/api/voiceover", async (req, res) => {
    try {
      const { text, style, voiceName, chapterId, language } = req.body ?? {};
      if (typeof text !== "string" || !text.trim()) {
        res.status(400).json({ error: "Narration text is required." });
        return;
      }
      if (text.length > 2400) {
        res.status(400).json({ error: "Narration text exceeds 2400 characters." });
        return;
      }

      if (!ttsAi) {
        res.status(503).json({
          error:
            "Gemini API key is not configured on the server. Configure GEMINI_API_KEY to synthesize studio voiceovers.",
        });
        return;
      }

      const lang: "ur" | "en" = language === "en" ? "en" : "ur";
      const selectedVoice =
        typeof voiceName === "string" && ALLOWED_VOICES.has(voiceName)
          ? voiceName
          : "Charon";

      const defaultStyle =
        lang === "ur"
          ? "Deep, commanding, dignified (ba-raub) Urdu documentary narrator with warm baritone resonance, smooth unhurried cadence, clear Urdu pronunciation, and reverent poetic gravity"
          : "Deep, solemn, reverent documentary narrator with measured poetic cadence and emotional gravity";

      const selectedStyle =
        typeof style === "string" && style.trim() ? style.trim() : defaultStyle;

      const response = await ttsAi.models.generateContent({
        model: "gemini-3.8-flash-lite-tts",
        contents: [
          {
            role: "user",
            parts: [
              {
                text: text.trim(),
                speechMetadata: {
                  style: selectedStyle,
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: selectedVoice },
            },
          },
        },
      });

      const base64Audio =
        response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

      if (!base64Audio) {
        res.status(502).json({
          error: "Voiceover synthesis returned empty audio data.",
        });
        return;
      }

      if (typeof chapterId === "string" && chapterId.trim()) {
        saveCachedVoiceoverWav(chapterId.trim(), base64Audio, lang);
      }

      res.json({
        audioBase64: base64Audio,
        mimeType: "audio/wav",
        voiceName: selectedVoice,
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to synthesize voiceover.";
      console.error("Voiceover synthesis error:", message);
      res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("/{*path}", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Asadullah Tribute Studio running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
