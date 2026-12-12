import test from "node:test";
import assert from "node:assert/strict";
import { TRIBUTE_CHAPTERS } from "./tributeData";
import {
  calculateKenBurnsCropRect,
  formatSrtTimestamp,
  formatTimecode,
  generateSrtContent,
  getActiveCue,
  getChapterAtTime,
  getTotalDuration,
} from "./timelineMath";

test("total duration equals sum of all 8 tribute chapters", () => {
  const expected = TRIBUTE_CHAPTERS.reduce((s, c) => s + c.durationSec, 0);
  assert.equal(getTotalDuration(TRIBUTE_CHAPTERS), expected);
  assert.ok(expected >= 240, "Long-form tribute should span all 8 chapters without dead gaps");
});

test("getChapterAtTime resolves chapter boundaries accurately", () => {
  const firstDur = TRIBUTE_CHAPTERS[0].durationSec;
  const posStart = getChapterAtTime(TRIBUTE_CHAPTERS, 0);
  assert.equal(posStart.chapter.id, TRIBUTE_CHAPTERS[0].id);
  assert.equal(posStart.chapterIndex, 0);
  assert.equal(posStart.localTimeSec, 0);

  const posSecond = getChapterAtTime(TRIBUTE_CHAPTERS, firstDur + 2.5);
  assert.equal(posSecond.chapter.id, TRIBUTE_CHAPTERS[1].id);
  assert.equal(posSecond.chapterIndex, 1);
  assert.equal(posSecond.localTimeSec, 2.5);

  const total = getTotalDuration(TRIBUTE_CHAPTERS);
  const posEnd = getChapterAtTime(TRIBUTE_CHAPTERS, total + 100);
  assert.equal(posEnd.chapterIndex, TRIBUTE_CHAPTERS.length - 1);
});

test("getActiveCue returns matching bilingual cue or null between gaps", () => {
  const cues = TRIBUTE_CHAPTERS[0].cues;
  const cue1 = getActiveCue(cues, 4);
  assert.ok(cue1);
  assert.equal(cue1.id, "ch1-1");
  assert.ok(cue1.en.length > 0 && cue1.ur.length > 0);

  const gap = getActiveCue(cues, 0.2);
  assert.equal(gap, null);
});

test("formatTimecode and formatSrtTimestamp format cleanly", () => {
  assert.equal(formatTimecode(0), "00:00");
  assert.equal(formatTimecode(125), "02:05");
  assert.equal(formatSrtTimestamp(65.25), "00:01:05,250");
});

test("generateSrtContent outputs valid bilingual and single-language SRT blocks", () => {
  const slice = [TRIBUTE_CHAPTERS[0]];
  const bi = generateSrtContent(slice, "bilingual");
  assert.match(bi, /^1\n00:00:00,500 --> 00:00:12,100/);
  assert.ok(bi.includes(slice[0].cues[0].en));
  assert.ok(bi.includes(slice[0].cues[0].ur));

  const urOnly = generateSrtContent(slice, "ur");
  assert.ok(urOnly.includes(slice[0].cues[0].ur));
  assert.ok(!urOnly.includes(slice[0].cues[0].en));
});

test("calculateKenBurnsCropRect keeps crop inside source image bounds for 16:9 and 9:16", () => {
  const ch = TRIBUTE_CHAPTERS[0];
  const rect16 = calculateKenBurnsCropRect(1920, 1080, 3840, 2160, ch.focalX, ch.kenBurns, 0.5);
  assert.ok(rect16.sx >= 0 && rect16.sy >= 0);
  assert.ok(rect16.sx + rect16.sw <= 1920 + 0.01);
  assert.ok(rect16.sy + rect16.sh <= 1080 + 0.01);

  const rect916 = calculateKenBurnsCropRect(1920, 1080, 1080, 1920, ch.focalX, ch.kenBurns, 0.7);
  assert.ok(rect916.sx >= 0 && rect916.sy >= 0);
  assert.ok(rect916.sx + rect916.sw <= 1920 + 0.01);
  assert.ok(rect916.sy + rect916.sh <= 1080 + 0.01);
  assert.ok(Math.abs(rect916.sw / rect916.sh - 9 / 16) < 0.01);
});

test("every chapter has verbatim Urdu caption-to-voiceover sync and non-empty English script", () => {
  assert.equal(TRIBUTE_CHAPTERS.length, 8);
  for (const ch of TRIBUTE_CHAPTERS) {
    assert.ok(ch.narrationScriptUr.trim().length > 40, `Missing Urdu script on ${ch.id}`);
    assert.ok(ch.narrationScriptEn.trim().length > 40, `Missing English script on ${ch.id}`);
    const joinedUr = ch.cues.map((c) => c.ur.trim()).join(" ");
    assert.equal(
      joinedUr,
      ch.narrationScriptUr.trim(),
      `Urdu captions must match spoken narration verbatim on ${ch.id}`
    );
  }
});

