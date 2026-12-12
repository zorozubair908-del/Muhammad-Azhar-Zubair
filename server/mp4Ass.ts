import { AspectRatioMode, TributeChapter } from "../src/film/tributeData";

export function formatAssTimestamp(seconds: number): string {
  const safeCs = Math.max(0, Math.round(seconds * 100));
  const hours = Math.floor(safeCs / 360_000);
  const mins = Math.floor((safeCs % 360_000) / 6000);
  const secs = Math.floor((safeCs % 6000) / 100);
  const cs = safeCs % 100;
  return `${hours}:${String(mins).padStart(2, "0")}:${String(secs).padStart(
    2,
    "0"
  )}.${String(cs).padStart(2, "0")}`;
}

function escapeAssText(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/\{/g, "\\{").replace(/\}/g, "\\}").replace(/\r?\n/g, "\\N");
}

export function generateAssSubtitles(
  chapters: TributeChapter[],
  aspect: AspectRatioMode
): string {
  const isVertical = aspect === "9:16";
  const playResX = isVertical ? 1080 : 1920;
  const playResY = isVertical ? 1920 : 1080;

  const headerSize = isVertical ? 32 : 34;
  const titleSize = isVertical ? 48 : 52;
  const subEnSize = isVertical ? 34 : 40;
  const subUrSize = isVertical ? 42 : 52;
  const marginVSub = isVertical ? 320 : 148;
  const marginVUr = isVertical ? 125 : 32;
  const marginHeaderTop = isVertical ? 135 : 54;
  const headerAlign = isVertical ? 8 : 7; // 8=top-center, 7=top-left

  const lines: string[] = [
    "[Script Info]",
    "ScriptType: v4.00+",
    `PlayResX: ${playResX}`,
    `PlayResY: ${playResY}`,
    "WrapStyle: 0",
    "ScaledBorderAndShadow: yes",
    "",
    "[V4+ Styles]",
    "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
    `Style: ChapterKicker,Noto Sans,${headerSize},&H0048C0E2,&H000000FF,&H00000000,&H90000000,1,0,0,0,100,100,1.5,0,1,2.4,1.2,${headerAlign},72,72,${marginHeaderTop},1`,
    `Style: ChapterTitle,Liberation Serif,${titleSize},&H00F4F6F8,&H000000FF,&H00000000,&H90000000,1,0,0,0,100,100,0,0,1,2.6,1.4,${headerAlign},72,72,${
      marginHeaderTop + headerSize + 10
    },1`,
    `Style: SubEn,Liberation Serif,${subEnSize},&H00FFFFFF,&H000000FF,&H00050508,&H90000000,0,0,0,0,100,100,0,0,1,3.0,1.8,2,88,88,${marginVSub},1`,
    `Style: SubEnVerse,Liberation Serif,${subEnSize},&H009BE0F5,&H000000FF,&H00050508,&H90000000,0,1,0,0,100,100,0,0,1,3.0,1.8,2,88,88,${marginVSub},1`,
    `Style: SubUr,Noto Nastaliq Urdu,${subUrSize},&H00FAF7F0,&H000000FF,&H00050508,&HA0000000,0,0,0,0,100,100,0,0,1,3.2,2.0,2,84,84,${marginVUr},1`,
    "",
    "[Events]",
    "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
  ];

  let offset = 0;
  for (const ch of chapters) {
    const chStart = formatAssTimestamp(offset);
    const chEnd = formatAssTimestamp(offset + ch.durationSec - 0.1);
    const kicker = isVertical
      ? `CHAPTER ${String(ch.index).padStart(2, "0")} · ${ch.milestoneDate}`
      : `CHAPTER ${String(ch.index).padStart(2, "0")} · ${ch.milestoneDate} · ${ch.milestoneLocation}`;

    lines.push(
      `Dialogue: 1,${chStart},${chEnd},ChapterKicker,,0,0,0,,{\\fad(400,400)}${escapeAssText(
        kicker
      )}`
    );
    lines.push(
      `Dialogue: 1,${chStart},${chEnd},ChapterTitle,,0,0,0,,{\\fad(400,400)}${escapeAssText(
        ch.titleEn
      )}`
    );

    for (const cue of ch.cues) {
      const start = formatAssTimestamp(offset + cue.startSec);
      const end = formatAssTimestamp(offset + cue.endSec);
      const enStyle =
        cue.speakerType === "verse" || cue.speakerType === "quote"
          ? "SubEnVerse"
          : "SubEn";

      lines.push(
        `Dialogue: 2,${start},${end},${enStyle},,0,0,0,,{\\fad(300,300)}${escapeAssText(
          cue.en
        )}`
      );
      lines.push(
        `Dialogue: 2,${start},${end},SubUr,,0,0,0,,{\\fad(300,300)}${escapeAssText(
          cue.ur
        )}`
      );
    }

    offset += ch.durationSec;
  }

  return lines.join("\n") + "\n";
}

