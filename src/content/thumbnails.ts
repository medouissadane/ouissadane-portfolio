/**
 * YouTube thumbnails: CH 02. PIXO's phone grows into a big "PIXO Tube" window laid out like the YouTube home page:
 * a row of filter chips (one per content type) and the grid of every thumbnail; the page scroll scrolls the grid.
 *
 * The images live in public/work/thumbnails/<folder>/NN.jpg (1280×720), one folder per content type,
 * taken from the Drive folders of the same types (newest first). Each title below goes with the image of the
 * same number (the first title is 01.jpg); the titles were written from what each thumbnail shows.
 *
 * HOW TO ADD ONE
 *  1. put the image (1280×720 .jpg) in the type's folder, next number: e.g. public/work/thumbnails/gaming/12.jpg
 *  2. add its title at the end of that type's `titles`.
 *  To give a thumbnail a channel or a YouTube link, add it to EXTRA with its path.
 *
 * "All" mixes the types (one of each in turn), like the YouTube home page.
 */
const GROUPS = [
  {
    type: "Vlogs",
    ar: "فلوغات",
    folder: "vlogs",
    titles: [
      "حياتي الجديدة!",
      "مفاجأة الشقة الجديدة",
      "انفجر الكفر في وسط الصحرا",
      "استقبلنا شباب باور",
      "تم القبض! في نيو مكسيكو",
      "تجهيزات السفر بالكرفان",
      "سرقت الكرفان!",
      "عودة العلاقات #7",
      "أول رحلة بالكرفان",
      "أخيراً اشتريت كرفان أمريكي #2",
    ],
  },
  {
    type: "Gaming",
    ar: "ألعاب",
    folder: "gaming",
    titles: [
      "اعتمدنا عليه وضيعنا! أنا بشيل القيم في Warzone",
      "لو لمستها انفجرت!",
      "Poppy Playtime 3: الجزء الثاني",
      "لعبة Poppy: Part II",
      "أقوى انتقام من Granny",
      "خمّن الرسمة في Gartic Phone",
      "مربوطين ببعض في Chained Together",
      "من اللي راح يفوز؟ تحدي FC",
      "جدي يلعب كود وجاب العيد",
      "مواجهة العملاق في Little Nightmares",
      "أول تجربة في Among Us",
      "وحش ضخم في الملاهي: Joyville",
      "وحش في البيت",
      "روكيت ليق: أقوى أهداف بالسيارات",
    ],
  },
  {
    type: "Stories",
    ar: "قصص",
    folder: "stories",
    titles: [
      "القبض على صديق بشار",
      "بابلو اسكوبار الصحراء",
      "هاكر سوري دمر البورصة",
      "هاكر عربي هدد البيت الأبيض",
      "سر التحول المرعب",
      "مجنون يحكم المافيا",
      "الجثة في البئر!",
      "عصابات التحكم بنتائج المباريات",
      "الجثة اختفت!",
      "أخطر عميل مزدوج بتاريخ مصر",
      "أخطر عميل مزدوج بتاريخ مصر: الزعيم يريده حياً",
      "مين بيتحكم فيك؟",
      "هتلر أمر بقتلها… وهي تحت حمايتنا",
      "جاسوسة أرعبت هتلر",
      "ليلة سقوط امبراطور البلطجية",
      "مرعب المافيات: جون ويك الروسي",
      "هاكر فضح شركة سوني",
      "ظل مختبئاً خمسين عاماً",
      "عصابة هزّت مايكروسوفت بالكامل",
      "أكبر خدعة في تاريخ كرة القدم",
      "الرجل الذي أنقذ صدام!",
      "أصغر هاكر سرق الملايين",
      "الجاسوس الذي غيّر التاريخ",
      "أخطر عصابة هاكرز نساء",
      "القاتل غير متوقع",
      "القاتل بينهم طوال الوقت",
    ],
  },
  {
    type: "Challenges",
    ar: "تحديات",
    folder: "challenges",
    titles: ["من تتوقع الكذاب؟!", "انتبه تطلع صوت!", "عشت كباكستاني 24 ساعة"],
  },
  {
    type: "Gym & fitness",
    ar: "رياضة وجيم",
    folder: "gym",
    titles: [
      "دايت بدون ميزان ولا حساب سعرات",
      "كم ترتاح لتكبر عضلاتك؟",
      "التمرين بعد سن الـ40",
      "التمرين حتى الفشل العضلي",
    ],
  },
  {
    type: "Football",
    ar: "كرة القدم",
    folder: "football",
    titles: [
      "خليها لبوصوفة!",
      "مدرب الاتحاد أحدهم… وأسماء جديدة لأندية روشن",
      "هدية روما لدى روسي ولغز مدرب الميلان",
      "من سيكون مدرب اليونايتد؟",
    ],
  },
  {
    type: "Movies & series",
    ar: "أفلام ومسلسلات",
    folder: "movies",
    titles: [
      "أفضل 10 أفلام جديدة لهذا العام",
      "أفضل 10 أفلام جديدة",
      "10 أفلام جديدة لازم تشوفها",
      "10 أفلام جديدة: من الأكشن للرعب",
      "أفضل 10 أفلام حربية",
      "أفضل 10 أفلام كورية",
      "أفضل 10 أفلام كوميديا",
    ],
  },
  {
    type: "Cooking",
    ar: "طبخ",
    folder: "cooking",
    titles: [
      "عملت الكبة: تفريزات رمضان",
      "لازانيا غير شكل",
      "أطيب كبسة بالحوش",
      "الذكاء الاصطناعي حدد فطورنا",
      "روتيني عالسحور",
      "عملت معكرونة بالباشميل",
      "عملت مقبلات رمضانية",
      "عملت بطاطا بالكريمة",
      "طبخت كبسة سعودية",
    ],
  },
  {
    type: "Self-development",
    ar: "تطوير الذات",
    folder: "self",
    titles: [
      "الدراسة، الزواج، المستقبل… كل شي فوق راسك؟",
      "من 300$ إلى دخل حقيقي",
      "منحة برلين SBW",
      "توقف عن الإباحية",
      "تجنبها فوراً في العشرينات",
    ],
  },
  {
    type: "Explainers",
    ar: "تحليل ومعلومات",
    folder: "explainers",
    titles: [
      "العالم بدون إنترنت والعواقب",
      "قصة الجميلة والوحش",
      "لماذا نتعاطف مع الأشرار؟ متلازمة ستوكهولم",
      "هل صُنع فيروس كورونا في المختبر؟",
      "قصة Tom and Jerry",
    ],
  },
] as const;

