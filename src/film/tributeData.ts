export type SubtitleLanguageMode = "bilingual" | "en" | "ur" | "off";
export type AspectRatioMode = "16:9" | "9:16";
export type MusicMood = "reverent" | "contemplative" | "heroic" | "elegiac";
export type VisualSceneKind =
  | "image"
  | "procedural-constellation"
  | "procedural-zulfiqar"
  | "procedural-kufa-lanterns";

export interface SubtitleCue {
  id: string;
  startSec: number; // local offset within the chapter/clip (seconds)
  endSec: number;
  en: string;
  ur: string;
  speakerType: "narration" | "verse" | "quote";
}

export interface TributeChapter {
  id: string;
  index: number;
  titleEn: string;
  titleUr: string;
  milestoneDate: string;
  milestoneLocation: string;
  durationSec: number;
  mood: MusicMood;
  visualKind: VisualSceneKind;
  imageSrc?: string;
  focalX: number; // 0..1 horizontal focal point for 9:16 vertical crop
  desertFx?: boolean;
  zulfiqarFx?: boolean;
  kenBurns: {
    startScale: number;
    endScale: number;
    startX: number; // -0.08..0.08 normalized pan
    endX: number;
    startY: number;
    endY: number;
  };
  lightAngleDeg: number;
  accentTint: string;
  poeticCoupletEn: string;
  poeticCoupletUr: string;
  historicalNote: string;
  narrationScriptEn: string;
  narrationScriptUr: string;
  cues: SubtitleCue[];
}

export interface ShortsClip {
  id: string;
  titleEn: string;
  titleUr: string;
  hookEn: string;
  sourceChapterId: string;
  durationSec: number;
  tag: string;
}

export const VO_LEAD_IN_SEC = 0.5;