export function buildProceduralSceneSvg(
  kind: "procedural-constellation" | "procedural-zulfiqar" | "procedural-kufa-lanterns"
): string {
  if (kind === "procedural-zulfiqar") {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080" width="1920" height="1080">
  <defs>
    <radialGradient id="bg" cx="50%" cy="44%" r="65%">
      <stop offset="0%" stop-color="#1E202B"/>
      <stop offset="55%" stop-color="#0D0E14"/>
      <stop offset="100%" stop-color="#050507"/>
    </radialGradient>
    <radialGradient id="aura" cx="50%" cy="45%" r="36%">
      <stop offset="0%" stop-color="#E5C158" stop-opacity="0.34"/>
      <stop offset="50%" stop-color="#94A3B8" stop-opacity="0.12"/>
      <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="blade" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#F1F5F9"/>
      <stop offset="55%" stop-color="#94A3B8"/>
      <stop offset="100%" stop-color="#D4AF37"/>
    </linearGradient>
    <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#141418"/>
      <stop offset="100%" stop-color="#050507"/>
    </linearGradient>
  </defs>
  <rect width="1920" height="1080" fill="url(#bg)"/>
  <rect width="1920" height="1080" fill="url(#aura)"/>
  <path d="M 680 920 L 680 430 A 280 280 0 0 1 1240 430 L 1240 920" fill="none" stroke="#D4AF37" stroke-opacity="0.22" stroke-width="3"/>
  <circle cx="960" cy="460" r="240" fill="none" stroke="#D4AF37" stroke-opacity="0.14" stroke-width="2"/>
  <g transform="translate(960 470)">
    <ellipse cx="0" cy="-210" rx="18" ry="20" fill="#C6A248"/>
    <rect x="-7" y="-195" width="14" height="72" fill="#C6A248"/>
    <path d="M -82 -120 Q 0 -138 82 -120 Q 0 -110 -82 -120 Z" fill="#D4AF37"/>
    <path d="M -16 -116 L 16 -116 L 22 165 L 32 248 L 5 192 L 0 162 L -5 192 L -32 248 L -22 165 Z" fill="url(#blade)"/>
    <line x1="0" y1="-104" x2="0" y2="148" stroke="#FFFFFF" stroke-opacity="0.65" stroke-width="2.5"/>
  </g>
  <rect x="0" y="810" width="1920" height="270" fill="url(#floor)"/>
  <ellipse cx="960" cy="810" rx="220" ry="26" fill="#D4AF37" fill-opacity="0.12"/>
</svg>`;
  }

  if (kind === "procedural-kufa-lanterns") {
    const stars = Array.from({ length: 70 }, (_, i) => {
      const x = (((Math.sin(i * 73.1) * 43758.5) % 1) + 1) % 1;
      const y = (((Math.sin(i * 29.7) * 23421.6) % 1) + 1) % 1;
      const r = i % 4 === 0 ? 2.2 : 1.2;
      return `<circle cx="${(x * 1920).toFixed(1)}" cy="${(y * 340).toFixed(1)}" r="${r}" fill="#F4F1EA" fill-opacity="0.58"/>`;
    }).join("\n");

    const arches = [0, 1, 2, 3, 4]
      .map((i) => {
        const cx = 192 + i * 384;
        const x0 = i * 384 + 44;
        const x1 = (i + 1) * 384 - 44;
        return `<g>
      <path d="M ${x0} 845 L ${x0} 355 Q ${cx} 210 ${x1} 355 L ${x1} 845 Z" fill="#090708" stroke="#D4AF37" stroke-opacity="0.22" stroke-width="2"/>
      <circle cx="${cx}" cy="535" r="195" fill="#F6BD60" fill-opacity="0.2"/>
      <line x1="${cx}" y1="268" x2="${cx}" y2="490" stroke="#D4AF37" stroke-opacity="0.65" stroke-width="2.5"/>
      <rect x="${cx - 15}" y="490" width="30" height="48" rx="6" fill="#D4AF37" fill-opacity="0.38" stroke="#D4AF37" stroke-width="2"/>
      <ellipse cx="${cx}" cy="516" rx="8" ry="14" fill="#FFE6A3"/>
    </g>`;
      })
      .join("\n");

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080" width="1920" height="1080">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#05060C"/>
      <stop offset="58%" stop-color="#1A120C"/>
      <stop offset="100%" stop-color="#090706"/>
    </linearGradient>
    <linearGradient id="sandFloor" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#19130D"/>
      <stop offset="100%" stop-color="#070504"/>
    </linearGradient>
  </defs>
  <rect width="1920" height="1080" fill="url(#sky)"/>
  ${stars}
  ${arches}
  <rect x="0" y="838" width="1920" height="242" fill="url(#sandFloor)"/>
</svg>`;
  }

  // procedural-constellation
  const stars = Array.from({ length: 90 }, (_, i) => {
    const x = (((Math.sin(i * 91.7) * 43758.5) % 1) + 1) % 1;
    const y = (((Math.sin(i * 47.3) * 23421.6) % 1) + 1) % 1;
    const r = i % 4 === 0 ? 2.4 : 1.3;
    return `<circle cx="${(x * 1920).toFixed(1)}" cy="${(y * 780).toFixed(1)}" r="${r}" fill="#F4F1EA" fill-opacity="0.72"/>`;
  }).join("\n");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080" width="1920" height="1080">
  <defs>
    <linearGradient id="night" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#05070D"/>
      <stop offset="60%" stop-color="#0C1324"/>
      <stop offset="100%" stop-color="#17110C"/>
    </linearGradient>
    <radialGradient id="halo" cx="50%" cy="42%" r="38%">
      <stop offset="0%" stop-color="#F5D682" stop-opacity="0.45"/>
      <stop offset="45%" stop-color="#D4AF37" stop-opacity="0.14"/>
      <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1920" height="1080" fill="url(#night)"/>
  ${stars}
  <rect width="1920" height="1080" fill="url(#halo)"/>
  <g transform="translate(960 440)" stroke="#D4AF37" fill="none">
    <circle r="245" stroke-opacity="0.42" stroke-width="2.5"/>
    <circle r="165" stroke-opacity="0.34" stroke-width="2"/>
    <rect x="-168" y="-168" width="336" height="336" stroke-opacity="0.38" stroke-width="2.5"/>
    <rect x="-168" y="-168" width="336" height="336" transform="rotate(45)" stroke-opacity="0.38" stroke-width="2.5"/>
  </g>
  <g transform="translate(1420 220)">
    <circle cx="0" cy="0" r="46" fill="#F8E8BA"/>
    <circle cx="18" cy="-8" r="41" fill="#09101E"/>
  </g>
  <path d="M 0 1080 L 0 820 Q 420 710 880 810 Q 1380 890 1920 765 L 1920 1080 Z" fill="#070709"/>
</svg>`;
}