export const TYPES = GROUPS.map((g) => g.type);

export type Thumb = {
  type: (typeof GROUPS)[number]["type"];
  src?: string;
  title?: string;
  channel?: string;
  views?: string;
  ago?: string;
  duration?: string;
  url?: string;
};

/** optional details for one thumbnail, keyed by its src */
const EXTRA: Record<string, Partial<Thumb>> = {
  // "/work/thumbnails/gaming/01.jpg": { channel: "Channel", url: "https://youtube.com/watch?v=..." },
};

const byType = GROUPS.map((g) =>
  g.titles.map((title, k): Thumb => {
    const src = `/work/thumbnails/${g.folder}/${String(k + 1).padStart(2, "0")}.jpg`;
    return { type: g.type, src, title, channel: `${g.ar} · Thumbnail design`, ...EXTRA[src] };
  }),
);

/** shown first in "All", in this (shuffled) order: the picks, by folder/number */
const FEATURED = [
  "stories/10", "vlogs/05", "stories/04", "gaming/06", "stories/13", "movies/06", "stories/08", "vlogs/07", "stories/03",
  "stories/17", "gaming/07", "stories/06", "vlogs/04", "stories/11", "stories/05", "vlogs/08", "stories/09",
].map((p) => `/work/thumbnails/${p}.jpg`);

// the picks first, then one of each type in turn, until every type is used up
const all = byType.flat();
export const THUMBNAILS: Thumb[] = [
  ...FEATURED.map((src) => all.find((t) => t.src === src)!).filter(Boolean),
  ...Array.from({ length: Math.max(...byType.map((l) => l.length)) }, (_, k) => byType.map((l) => l[k]).filter(Boolean))
    .flat()
    .filter((t) => !FEATURED.includes(t.src!)),
];