export const TRIBUTE_CHAPTERS: TributeChapter[] = [
  {
    id: "ch-01-sanctuary",
    index: 1,
    titleEn: "Birth Within the Sacred House",
    titleUr: "ولادتِ باسعادت — کعبہ کے سائے میں",
    milestoneDate: "13 Rajab · 599 CE",
    milestoneLocation: "Al-Ka'bah al-Musharrafah, Makkah",
    durationSec: 38,
    mood: "reverent",
    visualKind: "image",
    imageSrc: "/src/assets/images/kaaba_sacred_dawn_1797066712382.jpg",
    focalX: 0.5,
    kenBurns: {
      startScale: 1.0,
      endScale: 1.22,
      startX: -0.045,
      endX: 0.045,
      startY: 0.025,
      endY: -0.025,
    },
    lightAngleDeg: 38,
    accentTint: "rgba(212, 175, 55, 0.24)",
    poeticCoupletEn:
      "Stone parted at dawn to welcome light itself; the House of God became the cradle of constancy.",
    poeticCoupletUr:
      "خانۂ حق میں سحر بن کے جو اترا وہ نور، عہدِ وفا کی پہلی کرن بن کے چمکا",
    historicalNote:
      "Born on Friday, 13 Rajab inside the Kaaba to Fatima bint Asad and Abu Talib, Ali ibn Abi Talib (AS) entered the world in the very sanctuary toward which generations bow.",
    narrationScriptEn:
      "Before the world knew his name, the ancient stones of Makkah witnessed a silent miracle. On the thirteenth of Rajab, inside the sacred walls of the Kaaba, a light arrived that never bowed to any idol. The House of Truth welcomed like dawn the soul destined to stand forever as the emblem of loyalty and truth.",
    narrationScriptUr:
      "جب دنیا ابھی اس عظیم نام سے ناآشنا تھی، مکہ کے قدیم پتھر ایک خاموش معجزے کے گواہ بنے۔ تیرہ رجب کو، خانۂ کعبہ کی مقدس دیواروں کے اندر، وہ نور اترا جس کی پیشانی کبھی کسی بت کے آگے نہ جھکی۔ حق کے گھر نے سحر بن کر اس ہستی کا استقبال کیا، جو ازل سے ابد تک وفا اور سچائی کا استعارہ بننے والی تھی۔",
    cues: [
      {
        id: "ch1-1",
        startSec: 0.5,
        endSec: 12.1,
        en: "Before the world knew his name, the ancient stones of Makkah witnessed a silent miracle.",
        ur: "جب دنیا ابھی اس عظیم نام سے ناآشنا تھی، مکہ کے قدیم پتھر ایک خاموش معجزے کے گواہ بنے۔",
        speakerType: "narration",
      },
      {
        id: "ch1-2",
        startSec: 12.15,
        endSec: 24.1,
        en: "On the thirteenth of Rajab, inside the sacred walls of the Kaaba, a light arrived that never bowed to any idol.",
        ur: "تیرہ رجب کو، خانۂ کعبہ کی مقدس دیواروں کے اندر، وہ نور اترا جس کی پیشانی کبھی کسی بت کے آگے نہ جھکی۔",
        speakerType: "narration",
      },
      {
        id: "ch1-3",
        startSec: 24.15,
        endSec: 36.6,
        en: "“The House of Truth welcomed like dawn the soul destined to stand forever as the emblem of loyalty and truth.”",
        ur: "حق کے گھر نے سحر بن کر اس ہستی کا استقبال کیا، جو ازل سے ابد تک وفا اور سچائی کا استعارہ بننے والی تھی۔",
        speakerType: "verse",
      },
    ],
  },
  {
    id: "ch-02-first-light",
    index: 2,
    titleEn: "The First Heart to Answer Revelation",
    titleUr: "نورِ رسالت کی پہلی گواہی",
    milestoneDate: "610 CE · Mount Hira & Makkah",
    milestoneLocation: "Arabian Desert Horizon, Makkah",
    durationSec: 36,
    mood: "contemplative",
    visualKind: "image",
    imageSrc: "/src/assets/images/arabian_desert_dawn_1797066727579.jpg",
    focalX: 0.56,
    desertFx: true,
    kenBurns: {
      startScale: 1.0,
      endScale: 1.2,
      startX: -0.055,
      endX: 0.055,
      startY: 0.02,
      endY: -0.02,
    },
    lightAngleDeg: 52,
    accentTint: "rgba(224, 174, 90, 0.24)",
    poeticCoupletEn:
      "Raised in the Prophet’s own shadow, he heard revelation echo before the desert learned its name.",
    poeticCoupletUr:
      "آغوشِ نبوت میں پروان چڑھی فطرت، وحی کی صدا سب سے پہلے اس دل نے سنی",
    historicalNote:
      "Raised from childhood in the household of Prophet Muhammad (PBUH), Ali (AS) stood beside him from the earliest hour of revelation—testifying without hesitation when the desert world still doubted.",
    narrationScriptEn:
      "Raised in the cradle of Prophethood, he walked behind the Messenger of God as a shadow follows light. When the first revelation descended in Makkah’s stillness, a youthful heart bore witness to truth without hesitation. From childhood his covenant of devotion was sealed, and truthfulness became the hallmark of his nature.",
    narrationScriptUr:
      "آغوشِ نبوت میں پرورش پائی، اور حضورِ اکرم صلی اللہ علیہ وآلہ وسلم کے پیچھے یوں چلے جیسے نور کے پیچھے اس کا سایہ چلتا ہے۔ جب مکہ کے سناٹے میں پہلی وحی اتری، تو ایک کمسن دل نے کسی تردد کے بغیر حق کی گواہی دی۔ بچپن ہی سے عہدِ وفا قائم ہوا، اور صداقت آپ کی فطرت کا عنوان بن گئی۔",
    cues: [
      {
        id: "ch2-1",
        startSec: 0.5,
        endSec: 14.7,
        en: "Raised in the cradle of Prophethood, he walked behind the Messenger of God as a shadow follows light.",
        ur: "آغوشِ نبوت میں پرورش پائی، اور حضورِ اکرم صلی اللہ علیہ وآلہ وسلم کے پیچھے یوں چلے جیسے نور کے پیچھے اس کا سایہ چلتا ہے۔",
        speakerType: "narration",
      },
      {
        id: "ch2-2",
        startSec: 14.75,
        endSec: 25.3,
        en: "When the first revelation descended in Makkah’s stillness, a youthful heart bore witness to truth without hesitation.",
        ur: "جب مکہ کے سناٹے میں پہلی وحی اتری، تو ایک کمسن دل نے کسی تردد کے بغیر حق کی گواہی دی۔",
        speakerType: "narration",
      },
      {
        id: "ch2-3",
        startSec: 25.35,
        endSec: 34.1,
        en: "“From childhood his covenant of devotion was sealed, and truthfulness became the hallmark of his nature.”",
        ur: "بچپن ہی سے عہدِ وفا قائم ہوا، اور صداقت آپ کی فطرت کا عنوان بن گئی۔",
        speakerType: "verse",
      },
    ],
  },
  {
    id: "ch-03-laylat-mabit",
    index: 3,
    titleEn: "Laylat al-Mabit — The Night of the Mantle",
    titleUr: "لیلۃ المَبیت — بسترِ رسول پر ایثار",
    milestoneDate: "1 Rabi al-Awwal · 622 CE",
    milestoneLocation: "Makkah Desert · Night of the Hijrah",
    durationSec: 36,
    mood: "contemplative",
    visualKind: "image",
    imageSrc: "/src/assets/images/desert_night_lantern_1796971683670.jpg",
    focalX: 0.68,
    desertFx: true,
    kenBurns: {
      startScale: 1.02,
      endScale: 1.24,
      startX: 0.055,
      endX: -0.05,
      startY: 0.02,
      endY: -0.025,
    },
    lightAngleDeg: 28,
    accentTint: "rgba(232, 166, 72, 0.25)",
    poeticCoupletEn:
      "Forty blades waited outside the door; inside, tranquility slept beneath a green mantle.",
    poeticCoupletUr:
      "دروازے پہ تلواروں کے سائے تھے کھڑے، اور چادرِ رحمت تلے مطمئن نیند سوئی تھی",
    historicalNote:
      "On the night of the Hijrah, Ali (AS) slept in the Prophet’s bed under his green cloak, risking his life so the Messenger could depart safely across the desert to Madinah and return every entrusted deposit.",
    narrationScriptEn:
      "In the quiet night of Makkah, forty drawn blades waited outside a single threshold. To safeguard the Migration to Madinah, Ali ibn Abi Talib wrapped himself in the Prophet’s mantle and slept serenely under the shadow of death. Fear found no entry in that chamber—only the serenity of a soul that loved truth more than life.",
    narrationScriptUr:
      "مکہ کی خاموش رات میں چالیس برہنہ تلواریں ایک دہلیز کے باہر منتظر تھیں۔ ہجرتِ مدینہ کی حفاظت کے لیے، علی ابن ابی طالب نے چادرِ رسول اوڑھی، اور موت کے سائے میں بے خوف و خطر سکون سے سو گئے۔ اس حجرے میں خوف کا کوئی گزر نہ تھا، وہاں صرف اس روح کا اطمینان تھا جسے اپنی جان سے زیادہ حق عزیز تھا۔",
    cues: [
      {
        id: "ch3-1",
        startSec: 0.5,
        endSec: 8.9,
        en: "In the quiet night of Makkah, forty drawn blades waited outside a single threshold.",
        ur: "مکہ کی خاموش رات میں چالیس برہنہ تلواریں ایک دہلیز کے باہر منتظر تھیں۔",
        speakerType: "narration",
      },
      {
        id: "ch3-2",
        startSec: 8.95,
        endSec: 22.7,
        en: "To safeguard the Migration to Madinah, Ali ibn Abi Talib wrapped himself in the Prophet’s mantle and slept serenely under the shadow of death.",
        ur: "ہجرتِ مدینہ کی حفاظت کے لیے، علی ابن ابی طالب نے چادرِ رسول اوڑھی، اور موت کے سائے میں بے خوف و خطر سکون سے سو گئے۔",
        speakerType: "narration",
      },
      {
        id: "ch3-3",
        startSec: 22.75,
        endSec: 34.8,
        en: "“Fear found no entry in that chamber—only the serenity of a soul that loved truth more than life.”",
        ur: "اس حجرے میں خوف کا کوئی گزر نہ تھا، وہاں صرف اس روح کا اطمینان تھا جسے اپنی جان سے زیادہ حق عزیز تھا۔",
        speakerType: "verse",
      },
    ],
  },
  {
    id: "ch-04-gate-knowledge",
    index: 4,
    titleEn: "The Gate of the City of Knowledge",
    titleUr: "بابِ مدینۃ العلم و نہج البلاغہ",
    milestoneDate: "624–661 CE · Madinah & Kufa",
    milestoneLocation: "The Sanctuary of Wisdom",
    durationSec: 30,
    mood: "reverent",
    visualKind: "image",
    imageSrc: "/src/assets/images/kufic_scroll_knowledge_1796971686535.jpg",
    focalX: 0.48,
    kenBurns: {
      startScale: 1.0,
      endScale: 1.22,
      startX: -0.05,
      endX: 0.045,
      startY: -0.02,
      endY: 0.025,
    },
    lightAngleDeg: 42,
    accentTint: "rgba(218, 178, 92, 0.25)",
    poeticCoupletEn:
      "Every word in Nahj al-Balagha is a lantern carved from ink, illuminating centuries of thought.",
    poeticCoupletUr:
      "نہج البلاغہ کا ہر حرف چراغِ آگہی ہے، جو صدیوں کی تاریکی میں روشنی بانٹتا ہے",
    historicalNote:
      "Remembered by the Prophetic narration 'I am the city of knowledge and Ali is its gate,' his sermons, letters, and aphorisms preserved in Nahj al-Balagha remain pillars of philosophy, ethics, and Arabic eloquence.",
    narrationScriptEn:
      "Wisdom was no mere ornament upon his tongue; it was the very foundation of his being. The Prophetic proclamation echoed: I am the city of knowledge, and Ali is its gate. Centuries later, every letter of Nahj al-Balagha still teaches seekers what light is born when thought, humility, and conscience unite.",
    narrationScriptUr:
      "حکمت آپ کی زبان کا محض زیور نہ تھی، بلکہ آپ کے وجود کی اساس تھی۔ فرمانِ نبوی گونجا: میں علم کا شہر ہوں، اور علی اس کا دروازہ ہیں۔ صدیوں بعد بھی، نہج البلاغہ کا ہر حرف اہلِ نظر کو سکھاتا ہے کہ فکر، عجز اور ضمیر جب یکجا ہوں تو کیسا نور جنم لیتا ہے۔",
    cues: [
      {
        id: "ch4-1",
        startSec: 0.5,
        endSec: 7.8,
        en: "Wisdom was no mere ornament upon his tongue; it was the very foundation of his being.",
        ur: "حکمت آپ کی زبان کا محض زیور نہ تھی، بلکہ آپ کے وجود کی اساس تھی۔",
        speakerType: "narration",
      },
      {
        id: "ch4-2",
        startSec: 7.85,
        endSec: 15.3,
        en: "“I am the city of knowledge, and Ali is its gate.”",
        ur: "فرمانِ نبوی گونجا: میں علم کا شہر ہوں، اور علی اس کا دروازہ ہیں۔",
        speakerType: "quote",
      },
      {
        id: "ch4-3",
        startSec: 15.35,
        endSec: 28.9,
        en: "“Centuries later, every letter of Nahj al-Balagha still teaches seekers what light is born when thought, humility, and conscience unite.”",
        ur: "صدیوں بعد بھی، نہج البلاغہ کا ہر حرف اہلِ نظر کو سکھاتا ہے کہ فکر، عجز اور ضمیر جب یکجا ہوں تو کیسا نور جنم لیتا ہے۔",
        speakerType: "verse",
      },
    ],
  },
  {
    id: "ch-05-spirit-zulfiqar",
    index: 5,
    titleEn: "Chivalry & Restraint — The Spirit of Zulfiqar",
    titleUr: "شجاعت و ضبطِ نفس — ذوالفقار کی رمز",
    milestoneDate: "Uhud, Khandaq & Khaybar · 625–628 CE",
    milestoneLocation: "The Valley of Steadfastness",
    durationSec: 32,
    mood: "heroic",
    visualKind: "image",
    imageSrc: "/src/assets/images/zulfiqar_arabian_sword_1797066727168.jpg",
    focalX: 0.5,
    zulfiqarFx: true,
    kenBurns: {
      startScale: 1.0,
      endScale: 1.24,
      startX: -0.04,
      endX: 0.04,
      startY: 0.03,
      endY: -0.03,
    },
    lightAngleDeg: 65,
    accentTint: "rgba(218, 178, 92, 0.22)",
    poeticCoupletEn:
      "True valor is not the edge that strikes in wrath, but the hand that halts when anger knocks.",
    poeticCoupletUr:
      "حقیقی شجاعت غضب میں وار کرنے کا نام نہیں، بلکہ غصے کے لمحے میں خود کو روک لینے کا ہنر ہے",
    historicalNote:
      "At Badr, Uhud, Khandaq, and the fortress of Khaybar, Ali (AS) stood unwavering with the bifurcated Zulfiqar—yet history remembers most vividly the moment he stayed his blade when an adversary tried to provoke personal anger.",
    narrationScriptEn:
      "On the fields of Uhud, Khandaq, and Khaybar, his steadfastness stood unshaken like an iron mountain. Yet the true essence of Zulfiqar was never conquest—it was self-restraint. When an adversary tried to provoke personal anger in the midst of battle, he stayed his blade so no shadow of ego would stain a stand for truth.",
    narrationScriptUr:
      "احد، خندق اور خیبر کے میدانوں میں، آپ کی استقامت کوہِ گراں کی مانند اٹل رہی۔ مگر ذوالفقار کا اصل جوہر فتح نہیں، بلکہ ضبطِ نفس تھا۔ جب معرکے کے درمیان دشمن نے ذاتی غصہ دلانا چاہا، تو آپ نے تلوار روک لی، تاکہ حق کی جنگ میں ذاتی انا کا کوئی شائبہ تک شامل نہ ہو۔",
    cues: [
      {
        id: "ch5-1",
        startSec: 0.5,
        endSec: 9.8,
        en: "On the fields of Uhud, Khandaq, and Khaybar, his steadfastness stood unshaken like an iron mountain.",
        ur: "احد، خندق اور خیبر کے میدانوں میں، آپ کی استقامت کوہِ گراں کی مانند اٹل رہی۔",
        speakerType: "narration",
      },
      {
        id: "ch5-2",
        startSec: 9.85,
        endSec: 17.0,
        en: "Yet the true essence of Zulfiqar was never conquest—it was self-restraint.",
        ur: "مگر ذوالفقار کا اصل جوہر فتح نہیں، بلکہ ضبطِ نفس تھا۔",
        speakerType: "narration",
      },
      {
        id: "ch5-3",
        startSec: 17.05,
        endSec: 30.8,
        en: "“When an adversary tried to provoke personal anger in battle, he stayed his blade so no shadow of ego would stain truth.”",
        ur: "جب معرکے کے درمیان دشمن نے ذاتی غصہ دلانا چاہا، تو آپ نے تلوار روک لی، تاکہ حق کی جنگ میں ذاتی انا کا کوئی شائبہ تک شامل نہ ہو۔",
        speakerType: "verse",
      },
    ],
  },
  {
    id: "ch-06-nights-kufa",
    index: 6,
    titleEn: "Bread in the Dark — The Nights of Kufa",
    titleUr: "کوفہ کی راتیں — یتیموں کا خاموش سہارا",
    milestoneDate: "36–40 AH · 656–661 CE",
    milestoneLocation: "The Alleys of Kufa",
    durationSec: 30,
    mood: "elegiac",
    visualKind: "procedural-kufa-lanterns",
    focalX: 0.5,
    desertFx: true,
    kenBurns: {
      startScale: 1.0,
      endScale: 1.18,
      startX: -0.05,
      endX: 0.05,
      startY: 0.015,
      endY: -0.015,
    },
    lightAngleDeg: 30,
    accentTint: "rgba(230, 152, 68, 0.24)",
    poeticCoupletEn:
      "The ruler of an empire walked in patched garments, leaving bread at doors that never knew his name.",
    poeticCoupletUr:
      "تخت و تاج کا وارث پیوند لگے لباس میں، شب کے اندھیرے میں یتیموں کے در پہ روٹی رکھ آتا تھا",
    historicalNote:
      "As Caliph over vast territories, Ali (AS) lived on barley bread and salt, walking the narrow lanes of Kufa after midnight with sacks of grain on his shoulders so orphans and widows would never feel the shame of begging.",
    narrationScriptEn:
      "While palaces of distant empires gleamed with gold and marble, the Caliph in Kufa mended his own sandals and ate dry barley bread. In the stillness of midnight, he carried sacks of grain upon his shoulders to the doors of orphans and widows, so the dignity of the poor would never be wounded.",
    narrationScriptUr:
      "جب دور دراز سلطنتوں کے محلات سونے اور مرمر سے جگمگاتے تھے، کوفہ کا خلیفہ اپنے نعلین خود سیتا اور جو کی سوکھی روٹی تناول فرماتا تھا۔ آدھی رات کے سناٹے میں، آپ اناج کے تھیلے کاندھے پر اٹھا کر یتیموں اور بیواؤں کے دروازوں پر رکھ آتے، تاکہ کسی غریب کی عزتِ نفس مجروح نہ ہو۔",
    cues: [
      {
        id: "ch6-1",
        startSec: 0.5,
        endSec: 7.1,
        en: "While palaces of distant empires gleamed with gold and marble,",
        ur: "جب دور دراز سلطنتوں کے محلات سونے اور مرمر سے جگمگاتے تھے،",
        speakerType: "narration",
      },
      {
        id: "ch6-2",
        startSec: 7.15,
        endSec: 15.0,
        en: "the Caliph in Kufa mended his own sandals and ate dry barley bread.",
        ur: "کوفہ کا خلیفہ اپنے نعلین خود سیتا اور جو کی سوکھی روٹی تناول فرماتا تھا۔",
        speakerType: "narration",
      },
      {
        id: "ch6-3",
        startSec: 15.05,
        endSec: 24.0,
        en: "In the stillness of midnight, he carried sacks of grain to the doors of orphans and widows,",
        ur: "آدھی رات کے سناٹے میں، آپ اناج کے تھیلے کاندھے پر اٹھا کر یتیموں اور بیواؤں کے دروازوں پر رکھ آتے،",
        speakerType: "narration",
      },
      {
        id: "ch6-4",
        startSec: 24.05,
        endSec: 28.7,
        en: "“so the dignity of the poor would never be wounded.”",
        ur: "تاکہ کسی غریب کی عزتِ نفس مجروح نہ ہو۔",
        speakerType: "verse",
      },
    ],
  },
  {
    id: "ch-07-scales-justice",
    index: 7,
    titleEn: "The Scales of Justice — Letter to Malik al-Ashtar",
    titleUr: "میزانِ عدل — مالک اشتر کے نام عہدنامہ",
    milestoneDate: "38 AH · 658 CE",
    milestoneLocation: "The Charter of Governance",
    durationSec: 26,
    mood: "reverent",
    visualKind: "image",
    imageSrc: "/src/assets/images/scales_justice_arch_1796971685778.jpg",
    focalX: 0.5,
    kenBurns: {
      startScale: 1.0,
      endScale: 1.22,
      startX: 0.045,
      endX: -0.045,
      startY: 0.02,
      endY: -0.02,
    },
    lightAngleDeg: 45,
    accentTint: "rgba(212, 175, 55, 0.22)",
    poeticCoupletEn:
      "Justice weighs the king and the beggar on one scale; mercy is the crown of every true law.",
    poeticCoupletUr:
      "عدل کے ترازو میں بادشاہ اور گدا برابر ہیں، رحمدلی ہی ہر سچے قانون کا تاج ہے",
    historicalNote:
      "In his celebrated Epistle to Malik al-Ashtar (Letter 53 of Nahj al-Balagha), Ali (AS) articulated timeless principles of human rights, accountability, minority protection, and compassionate governance.",
    narrationScriptEn:
      "When appointing Malik al-Ashtar as governor of Egypt, he penned a historic charter that still guides universal law. Infuse your heart with mercy for all your subjects, he instructed—for humanity is of two kinds: either your brothers in faith, or your equals in creation.",
    narrationScriptUr:
      "جب مالک اشتر کو مصر کا والی مقرر فرمایا، تو آپ نے وہ تاریخ ساز عہدنامہ تحریر کیا جو آج بھی عالمی قانون کے لیے مشعلِ راہ ہے۔ آپ نے فرمایا: اپنے دل کو تمام رعایا کے لیے رحمت سے بھر لو، کیونکہ انسان دو ہی طرح کے ہیں، یا تو دین میں تمہارے بھائی ہیں، یا خلقت میں تمہارے برابر۔",
    cues: [
      {
        id: "ch7-1",
        startSec: 0.5,
        endSec: 11.3,
        en: "When appointing Malik al-Ashtar as governor of Egypt, he penned a historic charter that still guides universal law.",
        ur: "جب مالک اشتر کو مصر کا والی مقرر فرمایا، تو آپ نے وہ تاریخ ساز عہدنامہ تحریر کیا جو آج بھی عالمی قانون کے لیے مشعلِ راہ ہے۔",
        speakerType: "narration",
      },
      {
        id: "ch7-2",
        startSec: 11.35,
        endSec: 16.9,
        en: "“Infuse your heart with mercy for all your subjects,”",
        ur: "آپ نے فرمایا: اپنے دل کو تمام رعایا کے لیے رحمت سے بھر لو،",
        speakerType: "quote",
      },
      {
        id: "ch7-3",
        startSec: 16.95,
        endSec: 24.0,
        en: "“for humanity is of two kinds: either your brothers in faith, or your equals in creation.”",
        ur: "کیونکہ انسان دو ہی طرح کے ہیں، یا تو دین میں تمہارے بھائی ہیں، یا خلقت میں تمہارے برابر۔",
        speakerType: "quote",
      },
    ],
  },
  {
    id: "ch-08-mihrab-dawn",
    index: 8,
    titleEn: "The Mihrab of Dawn — Eternal Legacy",
    titleUr: "محرابِ سحر — فُزتُ بِرَبِّ الکعبہ",
    milestoneDate: "19–21 Ramadan · 40 AH (661 CE)",
    milestoneLocation: "Great Mosque of Kufa & Najaf",
    durationSec: 41,
    mood: "elegiac",
    visualKind: "image",
    imageSrc: "/src/assets/images/najaf_dome_horizon_1796971685808.jpg",
    focalX: 0.5,
    kenBurns: {
      startScale: 1.0,
      endScale: 1.24,
      startX: -0.04,
      endX: 0.04,
      startY: 0.03,
      endY: -0.03,
    },
    lightAngleDeg: 50,
    accentTint: "rgba(212, 175, 55, 0.28)",
    poeticCoupletEn:
      "Born in the House of God, returning in the dawn of prayer—a life completed in a single word: Triumph.",
    poeticCoupletUr:
      "کعبہ میں آغاز، محرابِ سحر میں اختتام — ایک حیات جو ’فُزتُ بِرَبِّ الکعبہ‘ پہ مکمل ہوئی",
    historicalNote:
      "Struck in prostration during Fajr prayer in the Mosque of Kufa on 19 Ramadan 40 AH, Ali (AS) uttered 'Fuztu bi Rabbil Ka'bah'—asking that his attacker be treated with fairness and kindness until his passing on 21 Ramadan.",
    narrationScriptEn:
      "Before dawn on the nineteenth of Ramadan, he stepped toward prostration in the Mosque of Kufa. Struck in the midst of prayer, his final declaration was etched forever onto history: By the Lord of the Kaaba, I have succeeded. A beginning inside the House of God, and a return at the dawn mihrab—peace be upon Asadullah, Gate of Knowledge and Justice, forever.",
    narrationScriptUr:
      "انیس رمضان کی سحر سے قبل، آپ مسجدِ کوفہ میں سجدۂ الٰہی کی طرف بڑھے۔ عین حالتِ سجدہ میں زخم لگا، اور تاریخ کے سینے پر آپ کے آخری الفاظ نقش ہوگئے: فُزتُ بِرَبِّ الکعبہ، کعبہ کے رب کی قسم، میں کامیاب ہوگیا۔ بیت اللہ میں آغاز، اور محرابِ سحر میں اختتام۔ سلام ہو اسداللہ، بابِ علم و عدل پر، تا ابد۔",
    cues: [
      {
        id: "ch8-1",
        startSec: 0.5,
        endSec: 8.9,
        en: "Before dawn on the nineteenth of Ramadan, he stepped toward prostration in the Mosque of Kufa.",
        ur: "انیس رمضان کی سحر سے قبل، آپ مسجدِ کوفہ میں سجدۂ الٰہی کی طرف بڑھے۔",
        speakerType: "narration",
      },
      {
        id: "ch8-2",
        startSec: 8.95,
        endSec: 18.5,
        en: "Struck in the midst of prayer, his final declaration was etched forever onto history:",
        ur: "عین حالتِ سجدہ میں زخم لگا، اور تاریخ کے سینے پر آپ کے آخری الفاظ نقش ہوگئے:",
        speakerType: "narration",
      },
      {
        id: "ch8-3",
        startSec: 18.55,
        endSec: 26.8,
        en: "“Fuztu bi Rabbil Ka’bah — By the Lord of the Kaaba, I have succeeded.”",
        ur: "فُزتُ بِرَبِّ الکعبہ، کعبہ کے رب کی قسم، میں کامیاب ہوگیا۔",
        speakerType: "quote",
      },
      {
        id: "ch8-4",
        startSec: 26.85,
        endSec: 39.3,
        en: "“A beginning inside the House of God, and a return at the dawn mihrab. Peace be upon Asadullah, Gate of Knowledge and Justice, forever.”",
        ur: "بیت اللہ میں آغاز، اور محرابِ سحر میں اختتام۔ سلام ہو اسداللہ، بابِ علم و عدل پر، تا ابد۔",
        speakerType: "verse",
      },
    ],
  },
];

