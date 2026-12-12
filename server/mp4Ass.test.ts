import test from "node:test";
import assert from "node:assert/strict";
import { TRIBUTE_CHAPTERS } from "../src/film/tributeData";
import {
  buildProceduralSceneSvg,
  formatAssTimestamp,
  generateAssSubtitles,
} from "./mp4Ass";

test("formatAssTimestamp formats ASS timecodes cleanly", () => {
  assert.equal(formatAssTimestamp(0), "0:00:00.00");
  assert.equal(formatAssTimestamp(65.5), "0:01:05.50");
});

test("generateAssSubtitles includes 16:9 and 9:16 play resolutions and bilingual Urdu/English dialogues", () => {
  const ass16 = generateAssSubtitles([TRIBUTE_CHAPTERS[0]], "16:9");
  assert.ok(ass16.includes("PlayResX: 1920"));
  assert.ok(ass16.includes("PlayResY: 1080"));
  assert.ok(ass16.includes("Noto Nastaliq Urdu"));
  assert.ok(ass16.includes(TRIBUTE_CHAPTERS[0].cues[0].en));
  assert.ok(ass16.includes(TRIBUTE_CHAPTERS[0].cues[0].ur));

  const ass916 = generateAssSubtitles([TRIBUTE_CHAPTERS[0]], "9:16");
  assert.ok(ass916.includes("PlayResX: 1080"));
  assert.ok(ass916.includes("PlayResY: 1920"));
});

test("buildProceduralSceneSvg produces valid symbolic SVGs without faces", () => {
  const svgZ = buildProceduralSceneSvg("procedural-zulfiqar");
  assert.ok(svgZ.startsWith("<svg"));
  assert.ok(svgZ.includes("viewBox=\"0 0 1920 1080\""));

  const svgK = buildProceduralSceneSvg("procedural-kufa-lanterns");
  assert.ok(svgK.includes("</svg>"));

  const svgC = buildProceduralSceneSvg("procedural-constellation");
  assert.ok(svgC.includes("</svg>"));
});