export const SHORTS_CLIPS: ShortsClip[] = [
  {
    id: "short-kaaba",
    titleEn: "Born Inside the House of God",
    titleUr: "کعبہ کے اندر ولادتِ باسعادت",
    hookEn: "13 Rajab · Dawn at Al-Ka'bah al-Musharrafah",
    sourceChapterId: "ch-01-sanctuary",
    durationSec: 38,
    tag: "Milestone · Makkah",
  },
  {
    id: "short-desert-revelation",
    titleEn: "First Light Across the Desert",
    titleUr: "صحرائے مکہ اور نورِ وحی",
    hookEn: "610 CE · Arabian dunes & Mount Hira",
    sourceChapterId: "ch-02-first-light",
    durationSec: 36,
    tag: "Revelation · Makkah",
  },
  {
    id: "short-mantle",
    titleEn: "Night of the Mantle (Laylat al-Mabit)",
    titleUr: "لیلۃ المَبیت — بسترِ رسول پر ایثار",
    hookEn: "40 swords outside, serene devotion within",
    sourceChapterId: "ch-03-laylat-mabit",
    durationSec: 36,
    tag: "Devotion · Hijrah",
  },
  {
    id: "short-zulfiqar",
    titleEn: "The Spirit of Zulfiqar",
    titleUr: "شجاعت و ضبطِ نفس — ذوالفقار",
    hookEn: "True valor is mastering one's own anger",
    sourceChapterId: "ch-05-spirit-zulfiqar",
    durationSec: 32,
    tag: "Chivalry · Zulfiqar",
  },
  {
    id: "short-fuztu",
    titleEn: "By the Lord of the Kaaba, I Succeeded",
    titleUr: "فُزتُ بِرَبِّ الکعبہ",
    hookEn: "21 Ramadan · The final dawn in Kufa",
    sourceChapterId: "ch-08-mihrab-dawn",
    durationSec: 41,
    tag: "Legacy · Dawn",
  },
];
