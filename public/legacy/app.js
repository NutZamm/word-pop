(function () {
  "use strict";

  if (
    window.__WORD_POP_LEGACY_INITIALIZED__ ||
    window.__WORD_POP_LEGACY_BOOTSTRAPPING__
  ) {
    return;
  }
  window.__WORD_POP_LEGACY_BOOTSTRAPPING__ = true;

  const DATA = window.WORD_POP_DATA;
  const LEARN_DATA = window.WORD_POP_LEARNING || {
    modules: [], vocabulary: [], grammar: [], fillBlanks: [], sentenceOrders: [],
    tenses: [], partsOfSpeech: [], readings: [], translations: [], achievements: []
  };

  if (
    !DATA ||
    !Array.isArray(DATA.words) ||
    !Array.isArray(DATA.categories) ||
    !DATA.words.length ||
    !DATA.categories.length
  ) {
    const app = document.getElementById("app");
    const message = "โหลดข้อมูลคำศัพท์ไม่สำเร็จ ลองเปิดใหม่อีกครั้ง";
    if (app) app.textContent = message;
    window.__WORD_POP_LEGACY_ERROR__ = message;
    window.__WORD_POP_LEGACY_BOOTSTRAPPING__ = false;
    window.dispatchEvent(new CustomEvent("wordpop:legacy-error", {
      detail: { message: message }
    }));
    return;
  }

  const STORAGE_KEY = "wordpop_state_v1";
  const DAILY_GOAL_OPTIONS = [50, 100, 150, 200];
  const DEFAULT_DAILY_GOAL = 100;
  const SPEECH_RATES = [0.75, 0.9, 1, 1.1, 1.25];
  const DEFAULT_SPEECH_RATE = 1;
  const LEARNER_LEVELS = [
    { level: 1, minXp: 0, title: "มือใหม่" },
    { level: 2, minXp: 100, title: "ผู้เริ่มฝึก" },
    { level: 3, minXp: 250, title: "นักสะสมคำ" },
    { level: 4, minXp: 500, title: "นักล่าคำศัพท์" },
    { level: 5, minXp: 850, title: "เซียนคำศัพท์" },
    { level: 6, minXp: 1300, title: "ปรมาจารย์คำ" },
    { level: 7, minXp: 1900, title: "ผู้เชี่ยวชาญภาษา" },
    { level: 8, minXp: 2700, title: "ปราชญ์แห่งคำ" },
    { level: 9, minXp: 3700, title: "ราชันแห่งภาษา" },
    { level: 10, minXp: 5000, title: "ตำนานสูงสุด" }
  ];
  const PROFILE_ACHIEVEMENTS = [
    { id: "xp-100", title: "ประกายแรก", description: "สะสม XP ให้ครบ 100 แต้ม", icon: "sparkles", metric: "xp", target: 100, unit: "XP" },
    { id: "streak-3", title: "มุ่งมั่น 3 วัน", description: "ฝึกต่อเนื่องให้ครบ 3 วัน", icon: "flame", metric: "bestStreak", target: 3, unit: "วัน" },
    { id: "quiz-5", title: "นักล่าคำ", description: "จบเกมล่าคำศัพท์ให้ครบ 5 รอบ", icon: "target", metric: "quizRounds", target: 5, unit: "รอบ" },
    { id: "correct-50", title: "มือแม่น", description: "ตอบคำถามถูกสะสม 50 ข้อ", icon: "check", metric: "correct", target: 50, unit: "ข้อ" },
    { id: "mastered-25", title: "รู้จัก 25 คำ", description: "ฝึกคำศัพท์จนจำได้แม่น 25 คำ", icon: "book", metric: "mastered", target: 25, unit: "คำ" },
    { id: "lists-3", title: "คนจัดหมวด", description: "สร้างรายการคำศัพท์ของตัวเอง 3 รายการ", icon: "folder", metric: "lists", target: 3, unit: "รายการ" },
    { id: "topic-badges-3", title: "นักสะสมป้าย", description: "เชี่ยวชาญคำศัพท์จนได้ป้ายหัวข้อ 3 ป้าย", icon: "medal", metric: "topicBadges", target: 3, unit: "ป้าย" },
    { id: "level-5", title: "เซียนคำศัพท์", description: "สะสม 850 XP เพื่อขึ้นสู่เลเวล 5", icon: "shield-star", metric: "xp", target: 850, unit: "XP" }
  ];
  const PROFILE_ACHIEVEMENT_IDS = new Set(
    PROFILE_ACHIEVEMENTS.map((achievement) => achievement.id)
  );
  const QUIZ_LENGTH = 10;
  const LEARNING_QUIZ_LENGTH = 10;
  const QUIZ_LENGTH_OPTIONS = [5, 10, 20];
  const DEFAULT_QUIZ_LENGTH = 10;
  const LEARNING_PASS_SCORE = 7;
  const LEARNING_GAME_LIVES = 3;
  const LEARNING_TIME_ATTACK_SECONDS = 15;
  const LEARNING_GAME_MODES = {
    choice: { id: "choice", title: "Choose the Answer", thai: "เลือกคำตอบ", copy: "เลือกคำตอบที่ถูกต้องจาก 4 ตัวเลือก", icon: "target" },
    fill: { id: "fill", title: "Fill the Gap", thai: "เติมคำ", copy: "พิมพ์คำที่หายไปให้ประโยคสมบูรณ์", icon: "pencil" },
    sentence: { id: "sentence", title: "Sentence Builder", thai: "เรียงประโยค", copy: "เรียงคำให้กลายเป็นประโยคที่ถูกต้อง", icon: "grid" },
    matching: { id: "matching", title: "Word Matching", thai: "จับคู่คำ", copy: "จับคู่โครงสร้างไวยากรณ์กับคำอธิบาย", icon: "swap" },
    detective: { id: "detective", title: "Grammar Detective", thai: "นักสืบไวยากรณ์", copy: "หาประโยคที่มีข้อผิดพลาด", icon: "eye" },
    timeAttack: { id: "timeAttack", title: "Time Attack", thai: "ท้าทายจับเวลา", copy: "ตอบก่อนหมดเวลา 15 วินาที", icon: "clock" }
  };
  const QUIZ_SECONDS = 12;
  const MATCH_PAIRS = 5;
  const FLASH_SESSION_SIZE = 10;
  const DAILY_QUESTS = [
    {
      id: "xp50",
      title: "เก็บ 50 XP วันนี้",
      hint: "สะสม XP ที่ได้วันนี้ให้ครบ 50",
      metric: "xp",
      target: 50,
      unit: "XP",
      reward: 10,
      icon: "sparkles"
    },
    {
      id: "rounds2",
      title: "จบควิซ 2 รอบ",
      hint: "เล่นควิซให้จบ 2 รอบวันนี้",
      metric: "rounds",
      target: 2,
      unit: "รอบ",
      reward: 15,
      icon: "target"
    },
    {
      id: "correct10",
      title: "ตอบถูก 10 ข้อ",
      hint: "ตอบคำถามในควิซถูก 10 ข้อวันนี้",
      metric: "correct",
      target: 10,
      unit: "ข้อ",
      reward: 20,
      icon: "pencil"
    }
  ];
  const DAILY_QUEST_IDS = DAILY_QUESTS.map((quest) => quest.id);
  const LEARN_VOCAB_LEVEL_TARGET = 6;
  const HISTORY_DAYS = 7;
  const WEEKDAY_SHORT_TH = ["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"];
  const WEEKDAY_FULL_TH = [
    "วันอาทิตย์",
    "วันจันทร์",
    "วันอังคาร",
    "วันพุธ",
    "วันพฤหัสบดี",
    "วันศุกร์",
    "วันเสาร์"
  ];
  const RING_CIRCUMFERENCE = 2 * Math.PI * 46;
  const FAMILY_CATALOG_URL = "/legacy/word-families.json";
  const SCREEN_TRANSITION_MS = 360;
  const MODAL_CLOSE_MS = 190;
  const NAV_GUARD_MS = 360;
  const STAGGER_CAP = 7;
  const LIST_NAME_MAX_LENGTH = 40;
  const WORD_NOTE_MAX_LENGTH = 240;
  const LIST_TONE_CLASSES = [
    "list-tone-yellow",
    "list-tone-pink",
    "list-tone-lime",
    "list-tone-blue"
  ];

  const DIFFICULTIES = {
    easy: {
      id: "easy",
      label: "ง่าย",
      seconds: 18,
      baseXp: 8,
      optionCount: 4,
      icon: "sparkles"
    },
    medium: {
      id: "medium",
      label: "กลาง",
      seconds: 12,
      baseXp: 10,
      optionCount: 5,
      icon: "target"
    },
    hard: {
      id: "hard",
      label: "ยาก",
      seconds: 7,
      baseXp: 14,
      optionCount: 6,
      icon: "flame"
    }
  };

  const QUIZ_MODES = {
    text: {
      id: "text",
      label: "อ่านคำ",
      hint: "เห็นคำภาษาอังกฤษบนการ์ด",
      icon: "eye"
    },
    listening: {
      id: "listening",
      label: "ฟังเสียง",
      hint: "ฟังเสียงคำแล้วเลือกความหมาย",
      icon: "headphones"
    },
    reverse: {
      id: "reverse",
      label: "ไทย → อังกฤษ",
      hint: "เห็นความหมายไทยแล้วเลือกคำภาษาอังกฤษ",
      icon: "swap"
    },
    typed: {
      id: "typed",
      label: "พิมพ์คำตอบ",
      hint: "เห็นความหมายไทยแล้วพิมพ์คำภาษาอังกฤษ",
      icon: "pencil"
    },
    dictation: {
      id: "dictation",
      label: "ฟังแล้วพิมพ์",
      hint: "ฟังเสียงคำแล้วพิมพ์คำภาษาอังกฤษ",
      icon: "headphones-pencil"
    }
  };

  const QUIZ_RUN_MODES = {
    standard: {
      id: "standard",
      label: "ปกติ",
      hint: "ครบ 10 ข้อแล้วสรุปผล",
      icon: "target"
    },
    endless: {
      id: "endless",
      label: "นิรันดร์",
      hint: "ไม่จำกัดข้อ • หมดเวลาแล้วแพ้",
      icon: "flame"
    }
  };

  const LEVELS = [
    { id: "all", label: "ทุกแบบ", short: "ทั้งหมด" },
    { id: "A1", label: "เริ่มต้น", short: "A1" },
    { id: "A2", label: "พื้นฐาน", short: "A2" },
    { id: "B1", label: "กลาง", short: "B1" },
    { id: "B2", label: "กลางสูง", short: "B2" },
    { id: "C1", label: "สูง", short: "C1" },
    { id: "C2", label: "เชี่ยวชาญ", short: "C2" }
  ];
  const LEVEL_IDS = LEVELS.map((level) => level.id);

  const TOPIC_PRIORITY = [
    "food",
    "travel",
    "emotions",
    "nature",
    "work",
    "basics"
  ];

  const CAT_TO_TOPIC = {
    academic: "work",
    arts: "basics",
    business: "work",
    city: "basics",
    clothes: "basics",
    daily: "basics",
    education: "work",
    emotions: "emotions",
    environment: "nature",
    family: "basics",
    food: "food",
    health: "basics",
    history: "basics",
    home: "basics",
    legal: "work",
    media: "work",
    money: "work",
    nature: "nature",
    politics: "work",
    school: "basics",
    science: "nature",
    shopping: "food",
    social: "basics",
    sports: "nature",
    technology: "work",
    time: "basics",
    travel: "travel",
    weather: "nature",
    work: "work"
  };

  const LIBRARY_TOPICS = [
    { id: "home", label: "บ้าน", icon: "home", tone: "blue" },
    { id: "family", label: "ครอบครัว", icon: "users", tone: "pink" },
    { id: "car", label: "รถยนต์", icon: "car", tone: "coral" },
    { id: "sea", label: "ทะเล", icon: "waves", tone: "blue" },
    { id: "food", label: "อาหาร", icon: "utensils", tone: "yellow" },
    { id: "clothes", label: "เสื้อผ้า", icon: "shirt", tone: "pink" },
    { id: "health", label: "สุขภาพ", icon: "heart-pulse", tone: "lime" },
    { id: "school", label: "โรงเรียน", icon: "school", tone: "yellow" },
    { id: "work", label: "ทำงาน", icon: "briefcase", tone: "coral" },
    { id: "money", label: "เงิน", icon: "wallet", tone: "lime" },
    { id: "technology", label: "เทคโนโลยี", icon: "cpu", tone: "blue" },
    { id: "sports", label: "กีฬา", icon: "ball", tone: "coral" },
    { id: "nature", label: "ธรรมชาติ", icon: "leaf", tone: "lime" },
    { id: "emotions", label: "ความรู้สึก", icon: "heart", tone: "pink" },
    { id: "travel", label: "การเดินทาง", icon: "plane", tone: "blue" },
    { id: "city", label: "เมือง", icon: "building", tone: "yellow" },
    { id: "daily", label: "ชีวิตประจำวัน", icon: "calendar", tone: "lime" },
    { id: "social", label: "สังคม", icon: "chat", tone: "blue" },
    { id: "arts", label: "ศิลปะ", icon: "palette", tone: "pink" },
    { id: "education", label: "การศึกษา", icon: "book", tone: "yellow" },
    { id: "science", label: "วิทยาศาสตร์", icon: "flask", tone: "blue" },
    { id: "weather", label: "ดินฟ้าอากาศ", icon: "cloud-sun", tone: "coral" },
    { id: "environment", label: "สิ่งแวดล้อม", icon: "globe", tone: "lime" },
    { id: "shopping", label: "ช้อปปิ้ง", icon: "cart", tone: "pink" },
    { id: "time", label: "เวลา", icon: "clock", tone: "yellow" },
    { id: "media", label: "สื่อ", icon: "tv", tone: "blue" },
    { id: "business", label: "ธุรกิจ", icon: "chart", tone: "coral" },
    { id: "legal", label: "กฎหมาย", icon: "scale", tone: "yellow" },
    { id: "politics", label: "การเมือง", icon: "landmark", tone: "blue" },
    { id: "history", label: "ประวัติศาสตร์", icon: "scroll", tone: "pink" },
    { id: "academic", label: "วิชาการ", icon: "star", tone: "lime" }
  ];

  const LIBRARY_TOPIC_BY_ID = new Map(
    LIBRARY_TOPICS.map((topic) => [topic.id, topic])
  );
  const LIBRARY_WORD_BATCH = 40;
  const RECENT_SEARCH_LIMIT = 5;
  const LIBRARY_TONES = ["blue", "yellow", "pink", "lime", "coral"];
  const LEVEL_ORDER = ["A1", "A2", "B1", "B2", "C1", "C2"];

  const CAR_TOPIC_RE =
    /(?:^|\s)(car|cars|vehicle|vehicles|automobile|auto|driving|driver|drivers|traffic|road|roads|highway|highways|street|streets|parking|garage|engine|tire|tires|tyre|brake|brakes|steering|seatbelt|motorbike|motorcycle|truck|trucks|bus|buses|taxi|van|fuel|petrol|gasoline|commute|commuter|commuters|pedestrian|pedestrians|carpool|carport|caravan|campervan|traffic jam|crosswalk|intersection|sidewalk|curb|traffic light|speed limit|license plate|roadside|road trip|driveway|headlight|windshield|bumper|dashboard|convertible|sedan|suv|hatchback|pickup|minivan|scooter|moped|rickshaw|tuk-tuk|tuk tuk|traffic cone|roundabout|toll|tollbooth|tunnel|bridge|flyover|overpass|underpass|bicycle|bike|bike lane)(?:\s|$)/;
  const CAR_TOPIC_EXCLUDE = new Set([
    "air traffic control",
    "bridge loan",
    "bridge",
    "cable car",
    "carpal tunnel",
    "clutch",
    "commuter rail",
    "curb appeal",
    "elevated train",
    "fire station",
    "flyover",
    "food truck festival",
    "food truck rally",
    "game engine",
    "garage sale",
    "gear",
    "high street",
    "horn",
    "night train",
    "overpass",
    "overnight train",
    "pedestrian bridge",
    "platform",
    "police station",
    "range hood",
    "scenic railway",
    "sleeper train",
    "space station",
    "station",
    "street food",
    "street food vendor",
    "street market",
    "street vendor",
    "subway",
    "subway station",
    "suspension bridge",
    "toll",
    "train",
    "train platform",
    "train station",
    "tram",
    "streetcar",
    "trunk",
    "tunnel",
    "underpass",
    "wall street",
    "weather station",
    "wind tunnel"
  ]);

  const SEA_TOPIC_RE =
    /(?:^|\s)(sea|seas|ocean|oceans|oceanic|marine|beach|beaches|coast|coasts|coastal|shore|shores|shoreline|wave|waves|tide|tides|tidal|coral|corals|reef|reefs|island|islands|surf|surfer|surfing|dive|diving|diver|swim|swimming|swimmer|sail|sailing|sailor|sailors|boat|boats|ship|ships|harbor|harbour|port|ports|seafood|seashell|seashells|shell|shells|mermaid|yacht|yachts|ferry|ferries|submarine|underwater|seaside|lighthouse|lighthouses|bay|bays|lagoon|lagoons|snorkel|snorkeling|tsunami|fish|fishes|fishing|fisherman|fishermen|anchovy|anchovies|barnacle|barnacles|clams|crab|crabs|dolphin|dolphins|jellyfish|kelp|lobster|lobsters|octopus|oyster|oysters|prawn|prawns|salmon|seagull|seagulls|seahorse|seahorses|seaweed|shark|sharks|shellfish|shrimp|squid|starfish|stingray|turtle|turtles|whale|whales|coastline|coastguard|boardwalk|pier|jetty|marina|nautical|voyage|cruise|canoe|kayak|kayaking|paddle|watersports|cove|atoll|archipelago|sand|sandy|sandcastle|driftwood|seagrass|mangrove|saltwater|seawater|coral reef)(?:\s|$)/;
  const SEA_TOPIC_EXCLUDE = new Set([
    "atmospheric river",
    "bay window",
    "cold wave",
    "cruise control",
    "estuary",
    "fish market",
    "fish sauce",
    "heat island",
    "heat wave",
    "lake",
    "lake effect",
    "loan shark",
    "pond",
    "rafting",
    "river",
    "seafood restaurant",
    "shell company",
    "shore excursion",
    "tropical disease",
    "tropical fruit",
    "tropical storm",
    "underwater",
    "waterfall",
    "white-water rafting"
  ]);

  const SEED_CATEGORY_TO_LIBRARY = {
    basics: "daily",
    food: "food",
    travel: "travel",
    work: "work",
    emotions: "emotions",
    nature: "nature"
  };

  function seedLibraryTopics(word) {
    const result = [];
    const mapped = SEED_CATEGORY_TO_LIBRARY[word.category];
    if (mapped) result.push(mapped);

    const lowerWord = String(word.word || "").toLowerCase();
    if (
      CAR_TOPIC_RE.test(lowerWord) &&
      !CAR_TOPIC_EXCLUDE.has(lowerWord) &&
      result.indexOf("car") === -1
    ) {
      result.push("car");
    }
    if (
      SEA_TOPIC_RE.test(lowerWord) &&
      !SEA_TOPIC_EXCLUDE.has(lowerWord) &&
      result.indexOf("sea") === -1
    ) {
      result.push("sea");
    }

    return result;
  }

  const seedWords = DATA.words.map((word) =>
    Object.assign({}, word, {
      level: word.level || "A2",
      phonetic: word.phonetic || "",
      topics: [word.category],
      libraryTopics: seedLibraryTopics(word)
    })
  );

  let words = seedWords.slice();
  let wordById = new Map(words.map((word) => [word.id, word]));
  let bankLoading = false;
  let bankLoaded = true;
  let bankFailed = false;
  let familyCatalog = [];
  let familyById = new Map();
  let familyCatalogLoading = false;
  let familyCatalogLoaded = false;
  let familyCatalogError = "";
  let familySearchQuery = "";
  let currentFamilyId = null;
  let familyChallengeSession = null;
  let wordDetailOrigin = { screen: "search" };

  const categories = DATA.categories;
  const categoryById = new Map(
    categories.map((category) => [category.id, category])
  );
  const reducedMotion = Boolean(
    window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );

  const $ = (selector, root) => (root || document).querySelector(selector);
  const $$ = (selector, root) =>
    Array.from((root || document).querySelectorAll(selector));

  const els = {
    confettiLayer: $("#confetti-layer"),
    toast: $("#toast"),
    floatingNav: $("#floating-nav"),
    screens: $$(".screen"),
    brandHome: $("#brand-home"),
    todayDate: $("#today-date"),
    headerStreak: $("#header-streak"),
    headerStreakCount: $("#header-streak-count"),
    soundToggle: $("#sound-toggle"),
    soundIconUse: $("#sound-icon-use"),
    goalRingProgress: $("#goal-ring-progress"),
    goalRingWrap: $(".goal-ring-wrap"),
    goalXpValue: $("#goal-xp-value"),
    goalTitle: $("#goal-title"),
    goalCopy: $("#goal-copy"),
    goalProgressCopy: $("#goal-progress-copy"),
    goalProgressPercent: $("#goal-progress-percent"),
    goalProgressTrack: $("#goal-progress-track"),
    goalProgressFill: $("#goal-progress-fill"),
    goalStartActivity: $("#goal-start-activity"),
    goalStreakText: $("#goal-streak-text"),
    goalMasteredText: $("#goal-mastered-text"),
    goalLevel: $("#goal-level"),
    goalLevelNumber: $("#goal-level-number"),
    goalLevelTitle: $("#goal-level-title"),
    goalLevelRemaining: $("#goal-level-remaining"),
    goalLevelTrack: $("#goal-level-track"),
    goalLevelFill: $("#goal-level-fill"),
    weeklyBars: $("#weekly-bars"),
    weeklyDetailDay: $("#weekly-detail-day"),
    weeklyDetailXp: $("#weekly-detail-xp"),
    weeklyDetailSessions: $("#weekly-detail-sessions"),
    weeklyDetailWords: $("#weekly-detail-words"),
    openProgress: $("#open-progress"),
    openAchievements: $("#open-achievements"),
    achievementProfileCount: $("#achievement-profile-count"),
    achievementsBack: $("#achievements-back"),
    achievementsTitle: $("#achievements-title"),
    achievementUnlockedCount: $("#achievement-unlocked-count"),
    achievementTotalCount: $("#achievement-total-count"),
    achievementOverviewNote: $("#achievement-overview-note"),
    achievementLevelTitle: $("#achievement-level-title"),
    achievementLevelNumber: $("#achievement-level-number"),
    achievementXpValue: $("#achievement-xp-value"),
    achievementLevelNext: $("#achievement-level-next"),
    achievementLevelPercent: $("#achievement-level-percent"),
    achievementLevelProgress: $("#achievement-level-progress"),
    achievementLevelFill: $("#achievement-level-fill"),
    achievementGridCount: $("#achievement-grid-count"),
    achievementGrid: $("#achievement-grid"),
    achievementTopicCount: $("#achievement-topic-count"),
    achievementTopicBadges: $("#achievement-topic-badges"),
    achievementShareDialog: $("#achievement-share-dialog"),
    achievementShareClose: $("#achievement-share-close"),
    achievementShareImage: $("#achievement-share-image"),
    achievementShareStatus: $("#achievement-share-status"),
    achievementShareError: $("#achievement-share-error"),
    achievementShareSend: $("#achievement-share-send"),
    achievementShareDownload: $("#achievement-share-download"),
    progressTitle: $("#progress-title"),
    progressMonthPrev: $("#progress-month-prev"),
    progressMonthNext: $("#progress-month-next"),
    progressMonthLabel: $("#progress-month-label"),
    progressCalendar: $("#progress-calendar-grid"),
    progressBadgeTotal: $("#progress-badge-total"),
    progressTotalXp: $("#progress-total-xp"),
    progressTotalSessions: $("#progress-total-sessions"),
    progressTotalWords: $("#progress-total-words"),
    progressTotalDays: $("#progress-total-days"),
    progressMonthlyAccuracy: $("#progress-monthly-accuracy"),
    progressDetailDay: $("#progress-detail-day"),
    progressDetailXp: $("#progress-detail-xp"),
    progressDetailSessions: $("#progress-detail-sessions"),
    progressDetailWords: $("#progress-detail-words"),
    progressDetailAccuracy: $("#progress-detail-accuracy"),
    progressGoalOptions: $("#progress-goal-options"),
    progressGoalCopy: $("#progress-goal-copy"),
    progressSpeechVoice: $("#progress-speech-voice"),
    progressSpeechVoiceHint: $("#progress-speech-voice-hint"),
    progressSpeechRates: $("#progress-speech-rates"),
    progressSpeechTest: $("#progress-speech-test"),
    progressBackupExport: $("#backup-export"),
    progressBackupImport: $("#backup-import"),
    progressBackupFile: $("#backup-file-input"),
    categoryChips: $("#category-chips"),
    openLearning: $("#open-learning"),
    homeLearnProgress: $("#home-learn-progress"),
    learnNavBack: $("#learn-nav-back"),
    learnBreadcrumb: $("#learn-breadcrumb"),
    learnPageTitle: $("#learn-page-title"),
    learnXpValue: $("#learn-xp-value"),
    learnLevelBar: $("#learn-level-bar"),
    learnHub: $("#learn-hub"),
    learnTotalXp: $("#learn-total-xp"),
    learnOverallAccuracy: $("#learn-overall-accuracy"),
    learnDoneCount: $("#learn-done-count"),
    learnWeakSection: $("#learn-weak-section"),
    learnWeakCopy: $("#learn-weak-copy"),
    learnReviewWeak: $("#learn-review-weak"),
    learnAchievementCount: $("#learn-achievement-count"),
    learnAchievements: $("#learn-achievements"),
    learnModules: $("#learn-modules"),
    learnModuleCount: $("#learn-module-count"),
    learnModulePanel: $("#learn-module-panel"),
    learnModuleIcon: $("#learn-module-icon"),
    learnModuleIconUse: $("#learn-module-icon-use"),
    learnModuleKicker: $("#learn-module-kicker"),
    learnModuleTitle: $("#learn-module-title"),
    learnModuleDescription: $("#learn-module-description"),
    learnModuleProgressLabel: $("#learn-module-progress-label"),
    learnModuleProgressPercent: $("#learn-module-progress-percent"),
    learnModuleProgress: $("#learn-module-progress"),
    learnModuleProgressFill: $("#learn-module-progress-fill"),
    learnModuleStart: $("#learn-module-start"),
    learnModuleExamStart: $("#learn-module-exam-start"),
    learnModuleExamStatus: $("#learn-module-exam-status"),
    learnModuleActions: $("#learn-module-actions"),
    learnGrammarGame: $("#learn-grammar-game"),
    learnGrammarStages: $("#learn-grammar-stages"),
    learnGrammarStageProgress: $("#learn-grammar-stage-progress"),
    learnGrammarGameModes: $("#learn-grammar-game-modes"),
    learnGrammarGameStart: $("#learn-grammar-game-start"),
    learnGrammarStageHelp: $("#learn-grammar-stage-help"),
    learnModuleItems: $("#learn-module-items"),
    learnVocabularyList: $("#learn-vocabulary-list"),
    learnLessonPanel: $("#learn-lesson-panel"),
    learnLessonContent: $("#learn-lesson-content"),
    learnLessonStart: $("#learn-lesson-start"),
    learnPracticePanel: $("#learn-practice-panel"),
    learnQuestionCount: $("#learn-question-count"),
    learnQuestionLevel: $("#learn-question-level"),
    learnQuestionProgress: $("#learn-question-progress"),
    learnQuestionProgressFill: $("#learn-question-progress-fill"),
    learnGameStatus: $("#learn-game-status"),
    learnGameScore: $("#learn-game-score"),
    learnGameCombo: $("#learn-game-combo"),
    learnGameComboCount: $("#learn-game-combo-count"),
    learnGameHearts: $("#learn-game-hearts"),
    learnTimeAttack: $("#learn-time-attack"),
    learnTimeAttackValue: $("#learn-time-attack-value"),
    learnTimeAttackTrack: $("#learn-time-attack-track"),
    learnTimeAttackFill: $("#learn-time-attack-fill"),
    learnQuestionCard: $("#learn-question-card"),
    learnQuestionKicker: $("#learn-question-kicker"),
    learnQuestionTitle: $("#learn-question-title"),
    learnQuestionHint: $("#learn-question-hint"),
    learnQuestionError: $("#learn-question-error"),
    learnQuestionErrorCopy: $("#learn-question-error-copy"),
    learnQuestionErrorBack: $("#learn-question-error-back"),
    learnListenRow: $("#learn-listen-row"),
    learnAudioButton: $("#learn-audio-button"),
    learnAnswerMode: $("#learn-answer-mode"),
    learnOptions: $("#learn-options"),
    learnTypedAnswer: $("#learn-typed-answer"),
    learnAnswerInput: $("#learn-answer-input"),
    learnOrderAnswer: $("#learn-order-answer"),
    learnOrderBuilt: $("#learn-order-built"),
    learnOrderPool: $("#learn-order-pool"),
    learnOrderReset: $("#learn-order-reset"),
    learnMatchAnswer: $("#learn-match-answer"),
    learnMatchLabel: $("#learn-match-label"),
    learnMatchList: $("#learn-match-list"),
    learnMatchReset: $("#learn-match-reset"),
    learnSubmit: $("#learn-submit"),
    learnFeedback: $("#learn-feedback"),
    learnFeedbackMark: $("#learn-feedback-mark"),
    learnFeedbackIcon: $("#learn-feedback-icon"),
    learnFeedbackTitle: $("#learn-feedback-title"),
    learnFeedbackAnswer: $("#learn-feedback-answer"),
    learnFeedbackTranslation: $("#learn-feedback-translation"),
    learnTranslationText: $("#learn-translation-text"),
    learnFeedbackExplanation: $("#learn-feedback-explanation"),
    learnFeedbackVocabulary: $("#learn-feedback-vocabulary"),
    learnNext: $("#learn-next"),
    learnResultPanel: $("#learn-result-panel"),
    learnResultCard: $(".learn-result-card"),
    learnResultTitle: $("#learn-result-title"),
    learnResultCopy: $("#learn-result-copy"),
    learnResultScore: $("#learn-result-score"),
    learnResultAccuracy: $("#learn-result-accuracy"),
    learnResultXp: $("#learn-result-xp"),
    learnResultPoints: $("#learn-result-points"),
    learnResultCombo: $("#learn-result-combo"),
    learnResultReview: $("#learn-result-review"),
    learnResultMissed: $("#learn-result-missed"),
    learnResultRepeat: $("#learn-result-repeat"),
    learnResultReviewErrors: $("#learn-result-review-errors"),
    learnResultModule: $("#learn-result-module"),
    openLibrary: $("#open-library"),
    libraryEntryCount: $("#library-entry-count"),
    dailyQuests: $("#daily-quests"),
    missedReview: $("#missed-review"),
    dueReview: $("#due-review"),
    libraryTitle: $("#library-title"),
    libraryTotalPill: $("#library-total-pill"),
    libraryPrev: $("#library-prev"),
    libraryNext: $("#library-next"),
    topicCarousel: $("#topic-carousel"),
    libraryStatus: $("#library-status"),
    openVocabularySearch: $("#open-vocabulary-search"),
    vocabularySearchTitle: $("#vocabulary-search-title"),
    vocabularySearchInput: $("#vocabulary-search-input"),
    vocabularySearchClear: $("#vocabulary-search-clear"),
    vocabularySearchCount: $("#vocabulary-search-count"),
    vocabularySearchQuickstart: $("#vocabulary-search-quickstart"),
    vocabularySearchQuickstartRow: $("#vocabulary-search-quickstart-row"),
    vocabularySearchQuizQuickstart: $("#vocabulary-search-quiz-quickstart"),
    vocabularySearchLoading: $("#vocabulary-search-loading"),
    vocabularySearchResults: $("#vocabulary-search-results"),
    vocabularySearchLoadMore: $("#vocabulary-search-load-more"),
    vocabularySearchEmpty: $("#vocabulary-search-empty"),
    vocabularySearchEmptyTitle: $("#vocabulary-search-empty-title"),
    vocabularySearchEmptyCopy: $("#vocabulary-search-empty-copy"),
    vocabularySearchFilters: $("#vocabulary-search-filters"),
    vocabularySearchLevels: $("#vocabulary-search-levels"),
    vocabularySearchTopic: $("#vocabulary-search-topic"),
    vocabularySearchResetFilters: $("#vocabulary-search-reset-filters"),
    vocabularySearchRecent: $("#vocabulary-search-recent"),
    vocabularySearchRecentList: $("#vocabulary-search-recent-list"),
    vocabularySearchRecentClear: $("#vocabulary-search-recent-clear"),
    wordDetailTitle: $("#word-detail-title"),
    wordDetailBack: $("#word-detail-back"),
    wordDetailContent: $("#word-detail-content"),
    familyEntryCount: $("#family-entry-count"),
    familiesCountPill: $("#families-count-pill"),
    familySearchInput: $("#family-search-input"),
    familyStatus: $("#family-status"),
    familyRetry: $("#family-retry"),
    familyList: $("#family-list"),
    familyLoadMore: $("#family-load-more"),
    familyEmpty: $("#family-empty"),
    familyEmptyTitle: $("#family-empty-title"),
    familyEmptyCopy: $("#family-empty-copy"),
    familyTitle: $("#family-title"),
    familyDetailCount: $("#family-detail-count"),
    familyDetailContent: $("#family-detail-content"),
    familyBack: $("#family-back"),
    familyChallengeBack: $("#family-challenge-back"),
    familyChallengePanel: $("#family-challenge-panel"),
    familyChallengeTitle: $("#family-challenge-title"),
    familyChallengeXp: $("#family-challenge-xp"),
    familyChallengeProgressLabel: $("#family-challenge-progress-label"),
    familyChallengeRoot: $("#family-challenge-root"),
    familyChallengeProgress: $("#family-challenge-progress"),
    familyChallengeProgressFill: $("#family-challenge-progress-fill"),
    familyChallengePrompt: $("#family-challenge-prompt"),
    familyChallengeOptions: $("#family-challenge-options"),
    familyChallengeFeedback: $("#family-challenge-feedback"),
    familyChallengeFeedbackTitle: $("#family-challenge-feedback-title"),
    familyChallengeFeedbackCopy: $("#family-challenge-feedback-copy"),
    familyChallengeNext: $("#family-challenge-next"),
    familyChallengeResult: $("#family-challenge-result"),
    familyChallengeResultTitle: $("#family-challenge-result-title"),
    familyChallengeResultCopy: $("#family-challenge-result-copy"),
    familyChallengeRetry: $("#family-challenge-retry"),
    familyChallengeReturn: $("#family-challenge-return"),
    familyProgressEntry: $("#family-progress-entry"),
    familyProgressRounds: $("#family-progress-rounds"),
    familyProgressAccuracy: $("#family-progress-accuracy"),
    openFavorites: $("#open-favorites"),
    favoritesEntryCount: $("#favorites-entry-count"),
    favoritesTitle: $("#favorites-title"),
    favoritesCountPill: $("#favorites-count-pill"),
    favoritesQuickstart: $("#favorites-quickstart"),
    favoritesStartFlash: $("#favorites-start-flash"),
    favoritesStartQuiz: $("#favorites-start-quiz"),
    favoritesList: $("#favorites-list"),
    favoritesEmpty: $("#favorites-empty"),
    openLists: $("#open-lists"),
    listsEntryCount: $("#lists-entry-count"),
    listsBack: $("#lists-back"),
    listsKicker: $("#lists-kicker"),
    listsTitle: $("#lists-title"),
    listsCountPill: $("#lists-count-pill"),
    listsGridView: $("#lists-grid-view"),
    listsCreateButton: $("#lists-create-button"),
    listsGrid: $("#lists-grid"),
    listsEmpty: $("#lists-empty"),
    listDetailView: $("#list-detail-view"),
    listRenameButton: $("#list-rename-button"),
    listDeleteButton: $("#list-delete-button"),
    listQuickstart: $("#list-quickstart"),
    listStartFlash: $("#list-start-flash"),
    listStartQuiz: $("#list-start-quiz"),
    listWordList: $("#list-word-list"),
    listEmpty: $("#list-empty"),
    levelBoardTopicName: $("#level-board-topic-name"),
    levelBoardCount: $("#level-board-count"),
    levelBoardOpen: $("#level-board-open"),
    levelBoard: $("#level-board"),
    topicTitle: $("#topic-title"),
    topicCountPill: $("#topic-count-pill"),
    topicHeroIcon: $("#topic-hero-icon"),
    topicHeroUse: $("#topic-hero-use"),
    topicHeroTitle: $("#topic-hero-title"),
    topicHeroMeta: $("#topic-hero-meta"),
    topicMasteryBadge: $("#topic-mastery-badge"),
    topicBadgeProgress: $("#topic-badge-progress"),
    topicHeroPercent: $("#topic-hero-percent"),
    topicHeroFill: $("#topic-hero-fill"),
    topicStartFlash: $("#topic-start-flash"),
    topicStartQuiz: $("#topic-start-quiz"),
    topicStartMatch: $("#topic-start-match"),
    topicStudyNote: $("#topic-study-note"),
    topicListCount: $("#topic-list-count"),
    topicFilters: $("#topic-filters"),
    topicWordList: $("#topic-word-list"),
    topicLoadMore: $("#topic-load-more"),
    topicListEnd: $("#topic-list-end"),
    quizModeTimeText: $("#quiz-mode-time-text"),
    settingsSummaryText: $("#settings-summary-text"),
    bankStatus: $("#bank-status"),
    levelChips: $("#level-chips"),
    difficultyOptions: $("#difficulty-options"),
    quizModeOptions: $("#quiz-mode-options"),
    quizRunModeOptions: $("#quiz-run-mode-options"),
    quizLengthOptions: $("#quiz-length-options"),
    quizLengthHint: $("#quiz-length-hint"),
    quizRunModeBadge: $("#start-quiz .mode-badge"),
    sentenceRunBadge: $("#start-sentence .mode-badge"),
    startQuiz: $("#start-quiz"),
    startFlash: $("#start-flash"),
    startMatch: $("#start-match"),
    startSentence: $("#start-sentence"),
    sentenceModeTimeText: $("#sentence-mode-time-text"),
    flashDueBadge: $("#flash-due-badge"),
    dailyCategory: $("#daily-category"),
    dailyWord: $("#daily-word"),
    dailyPhonetic: $("#daily-phonetic"),
    dailyAudio: $("#daily-audio"),
    dailyReveal: $("#daily-reveal"),
    dailyMeaning: $("#daily-meaning"),
    dailyExampleEn: $("#daily-example-en"),
    dailyExampleTh: $("#daily-example-th"),
    dailyToggle: $("#daily-toggle"),
    dailyToggleIcon: $("#daily-toggle-icon"),
    dailyToggleLabel: $("#daily-toggle-label"),
    resetProgress: $("#reset-progress"),
    quizSettings: $("#quiz-settings"),
    settingsSummary: $(".settings-summary"),
    resetModal: $("#reset-modal"),
    resetCancel: $("#reset-cancel"),
    resetConfirm: $("#reset-confirm"),
    restoreModal: $("#restore-modal"),
    restoreSummary: $("#restore-summary"),
    restoreCancel: $("#restore-cancel"),
    restoreConfirm: $("#restore-confirm"),
    startConfirmModal: $("#start-confirm-modal"),
    startConfirmIconUse: $("#start-confirm-icon-use"),
    startConfirmTitle: $("#start-confirm-title"),
    startConfirmCopy: $("#start-confirm-copy"),
    startConfirmSummary: $("#start-confirm-summary"),
    startConfirmNote: $("#start-confirm-note"),
    startConfirmCancel: $("#start-confirm-cancel"),
    startConfirmAccept: $("#start-confirm-accept"),
    startConfirmAcceptLabel: $("#start-confirm-accept-label"),
    listPickerModal: $("#list-picker-modal"),
    listPickerTitle: $("#list-picker-title"),
    listPickerCopy: $("#list-picker-copy"),
    listPickerOptions: $("#list-picker-options"),
    listPickerNewInput: $("#list-picker-new-input"),
    listPickerNewCreate: $("#list-picker-new-create"),
    listPickerDone: $("#list-picker-done"),
    listNameModal: $("#list-name-modal"),
    listNameIconUse: $("#list-name-icon-use"),
    listNameTitle: $("#list-name-title"),
    listNameCopy: $("#list-name-copy"),
    listNameInput: $("#list-name-input"),
    listNameError: $("#list-name-error"),
    listNameCancel: $("#list-name-cancel"),
    listNameSave: $("#list-name-save"),
    listNameSaveLabel: $("#list-name-save-label"),
    quizXpLive: $("#quiz-xp-live"),
    quizTitle: $("#quiz-title"),
    quizQuestionCard: $("#quiz-question-card"),
    quizSticker: $("#quiz-sticker"),
    quizProgressLabel: $("#quiz-progress-label"),
    quizCombo: $("#quiz-combo"),
    quizComboCount: $("#quiz-combo-count"),
    quizProgressTrack: $("#quiz-progress-track"),
    quizProgressFill: $("#quiz-progress-fill"),
    quizTimerTrack: $("#quiz-timer-track"),
    quizTimerFill: $("#quiz-timer-fill"),
    quizTimeText: $("#quiz-time-text"),
    quizTimerRow: $(".timer-row"),
    quizWord: $("#quiz-word"),
    quizPhonetic: $("#quiz-phonetic"),
    quizAudio: $("#quiz-audio"),
    quizReplay: $("#quiz-replay"),
    quizCategory: $("#quiz-category"),
    quizOptions: $("#quiz-options"),
    quizTypedForm: $("#quiz-typed-form"),
    quizAnswerInput: $("#quiz-answer-input"),
    quizAnswerHelp: $("#quiz-answer-help"),
    quizAnswerError: $("#quiz-answer-error"),
    quizHintButton: $("#quiz-hint-button"),
    quizHintText: $("#quiz-hint-text"),
    quizAnswerSubmit: $("#quiz-answer-submit"),
    quizFeedback: $("#quiz-feedback"),
    quizFeedbackUse: $("#quiz-feedback-use"),
    quizFeedbackTitle: $("#quiz-feedback-title"),
    quizFeedbackSub: $("#quiz-feedback-sub"),
    quizFeedbackReveal: $("#quiz-feedback-reveal"),
    quizFeedbackRevealLabel: $("#quiz-feedback-reveal-label"),
    quizFeedbackWord: $("#quiz-feedback-word"),
    quizFeedbackPhonetic: $("#quiz-feedback-phonetic"),
    quizFeedbackExampleEn: $("#quiz-feedback-example-en"),
    quizFeedbackExampleTh: $("#quiz-feedback-example-th"),
    quizFeedbackAudio: $("#quiz-feedback-audio"),
    quizNext: $("#quiz-next"),
    quizNextLabel: $("#quiz-next-label"),
    flashXpLive: $("#flash-xp-live"),
    flashProgressLabel: $("#flash-progress-label"),
    flashRepeatPill: $("#flash-repeat-pill"),
    flashRepeatCount: $("#flash-repeat-count"),
    flashProgressTrack: $("#flash-progress-track"),
    flashProgressFill: $("#flash-progress-fill"),
    flashcard: $("#flashcard"),
    flashDots: $("#flash-dots"),
    flashWord: $("#flash-word"),
    flashPhonetic: $("#flash-phonetic"),
    flashCategory: $("#flash-category"),
    flashMeaning: $("#flash-meaning"),
    flashExampleEn: $("#flash-example-en"),
    flashExampleTh: $("#flash-example-th"),
    flashNote: $("#flash-note"),
    flashAudio: $("#flash-audio"),
    flashFlip: $("#flash-flip"),
    flashActions: $("#flash-actions"),
    flashAgain: $("#flash-again"),
    flashKnown: $("#flash-known"),
    flashFavorite: $("#flash-favorite"),
    flashAddList: $("#flash-add-list"),
    matchXpLive: $("#match-xp-live"),
    matchTime: $("#match-time"),
    matchMistakes: $("#match-mistakes"),
    matchProgressLabel: $("#match-progress-label"),
    matchProgressTrack: $("#match-progress-track"),
    matchProgressFill: $("#match-progress-fill"),
    matchGrid: $("#match-grid"),
    matchPairTotal: $("#match-pair-total"),
    resultXpPill: $("#result-xp-pill"),
    resultBadge: $("#result-badge"),
    resultBadgeUse: $("#result-badge-use"),
    resultKicker: $("#result-kicker"),
    resultTitle: $("#result-title"),
    resultCopy: $("#result-copy"),
    goalBanner: $("#goal-banner"),
    goalBannerText: $("#goal-banner-text"),
    resultStats: $("#result-stats"),
    resultMissed: $("#result-missed"),
    resultMissedCount: $("#result-missed-count"),
    resultMissedList: $("#result-missed-list"),
    resultReplay: $("#result-replay"),
    resultReview: $("#result-review"),
    resultTopicButton: $("#result-topic-button"),
    resultTopicLabel: $("#result-topic-label"),
    resultSearchButton: $("#result-search-button"),
    resultHomeButton: $("#result-home-button")
  };

  function pad2(value) {
    return String(value).padStart(2, "0");
  }

  function todayKey(date) {
    const target = date || new Date();
    return (
      target.getFullYear() +
      "-" +
      pad2(target.getMonth() + 1) +
      "-" +
      pad2(target.getDate())
    );
  }

  function dayIndex(key) {
    const parts = String(key).split("-").map(Number);
    if (parts.length !== 3 || parts.some((part) => !Number.isFinite(part))) {
      return NaN;
    }
    return Math.floor(Date.UTC(parts[0], parts[1] - 1, parts[2]) / 86400000);
  }

  function validDateKey(key) {
    return (
      typeof key === "string" &&
      /^\d{4}-\d{2}-\d{2}$/.test(key) &&
      Number.isFinite(dayIndex(key))
    );
  }

  function toNumber(value) {
    const number = Number(value);
    return Number.isFinite(number) ? number : 0;
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (character) => {
      const map = {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
      };
      return map[character];
    });
  }

  function shuffle(list, random) {
    const rng = typeof random === "function" ? random : Math.random;
    const array = list.slice();
    for (let index = array.length - 1; index > 0; index -= 1) {
      const randomIndex = Math.floor(rng() * (index + 1));
      const temp = array[index];
      array[index] = array[randomIndex];
      array[randomIndex] = temp;
    }
    return array;
  }

  function uniqueWords(list) {
    const seen = new Set();
    const result = [];
    list.forEach((word) => {
      if (!word || seen.has(word.id)) return;
      seen.add(word.id);
      result.push(word);
    });
    return result;
  }

  function formatClock(ms) {
    const totalSeconds = Math.max(0, Math.floor(toNumber(ms) / 1000));
    return (
      pad2(Math.floor(totalSeconds / 60)) + ":" + pad2(totalSeconds % 60)
    );
  }

  function formatNumber(value) {
    const number = Math.max(0, Math.round(toNumber(value)));
    try {
      return number.toLocaleString("th-TH");
    } catch (error) {
      return String(number);
    }
  }

  function formatPhonetic(phonetic) {
    const text = String(phonetic || "").trim();
    if (!text) return "";
    if (/^[\/\[]/.test(text)) return text;
    return "/" + text + "/";
  }

  function formatThaiDate() {
    try {
      return new Intl.DateTimeFormat("th-TH", {
        weekday: "long",
        day: "numeric",
        month: "long"
      }).format(new Date());
    } catch (error) {
      return new Date().toLocaleDateString();
    }
  }

  function categoryLabel(categoryId) {
    const category = categoryById.get(categoryId);
    return category ? category.label : "";
  }

  function getDifficulty() {
    return DIFFICULTIES[state.difficulty] || DIFFICULTIES.medium;
  }

  function getQuizMode() {
    return QUIZ_MODES[state.quizMode] || QUIZ_MODES.text;
  }

  function getQuizRunMode() {
    return QUIZ_RUN_MODES[state.quizRunMode] || QUIZ_RUN_MODES.standard;
  }

  function normalizeQuizLength(value) {
    const parsed = Math.floor(toNumber(value));
    return QUIZ_LENGTH_OPTIONS.indexOf(parsed) !== -1
      ? parsed
      : DEFAULT_QUIZ_LENGTH;
  }

  function getConfiguredQuizLength() {
    return normalizeQuizLength(state.quizLength);
  }

  function quizRunCountLabel(available) {
    return getQuizRunMode().id === "endless"
      ? "ไม่จำกัด • หมดเวลาแล้วแพ้"
      : Math.min(getConfiguredQuizLength(), available) + " ข้อ";
  }

  function quizModeIcon(modeId) {
    if (modeId === "listening") return "headphones";
    if (modeId === "reverse") return "swap";
    if (modeId === "typed") return "pencil";
    if (modeId === "dictation") return "headphones-pencil";
    return "target";
  }

  function getLevelConfig(levelId) {
    for (let index = 0; index < LEVELS.length; index += 1) {
      if (LEVELS[index].id === levelId) return LEVELS[index];
    }
    return LEVELS[0];
  }

  function levelSummaryText() {
    if (state.levelFilter === "all") return "ทุกระดับ";
    const level = getLevelConfig(state.levelFilter);
    return level.short + " " + level.label;
  }

  function wordBadgeText(word, contextCategoryId) {
    let label = "";
    if (
      contextCategoryId &&
      contextCategoryId !== "all" &&
      Array.isArray(word.topics) &&
      word.topics.indexOf(contextCategoryId) !== -1
    ) {
      label = categoryLabel(contextCategoryId);
    } else {
      label = categoryLabel(word.category);
    }

    const pieces = [];
    if (word.level) pieces.push(word.level);
    if (label) pieces.push(label);
    return pieces.join(" • ");
  }

  function selectedWords(categoryId) {
    const levelFilter = state.levelFilter || "all";

    return words.filter((word) => {
      if (levelFilter !== "all" && word.level !== levelFilter) return false;
      if (categoryId === "all") return true;
      return (
        Array.isArray(word.topics) && word.topics.indexOf(categoryId) !== -1
      );
    });
  }

  function normalizeWordFamilyCatalog(data) {
    if (!data || typeof data !== "object" || !Array.isArray(data.families)) {
      throw new Error("The word-family catalog has an invalid format.");
    }
    if (
      data.license !== "CC0 1.0 Universal" ||
      !data.audienceFilter ||
      data.audienceFilter.content_rating !== "G" ||
      Number(data.audienceFilter.sensitivity_minimum) !== 4 ||
      Number(data.audienceFilter.kid_appropriate_minimum) !== 4
    ) {
      throw new Error("The word-family catalog did not pass its source and safety checks.");
    }

    const seen = new Set();
    return data.families
      .map((entry) => {
        if (!entry || typeof entry !== "object") return null;
        const id = normalizeWord(entry.id);
        const headword = normalizeWord(entry.headword);
        if (
          !id ||
          id !== headword ||
          !/^[a-z0-9-]+$/.test(id) ||
          !wordById.has(id) ||
          seen.has(id)
        ) {
          return null;
        }

        const relatives = Array.isArray(entry.members)
          ? Array.from(new Set(entry.members.map(normalizeWord))).filter(
              (member) => member && member !== id
            )
          : [];
        if (!relatives.length) return null;
        seen.add(id);
        return { id: id, headword: id, members: [id, ...relatives.sort()] };
      })
      .filter(Boolean)
      .sort((first, second) => first.id.localeCompare(second.id, "en"));
  }

  async function loadWordFamilyCatalog() {
    if (familyCatalogLoading || familyCatalogLoaded) return;
    familyCatalogLoading = true;
    familyCatalogError = "";
    updateFamilyCatalogStatus();

    try {
      if (typeof window.fetch !== "function") {
        throw new Error("This browser cannot load the word-family catalog.");
      }
      const response = await window.fetch(FAMILY_CATALOG_URL, {
        cache: "no-cache"
      });
      if (!response.ok) {
        throw new Error("Word-family catalog HTTP " + response.status);
      }
      const data = await response.json();
      familyCatalog = normalizeWordFamilyCatalog(data);
      if (!familyCatalog.length) {
        throw new Error("No safe word families match the built-in starter deck.");
      }
      familyById = new Map(familyCatalog.map((family) => [family.id, family]));
      familyCatalogLoaded = true;
      state.familyProgress = normalizeFamilyProgress(state.familyProgress);

      if (activeScreen === "family" && !familyById.has(currentFamilyId)) {
        currentFamilyId = null;
        showScreen("families", { history: "replace", direction: "back" });
      }
      if (
        activeScreen === "family-challenge" &&
        (!familyChallengeSession || !familyById.has(familyChallengeSession.familyId))
      ) {
        currentFamilyId = null;
        showScreen("families", { history: "replace", direction: "back" });
      }

      renderFamilyProgressSummary();
      if (activeScreen === "families") renderWordFamilies();
      if (activeScreen === "family" && currentFamilyId) {
        renderWordFamilyDetail(currentFamilyId);
      }
      if (activeScreen === "family-challenge" && familyChallengeSession) {
        renderFamilyChallenge();
      }
    } catch (error) {
      familyCatalogError =
        error && error.message ? error.message : "The word-family catalog could not be loaded.";
      if (activeScreen === "families") renderWordFamilies();
      if (activeScreen === "family") renderWordFamilyDetail(currentFamilyId);
    } finally {
      familyCatalogLoading = false;
      updateFamilyCatalogStatus();
      syncFamilyEntryCount();
    }
  }

  function normalizeDailyQuests(raw) {
    const today = todayKey();
    const base = { date: today, awarded: [] };
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return base;

    const date = validDateKey(raw.date) ? raw.date : today;
    const awarded = [];
    if (Array.isArray(raw.awarded)) {
      raw.awarded.forEach((id) => {
        if (
          typeof id === "string" &&
          DAILY_QUEST_IDS.indexOf(id) !== -1 &&
          awarded.indexOf(id) === -1
        ) {
          awarded.push(id);
        }
      });
    }
    return { date: date, awarded: awarded };
  }

  function defaultState() {
    return {
      xp: 0,
      todayXp: 0,
      todayDate: todayKey(),
      streak: 0,
      lastActiveDate: null,
      totalCorrect: 0,
      totalAnswered: 0,
      bestCombo: 0,
      mastery: {},
      reviewSchedule: {},
      wordNotes: {},
      favorites: [],
      recentSearches: [],
      lists: [],
      missedWordIds: [],
      dailyHistory: {},
      dailyQuests: { date: todayKey(), awarded: [] },
      topicBadges: [],
      topicBadgeDates: {},
      achievementUnlockDates: {},
      soundOn: true,
      dailyGoal: DEFAULT_DAILY_GOAL,
      speechVoice: "",
      speechRate: DEFAULT_SPEECH_RATE,
      goalNotifiedDate: null,
      levelFilter: "all",
      difficulty: "medium",
      quizMode: "text",
      quizRunMode: "standard",
      quizLength: DEFAULT_QUIZ_LENGTH,
      learningLevel: "all",
      learningProgress: { lessons: {}, modules: {}, achievements: [] }
    };
  }

  function loadState() {
    const base = defaultState();

    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return base;

      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        return base;
      }

      return normalizeSavedState(parsed);
    } catch (error) {
      return base;
    }
  }

  function normalizeSavedState(parsed) {
    const base = defaultState();

    try {
      const next = Object.assign({}, base, parsed);
      delete next.dailyChallenge;

      next.xp = Math.max(0, Math.floor(toNumber(next.xp)));
      next.todayXp = Math.max(0, Math.floor(toNumber(next.todayXp)));
      next.streak = Math.max(0, Math.floor(toNumber(next.streak)));
      next.totalCorrect = Math.max(0, Math.floor(toNumber(next.totalCorrect)));
      next.totalAnswered = Math.max(
        0,
        Math.floor(toNumber(next.totalAnswered))
      );
      next.totalCorrect = Math.min(next.totalCorrect, next.totalAnswered);
      next.bestCombo = Math.max(0, Math.floor(toNumber(next.bestCombo)));
      next.soundOn =
        typeof parsed.soundOn === "boolean" ? parsed.soundOn : true;
      next.todayDate = validDateKey(next.todayDate)
        ? next.todayDate
        : todayKey();
      next.lastActiveDate = validDateKey(next.lastActiveDate)
        ? next.lastActiveDate
        : null;
      next.goalNotifiedDate = validDateKey(next.goalNotifiedDate)
        ? next.goalNotifiedDate
        : null;
      const savedDailyGoal = Math.floor(toNumber(next.dailyGoal));
      next.dailyGoal =
        DAILY_GOAL_OPTIONS.indexOf(savedDailyGoal) !== -1
          ? savedDailyGoal
          : DEFAULT_DAILY_GOAL;
      next.speechVoice =
        typeof parsed.speechVoice === "string"
          ? parsed.speechVoice.trim().slice(0, 200)
          : "";
      next.speechRate = normalizeSpeechRate(parsed.speechRate);
      next.levelFilter = LEVEL_IDS.indexOf(next.levelFilter) !== -1
        ? next.levelFilter
        : "all";
      next.difficulty = DIFFICULTIES[next.difficulty]
        ? next.difficulty
        : "medium";
      next.quizMode = QUIZ_MODES[next.quizMode] ? next.quizMode : "text";
      next.quizRunMode = QUIZ_RUN_MODES[next.quizRunMode]
        ? next.quizRunMode
        : "standard";
      next.quizLength = normalizeQuizLength(next.quizLength);
      next.learningLevel = LEVEL_IDS.indexOf(parsed.learningLevel) !== -1
        ? parsed.learningLevel
        : "all";
      next.learningProgress = { lessons: {}, modules: {}, achievements: [] };
      const rawLearning = parsed.learningProgress;
      if (rawLearning && typeof rawLearning === "object" && !Array.isArray(rawLearning)) {
        const rawLessons = rawLearning.lessons;
        if (rawLessons && typeof rawLessons === "object" && !Array.isArray(rawLessons)) {
          Object.keys(rawLessons).forEach((key) => {
            if (!/^[a-z0-9-]+:[a-z0-9-]+$/.test(key)) return;
            const item = rawLessons[key];
            if (!item || typeof item !== "object" || Array.isArray(item)) return;
            const answered = Math.max(0, Math.floor(toNumber(item.answered)));
            const correct = Math.min(answered, Math.max(0, Math.floor(toNumber(item.correct))));
            const attempts = Math.max(answered, Math.floor(toNumber(item.attempts)));
            if (answered > 0 || item.completed === true) {
              next.learningProgress.lessons[key] = {
                attempts: attempts,
                answered: answered,
                correct: correct,
                completed: item.completed === true,
                lastCorrect: typeof item.lastCorrect === "boolean" ? item.lastCorrect : null
              };
            }
          });
        }
        const validLearnModules = new Set(
          (LEARN_DATA.modules || []).map((item) => item.id)
        );
        const rawModules = rawLearning.modules;
        if (rawModules && typeof rawModules === "object" && !Array.isArray(rawModules)) {
          Object.keys(rawModules).forEach((moduleId) => {
            if (!validLearnModules.has(moduleId)) return;
            const item = rawModules[moduleId];
            if (!item || typeof item !== "object" || Array.isArray(item)) return;
            const scoreValue = (value) =>
              typeof value === "number" && Number.isFinite(value)
                ? clamp(Math.floor(value), 0, LEARNING_QUIZ_LENGTH)
                : null;
            const lastScore = scoreValue(item.lastScore);
            const bestScore = scoreValue(item.bestScore);
            const cleanIds = (value) =>
              Array.isArray(value)
                ? Array.from(new Set(value.filter((id) => typeof id === "string" && /^[a-z0-9-]+$/.test(id)).slice(0, 100)))
                : [];
            next.learningProgress.modules[moduleId] = {
              practiceCompleted: item.practiceCompleted === true,
              attempts: Math.max(0, Math.floor(toNumber(item.attempts))),
              lastScore: lastScore,
              bestScore: bestScore,
              passed: item.passed === true || (bestScore !== null && bestScore >= LEARNING_PASS_SCORE),
              reviewNeededIds: cleanIds(item.reviewNeededIds),
              reviewedAfterFail: cleanIds(item.reviewedAfterFail)
            };
          });
        }
        const validLearnAchievements = new Set(
          (LEARN_DATA.achievements || []).map((item) => item.id)
        );
        if (Array.isArray(rawLearning.achievements)) {
          rawLearning.achievements.forEach((id) => {
            if (validLearnAchievements.has(id) && !next.learningProgress.achievements.includes(id)) {
              next.learningProgress.achievements.push(id);
            }
          });
        }
      }

      next.mastery = {};
      if (
        parsed.mastery &&
        typeof parsed.mastery === "object" &&
        !Array.isArray(parsed.mastery)
      ) {
        Object.keys(parsed.mastery).forEach((id) => {
          if (typeof id !== "string" || !id) return;
          const level = clamp(
            Math.floor(toNumber(parsed.mastery[id])),
            0,
            3
          );
          if (level > 0) next.mastery[id] = level;
        });
      }

      next.reviewSchedule = {};
      if (
        parsed.reviewSchedule &&
        typeof parsed.reviewSchedule === "object" &&
        !Array.isArray(parsed.reviewSchedule)
      ) {
        Object.keys(parsed.reviewSchedule).forEach((id) => {
          if (typeof id !== "string" || !id) return;
          const dateValue = parsed.reviewSchedule[id];
          if (validDateKey(dateValue)) next.reviewSchedule[id] = dateValue;
        });
      }

      next.favorites = [];
      if (Array.isArray(parsed.favorites)) {
        parsed.favorites.forEach((id) => {
          if (typeof id !== "string" || !id) return;
          if (next.favorites.indexOf(id) === -1) next.favorites.push(id);
        });
      }

      next.wordNotes = {};
      if (
        parsed.wordNotes &&
        typeof parsed.wordNotes === "object" &&
        !Array.isArray(parsed.wordNotes)
      ) {
        Object.keys(parsed.wordNotes).forEach((wordId) => {
          if (!wordId) return;
          const note = normalizeWordNote(parsed.wordNotes[wordId]);
          if (note) next.wordNotes[wordId] = note;
        });
      }

      next.recentSearches = normalizeRecentSearches(parsed.recentSearches);

      next.lists = [];
      if (Array.isArray(parsed.lists)) {
        const seenListIds = new Set();
        parsed.lists.forEach((entry) => {
          if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
            return;
          }
          const listName = normalizeListName(entry.name);
          if (!listName) return;
          let listId = typeof entry.id === "string" ? entry.id.trim() : "";
          if (!listId || seenListIds.has(listId)) {
            listId = uniqueListId(seenListIds);
          }
          const wordIds = [];
          if (Array.isArray(entry.wordIds)) {
            entry.wordIds.forEach((wordId) => {
              if (typeof wordId !== "string" || !wordId) return;
              if (wordIds.indexOf(wordId) === -1) wordIds.push(wordId);
            });
          }
          seenListIds.add(listId);
          next.lists.push({ id: listId, name: listName, wordIds: wordIds });
        });
      }

      next.missedWordIds = [];
      if (Array.isArray(parsed.missedWordIds)) {
        parsed.missedWordIds.forEach((id) => {
          if (typeof id !== "string" || !id) return;
          if (
            next.missedWordIds.indexOf(id) === -1 &&
            next.missedWordIds.length < 500
          ) {
            next.missedWordIds.push(id);
          }
        });
      }

      next.topicBadges = [];
      if (Array.isArray(parsed.topicBadges)) {
        parsed.topicBadges.forEach((id) => {
          if (typeof id !== "string" || !LIBRARY_TOPIC_BY_ID.has(id)) return;
          if (next.topicBadges.indexOf(id) === -1) next.topicBadges.push(id);
        });
      }

      next.topicBadgeDates = {};
      if (
        parsed.topicBadgeDates &&
        typeof parsed.topicBadgeDates === "object" &&
        !Array.isArray(parsed.topicBadgeDates)
      ) {
        Object.keys(parsed.topicBadgeDates).forEach((dateValue) => {
          if (!validDateKey(dateValue)) return;
          const rawIds = parsed.topicBadgeDates[dateValue];
          if (!Array.isArray(rawIds)) return;
          const ids = [];
          rawIds.forEach((id) => {
            if (
              typeof id === "string" &&
              LIBRARY_TOPIC_BY_ID.has(id) &&
              next.topicBadges.indexOf(id) !== -1 &&
              ids.indexOf(id) === -1
            ) {
              ids.push(id);
            }
          });
          if (ids.length) next.topicBadgeDates[dateValue] = ids;
        });
      }

      next.achievementUnlockDates = {};
      if (
        parsed.achievementUnlockDates &&
        typeof parsed.achievementUnlockDates === "object" &&
        !Array.isArray(parsed.achievementUnlockDates)
      ) {
        Object.keys(parsed.achievementUnlockDates).forEach((id) => {
          const dateValue = parsed.achievementUnlockDates[id];
          if (
            PROFILE_ACHIEVEMENT_IDS.has(id) &&
            validDateKey(dateValue)
          ) {
            next.achievementUnlockDates[id] = dateValue;
          }
        });
      }

      next.dailyHistory = {};
      if (
        parsed.dailyHistory &&
        typeof parsed.dailyHistory === "object" &&
        !Array.isArray(parsed.dailyHistory)
      ) {
        Object.keys(parsed.dailyHistory).forEach((dateValue) => {
          if (!validDateKey(dateValue)) return;
          const rawEntry = parsed.dailyHistory[dateValue];
          if (
            !rawEntry ||
            typeof rawEntry !== "object" ||
            Array.isArray(rawEntry)
          ) {
            return;
          }
          const xp = Math.max(0, Math.floor(toNumber(rawEntry.xp)));
          const sessions = Math.max(
            0,
            Math.floor(toNumber(rawEntry.sessions))
          );
          const words = Math.max(0, Math.floor(toNumber(rawEntry.words)));
          const quizRounds = Math.max(
            0,
            Math.floor(toNumber(rawEntry.quizRounds))
          );
          const hasQuizAnswerCounts =
            typeof rawEntry.quizCorrect === "number" &&
            Number.isFinite(rawEntry.quizCorrect) &&
            typeof rawEntry.quizAttempted === "number" &&
            Number.isFinite(rawEntry.quizAttempted);
          const quizAttempted = hasQuizAnswerCounts
            ? Math.max(0, Math.floor(rawEntry.quizAttempted))
            : 0;
          const quizCorrect = hasQuizAnswerCounts
            ? Math.min(
                quizAttempted,
                Math.max(0, Math.floor(rawEntry.quizCorrect))
              )
            : 0;
          const historyEntry = {
            xp: xp,
            sessions: sessions,
            words: words
          };
          if (quizRounds > 0) {
            historyEntry.quizRounds = quizRounds;
          }
          if (hasQuizAnswerCounts) {
            historyEntry.quizCorrect = quizCorrect;
            historyEntry.quizAttempted = quizAttempted;
          }
          if (
            xp > 0 ||
            sessions > 0 ||
            words > 0 ||
            quizRounds > 0 ||
            hasQuizAnswerCounts
          ) {
            next.dailyHistory[dateValue] = historyEntry;
          }
        });
      }

      next.dailyQuests = normalizeDailyQuests(parsed.dailyQuests);

      if (next.todayDate === todayKey() && next.todayXp > 0) {
        const todayEntry = next.dailyHistory[next.todayDate] || {
          xp: 0,
          sessions: 0,
          words: 0
        };
        todayEntry.xp = Math.max(todayEntry.xp, next.todayXp);
        next.dailyHistory[next.todayDate] = todayEntry;
      }

      return next;
    } catch (error) {
      return base;
    }
  }

  let state = loadState();
  let storageWarningShown = false;
  let dailyQuestEvaluationLock = false;

  function saveState() {
    const newlyUnlocked = claimProfileAchievements();
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
      if (!storageWarningShown) {
        storageWarningShown = true;
        showToast("เบราว์เซอร์ไม่ให้บันทึกความคืบหน้า");
      }
    }

    syncAchievementProfileCount();
    if (newlyUnlocked.length) {
      burstConfetti(40);
      showToast(
        "ปลดล็อกความสำเร็จ: " +
          newlyUnlocked.map((achievement) => achievement.title).join(" • ")
      );
    }
  }

  function normalizeState() {
    const today = todayKey();

    if (state.todayDate !== today) {
      state.todayDate = today;
      state.todayXp = 0;
    }

    const dailyQuests = normalizeDailyQuests(state.dailyQuests);
    state.dailyQuests =
      dailyQuests.date === today ? dailyQuests : { date: today, awarded: [] };

    if (!state.lastActiveDate) {
      state.streak = 0;
    } else {
      const difference = dayIndex(today) - dayIndex(state.lastActiveDate);
      if (difference > 1 || difference < 0) state.streak = 0;
    }

    saveState();
  }

  function masteryOf(wordId) {
    return state.mastery[wordId] || 0;
  }

  function reviewIntervalDays(level) {
    if (level >= 3) return 21;
    if (level === 2) return 7;
    return 1;
  }

  function dateKeyFromDayIndex(index) {
    const date = new Date(index * 86400000);
    return (
      date.getUTCFullYear() +
      "-" +
      pad2(date.getUTCMonth() + 1) +
      "-" +
      pad2(date.getUTCDate())
    );
  }

  function addDaysToDateKey(dateKeyValue, days) {
    const baseIndex = dayIndex(dateKeyValue);
    if (!Number.isFinite(baseIndex)) return todayKey();
    return dateKeyFromDayIndex(baseIndex + days);
  }

  function scheduleNextReview(wordId, masteryLevel) {
    if (!wordId) return;
    if (
      !state.reviewSchedule ||
      typeof state.reviewSchedule !== "object" ||
      Array.isArray(state.reviewSchedule)
    ) {
      state.reviewSchedule = {};
    }
    state.reviewSchedule[wordId] = addDaysToDateKey(
      todayKey(),
      reviewIntervalDays(masteryLevel)
    );
  }

  function setMastery(wordId, value) {
    const next = clamp(Math.floor(toNumber(value)), 0, 3);
    if (next <= 0) {
      delete state.mastery[wordId];
    } else {
      state.mastery[wordId] = next;
    }
    scheduleNextReview(wordId, next);
    saveState();
    checkTopicBadges();
  }

  function adjustMastery(wordId, delta) {
    const next = clamp(masteryOf(wordId) + delta, 0, 3);
    if (next <= 0) {
      delete state.mastery[wordId];
    } else {
      state.mastery[wordId] = next;
    }
    scheduleNextReview(wordId, next);
    saveState();
    checkTopicBadges();
  }

  function masteredCount() {
    return words.reduce(
      (count, word) => count + (masteryOf(word.id) >= 1 ? 1 : 0),
      0
    );
  }

  function missedReviewWords() {
    const ids = Array.isArray(state.missedWordIds)
      ? state.missedWordIds
      : [];
    const seen = new Set();
    const result = [];

    ids.forEach((id) => {
      const word = wordById.get(id);
      if (!word || seen.has(id)) return;
      seen.add(id);
      result.push(word);
    });

    return result;
  }

  function addMissedWord(wordId) {
    if (!wordId || !wordById.has(wordId)) return;
    const current = Array.isArray(state.missedWordIds)
      ? state.missedWordIds
      : [];
    state.missedWordIds = [wordId]
      .concat(current.filter((id) => id !== wordId))
      .slice(0, 500);
    saveState();
  }

  function removeMissedWord(wordId) {
    const current = Array.isArray(state.missedWordIds)
      ? state.missedWordIds
      : [];
    const next = current.filter((id) => id !== wordId);
    if (next.length === current.length) return;
    state.missedWordIds = next;
    saveState();
  }

  function earnedTopicBadges() {
    return Array.isArray(state.topicBadges) ? state.topicBadges : [];
  }

  function hasTopicBadge(topicId) {
    return earnedTopicBadges().indexOf(topicId) !== -1;
  }

  function claimNewlyEarnedTopicBadges(options) {
    if (!bankLoaded) return [];

    const opts = options || {};
    const earned = earnedTopicBadges();
    const summaries = libraryTopicSummaries();
    const newlyEarned = [];

    summaries.forEach((entry) => {
      if (
        entry.total > 0 &&
        entry.mastered >= entry.total &&
        earned.indexOf(entry.topic.id) === -1
      ) {
        earned.push(entry.topic.id);
        newlyEarned.push(entry.topic);
      }
    });

    if (!newlyEarned.length) return [];

    state.topicBadges = earned;
    if (opts.recordDate !== false) {
      const dateKey = todayKey();
      if (
        !state.topicBadgeDates ||
        typeof state.topicBadgeDates !== "object" ||
        Array.isArray(state.topicBadgeDates)
      ) {
        state.topicBadgeDates = {};
      }
      const datedBadges = Array.isArray(state.topicBadgeDates[dateKey])
        ? state.topicBadgeDates[dateKey]
        : [];
      newlyEarned.forEach((topic) => {
        if (datedBadges.indexOf(topic.id) === -1) datedBadges.push(topic.id);
      });
      state.topicBadgeDates[dateKey] = datedBadges;
    }
    saveState();
    return newlyEarned;
  }

  function topicBadgeToastMessage(topics) {
    const labels = topics.map((topic) => topic.label);

    if (labels.length === 1) {
      return "ได้ป้ายความเชี่ยวชาญเรื่อง " + labels[0] + " แล้ว!";
    }
    if (labels.length === 2) {
      return (
        "ได้ป้ายความเชี่ยวชาญ " + labels[0] + " และ " + labels[1] + " แล้ว!"
      );
    }
    return (
      "ได้ป้ายความเชี่ยวชาญ " +
      labels[0] +
      " " +
      labels[1] +
      " และอีก " +
      String(labels.length - 2) +
      " เรื่อง!"
    );
  }

  function celebrateTopicBadges(topics) {
    if (!topics || !topics.length) return;
    burstConfetti(40);
    showToast(topicBadgeToastMessage(topics));
  }

  function updateTopicMasteryBadgeUi(topicId, totalOverride, masteredOverride) {
    const topic = LIBRARY_TOPIC_BY_ID.get(topicId);
    if (!topic) return;

    const list = wordsForLibraryTopic(topicId);
    const total =
      typeof totalOverride === "number" ? totalOverride : list.length;
    let mastered = masteredOverride;

    if (typeof mastered !== "number") {
      mastered = 0;
      list.forEach((word) => {
        if (masteryOf(word.id) >= 1) mastered += 1;
      });
    }

    const earned = hasTopicBadge(topicId);
    const remaining = Math.max(0, total - mastered);

    if (els.topicMasteryBadge) {
      els.topicMasteryBadge.hidden = !earned;
      els.topicMasteryBadge.setAttribute(
        "aria-label",
        earned ? "ได้ป้ายความเชี่ยวชาญเรื่อง " + topic.label + " แล้ว" : ""
      );
    }

    if (els.topicBadgeProgress) {
      if (earned) {
        els.topicBadgeProgress.hidden = true;
        els.topicBadgeProgress.textContent = "";
      } else {
        els.topicBadgeProgress.hidden = false;
        els.topicBadgeProgress.textContent =
          remaining > 0
            ? "เหลืออีก " +
              formatNumber(remaining) +
              " คำจะได้ป้ายความเชี่ยวชาญ"
            : "ครบทุกคำแล้ว • กำลังปลดล็อกป้ายความเชี่ยวชาญ";
      }
    }
  }

  function refreshVisibleTopicBadgeUi() {
    if (activeScreen === "topic" && topicState.topicId) {
      updateTopicMasteryBadgeUi(topicState.topicId);
    }
  }

  function checkTopicBadges(options) {
    const newlyEarned = claimNewlyEarnedTopicBadges(options);
    if (!newlyEarned.length) return [];

    refreshVisibleTopicBadgeUi();

    if (!options || options.celebrate !== false) {
      celebrateTopicBadges(newlyEarned);
    }

    return newlyEarned;
  }

  function isFavorite(wordId) {
    return state.favorites.indexOf(wordId) !== -1;
  }

  function wordNoteText(wordId) {
    if (
      !state.wordNotes ||
      typeof state.wordNotes !== "object" ||
      Array.isArray(state.wordNotes)
    ) {
      return "";
    }
    const note = state.wordNotes[wordId];
    return typeof note === "string" ? normalizeWordNote(note) : "";
  }

  function wordNoteIndicatorHtml(wordId) {
    if (!wordNoteText(wordId)) return "";
    return (
      '<span class="word-note-indicator" aria-label="มีบันทึกส่วนตัว">' +
      '<svg class="icon" aria-hidden="true"><use href="#i-pencil"></use></svg>' +
      "โน้ต</span>"
    );
  }

  function saveWordNote(wordId, value) {
    if (!wordId || !wordById.has(wordId)) return false;
    const note = normalizeWordNote(value);
    if (
      !state.wordNotes ||
      typeof state.wordNotes !== "object" ||
      Array.isArray(state.wordNotes)
    ) {
      state.wordNotes = {};
    }
    if (note) {
      state.wordNotes[wordId] = note;
    } else {
      delete state.wordNotes[wordId];
    }
    saveState();
    return note;
  }

  function favoriteWords() {
    const list = [];
    state.favorites.forEach((id) => {
      const word = wordById.get(id);
      if (word) list.push(word);
    });
    return list;
  }

  function favoriteLabelText(wordText, active) {
    return active
      ? "เอาคำว่า " + wordText + " ออกจากคำที่บันทึกไว้"
      : "บันทึกคำว่า " + wordText + " ไว้ทบทวน";
  }

  function syncFavoriteButton(button) {
    if (!button) return;
    const wordId = button.dataset.favoriteToggle;
    if (!wordId) return;

    const word = wordById.get(wordId);
    const wordText = button.dataset.favoriteWord || (word ? word.word : wordId);
    const active = isFavorite(wordId);

    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
    button.setAttribute("aria-label", favoriteLabelText(wordText, active));

    const label = $("[data-favorite-label]", button);
    if (label) label.textContent = active ? "บันทึกแล้ว" : "บันทึกคำ";
  }

  function syncFavoriteButtons() {
    $$("[data-favorite-toggle]").forEach(syncFavoriteButton);
  }

  function favoriteToggleButtonHtml(word, options) {
    const opts = options || {};
    const active = isFavorite(word.id);
    const className = [opts.className || "", "favorite-toggle", active ? "is-active" : ""]
      .filter(Boolean)
      .join(" ");

    return (
      '<button class="' +
      className +
      '" type="button" data-favorite-toggle="' +
      escapeHtml(word.id) +
      '" data-favorite-word="' +
      escapeHtml(word.word) +
      '" aria-pressed="' +
      String(active) +
      '" aria-label="' +
      escapeHtml(favoriteLabelText(word.word, active)) +
      '">' +
      '<svg class="icon" aria-hidden="true"><use href="#i-bookmark"></use></svg>' +
      (opts.label
        ? "<span data-favorite-label>" +
          (active ? "บันทึกแล้ว" : "บันทึกคำ") +
          "</span>"
        : "") +
      "</button>"
    );
  }

  function syncFavoritesEntry() {
    const count = favoriteWords().length;

    if (els.favoritesEntryCount) {
      els.favoritesEntryCount.textContent = formatNumber(count) + " คำ";
    }
    if (els.openFavorites) {
      els.openFavorites.setAttribute(
        "aria-label",
        count
          ? "เปิดคำที่บันทึกไว้ " + formatNumber(count) + " คำ"
          : "เปิดคำที่บันทึกไว้ ยังไม่มีคำที่บันทึก"
      );
    }
  }

  function toggleFavorite(wordId) {
    if (!wordId) return false;

    const index = state.favorites.indexOf(wordId);
    const adding = index === -1;

    if (adding) {
      state.favorites.push(wordId);
    } else {
      state.favorites.splice(index, 1);
    }

    saveState();
    syncFavoriteButtons();
    syncFavoritesEntry();

    if (activeScreen === "favorites") {
      renderFavorites();
    }

    showToast(adding ? "บันทึกคำไว้แล้ว" : "นำออกจากคำที่บันทึกไว้แล้ว");
    return adding;
  }

  function makeListId() {
    return (
      "list-" +
      Date.now().toString(36) +
      "-" +
      Math.random().toString(36).slice(2, 7)
    );
  }

  function uniqueListId(taken) {
    const takenIds =
      taken && typeof taken.has === "function" ? taken : null;
    let id = makeListId();
    while (
      (takenIds && takenIds.has(id)) ||
      (!takenIds && listById(id))
    ) {
      id = makeListId();
    }
    return id;
  }

  function normalizeListName(value) {
    return String(value || "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, LIST_NAME_MAX_LENGTH);
  }

  function normalizeWordNote(value) {
    if (typeof value !== "string") return "";
    let note = value.replace(/\r\n?/g, "\n").trim().slice(0, WORD_NOTE_MAX_LENGTH);
    if (/[\uD800-\uDBFF]$/.test(note)) note = note.slice(0, -1);
    return note;
  }

  function listById(listId) {
    if (!listId || !Array.isArray(state.lists)) return null;
    for (let index = 0; index < state.lists.length; index += 1) {
      if (state.lists[index].id === listId) return state.lists[index];
    }
    return null;
  }

  function listWords(list) {
    if (!list || !Array.isArray(list.wordIds)) return [];
    const result = [];
    list.wordIds.forEach((id) => {
      const word = wordById.get(id);
      if (word) result.push(word);
    });
    return result;
  }

  function listContainsWord(list, wordId) {
    return Boolean(
      list && Array.isArray(list.wordIds) && list.wordIds.indexOf(wordId) !== -1
    );
  }

  function syncListsEntry() {
    const count = state.lists.length;

    if (els.listsEntryCount) {
      els.listsEntryCount.textContent = formatNumber(count) + " รายการ";
    }
    if (els.openLists) {
      els.openLists.setAttribute(
        "aria-label",
        count
          ? "เปิดรายการของฉัน " + formatNumber(count) + " รายการ"
          : "เปิดรายการของฉัน ยังไม่มีรายการ"
      );
    }
  }

  function listAddButtonHtml(word, options) {
    const opts = options || {};
    const className = [opts.className || "", "list-add-button"]
      .filter(Boolean)
      .join(" ");

    return (
      '<button class="' +
      className +
      '" type="button" data-list-add="' +
      escapeHtml(word.id) +
      '" data-list-word="' +
      escapeHtml(word.word) +
      '" aria-label="' +
      escapeHtml("เพิ่มคำว่า " + word.word + " ลงรายการ") +
      '">' +
      '<svg class="icon" aria-hidden="true"><use href="#i-folder-plus"></use></svg>' +
      "</button>"
    );
  }

  function createWordList(name, initialWordId) {
    const listName = normalizeListName(name);
    if (!listName) return null;

    const wordIds = [];
    if (initialWordId && wordById.has(initialWordId)) {
      wordIds.push(initialWordId);
    }

    const list = {
      id: uniqueListId(),
      name: listName,
      wordIds: wordIds
    };
    state.lists.push(list);
    saveState();
    syncListsEntry();
    renderListsIfActive();
    return list;
  }

  function renameWordList(listId, name) {
    const list = listById(listId);
    const listName = normalizeListName(name);
    if (!list || !listName) return false;

    list.name = listName;
    saveState();
    renderListsIfActive();
    return true;
  }

  function deleteWordList(listId) {
    const index = state.lists.findIndex((list) => list.id === listId);
    if (index === -1) return false;

    const removed = state.lists[index];
    state.lists.splice(index, 1);
    if (listsState.activeListId === listId) {
      listsState.activeListId = null;
      listsState.view = "grid";
    }
    saveState();
    syncListsEntry();
    renderListsIfActive();
    showToast("ลบรายการ “" + removed.name + "” แล้ว");
    return true;
  }

  function toggleWordInList(listId, wordId) {
    const list = listById(listId);
    if (!list || !wordById.has(wordId)) return false;

    const index = list.wordIds.indexOf(wordId);
    let added = false;
    if (index === -1) {
      list.wordIds.push(wordId);
      added = true;
    } else {
      list.wordIds.splice(index, 1);
    }

    saveState();
    syncListsEntry();
    renderListsIfActive();
    return added;
  }

  function removeWordFromList(listId, wordId) {
    const list = listById(listId);
    if (!list) return false;

    const index = list.wordIds.indexOf(wordId);
    if (index === -1) return false;

    list.wordIds.splice(index, 1);
    saveState();
    syncListsEntry();
    renderListsIfActive();
    return true;
  }

  function renderListsIfActive() {
    if (activeScreen === "lists") renderLists();
    if (els.listPickerModal && !els.listPickerModal.hidden) {
      renderListPickerOptions();
    }
  }

  function dailyHistoryEntry(dateKeyValue) {
    const key = validDateKey(dateKeyValue) ? dateKeyValue : todayKey();
    if (
      !state.dailyHistory ||
      typeof state.dailyHistory !== "object" ||
      Array.isArray(state.dailyHistory)
    ) {
      state.dailyHistory = {};
    }
    let entry = state.dailyHistory[key];
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
      entry = { xp: 0, sessions: 0, words: 0 };
      state.dailyHistory[key] = entry;
    }
    entry.xp = Math.max(0, Math.floor(toNumber(entry.xp)));
    entry.sessions = Math.max(0, Math.floor(toNumber(entry.sessions)));
    entry.words = Math.max(0, Math.floor(toNumber(entry.words)));
    entry.quizRounds = Math.max(0, Math.floor(toNumber(entry.quizRounds)));
    return entry;
  }

  function recordDailyQuizAnswers(correctValue, attemptedValue) {
    const entry = dailyHistoryEntry(todayKey());
    const previousAttempted = Math.max(
      0,
      Math.floor(toNumber(entry.quizAttempted))
    );
    const previousCorrect = Math.min(
      previousAttempted,
      Math.max(0, Math.floor(toNumber(entry.quizCorrect)))
    );
    const attempted = Math.max(0, Math.floor(toNumber(attemptedValue)));
    const correct = Math.min(
      attempted,
      Math.max(0, Math.floor(toNumber(correctValue)))
    );

    entry.quizAttempted = previousAttempted + attempted;
    entry.quizCorrect = previousCorrect + correct;
  }

  function dailyQuestStats() {
    const today = todayKey();
    const history =
      state.dailyHistory &&
      typeof state.dailyHistory === "object" &&
      !Array.isArray(state.dailyHistory) &&
      state.dailyHistory[today] &&
      typeof state.dailyHistory[today] === "object" &&
      !Array.isArray(state.dailyHistory[today])
        ? state.dailyHistory[today]
        : null;
    const xpToday =
      state.todayDate === today
        ? Math.max(0, Math.floor(toNumber(state.todayXp)))
        : 0;
    const rounds = history
      ? Math.max(0, Math.floor(toNumber(history.quizRounds)))
      : 0;
    const attempted = history
      ? Math.max(0, Math.floor(toNumber(history.quizAttempted)))
      : 0;
    const correct = history
      ? Math.min(
          attempted,
          Math.max(0, Math.floor(toNumber(history.quizCorrect)))
        )
      : 0;
    return { xp: xpToday, rounds: rounds, correct: correct };
  }

  function dailyQuestEntries() {
    const today = todayKey();
    const normalized = normalizeDailyQuests(state.dailyQuests);
    state.dailyQuests =
      normalized.date === today ? normalized : { date: today, awarded: [] };
    const awarded = state.dailyQuests.awarded;
    const stats = dailyQuestStats();
    return DAILY_QUESTS.map((quest) => {
      const raw = Math.max(0, Math.floor(toNumber(stats[quest.metric])));
      return {
        id: quest.id,
        title: quest.title,
        hint: quest.hint,
        icon: quest.icon,
        unit: quest.unit,
        target: quest.target,
        reward: quest.reward,
        current: Math.min(quest.target, raw),
        complete: raw >= quest.target,
        awarded: awarded.indexOf(quest.id) !== -1
      };
    });
  }

  function evaluateDailyQuests(options) {
    if (dailyQuestEvaluationLock) return [];
    const opts = options || {};
    dailyQuestEvaluationLock = true;
    const awardedNow = [];
    try {
      let changed = true;
      while (changed) {
        changed = false;
        dailyQuestEntries().forEach((quest) => {
          if (!quest.complete || quest.awarded) return;
          if (state.dailyQuests.awarded.indexOf(quest.id) === -1) {
            state.dailyQuests.awarded.push(quest.id);
          }
          awardedNow.push(quest);
          changed = true;
          awardXp(quest.reward, { skipDailyQuests: true });
        });
      }
    } finally {
      dailyQuestEvaluationLock = false;
    }

    if (awardedNow.length) {
      saveState();
      if (!opts.silent) {
        const totalReward = awardedNow.reduce(
          (sum, quest) => sum + quest.reward,
          0
        );
        showToast(
          awardedNow.length === 1
            ? "ทำภารกิจ “" +
                awardedNow[0].title +
                "” สำเร็จ! +" +
                formatNumber(awardedNow[0].reward) +
                " XP"
            : "ทำภารกิจรายวันครบ " +
                awardedNow.length +
                " อย่าง! +" +
                formatNumber(totalReward) +
                " XP"
        );
      }
    }

    return awardedNow;
  }

  function dailyQuizAccuracy(entry) {
    if (
      !entry ||
      typeof entry !== "object" ||
      !Object.prototype.hasOwnProperty.call(entry, "quizCorrect") ||
      !Object.prototype.hasOwnProperty.call(entry, "quizAttempted")
    ) {
      return null;
    }

    const attempted = Math.max(0, Math.floor(toNumber(entry.quizAttempted)));
    if (!attempted) return null;
    const correct = Math.min(
      attempted,
      Math.max(0, Math.floor(toNumber(entry.quizCorrect)))
    );
    return Math.round((correct / attempted) * 100);
  }

  function recentHistoryDays() {
    const days = [];
    const now = new Date();
    const today = todayKey(now);

    for (let offset = HISTORY_DAYS - 1; offset >= 0; offset -= 1) {
      const date = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() - offset
      );
      const key = todayKey(date);
      const entry =
        state.dailyHistory &&
        typeof state.dailyHistory === "object" &&
        state.dailyHistory[key]
          ? state.dailyHistory[key]
          : null;

      days.push({
        key: key,
        date: date,
        xp: entry ? Math.max(0, Math.floor(toNumber(entry.xp))) : 0,
        sessions: entry ? Math.max(0, Math.floor(toNumber(entry.sessions))) : 0,
        words: entry ? Math.max(0, Math.floor(toNumber(entry.words))) : 0,
        isToday: key === today
      });
    }

    return days;
  }

  function shortHistoryDate(date) {
    try {
      return new Intl.DateTimeFormat("th-TH", {
        weekday: "short",
        day: "numeric",
        month: "short"
      }).format(date);
    } catch (error) {
      return (
        WEEKDAY_SHORT_TH[date.getDay()] +
        " " +
        date.getDate() +
        "/" +
        (date.getMonth() + 1)
      );
    }
  }

  function renderWeeklyHistory() {
    if (!els.weeklyBars) return;

    const days = recentHistoryDays();
    const today = todayKey();

    if (
      !selectedHistoryDate ||
      !days.some((day) => day.key === selectedHistoryDate)
    ) {
      selectedHistoryDate = today;
    }

    const maxXp = days.reduce((max, day) => Math.max(max, day.xp), 0);

    els.weeklyBars.innerHTML = days
      .map((day) => {
        const isSelected = day.key === selectedHistoryDate;
        const hasXp = day.xp > 0;
        const height =
          hasXp && maxXp > 0
            ? Math.max(14, Math.round((day.xp / maxXp) * 100))
            : 8;
        const ariaLabel =
          (day.isToday ? "วันนี้ " : "") +
          WEEKDAY_FULL_TH[day.date.getDay()] +
          " " +
          day.date.getDate() +
          "/" +
          (day.date.getMonth() + 1) +
          ": " +
          formatNumber(day.xp) +
          " XP ทบทวน " +
          formatNumber(day.words) +
          " คำ จบ " +
          formatNumber(day.sessions) +
          " รอบ";
        const activityStatus = day.sessions > 0
          ? formatNumber(day.sessions) + " รอบ"
          : day.xp > 0 || day.words > 0
            ? "ฝึกแล้ว"
            : "พัก";

        return (
          '<button class="weekly-day' +
          (day.isToday ? " is-today" : "") +
          (isSelected ? " is-selected" : "") +
          '" type="button" data-history-date="' +
          escapeHtml(day.key) +
          '" aria-pressed="' +
          String(isSelected) +
          '"' +
          (day.isToday ? ' aria-current="date"' : "") +
          ' aria-label="' +
          escapeHtml(ariaLabel) +
          '" title="' +
          escapeHtml(ariaLabel) +
          '">' +
          '<span class="weekly-day-xp" aria-hidden="true">' +
          escapeHtml(formatNumber(day.xp)) +
          "</span>" +
          '<span class="weekly-bar-track" aria-hidden="true">' +
          '<span class="weekly-bar-fill' +
          (hasXp ? "" : " is-empty") +
          '" style="--bar-scale:' +
          (height / 100).toFixed(3) +
          '"></span>' +
          "</span>" +
          '<span class="weekly-day-label" aria-hidden="true">' +
          escapeHtml(WEEKDAY_SHORT_TH[day.date.getDay()]) +
          "</span>" +
          '<span class="weekly-day-status" aria-hidden="true">' +
          escapeHtml(activityStatus) +
          "</span>" +
          "</button>"
        );
      })
      .join("");

    const selectedDay =
      days.find((day) => day.key === selectedHistoryDate) ||
      days[days.length - 1];

    if (els.weeklyDetailDay) {
      els.weeklyDetailDay.textContent = selectedDay.isToday
        ? "วันนี้ • " + shortHistoryDate(selectedDay.date)
        : shortHistoryDate(selectedDay.date);
    }
    if (els.weeklyDetailXp) {
      els.weeklyDetailXp.textContent =
        formatNumber(selectedDay.xp) + " XP";
    }
    if (els.weeklyDetailSessions) {
      els.weeklyDetailSessions.textContent = selectedDay.sessions > 0
        ? formatNumber(selectedDay.sessions) + " รอบ"
        : "ไม่ได้ฝึก";
    }
    if (els.weeklyDetailWords) {
      els.weeklyDetailWords.textContent =
        "ทบทวน " + formatNumber(selectedDay.words) + " คำ";
    }
  }

  function progressMonthKey(date) {
    return date.getFullYear() + "-" + pad2(date.getMonth() + 1);
  }

  function progressMonthLabel(date) {
    try {
      return new Intl.DateTimeFormat("th-TH", {
        month: "long",
        year: "numeric"
      }).format(date);
    } catch (error) {
      return date.getMonth() + 1 + "/" + (date.getFullYear() + 543);
    }
  }

  function progressFullDate(date) {
    try {
      return new Intl.DateTimeFormat("th-TH", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"
      }).format(date);
    } catch (error) {
      return shortHistoryDate(date) + " " + date.getFullYear();
    }
  }

  function monthlyHistoryDays(monthDate) {
    const year = monthDate.getFullYear();
    const month = monthDate.getMonth();
    const count = new Date(year, month + 1, 0).getDate();
    const savedHistory = state.dailyHistory || {};
    const badgeHistory = state.topicBadgeDates || {};
    const days = [];

    for (let dayNumber = 1; dayNumber <= count; dayNumber += 1) {
      const date = new Date(year, month, dayNumber);
      const key = todayKey(date);
      const entry = savedHistory[key] || null;
      const badgeIds = Array.isArray(badgeHistory[key])
        ? badgeHistory[key].filter((id) => hasTopicBadge(id))
        : [];
      days.push({
        key: key,
        date: date,
        xp: entry ? Math.max(0, Math.floor(toNumber(entry.xp))) : 0,
        sessions: entry
          ? Math.max(0, Math.floor(toNumber(entry.sessions)))
          : 0,
        words: entry ? Math.max(0, Math.floor(toNumber(entry.words))) : 0,
        quizCorrect: entry
          ? Math.max(0, Math.floor(toNumber(entry.quizCorrect)))
          : 0,
        quizAttempted: entry
          ? Math.max(0, Math.floor(toNumber(entry.quizAttempted)))
          : 0,
        quizAccuracy: dailyQuizAccuracy(entry),
        badges: badgeIds,
        isToday: key === todayKey()
      });
    }

    return days;
  }

  function defaultProgressDate(days, monthDate) {
    if (progressMonthKey(monthDate) === progressMonthKey(new Date())) {
      return todayKey();
    }
    const activeDays = days.filter(
      (day) => day.xp > 0 || day.sessions > 0 || day.words > 0
    );
    return activeDays.length
      ? activeDays[activeDays.length - 1].key
      : days[0].key;
  }

  function renderMonthlyProgress() {
    if (!els.progressCalendar || !els.progressMonthLabel) return;

    const days = monthlyHistoryDays(progressMonth);
    const monthLabel = progressMonthLabel(progressMonth);

    if (!days.some((day) => day.key === selectedProgressDate)) {
      selectedProgressDate = defaultProgressDate(days, progressMonth);
    }

    const maxXp = days.reduce((max, day) => Math.max(max, day.xp), 0);
    const firstWeekday = new Date(
      progressMonth.getFullYear(),
      progressMonth.getMonth(),
      1
    ).getDay();

    if (els.progressMonthLabel) {
      els.progressMonthLabel.textContent = monthLabel;
    }
    if (els.progressMonthNext) {
      const now = new Date();
      const isCurrentMonth =
        progressMonth.getFullYear() === now.getFullYear() &&
        progressMonth.getMonth() === now.getMonth();
      els.progressMonthNext.disabled = isCurrentMonth;
    }
    if (els.progressBadgeTotal) {
      const badgeCount = earnedTopicBadges().length;
      els.progressBadgeTotal.textContent =
        formatNumber(badgeCount) + " ป้ายหัวข้อ";
      els.progressBadgeTotal.setAttribute(
        "aria-label",
        "ได้รับป้ายหัวข้อแล้ว " + formatNumber(badgeCount) + " ป้าย"
      );
    }
    if (els.progressCalendar) {
      els.progressCalendar.setAttribute(
        "aria-label",
        "ปฏิทินกิจกรรม " + monthLabel
      );
      const placeholders = Array.from({ length: firstWeekday }, () =>
        '<span class="progress-day-placeholder" aria-hidden="true"></span>'
      ).join("");
      const dayButtons = days
        .map((day) => {
          const ratio = maxXp > 0 ? day.xp / maxXp : 0;
          const level =
            day.xp <= 0 ? 0 : ratio <= 0.3 ? 1 : ratio <= 0.65 ? 2 : 3;
          const isSelected = day.key === selectedProgressDate;
          const badgeNames = day.badges
            .map((id) => LIBRARY_TOPIC_BY_ID.get(id))
            .filter(Boolean)
            .map((topic) => topic.label);
          const ariaLabel =
            (day.isToday ? "วันนี้ " : "") +
            progressFullDate(day.date) +
            ": " +
            formatNumber(day.xp) +
            " XP, " +
            formatNumber(day.sessions) +
            " รอบ, ทบทวน " +
            formatNumber(day.words) +
            " คำ, ความแม่นยำ " +
            (day.quizAccuracy === null
              ? "ไม่มีข้อมูล"
              : String(day.quizAccuracy) + "%") +
            (badgeNames.length
              ? ", ได้ป้ายหัวข้อ " + badgeNames.join(" และ ")
              : "");

          return (
            '<button class="progress-day' +
            (day.isToday ? " is-today" : "") +
            (isSelected ? " is-selected" : "") +
            (badgeNames.length ? " has-topic-badge" : "") +
            '" type="button" data-progress-date="' +
            escapeHtml(day.key) +
            '" data-level="' +
            String(level) +
            '" aria-pressed="' +
            String(isSelected) +
            '"' +
            (day.isToday ? ' aria-current="date"' : "") +
            ' aria-label="' +
            escapeHtml(ariaLabel) +
            '">' +
            '<span class="progress-day-number" aria-hidden="true">' +
            formatNumber(day.date.getDate()) +
            "</span>" +
            '<span class="progress-day-markers" aria-hidden="true">' +
            (day.isToday
              ? '<span class="progress-day-today-marker"></span>'
              : "") +
            (badgeNames.length
              ? '<svg class="icon progress-day-badge"><use href="#i-medal"></use></svg>'
              : "") +
            "</span></button>"
          );
        })
        .join("");
      els.progressCalendar.innerHTML = placeholders + dayButtons;
    }

    const totals = days.reduce(
      (result, day) => {
        result.xp += day.xp;
        result.sessions += day.sessions;
        result.words += day.words;
        if (day.xp > 0 || day.sessions > 0 || day.words > 0) {
          result.activeDays += 1;
        }
        return result;
      },
      { xp: 0, sessions: 0, words: 0, activeDays: 0 }
    );
    const quizTotals = days.reduce(
      (result, day) => {
        result.correct += day.quizCorrect;
        result.attempted += day.quizAttempted;
        return result;
      },
      { correct: 0, attempted: 0 }
    );
    const monthlyQuizAccuracy = quizTotals.attempted
      ? Math.round((quizTotals.correct / quizTotals.attempted) * 100)
      : null;

    if (els.progressTotalXp) {
      els.progressTotalXp.textContent = formatNumber(totals.xp);
    }
    if (els.progressTotalSessions) {
      els.progressTotalSessions.textContent = formatNumber(totals.sessions);
    }
    if (els.progressTotalWords) {
      els.progressTotalWords.textContent = formatNumber(totals.words);
    }
    if (els.progressTotalDays) {
      els.progressTotalDays.textContent = formatNumber(totals.activeDays);
    }
    if (els.progressMonthlyAccuracy) {
      els.progressMonthlyAccuracy.textContent =
        monthlyQuizAccuracy === null
          ? "ไม่มีข้อมูล"
          : String(monthlyQuizAccuracy) + "%";
    }

    const selectedDay =
      days.find((day) => day.key === selectedProgressDate) || days[0];
    const selectedEntry =
      state.dailyHistory && state.dailyHistory[selectedDay.key]
        ? state.dailyHistory[selectedDay.key]
        : null;
    const selectedXp = selectedEntry
      ? Math.max(0, Math.floor(toNumber(selectedEntry.xp)))
      : 0;
    const selectedSessions = selectedEntry
      ? Math.max(0, Math.floor(toNumber(selectedEntry.sessions)))
      : 0;
    const selectedWords = selectedEntry
      ? Math.max(0, Math.floor(toNumber(selectedEntry.words)))
      : 0;

    if (els.progressDetailDay) {
      els.progressDetailDay.textContent = selectedDay.isToday
        ? "วันนี้ • " + progressFullDate(selectedDay.date)
        : progressFullDate(selectedDay.date);
    }
    if (els.progressDetailXp) {
      els.progressDetailXp.textContent = formatNumber(selectedXp) + " XP";
    }
    if (els.progressDetailSessions) {
      els.progressDetailSessions.textContent =
        formatNumber(selectedSessions) + " รอบ";
    }
    if (els.progressDetailWords) {
      els.progressDetailWords.textContent =
        "ทบทวน " + formatNumber(selectedWords) + " คำ";
    }
    if (els.progressDetailAccuracy) {
      els.progressDetailAccuracy.textContent =
        "ความแม่นยำ " +
        (selectedDay.quizAccuracy === null
          ? "ไม่มีข้อมูล"
          : String(selectedDay.quizAccuracy) + "%");
    }
    syncDailyGoalUi();
    syncSpeechSettingsUi();
  }

  function syncDailyGoalUi() {
    const goalXp = dailyGoalXp();
    if (els.progressGoalOptions) {
      $$(".progress-goal-option", els.progressGoalOptions).forEach((button) => {
        const selected = Number(button.dataset.dailyGoal) === goalXp;
        button.classList.toggle("is-selected", selected);
        button.setAttribute("aria-pressed", String(selected));
      });
    }
    if (els.progressGoalCopy) {
      els.progressGoalCopy.textContent =
        "เป้าหมายปัจจุบัน " + formatNumber(goalXp) + " XP ต่อวัน";
    }
  }

  function openProgress() {
    const now = new Date();
    progressMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    selectedProgressDate = todayKey(now);
    showScreen("progress", { history: "push", direction: "forward" });
    normalizeState();
    evaluateDailyQuests();
    renderGoal();
    renderDailyQuestsCard();
    renderMonthlyProgress();
    focusElementSoon(els.progressTitle);
  }

  function openAchievements() {
    showScreen("achievements", { history: "push", direction: "forward" });
    normalizeState();
    renderAchievements();
    focusElementSoon(els.achievementsTitle);
  }

  function returnToProfileFromAchievements() {
    if (!goBackTo((entry) => entry.screen === "progress")) {
      openProgress();
    }
  }

  function changeProgressMonth(offset) {
    const nextMonth = new Date(
      progressMonth.getFullYear(),
      progressMonth.getMonth() + offset,
      1
    );
    const currentMonth = new Date();
    currentMonth.setDate(1);
    if (nextMonth > currentMonth) return;

    progressMonth = nextMonth;
    const days = monthlyHistoryDays(progressMonth);
    selectedProgressDate = defaultProgressDate(days, progressMonth);
    Sound.click();
    renderMonthlyProgress();
  }

  function learnerLevelForXp(totalXp) {
    const xp = Math.max(0, Math.floor(toNumber(totalXp)));
    let currentIndex = 0;
    for (let index = 0; index < LEARNER_LEVELS.length; index += 1) {
      if (xp >= LEARNER_LEVELS[index].minXp) {
        currentIndex = index;
      } else {
        break;
      }
    }

    const current = LEARNER_LEVELS[currentIndex];
    const next = LEARNER_LEVELS[currentIndex + 1] || null;
    const spanXp = next ? next.minXp - current.minXp : 0;
    const earnedInLevel = next ? clamp(xp - current.minXp, 0, spanXp) : 0;

    return {
      level: current.level,
      title: current.title,
      minXp: current.minXp,
      xp: xp,
      nextLevel: next ? next.level : null,
      nextTitle: next ? next.title : null,
      nextMinXp: next ? next.minXp : null,
      earnedInLevel: earnedInLevel,
      spanXp: spanXp,
      remainingXp: next ? Math.max(0, next.minXp - xp) : 0,
      progress: next && spanXp > 0 ? clamp(earnedInLevel / spanXp, 0, 1) : 1,
      isMax: !next
    };
  }

  function bestPracticeStreak() {
    const history =
      state.dailyHistory &&
      typeof state.dailyHistory === "object" &&
      !Array.isArray(state.dailyHistory)
        ? state.dailyHistory
        : {};
    const activeDates = Object.keys(history)
      .filter((dateValue) => {
        if (!validDateKey(dateValue)) return false;
        const entry = history[dateValue];
        return (
          entry &&
          typeof entry === "object" &&
          (toNumber(entry.xp) > 0 ||
            toNumber(entry.sessions) > 0 ||
            toNumber(entry.words) > 0)
        );
      })
      .sort((left, right) => dayIndex(left) - dayIndex(right));
    let best = 0;
    let current = 0;
    let previousDay = null;

    activeDates.forEach((dateValue) => {
      const index = dayIndex(dateValue);
      current = previousDay !== null && index === previousDay + 1 ? current + 1 : 1;
      best = Math.max(best, current);
      previousDay = index;
    });

    return Math.max(best, Math.max(0, Math.floor(toNumber(state.streak))));
  }

  function achievementMetricValue(achievement) {
    if (achievement.metric === "xp") {
      return Math.max(0, Math.floor(toNumber(state.xp)));
    }
    if (achievement.metric === "bestStreak") return bestPracticeStreak();
    if (achievement.metric === "quizRounds") {
      const history = state.dailyHistory || {};
      return Object.keys(history).reduce((total, dateValue) => {
        const entry = history[dateValue];
        return (
          total +
          (entry && typeof entry === "object"
            ? Math.max(0, Math.floor(toNumber(entry.quizRounds)))
            : 0)
        );
      }, 0);
    }
    if (achievement.metric === "correct") {
      return Math.max(0, Math.floor(toNumber(state.totalCorrect)));
    }
    if (achievement.metric === "mastered") return masteredCount();
    if (achievement.metric === "lists") {
      return Array.isArray(state.lists) ? state.lists.length : 0;
    }
    if (achievement.metric === "topicBadges") return earnedTopicBadges().length;
    return 0;
  }

  function claimProfileAchievements() {
    if (
      !state.achievementUnlockDates ||
      typeof state.achievementUnlockDates !== "object" ||
      Array.isArray(state.achievementUnlockDates)
    ) {
      state.achievementUnlockDates = {};
    }

    const newlyUnlocked = [];
    PROFILE_ACHIEVEMENTS.forEach((achievement) => {
      if (state.achievementUnlockDates[achievement.id]) return;
      if (achievementMetricValue(achievement) < achievement.target) return;
      state.achievementUnlockDates[achievement.id] = todayKey();
      newlyUnlocked.push(achievement);
    });
    return newlyUnlocked;
  }

  function syncAchievementProfileCount() {
    if (!els.achievementProfileCount) return;
    const unlocked = PROFILE_ACHIEVEMENTS.filter(
      (achievement) =>
        state.achievementUnlockDates &&
        validDateKey(state.achievementUnlockDates[achievement.id])
    ).length;
    const label = unlocked + "/" + PROFILE_ACHIEVEMENTS.length;
    els.achievementProfileCount.textContent = label;
    els.achievementProfileCount.setAttribute(
      "aria-label",
      "ปลดล็อกแล้ว " + unlocked + " จาก " + PROFILE_ACHIEVEMENTS.length
    );
  }

  function formatAchievementDate(dateValue) {
    const parts = String(dateValue).split("-").map(Number);
    const date = new Date(parts[0], parts[1] - 1, parts[2], 12);
    try {
      return new Intl.DateTimeFormat("th-TH", {
        day: "numeric",
        month: "short",
        year: "numeric"
      }).format(date);
    } catch (error) {
      return dateValue;
    }
  }

  function roundAchievementCanvasRect(context, x, y, width, height, radius) {
    const corner = Math.min(radius, width / 2, height / 2);
    context.beginPath();
    context.moveTo(x + corner, y);
    context.lineTo(x + width - corner, y);
    context.quadraticCurveTo(x + width, y, x + width, y + corner);
    context.lineTo(x + width, y + height - corner);
    context.quadraticCurveTo(
      x + width,
      y + height,
      x + width - corner,
      y + height
    );
    context.lineTo(x + corner, y + height);
    context.quadraticCurveTo(x, y + height, x, y + height - corner);
    context.lineTo(x, y + corner);
    context.quadraticCurveTo(x, y, x + corner, y);
    context.closePath();
  }

  function wrapAchievementCanvasText(context, value, maxWidth) {
    const words = String(value).trim().split(/\s+/).filter(Boolean);
    const lines = [];
    let line = "";
    const segmenter =
      typeof Intl.Segmenter === "function"
        ? new Intl.Segmenter("th", { granularity: "grapheme" })
        : null;

    words.forEach((word) => {
      const candidate = line ? line + " " + word : word;
      if (context.measureText(candidate).width <= maxWidth) {
        line = candidate;
        return;
      }
      if (line) lines.push(line);
      line = "";

      if (context.measureText(word).width <= maxWidth) {
        line = word;
        return;
      }

      const parts = segmenter
        ? Array.from(segmenter.segment(word), (item) => item.segment)
        : Array.from(word);
      parts.forEach((part) => {
        const next = line + part;
        if (line && context.measureText(next).width > maxWidth) {
          lines.push(line);
          line = part;
        } else {
          line = next;
        }
      });
    });

    if (line) lines.push(line);
    return lines.length ? lines : [""];
  }

  function loadAchievementShareIcon(achievement) {
    const symbol = document.getElementById("i-" + achievement.icon);
    if (!symbol) return Promise.resolve(null);

    const svg =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#191830" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
      symbol.innerHTML +
      "</svg>";
    const iconUrl = window.URL.createObjectURL(
      new Blob([svg], { type: "image/svg+xml;charset=utf-8" })
    );

    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("Achievement icon could not load"));
      image.src = iconUrl;
    }).finally(() => window.URL.revokeObjectURL(iconUrl));
  }

  async function buildAchievementShareImage(achievement, dateValue) {
    if (document.fonts && document.fonts.ready) await document.fonts.ready;

    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1350;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas is not available");

    const colors = ["#FFD64A", "#B8E66B", "#F3A9CE", "#B8CCFF"];
    const colorIndex = Math.max(0, PROFILE_ACHIEVEMENTS.indexOf(achievement)) % colors.length;
    const accent = colors[colorIndex];

    context.fillStyle = "#FFF4D8";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = "#F9E9C6";
    context.beginPath();
    context.arc(1015, 165, 94, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = "#E7EDFF";
    context.beginPath();
    context.arc(64, 1210, 84, 0, Math.PI * 2);
    context.fill();

    roundAchievementCanvasRect(context, 68, 78, 944, 1202, 48);
    context.fillStyle = "#191830";
    context.fill();
    roundAchievementCanvasRect(context, 68, 60, 944, 1202, 48);
    context.fillStyle = "#FFFCF3";
    context.fill();
    context.lineWidth = 8;
    context.strokeStyle = "#191830";
    context.stroke();

    roundAchievementCanvasRect(context, 104, 98, 872, 350, 38);
    context.fillStyle = accent;
    context.fill();
    context.lineWidth = 5;
    context.strokeStyle = "#191830";
    context.stroke();

    roundAchievementCanvasRect(context, 414, 151, 252, 252, 42);
    context.fillStyle = "#FFF9E9";
    context.fill();
    context.lineWidth = 6;
    context.strokeStyle = "#191830";
    context.stroke();

    const iconImage = await loadAchievementShareIcon(achievement);
    if (iconImage) context.drawImage(iconImage, 472, 209, 136, 136);

    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillStyle = "#4D4A63";
    context.font = '700 42px Kanit, "Noto Sans Thai", sans-serif';
    context.fillText("ความสำเร็จ", 540, 526);

    context.fillStyle = "#191830";
    context.font = '800 72px Kanit, "Noto Sans Thai", sans-serif';
    const titleLines = wrapAchievementCanvasText(context, achievement.title, 820);
    const titleCenterY = titleLines.length > 1 ? 640 : 670;
    titleLines.forEach((line, index) => {
      context.fillText(
        line,
        540,
        titleCenterY + (index - (titleLines.length - 1) / 2) * 86
      );
    });

    context.fillStyle = "#555267";
    context.font = '500 42px "Noto Sans Thai", Kanit, sans-serif';
    const descriptionLines = wrapAchievementCanvasText(
      context,
      achievement.description,
      820
    );
    const descriptionCenterY = titleLines.length > 1 ? 856 : 832;
    descriptionLines.forEach((line, index) => {
      context.fillText(
        line,
        540,
        descriptionCenterY + (index - (descriptionLines.length - 1) / 2) * 60
      );
    });

    const dateText = "ปลดล็อกเมื่อ " + formatAchievementDate(dateValue);
    roundAchievementCanvasRect(context, 160, 1058, 760, 104, 52);
    context.fillStyle = "#E9F7D5";
    context.fill();
    context.lineWidth = 4;
    context.strokeStyle = "#191830";
    context.stroke();
    context.fillStyle = "#315819";
    context.font = '700 38px "Noto Sans Thai", Kanit, sans-serif';
    context.fillText(dateText, 540, 1110, 700);

    return new Promise((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Achievement image could not be created"));
      }, "image/png");
    });
  }

  function achievementShareFilename(achievement) {
    return "word-pop-achievement-" + achievement.id + ".png";
  }

  function releaseAchievementShareSession() {
    const session = achievementShareSession;
    achievementShareSession = null;
    if (session && session.previewUrl) {
      window.URL.revokeObjectURL(session.previewUrl);
    }
    if (els.achievementShareImage) {
      els.achievementShareImage.removeAttribute("src");
      els.achievementShareImage.hidden = true;
    }
    if (els.achievementShareStatus) {
      els.achievementShareStatus.textContent = "กำลังเตรียมภาพ…";
      els.achievementShareStatus.hidden = false;
    }
    if (els.achievementShareError) {
      els.achievementShareError.textContent = "";
      els.achievementShareError.hidden = true;
    }
    if (els.achievementShareSend) {
      els.achievementShareSend.hidden = true;
      els.achievementShareSend.disabled = true;
    }
    if (els.achievementShareDownload) {
      els.achievementShareDownload.disabled = true;
    }
  }

  function closeAchievementShare() {
    const dialog = els.achievementShareDialog;
    if (!dialog) return;
    if (dialog.open && typeof dialog.close === "function") {
      dialog.close();
      return;
    }
    dialog.removeAttribute("open");
    releaseAchievementShareSession();
    syncModalOpenClass();
  }

  function openAchievementShare(achievementId) {
    const achievement = PROFILE_ACHIEVEMENTS.find(
      (item) => item.id === achievementId
    );
    const dateValue = state.achievementUnlockDates
      ? state.achievementUnlockDates[achievementId]
      : null;
    const dialog = els.achievementShareDialog;
    if (
      !achievement ||
      !validDateKey(dateValue) ||
      !dialog ||
      dialog.open
    ) {
      return;
    }

    releaseAchievementShareSession();
    const session = {
      achievement: achievement,
      dateValue: dateValue,
      blob: null,
      file: null,
      previewUrl: null,
      canShare: false
    };
    achievementShareSession = session;

    if (els.achievementShareStatus) {
      els.achievementShareStatus.textContent = "กำลังเตรียมภาพ…";
      els.achievementShareStatus.hidden = false;
    }
    if (els.achievementShareError) {
      els.achievementShareError.textContent = "";
      els.achievementShareError.hidden = true;
    }
    if (els.achievementShareSend) {
      els.achievementShareSend.hidden = true;
      els.achievementShareSend.disabled = true;
    }
    if (els.achievementShareDownload) {
      els.achievementShareDownload.disabled = true;
    }

    try {
      if (typeof dialog.showModal === "function") dialog.showModal();
      else dialog.setAttribute("open", "");
    } catch (error) {
      dialog.setAttribute("open", "");
    }
    syncModalOpenClass();

    buildAchievementShareImage(achievement, dateValue)
      .then((blob) => {
        if (achievementShareSession !== session) return;
        session.blob = blob;
        session.previewUrl = window.URL.createObjectURL(blob);
        if (els.achievementShareImage) {
          els.achievementShareImage.alt =
            achievement.title + ". " +
            achievement.description + ". ปลดล็อกเมื่อ " +
            formatAchievementDate(dateValue);
          els.achievementShareImage.src = session.previewUrl;
          els.achievementShareImage.hidden = false;
        }
        if (els.achievementShareStatus) {
          els.achievementShareStatus.hidden = true;
        }
        if (els.achievementShareDownload) {
          els.achievementShareDownload.disabled = false;
        }

        if (typeof window.File === "function") {
          session.file = new window.File([blob], achievementShareFilename(achievement), {
            type: "image/png"
          });
          try {
            session.canShare =
              typeof navigator.share === "function" &&
              typeof navigator.canShare === "function" &&
              navigator.canShare({ files: [session.file] });
          } catch (error) {
            session.canShare = false;
          }
        }
        if (els.achievementShareSend) {
          els.achievementShareSend.hidden = !session.canShare;
          els.achievementShareSend.disabled = !session.canShare;
        }
      })
      .catch(() => {
        if (achievementShareSession !== session) return;
        if (els.achievementShareStatus) {
          els.achievementShareStatus.hidden = true;
        }
        if (els.achievementShareError) {
          els.achievementShareError.textContent =
            "เตรียมภาพไม่ได้ ลองเปิดหน้าความสำเร็จอีกครั้ง";
          els.achievementShareError.hidden = false;
        }
      });
  }

  function shareAchievementImage() {
    const session = achievementShareSession;
    if (!session || !session.file || !session.canShare) return;

    let shareRequest;
    try {
      shareRequest = navigator.share({
        files: [session.file],
        title: "ความสำเร็จ: " + session.achievement.title,
        text:
          "ฉันปลดล็อก “" +
          session.achievement.title +
          "” ใน Word Pop! เมื่อ " +
          formatAchievementDate(session.dateValue)
      });
    } catch (error) {
      showToast("เปิดเมนูแบ่งปันไม่ได้ ดาวน์โหลดภาพแทนได้");
      return;
    }

    Sound.click();
    Promise.resolve(shareRequest).catch((error) => {
      if (error && error.name !== "AbortError") {
        showToast("แชร์ไม่สำเร็จ ดาวน์โหลดภาพแทนได้");
      }
    });
  }

  function downloadAchievementImage() {
    const session = achievementShareSession;
    if (!session || !session.blob) return;

    const url = window.URL.createObjectURL(session.blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = achievementShareFilename(session.achievement);
    link.style.display = "none";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => window.URL.revokeObjectURL(url), 1200);
    Sound.click();
    showToast("ดาวน์โหลดภาพความสำเร็จแล้ว");
  }

  function renderAchievements() {
    if (!els.achievementGrid) return;
    const unlockDates = state.achievementUnlockDates || {};
    const unlockedCount = PROFILE_ACHIEVEMENTS.filter(
      (achievement) => validDateKey(unlockDates[achievement.id])
    ).length;
    const total = PROFILE_ACHIEVEMENTS.length;

    if (els.achievementUnlockedCount) {
      els.achievementUnlockedCount.textContent = formatNumber(unlockedCount);
    }
    if (els.achievementTotalCount) {
      els.achievementTotalCount.textContent = formatNumber(total);
    }
    if (els.achievementGridCount) {
      els.achievementGridCount.textContent = unlockedCount + "/" + total;
    }
    if (els.achievementOverviewNote) {
      els.achievementOverviewNote.textContent =
        unlockedCount === total
          ? "เก็บครบทุกความสำเร็จแล้ว ยอดเยี่ยมมาก!"
          : unlockedCount > 0
            ? "ปลดล็อกแล้ว " +
              formatNumber(unlockedCount) +
              " เหรียญ ยังมีอีก " +
              formatNumber(total - unlockedCount) +
              " เหรียญรออยู่"
            : "ฝึกต่อไป แล้วความสำเร็จถัดไปจะเป็นของคุณ";
    }

    const levelInfo = learnerLevelForXp(state.xp);
    const levelPercent = Math.round(levelInfo.progress * 100);
    if (els.achievementLevelTitle) {
      els.achievementLevelTitle.textContent = levelInfo.title;
    }
    if (els.achievementLevelNumber) {
      els.achievementLevelNumber.textContent = "เลเวล " + levelInfo.level;
    }
    if (els.achievementXpValue) {
      els.achievementXpValue.textContent = formatNumber(state.xp);
    }
    if (els.achievementLevelNext) {
      els.achievementLevelNext.textContent = levelInfo.isMax
        ? "ถึงระดับสูงสุดแล้ว"
        : "อีก " +
          formatNumber(levelInfo.remainingXp) +
          " XP ขึ้นเลเวล " +
          levelInfo.nextLevel;
    }
    if (els.achievementLevelPercent) {
      els.achievementLevelPercent.textContent = levelPercent + "%";
    }
    if (els.achievementLevelProgress) {
      els.achievementLevelProgress.setAttribute("aria-valuenow", String(levelPercent));
      els.achievementLevelProgress.setAttribute(
        "aria-valuetext",
        levelInfo.isMax
          ? "ถึงระดับสูงสุดแล้ว"
          : levelPercent + "% สู่เลเวล " + levelInfo.nextLevel
      );
    }
    if (els.achievementLevelFill) {
      els.achievementLevelFill.style.setProperty("--progress", levelPercent + "%");
    }

    els.achievementGrid.innerHTML = PROFILE_ACHIEVEMENTS.map((achievement) => {
      const rawProgress = achievementMetricValue(achievement);
      const dateValue = validDateKey(unlockDates[achievement.id])
        ? unlockDates[achievement.id]
        : null;
      const isUnlocked = Boolean(dateValue);
      const progress = isUnlocked
        ? achievement.target
        : Math.min(achievement.target, rawProgress);
      const percent = achievement.target
        ? Math.round((progress / achievement.target) * 100)
        : 100;
      const progressText =
        formatNumber(progress) +
        " / " +
        formatNumber(achievement.target) +
        " " +
        achievement.unit;
      const dateText = dateValue
        ? "ปลดล็อกเมื่อ " + formatAchievementDate(dateValue)
        : "ยังไม่ปลดล็อก";

      return (
        '<article class="achievement-card ' +
        (isUnlocked ? "is-unlocked" : "is-locked") +
        '" data-achievement="' +
        achievement.id +
        '">' +
        '<div class="achievement-card-top">' +
        '<span class="achievement-icon" aria-hidden="true"><svg class="icon"><use href="#i-' +
        achievement.icon +
        '"></use></svg></span>' +
        '<span class="achievement-state">' +
        (isUnlocked
          ? '<svg class="icon" aria-hidden="true"><use href="#i-check"></use></svg><span>ปลดล็อกแล้ว</span>'
          : '<svg class="icon" aria-hidden="true"><use href="#i-lock"></use></svg><span>กำลังเก็บ</span>') +
        "</span></div>" +
        "<h3>" +
        escapeHtml(achievement.title) +
        "</h3><p>" +
        escapeHtml(achievement.description) +
        '</p><div class="achievement-progress-label"><span>ความคืบหน้า</span><span>' +
        progressText +
        '</span></div><div class="achievement-progress-track" role="progressbar" aria-label="' +
        escapeHtml(achievement.title + " ความคืบหน้า") +
        '" aria-valuemin="0" aria-valuemax="' +
        achievement.target +
        '" aria-valuenow="' +
        progress +
        '" aria-valuetext="' +
        escapeHtml(progressText) +
        '"><span style="--progress:' +
        percent +
        '%"></span></div><span class="achievement-unlocked-date">' +
        (isUnlocked
          ? '<svg class="icon" aria-hidden="true"><use href="#i-calendar"></use></svg>'
          : '<svg class="icon" aria-hidden="true"><use href="#i-lock"></use></svg>') +
        escapeHtml(dateText) +
        "</span>" +
        (isUnlocked
          ? '<button class="secondary-button achievement-share-trigger" type="button" data-achievement-share="' +
            escapeHtml(achievement.id) +
            '" aria-haspopup="dialog" aria-controls="achievement-share-dialog" aria-label="' +
            escapeHtml("แชร์ความสำเร็จ " + achievement.title) +
            '"><svg class="icon" aria-hidden="true"><use href="#i-share"></use></svg><span>แชร์</span></button>'
          : "") +
        "</article>"
      );
    }).join("");

    const earnedTopics = earnedTopicBadges()
      .map((topicId) => LIBRARY_TOPIC_BY_ID.get(topicId))
      .filter(Boolean);
    if (els.achievementTopicCount) {
      els.achievementTopicCount.textContent =
        formatNumber(earnedTopics.length) + " ป้าย";
    }
    if (els.achievementTopicBadges) {
      els.achievementTopicBadges.innerHTML = earnedTopics.length
        ? earnedTopics
            .map(
              (topic) =>
                '<div class="earned-topic-badge tone-' +
                topic.tone +
                '" role="listitem"><span class="earned-topic-mark" aria-hidden="true"><svg class="icon"><use href="#i-' +
                topic.icon +
                '"></use></svg></span><span class="earned-topic-copy"><strong>' +
                escapeHtml(topic.label) +
                "</strong><small>ได้ป้ายความเชี่ยวชาญแล้ว</small></span></div>"
            )
            .join("")
        : '<p class="achievement-topics-empty" role="listitem">ฝึกคำศัพท์ในหัวข้อหนึ่งให้แม่นครบทุกคำ เพื่อรับป้ายหัวข้อนั้น</p>';
    }
    syncAchievementProfileCount();
  }

  function celebrateLearnerLevelUp(levelInfo) {
    burstConfetti(36);
    showToast(
      "เลเวลอัป! ตอนนี้คุณเป็น “" +
        levelInfo.title +
        "” เลเวล " +
        String(levelInfo.level) +
        " แล้ว"
    );
  }

  function awardXp(points, options) {
    const gain = Math.max(0, Math.round(toNumber(points)));
    if (gain <= 0) return;

    const today = todayKey();
    const previousLevel = learnerLevelForXp(state.xp).level;

    if (state.todayDate !== today) {
      state.todayDate = today;
      state.todayXp = 0;
    }

    state.xp += gain;
    state.todayXp += gain;
    dailyHistoryEntry(today).xp += gain;

    if (state.lastActiveDate !== today) {
      const difference = state.lastActiveDate
        ? dayIndex(today) - dayIndex(state.lastActiveDate)
        : null;

      if (difference === 1) {
        state.streak = Math.max(1, state.streak + 1);
      } else {
        state.streak = 1;
      }

      state.lastActiveDate = today;
    }

    saveState();

    const levelInfo = learnerLevelForXp(state.xp);
    if (levelInfo.level > previousLevel) {
      celebrateLearnerLevelUp(levelInfo);
    }

    if (!(options && options.skipDailyQuests)) {
      evaluateDailyQuests();
    }
  }

  function dailyGoalXp() {
    const goal = Math.floor(toNumber(state.dailyGoal));
    return DAILY_GOAL_OPTIONS.indexOf(goal) !== -1
      ? goal
      : DEFAULT_DAILY_GOAL;
  }

  function checkGoalCelebration() {
    const today = todayKey();
    if (state.todayXp >= dailyGoalXp() && state.goalNotifiedDate !== today) {
      state.goalNotifiedDate = today;
      saveState();
      return true;
    }
    return false;
  }

  let toastTimer = null;

  function showToast(message) {
    if (!els.toast) return;
    window.clearTimeout(toastTimer);
    els.toast.textContent = String(message);
    els.toast.classList.add("is-visible");
    toastTimer = window.setTimeout(() => {
      els.toast.classList.remove("is-visible");
    }, 2300);
  }

  const Sound = {
    ctx: null,

    ensure() {
      try {
        const AudioContextClass =
          window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) return null;
        if (!this.ctx) this.ctx = new AudioContextClass();
        if (this.ctx.state === "suspended") {
          const resumed = this.ctx.resume();
          if (resumed && typeof resumed.catch === "function") {
            resumed.catch(() => {});
          }
        }
        return this.ctx;
      } catch (error) {
        return null;
      }
    },

    tone(frequency, start, duration, type, volume, slideTo) {
      if (!state.soundOn) return;
      const context = this.ensure();
      if (!context) return;

      try {
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        const startTime = context.currentTime + start;

        oscillator.type = type || "sine";
        oscillator.frequency.setValueAtTime(frequency, startTime);

        if (slideTo) {
          oscillator.frequency.exponentialRampToValueAtTime(
            slideTo,
            startTime + duration
          );
        }

        gain.gain.setValueAtTime(0.0001, startTime);
        gain.gain.exponentialRampToValueAtTime(
          volume || 0.04,
          startTime + 0.015
        );
        gain.gain.exponentialRampToValueAtTime(
          0.0001,
          startTime + duration
        );

        oscillator.connect(gain);
        gain.connect(context.destination);
        oscillator.start(startTime);
        oscillator.stop(startTime + duration + 0.03);
      } catch (error) {
        // Audio is optional; the game keeps working if a tone fails.
      }
    },

    click() {
      this.tone(520, 0, 0.06, "triangle", 0.032);
    },

    correct() {
      this.tone(660, 0, 0.12, "triangle", 0.055);
      this.tone(990, 0.09, 0.16, "triangle", 0.045);
    },

    wrong() {
      this.tone(210, 0, 0.2, "sawtooth", 0.032, 145);
    },

    flip() {
      this.tone(430, 0, 0.08, "sine", 0.03, 620);
    },

    match(pairCount) {
      const base = 560 + Math.min(pairCount, 5) * 45;
      this.tone(base, 0, 0.09, "triangle", 0.045);
      this.tone(base * 1.5, 0.07, 0.14, "triangle", 0.04);
    },

    tick(secondsLeft) {
      const urgent = secondsLeft <= 1;
      this.tone(
        urgent ? 1040 : 820,
        0,
        urgent ? 0.11 : 0.07,
        urgent ? "square" : "triangle",
        urgent ? 0.048 : 0.036
      );
      if (urgent) {
        this.tone(1320, 0.1, 0.09, "triangle", 0.038);
      }
    },

    win() {
      [523, 659, 784, 1047].forEach((frequency, index) => {
        this.tone(frequency, index * 0.09, 0.24, "triangle", 0.042);
      });
    }
  };

  function cancelSpeech() {
    try {
      if (
        window.speechSynthesis &&
        typeof window.speechSynthesis.cancel === "function"
      ) {
        window.speechSynthesis.cancel();
      }
    } catch (error) {
      // Speech is optional.
    }
  }

  function normalizeSpeechRate(value) {
    const rate = Number(value);
    if (!Number.isFinite(rate)) return DEFAULT_SPEECH_RATE;
    let closest = SPEECH_RATES[0];
    let smallestDiff = Infinity;
    SPEECH_RATES.forEach((option) => {
      const diff = Math.abs(option - rate);
      if (diff < smallestDiff) {
        smallestDiff = diff;
        closest = option;
      }
    });
    return closest;
  }

  function speechRateValue() {
    const rate = Number(state.speechRate);
    if (!Number.isFinite(rate)) return DEFAULT_SPEECH_RATE;
    return clamp(rate, SPEECH_RATES[0], SPEECH_RATES[SPEECH_RATES.length - 1]);
  }

  function formatSpeechRate(rate) {
    return String(rate) + "×";
  }

  function speechSynthesisSupported() {
    return Boolean(window.speechSynthesis && window.SpeechSynthesisUtterance);
  }

  function availableEnglishVoices() {
    if (!speechSynthesisSupported()) return [];
    let raw = [];
    try {
      raw = window.speechSynthesis.getVoices() || [];
    } catch (error) {
      raw = [];
    }
    const seen = new Set();
    const voices = [];
    Array.from(raw).forEach((voice) => {
      if (!voice) return;
      const lang = String(voice.lang || "");
      if (!/^en(?:[-_]|$)/i.test(lang)) return;
      const uri = String(voice.voiceURI || voice.name || "").trim();
      if (!uri || seen.has(uri)) return;
      seen.add(uri);
      voices.push({
        uri: uri,
        name: String(voice.name || uri).trim(),
        lang: lang || "en"
      });
    });
    voices.sort(
      (first, second) =>
        first.lang.localeCompare(second.lang) ||
        first.name.localeCompare(second.name)
    );
    return voices;
  }

  function findSelectedSpeechVoice(voices) {
    const selected =
      typeof state.speechVoice === "string" ? state.speechVoice : "";
    if (!selected) return null;
    for (let index = 0; index < voices.length; index += 1) {
      const voice = voices[index];
      if (!voice) continue;
      const lang = String(voice.lang || "");
      if (!/^en(?:[-_]|$)/i.test(lang)) continue;
      const uri = String(voice.voiceURI || voice.name || "").trim();
      if (uri === selected) return voice;
    }
    return null;
  }

  function renderProgressSpeechVoices() {
    if (!els.progressSpeechVoice) return;
    const supported = speechSynthesisSupported();
    const voices = supported ? availableEnglishVoices() : [];
    const selected =
      typeof state.speechVoice === "string" ? state.speechVoice : "";
    const selectedAvailable = voices.some((voice) => voice.uri === selected);

    let options = '<option value="">เสียงเริ่มต้นของเบราว์เซอร์</option>';
    voices.forEach((voice) => {
      options +=
        '<option value="' +
        escapeHtml(voice.uri) +
        '">' +
        escapeHtml(voice.name + " (" + voice.lang + ")") +
        "</option>";
    });
    if (selected && !selectedAvailable) {
      options +=
        '<option value="' +
        escapeHtml(selected) +
        '">' +
        escapeHtml(selected + " (ไม่พร้อมใช้งาน)") +
        "</option>";
    }

    els.progressSpeechVoice.innerHTML = options;
    els.progressSpeechVoice.value = selected ? selected : "";
    els.progressSpeechVoice.disabled = !supported;

    if (els.progressSpeechVoiceHint) {
      let hint = "";
      if (!supported) {
        hint = "เบราว์เซอร์นี้ไม่รองรับการออกเสียง";
      } else if (!voices.length) {
        hint =
          "ยังไม่พบเสียงภาษาอังกฤษในอุปกรณ์นี้ ระบบจะใช้เสียงเริ่มต้นของเบราว์เซอร์";
      } else if (selected && !selectedAvailable) {
        hint =
          "เสียงที่เลือกไว้ไม่พร้อมใช้งาน ระบบจะใช้เสียงเริ่มต้นของเบราว์เซอร์แทน";
      }
      els.progressSpeechVoiceHint.textContent = hint;
      els.progressSpeechVoiceHint.hidden = !hint;
    }
  }

  function syncSpeechSettingsUi() {
    renderProgressSpeechVoices();
    const rate = normalizeSpeechRate(state.speechRate);
    if (els.progressSpeechRates) {
      $$("[data-speech-rate]", els.progressSpeechRates).forEach((button) => {
        const selected = Number(button.dataset.speechRate) === rate;
        button.classList.toggle("is-selected", selected);
        button.setAttribute("aria-pressed", String(selected));
      });
    }
  }

  function speak(text) {
    if (!text) return;

    try {
      const synth = window.speechSynthesis;
      const UtteranceClass = window.SpeechSynthesisUtterance;

      if (!synth || !UtteranceClass) {
        showToast("เบราว์เซอร์นี้ไม่รองรับการออกเสียง");
        return;
      }

      synth.cancel();

      const utterance = new UtteranceClass(String(text));
      utterance.lang = "en-US";
      utterance.rate = speechRateValue();
      utterance.pitch = 1;

      const voices =
        typeof synth.getVoices === "function" ? synth.getVoices() : [];
      const selectedVoice = findSelectedSpeechVoice(voices);

      if (selectedVoice) {
        utterance.voice = selectedVoice;
        if (selectedVoice.lang) utterance.lang = selectedVoice.lang;
      }

      synth.speak(utterance);
    } catch (error) {
      showToast("เบราว์เซอร์นี้ไม่รองรับการออกเสียง");
    }
  }

  let confettiCleanupTimer = null;

  function clearConfetti() {
    window.clearTimeout(confettiCleanupTimer);
    if (!els.confettiLayer) return;
    while (els.confettiLayer.firstChild) {
      els.confettiLayer.removeChild(els.confettiLayer.firstChild);
    }
  }

  function burstConfetti(count) {
    if (reducedMotion || !els.confettiLayer) return;

    const palette = [
      "#2E54FF",
      "#FF6B57",
      "#C8F26A",
      "#FFD84D",
      "#FFA9D6",
      "#191830"
    ];

    clearConfetti();

    for (let index = 0; index < count; index += 1) {
      const piece = document.createElement("span");
      piece.className = "confetti-piece";

      const width = 8 + Math.random() * 7;
      const height = 9 + Math.random() * 10;

      piece.style.setProperty(
        "--x",
        (4 + Math.random() * 90).toFixed(2) + "vw"
      );
      piece.style.setProperty("--w", width.toFixed(1) + "px");
      piece.style.setProperty("--h", height.toFixed(1) + "px");
      piece.style.setProperty(
        "--piece-color",
        palette[Math.floor(Math.random() * palette.length)]
      );
      piece.style.setProperty(
        "--radius",
        Math.random() > 0.55 ? "999px" : "4px"
      );
      piece.style.setProperty(
        "--drift",
        ((Math.random() - 0.5) * 160).toFixed(1) + "px"
      );
      piece.style.setProperty(
        "--spin",
        (Math.random() * 720 - 360).toFixed(0) + "deg"
      );
      piece.style.setProperty(
        "--duration",
        (1.45 + Math.random() * 1.15).toFixed(2) + "s"
      );
      piece.style.setProperty(
        "--delay",
        (Math.random() * 0.3).toFixed(2) + "s"
      );

      els.confettiLayer.appendChild(piece);
    }

    confettiCleanupTimer = window.setTimeout(() => {
      if (els.confettiLayer) {
        while (els.confettiLayer.firstChild) {
          els.confettiLayer.removeChild(els.confettiLayer.firstChild);
        }
      }
    }, 3300);
  }

  let activeCategory = "all";
  let selectedGameMode = "quiz";
  let activeScreen = "home";
  let lastResult = null;
  let dailyWord = null;
  let selectedHistoryDate = null;
  let progressMonth = new Date();
  progressMonth = new Date(progressMonth.getFullYear(), progressMonth.getMonth(), 1);
  let selectedProgressDate = todayKey();
  let dailyWordRevealed = false;
  let achievementShareSession = null;
  let resetLastFocus = null;
  let restoreLastFocus = null;
  let pendingRestoreState = null;
  let startConfirmAction = null;
  let startConfirmLastFocus = null;
  let currentTopicId = null;
  let libraryScrollLeft = 0;
  let libraryScrollFrame = null;
  let libraryActiveTimer = null;
  let activeLibraryTopicId = null;
  let historyIndex = 0;
  let routeEntries = [];
  let resultSerial = 0;
  let learnRoute = { screen: "learn", view: "hub" };
  let learnSession = null;
  let learnLastSession = null;
  let learnAnswerMode = "choice";
  let selectedLearningGameMode = "choice";
  let selectedGrammarStage = "A1";
  let grammarStageSelectionExplicit = false;
  let learningQuestionTimerId = null;
  let screenAnimationTimer = null;
  let screenAnimationToken = 0;
  const modalTimers = new WeakMap();
  const modalTokens = new WeakMap();

  const TRANSIENT_SCREENS = {
    quiz: true,
    flash: true,
    match: true,
    result: true
  };
  const STATIC_SCREENS = {
    home: true,
    games: true,
    library: true,
    search: true,
    word: true,
    topic: true,
    favorites: true,
    lists: true,
    progress: true,
    achievements: true,
    learn: true
  };

  const topicState = {
    topicId: null,
    sortedWords: [],
    visibleWords: [],
    renderedCount: 0,
    filter: "all"
  };

  const vocabularySearchState = {
    query: "",
    level: "all",
    topic: "all",
    matches: [],
    renderedCount: 0
  };

  let vocabularySearchRecentTimer = null;
  let currentWordDetailId = null;
  let wordNoteEditorId = null;
  let vocabularySearchReturnScrollY = null;

  const listsState = {
    view: "grid",
    activeListId: null
  };
  let listPickerWordId = null;
  let listNameMode = null;
  let listModalLastFocus = null;

  const quiz = {
    active: false,
    category: "all",
    topicId: null,
    favoritesOnly: false,
    listId: null,
    origin: null,
    mode: "text",
    runMode: "standard",
    fromSearch: false,
    sourcePool: [],
    endlessRemaining: [],
    lastWordId: null,
    deck: [],
    index: 0,
    answeredCount: 0,
    attemptedCount: 0,
    optionCount: 4,
    correct: 0,
    combo: 0,
    bestCombo: 0,
    xpEarned: 0,
    answered: false,
    missed: [],
    timerId: null,
    deadline: 0,
    timeLeft: QUIZ_SECONDS,
    pendingGain: 0,
    selectedIndex: -1,
    hintRevealed: [],
    hintShown: false,
    seconds: QUIZ_SECONDS,
    baseXp: 10,
    difficulty: "medium",
    lastTickSecond: -1,
    refreshTimer: null
  };

  const flash = {
    active: false,
    category: "all",
    topicId: null,
    listId: null,
    origin: null,
    queue: [],
    index: 0,
    initialIds: [],
    totalUnique: 0,
    knownCount: 0,
    repeatCount: 0,
    revealed: false,
    xpEarned: 0,
    isCustom: false,
    missedReview: false,
    dueReview: false,
    finished: false
  };

  const match = {
    active: false,
    category: "all",
    topicId: null,
    origin: null,
    words: [],
    tiles: [],
    selected: [],
    matches: 0,
    mistakes: 0,
    xpEarned: 0,
    timerId: null,
    timeoutId: null,
    startTime: 0,
    elapsed: 0,
    lock: false,
    started: false,
    finished: false
  };

  function isTransientScreen(name) {
    return Boolean(TRANSIENT_SCREENS[name]);
  }

  function isStaticScreen(name) {
    return Boolean(STATIC_SCREENS[name]);
  }

  function copyOrigin(origin) {
    if (!origin || typeof origin !== "object") return { screen: "home" };
    if (
      origin.screen === "topic" &&
      origin.topicId &&
      LIBRARY_TOPIC_BY_ID.has(origin.topicId)
    ) {
      return { screen: "topic", topicId: origin.topicId };
    }
    if (origin.screen === "learn") {
      return normalizeLearningRoute(origin);
    }
    if (
      origin.screen === "home" ||
      origin.screen === "games" ||
      origin.screen === "library" ||
      origin.screen === "search" ||
      origin.screen === "favorites" ||
      origin.screen === "lists" ||
      origin.screen === "progress" ||
      origin.screen === "achievements"
    ) {
      return { screen: origin.screen };
    }
    return { screen: "home" };
  }

  function currentOrigin() {
    if (activeScreen === "games") return { screen: "games" };
    if (
      activeScreen === "topic" &&
      currentTopicId &&
      LIBRARY_TOPIC_BY_ID.has(currentTopicId)
    ) {
      return { screen: "topic", topicId: currentTopicId };
    }
    if (activeScreen === "favorites") return { screen: "favorites" };
    if (activeScreen === "lists") return { screen: "lists" };
    if (activeScreen === "achievements") return { screen: "achievements" };
    if (activeScreen === "library") return { screen: "library" };
    if (activeScreen === "search") return { screen: "search" };
    if (activeScreen === "word") return { screen: "search" };
    if (activeScreen === "learn") return normalizeLearningRoute(learnRoute);
    if (activeScreen === "result" && lastResult && lastResult.origin) {
      return copyOrigin(lastResult.origin);
    }
    return { screen: "home" };
  }

  function hashForHistoryState(entry) {
    if (!entry || !entry.screen) return "#/home";
    if (entry.screen === "topic") {
      return "#/topic/" + encodeURIComponent(entry.topicId || "");
    }
    if (entry.screen === "learn") {
      const route = normalizeLearningRoute(entry);
      if (route.view === "module") return "#/learn/" + encodeURIComponent(route.moduleId);
      if (route.view === "lesson") {
        return "#/learn/" + encodeURIComponent(route.moduleId) + "/" + encodeURIComponent(route.lessonId);
      }
      if (route.view === "practice") {
        return "#/learn/practice/" + encodeURIComponent(route.moduleId) +
          (route.lessonId ? "/" + encodeURIComponent(route.lessonId) : "");
      }
      if (route.view === "result") return "#/learn/result/" + encodeURIComponent(route.moduleId);
      return "#/learn";
    }
    if (entry.screen === "home") return "#/home";
    return "#/" + entry.screen;
  }

  function parseHashRoute(hash) {
    const raw = String(hash || "")
      .replace(/^#\/?/, "")
      .replace(/\/+$/, "");
    if (!raw) return { screen: "home" };

    const parts = raw.split("/");
    if (parts[0] === "topic") {
      let topicId = "";
      try {
        topicId = decodeURIComponent(parts[1] || "");
      } catch (error) {
        topicId = "";
      }
      if (topicId && LIBRARY_TOPIC_BY_ID.has(topicId)) {
        return { screen: "topic", topicId: topicId };
      }
      return { screen: "library" };
    }
    if (parts[0] === "learn") {
      const decodePart = (value) => {
        try {
          return decodeURIComponent(value || "");
        } catch (error) {
          return "";
        }
      };
      if (!parts[1]) return { screen: "learn", view: "hub" };
      if (parts[1] === "practice" || parts[1] === "result") {
        return normalizeLearningRoute({
          screen: "learn",
          view: parts[1],
          moduleId: decodePart(parts[2]),
          lessonId: decodePart(parts[3]) || null
        });
      }
      return normalizeLearningRoute({
        screen: "learn",
        view: parts[2] ? "lesson" : "module",
        moduleId: decodePart(parts[1]),
        lessonId: decodePart(parts[2]) || null
      });
    }
    if (
      parts[0] === "library" ||
      parts[0] === "search" ||
      parts[0] === "word" ||
      parts[0] === "favorites" ||
      parts[0] === "lists" ||
      parts[0] === "progress" ||
      parts[0] === "achievements" ||
      parts[0] === "games" ||
      parts[0] === "home"
    ) {
      return { screen: parts[0] };
    }
    return { screen: "home" };
  }

  function safeHistoryCall(method, entry, hash) {
    try {
      if (window.history && typeof window.history[method] === "function") {
        window.history[method](entry, "", hash);
      }
    } catch (error) {
      // Hash routing is an enhancement; the app still works without it.
    }
  }

  function createHistoryState(name, options) {
    const opts = options || {};
    const entry = {
      wordpop: true,
      screen: name,
      topicId: null,
      origin: null,
      idx: 0
    };

    if (name === "topic") {
      entry.topicId = opts.topicId || currentTopicId || null;
    }

    if (name === "learn") {
      Object.assign(entry, normalizeLearningRoute(opts.route || learnRoute));
    }

    if (isTransientScreen(name)) {
      entry.origin = copyOrigin(opts.origin || currentOrigin());
      entry.topicId = opts.topicId || null;
      if (name === "result" && lastResult) {
        entry.resultId = lastResult.resultId || null;
      }
    }

    return entry;
  }

  function recordHistory(mode, name, options) {
    if (mode === "push") {
      historyIndex += 1;
      const entry = createHistoryState(name, options);
      entry.idx = historyIndex;
      routeEntries = routeEntries.slice(0, historyIndex);
      routeEntries[historyIndex] = entry;
      safeHistoryCall("pushState", entry, hashForHistoryState(entry));
    } else if (mode === "replace") {
      const entry = createHistoryState(name, options);
      entry.idx = historyIndex;
      routeEntries[historyIndex] = entry;
      safeHistoryCall("replaceState", entry, hashForHistoryState(entry));
    }
  }

  function findPreviousStaticIndex(predicate) {
    for (let index = historyIndex - 1; index >= 0; index -= 1) {
      const entry = routeEntries[index];
      if (!entry || !isStaticScreen(entry.screen)) continue;
      if (!predicate || predicate(entry)) return index;
    }
    return -1;
  }

  function goBackTo(predicate) {
    const targetIndex = findPreviousStaticIndex(predicate);
    if (targetIndex === -1) return false;
    try {
      window.history.go(targetIndex - historyIndex);
      return true;
    } catch (error) {
      return false;
    }
  }

  function scrollToTopInstant() {
    const root = document.documentElement;
    const previous = root.style.scrollBehavior;
    root.style.scrollBehavior = "auto";
    window.scrollTo(0, 0);
    root.style.scrollBehavior = previous;
  }

  function scrollToTopSmooth() {
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: reducedMotion ? "auto" : "smooth"
    });
  }

  function clearScreenMotion() {
    screenAnimationToken += 1;
    if (screenAnimationTimer) {
      window.clearTimeout(screenAnimationTimer);
      screenAnimationTimer = null;
    }
    els.screens.forEach((screen) => {
      screen.classList.remove(
        "is-leaving",
        "is-leaving-back",
        "screen-enter-forward",
        "screen-enter-back"
      );
      screen.style.removeProperty("top");
      screen.style.removeProperty("left");
      screen.style.removeProperty("width");
      screen.style.removeProperty("height");
      screen.style.removeProperty("margin");
      if (screen.getAttribute("aria-hidden") === "true") {
        screen.removeAttribute("aria-hidden");
      }
    });
  }

  function finishScreenMotion(token) {
    if (token !== screenAnimationToken) return;
    screenAnimationTimer = null;
    els.screens.forEach((screen) => {
      screen.classList.remove(
        "is-leaving",
        "is-leaving-back",
        "screen-enter-forward",
        "screen-enter-back"
      );
      screen.style.removeProperty("top");
      screen.style.removeProperty("left");
      screen.style.removeProperty("width");
      screen.style.removeProperty("height");
      screen.style.removeProperty("margin");
      if (screen.getAttribute("aria-hidden") === "true") {
        screen.removeAttribute("aria-hidden");
      }
    });
  }

  function primaryNavigationKeyForScreen(name) {
    if (name === "home") return "home";
    if (name === "games") return "games";
    if (name === "learn") return "learn";
    if (name === "quiz" || name === "flash" || name === "match" || name === "result") {
      return "games";
    }
    if (
      name === "library" ||
      name === "topic" ||
      name === "search" ||
      name === "word" ||
      name === "favorites" ||
      name === "lists"
    ) {
      return "collection";
    }
    if (name === "progress" || name === "achievements") return "profile";
    return null;
  }

  function syncPrimaryNavigation(target) {
    if (!els.floatingNav) return;

    const buttons = $$("[data-nav-target]", els.floatingNav);
    let activeIndex = -1;
    buttons.forEach((button, index) => {
      const isActive = button.dataset.navTarget === target;
      if (isActive) {
        activeIndex = index;
        button.setAttribute("aria-current", "page");
      } else {
        button.removeAttribute("aria-current");
      }
    });

    const indicator = $(".floating-nav-indicator", els.floatingNav);
    if (indicator && activeIndex !== -1) {
      indicator.style.setProperty("--nav-offset", activeIndex * 100 + "%");
    }

    window.dispatchEvent(new CustomEvent("wordpop:navigation-change", {
      detail: { target: target }
    }));
  }

  function openGames() {
    if (isTransientScreen(activeScreen)) {
      abortActiveGame();
      showScreen("games", { history: "replace", direction: "back" });
    } else if (activeScreen === "games") {
      showScreen("games", { history: "none", scroll: "smooth" });
    } else if (goBackTo((entry) => entry.screen === "games")) {
      return;
    } else {
      showScreen("games", { history: "push", direction: "forward" });
    }

    syncCategoryChips();
    syncSettingsUi();
    focusElementSoon($("#games-title"));
  }

  function navigatePrimaryNavigation(target) {
    if (target === "games") {
      openGames();
      return;
    }

    if (isTransientScreen(activeScreen)) abortActiveGame();

    if (target === "home") {
      goHome();
    } else if (target === "learn") {
      openLearning();
    } else if (target === "collection") {
      openLibrary();
    } else if (target === "profile") {
      openProgress();
    }
  }

  function showScreen(name, options) {
    const opts = options || {};
    const nextScreen = document.getElementById("screen-" + name);
    if (!nextScreen) return;

    const prevName = activeScreen;
    if (prevName === "learn" && name !== "learn") stopLearningQuestionTimer();
    const direction = opts.direction === "back" ? "back" : "forward";
    const alreadyActive = Boolean(
      prevName === name && nextScreen.classList.contains("is-active")
    );

    if (opts.history === "push" || opts.history === "replace") {
      if (
        !alreadyActive ||
        opts.history === "replace" ||
        (name === "learn" && opts.route)
      ) {
        recordHistory(opts.history, name, opts);
      }
    }

    if (alreadyActive) {
      syncPrimaryNavigation(primaryNavigationKeyForScreen(name));
      if (opts.scroll === "smooth") scrollToTopSmooth();
      else if (opts.scroll !== false) scrollToTopInstant();
      return;
    }

    // Finish any in-flight transition before measuring the outgoing screen.
    clearScreenMotion();

    const prevScreen = prevName
      ? document.getElementById("screen-" + prevName)
      : null;
    const hasPrevious = Boolean(
      prevScreen && prevScreen.classList.contains("is-active")
    );
    const previousRect = hasPrevious ? prevScreen.getBoundingClientRect() : null;

    els.screens.forEach((screen) => {
      if (screen === nextScreen) return;
      screen.classList.remove(
        "is-active",
        "screen-enter-forward",
        "screen-enter-back"
      );
    });

    nextScreen.classList.add("is-active");
    activeScreen = name;
    document.body.dataset.screen = name;
    window.dispatchEvent(new CustomEvent("wordpop:screen-change", {
      detail: { screen: name, hash: window.location.hash }
    }));
    syncPrimaryNavigation(primaryNavigationKeyForScreen(name));

    if (hasPrevious && prevScreen && previousRect) {
      prevScreen.classList.remove(
        "is-active",
        "screen-enter-forward",
        "screen-enter-back"
      );
      if (!reducedMotion) {
        if (
          document.activeElement &&
          prevScreen.contains(document.activeElement) &&
          typeof document.activeElement.blur === "function"
        ) {
          document.activeElement.blur();
        }
        prevScreen.classList.add("is-leaving");
        if (direction === "back") {
          prevScreen.classList.add("is-leaving-back");
        }
        prevScreen.setAttribute("aria-hidden", "true");
        const viewportHeight =
          window.innerHeight || document.documentElement.clientHeight || 0;
        const leaveHeight = Math.max(
          0,
          Math.min(previousRect.height, viewportHeight - previousRect.top)
        );
        prevScreen.style.top = previousRect.top + "px";
        prevScreen.style.left = previousRect.left + "px";
        prevScreen.style.width = previousRect.width + "px";
        prevScreen.style.height = leaveHeight + "px";
        prevScreen.style.margin = "0";
      }
    }

    scrollToTopInstant();

    if (!reducedMotion) {
      nextScreen.classList.add(
        direction === "back" ? "screen-enter-back" : "screen-enter-forward"
      );
      const token = ++screenAnimationToken;
      if (screenAnimationTimer) {
        window.clearTimeout(screenAnimationTimer);
      }
      screenAnimationTimer = window.setTimeout(() => {
        finishScreenMotion(token);
      }, SCREEN_TRANSITION_MS);
    }
  }

  function abortActiveGame() {
    stopQuizTimer();
    stopMatchTimer();
    clearMatchPending();
    cancelSpeech();
    clearConfetti();
    quiz.active = false;
    flash.active = false;
    match.active = false;
    match.lock = false;
    match.finished = true;
  }

  function focusElementSoon(element) {
    if (!element) return;
    window.requestAnimationFrame(() => {
      const screen = element.closest ? element.closest(".screen") : null;
      if (screen && !screen.classList.contains("is-active")) return;
      try {
        element.focus({ preventScroll: true });
      } catch (error) {
        if (typeof element.focus === "function") element.focus();
      }
    });
  }

  function replaceCurrentHistoryWithRoute(route) {
    const entry = {
      wordpop: true,
      screen: route.screen,
      topicId: route.screen === "topic" ? route.topicId || null : null,
      origin: null,
      idx: historyIndex
    };
    if (route.screen === "learn") {
      Object.assign(entry, normalizeLearningRoute(route));
    }
    routeEntries[historyIndex] = entry;
    safeHistoryCall("replaceState", entry, hashForHistoryState(entry));
    return entry;
  }

  function redirectHistoryToOrigin(origin, direction) {
    const safe = copyOrigin(origin);
    const entry = replaceCurrentHistoryWithRoute(safe);
    applyHistoryRoute(entry, direction);
  }

  function applyHistoryRoute(entry, direction) {
    const target = entry.screen;
    closeOpenModalsImmediately();

    if (!isStaticScreen(target)) {
      if (
        target === "result" &&
        lastResult &&
        entry.resultId &&
        lastResult.resultId === entry.resultId
      ) {
        if (activeScreen !== "result") {
          showScreen("result", {
            history: "none",
            direction: direction,
            scroll: false
          });
        }
        return;
      }
      redirectHistoryToOrigin(entry.origin, direction);
      return;
    }

    if (activeScreen === target && target !== "learn") {
      if (target !== "topic" || entry.topicId === currentTopicId) {
        return;
      }
    }

    if (isTransientScreen(activeScreen)) {
      abortActiveGame();
    } else {
      cancelSpeech();
      clearConfetti();
    }

    if (target === "home") {
      showScreen("home", { history: "none", direction: direction });
      renderHome();
    } else if (target === "games") {
      showScreen("games", { history: "none", direction: direction });
      syncCategoryChips();
      syncSettingsUi();
      focusElementSoon($("#games-title"));
    } else if (target === "library") {
      const focusTopicId = activeScreen === "topic" ? currentTopicId : null;
      showScreen("library", { history: "none", direction: direction });
      renderLibrary(true);
      currentTopicId = null;
      focusLibraryTarget(focusTopicId);
    } else if (target === "search") {
      showScreen("search", { history: "none", direction: direction });
      renderVocabularySearch();
      restoreVocabularySearchScroll();
      focusElementSoon(els.vocabularySearchTitle);
    } else if (target === "word") {
      const word = currentWordDetailId ? wordById.get(currentWordDetailId) : null;
      if (!word) {
        redirectHistoryToOrigin({ screen: "search" }, direction);
        return;
      }
      showScreen("word", { history: "none", direction: direction });
      renderWordDetail(word);
      focusElementSoon(els.wordDetailTitle);
    } else if (target === "topic") {
      if (!entry.topicId || !LIBRARY_TOPIC_BY_ID.has(entry.topicId)) {
        redirectHistoryToOrigin({ screen: "library" }, direction);
        return;
      }
      openTopic(entry.topicId, {
        history: "none",
        direction: direction,
        fromHistory: true
      });
    } else if (target === "favorites") {
      showScreen("favorites", { history: "none", direction: direction });
      renderFavorites();
      focusElementSoon(els.favoritesTitle);
    } else if (target === "lists") {
      showScreen("lists", { history: "none", direction: direction });
      renderLists();
      focusElementSoon(els.listsTitle);
    } else if (target === "progress") {
      showScreen("progress", { history: "none", direction: direction });
      normalizeState();
      evaluateDailyQuests();
      renderGoal();
      renderDailyQuestsCard();
      renderMonthlyProgress();
      focusElementSoon(els.progressTitle);
    } else if (target === "achievements") {
      showScreen("achievements", { history: "none", direction: direction });
      normalizeState();
      renderAchievements();
      focusElementSoon(els.achievementsTitle);
    } else if (target === "learn") {
      learnRoute = normalizeLearningRoute(entry);
      if (
        (learnRoute.view === "practice" || learnRoute.view === "result") &&
        (!learnSession || learnSession.moduleId !== learnRoute.moduleId)
      ) {
        learnRoute = {
          screen: "learn",
          view: "module",
          moduleId: learnRoute.moduleId
        };
      }
      showScreen("learn", {
        history: "none",
        direction: direction,
        scroll: false
      });
      renderLearningRoute({ focus: true });
    }
  }

  function handlePopState(event) {
    const raw = event.state;
    if (!raw || !raw.wordpop || typeof raw.idx !== "number") {
      const parsed = parseHashRoute(window.location.hash);
      let route = parsed;
      if (!isStaticScreen(route.screen)) route = { screen: "home" };
      if (
        route.screen === "topic" &&
        (!route.topicId || !LIBRARY_TOPIC_BY_ID.has(route.topicId))
      ) {
        route = { screen: "library" };
      }
      const entry = replaceCurrentHistoryWithRoute(route);
      applyHistoryRoute(entry, "back");
      return;
    }

    const previousIndex = historyIndex;
    const targetIndex = Math.max(0, raw.idx);
    const direction = targetIndex < previousIndex ? "back" : "forward";
    historyIndex = targetIndex;
    routeEntries[targetIndex] = raw;
    applyHistoryRoute(raw, direction);
  }

  function initHistoryRouting() {
    if (
      window.history &&
      typeof window.history.scrollRestoration === "string"
    ) {
      try {
        window.history.scrollRestoration = "manual";
      } catch (error) {
        // Ignore browsers that restrict scrollRestoration.
      }
    }

    const existing = window.history ? window.history.state : null;
    const baseIndex =
      existing &&
      existing.wordpop &&
      typeof existing.idx === "number" &&
      existing.idx >= 0
        ? existing.idx
        : 0;
    let route = null;

    if (existing && existing.wordpop) {
      if (
        existing.screen === "topic" &&
        existing.topicId &&
        LIBRARY_TOPIC_BY_ID.has(existing.topicId)
      ) {
        route = { screen: "topic", topicId: existing.topicId };
      } else if (existing.screen === "learn") {
        route = normalizeLearningRoute(existing);
      } else if (
        isStaticScreen(existing.screen) &&
        existing.screen !== "topic"
      ) {
        route = { screen: existing.screen };
      } else if (isTransientScreen(existing.screen)) {
        route = copyOrigin(existing.origin);
      }
    }

    if (!route) route = parseHashRoute(window.location.hash);
    if (isTransientScreen(route.screen)) route = { screen: "home" };
    if (
      route.screen === "topic" &&
      (!route.topicId || !LIBRARY_TOPIC_BY_ID.has(route.topicId))
    ) {
      route = { screen: "library" };
    }
    if (
      route.screen === "word" &&
      (!currentWordDetailId || !wordById.has(currentWordDetailId))
    ) {
      route = { screen: "search" };
    }
    if (route.screen === "learn") {
      route = normalizeLearningRoute(route);
      if (route.view === "practice" || route.view === "result") {
        route = {
          screen: "learn",
          view: route.moduleId ? "module" : "hub",
          moduleId: route.moduleId || null
        };
      }
    }
    if (!isStaticScreen(route.screen)) route = { screen: "home" };

    historyIndex = baseIndex;
    routeEntries = [];
    const entry = {
      wordpop: true,
      screen: route.screen,
      topicId: route.screen === "topic" ? route.topicId : null,
      origin: null,
      idx: historyIndex
    };
    if (route.screen === "learn") {
      Object.assign(entry, normalizeLearningRoute(route));
      learnRoute = normalizeLearningRoute(route);
    }
    routeEntries[historyIndex] = entry;
    safeHistoryCall("replaceState", entry, hashForHistoryState(entry));

    els.screens.forEach((screen) => screen.classList.remove("is-active"));
    activeScreen = null;
    showScreen(route.screen, { history: "none", direction: "forward" });

    if (route.screen === "home") {
      renderHome();
    } else if (route.screen === "games") {
      syncCategoryChips();
      syncSettingsUi();
    } else if (route.screen === "library") {
      renderLibrary(false);
    } else if (route.screen === "search") {
      renderVocabularySearch();
    } else if (route.screen === "word") {
      const word = currentWordDetailId ? wordById.get(currentWordDetailId) : null;
      if (word) renderWordDetail(word);
    } else if (route.screen === "topic") {
      openTopic(route.topicId, {
        history: "none",
        direction: "forward",
        fromHistory: true
      });
    } else if (route.screen === "favorites") {
      renderFavorites();
    } else if (route.screen === "lists") {
      renderLists();
    } else if (route.screen === "progress") {
      normalizeState();
      evaluateDailyQuests();
      renderGoal();
      renderDailyQuestsCard();
      renderMonthlyProgress();
    } else if (route.screen === "achievements") {
      normalizeState();
      renderAchievements();
    } else if (route.screen === "learn") {
      renderLearningRoute();
    }
  }

  function syncSoundUi() {
    if (!els.soundToggle || !els.soundIconUse) return;
    const soundLabel = state.soundOn
      ? "เสียงเอฟเฟกต์เปิดอยู่ · แตะเพื่อปิด"
      : "เสียงเอฟเฟกต์ปิดอยู่ · แตะเพื่อเปิด";
    els.soundToggle.setAttribute("aria-label", soundLabel);
    els.soundToggle.title = soundLabel;
    els.soundToggle.setAttribute("aria-pressed", String(state.soundOn));
    els.soundIconUse.setAttribute(
      "href",
      state.soundOn ? "#i-volume-on" : "#i-volume-off"
    );
  }

  function toggleSound() {
    state.soundOn = !state.soundOn;
    saveState();
    syncSoundUi();
    if (state.soundOn) Sound.click();
    showToast(
      state.soundOn
        ? "เปิดเสียงเอฟเฟกต์แล้ว"
        : "ปิดเสียงเอฟเฟกต์แล้ว (ปุ่มฟังเสียงยังใช้ได้)"
    );
  }

  function syncCategoryChips() {
    if (!els.categoryChips) return;
    $$(".category-chip", els.categoryChips).forEach((chip) => {
      const selected = chip.dataset.category === activeCategory;
      chip.classList.toggle("is-selected", selected);
      chip.setAttribute("aria-pressed", String(selected));
    });
    syncModeLabels();
    updateBankStatus();
  }

  function syncModeLabels() {
    const label =
      activeCategory === "all" ? "ทั้งหมด" : categoryLabel(activeCategory);
    const levelText =
      state.levelFilter === "all"
        ? "ทุกระดับ"
        : "ระดับ " + state.levelFilter;
    const difficulty = getDifficulty();
    const mode = getQuizMode();
    const runMode = getQuizRunMode();
    const quizLength = getConfiguredQuizLength();
    const roundDescription =
      runMode.id === "endless" ? "โหมดนิรันดร์ ไม่จำกัดข้อ" : quizLength + " ข้อ";

    if (els.quizModeTimeText) {
      els.quizModeTimeText.textContent = difficulty.seconds + " วิ";
    }
    if (els.sentenceModeTimeText) {
      els.sentenceModeTimeText.textContent = difficulty.seconds + " วิ";
    }
    if (els.quizRunModeBadge) {
      els.quizRunModeBadge.textContent =
        runMode.id === "endless" ? "∞ ข้อ" : quizLength + " ข้อ";
    }
    if (els.sentenceRunBadge) {
      els.sentenceRunBadge.textContent = quizLength + " ข้อ";
    }

    if (els.startQuiz) {
      els.startQuiz.setAttribute(
        "aria-label",
        "เลือกล่าคำศัพท์ " +
          roundDescription +
          " หมวด" +
          label +
          " " +
          levelText +
          " ความยาก" +
          difficulty.label +
          " " +
          difficulty.seconds +
          " วินาที " +
          difficulty.optionCount +
          " ตัวเลือก " +
          (mode.id === "text" ? "" : "โหมด" + mode.label + " ")
      );
    }
    if (els.startFlash) {
      els.startFlash.setAttribute(
        "aria-label",
        "เลือกการ์ดท่องจำ 10 ใบ หมวด" + label + " " + levelText
      );
    }
    if (els.startMatch) {
      els.startMatch.setAttribute(
        "aria-label",
        "เลือกจับคู่ศัพท์ 5 คู่ หมวด" + label + " " + levelText
      );
    }
    if (els.startSentence) {
      els.startSentence.setAttribute(
        "aria-label",
        "เลือกเติมคำในประโยค " +
          quizLength +
          " ข้อ หมวด" +
          label +
          " " +
          levelText +
          " ความยาก" +
          difficulty.label +
          " " +
          difficulty.seconds +
          " วินาที " +
          difficulty.optionCount +
          " ตัวเลือก"
      );
    }
  }

  function initCategoryChips() {
    if (!els.categoryChips) return;
    els.categoryChips.innerHTML = categories
      .map(
        (category) =>
          '<button class="category-chip" type="button" data-category="' +
          escapeHtml(category.id) +
          '" aria-pressed="false" aria-label="เลือกหมวด ' +
          escapeHtml(category.label) +
          '">' +
          '<svg class="icon" aria-hidden="true"><use href="#i-' +
          escapeHtml(category.icon) +
          '"></use></svg>' +
          "<span>" +
          escapeHtml(category.label) +
          "</span>" +
          "</button>"
      )
      .join("");
    syncCategoryChips();
  }

  function initSettingsControls() {
    if (els.levelChips) {
      els.levelChips.innerHTML = LEVELS.map(
        (level) =>
          '<button class="level-chip" type="button" data-level="' +
          escapeHtml(level.id) +
          '" aria-pressed="false" aria-label="เลือกระดับ ' +
          escapeHtml(level.short) +
          " " +
          escapeHtml(level.label) +
          '">' +
          '<span class="level-chip-code">' +
          escapeHtml(level.short) +
          "</span>" +
          '<span class="level-chip-sub">' +
          escapeHtml(level.label) +
          "</span>" +
          "</button>"
      ).join("");
    }

    if (els.difficultyOptions) {
      els.difficultyOptions.innerHTML = Object.keys(DIFFICULTIES)
        .map((key) => {
          const difficulty = DIFFICULTIES[key];
          return (
            '<button class="difficulty-button" type="button" data-difficulty="' +
            escapeHtml(difficulty.id) +
            '" aria-pressed="false" aria-label="ความยาก ' +
            escapeHtml(difficulty.label) +
            " " +
            difficulty.seconds +
            " วินาที " +
            difficulty.optionCount +
            ' ตัวเลือก">' +
            '<span class="difficulty-icon" aria-hidden="true"><svg class="icon"><use href="#i-' +
            escapeHtml(difficulty.icon) +
            '"></use></svg></span>' +
            '<span class="difficulty-label">' +
            escapeHtml(difficulty.label) +
            "</span>" +
            '<span class="difficulty-meta"><span>' +
            difficulty.seconds +
            " วิ</span><span>" +
            difficulty.optionCount +
            " ตัวเลือก</span></span>" +
            "</button>"
          );
        })
        .join("");
    }

    if (els.quizRunModeOptions) {
      els.quizRunModeOptions.innerHTML = Object.keys(QUIZ_RUN_MODES)
        .map((key) => {
          const mode = QUIZ_RUN_MODES[key];
          return (
            '<button class="quiz-mode-button quiz-run-mode-button" type="button" data-quiz-run-mode="' +
            escapeHtml(mode.id) +
            '" aria-pressed="false" aria-label="รอบการเล่น ' +
            escapeHtml(mode.label) +
            " " +
            escapeHtml(mode.hint) +
            '">' +
            '<span class="quiz-mode-icon" aria-hidden="true"><svg class="icon"><use href="#i-' +
            escapeHtml(mode.icon) +
            '"></use></svg></span>' +
            '<span class="quiz-mode-copy">' +
            '<span class="quiz-mode-label">' +
            escapeHtml(mode.label) +
            "</span>" +
            '<span class="quiz-mode-hint">' +
            escapeHtml(mode.hint) +
            "</span>" +
            "</span>" +
            "</button>"
          );
        })
        .join("");
    }

    if (els.quizLengthOptions) {
      els.quizLengthOptions.innerHTML = QUIZ_LENGTH_OPTIONS.map(
        (count) =>
          '<button class="quiz-length-option" type="button" data-quiz-length="' +
          count +
          '" aria-pressed="false" aria-label="' +
          count +
          ' ข้อ">' +
          '<span class="quiz-length-value">' +
          count +
          "</span>" +
          '<span class="quiz-length-unit">ข้อ</span>' +
          "</button>"
      ).join("");
    }

    if (els.quizModeOptions) {
      els.quizModeOptions.innerHTML = Object.keys(QUIZ_MODES)
        .map((key) => {
          const mode = QUIZ_MODES[key];
          return (
            '<button class="quiz-mode-button" type="button" data-quiz-mode="' +
            escapeHtml(mode.id) +
            '" aria-pressed="false" aria-label="รูปแบบคำถาม ' +
            escapeHtml(mode.label) +
            " " +
            escapeHtml(mode.hint) +
            '">' +
            '<span class="quiz-mode-icon" aria-hidden="true"><svg class="icon"><use href="#i-' +
            escapeHtml(mode.icon) +
            '"></use></svg></span>' +
            '<span class="quiz-mode-copy">' +
            '<span class="quiz-mode-label">' +
            escapeHtml(mode.label) +
            "</span>" +
            '<span class="quiz-mode-hint">' +
            escapeHtml(mode.hint) +
            "</span>" +
            "</span>" +
            "</button>"
          );
        })
        .join("");
    }

    syncSettingsUi();
  }

  function syncSettingsUi() {
    if (els.levelChips) {
      $$(".level-chip", els.levelChips).forEach((chip) => {
        const selected = chip.dataset.level === state.levelFilter;
        chip.classList.toggle("is-selected", selected);
        chip.setAttribute("aria-pressed", String(selected));
      });
    }

    if (els.difficultyOptions) {
      const current = getDifficulty().id;
      $$(".difficulty-button", els.difficultyOptions).forEach((button) => {
        const selected = button.dataset.difficulty === current;
        button.classList.toggle("is-selected", selected);
        button.setAttribute("aria-pressed", String(selected));
      });
    }

    if (els.quizRunModeOptions) {
      const currentRunMode = getQuizRunMode().id;
      $$(".quiz-run-mode-button", els.quizRunModeOptions).forEach((button) => {
        const selected = button.dataset.quizRunMode === currentRunMode;
        const mode = QUIZ_RUN_MODES[button.dataset.quizRunMode];
        const hintText =
          button.dataset.quizRunMode === "standard"
            ? "ครบ " + getConfiguredQuizLength() + " ข้อแล้วสรุปผล"
            : mode.hint;
        const hint = button.querySelector(".quiz-mode-hint");

        button.classList.toggle("is-selected", selected);
        button.setAttribute("aria-pressed", String(selected));
        button.setAttribute(
          "aria-label",
          "รอบการเล่น " + mode.label + " " + hintText
        );
        if (hint) hint.textContent = hintText;
      });
    }

    const endlessQuizSelected =
      selectedGameMode === "quiz" && getQuizRunMode().id === "endless";

    if (els.quizLengthHint) {
      els.quizLengthHint.textContent = endlessQuizSelected
        ? "โหมดนิรันดร์ไม่จำกัดข้อ • ค่านี้ยังเก็บไว้สำหรับล่าปกติและเติมคำ"
        : "ใช้กับล่าคำศัพท์แบบปกติและเติมคำในประโยค • นิรันดร์ไม่จำกัดข้อ";
    }

    if (els.quizLengthOptions) {
      const currentLength = getConfiguredQuizLength();
      $$(".quiz-length-option", els.quizLengthOptions).forEach((button) => {
        const selected = Number(button.dataset.quizLength) === currentLength;
        button.disabled = endlessQuizSelected;
        button.classList.toggle("is-selected", selected);
        button.setAttribute("aria-pressed", String(selected));
      });
    }

    if (els.quizModeOptions) {
      const currentMode = getQuizMode().id;
      $$(".quiz-mode-button", els.quizModeOptions).forEach((button) => {
        const selected = button.dataset.quizMode === currentMode;
        button.classList.toggle("is-selected", selected);
        button.setAttribute("aria-pressed", String(selected));
      });
    }

    syncSelectedGameMode();

    if (els.settingsSummaryText) {
      const categoryText =
        activeCategory === "all" ? "ทุกหมวด" : categoryLabel(activeCategory);
      const levelText =
        "CEFR " +
        (state.levelFilter === "all" ? "ทุกระดับ" : state.levelFilter);
      const available = selectedWords(activeCategory).length;
      const summary = [categoryText, levelText];

      if (selectedGameMode === "quiz") {
        const difficulty = getDifficulty();
        const questionMode = getQuizMode();
        const runMode = getQuizRunMode();
        summary.push(difficulty.label + " " + difficulty.seconds + " วิ");
        summary.push(questionMode.label);
        summary.push(
          runMode.id === "endless"
            ? "นิรันดร์"
            : Math.min(getConfiguredQuizLength(), available) + " ข้อ"
        );
      } else if (selectedGameMode === "sentence") {
        const difficulty = getDifficulty();
        const sentenceCount = countSentenceEligible(
          selectedWords(activeCategory),
          getConfiguredQuizLength()
        );
        summary.push(difficulty.label + " " + difficulty.seconds + " วิ");
        summary.push(sentenceCount + " ข้อ");
      } else if (selectedGameMode === "flash") {
        summary.push(Math.min(FLASH_SESSION_SIZE, available) + " ใบ");
      } else if (selectedGameMode === "match") {
        summary.push(Math.min(MATCH_PAIRS, available) + " คู่");
      }

      els.settingsSummaryText.textContent = summary.join(" • ");
    }

    syncModeLabels();
    updateBankStatus();
  }

  function syncSelectedGameMode() {
    const options = $("#games-mode-options");
    if (options) {
      $$("[data-game-mode]", options).forEach((button) => {
        const selected = button.dataset.gameMode === selectedGameMode;
        button.classList.toggle("is-selected", selected);
        button.setAttribute("aria-pressed", String(selected));
      });
    }

    const startLabels = {
      quiz: "เริ่มล่าคำศัพท์",
      flash: "เริ่มการ์ดท่องจำ",
      match: "เริ่มจับคู่ศัพท์",
      sentence: "เริ่มเติมคำในประโยค"
    };
    const label = startLabels[selectedGameMode] || startLabels.quiz;
    const startButton = $("#games-start-button");
    if (startButton) {
      startButton.setAttribute("aria-label", label);
      const labelElement = $("span", startButton);
      if (labelElement) labelElement.textContent = label;
    }
  }

  function updateBankStatus() {
    if (!els.bankStatus) return;

    if (bankLoading) {
      els.bankStatus.classList.add("is-loading");
      els.bankStatus.textContent = "กำลังโหลดคลังคำ 3,000+…";
      return;
    }

    els.bankStatus.classList.remove("is-loading");

    if (bankFailed) {
      els.bankStatus.textContent =
        "ใช้คลังคำเริ่มต้น " + formatNumber(words.length) + " คำ (ออฟไลน์)";
      return;
    }

    if (!bankLoaded) {
      els.bankStatus.textContent =
        "คลังคำเริ่มต้น " + formatNumber(words.length) + " คำ";
      return;
    }

    const filtered = selectedWords(activeCategory).length;
    els.bankStatus.textContent =
      "คลังคำ " +
      formatNumber(words.length) +
      " คำ • ตัวกรองนี้ " +
      formatNumber(filtered) +
      " คำ";
  }

  function renderHomeHeader() {
    if (els.todayDate) {
      els.todayDate.textContent = formatThaiDate();
    }
    if (els.headerStreakCount) {
      els.headerStreakCount.textContent = String(state.streak);
    }
    if (els.headerStreak) {
      const streakLabel =
        "สตรีคการฝึก: เล่นต่อเนื่อง " + formatNumber(state.streak) + " วัน";
      els.headerStreak.setAttribute("aria-label", streakLabel);
      els.headerStreak.title = streakLabel;
    }
    syncSoundUi();
  }

  function renderGoal() {
    const todayXp = state.todayXp;
    const goalXp = dailyGoalXp();
    const progress = Math.min(1, Math.max(0, todayXp / goalXp));
    const reached = todayXp >= goalXp;

    if (els.goalRingProgress) {
      els.goalRingProgress.style.strokeDasharray =
        String(RING_CIRCUMFERENCE);
      els.goalRingProgress.style.strokeDashoffset = String(
        RING_CIRCUMFERENCE * (1 - progress)
      );
    }

    if (els.goalRingWrap) {
      els.goalRingWrap.classList.toggle("is-complete", reached);
    }

    if (els.goalProgressCopy) {
      els.goalProgressCopy.textContent =
        formatNumber(todayXp) + " / " + formatNumber(goalXp) + " XP";
    }
    if (els.goalProgressPercent) {
      els.goalProgressPercent.textContent = Math.round(progress * 100) + "%";
    }
    if (els.goalProgressTrack) {
      els.goalProgressTrack.setAttribute("aria-valuemax", String(goalXp));
      els.goalProgressTrack.setAttribute(
        "aria-valuenow",
        String(Math.min(todayXp, goalXp))
      );
      els.goalProgressTrack.setAttribute(
        "aria-valuetext",
        formatNumber(todayXp) + " จาก " + formatNumber(goalXp) + " XP"
      );
    }
    if (els.goalProgressFill) {
      els.goalProgressFill.style.transform = "scaleX(" + progress.toFixed(3) + ")";
    }

    if (els.goalXpValue) {
      els.goalXpValue.textContent = String(todayXp);
    }

    if (reached) {
      if (els.goalTitle) els.goalTitle.textContent = "ครบเป้าหมายวันนี้แล้ว!";
      if (els.goalCopy) {
        els.goalCopy.textContent =
          "สุดยอด! เก็บครบ " +
          formatNumber(goalXp) +
          " XP วันนี้แล้ว พรุ่งนี้กลับมาล่าคำใหม่กันอีก";
      }
    } else if (todayXp === 0) {
      if (els.goalTitle) {
        els.goalTitle.textContent = "เริ่มเก็บ XP แรกของวันนี้เลย";
      }
      if (els.goalCopy) {
        els.goalCopy.textContent =
          "เป้าหมายเล็ก ๆ แค่ " +
          formatNumber(goalXp) +
          " XP ก็ช่วยให้คำศัพท์ติดหัวได้ทุกวัน";
      }
    } else {
      if (els.goalTitle) {
        els.goalTitle.textContent =
          "อีก " + formatNumber(goalXp - todayXp) + " XP จะครบเป้าหมาย";
      }
      if (els.goalCopy) {
        els.goalCopy.textContent =
          "เล่นอีกนิดเดียวก็ครบแล้ว เก็บคำใหม่เพิ่มอีกหน่อยนะ";
      }
    }

    if (els.goalStreakText) {
      els.goalStreakText.textContent =
        state.streak > 0
          ? state.streak + " วันติด"
          : "เริ่มสตรีควันนี้";
    }

    if (els.goalMasteredText) {
      els.goalMasteredText.textContent =
        "แม่นแล้ว " +
        formatNumber(masteredCount()) +
        "/" +
        formatNumber(words.length);
    }

    const levelInfo = learnerLevelForXp(state.xp);
    if (els.goalLevelNumber) {
      els.goalLevelNumber.textContent = "เลเวล " + String(levelInfo.level);
    }
    if (els.goalLevelTitle) {
      els.goalLevelTitle.textContent = levelInfo.title;
    }
    if (els.goalLevelRemaining) {
      els.goalLevelRemaining.textContent = levelInfo.isMax
        ? "ถึงเลเวลสูงสุดแล้ว"
        : "อีก " + formatNumber(levelInfo.remainingXp) + " XP ขึ้นเลเวล";
    }
    if (els.goalLevelTrack) {
      els.goalLevelTrack.setAttribute(
        "aria-valuemax",
        String(levelInfo.isMax ? 1 : levelInfo.spanXp)
      );
      els.goalLevelTrack.setAttribute(
        "aria-valuenow",
        String(levelInfo.isMax ? 1 : levelInfo.earnedInLevel)
      );
      els.goalLevelTrack.setAttribute(
        "aria-valuetext",
        levelInfo.isMax
          ? "ถึงเลเวลสูงสุดแล้ว"
          : formatNumber(levelInfo.earnedInLevel) +
              " จาก " +
              formatNumber(levelInfo.spanXp) +
              " XP สู่เลเวล " +
              String(levelInfo.nextLevel)
      );
    }
    if (els.goalLevelFill) {
      els.goalLevelFill.style.transform =
        "scaleX(" + levelInfo.progress.toFixed(3) + ")";
    }
    if (els.goalLevel) {
      els.goalLevel.classList.toggle("is-max", levelInfo.isMax);
      els.goalLevel.setAttribute(
        "aria-label",
        "เลเวล " +
          String(levelInfo.level) +
          " " +
          levelInfo.title +
          (levelInfo.isMax
            ? " ถึงเลเวลสูงสุดแล้ว"
            : " อีก " +
              formatNumber(levelInfo.remainingXp) +
              " XP สู่เลเวล " +
              String(levelInfo.nextLevel))
      );
    }

    if (els.flashDueBadge) {
      els.flashDueBadge.textContent = FLASH_SESSION_SIZE + " ใบ";
    }
  }

  function getDailyWord() {
    const key = todayKey();
    let hash = 0;
    for (let index = 0; index < key.length; index += 1) {
      hash = (hash * 31 + key.charCodeAt(index)) | 0;
    }
    const dailyIndex = Math.abs(hash) % words.length;
    return words[dailyIndex];
  }

  function renderDailyWord() {
    dailyWord = getDailyWord();
    dailyWordRevealed = false;

    if (els.dailyWord) {
      els.dailyWord.textContent = dailyWord.word;
      els.dailyWord.classList.toggle("is-long", dailyWord.word.length >= 10);
    }
    if (els.dailyCategory) {
      els.dailyCategory.textContent = wordBadgeText(dailyWord, null);
    }
    if (els.dailyPhonetic) {
      const phoneticText = formatPhonetic(dailyWord.phonetic);
      els.dailyPhonetic.textContent = phoneticText;
      els.dailyPhonetic.hidden = !phoneticText;
    }
    if (els.dailyMeaning) els.dailyMeaning.textContent = dailyWord.meaning;
    if (els.dailyExampleEn) {
      els.dailyExampleEn.textContent = dailyWord.example;
    }
    if (els.dailyExampleTh) {
      els.dailyExampleTh.textContent = dailyWord.exampleTh;
    }
    if (els.dailyReveal) els.dailyReveal.hidden = true;
    if (els.dailyToggle) {
      els.dailyToggle.setAttribute("aria-expanded", "false");
    }
    if (els.dailyToggleLabel) els.dailyToggleLabel.textContent = "ดูความหมาย";
    if (els.dailyToggleIcon) {
      els.dailyToggleIcon.setAttribute("href", "#i-eye");
    }
    if (els.dailyAudio) {
      els.dailyAudio.setAttribute(
        "aria-label",
        "ฟังเสียงคำว่า " + dailyWord.word
      );
    }
  }

  function toggleDailyReveal() {
    if (!dailyWord) return;
    dailyWordRevealed = !dailyWordRevealed;
    if (els.dailyReveal) els.dailyReveal.hidden = !dailyWordRevealed;
    if (els.dailyToggle) {
      els.dailyToggle.setAttribute(
        "aria-expanded",
        String(dailyWordRevealed)
      );
    }
    if (els.dailyToggleLabel) {
      els.dailyToggleLabel.textContent = dailyWordRevealed
        ? "ซ่อนความหมาย"
        : "ดูความหมาย";
    }
    if (els.dailyToggleIcon) {
      els.dailyToggleIcon.setAttribute(
        "href",
        dailyWordRevealed ? "#i-eye-off" : "#i-eye"
      );
    }
    Sound.click();
  }

  function renderDailyQuestsCard() {
    if (!els.dailyQuests) return;

    const quests = dailyQuestEntries();
    const completedCount = quests.filter((quest) => quest.complete).length;
    const allComplete = quests.length > 0 && completedCount === quests.length;

    const items = quests
      .map((quest) => {
        const ratio = quest.target > 0 ? quest.current / quest.target : 0;
        const percent = Math.round(ratio * 100);
        const progressText =
          formatNumber(quest.current) +
          " / " +
          formatNumber(quest.target) +
          " " +
          quest.unit;
        const metaText =
          progressText +
          (quest.awarded
            ? " • รับ +" + formatNumber(quest.reward) + " XP แล้ว"
            : quest.complete
              ? " • สำเร็จ"
              : "");
        return (
          '<li class="daily-quest-item' +
          (quest.complete ? " is-complete" : "") +
          (quest.awarded ? " is-claimed" : "") +
          '">' +
          '<div class="daily-quest-row">' +
          '<span class="daily-quest-mark" aria-hidden="true">' +
          '<svg class="icon"><use href="#i-' +
          escapeHtml(quest.complete ? "check" : quest.icon) +
          '"></use></svg>' +
          "</span>" +
          '<div class="daily-quest-copy">' +
          '<span class="daily-quest-name">' +
          escapeHtml(quest.title) +
          "</span>" +
          '<span class="daily-quest-meta">' +
          escapeHtml(metaText) +
          "</span>" +
          "</div>" +
          '<span class="daily-quest-reward">+' +
          formatNumber(quest.reward) +
          " XP</span>" +
          "</div>" +
          '<div class="daily-quest-track" role="progressbar" aria-label="' +
          escapeHtml(quest.title) +
          '" aria-valuemin="0" aria-valuemax="' +
          String(quest.target) +
          '" aria-valuenow="' +
          String(quest.current) +
          '" aria-valuetext="' +
          escapeHtml(progressText + " (" + percent + "%)") +
          '">' +
          '<span class="daily-quest-fill" style="transform:scaleX(' +
          Math.max(0, Math.min(1, ratio)).toFixed(3) +
          ')"></span>' +
          "</div>" +
          "</li>"
        );
      })
      .join("");

    els.dailyQuests.innerHTML =
      '<div class="daily-quests-card' +
      (allComplete ? " is-complete" : "") +
      '">' +
      '<div class="daily-quests-top">' +
      '<span class="daily-quests-icon" aria-hidden="true"><svg class="icon"><use href="#i-clipboard-check"></use></svg></span>' +
      '<div class="daily-quests-heading">' +
      '<p class="section-kicker">ภารกิจวันนี้</p>' +
      '<h2 class="daily-quests-title">ภารกิจรายวัน</h2>' +
      "</div>" +
      '<span class="daily-quests-badge">' +
      (allComplete
        ? '<svg class="icon" aria-hidden="true"><use href="#i-check"></use></svg> ครบแล้ว'
        : formatNumber(completedCount) + "/" + formatNumber(quests.length)) +
      "</span>" +
      "</div>" +
      '<ul class="daily-quests-list" aria-label="ภารกิจรายวันทั้งสามอย่าง">' +
      items +
      "</ul>" +
      (allComplete
        ? '<p class="daily-quests-complete">ทำภารกิจวันนี้ครบทั้ง 3 อย่างแล้ว! พรุ่งนี้กลับมาทำใหม่นะ</p>'
        : "") +
      "</div>";
  }

  function renderMissedReviewCard() {
    if (!els.missedReview) return;

    const savedIds = Array.isArray(state.missedWordIds)
      ? state.missedWordIds
      : [];
    const savedCount = savedIds.length;
    const resolvedWords = missedReviewWords();

    if (!savedCount) {
      els.missedReview.innerHTML =
        '<div class="review-card review-card--empty">' +
        '<span class="review-icon" aria-hidden="true"><svg class="icon"><use href="#i-bandage"></use></svg></span>' +
        '<div class="review-empty-copy">' +
        '<div class="review-heading-row">' +
        '<h2 class="review-title">ทบทวนคำที่พลาด</h2>' +
        '<span class="review-count" aria-label="มี 0 คำรอทวน">0 คำ</span>' +
        "</div>" +
        '<p class="review-empty-text">ยังไม่มีคำที่พลาด — คำที่ตอบผิดในเกมล่าคำศัพท์หรือจับคู่จะถูกเก็บไว้ที่นี่</p>' +
        "</div>" +
        "</div>";
      return;
    }

    if (!resolvedWords.length) {
      const loading = bankLoading;
      els.missedReview.innerHTML =
        '<div class="review-card review-card--empty">' +
        '<span class="review-icon" aria-hidden="true"><svg class="icon"><use href="#i-bandage"></use></svg></span>' +
        '<div class="review-empty-copy">' +
        '<div class="review-heading-row">' +
        '<h2 class="review-title">ทบทวนคำที่พลาด</h2>' +
        '<span class="review-count" aria-label="มี ' +
        formatNumber(savedCount) +
        ' คำรอทวน">' +
        formatNumber(savedCount) +
        " คำ</span>" +
        "</div>" +
        '<p class="review-empty-text">' +
        (loading
          ? "กำลังโหลดรายการคำที่พลาด…"
          : "ยังแสดงรายการคำที่พลาดไม่ได้ในขณะนี้ ระบบยังเก็บรายการไว้ให้") +
        "</p>" +
        "</div>" +
        "</div>";
      return;
    }

    const total = resolvedWords.length;
    const previewWords = resolvedWords.slice(0, 3);
    const remaining = total - previewWords.length;

    els.missedReview.innerHTML =
      '<div class="review-card">' +
      '<div class="review-top">' +
      '<span class="review-icon" aria-hidden="true"><svg class="icon"><use href="#i-bandage"></use></svg></span>' +
      '<div class="review-heading-copy">' +
      '<div class="review-heading-row">' +
      '<h2 class="review-title">ทบทวนคำที่พลาด</h2>' +
      '<span class="review-count" aria-label="มี ' +
      formatNumber(total) +
      ' คำรอทวน">' +
      formatNumber(total) +
      " คำ</span>" +
      "</div>" +
      '<p class="review-subtitle">คำที่ตอบผิดล่าสุด · ทวนจนกว่าจะจำได้</p>' +
      "</div>" +
      "</div>" +
      '<ul class="review-word-list" aria-label="คำที่พลาดล่าสุด">' +
      previewWords
        .map((word) => {
          const phonetic = formatPhonetic(word.phonetic);
          return (
            '<li class="review-word-item">' +
            '<span class="review-word-copy">' +
            "<strong>" +
            escapeHtml(word.word) +
            "</strong>" +
            wordNoteIndicatorHtml(word.id) +
            '<span class="review-word-meaning">' +
            (phonetic
              ? '<span class="review-word-ipa">' +
                escapeHtml(phonetic) +
                "</span>"
              : "") +
            escapeHtml(word.meaning) +
            "</span>" +
            "</span>" +
            '<button class="mini-audio review-word-audio" type="button" data-speak="' +
            escapeHtml(word.word) +
            '" aria-label="ฟังเสียง ' +
            escapeHtml(word.word) +
            '">' +
            '<svg class="icon" aria-hidden="true"><use href="#i-volume-on"></use></svg>' +
            "</button>" +
            "</li>"
          );
        })
        .join("") +
      "</ul>" +
      (remaining > 0
        ? '<p class="review-more">และอีก ' + formatNumber(remaining) + " คำ</p>"
        : "") +
      '<button class="primary-button review-start" id="missed-review-start" type="button">' +
      '<svg class="icon" aria-hidden="true"><use href="#i-cards"></use></svg>' +
      "<span>ทบทวนคำที่พลาด</span>" +
      "</button>" +
      "</div>";
  }

  function startMissedReview() {
    const list = missedReviewWords();
    if (!list.length) {
      showToast("ไม่มีคำที่พลาดให้ทวนแล้ว");
      return;
    }

    startFlashcards(
      list.map((word) => word.id),
      "all",
      null,
      { missedReview: true }
    );
  }

  function openMissedReviewConfirm(trigger) {
    const list = missedReviewWords();
    if (!list.length) {
      showToast("ไม่มีคำที่พลาดให้ทวนแล้ว");
      return;
    }

    openStartConfirm({
      trigger: trigger || null,
      icon: "cards",
      title: "ยืนยันทบทวนคำที่พลาด?",
      rows: [
        { label: "รายการ", value: "คำที่ตอบผิดจากเกม" },
        { label: "ระดับคำ", value: "ทุกระดับ" },
        {
          label: "รูปแบบ",
          value:
            "การ์ดท่องจำ " +
            formatNumber(list.length) +
            " ใบ • ทวนจนกว่าจะจำได้",
          highlight: true
        }
      ],
      note: "คำที่กด “จำได้” จะถูกนำออกจากรายการทบทวนอัตโนมัติ",
      action: function () {
        startMissedReview();
      }
    });
  }

  function dueReviewEntries() {
    const today = todayKey();
    const schedule =
      state.reviewSchedule &&
      typeof state.reviewSchedule === "object" &&
      !Array.isArray(state.reviewSchedule)
        ? state.reviewSchedule
        : {};
    const entries = [];

    words.forEach((word) => {
      const dateValue = schedule[word.id];
      const level = masteryOf(word.id);
      if (validDateKey(dateValue)) {
        if (dateValue <= today) {
          entries.push({ word: word, date: dateValue, level: level });
        }
        return;
      }
      if (level >= 1) {
        entries.push({ word: word, date: "", level: level });
      }
    });

    entries.sort((first, second) => {
      const firstDate = first.date || "0000-00-00";
      const secondDate = second.date || "0000-00-00";
      if (firstDate !== secondDate) return firstDate < secondDate ? -1 : 1;
      if (first.level !== second.level) return first.level - second.level;
      return first.word.word
        .toLowerCase()
        .localeCompare(second.word.word.toLowerCase());
    });

    return entries;
  }

  function dueReviewWords() {
    return dueReviewEntries().map((entry) => entry.word);
  }

  function reviewScheduleCount() {
    const schedule = state.reviewSchedule;
    return schedule && typeof schedule === "object" && !Array.isArray(schedule)
      ? Object.keys(schedule).length
      : 0;
  }

  function renderDueReviewCard() {
    if (!els.dueReview) return;

    const dueWords = dueReviewWords();
    const hasTrackedWords =
      Object.keys(state.mastery || {}).length > 0 || reviewScheduleCount() > 0;

    if (!dueWords.length) {
      const loading = bankLoading && hasTrackedWords;
      els.dueReview.innerHTML =
        '<div class="review-card review-card--empty review-card--due">' +
        '<span class="review-icon" aria-hidden="true"><svg class="icon"><use href="#i-alarm-clock"></use></svg></span>' +
        '<div class="review-empty-copy">' +
        '<div class="review-heading-row">' +
        '<h2 class="review-title">ทบทวนที่ถึงกำหนด</h2>' +
        '<span class="review-count" aria-label="มี 0 คำรอทวน">0 คำ</span>' +
        "</div>" +
        '<p class="review-empty-text">' +
        (loading
          ? "กำลังโหลดรายการคำที่ถึงกำหนด…"
          : "วันนี้ยังไม่มีคำที่ถึงกำหนดทวน — คำที่คุณจำได้จะกลับมาให้ทวนอีกครั้งตามกำหนดเวลา") +
        "</p>" +
        "</div>" +
        "</div>";
      return;
    }

    const total = dueWords.length;
    els.dueReview.innerHTML =
      '<div class="review-card review-card--due">' +
      '<div class="review-top">' +
      '<span class="review-icon" aria-hidden="true"><svg class="icon"><use href="#i-alarm-clock"></use></svg></span>' +
      '<div class="review-heading-copy">' +
      '<div class="review-heading-row">' +
      '<h2 class="review-title">ทบทวนที่ถึงกำหนด</h2>' +
      '<span class="review-count" aria-label="มี ' +
      formatNumber(total) +
      ' คำรอทวน">' +
      formatNumber(total) +
      " คำ</span>" +
      "</div>" +
      '<p class="review-subtitle">ทวนคำที่ครบกำหนดวันนี้ · จำได้จะเลื่อนรอบถัดไปออกไป</p>' +
      "</div>" +
      "</div>" +
      '<button class="primary-button review-start" id="due-review-start" type="button">' +
      '<svg class="icon" aria-hidden="true"><use href="#i-cards"></use></svg>' +
      "<span>ทบทวนที่ถึงกำหนด</span>" +
      "</button>" +
      "</div>";
  }

  function startDueReview() {
    const list = dueReviewWords();
    if (!list.length) {
      showToast("ไม่มีคำที่ถึงกำหนดทวนแล้ว");
      return;
    }

    startFlashcards(
      list.map((word) => word.id),
      "all",
      null,
      { dueReview: true }
    );
  }

  function openDueReviewConfirm(trigger) {
    const list = dueReviewWords();
    if (!list.length) {
      showToast("ไม่มีคำที่ถึงกำหนดทวนแล้ว");
      return;
    }

    openStartConfirm({
      trigger: trigger || null,
      icon: "alarm-clock",
      title: "ยืนยันทบทวนคำที่ถึงกำหนด?",
      rows: [
        { label: "รายการ", value: "คำที่ถึงกำหนดทวนวันนี้" },
        { label: "ระดับคำ", value: "ทุกระดับ" },
        {
          label: "รูปแบบ",
          value:
            "การ์ดท่องจำ " +
            formatNumber(list.length) +
            " ใบ • จำได้จะเลื่อนรอบถัดไปออกไป",
          highlight: true
        }
      ],
      note: "ถ้ากด “ยังไม่แม่น” คำจะกลับมาทวนอีกครั้งในรอบนี้ และถูกกำหนดให้ทวนซ้ำพรุ่งนี้",
      action: function () {
        startDueReview();
      }
    });
  }

  function learnModuleById(moduleId) {
    return (LEARN_DATA.modules || []).find((module) => module.id === moduleId) || null;
  }

  function learnSourceItems(moduleId) {
    if (moduleId === "vocabulary" || moduleId === "listening") {
      return Array.isArray(LEARN_DATA.vocabulary) ? LEARN_DATA.vocabulary : [];
    }
    const sourceByModule = {
      grammar: LEARN_DATA.grammar,
      blanks: LEARN_DATA.fillBlanks,
      sentences: LEARN_DATA.sentenceOrders,
      tenses: LEARN_DATA.tenses,
      parts: LEARN_DATA.partsOfSpeech,
      reading: LEARN_DATA.readings,
      translation: LEARN_DATA.translations
    };
    const source = sourceByModule[moduleId];
    return Array.isArray(source) ? source : [];
  }

  function vocabularyPositionLabel(pos) {
    const key = String(pos || "")
      .trim()
      .toLowerCase()
      .replace(/\.$/, "");
    const labels = {
      n: "noun",
      v: "verb",
      adj: "adjective",
      adv: "adverb",
      prep: "preposition",
      conj: "conjunction",
      pron: "pronoun",
      det: "determiner",
      interj: "interjection",
      num: "number"
    };
    return labels[key] || (key ? String(pos).trim() : "คำศัพท์");
  }

  let learnVocabularyFallbackCache = { wordCount: -1, levels: {} };

  function vocabularyFallbackSource(level) {
    if (learnVocabularyFallbackCache.wordCount !== words.length) {
      learnVocabularyFallbackCache = { wordCount: words.length, levels: {} };
    }
    if (learnVocabularyFallbackCache.levels[level]) {
      return learnVocabularyFallbackCache.levels[level];
    }
    const curatedIds = new Set(
      (Array.isArray(LEARN_DATA.vocabulary) ? LEARN_DATA.vocabulary : [])
        .map((item) => (item && item.id ? item.id : ""))
        .filter(Boolean)
    );
    const candidates = words.filter((word) => {
      if (!word || !word.id || !word.word || !word.meaning) return false;
      if (word.level !== level) return false;
      if (curatedIds.has(word.id)) return false;
      if (!word.example || !word.exampleTh) return false;
      if (!/^[a-z0-9-]+$/.test(word.id)) return false;
      if (!/^[A-Za-z][A-Za-z\s'-]*$/.test(word.word)) return false;
      return true;
    });
    candidates.sort((first, second) => {
      const lengthDifference = first.word.length - second.word.length;
      if (lengthDifference !== 0) return lengthDifference;
      return first.word.toLowerCase().localeCompare(second.word.toLowerCase());
    });
    const result = candidates.slice(0, LEARN_VOCAB_LEVEL_TARGET).map((word) => ({
      id: word.id,
      thaiPronunciation: "",
      pos: vocabularyPositionLabel(word.pos),
      fallback: true
    }));
    learnVocabularyFallbackCache.levels[level] = result;
    return result;
  }

  function learningAllItems(moduleId) {
    const source = learnSourceItems(moduleId);
    const items = [];
    const seenIds = new Set();
    const isVocabularyModule =
      moduleId === "vocabulary" || moduleId === "listening";

    source.forEach((item) => {
      if (!item || !item.id || seenIds.has(item.id)) return;
      let next = item;
      if (isVocabularyModule) {
        const word = wordById.get(item.id);
        if (!word) return;
        next = Object.assign({}, item, {
          wordData: word,
          title: word.word,
          meaning: word.meaning,
          level: word.level || "A2"
        });
      }
      seenIds.add(next.id);
      items.push(next);
    });

    if (isVocabularyModule) {
      LEVEL_ORDER.forEach((level) => {
        let count = items.filter((item) => item.level === level).length;
        if (count >= LEARN_VOCAB_LEVEL_TARGET) return;
        vocabularyFallbackSource(level).forEach((entry) => {
          if (count >= LEARN_VOCAB_LEVEL_TARGET) return;
          if (seenIds.has(entry.id)) return;
          const word = wordById.get(entry.id);
          if (!word) return;
          seenIds.add(entry.id);
          items.push(
            Object.assign({}, entry, {
              wordData: word,
              title: word.word,
              meaning: word.meaning,
              level: word.level || level
            })
          );
          count += 1;
        });
      });
    }

    return items;
  }

  function learningModuleItems(moduleId) {
    const items = learningAllItems(moduleId);
    if (state.learningLevel !== "all") {
      return items.filter((item) => item.level === state.learningLevel);
    }
    return items;
  }

  function grammarStageItems(level) {
    return learningAllItems("grammar").filter((item) => item.level === level);
  }

  function grammarStageLevels() {
    return LEVEL_ORDER.filter((level) => grammarStageItems(level).length > 0);
  }

  function grammarLessonPassed(item) {
    const stats = learningLessonStats("grammar", item.id);
    const hasCorrectHistory = stats.lastCorrect === true || (
      stats.lastCorrect === null && stats.answered > 0 && stats.correct === stats.answered
    );
    return stats.completed && stats.answered > 0 && hasCorrectHistory;
  }

  function grammarStagePassed(level) {
    const items = grammarStageItems(level);
    return items.length > 0 && items.every((item) => grammarLessonPassed(item));
  }

  function grammarStageUnlocked(level) {
    const stages = grammarStageLevels();
    const index = stages.indexOf(level);
    if (index < 0 || index === 0) return index === 0;
    return stages.slice(0, index).every((previousLevel) => grammarStagePassed(previousLevel));
  }

  function currentGrammarStage() {
    const stages = grammarStageLevels();
    return stages.find((level) => !grammarStagePassed(level)) || stages[stages.length - 1] || "A1";
  }

  function renderLearningGrammarStages() {
    if (!els.learnGrammarStages) return;
    const stages = grammarStageLevels();
    if (!grammarStageSelectionExplicit || !grammarStageUnlocked(selectedGrammarStage)) {
      selectedGrammarStage = currentGrammarStage();
    }
    els.learnGrammarStages.innerHTML = stages.map((level) => {
      const items = grammarStageItems(level);
      const cleared = items.filter((item) => grammarLessonPassed(item)).length;
      const passed = grammarStagePassed(level);
      const unlocked = grammarStageUnlocked(level);
      const selected = selectedGrammarStage === level;
      const levelInfo = LEVELS.find((entry) => entry.id === level);
      const status = passed ? "ผ่านแล้ว" : unlocked ? cleared + "/" + items.length + " บทถูกต้อง" : "ล็อกอยู่";
      const percent = items.length ? Math.round((cleared / items.length) * 100) : 0;
      return '<button class="learn-grammar-stage' + (selected ? " is-selected" : "") +
        (passed ? " is-passed" : "") + (!unlocked ? " is-locked" : "") +
        '" type="button" data-grammar-stage="' + escapeHtml(level) + '" aria-pressed="' + String(selected) +
        '" aria-label="ด่าน ' + escapeHtml(level) + " " + escapeHtml(levelInfo ? levelInfo.label : "") + " " +
        escapeHtml(status) + '"' + (!unlocked ? " disabled" : "") + '>' +
        '<span class="learn-grammar-stage-top"><strong>' + escapeHtml(level) + '</strong>' +
        (passed ? '<svg class="icon" aria-hidden="true"><use href="#i-check"></use></svg>' :
          !unlocked ? '<svg class="icon" aria-hidden="true"><use href="#i-lock"></use></svg>' : "") +
        '</span><span class="learn-grammar-stage-name">' + escapeHtml(levelInfo ? levelInfo.label : "ระดับ") +
        '</span><span class="learn-grammar-stage-status">' + escapeHtml(status) + '</span>' +
        '<span class="learn-grammar-stage-track" aria-hidden="true"><span style="transform:scaleX(' + (percent / 100).toFixed(2) + ')"></span></span></button>';
    }).join("");
    if (els.learnGrammarStageProgress) {
      const passed = stages.filter((level) => grammarStagePassed(level)).length;
      const nextStage = stages.find((level) => !grammarStagePassed(level));
      els.learnGrammarStageProgress.textContent = !stages.length
        ? "ยังไม่มีด่านที่พร้อมเล่น"
        : passed === stages.length
          ? "ผ่านครบทุกด่านแล้ว"
          : "ผ่าน " + passed + " / " + stages.length + " ด่าน • ถัดไป " + nextStage;
    }
    renderLearningGameModes();
    updateGrammarGameStart();
  }

  function renderLearningGameModes() {
    if (!els.learnGrammarGameModes) return;
    els.learnGrammarGameModes.innerHTML = Object.keys(LEARNING_GAME_MODES).map((modeId) => {
      const mode = LEARNING_GAME_MODES[modeId];
      const selected = selectedLearningGameMode === modeId;
      return '<button class="learn-grammar-mode' + (selected ? " is-selected" : "") +
        '" type="button" data-learn-game-mode="' + escapeHtml(mode.id) + '" aria-pressed="' + String(selected) + '">' +
        '<span class="learn-grammar-mode-icon" aria-hidden="true"><svg class="icon"><use href="#i-' + escapeHtml(mode.icon) + '"></use></svg></span>' +
        '<span class="learn-grammar-mode-copy"><strong>' + escapeHtml(mode.thai) + '</strong><small>' + escapeHtml(mode.title) +
        '</small><span>' + escapeHtml(mode.copy) + '</span></span></button>';
    }).join("");
  }

  function updateGrammarGameStart() {
    if (!els.learnGrammarGameStart) return;
    const mode = LEARNING_GAME_MODES[selectedLearningGameMode];
    const count = buildGrammarGameEntries(selectedGrammarStage, selectedLearningGameMode).length;
    const label = mode ? "เริ่ม " + mode.thai + " · " + count + " ข้อ" : "เริ่มเกม";
    const span = $("span", els.learnGrammarGameStart);
    if (span) span.textContent = label;
    els.learnGrammarGameStart.setAttribute("aria-label", label + " ในด่าน " + selectedGrammarStage);
    els.learnGrammarGameStart.disabled = !count || !grammarStageUnlocked(selectedGrammarStage);
    if (els.learnGrammarStageHelp) {
      els.learnGrammarStageHelp.textContent = count
        ? "ตอบถูกทุกบทในด่านนี้เพื่อปลดล็อกระดับถัดไป • พลาดได้ 3 ครั้งต่อรอบ"
        : "ด่านนี้ยังไม่มีคำถามพร้อมเล่น";
    }
  }

  function learnItemExists(moduleId, itemId) {
    return Boolean(
      itemId && learningAllItems(moduleId).some((item) => item.id === itemId)
    );
  }

  function normalizeLearningRoute(route) {
    const input = route && typeof route === "object" ? route : {};
    const view = ["hub", "module", "lesson", "practice", "result"].indexOf(input.view) !== -1
      ? input.view
      : "hub";
    const moduleId = typeof input.moduleId === "string" ? input.moduleId : "";

    if (view === "hub") return { screen: "learn", view: "hub" };
    if (
      moduleId === "review" &&
      (view === "practice" || view === "result")
    ) {
      return { screen: "learn", view: view, moduleId: "review" };
    }
    if (!learnModuleById(moduleId)) return { screen: "learn", view: "hub" };

    if (view === "lesson") {
      const lessonId = typeof input.lessonId === "string" ? input.lessonId : "";
      if (!learnItemExists(moduleId, lessonId)) {
        return { screen: "learn", view: "module", moduleId: moduleId };
      }
      return {
        screen: "learn",
        view: "lesson",
        moduleId: moduleId,
        lessonId: lessonId
      };
    }

    if (view === "practice" || view === "result") {
      const lessonId = typeof input.lessonId === "string" ? input.lessonId : "";
      return {
        screen: "learn",
        view: view,
        moduleId: moduleId,
        lessonId: lessonId && learnItemExists(moduleId, lessonId) ? lessonId : null
      };
    }

    return { screen: "learn", view: "module", moduleId: moduleId };
  }

  function learningProgressKey(moduleId, lessonId) {
    return moduleId + ":" + lessonId;
  }

  function learningLessonStats(moduleId, lessonId) {
    const lessons =
      state.learningProgress && state.learningProgress.lessons
        ? state.learningProgress.lessons
        : {};
    return lessons[learningProgressKey(moduleId, lessonId)] || {
      attempts: 0,
      answered: 0,
      correct: 0,
      completed: false,
      lastCorrect: null
    };
  }

  function learningModuleProgress(moduleId) {
    const modules =
      state.learningProgress && state.learningProgress.modules
        ? state.learningProgress.modules
        : {};
    return modules[moduleId] || {
      practiceCompleted: false,
      attempts: 0,
      lastScore: null,
      bestScore: null,
      passed: false,
      reviewNeededIds: [],
      reviewedAfterFail: []
    };
  }

  function ensureLearningModuleProgress(moduleId) {
    if (!state.learningProgress || typeof state.learningProgress !== "object") {
      state.learningProgress = { lessons: {}, modules: {}, achievements: [] };
    }
    if (!state.learningProgress.modules || typeof state.learningProgress.modules !== "object") {
      state.learningProgress.modules = {};
    }
    if (!state.learningProgress.modules[moduleId]) {
      state.learningProgress.modules[moduleId] = learningModuleProgress(moduleId);
    }
    const progress = state.learningProgress.modules[moduleId];
    if (!Array.isArray(progress.reviewNeededIds)) progress.reviewNeededIds = [];
    if (!Array.isArray(progress.reviewedAfterFail)) progress.reviewedAfterFail = [];
    return progress;
  }

  function learningModuleReviewRemaining(moduleId) {
    const progress = learningModuleProgress(moduleId);
    const reviewed = new Set(progress.reviewedAfterFail || []);
    return (progress.reviewNeededIds || []).filter((id) => !reviewed.has(id));
  }

  function learningModuleExamReady(moduleId) {
    const progress = learningModuleProgress(moduleId);
    return progress.practiceCompleted && learningModuleReviewRemaining(moduleId).length === 0;
  }

  function markLearningLessonReviewed(moduleId, lessonId) {
    const progress = learningModuleProgress(moduleId);
    if ((progress.reviewNeededIds || []).indexOf(lessonId) === -1) return;
    const saved = ensureLearningModuleProgress(moduleId);
    if (saved.reviewedAfterFail.indexOf(lessonId) !== -1) return;
    saved.reviewedAfterFail.push(lessonId);
    saveState();
  }

  function learningAllStats() {
    const lessons =
      state.learningProgress && state.learningProgress.lessons
        ? state.learningProgress.lessons
        : {};
    const values = Object.keys(lessons).map((key) => lessons[key]);
    return values.reduce(
      (totals, item) => {
        totals.answered += Math.max(0, Math.floor(toNumber(item.answered)));
        totals.correct += Math.max(0, Math.floor(toNumber(item.correct)));
        if (item.completed) totals.completed += 1;
        return totals;
      },
      { answered: 0, correct: 0, completed: 0 }
    );
  }

  function learningWeakItems() {
    const weak = [];
    (LEARN_DATA.modules || []).forEach((module) => {
      learningModuleItems(module.id).forEach((item) => {
        const stats = learningLessonStats(module.id, item.id);
        const accuracy = stats.answered ? stats.correct / stats.answered : 1;
        if (stats.lastCorrect === false || (stats.answered >= 2 && accuracy < 0.7)) {
          weak.push({ moduleId: module.id, item: item, stats: stats });
        }
      });
    });
    return weak;
  }

  function updateHomeLearningEntry() {
    if (!els.homeLearnProgress) return;
    const totals = learningAllStats();
    els.homeLearnProgress.textContent = totals.completed
      ? "ฝึกแล้ว " + formatNumber(totals.completed) + " บท"
      : "ยังไม่เริ่ม";
  }

  function renderLearningHeader(title, breadcrumb) {
    if (els.learnPageTitle) els.learnPageTitle.textContent = title;
    if (els.learnBreadcrumb) els.learnBreadcrumb.textContent = breadcrumb;
    if (els.learnXpValue) els.learnXpValue.textContent = formatNumber(state.xp) + " XP";
    if (els.learnNavBack) {
      const backLabel =
        learnRoute.view === "hub" ? "กลับหน้าแรก" : "ย้อนกลับในห้องเรียน";
      els.learnNavBack.setAttribute("aria-label", backLabel);
    }
  }

  function renderLearningLevels() {
    if (!els.learnLevelBar) return;
    els.learnLevelBar.innerHTML = LEVELS.map((level) => {
      const selected = state.learningLevel === level.id;
      const label = level.id === "all" ? "ทุกระดับ" : level.short + " · " + level.label;
      return (
        '<button class="learn-level-chip' + (selected ? " is-selected" : "") +
        '" type="button" data-learn-level="' + escapeHtml(level.id) +
        '" aria-pressed="' + String(selected) + '">' + escapeHtml(label) + "</button>"
      );
    }).join("");
  }

  function learningAchievementProgress(achievementId, totals) {
    if (achievementId === "learn-first") return Math.min(1, totals.completed) + "/1 บท";
    if (achievementId === "learn-ten") return Math.min(10, totals.completed) + "/10 บท";
    if (achievementId === "learn-accurate") {
      const accuracy = totals.answered ? Math.round((totals.correct / totals.answered) * 100) : 0;
      return Math.min(10, totals.answered) + "/10 ข้อ • " + accuracy + "%";
    }
    return "ยังไม่ปลดล็อก";
  }

  function renderLearningAchievements(totals) {
    if (!els.learnAchievements) return;
    const earned =
      state.learningProgress && Array.isArray(state.learningProgress.achievements)
        ? state.learningProgress.achievements
        : [];
    const achievements = LEARN_DATA.achievements || [];
    if (els.learnAchievementCount) {
      els.learnAchievementCount.textContent = earned.length + "/" + achievements.length;
    }
    els.learnAchievements.innerHTML = achievements.map((achievement) => {
      const unlocked = earned.indexOf(achievement.id) !== -1;
      return (
        '<article class="learn-achievement' + (unlocked ? " is-unlocked" : "") + '">' +
        '<span class="learn-achievement-icon" aria-hidden="true"><svg class="icon"><use href="#i-' +
        escapeHtml(achievement.icon || "trophy") + '"></use></svg></span>' +
        '<span class="learn-achievement-copy"><strong>' + escapeHtml(achievement.title) +
        '</strong><span>' + escapeHtml(achievement.description) + '</span><small>' +
        (unlocked ? "ปลดล็อกแล้ว" : escapeHtml(learningAchievementProgress(achievement.id, totals))) +
        '</small></span></article>'
      );
    }).join("");
  }

  function renderLearningHub() {
    const modules = Array.isArray(LEARN_DATA.modules) ? LEARN_DATA.modules : [];
    const totalLessons = modules.reduce(
      (total, module) => total + learningAllItems(module.id).length,
      0
    );
    const totals = learningAllStats();
    const weak = learningWeakItems();
    renderLearningHeader("ห้องเรียน", "ฝึกภาษาอังกฤษ • เลือกได้อิสระ " + modules.length + " หมวด");
    renderLearningLevels();
    if (els.learnModuleCount) {
      els.learnModuleCount.textContent = modules.length + " หมวด · " + totalLessons + " บท";
    }
    if (els.learnTotalXp) els.learnTotalXp.textContent = formatNumber(state.xp);
    if (els.learnOverallAccuracy) {
      els.learnOverallAccuracy.textContent = totals.answered
        ? Math.round((totals.correct / totals.answered) * 100) + "%"
        : "—";
    }
    if (els.learnDoneCount) els.learnDoneCount.textContent = formatNumber(totals.completed);
    if (els.learnWeakSection) els.learnWeakSection.hidden = weak.length === 0;
    if (els.learnWeakCopy) {
      els.learnWeakCopy.textContent = weak.length
        ? "มี " + formatNumber(weak.length) + " บทที่ควรกลับไปฝึกอีกครั้ง"
        : "คำถามที่ยังไม่แม่นจะมารวมไว้ตรงนี้";
    }
    renderLearningAchievements(totals);
    if (els.learnModules) {
      els.learnModules.innerHTML = modules.map((module) => {
        const items = learningModuleItems(module.id);
        const completed = items.filter((item) => learningLessonStats(module.id, item.id).completed).length;
        const percent = items.length ? Math.round((completed / items.length) * 100) : 0;
        const assessment = learningModuleProgress(module.id);
        const reviewRemaining = learningModuleReviewRemaining(module.id);
        const recentFail = assessment.lastScore !== null && assessment.lastScore < LEARNING_PASS_SCORE;
        const examStatus = reviewRemaining.length
          ? "ทบทวน " + reviewRemaining.length + " บทก่อนสอบซ้ำ"
          : recentFail
            ? (assessment.passed ? "เคยผ่าน · ล่าสุด " + assessment.lastScore + "/10" : "ล่าสุด " + assessment.lastScore + "/10 · ต้องได้ 7/10")
          : assessment.passed
            ? "แบบทดสอบผ่าน · " + (assessment.bestScore === null ? LEARNING_PASS_SCORE : assessment.bestScore) + "/10"
            : assessment.lastScore !== null
              ? "ล่าสุด " + assessment.lastScore + "/10 · ต้องได้ 7/10"
              : assessment.practiceCompleted
                ? "แบบฝึกครบ · พร้อมสอบ"
                : "เริ่มด้วยแบบฝึก 10 ข้อ";
        return (
          '<button class="learn-module-card learn-tone-' + escapeHtml(module.tone || "blue") +
          '" type="button" data-learn-module="' + escapeHtml(module.id) +
          '" aria-label="เปิดหมวด ' + escapeHtml(module.thai) + ', ' +
          formatNumber(items.length) + ' บทเรียน, ' + escapeHtml(examStatus) + '">' +
          '<span class="learn-module-card-top"><span class="learn-module-card-icon" aria-hidden="true"><svg class="icon"><use href="#i-' +
          escapeHtml(module.icon || "book") + '"></use></svg></span><span class="learn-module-card-count">' +
          formatNumber(items.length) + ' บท</span></span>' +
          '<span class="learn-module-card-title">' + escapeHtml(module.thai) + '</span>' +
          '<span class="learn-module-card-subtitle">' + escapeHtml(module.title) + '</span>' +
          '<span class="learn-module-card-progress"><span class="progress-track"><span class="progress-fill" style="transform:scaleX(' +
          (percent / 100).toFixed(2) + '"></span></span><small>' + completed + '/' + items.length + ' บทฝึกแล้ว</small>' +
          '<small class="learn-module-card-status">' + escapeHtml(examStatus) + '</small></span>' +
          '</button>'
        );
      }).join("");
    }
    updateHomeLearningEntry();
  }

  function learningItemTitle(moduleId, item) {
    if (moduleId === "vocabulary" || moduleId === "listening") {
      return item.wordData ? item.wordData.word : item.id;
    }
    if (moduleId === "tenses" && item.period && item.aspect) {
      return item.title || item.name || item.period + " " + item.aspect;
    }
    return item.title || item.name || item.id;
  }

  function learningItemSummary(moduleId, item) {
    if (moduleId === "vocabulary" || moduleId === "listening") {
      return item.wordData ? item.wordData.meaning : "";
    }
    return item.summary || item.explanation || item.prompt || "ฝึกแนวคิดและตัวอย่างในบทนี้";
  }

  function renderLearningModule(moduleId) {
    const module = learnModuleById(moduleId);
    if (!module) return;
    const allItems = learningAllItems(moduleId);
    const reviewRemaining = learningModuleReviewRemaining(moduleId);
    const items = reviewRemaining.length ? allItems : learningModuleItems(moduleId);
    const completed = allItems.filter((item) => learningLessonStats(moduleId, item.id).completed).length;
    const percent = allItems.length ? Math.round((completed / allItems.length) * 100) : 0;
    const assessment = learningModuleProgress(moduleId);
    const questionCount = buildLearningEntries(moduleId, null).length;
    const hasTenQuestions = questionCount === LEARNING_QUIZ_LENGTH;
    const examReady = learningModuleExamReady(moduleId) && hasTenQuestions;
    renderLearningHeader(module.thai, "ห้องเรียน • " + module.title);
    renderLearningLevels();
    if (els.learnModuleIcon) {
      els.learnModuleIcon.className = "learn-module-icon learn-tone-" + (module.tone || "blue");
    }
    if (els.learnModuleIconUse) els.learnModuleIconUse.setAttribute("href", "#i-" + (module.icon || "book"));
    if (els.learnModuleKicker) els.learnModuleKicker.textContent = module.title + " • " + allItems.length + " บทเรียน";
    if (els.learnModuleTitle) els.learnModuleTitle.textContent = module.thai;
    if (els.learnModuleDescription) els.learnModuleDescription.textContent = module.description;
    if (els.learnModuleProgressLabel) {
      els.learnModuleProgressLabel.textContent = completed + " จาก " + allItems.length + " บทเรียนฝึกแล้ว • แบบทดสอบ 10 ข้อ";
    }
    if (els.learnModuleProgressPercent) els.learnModuleProgressPercent.textContent = percent + "%";
    if (els.learnModuleProgress) els.learnModuleProgress.setAttribute("aria-valuenow", String(percent));
    if (els.learnModuleProgressFill) els.learnModuleProgressFill.style.transform = "scaleX(" + (percent / 100) + ")";
    const isGrammarModule = moduleId === "grammar";
    if (els.learnGrammarGame) els.learnGrammarGame.hidden = !isGrammarModule;
    if (els.learnModuleActions) els.learnModuleActions.hidden = isGrammarModule;
    if (els.learnModuleExamStatus) els.learnModuleExamStatus.hidden = isGrammarModule;
    if (isGrammarModule) renderLearningGrammarStages();
    if (els.learnModuleStart) els.learnModuleStart.disabled = !hasTenQuestions;
    if (els.learnModuleExamStart) {
      els.learnModuleExamStart.disabled = !examReady;
      const label = $("span", els.learnModuleExamStart);
      if (label) label.textContent = assessment.passed ? "ทำแบบทดสอบอีกครั้ง · 10 ข้อ" : "ทำแบบทดสอบ 10 ข้อ";
    }
    if (els.learnModuleExamStatus) {
      let status = hasTenQuestions
        ? "ทำแบบฝึกให้ครบ 10 ข้อก่อนเริ่มแบบทดสอบ • ผ่านเมื่อได้อย่างน้อย " + LEARNING_PASS_SCORE + "/10"
        : "หมวดนี้มีคำถามไม่ครบ 10 ข้อ จึงยังเริ่มแบบฝึกหรือแบบทดสอบไม่ได้";
      if (reviewRemaining.length) {
        status = "กลับไปอ่านบทที่ทำเครื่องหมายไว้ " + reviewRemaining.length + " บทก่อนสอบซ้ำ • หมวดอื่นยังเลือกได้อิสระ";
      } else if (
        assessment.practiceCompleted &&
        assessment.lastScore !== null &&
        assessment.lastScore < LEARNING_PASS_SCORE
      ) {
        status = "รอบล่าสุด " + assessment.lastScore + "/10 • ทบทวนครบแล้ว • สอบซ้ำได้" +
          (assessment.passed ? " • คะแนนดีที่สุด " + assessment.bestScore + "/10" : "");
      } else if (assessment.practiceCompleted && assessment.passed) {
        status = "ผ่านเกณฑ์ " + LEARNING_PASS_SCORE + "/10 แล้ว • คะแนนดีที่สุด " + assessment.bestScore + "/10 • ทำแบบทดสอบซ้ำได้";
      } else if (assessment.practiceCompleted && assessment.lastScore !== null) {
        status = "รอบล่าสุด " + assessment.lastScore + "/10 จาก " + assessment.attempts + " ครั้ง • ทบทวนบทที่พลาดก่อนสอบซ้ำ";
      } else if (assessment.practiceCompleted) {
        status = "แบบฝึกครบแล้ว • ผ่านแบบทดสอบเมื่อได้อย่างน้อย " + LEARNING_PASS_SCORE + "/10";
      }
      els.learnModuleExamStatus.textContent = status;
    }
    if (els.learnModuleItems) {
      els.learnModuleItems.innerHTML = items.length
        ? items.map((item) => {
          const stats = learningLessonStats(moduleId, item.id);
          const title = learningItemTitle(moduleId, item);
          const summary = learningItemSummary(moduleId, item);
          const needsReview = reviewRemaining.indexOf(item.id) !== -1;
          return (
            '<button class="learn-lesson-row' + (stats.completed ? " is-complete" : "") +
            (needsReview ? " needs-review" : "") + '" type="button" data-learn-lesson="' + escapeHtml(item.id) +
            '" aria-label="' + escapeHtml(title + (needsReview ? ", ทบทวนก่อนสอบซ้ำ" : "")) + '">' +
            '<span class="learn-lesson-row-main"><span class="learn-lesson-row-title">' + escapeHtml(title) +
            '</span><span class="learn-lesson-row-summary">' + escapeHtml(summary) + '</span></span>' +
            (needsReview ? '<span class="learn-lesson-review-flag">ทบทวน</span>' : "") +
            '<span class="learn-level-tag">' + escapeHtml(item.level || "A2") + '</span>' +
            '<span class="learn-lesson-row-state" aria-label="' + (stats.completed ? "ฝึกแล้ว" : "ยังไม่ได้ฝึก") + '">' +
            (stats.completed ? '<svg class="icon" aria-hidden="true"><use href="#i-check"></use></svg>' :
              '<svg class="icon" aria-hidden="true"><use href="#i-arrow-right"></use></svg>') + '</span></button>'
          );
        }).join("")
        : '<p class="learn-empty-state">ไม่มีบทเรียนในระดับนี้ เลือกทุกระดับหรือระดับอื่นเพื่อดูบทเรียน</p>';
    }
    if (els.learnVocabularyList) els.learnVocabularyList.hidden = true;
  }

  function learnWordActions(word) {
    return (
      '<div class="learn-word-actions">' +
      '<button class="secondary-button learn-mini-button" type="button" data-speak="' + escapeHtml(word.word) + '" aria-label="ฟังเสียง ' + escapeHtml(word.word) + '"><svg class="icon" aria-hidden="true"><use href="#i-volume-on"></use></svg><span>ฟังเสียง</span></button>' +
      favoriteToggleButtonHtml(word, { className: "secondary-button learn-mini-button", label: true }) +
      listAddButtonHtml(word, { className: "secondary-button learn-mini-button" }) +
      '</div>'
    );
  }

  function learnExampleHtml(example, translation, label) {
    if (!example && !translation) return "";
    return (
      '<div class="learn-example"><p class="learn-example-label">' +
      escapeHtml(label || "ตัวอย่าง") +
      '</p>' +
      (example ? '<p class="learn-example-en">' + escapeHtml(example) + "</p>" : "") +
      (translation ? '<p class="learn-example-th">' + escapeHtml(translation) + "</p>" : "") +
      "</div>"
    );
  }

  function renderLearningLesson(moduleId, lessonId) {
    const module = learnModuleById(moduleId);
    const item = learningAllItems(moduleId).find((candidate) => candidate.id === lessonId);
    if (!module || !item) {
      navigateLearning({ screen: "learn", view: "module", moduleId: moduleId });
      return;
    }
    markLearningLessonReviewed(moduleId, lessonId);
    const title = learningItemTitle(moduleId, item);
    renderLearningHeader(title, module.thai + " • " + (item.level || "A2"));
    const blocks = [];
    if (moduleId === "vocabulary" || moduleId === "listening") {
      const word = item.wordData || wordById.get(item.id);
      if (!word) {
        navigateLearning({ screen: "learn", view: "module", moduleId: moduleId });
        return;
      }
      blocks.push(
        '<section class="learn-lesson-word-card"><div class="learn-lesson-word-top"><span class="learn-level-tag">' +
        escapeHtml(word.level || "A2") + '</span><span class="learn-pos-tag">' + escapeHtml(item.pos || vocabularyPositionLabel(word.pos) || "คำศัพท์") +
        '</span></div><h2>' + escapeHtml(word.word) + '</h2>' +
        (word.phonetic ? '<p class="word-phonetic">' + escapeHtml(formatPhonetic(word.phonetic)) + '</p>' : "") +
        (item.thaiPronunciation ? '<p class="learn-thai-pronunciation">คำอ่านไทยโดยประมาณ: ' + escapeHtml(item.thaiPronunciation) + '</p>' : "") +
        '<p class="learn-lesson-meaning">' + escapeHtml(word.meaning) + '</p>' +
        learnExampleHtml(word.example, word.exampleTh) + learnWordActions(word) + '</section>'
      );
    } else {
      if (item.summary) blocks.push('<p class="learn-lesson-summary">' + escapeHtml(item.summary) + '</p>');
      if (item.explanation || item.grammar) {
        blocks.push('<section class="learn-lesson-explanation"><h3>อธิบาย</h3><p>' + escapeHtml(item.explanation || item.grammar) + '</p></section>');
      }
      if (item.structure) {
        blocks.push('<section class="learn-structure-card"><h3>โครงสร้าง</h3><p>' + escapeHtml(item.structure) + '</p></section>');
      }
      if (moduleId === "sentences" && Array.isArray(item.tokens)) {
        const order = Array.isArray(item.order) ? item.order : item.tokens.map((token, index) => index);
        const sentence = order.map((index) => item.tokens[index] ? item.tokens[index].text : "").join(" ");
        if (sentence) blocks.push(learnExampleHtml(sentence, item.translation || "", "ประโยคตัวอย่าง"));
      } else if (moduleId === "reading") {
        // Rendered in the passage block below.
      } else if (moduleId === "blanks") {
        if (item.prompt) {
          blocks.push(learnExampleHtml(item.prompt, item.translation || "", "โจทย์ฝึก"));
        } else if (item.translation) {
          blocks.push(learnExampleHtml("", item.translation, "คำแปล"));
        }
      } else if (moduleId === "translation") {
        if (item.prompt) {
          const directionLabel = item.direction === "th-en"
            ? "โจทย์ฝึก (ไทย → อังกฤษ)"
            : "โจทย์ฝึก (อังกฤษ → ไทย)";
          blocks.push(learnExampleHtml(item.prompt, "", directionLabel));
        }
      } else if (item.example || item.translation) {
        blocks.push(learnExampleHtml(item.example, item.translation));
      }
      if (item.passage) {
        blocks.push('<section class="learn-reading-passage"><h3>บทอ่าน</h3><p>' + escapeHtml(item.passage) + '</p><p class="learn-example-th">' + escapeHtml(item.translation || "") + '</p></section>');
      }
      if (item.error) {
        blocks.push('<section class="learn-error-card"><h3>จุดที่มักใช้ผิด</h3><p class="learn-error-wrong">' + escapeHtml(item.error.wrong) + '</p><p class="learn-error-correct">' + escapeHtml(item.error.correct) + '</p><p>' + escapeHtml(item.error.why) + '</p></section>');
      }
      if (Array.isArray(item.tokens)) {
        blocks.push('<section class="learn-role-card"><h3>หน้าที่ของส่วนประกอบ</h3><div class="learn-role-list">' + item.tokens.map((token) =>
          '<span><strong>' + escapeHtml(token.role) + '</strong>' + escapeHtml(token.label) + '</span>'
        ).join("") + '</div></section>');
      }
      if (Array.isArray(item.vocabulary) || Array.isArray(item.keyVocabulary)) {
        const vocabulary = item.vocabulary || item.keyVocabulary;
        blocks.push('<section class="learn-lesson-vocabulary"><h3>คำสำคัญ</h3><div>' + vocabulary.map((entry) =>
          '<span><strong>' + escapeHtml(entry.word) + '</strong><small>' + escapeHtml(entry.meaning || entry.pos || "") + '</small></span>'
        ).join("") + '</div></section>');
      }
      const linkedWord = item.exampleWordId ? wordById.get(item.exampleWordId) : null;
      if (linkedWord) blocks.push(learnWordActions(linkedWord));
    }
    const studyGuide = LEARN_DATA.studyGuides && LEARN_DATA.studyGuides[moduleId];
    if (Array.isArray(studyGuide) && studyGuide.length) {
      blocks.push(
        '<section class="learn-study-steps"><h3>วิธีฝึกทีละขั้น</h3><ol>' +
        studyGuide.map((step) => '<li>' + escapeHtml(step) + '</li>').join("") +
        '</ol></section>'
      );
    }
    const moduleNotes = LEARN_DATA.teachingNotes && LEARN_DATA.teachingNotes[moduleId];
    const teachingNote = moduleNotes && moduleNotes[item.id];
    if (teachingNote && Array.isArray(teachingNote.steps) && teachingNote.steps.length) {
      blocks.push(
        '<section class="learn-study-steps"><h3>ขั้นตอนสำหรับบทนี้</h3><ol>' +
        teachingNote.steps.map((step) => '<li>' + escapeHtml(step) + '</li>').join("") +
        '</ol></section>'
      );
    }
    if (teachingNote && Array.isArray(teachingNote.examples) && teachingNote.examples.length) {
      blocks.push(
        '<section class="learn-extra-examples"><h3>ตัวอย่างเพิ่มเติม</h3>' +
        teachingNote.examples.map((example) => learnExampleHtml(example.english, example.thai)).join("") +
        '</section>'
      );
    }
    if (els.learnLessonContent) {
      els.learnLessonContent.innerHTML =
        '<p class="learn-lesson-kicker">' + escapeHtml(module.title) + ' • ' + escapeHtml(item.level || "A2") + '</p>' +
        '<h2>' + escapeHtml(title) + '</h2>' + blocks.join("");
    }
    if (els.learnLessonStart) {
      els.learnLessonStart.disabled = learningQuestionsForItem(moduleId, item).length === 0;
    }
  }

  function vocabularyQuestionChoices(word) {
    const choices = [word.meaning];
    const candidates = shuffle(words.filter((candidate) => candidate.id !== word.id && candidate.meaning));
    candidates.forEach((candidate) => {
      if (choices.length >= 4) return;
      if (choices.indexOf(candidate.meaning) === -1) choices.push(candidate.meaning);
    });
    return shuffle(choices);
  }

  function learningQuestionsForItem(moduleId, item) {
    if (!item) return [];
    if (moduleId === "vocabulary" || moduleId === "listening") {
      const word = item.wordData || wordById.get(item.id);
      if (!word) return [];
      return [{
        type: "choice",
        prompt: moduleId === "listening"
          ? "ฟังคำศัพท์ภาษาอังกฤษ แล้วเลือกความหมายที่ถูกต้อง"
          : 'คำว่า “' + word.word + '” แปลว่าอะไร?',
        choices: vocabularyQuestionChoices(word),
        answer: word.meaning,
        level: word.level || "A2",
        explanation: "คำนี้แปลว่า “" + word.meaning + "”",
        translation: word.meaning,
        audioText: moduleId === "listening" ? word.word : "",
        vocabularyWord: word
      }];
    }
    if (moduleId === "sentences") {
      const tokens = Array.isArray(item.tokens) ? item.tokens : [];
      const order = Array.isArray(item.order) ? item.order : tokens.map((token, index) => index);
      const answer = order.map((index) => tokens[index] ? tokens[index].text : "").join(" ");
      return [{
        type: "order",
        prompt: "แตะส่วนของประโยคให้เรียงเป็นประโยคที่ถูกต้อง",
        tokens: tokens,
        order: order,
        answer: answer,
        level: item.level || "A2",
        explanation: item.explanation || "ตรวจลำดับประธาน กริยา กรรม และส่วนขยาย",
        translation: item.translation || ""
      }];
    }
    if (moduleId === "reading") {
      return (item.questions || []).map((question) => ({
        type: question.type || "choice",
        prompt: question.prompt,
        choices: question.choices || [],
        answer: question.answer,
        level: item.level || "A2",
        explanation: question.explanation || "กลับไปดูประโยคที่มีข้อมูลคำตอบในบทอ่าน",
        translation: item.translation || "",
        passage: item.passage || ""
      }));
    }
    if (moduleId === "blanks") {
      if (!item.prompt || !item.answer) return [];
      return [{
        type: item.type || "choice",
        prompt: item.prompt,
        choices: Array.isArray(item.choices) ? item.choices : [],
        answer: item.answer,
        level: item.level || "A2",
        explanation: item.grammar || item.explanation || "",
        translation: item.translation || "",
        keyVocabulary: Array.isArray(item.keyVocabulary) ? item.keyVocabulary : [],
        passage: ""
      }];
    }
    if (moduleId === "translation") {
      if (!item.prompt || !item.answer) return [];
      return [{
        type: "translation",
        prompt: item.prompt,
        choices: Array.isArray(item.choices) ? item.choices : [],
        answer: item.answer,
        level: item.level || "A2",
        explanation: item.explanation || "",
        translation: "",
        direction: item.direction || "",
        passage: ""
      }];
    }
    const question = item.question && typeof item.question === "object" ? item.question : {};
    const hasMatchPairs = Array.isArray(question.matchPairs) && question.matchPairs.length > 0;
    if (moduleId !== "grammar" && (!question.prompt || !question.answer)) return [];
    return [{
      type: question.type || (hasMatchPairs ? "match" : "choice"),
      prompt: typeof question.prompt === "string" ? question.prompt : "",
      choices: Array.isArray(question.choices) ? question.choices : [],
      matchPairs: Array.isArray(question.matchPairs) ? question.matchPairs : [],
      answer: question.answer === undefined || question.answer === null ? "" : question.answer,
      level: item.level || "A2",
      explanation: question.explanation || item.grammar || item.explanation || "",
      translation: question.translation || "",
      passage: ""
    }];
  }

  function validateLearningQuestion(question) {
    const supportedTypes = ["choice", "fill", "order", "match", "translation"];
    if (!question || typeof question !== "object") return "ไม่พบข้อมูลโจทย์";
    if (typeof question.type !== "string" || supportedTypes.indexOf(question.type) === -1) {
      return "รูปแบบโจทย์นี้ไม่รองรับ";
    }
    if (typeof question.prompt !== "string" || !question.prompt.trim()) {
      return "โจทย์ยังไม่มีข้อความคำถาม";
    }
    if (typeof question.answer !== "string" || !question.answer.trim()) {
      return "โจทย์ยังไม่มีเฉลยที่ถูกต้อง";
    }
    if (question.type === "choice" || question.type === "translation") {
      const choices = Array.isArray(question.choices) ? question.choices : [];
      const validChoices = choices.filter((choice) => typeof choice === "string" && choice.trim());
      if (validChoices.length < 2) return "ต้องมีตัวเลือกที่ใช้ได้อย่างน้อย 2 ข้อ";
      if (validChoices.length !== choices.length) return "ตัวเลือกมีข้อมูลไม่ครบ กรุณาแก้ไขโจทย์";
      if (!validChoices.some((choice) => normalizeLearnAnswer(choice) === normalizeLearnAnswer(question.answer))) {
        return "เฉลยไม่ตรงกับตัวเลือกที่มี";
      }
    }
    if (question.type === "order") {
      const tokens = Array.isArray(question.tokens) ? question.tokens : [];
      if (tokens.length < 2 || tokens.some((token) => !token || typeof token.text !== "string" || !token.text.trim())) {
        return "ประโยคยังไม่มีคำให้เรียงครบถ้วน";
      }
    }
    if (question.type === "match") {
      const pairs = Array.isArray(question.matchPairs) ? question.matchPairs : [];
      if (pairs.length < 2 || pairs.some((pair) => !pair || typeof pair.left !== "string" || !pair.left.trim() || typeof pair.right !== "string" || !pair.right.trim())) {
        return "การจับคู่ต้องมีอย่างน้อย 2 คู่ที่สมบูรณ์";
      }
      const uniqueAnswers = new Set(pairs.map((pair) => normalizeLearnAnswer(pair.right)));
      if (uniqueAnswers.size !== pairs.length) return "ตัวเลือกจับคู่ซ้ำกันจนแยกคำตอบไม่ได้";
    }
    return "";
  }

  function grammarMatchQuestion(entry) {
    const question = entry.question;
    if (question.type === "match" && Array.isArray(question.matchPairs) && question.matchPairs.length) {
      return Object.assign({}, question, { matchPairs: question.matchPairs.slice() });
    }
    const item = entry.item;
    const pairs = [];
    const addPair = (left, right) => {
      const cleanLeft = typeof left === "string" ? left.trim() : "";
      const cleanRight = typeof right === "string" ? right.trim() : "";
      if (!cleanLeft || !cleanRight || pairs.some((pair) => pair.right === cleanRight)) return;
      pairs.push({ left: cleanLeft, right: cleanRight });
    };
    addPair("โครงสร้าง", item.structure);
    addPair("หลักการใช้", item.explanation || item.summary || question.explanation);
    addPair("ตัวอย่าง", item.example);
    if (pairs.length < 2) addPair("ใจความสำคัญ", item.summary || question.prompt);
    return Object.assign({}, question, {
      type: "match",
      prompt: "จับคู่แนวคิดกับคำอธิบายจากบทเรียนเรื่อง “" + learningItemTitle("grammar", item) + "”",
      choices: [],
      matchPairs: pairs,
      answer: pairs.map((pair) => pair.left + " → " + pair.right).join("; ")
    });
  }

  function grammarChoiceQuestions(entry) {
    const question = entry.question;
    if (question.type === "match" && Array.isArray(question.matchPairs) && question.matchPairs.length) {
      const choices = Array.from(new Set(question.matchPairs.map((pair) => pair.right)));
      return question.matchPairs.map((pair) => ({
        moduleId: entry.moduleId,
        item: entry.item,
        question: Object.assign({}, question, {
          type: "choice",
          prompt: "คำอธิบายใดตรงกับ “" + pair.left + "”?",
          choices: choices,
          matchPairs: [],
          answer: pair.right
        })
      }));
    }
    return [{
      moduleId: entry.moduleId,
      item: entry.item,
      question: Object.assign({}, question, {
        type: "choice",
        choices: Array.isArray(question.choices) ? question.choices.slice() : [],
        matchPairs: []
      })
    }];
  }

  function grammarQuestionsForMode(entry, modeId) {
    const question = entry.question;
    if (modeId === "choice" || modeId === "timeAttack") {
      return grammarChoiceQuestions(entry);
    }
    if (modeId === "fill") {
      if (question.type === "match" && Array.isArray(question.matchPairs) && question.matchPairs.length) {
        return question.matchPairs.map((pair) => ({
          moduleId: entry.moduleId,
          item: entry.item,
          question: Object.assign({}, question, {
            type: "fill",
            prompt: "เติมคำอธิบายของ “" + pair.left + "”: ______",
            choices: [],
            matchPairs: [],
            answer: pair.right
          })
        }));
      }
      return [{
        moduleId: entry.moduleId,
        item: entry.item,
        question: Object.assign({}, question, { type: "fill", choices: [], matchPairs: [] })
      }];
    }
    if (modeId === "sentence") {
      const gapPattern = /_{2,}|…{2,}/;
      const sentence = question.type !== "match" && gapPattern.test(question.prompt) && question.answer
        ? question.prompt.replace(/_{2,}|…{2,}/g, question.answer)
        : entry.item.example || "";
      const tokens = sentence.trim() ? sentence.trim().split(/\s+/).map((text) => ({ text: text })) : [];
      return [{
        moduleId: entry.moduleId,
        item: entry.item,
        question: Object.assign({}, question, {
          type: "order",
          prompt: "เรียงคำให้เป็นประโยคที่ถูกต้อง",
          choices: [],
          matchPairs: [],
          tokens: tokens,
          order: tokens.map((token, index) => index),
          answer: sentence,
          translation: entry.item.translation || question.translation || ""
        })
      }];
    }
    if (modeId === "matching") {
      return [{ moduleId: entry.moduleId, item: entry.item, question: grammarMatchQuestion(entry) }];
    }
    if (modeId === "detective") {
      if (question.type === "match" && Array.isArray(question.matchPairs) && question.matchPairs.length) {
        return grammarChoiceQuestions(entry).map((choiceEntry) => Object.assign({}, choiceEntry, {
          question: Object.assign({}, choiceEntry.question, {
            prompt: "นักสืบ Grammar: คำอธิบายใดใช้กับ “" + choiceEntry.question.prompt.replace(/^คำอธิบายใดตรงกับ “|”\?$/g, "") + "” ได้ถูกต้อง?"
          })
        }));
      }
      if (entry.item.error && entry.item.error.wrong && entry.item.error.correct) {
        return [{
          moduleId: entry.moduleId,
          item: entry.item,
          question: Object.assign({}, question, {
            type: "choice",
            prompt: "แก้ข้อผิดพลาดทางไวยากรณ์ในประโยคนี้: “" + entry.item.error.wrong + "”",
            choices: [entry.item.error.correct, entry.item.error.wrong],
            matchPairs: [],
            answer: entry.item.error.correct,
            explanation: entry.item.error.why || question.explanation
          })
        }];
      }
      const gapPattern = /_{2,}|…{2,}/;
      if (gapPattern.test(question.prompt) && question.choices && question.choices.length) {
        const wrongOption = question.choices.find((choice) => normalizeLearnAnswer(choice) !== normalizeLearnAnswer(question.answer));
        if (wrongOption) {
          const wrongSentence = question.prompt.replace(/_{2,}|…{2,}/g, wrongOption);
          const correctSentence = question.prompt.replace(/_{2,}|…{2,}/g, question.answer);
          return [{
            moduleId: entry.moduleId,
            item: entry.item,
            question: Object.assign({}, question, {
              type: "choice",
              prompt: "แก้ข้อผิดพลาดทางไวยากรณ์ในประโยคนี้: “" + wrongSentence + "”",
              choices: [correctSentence, wrongSentence],
              matchPairs: [],
              answer: correctSentence
            })
          }];
        }
      }
      return grammarChoiceQuestions(entry);
    }
    return grammarChoiceQuestions(entry);
  }

  function buildGrammarGameEntries(level, modeId) {
    const mode = LEARNING_GAME_MODES[modeId] ? modeId : "choice";
    const entries = [];
    grammarStageItems(level).forEach((item) => {
      const questions = learningQuestionsForItem("grammar", item);
      const sourceQuestions = questions.length ? questions : [{
        type: "invalid",
        prompt: "",
        choices: [],
        matchPairs: [],
        answer: "",
        explanation: ""
      }];
      sourceQuestions.forEach((question) => {
        const entry = { moduleId: "grammar", item: item, question: question };
        if (validateLearningQuestion(question)) {
          entries.push(entry);
          return;
        }
        grammarQuestionsForMode(entry, mode).forEach((gameEntry) => entries.push(gameEntry));
      });
    });
    return shuffle(entries);
  }

  function buildLearningEntries(moduleId, lessonId) {
    if (!learnModuleById(moduleId)) return [];
    const items = lessonId
      ? learningAllItems(moduleId).filter((item) => item.id === lessonId)
      : learningAllItems(moduleId);
    const entries = [];
    items.forEach((item) => {
      learningQuestionsForItem(moduleId, item).forEach((question) => {
        entries.push({ moduleId: moduleId, item: item, question: question });
      });
    });
    if (lessonId || entries.length <= LEARNING_QUIZ_LENGTH) return entries;
    return shuffle(entries).slice(0, LEARNING_QUIZ_LENGTH);
  }

  function navigateLearning(route, options) {
    const opts = options || {};
    const target = normalizeLearningRoute(route);
    learnRoute = target;
    showScreen("learn", {
      history: opts.history || "push",
      route: target,
      direction: opts.direction || "forward",
      scroll: opts.scroll
    });
    renderLearningRoute({ focus: opts.focus });
  }

  function openLearning() {
    cancelSpeech();
    learnRoute = { screen: "learn", view: "hub" };
    showScreen("learn", { history: "push", route: learnRoute, direction: "forward" });
    renderLearningRoute({ focus: true });
  }

  function learnParentRoute() {
    if (learnRoute.view === "lesson") {
      return { screen: "learn", view: "module", moduleId: learnRoute.moduleId };
    }
    if (learnRoute.view === "practice") {
      if (learnRoute.moduleId === "review") return { screen: "learn", view: "hub" };
      return learnRoute.lessonId
        ? { screen: "learn", view: "lesson", moduleId: learnRoute.moduleId, lessonId: learnRoute.lessonId }
        : { screen: "learn", view: "module", moduleId: learnRoute.moduleId };
    }
    if (learnRoute.view === "result") {
      return learnRoute.moduleId === "review"
        ? { screen: "learn", view: "hub" }
        : { screen: "learn", view: "module", moduleId: learnRoute.moduleId };
    }
    if (learnRoute.view === "module") return { screen: "learn", view: "hub" };
    return { screen: "home" };
  }

  function routeMatchesLearningRoute(entry, route) {
    if (!entry || entry.screen !== "learn") return false;
    const candidate = normalizeLearningRoute(entry);
    return candidate.view === route.view && candidate.moduleId === route.moduleId &&
      candidate.lessonId === route.lessonId;
  }

  function goBackInLearning() {
    stopLearningQuestionTimer();
    const target = learnParentRoute();
    if (target.screen === "home") {
      if (goBackTo((entry) => entry.screen === "home")) return;
      goHome();
      return;
    }
    if (goBackTo((entry) => routeMatchesLearningRoute(entry, target))) return;
    navigateLearning(target, { direction: "back", focus: true });
  }

  function setLearningLevel(levelId) {
    if (LEVEL_IDS.indexOf(levelId) === -1 || state.learningLevel === levelId) return;
    state.learningLevel = levelId;
    saveState();
    Sound.click();
    if (learnRoute.view === "lesson") {
      const moduleItems = learningModuleItems(learnRoute.moduleId);
      if (!moduleItems.some((item) => item.id === learnRoute.lessonId)) {
        learnRoute = { screen: "learn", view: "module", moduleId: learnRoute.moduleId };
      }
    }
    renderLearningRoute();
  }

  function renderLearningRoute(options) {
    const opts = options || {};
    learnRoute = normalizeLearningRoute(learnRoute);
    const view = learnRoute.view;
    if (view === "practice" && (!learnSession || learnSession.moduleId !== learnRoute.moduleId)) {
      learnRoute = learnRoute.moduleId === "review"
        ? { screen: "learn", view: "hub" }
        : { screen: "learn", view: "module", moduleId: learnRoute.moduleId };
    }
    if (view === "result" && (!learnSession || !learnSession.finished || learnSession.moduleId !== learnRoute.moduleId)) {
      learnRoute = learnRoute.moduleId === "review"
        ? { screen: "learn", view: "hub" }
        : { screen: "learn", view: "module", moduleId: learnRoute.moduleId };
    }
    if (learnRoute.view !== "practice") stopLearningQuestionTimer();
    if (els.learnHub) els.learnHub.hidden = learnRoute.view !== "hub";
    if (els.learnModulePanel) els.learnModulePanel.hidden = learnRoute.view !== "module";
    if (els.learnLessonPanel) els.learnLessonPanel.hidden = learnRoute.view !== "lesson";
    if (els.learnPracticePanel) els.learnPracticePanel.hidden = learnRoute.view !== "practice";
    if (els.learnResultPanel) els.learnResultPanel.hidden = learnRoute.view !== "result";
    if (els.learnLevelBar) els.learnLevelBar.hidden = learnRoute.view !== "hub" && learnRoute.view !== "module";
    if (learnRoute.view === "hub") renderLearningHub();
    else if (learnRoute.view === "module") renderLearningModule(learnRoute.moduleId);
    else if (learnRoute.view === "lesson") renderLearningLesson(learnRoute.moduleId, learnRoute.lessonId);
    else if (learnRoute.view === "practice") renderLearningQuestion();
    else if (learnRoute.view === "result") renderLearningResult();
    if (opts.focus && els.learnPageTitle) focusElementSoon(els.learnPageTitle);
  }

  function syncLearnAnswerModeUi() {
    if (!els.learnAnswerMode) return;
    $$("[data-learn-answer-mode]", els.learnAnswerMode).forEach((button) => {
      const selected = button.dataset.learnAnswerMode === learnAnswerMode;
      button.classList.toggle("is-selected", selected);
      button.setAttribute("aria-pressed", String(selected));
    });
  }

  function setLearnAnswerMode(mode) {
    if (mode !== "typed" && mode !== "choice") return;
    learnAnswerMode = mode;
    syncLearnAnswerModeUi();
    if (els.learnOptions) els.learnOptions.hidden = mode !== "choice";
    if (els.learnTypedAnswer) els.learnTypedAnswer.hidden = mode !== "typed";
    if (els.learnSubmit) {
      els.learnSubmit.hidden = mode !== "typed";
      els.learnSubmit.disabled = mode !== "typed";
    }
    if (mode === "typed" && els.learnAnswerInput) focusElementSoon(els.learnAnswerInput);
  }

  function renderLearnOrder() {
    if (!learnSession || !els.learnOrderBuilt || !els.learnOrderPool) return;
    const entry = learnSession.entries[learnSession.index];
    const tokens = entry && entry.question.type === "order" && Array.isArray(entry.question.tokens)
      ? entry.question.tokens
      : [];
    const used = learnSession.orderTokens || [];
    els.learnOrderBuilt.innerHTML = used.length
      ? used.map((tokenIndex, builtIndex) => {
        const token = tokens[tokenIndex];
        return '<button class="learn-order-token is-built" type="button" data-learn-order-remove="' + builtIndex + '">' + escapeHtml(token ? token.text : "") + '</button>';
      }).join("")
      : '<span class="learn-order-placeholder">แตะส่วนประโยคด้านล่างเพื่อเริ่มเรียง</span>';
    const available = learnSession.orderPool || [];
    els.learnOrderPool.innerHTML = available.map((tokenIndex) => {
      const token = tokens[tokenIndex];
      return '<button class="learn-order-token" type="button" data-learn-order-add="' + tokenIndex + '">' + escapeHtml(token ? token.text : "") + '</button>';
    }).join("");
    if (els.learnSubmit) els.learnSubmit.disabled = used.length !== tokens.length;
  }

  function learningMatchAnswer(question, answers) {
    if (!question || question.type !== "match") return "";
    const pairs = Array.isArray(question.matchPairs) ? question.matchPairs : [];
    return pairs.map((pair, index) => pair.left + " → " + (answers[index] || "")).join("; ");
  }

  function learningMatchComplete(question, answers) {
    if (!question || question.type !== "match") return false;
    const pairs = Array.isArray(question.matchPairs) ? question.matchPairs : [];
    const selections = answers && typeof answers === "object" ? answers : {};
    return pairs.length > 0 && pairs.every((pair, index) =>
      typeof selections[index] === "string" && selections[index].length > 0
    );
  }

  function renderLearnMatch() {
    if (!learnSession || !els.learnMatchList) return;
    const entry = learnSession.entries[learnSession.index];
    const pairs = entry && entry.question.type === "match" && Array.isArray(entry.question.matchPairs)
      ? entry.question.matchPairs
      : [];
    const options = shuffle(pairs.map((pair) => pair.right));
    learnSession.matchAnswers = {};
    if (els.learnMatchLabel) els.learnMatchLabel.textContent = "เลือกคำตอบที่สัมพันธ์กับแต่ละคำ";
    els.learnMatchList.innerHTML = pairs.map((pair, index) =>
      '<label class="learn-match-row"><span class="learn-match-label">' + escapeHtml(pair.left) + '</span>' +
      '<select class="learn-match-select" data-learn-match="' + index + '" aria-label="จับคู่ ' + escapeHtml(pair.left) + '">' +
      '<option value="">เลือกคำตอบ</option>' + options.map((option) =>
        '<option value="' + escapeHtml(option) + '">' + escapeHtml(option) + '</option>'
      ).join("") + '</select></label>'
    ).join("");
    if (els.learnSubmit) els.learnSubmit.disabled = true;
  }

  function stopLearningQuestionTimer() {
    if (learningQuestionTimerId !== null) {
      window.clearInterval(learningQuestionTimerId);
      learningQuestionTimerId = null;
    }
  }

  function updateLearningGameHud() {
    if (!learnSession) return;
    const inGame = Boolean(learnSession.gameMode);
    const lives = Math.max(0, Math.min(LEARNING_GAME_LIVES, learnSession.lives || 0));
    if (els.learnGameStatus) els.learnGameStatus.hidden = !inGame;
    if (els.learnGameScore) els.learnGameScore.textContent = formatNumber(learnSession.score || 0);
    if (els.learnGameCombo) els.learnGameCombo.hidden = !inGame;
    if (els.learnGameComboCount) els.learnGameComboCount.textContent = "x" + (learnSession.combo || 0);
    if (els.learnGameHearts) {
      els.learnGameHearts.setAttribute("aria-label", "เหลือ " + lives + " จาก " + LEARNING_GAME_LIVES + " โอกาส");
      els.learnGameHearts.innerHTML = Array.from({ length: LEARNING_GAME_LIVES }, (_, index) =>
        '<span class="learn-game-heart' + (index < lives ? " is-active" : " is-empty") + '" aria-hidden="true">♥</span>'
      ).join("");
    }
  }

  function updateLearningTimeAttack(remainingMs) {
    const totalMs = LEARNING_TIME_ATTACK_SECONDS * 1000;
    const remaining = Math.max(0, Math.min(totalMs, remainingMs));
    const seconds = Math.ceil(remaining / 1000);
    if (els.learnTimeAttackValue) els.learnTimeAttackValue.textContent = seconds + " วิ";
    if (els.learnTimeAttackTrack) els.learnTimeAttackTrack.setAttribute("aria-valuenow", String(seconds));
    if (els.learnTimeAttackFill) els.learnTimeAttackFill.style.transform = "scaleX(" + (remaining / totalMs).toFixed(3) + ")";
  }

  function startLearningTimeAttack(entry) {
    stopLearningQuestionTimer();
    const deadline = Date.now() + LEARNING_TIME_ATTACK_SECONDS * 1000;
    const tick = () => {
      if (!learnSession || learnSession.finished || learnSession.entries[learnSession.index] !== entry || learnSession.answered) {
        stopLearningQuestionTimer();
        return;
      }
      const remaining = Math.max(0, deadline - Date.now());
      updateLearningTimeAttack(remaining);
      if (remaining <= 0) {
        stopLearningQuestionTimer();
        submitLearningAnswer("หมดเวลา");
      }
    };
    tick();
    if (learnSession && !learnSession.answered) {
      learningQuestionTimerId = window.setInterval(tick, 150);
    }
  }

  function renderLearningQuestion() {
    if (!learnSession || !els.learnQuestionTitle) return;
    stopLearningQuestionTimer();
    const entry = learnSession.entries[learnSession.index];
    if (!entry) return;
    const question = entry.question && typeof entry.question === "object" ? entry.question : {};
    const validationError = validateLearningQuestion(question);
    const isOrder = question.type === "order";
    const isMatch = question.type === "match";
    const isFill = question.type === "fill";
    const needsTypedAnswer = isFill || learnAnswerMode === "typed";
    learnSession.invalid = Boolean(validationError);
    learnSession.answered = Boolean(validationError);
    learnSession.currentChoices = shuffle(Array.isArray(question.choices) ? question.choices.slice() : []);
    learnSession.orderTokens = [];
    learnSession.orderPool = Array.isArray(question.tokens)
      ? shuffle(question.tokens.map((token, index) => index))
      : [];
    learnSession.matchAnswers = {};
    updateLearningGameHud();
    if (els.learnTimeAttack) {
      els.learnTimeAttack.hidden = learnSession.gameMode !== "timeAttack" || Boolean(validationError);
    }
    const module = learnModuleById(entry.moduleId);
    const questionCount = learnSession.entries.length;
    const currentQuestion = learnSession.index + 1;
    const progress = Math.round((currentQuestion / questionCount) * 100);
    if (els.learnQuestionCount) els.learnQuestionCount.textContent = "ข้อ " + currentQuestion + " จาก " + questionCount;
    if (els.learnQuestionLevel) els.learnQuestionLevel.textContent = question.level || entry.item.level || "A2";
    if (els.learnQuestionProgress) {
      els.learnQuestionProgress.setAttribute("aria-valuemax", String(questionCount));
      els.learnQuestionProgress.setAttribute("aria-valuenow", String(currentQuestion));
    }
    if (els.learnQuestionProgressFill) els.learnQuestionProgressFill.style.transform = "scaleX(" + (progress / 100) + ")";
    if (els.learnQuestionKicker) {
      els.learnQuestionKicker.textContent = (module ? module.thai : "ทบทวน") + " • " + learningItemTitle(entry.moduleId, entry.item);
    }
    els.learnQuestionTitle.textContent = validationError
      ? "โจทย์นี้ยังไม่พร้อมให้เล่น"
      : question.prompt || "เลือกคำตอบที่ถูกต้อง";
    if (els.learnQuestionHint) {
      els.learnQuestionHint.textContent = isOrder
        ? "แตะวลีตามลำดับ แล้วตรวจคำตอบ"
        : isMatch
          ? "เลือกความหมายให้ตรงกับแต่ละคำ แล้วตรวจคำตอบ"
          : isFill
            ? "เติมคำในช่องว่าง แล้วตรวจคำตอบ"
            : question.audioText
              ? "ฟังเสียงแล้วเลือกความหมายภาษาไทย"
              : question.passage
                ? "อ่านบทความ แล้วเลือกคำตอบจากข้อมูลในเรื่อง"
                : question.type === "translation"
                  ? "แปลประโยคตามความหมาย แล้วเลือกคำตอบที่ถูกต้อง"
                  : "เลือกคำตอบหรือเปลี่ยนเป็นพิมพ์คำตอบได้";
      els.learnQuestionHint.hidden = Boolean(validationError);
    }
    if (els.learnQuestionError) els.learnQuestionError.hidden = !validationError;
    if (validationError) {
      if (els.learnQuestionErrorCopy) els.learnQuestionErrorCopy.textContent = validationError;
      if (els.learnListenRow) els.learnListenRow.hidden = true;
      if (els.learnAnswerMode) els.learnAnswerMode.hidden = true;
      if (els.learnOptions) {
        els.learnOptions.hidden = true;
        els.learnOptions.innerHTML = "";
      }
      if (els.learnTypedAnswer) els.learnTypedAnswer.hidden = true;
      if (els.learnOrderAnswer) els.learnOrderAnswer.hidden = true;
      if (els.learnMatchAnswer) els.learnMatchAnswer.hidden = true;
      if (els.learnSubmit) els.learnSubmit.hidden = true;
      if (els.learnFeedback) els.learnFeedback.hidden = true;
      if (els.learnMatchList) els.learnMatchList.innerHTML = "";
      if (els.learnOrderBuilt) els.learnOrderBuilt.innerHTML = "";
      if (els.learnOrderPool) els.learnOrderPool.innerHTML = "";
      return;
    }
    if (els.learnListenRow) els.learnListenRow.hidden = !question.audioText;
    const passage = $(".learn-reading-passage", els.learnPracticePanel);
    let passageNode = passage;
    if (!passageNode && els.learnQuestionTitle) {
      passageNode = document.createElement("div");
      passageNode.className = "learn-reading-passage learn-practice-passage";
      els.learnQuestionTitle.parentNode.insertBefore(passageNode, els.learnQuestionTitle);
    }
    if (passageNode) {
      passageNode.hidden = !question.passage;
      passageNode.innerHTML = question.passage
        ? '<h3>บทอ่าน</h3><p class="learn-passage-en">' + escapeHtml(question.passage) + '</p>' +
          (question.translation ? '<p class="learn-passage-th">' + escapeHtml(question.translation) + '</p>' : "")
        : "";
    }
    if (els.learnAnswerMode) els.learnAnswerMode.hidden = isOrder || isMatch || isFill || Boolean(learnSession.gameMode);
    syncLearnAnswerModeUi();
    if (els.learnOptions) els.learnOptions.hidden = isOrder || isMatch || isFill || learnAnswerMode !== "choice";
    if (els.learnTypedAnswer) els.learnTypedAnswer.hidden = isOrder || isMatch || !needsTypedAnswer;
    if (els.learnOrderAnswer) els.learnOrderAnswer.hidden = !isOrder;
    if (els.learnMatchAnswer) els.learnMatchAnswer.hidden = !isMatch;
    if (els.learnSubmit) {
      els.learnSubmit.hidden = !(isOrder || isMatch || isFill || learnAnswerMode === "typed");
      els.learnSubmit.disabled = isOrder || isMatch;
      els.learnSubmit.textContent = isOrder ? "ตรวจลำดับประโยค" : isMatch ? "ตรวจการจับคู่" : isFill ? "ตรวจคำตอบ" : "ตรวจคำตอบ";
    }
    if (els.learnAnswerInput) {
      els.learnAnswerInput.value = "";
      els.learnAnswerInput.removeAttribute("aria-invalid");
    }
    if (els.learnFeedback) els.learnFeedback.hidden = true;
    if (els.learnOptions) {
      els.learnOptions.innerHTML = learnSession.currentChoices.map((choice, index) =>
        '<button class="learn-option-button" type="button" data-learn-choice="' + index + '">' +
        '<span class="learn-option-marker" aria-hidden="true">' + String.fromCharCode(65 + index) + '</span>' +
        '<span>' + escapeHtml(choice) + '</span></button>'
      ).join("");
    }
    if (els.learnMatchList && !isMatch) els.learnMatchList.innerHTML = "";
    if (isOrder) renderLearnOrder();
    if (isMatch) renderLearnMatch();
    if (question.audioText) {
      window.setTimeout(() => {
        if (learnSession && !learnSession.answered && learnSession.entries[learnSession.index] === entry) {
          speak(question.audioText);
        }
      }, 180);
    }
    if (learnSession.gameMode === "timeAttack") {
      updateLearningTimeAttack(LEARNING_TIME_ATTACK_SECONDS * 1000);
      startLearningTimeAttack(entry);
    }
  }

  function normalizeLearnAnswer(value) {
    return String(value || "")
      .normalize("NFC")
      .toLocaleLowerCase()
      .replace(/[.!?,;:]+$/g, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  function recordLearningAnswer(entry, correct) {
    const key = learningProgressKey(entry.moduleId, entry.item.id);
    learnSession.entryResults[learnSession.index] = correct;
    if (!state.learningProgress || typeof state.learningProgress !== "object") {
      state.learningProgress = { lessons: {}, modules: {}, achievements: [] };
    }
    if (!state.learningProgress.lessons || typeof state.learningProgress.lessons !== "object") {
      state.learningProgress.lessons = {};
    }
    const stats = state.learningProgress.lessons[key] || {
      attempts: 0,
      answered: 0,
      correct: 0,
      completed: false,
      lastCorrect: null
    };
    stats.attempts += 1;
    stats.answered += 1;
    if (correct) stats.correct += 1;
    stats.lastCorrect = correct;
    state.learningProgress.lessons[key] = stats;
    state.totalAnswered += 1;
    if (correct) state.totalCorrect += 1;
    if (entry.question.vocabularyWord) {
      const word = entry.question.vocabularyWord;
      adjustMastery(word.id, correct ? 1 : -1);
      if (!correct) addMissedWord(word.id);
    }
    if (correct) {
      learnSession.correct += 1;
      learnSession.xpEarned += 10;
      awardXp(10);
      Sound.correct();
    } else {
      learnSession.missed.push(entry);
      Sound.wrong();
    }
    if (learnSession.gameMode) {
      if (correct) {
        learnSession.combo += 1;
        learnSession.maxCombo = Math.max(learnSession.maxCombo, learnSession.combo);
        learnSession.score += 100 + Math.max(0, learnSession.combo - 1) * 25;
      } else {
        learnSession.combo = 0;
        learnSession.lives = Math.max(0, learnSession.lives - 1);
        if (learnSession.lives === 0) learnSession.gameOver = true;
      }
      updateLearningGameHud();
    }
    if (els.learnXpValue) {
      els.learnXpValue.textContent = formatNumber(state.xp) + " XP";
    }
    saveState();
  }

  function renderLearnFeedback(entry, correct, answerText) {
    const question = entry.question;
    if (els.learnFeedbackMark) {
      els.learnFeedbackMark.classList.toggle("is-correct", correct);
      els.learnFeedbackMark.classList.toggle("is-wrong", !correct);
    }
    if (els.learnFeedbackIcon) els.learnFeedbackIcon.setAttribute("href", correct ? "#i-check" : "#i-x");
    if (els.learnFeedbackTitle) els.learnFeedbackTitle.textContent = correct ? "ถูกต้อง เก่งมาก!" : "ยังไม่ใช่คำตอบนี้";
    if (els.learnFeedbackAnswer) {
      els.learnFeedbackAnswer.textContent = correct
        ? "คำตอบ: " + question.answer
        : "คำตอบที่ถูกคือ “" + question.answer + "”";
    }
    if (els.learnFeedbackTranslation) els.learnFeedbackTranslation.hidden = !question.translation;
    if (els.learnTranslationText) els.learnTranslationText.textContent = question.translation || "";
    if (els.learnFeedbackExplanation) {
      els.learnFeedbackExplanation.textContent = question.explanation || "ลองสังเกตโครงสร้างและคำสำคัญในโจทย์อีกครั้ง";
    }
    if (els.learnFeedbackVocabulary) {
      const word = question.vocabularyWord;
      const keyVocabulary = Array.isArray(question.keyVocabulary)
        ? question.keyVocabulary
        : [];
      const hasVocabulary = Boolean(word) || keyVocabulary.length > 0;
      els.learnFeedbackVocabulary.hidden = !hasVocabulary;
      let vocabularyHtml = "";
      if (word) {
        vocabularyHtml +=
          '<div class="learn-feedback-word"><div><strong>' + escapeHtml(word.word) + '</strong>' +
          (word.phonetic ? '<span class="word-phonetic">' + escapeHtml(formatPhonetic(word.phonetic)) + '</span>' : "") +
          '<p>' + escapeHtml(word.meaning) + '</p></div>' + learnWordActions(word) +
          learnExampleHtml(word.example, word.exampleTh) + '</div>';
      }
      if (keyVocabulary.length) {
        vocabularyHtml +=
          '<div class="learn-feedback-keyvocab"><strong>คำสำคัญ</strong><div>' +
          keyVocabulary.map((entry) =>
            '<span><strong>' + escapeHtml(entry.word || "") + '</strong><small>' +
            escapeHtml(entry.pos || "") + (entry.meaning ? ' • ' + escapeHtml(entry.meaning) : "") +
            "</small></span>"
          ).join("") +
          "</div></div>";
      }
      els.learnFeedbackVocabulary.innerHTML = vocabularyHtml;
    }
    if (els.learnNext) {
      const lastQuestion = learnSession.index >= learnSession.entries.length - 1;
      const gameFinished = Boolean(learnSession.gameMode && learnSession.gameOver);
      const label = gameFinished
        ? "ดูผลเกม"
        : lastQuestion
          ? learnSession.gameMode
            ? "ดูผลเกม"
            : learnSession.mode === "exam" ? "ดูผลแบบทดสอบ" : "ดูผลการฝึก"
          : "ข้อต่อไป";
      const span = $("span", els.learnNext);
      if (span) span.textContent = label;
    }
    if (els.learnFeedback) els.learnFeedback.hidden = false;
    if (els.learnAnswerMode) els.learnAnswerMode.hidden = true;
    if (els.learnOptions) {
      $$(".learn-option-button", els.learnOptions).forEach((button) => {
        button.disabled = true;
        const index = Number(button.dataset.learnChoice);
        const choice = learnSession.currentChoices[index];
        if (normalizeLearnAnswer(choice) === normalizeLearnAnswer(question.answer)) {
          button.classList.add("is-correct");
        } else if (normalizeLearnAnswer(choice) === normalizeLearnAnswer(answerText)) {
          button.classList.add("is-wrong");
        }
      });
    }
    if (els.learnMatchList && question.type === "match") {
      $$(".learn-match-select", els.learnMatchList).forEach((select) => {
        select.disabled = true;
        const index = Number(select.dataset.learnMatch);
        const pair = Array.isArray(question.matchPairs) ? question.matchPairs[index] : null;
        select.classList.toggle("is-correct", Boolean(pair && select.value === pair.right));
        select.classList.toggle("is-wrong", Boolean(pair && select.value !== pair.right));
      });
    }
    if (els.learnSubmit) els.learnSubmit.disabled = true;
    syncFavoriteButtons();
    if (correct) burstConfetti(12);
    window.setTimeout(() => {
      if (activeScreen !== "learn" || !learnSession || !learnSession.answered) return;
      if (els.learnFeedback) {
        els.learnFeedback.focus({ preventScroll: true });
        els.learnFeedback.scrollIntoView({
          behavior: reducedMotion ? "auto" : "smooth",
          block: "nearest"
        });
      }
    }, 70);
  }

  function submitLearningAnswer(answerText) {
    if (!learnSession || learnSession.answered || learnSession.invalid) return;
    const entry = learnSession.entries[learnSession.index];
    if (!entry) return;
    const question = entry.question;
    const validationError = validateLearningQuestion(question);
    if (validationError) return;
    const isMatch = question.type === "match";
    const matchAnswers = learnSession.matchAnswers || {};
    if (isMatch && !learningMatchComplete(question, matchAnswers)) return;
    const answer = isMatch
      ? learningMatchAnswer(question, matchAnswers)
      : answerText !== undefined ? answerText : "";
    if (!String(answer).trim()) {
      if (els.learnAnswerInput) {
        els.learnAnswerInput.setAttribute("aria-invalid", "true");
        els.learnAnswerInput.focus();
      }
      return;
    }
    stopLearningQuestionTimer();
    learnSession.answered = true;
    const correct = isMatch
      ? question.matchPairs.every((pair, index) => normalizeLearnAnswer(matchAnswers[index]) === normalizeLearnAnswer(pair.right))
      : normalizeLearnAnswer(answer) === normalizeLearnAnswer(question.answer);
    recordLearningAnswer(entry, correct);
    renderLearnFeedback(entry, correct, answer);
  }

  function checkLearningAchievements() {
    if (!state.learningProgress || !Array.isArray(state.learningProgress.achievements)) {
      state.learningProgress = { lessons: {}, modules: {}, achievements: [] };
    }
    const totals = learningAllStats();
    const accuracy = totals.answered ? totals.correct / totals.answered : 0;
    const requirements = {
      "learn-first": totals.completed >= 1,
      "learn-ten": totals.completed >= 10,
      "learn-accurate": totals.answered >= 10 && accuracy >= 0.8
    };
    const newlyEarned = [];
    (LEARN_DATA.achievements || []).forEach((achievement) => {
      if (requirements[achievement.id] && state.learningProgress.achievements.indexOf(achievement.id) === -1) {
        state.learningProgress.achievements.push(achievement.id);
        newlyEarned.push(achievement);
      }
    });
    saveState();
    if (newlyEarned.length) {
      burstConfetti(30);
      showToast("ปลดล็อกเหรียญการเรียน: " + newlyEarned.map((item) => item.title).join(" • "));
    }
    return newlyEarned;
  }

  function finishLearningSession() {
    if (!learnSession || learnSession.finished) return;
    learnSession.finished = true;
    if (!state.learningProgress || typeof state.learningProgress !== "object") {
      state.learningProgress = { lessons: {}, modules: {}, achievements: [] };
    }
    if (!state.learningProgress.lessons || typeof state.learningProgress.lessons !== "object") {
      state.learningProgress.lessons = {};
    }
    stopLearningQuestionTimer();
    const itemResults = new Map();
    learnSession.entries.forEach((entry, index) => {
      const key = learningProgressKey(entry.moduleId, entry.item.id);
      let result = itemResults.get(key);
      if (!result) {
        result = { planned: 0, answered: 0, allCorrect: true };
        itemResults.set(key, result);
      }
      result.planned += 1;
      if (typeof learnSession.entryResults[index] === "boolean") {
        result.answered += 1;
        if (!learnSession.entryResults[index]) result.allCorrect = false;
      }
    });
    itemResults.forEach((result, key) => {
      if (result.answered !== result.planned) return;
      const stats = state.learningProgress.lessons[key] || {
        attempts: 0,
        answered: 0,
        correct: 0,
        completed: false,
        lastCorrect: null
      };
      stats.completed = true;
      stats.lastCorrect = result.allCorrect;
      state.learningProgress.lessons[key] = stats;
    });
    if (learnSession.moduleId !== "review") {
      const progress = ensureLearningModuleProgress(learnSession.moduleId);
      if (learnSession.mode === "practice" && !learnSession.lessonId) {
        progress.practiceCompleted = true;
      }
      if (learnSession.mode === "exam") {
        const score = learnSession.correct;
        progress.attempts = Math.max(0, Math.floor(toNumber(progress.attempts))) + 1;
        progress.lastScore = score;
        progress.bestScore = progress.bestScore === null
          ? score
          : Math.max(progress.bestScore, score);
        progress.passed = progress.passed || (score >= LEARNING_PASS_SCORE && learnSession.entries.length === LEARNING_QUIZ_LENGTH);
        if (progress.passed) {
          progress.reviewNeededIds = [];
          progress.reviewedAfterFail = [];
        } else {
          progress.reviewNeededIds = Array.from(new Set(learnSession.missed.map((entry) => entry.item.id)));
          progress.reviewedAfterFail = [];
        }
      }
    }
    const reviewedWords = new Set();
    learnSession.entries.forEach((entry) => {
      if (entry.question.vocabularyWord) reviewedWords.add(entry.question.vocabularyWord.id);
    });
    const history = dailyHistoryEntry(todayKey());
    history.sessions += 1;
    history.words += reviewedWords.size;
    saveState();
    checkLearningAchievements();
    learnLastSession = {
      moduleId: learnSession.moduleId,
      lessonId: learnSession.lessonId,
      mode: learnSession.mode,
      gameMode: learnSession.gameMode || null,
      grammarStage: learnSession.grammarStage || null,
      entries: learnSession.entries.slice()
    };
    const route = {
      screen: "learn",
      view: "result",
      moduleId: learnSession.moduleId,
      lessonId: learnSession.lessonId || null
    };
    learnRoute = normalizeLearningRoute(route);
    showScreen("learn", { history: "push", route: learnRoute, direction: "forward" });
    renderLearningRoute({ focus: true });
    if (checkGoalCelebration()) {
      burstConfetti(24);
      showToast("ครบเป้าหมาย " + formatNumber(dailyGoalXp()) + " XP วันนี้แล้ว!");
    }
  }

  function startLearningSession(moduleId, lessonId, options) {
    const opts = options || {};
    const mode = opts.mode || (lessonId ? "lesson" : "practice");
    const gameMode = mode === "game" && LEARNING_GAME_MODES[opts.gameMode] ? opts.gameMode : null;
    const entries = Array.isArray(opts.entries)
      ? opts.entries.slice()
      : buildLearningEntries(moduleId, lessonId);
    if (mode === "game" && !gameMode) {
      showToast("เลือกรูปแบบเกมก่อนเริ่มเล่น");
      return;
    }
    if (!entries.length) {
      showToast("ยังไม่มีบทเรียนให้ฝึกในระดับที่เลือก");
      return;
    }
    if (mode === "exam" && (!learningModuleExamReady(moduleId) || entries.length !== LEARNING_QUIZ_LENGTH)) {
      showToast("ทำแบบฝึกให้ครบและทบทวนบทที่พลาดก่อนเริ่มสอบซ้ำ");
      return;
    }
    if (mode === "practice" && moduleId !== "review" && !lessonId && entries.length !== LEARNING_QUIZ_LENGTH) {
      showToast("หมวดนี้ยังมีคำถามไม่ครบ 10 ข้อ");
      return;
    }
    stopLearningQuestionTimer();
    learnSession = {
      moduleId: moduleId,
      lessonId: lessonId || null,
      mode: mode,
      gameMode: gameMode,
      grammarStage: gameMode ? opts.grammarStage || null : null,
      entries: entries,
      index: 0,
      correct: 0,
      xpEarned: 0,
      score: 0,
      combo: 0,
      maxCombo: 0,
      lives: gameMode ? LEARNING_GAME_LIVES : 0,
      gameOver: false,
      answered: false,
      invalid: false,
      finished: false,
      entryResults: [],
      missed: [],
      currentChoices: [],
      orderTokens: [],
      orderPool: [],
      matchAnswers: {}
    };
    learnAnswerMode = "choice";
    navigateLearning({
      screen: "learn",
      view: "practice",
      moduleId: moduleId,
      lessonId: lessonId || null
    }, { focus: true });
  }

  function startLearningGrammarGame() {
    if (learnRoute.view !== "module" || learnRoute.moduleId !== "grammar") return;
    if (!grammarStageUnlocked(selectedGrammarStage)) {
      showToast("ผ่านด่านก่อนหน้าให้ครบเพื่อปลดล็อกด่านนี้");
      return;
    }
    const entries = buildGrammarGameEntries(selectedGrammarStage, selectedLearningGameMode);
    if (!entries.length) {
      showToast("ด่านนี้ยังไม่มีคำถามพร้อมเล่น");
      return;
    }
    startLearningSession("grammar", null, {
      mode: "game",
      gameMode: selectedLearningGameMode,
      grammarStage: selectedGrammarStage,
      entries: entries
    });
  }

  function startLearningWeakReview() {
    const weak = learningWeakItems();
    const entries = [];
    weak.slice(0, 10).forEach((entry) => {
      learningQuestionsForItem(entry.moduleId, entry.item).forEach((question) => {
        if (entries.length < 10) entries.push({ moduleId: entry.moduleId, item: entry.item, question: question });
      });
    });
    if (!entries.length) {
      showToast("ยังไม่มีบทเรียนที่ต้องทบทวน");
      return;
    }
    startLearningSession("review", null, { entries: entries });
  }

  function renderLearningResult() {
    if (!learnSession || !els.learnResultScore) return;
    const total = learnSession.entries.length;
    const answered = learnSession.entryResults.filter((result) => typeof result === "boolean").length;
    const accuracy = answered ? Math.round((learnSession.correct / answered) * 100) : 0;
    const isExam = learnSession.mode === "exam";
    const isGame = Boolean(learnSession.gameMode);
    const passed = isExam && total === LEARNING_QUIZ_LENGTH && learnSession.correct >= LEARNING_PASS_SCORE;
    const gameStagePassed = isGame && grammarStagePassed(learnSession.grammarStage);
    const needsReview = isExam && !passed;
    const title = learnSession.moduleId === "review"
      ? "ทบทวนเสร็จแล้ว"
      : isGame
        ? learnSession.gameOver ? "หมดโอกาสแล้ว" : "จบรอบแล้ว!"
        : isExam
          ? passed ? "สอบผ่านแล้ว!" : "ต้องทบทวนก่อนสอบซ้ำ"
          : "ฝึกเสร็จแล้ว";
    if (els.learnResultCard) {
      els.learnResultCard.classList.toggle("is-passed", passed || gameStagePassed);
      els.learnResultCard.classList.toggle("is-not-passed", needsReview || (isGame && learnSession.gameOver));
    }
    if (els.learnResultTitle) els.learnResultTitle.textContent = title;
    if (els.learnResultCopy) {
      els.learnResultCopy.textContent = isGame
        ? "ตอบถูก " + learnSession.correct + " จาก " + answered + " ข้อที่ตอบ • ได้ " + formatNumber(learnSession.score) + " คะแนน • คอมโบสูงสุด x" + learnSession.maxCombo +
          (gameStagePassed
            ? " • ผ่านด่าน " + learnSession.grammarStage + " แล้ว ปลดล็อกด่าน " + currentGrammarStage()
            : " • ตอบถูกครบทุกบทในด่าน " + learnSession.grammarStage + " เพื่อปลดล็อกด่านถัดไป")
        : isExam
          ? "ตอบถูก " + learnSession.correct + " จาก " + total + " ข้อ • ต้องได้อย่างน้อย " + LEARNING_PASS_SCORE + "/10 เพื่อผ่าน" +
            (passed ? " • คะแนนดีที่สุด " + learningModuleProgress(learnSession.moduleId).bestScore + "/10" : " • เปิดบทเรียนที่พลาดและอ่านก่อนสอบซ้ำ")
          : "ตอบถูก " + learnSession.correct + " จาก " + total + " ข้อ" +
            (learnSession.missed.length ? " • บทที่พลาดจะถูกเพิ่มไว้ในรายการทบทวน" : " • ความคืบหน้าบันทึกไว้ในอุปกรณ์นี้");
    }
    els.learnResultScore.textContent = learnSession.correct + "/" + (isGame ? answered : total);
    if (els.learnResultAccuracy) els.learnResultAccuracy.textContent = accuracy + "%";
    if (els.learnResultXp) els.learnResultXp.textContent = "+" + learnSession.xpEarned;
    if (els.learnResultPoints) els.learnResultPoints.textContent = formatNumber(learnSession.score || 0);
    if (els.learnResultCombo) els.learnResultCombo.textContent = "x" + (learnSession.maxCombo || 0);
    const missedEntries = needsReview
      ? Array.from(new Map(learnSession.missed.map((entry) => [entry.item.id, entry])).values())
      : learnSession.missed;
    if (els.learnResultReview) els.learnResultReview.hidden = missedEntries.length === 0;
    if (els.learnResultReviewErrors) els.learnResultReviewErrors.hidden = missedEntries.length === 0;
    if (els.learnResultMissed) {
      els.learnResultMissed.innerHTML = missedEntries.map((entry) =>
        '<li><div><strong>' + escapeHtml(learningItemTitle(entry.moduleId, entry.item)) +
        '</strong><span>' + escapeHtml(entry.question.answer) + '</span></div>' +
        (needsReview
          ? '<button class="learn-review-lesson-button" type="button" data-learn-review-lesson="' + escapeHtml(entry.item.id) + '">เปิดบทเรียนเพื่อทบทวน</button>'
          : "") + '</li>'
      ).join("");
    }
    if (els.learnResultRepeat) {
      els.learnResultRepeat.hidden = needsReview;
      const label = $("span", els.learnResultRepeat);
      if (label) label.textContent = isGame ? "เล่นโหมดนี้อีกครั้ง" : isExam ? "ทำแบบทดสอบอีกครั้ง" : "ฝึกอีกครั้ง";
    }
    if (els.learnResultModule) {
      const span = $("span", els.learnResultModule);
      if (span) span.textContent = learnSession.moduleId === "review" ? "กลับหน้าห้องเรียน" : "กลับไปยังหมวดเรียน";
    }
    updateHomeLearningEntry();
  }

  function renderHome() {
    normalizeState();
    evaluateDailyQuests();
    renderHomeHeader();
    renderGoal();
    renderWeeklyHistory();
    syncCategoryChips();
    syncSettingsUi();
    syncLibraryEntry();
    renderMissedReviewCard();
    renderDueReviewCard();
    renderDailyQuestsCard();
    renderDailyWord();
    updateHomeLearningEntry();
  }

  function stopQuizTimer() {
    if (quiz.timerId) {
      window.clearInterval(quiz.timerId);
      quiz.timerId = null;
    }
  }

  function stopMatchTimer() {
    if (match.timerId) {
      window.clearInterval(match.timerId);
      match.timerId = null;
    }
  }

  function clearMatchPending() {
    if (match.timeoutId) {
      window.clearTimeout(match.timeoutId);
      match.timeoutId = null;
    }
  }

  function goHome() {
    stopLearningQuestionTimer();
    stopQuizTimer();
    stopMatchTimer();
    clearMatchPending();
    cancelSpeech();
    clearConfetti();
    quiz.active = false;
    flash.active = false;
    match.active = false;
    match.lock = false;

    if (activeScreen === "home") {
      syncPrimaryNavigation("home");
      renderHome();
      scrollToTopSmooth();
      return;
    }

    if (isTransientScreen(activeScreen)) {
      showScreen("home", { history: "replace", direction: "back" });
      renderHome();
      return;
    }

    if (goBackTo((entry) => entry.screen === "home")) return;

    showScreen("home", { history: "push", direction: "back" });
    renderHome();
  }

  function topicTone(topic) {
    return LIBRARY_TONES.indexOf(topic.tone) !== -1 ? topic.tone : "blue";
  }

  function libraryTopicSummaries() {
    const stats = new Map();
    LIBRARY_TOPICS.forEach((topic) =>
      stats.set(topic.id, { topic: topic, total: 0, mastered: 0 })
    );

    words.forEach((word) => {
      if (!Array.isArray(word.libraryTopics) || !word.libraryTopics.length) {
        return;
      }
      const isMastered = masteryOf(word.id) >= 1;
      word.libraryTopics.forEach((topicId) => {
        const entry = stats.get(topicId);
        if (!entry) return;
        entry.total += 1;
        if (isMastered) entry.mastered += 1;
      });
    });

    return LIBRARY_TOPICS.map((topic) => stats.get(topic.id)).filter(
      (entry) => entry.total > 0
    );
  }

  function wordsForLibraryTopic(topicId) {
    return words.filter(
      (word) =>
        Array.isArray(word.libraryTopics) &&
        word.libraryTopics.indexOf(topicId) !== -1
    );
  }

  function topicPracticeWords(topicId) {
    const list = wordsForLibraryTopic(topicId);
    const levelFilter = state.levelFilter || "all";
    if (levelFilter === "all") return list;
    return list.filter((word) => word.level === levelFilter);
  }

  function levelRank(level) {
    const index = LEVEL_ORDER.indexOf(level);
    return index === -1 ? LEVEL_ORDER.length : index;
  }

  function sortTopicWordsByLevel(list) {
    return list.slice().sort((first, second) => {
      const levelDifference = levelRank(first.level) - levelRank(second.level);
      if (levelDifference !== 0) return levelDifference;
      return first.word
        .toLowerCase()
        .localeCompare(second.word.toLowerCase());
    });
  }

  function masteryLabel(level) {
    if (level >= 3) return "คล่องแล้ว";
    if (level === 2) return "แม่นมาก";
    if (level === 1) return "แม่นแล้ว";
    return "ยังไม่เริ่ม";
  }

  function masteryDotsHtml(level) {
    let html = "";
    for (let index = 0; index < 3; index += 1) {
      html +=
        "<i" + (index < level ? ' class="is-filled"' : "") + "></i>";
    }
    return html;
  }

  function syncLibraryEntry() {
    const summaries = libraryTopicSummaries();
    if (els.libraryEntryCount) {
      els.libraryEntryCount.classList.toggle("is-loading", bankLoading);
      els.libraryEntryCount.textContent = bankLoading
        ? "กำลังโหลด…"
        : formatNumber(summaries.length) + " เรื่อง";
    }
    if (els.openLibrary) {
      els.openLibrary.setAttribute(
        "aria-label",
        bankLoading
          ? "เปิดคลังคำศัพท์ ดูคำศัพท์ตามเรื่อง"
          : "เปิดคลังคำศัพท์ " +
              formatNumber(summaries.length) +
              " เรื่อง ดูคำศัพท์ตามเรื่อง"
      );
    }
  }

  function updateLibraryStatus() {
    if (!els.libraryStatus) return;

    if (bankLoading) {
      els.libraryStatus.hidden = false;
      els.libraryStatus.classList.add("is-loading");
      els.libraryStatus.textContent = "กำลังโหลดคลังคำ 3,000+…";
      return;
    }

    els.libraryStatus.classList.remove("is-loading");

    if (bankFailed) {
      els.libraryStatus.hidden = false;
      els.libraryStatus.textContent =
        "ใช้คลังคำเริ่มต้น " + formatNumber(words.length) + " คำ (ออฟไลน์)";
      return;
    }

    els.libraryStatus.hidden = true;
    els.libraryStatus.textContent = "";
  }

  function renderLibrarySkeleton() {
    let cards = "";
    for (let index = 0; index < 3; index += 1) {
      cards +=
        '<div class="topic-skeleton-card" aria-hidden="true">' +
        '<span class="skeleton skeleton-icon"></span>' +
        '<span class="skeleton skeleton-line skeleton-line--wide"></span>' +
        '<span class="skeleton skeleton-line"></span>' +
        '<span class="skeleton skeleton-track"></span>' +
        "</div>";
    }
    return cards;
  }

  function renderLevelBoardSkeleton() {
    let lanes = "";
    for (let index = 0; index < 3; index += 1) {
      lanes +=
        '<div class="level-skeleton" aria-hidden="true">' +
        '<span class="skeleton skeleton-badge"></span>' +
        '<span class="skeleton skeleton-lane"></span>' +
        "</div>";
    }
    return lanes;
  }

  function renderTopicWordSkeleton(count) {
    let cards = "";
    const total = count || 2;
    for (let index = 0; index < total; index += 1) {
      cards +=
        '<div class="topic-card-skeleton" aria-hidden="true">' +
        '<span class="skeleton skeleton-pill"></span>' +
        '<span class="skeleton skeleton-word"></span>' +
        '<span class="skeleton skeleton-meaning"></span>' +
        '<span class="skeleton skeleton-actions"></span>' +
        "</div>";
    }
    return cards;
  }

  function updateLibraryArrows() {
    if (!els.topicCarousel) return;

    const maxScroll = Math.max(
      0,
      els.topicCarousel.scrollWidth - els.topicCarousel.clientWidth
    );
    const scrollLeft = els.topicCarousel.scrollLeft;

    if (els.libraryPrev) {
      els.libraryPrev.disabled = scrollLeft <= 2;
    }
    if (els.libraryNext) {
      els.libraryNext.disabled = scrollLeft >= maxScroll - 2;
    }
  }

  function renderLevelLane(level, list) {
    return (
      '<section class="level-lane" data-level="' +
      escapeHtml(level) +
      '" aria-label="คำศัพท์ระดับ ' +
      escapeHtml(level) +
      '">' +
      '<div class="level-lane-rail">' +
      '<span class="level-badge level-badge--' +
      escapeHtml(level.toLowerCase()) +
      '">' +
      escapeHtml(level) +
      "</span>" +
      '<span class="level-lane-count">' +
      formatNumber(list.length) +
      " คำ</span>" +
      "</div>" +
      '<div class="level-lane-scroller" role="list" aria-label="คำศัพท์ระดับ ' +
      escapeHtml(level) +
      '">' +
      list
        .map((word) => {
          const phonetic = formatPhonetic(word.phonetic);
          return (
            '<span class="lane-word" role="listitem">' +
            '<span class="lane-word-en">' +
            escapeHtml(word.word) +
            "</span>" +
            wordNoteIndicatorHtml(word.id) +
            (phonetic
              ? '<span class="lane-word-ipa">' +
                escapeHtml(phonetic) +
                "</span>"
              : "") +
            '<span class="lane-word-th">' +
            escapeHtml(word.meaning) +
            "</span>" +
            "</span>"
          );
        })
        .join("") +
      "</div>" +
      "</section>"
    );
  }

  function renderLevelBoard() {
    if (!els.levelBoard) return;

    const topic = activeLibraryTopicId
      ? LIBRARY_TOPIC_BY_ID.get(activeLibraryTopicId)
      : null;

    if (!topic) {
      if (els.levelBoardTopicName) {
        els.levelBoardTopicName.textContent = "เลือกเรื่อง";
      }
      if (els.levelBoardCount) els.levelBoardCount.textContent = "";
      if (els.levelBoardOpen) els.levelBoardOpen.disabled = true;
      els.levelBoard.innerHTML =
        '<p class="level-board-empty">เลือกเรื่องด้านบนเพื่อดูคำศัพท์ตามระดับ</p>';
      return;
    }

    const topicWords = wordsForLibraryTopic(topic.id);

    if (els.levelBoardTopicName) {
      els.levelBoardTopicName.textContent = topic.label;
    }
    if (els.levelBoardCount) {
      els.levelBoardCount.textContent = formatNumber(topicWords.length) + " คำ";
    }
    if (els.levelBoardOpen) {
      els.levelBoardOpen.disabled = topicWords.length === 0;
      els.levelBoardOpen.setAttribute(
        "aria-label",
        "เปิดหน้าคำศัพท์เรื่อง " + topic.label
      );
    }

    const groups = new Map();
    LEVEL_ORDER.forEach((level) => groups.set(level, []));

    topicWords.forEach((word) => {
      const level =
        LEVEL_ORDER.indexOf(word.level) !== -1 ? word.level : LEVEL_ORDER[0];
      groups.get(level).push(word);
    });

    const lanes = [];

    LEVEL_ORDER.forEach((level) => {
      const list = groups.get(level);
      if (!list.length) return;
      list.sort((first, second) =>
        first.word.toLowerCase().localeCompare(second.word.toLowerCase())
      );
      lanes.push(renderLevelLane(level, list));
    });

    els.levelBoard.innerHTML = lanes.length
      ? lanes.join("")
      : '<p class="level-board-empty">ยังไม่มีคำในเรื่องนี้</p>';
  }

  function syncActiveLibraryTopicFromScroll(force) {
    if (!els.topicCarousel) return;

    const boxes = $$(".topic-box", els.topicCarousel);
    if (!boxes.length) {
      if (force || activeLibraryTopicId !== null) {
        activeLibraryTopicId = null;
        renderLevelBoard();
      }
      return;
    }

    const carouselRect = els.topicCarousel.getBoundingClientRect();
    const maxScroll = Math.max(
      0,
      els.topicCarousel.scrollWidth - els.topicCarousel.clientWidth
    );
    let bestBox = boxes[0];

    if (maxScroll > 0 && els.topicCarousel.scrollLeft >= maxScroll - 2) {
      bestBox = boxes[boxes.length - 1];
    } else {
      const referenceLeft = carouselRect.left + 2;
      let bestDistance = Infinity;
      boxes.forEach((box) => {
        const rect = box.getBoundingClientRect();
        const distance = Math.abs(rect.left - referenceLeft);
        if (distance < bestDistance) {
          bestDistance = distance;
          bestBox = box;
        }
      });
    }

    const nextTopicId = bestBox.dataset.topicId || null;
    if (!force && nextTopicId === activeLibraryTopicId) return;

    activeLibraryTopicId = nextTopicId;

    boxes.forEach((box) => {
      const current = box.dataset.topicId === activeLibraryTopicId;
      box.classList.toggle("is-current", current);
      if (current) {
        box.setAttribute("aria-current", "true");
      } else {
        box.removeAttribute("aria-current");
      }
    });

    renderLevelBoard();
  }

  function renderLibrary(restoreScroll) {
    const summaries = libraryTopicSummaries();

    syncFavoritesEntry();
    syncListsEntry();

    if (els.libraryTotalPill) {
      els.libraryTotalPill.textContent = formatNumber(words.length) + " คำ";
      els.libraryTotalPill.setAttribute(
        "aria-label",
        "จำนวนคำศัพท์ในคลัง " + formatNumber(words.length) + " คำ"
      );
    }

    if (bankLoading) {
      activeLibraryTopicId = null;
      if (els.topicCarousel) {
        els.topicCarousel.setAttribute("aria-busy", "true");
        els.topicCarousel.innerHTML = renderLibrarySkeleton();
      }
      if (els.levelBoard) {
        els.levelBoard.setAttribute("aria-busy", "true");
        els.levelBoard.innerHTML = renderLevelBoardSkeleton();
      }
      if (els.levelBoardTopicName) {
        els.levelBoardTopicName.textContent = "กำลังโหลด…";
      }
      if (els.levelBoardCount) els.levelBoardCount.textContent = "";
      if (els.levelBoardOpen) {
        els.levelBoardOpen.disabled = true;
        els.levelBoardOpen.setAttribute("aria-label", "กำลังโหลดคลังคำ");
      }
      updateLibraryStatus();
      return;
    }

    if (els.topicCarousel) els.topicCarousel.removeAttribute("aria-busy");
    if (els.levelBoard) els.levelBoard.removeAttribute("aria-busy");

    activeLibraryTopicId = summaries.length ? summaries[0].topic.id : null;

    if (!els.topicCarousel) {
      renderLevelBoard();
      return;
    }

    els.topicCarousel.innerHTML = summaries
      .map((entry, index) => {
        const topic = entry.topic;
        const tone = topicTone(topic);
        const isCurrent = topic.id === activeLibraryTopicId;
        const earned = hasTopicBadge(topic.id);
        const remaining = Math.max(0, entry.total - entry.mastered);
        const progressWidth = entry.total
          ? Math.min(100, (entry.mastered / entry.total) * 100)
          : 0;

        return (
          '<button class="topic-box' +
          (isCurrent ? " is-current" : "") +
          (earned ? " has-badge" : "") +
          " tone-" +
          tone +
          '" style="--i:' +
          Math.min(index, STAGGER_CAP) +
          '" type="button" data-topic-id="' +
          escapeHtml(topic.id) +
          '"' +
          (isCurrent ? ' aria-current="true"' : "") +
          ' aria-label="' +
          escapeHtml(topic.label) +
          " " +
          formatNumber(entry.total) +
          " คำ แม่นแล้ว " +
          formatNumber(entry.mastered) +
          " คำ " +
          (earned
            ? "ได้ป้ายความเชี่ยวชาญแล้ว"
            : "เหลืออีก " +
              formatNumber(remaining) +
              " คำจะได้ป้ายความเชี่ยวชาญ") +
          ' เปิดดูคำศัพท์">' +
          '<span class="topic-box-top">' +
          '<span class="topic-box-icon" aria-hidden="true"><svg class="icon"><use href="#i-' +
          escapeHtml(topic.icon) +
          '"></use></svg></span>' +
          '<span class="topic-box-actions">' +
          (earned
            ? '<span class="topic-box-medal" aria-hidden="true"><svg class="icon"><use href="#i-medal"></use></svg></span>'
            : "") +
          '<span class="topic-box-go" aria-hidden="true"><svg class="icon"><use href="#i-arrow-right"></use></svg></span>' +
          "</span>" +
          "</span>" +
          '<span class="topic-box-title">' +
          escapeHtml(topic.label) +
          "</span>" +
          '<span class="topic-box-count"><svg class="icon" aria-hidden="true"><use href="#i-book"></use></svg><span>' +
          formatNumber(entry.total) +
          " คำ</span></span>" +
          '<span class="topic-box-progress">' +
          '<span class="topic-box-progress-head"><span>แม่นแล้ว</span><strong>' +
          formatNumber(entry.mastered) +
          "/" +
          formatNumber(entry.total) +
          "</strong></span>" +
          '<span class="topic-box-track" aria-hidden="true"><span class="topic-box-fill" style="transform:scaleX(' +
          (progressWidth / 100).toFixed(4) +
          ')"></span></span>' +
          "</span>" +
          '<span class="topic-box-badge-note' +
          (earned ? " is-earned" : "") +
          '">' +
          (earned
            ? '<svg class="icon" aria-hidden="true"><use href="#i-medal"></use></svg><span>ได้ป้ายความเชี่ยวชาญแล้ว</span>'
            : "<span>เหลืออีก " + formatNumber(remaining) + " คำ</span>") +
          "</span>" +
          "</button>"
        );
      })
      .join("");

    updateLibraryStatus();
    renderLevelBoard();

    window.requestAnimationFrame(() => {
      if (!els.topicCarousel) return;
      els.topicCarousel.scrollLeft = restoreScroll ? libraryScrollLeft : 0;
      updateLibraryArrows();
      syncActiveLibraryTopicFromScroll(false);
    });
  }

  function openLibrary() {
    cancelSpeech();
    currentTopicId = null;
    libraryScrollLeft = 0;
    if (libraryActiveTimer) {
      window.clearTimeout(libraryActiveTimer);
      libraryActiveTimer = null;
    }
    const fromLibrary = activeScreen === "library";
    showScreen("library", {
      history: fromLibrary ? "none" : "push",
      direction: "forward"
    });
    renderLibrary(false);

    focusElementSoon(els.libraryTitle);
  }

  function scrollLibrary(direction) {
    if (!els.topicCarousel) return;

    const firstBox = els.topicCarousel.querySelector(".topic-box");
    const step = (firstBox ? firstBox.getBoundingClientRect().width : 220) + 12;

    els.topicCarousel.scrollBy({
      left: direction * step,
      behavior: reducedMotion ? "auto" : "smooth"
    });
  }

  function handleLibraryScroll() {
    if (libraryScrollFrame) return;
    libraryScrollFrame = window.requestAnimationFrame(() => {
      libraryScrollFrame = null;
      updateLibraryArrows();
    });

    if (libraryActiveTimer) window.clearTimeout(libraryActiveTimer);
    libraryActiveTimer = window.setTimeout(() => {
      libraryActiveTimer = null;
      if (activeScreen === "library") {
        syncActiveLibraryTopicFromScroll(false);
      }
    }, 110);
  }

  function openTopic(topicId, options) {
    const opts = options || {};
    const topic = LIBRARY_TOPIC_BY_ID.get(topicId);
    if (!topic) return;

    if (activeScreen === "library" && els.topicCarousel) {
      libraryScrollLeft = els.topicCarousel.scrollLeft;
    }

    currentTopicId = topicId;
    topicState.filter = "all";

    const historyMode =
      opts.history ||
      (activeScreen === "result" ? "replace" : activeScreen === "topic" ? "none" : "push");
    const direction =
      opts.direction ||
      (activeScreen === "result" ? "back" : "forward");

    showScreen("topic", {
      history: historyMode,
      topicId: topicId,
      direction: direction
    });
    renderTopicPage(topicId);

    if (!opts.fromHistory) {
      focusElementSoon(els.topicTitle);
    }
  }

  function focusLibraryTarget(focusTopicId) {
    window.requestAnimationFrame(() => {
      if (activeScreen !== "library") return;

      const box =
        focusTopicId && els.topicCarousel
          ? els.topicCarousel.querySelector(
              '[data-topic-id="' + focusTopicId + '"]'
            )
          : null;

      if (box && typeof box.focus === "function") {
        box.focus({ preventScroll: true });
      } else if (els.libraryTitle) {
        els.libraryTitle.focus({ preventScroll: true });
      }
    });
  }

  function returnToLibrary() {
    cancelSpeech();
    const focusTopicId = currentTopicId;

    if (goBackTo((entry) => entry.screen === "library")) {
      return;
    }

    showScreen("library", { history: "push", direction: "back" });
    renderLibrary(true);
    currentTopicId = null;
    focusLibraryTarget(focusTopicId);
  }

  function favoriteRowHtml(word, index) {
    const phonetic = formatPhonetic(word.phonetic);
    const mastery = clamp(masteryOf(word.id), 0, 3);
    const masteredLabel = masteryLabel(mastery);

    return (
      '<article class="favorite-item" data-word-id="' +
      escapeHtml(word.id) +
      '" style="--i:' +
      Math.min(toNumber(index), STAGGER_CAP) +
      '">' +
      '<div class="favorite-copy">' +
      '<div class="favorite-word-row">' +
      '<h3 class="favorite-word">' +
      escapeHtml(word.word) +
      "</h3>" +
      wordNoteIndicatorHtml(word.id) +
      "</div>" +
      (phonetic
        ? '<p class="word-phonetic favorite-phonetic">' +
          escapeHtml(phonetic) +
          "</p>"
        : "") +
      '<p class="favorite-meaning">' +
      escapeHtml(word.meaning) +
      "</p>" +
      '<div class="favorite-mastery" aria-label="ความจำ: ' +
      escapeHtml(masteredLabel) +
      '">' +
      '<span class="mastery-dots" aria-hidden="true">' +
      masteryDotsHtml(mastery) +
      "</span>" +
      '<span class="mastery-text">' +
      escapeHtml(masteredLabel) +
      "</span>" +
      "</div>" +
      "</div>" +
      '<div class="favorite-actions">' +
      '<button class="mini-audio favorite-audio" type="button" data-speak="' +
      escapeHtml(word.word) +
      '" aria-label="ฟังเสียง ' +
      escapeHtml(word.word) +
      '">' +
      '<svg class="icon" aria-hidden="true"><use href="#i-volume-on"></use></svg>' +
      "</button>" +
      listAddButtonHtml(word, {
        className: "mini-audio favorite-list-add"
      }) +
      favoriteToggleButtonHtml(word, {
        className: "mini-audio favorite-remove"
      }) +
      "</div>" +
      "</article>"
    );
  }

  function vocabularySearchRowHtml(word, index) {
    const phonetic = formatPhonetic(word.phonetic);
    const mastery = clamp(masteryOf(word.id), 0, 3);
    const masteredLabel = masteryLabel(mastery);
    const level = word.level || "A2";

    return (
      '<article class="favorite-item vocabulary-search-result" role="button" tabindex="0" aria-label="เปิดรายละเอียดคำศัพท์ ' +
      escapeHtml(word.word) +
      '" data-word-id="' +
      escapeHtml(word.id) +
      '" style="--i:' +
      Math.min(toNumber(index), STAGGER_CAP) +
      '">' +
      '<div class="favorite-copy">' +
      '<div class="vocabulary-search-word-row">' +
      '<h3 class="favorite-word">' +
      escapeHtml(word.word) +
      "</h3>" +
      wordNoteIndicatorHtml(word.id) +
      '<span class="vocabulary-search-level" aria-label="ระดับ CEFR ' +
      escapeHtml(level) +
      '">' +
      escapeHtml(level) +
      "</span>" +
      "</div>" +
      (phonetic
        ? '<p class="word-phonetic favorite-phonetic">' +
          escapeHtml(phonetic) +
          "</p>"
        : "") +
      '<p class="favorite-meaning">' +
      escapeHtml(word.meaning) +
      "</p>" +
      '<div class="favorite-mastery" aria-label="ความจำ: ' +
      escapeHtml(masteredLabel) +
      '">' +
      '<span class="mastery-dots" aria-hidden="true">' +
      masteryDotsHtml(mastery) +
      "</span>" +
      '<span class="mastery-text">' +
      escapeHtml(masteredLabel) +
      "</span>" +
      "</div>" +
      "</div>" +
      '<div class="favorite-actions">' +
      '<button class="mini-audio favorite-audio" type="button" data-speak="' +
      escapeHtml(word.word) +
      '" aria-label="ฟังเสียง ' +
      escapeHtml(word.word) +
      '">' +
      '<svg class="icon" aria-hidden="true"><use href="#i-volume-on"></use></svg>' +
      "</button>" +
      favoriteToggleButtonHtml(word, {
        className: "mini-audio vocabulary-search-bookmark"
      }) +
      listAddButtonHtml(word, {
        className: "mini-audio vocabulary-search-list-add"
      }) +
      "</div>" +
      "</article>"
    );
  }

  function vocabularySearchFilterState() {
    const level =
      LEVEL_IDS.indexOf(vocabularySearchState.level) !== -1
        ? vocabularySearchState.level
        : "all";
    const topic =
      vocabularySearchState.topic === "all" ||
      LIBRARY_TOPIC_BY_ID.has(vocabularySearchState.topic)
        ? vocabularySearchState.topic
        : "all";
    vocabularySearchState.level = level;
    vocabularySearchState.topic = topic;
    return { level: level, topic: topic };
  }

  function vocabularySearchFiltersActive() {
    const filters = vocabularySearchFilterState();
    return filters.level !== "all" || filters.topic !== "all";
  }

  function vocabularySearchWordMatchesFilters(word, filters) {
    if (!word) return false;
    if (filters.level !== "all" && (word.level || "A2") !== filters.level) {
      return false;
    }
    if (filters.topic !== "all") {
      if (
        !Array.isArray(word.libraryTopics) ||
        word.libraryTopics.indexOf(filters.topic) === -1
      ) {
        return false;
      }
    }
    return true;
  }

  function renderVocabularySearchFilterUi() {
    const filters = vocabularySearchFilterState();
    if (els.vocabularySearchLevels) {
      if (els.vocabularySearchLevels.dataset.built !== "true") {
        els.vocabularySearchLevels.innerHTML = LEVELS.map((level) => {
          const chipLabel = level.id === "all" ? "ทุกระดับ" : level.short;
          const filterLabel =
            level.id === "all"
              ? "ทุกระดับ"
              : "ระดับ " + level.short + " " + level.label;
          return (
            '<button class="vocabulary-search-level-chip" type="button" data-search-level="' +
            escapeHtml(level.id) +
            '" aria-pressed="false" aria-label="กรอง' +
            escapeHtml(filterLabel) +
            '">' +
            escapeHtml(chipLabel) +
            "</button>"
          );
        }).join("");
        els.vocabularySearchLevels.dataset.built = "true";
      }
      $$("[data-search-level]", els.vocabularySearchLevels).forEach((chip) => {
        const selected = chip.dataset.searchLevel === filters.level;
        chip.classList.toggle("is-selected", selected);
        chip.setAttribute("aria-pressed", String(selected));
      });
    }
    if (els.vocabularySearchTopic) {
      if (!els.vocabularySearchTopic.options.length) {
        els.vocabularySearchTopic.innerHTML =
          '<option value="all">ทุกเรื่อง</option>' +
          LIBRARY_TOPICS.map(
            (topic) =>
              '<option value="' +
              escapeHtml(topic.id) +
              '">' +
              escapeHtml(topic.label) +
              "</option>"
          ).join("");
      }
      els.vocabularySearchTopic.value = filters.topic;
    }
    if (els.vocabularySearchResetFilters) {
      const active = filters.level !== "all" || filters.topic !== "all";
      els.vocabularySearchResetFilters.disabled = !active;
      els.vocabularySearchResetFilters.classList.toggle("is-active", active);
    }
  }

  function resetVocabularySearchFilters() {
    vocabularySearchState.level = "all";
    vocabularySearchState.topic = "all";
    vocabularySearchState.renderedCount = LIBRARY_WORD_BATCH;
    renderVocabularySearch();
  }

  function normalizeRecentSearches(value) {
    const list = [];
    if (!Array.isArray(value)) return list;
    value.forEach((entry) => {
      if (typeof entry !== "string") return;
      const term = entry.replace(/\s+/g, " ").trim();
      if (!term) return;
      const lower = term.toLocaleLowerCase();
      if (list.some((existing) => existing.toLocaleLowerCase() === lower)) return;
      if (list.length < RECENT_SEARCH_LIMIT) list.push(term);
    });
    return list;
  }

  function renderVocabularySearchRecent() {
    if (!els.vocabularySearchRecent) return;
    const recent = normalizeRecentSearches(state.recentSearches);
    state.recentSearches = recent;
    const query = String(vocabularySearchState.query || "").trim();
    const visible = query === "" && recent.length > 0;
    els.vocabularySearchRecent.hidden = !visible;
    if (!visible) {
      if (els.vocabularySearchRecentList) {
        els.vocabularySearchRecentList.innerHTML = "";
      }
      return;
    }
    if (els.vocabularySearchRecentList) {
      els.vocabularySearchRecentList.innerHTML = recent
        .map(
          (term) =>
            '<button class="vocabulary-search-recent-chip" type="button" data-recent-search="' +
            escapeHtml(term) +
            '" aria-label="ค้นหา ' +
            escapeHtml(term) +
            ' อีกครั้ง">' +
            '<svg class="icon" aria-hidden="true"><use href="#i-clock"></use></svg>' +
            "<span>" +
            escapeHtml(term) +
            "</span></button>"
        )
        .join("");
    }
  }

  function recordRecentSearch(rawTerm) {
    const term = String(rawTerm || "")
      .replace(/\s+/g, " ")
      .trim();
    if (!term) return false;
    const existing = normalizeRecentSearches(state.recentSearches);
    const lower = term.toLocaleLowerCase();
    const next = [term]
      .concat(existing.filter((item) => item.toLocaleLowerCase() !== lower))
      .slice(0, RECENT_SEARCH_LIMIT);
    const changed =
      next.length !== existing.length ||
      next.some((item, index) => item !== existing[index]);
    state.recentSearches = next;
    if (changed) saveState();
    renderVocabularySearchRecent();
    return changed;
  }

  function clearVocabularySearchRecentTimer() {
    if (vocabularySearchRecentTimer === null) return;
    window.clearTimeout(vocabularySearchRecentTimer);
    vocabularySearchRecentTimer = null;
  }

  function scheduleVocabularySearchRecentSave() {
    clearVocabularySearchRecentTimer();
    if (!String(vocabularySearchState.query || "").trim()) return;
    vocabularySearchRecentTimer = window.setTimeout(() => {
      vocabularySearchRecentTimer = null;
      if (activeScreen !== "search") return;
      recordRecentSearch(vocabularySearchState.query);
    }, 700);
  }

  function flushVocabularySearchRecentSave() {
    clearVocabularySearchRecentTimer();
    if (!String(vocabularySearchState.query || "").trim()) return;
    recordRecentSearch(vocabularySearchState.query);
  }

  function renderVocabularySearch() {
    const query = String(vocabularySearchState.query || "").trim();
    const loading = bankLoading;
    const filters = vocabularySearchFilterState();

    renderVocabularySearchFilterUi();
    renderVocabularySearchRecent();

    if (els.vocabularySearchInput && els.vocabularySearchInput.value !== vocabularySearchState.query) {
      els.vocabularySearchInput.value = vocabularySearchState.query;
    }
    if (els.vocabularySearchClear) {
      els.vocabularySearchClear.hidden = !query;
    }
    if (els.vocabularySearchLoading) {
      els.vocabularySearchLoading.hidden = !loading;
    }
    if (els.vocabularySearchResults) {
      els.vocabularySearchResults.setAttribute("aria-busy", String(loading));
    }

    if (loading) {
      vocabularySearchState.matches = [];
      vocabularySearchState.renderedCount = 0;
      if (els.vocabularySearchCount) {
        els.vocabularySearchCount.textContent = "กำลังโหลดคลังคำศัพท์…";
      }
      if (els.vocabularySearchQuickstartRow) {
        els.vocabularySearchQuickstartRow.hidden = true;
      }
      if (els.vocabularySearchResults) {
        els.vocabularySearchResults.hidden = true;
        els.vocabularySearchResults.innerHTML = "";
      }
      if (els.vocabularySearchLoadMore) {
        els.vocabularySearchLoadMore.hidden = true;
      }
      if (els.vocabularySearchEmpty) {
        els.vocabularySearchEmpty.hidden = true;
      }
      return;
    }

    const normalizedQuery = query.normalize("NFC").toLocaleLowerCase();
    const filteredWords = words.filter((word) =>
      vocabularySearchWordMatchesFilters(word, filters)
    );
    const matches = normalizedQuery
      ? filteredWords.filter((word) => {
          const english = String(word.word || "")
            .normalize("NFC")
            .toLocaleLowerCase();
          const thai = String(word.meaning || "")
            .normalize("NFC")
            .toLocaleLowerCase();
          return english.includes(normalizedQuery) || thai.includes(normalizedQuery);
        })
      : [];
    vocabularySearchState.matches = matches;
    if (!vocabularySearchState.renderedCount) {
      vocabularySearchState.renderedCount = LIBRARY_WORD_BATCH;
    }

    const filterNotes = [];
    if (filters.level !== "all") filterNotes.push("ระดับ " + filters.level);
    if (filters.topic !== "all") {
      const topic = LIBRARY_TOPIC_BY_ID.get(filters.topic);
      if (topic) filterNotes.push("เรื่อง " + topic.label);
    }
    const filterNote = filterNotes.length
      ? " • ตัวกรอง: " + filterNotes.join(" · ")
      : "";
    const fallbackNote = bankFailed ? " • ใช้คลังคำเริ่มต้น" : "";
    if (els.vocabularySearchCount) {
      els.vocabularySearchCount.textContent = query
        ? "พบ " + formatNumber(matches.length) + " คำ" + filterNote + fallbackNote
        : "ค้นหาในคลังคำ " +
          formatNumber(filteredWords.length) +
          " คำ" +
          filterNote +
          fallbackNote;
    }
    if (els.vocabularySearchQuickstartRow) {
      els.vocabularySearchQuickstartRow.hidden = matches.length === 0;
    }
    if (els.vocabularySearchResults) {
      const visible = matches.slice(0, vocabularySearchState.renderedCount);
      els.vocabularySearchResults.hidden = visible.length === 0;
      els.vocabularySearchResults.innerHTML = visible
        .map(vocabularySearchRowHtml)
        .join("");
    }
    if (els.vocabularySearchLoadMore) {
      els.vocabularySearchLoadMore.hidden =
        vocabularySearchState.renderedCount >= matches.length;
    }
    if (els.vocabularySearchEmpty) {
      els.vocabularySearchEmpty.hidden = matches.length > 0;
    }
    const filtersActive = vocabularySearchFiltersActive();
    if (els.vocabularySearchEmptyTitle) {
      els.vocabularySearchEmptyTitle.textContent = query
        ? "ไม่พบคำที่ตรงกัน"
        : "เริ่มค้นหาคำศัพท์";
    }
    if (els.vocabularySearchEmptyCopy) {
      els.vocabularySearchEmptyCopy.textContent = query
        ? filtersActive
          ? "ลองเปลี่ยนคำสะกด หรือเปลี่ยนระดับคำและเรื่องที่กรองอยู่"
          : "ลองเปลี่ยนคำสะกด หรือค้นหาด้วยความหมายภาษาไทย"
        : filtersActive
          ? "พิมพ์คำภาษาอังกฤษหรือความหมายภาษาไทย ผลจะกรองตามระดับคำและเรื่องที่เลือก"
          : "พิมพ์คำภาษาอังกฤษหรือความหมายภาษาไทยเพื่อค้นหาจากทั้งคลัง";
    }
  }

  function openVocabularySearch() {
    cancelSpeech();
    clearVocabularySearchRecentTimer();
    currentWordDetailId = null;
    vocabularySearchReturnScrollY = null;
    vocabularySearchState.query = "";
    vocabularySearchState.level = "all";
    vocabularySearchState.topic = "all";
    vocabularySearchState.matches = [];
    vocabularySearchState.renderedCount = LIBRARY_WORD_BATCH;
    if (els.vocabularySearchInput) els.vocabularySearchInput.value = "";

    const fromSearch = activeScreen === "search";
    showScreen("search", {
      history: fromSearch ? "none" : "push",
      direction: "forward"
    });
    renderVocabularySearch();
    focusElementSoon(els.vocabularySearchInput);
  }

  function restoreVocabularySearchScroll() {
    if (vocabularySearchReturnScrollY === null) return;
    const targetY = vocabularySearchReturnScrollY;
    vocabularySearchReturnScrollY = null;
    if (activeScreen !== "search") return;
    const root = document.documentElement;
    const previous = root.style.scrollBehavior;
    root.style.scrollBehavior = "auto";
    const maxY = Math.max(0, root.scrollHeight - window.innerHeight);
    window.scrollTo(0, Math.min(targetY, maxY));
    root.style.scrollBehavior = previous;
  }

  function wordDetailTopicsHtml(word) {
    const topics = [];
    const topicIds = Array.isArray(word.libraryTopics)
      ? word.libraryTopics
      : [];
    topicIds.forEach((topicId) => {
      const topic = LIBRARY_TOPIC_BY_ID.get(topicId);
      if (!topic) return;
      if (topics.some((item) => item.id === topic.id)) return;
      topics.push(topic);
    });
    if (!topics.length && word.category) {
      const label = categoryLabel(word.category);
      if (label) topics.push({ id: word.category, label: label, icon: "book" });
    }
    if (!topics.length) return "";
    return (
      '<section class="word-detail-section word-detail-topics" aria-labelledby="word-detail-topics-title">' +
      '<h3 id="word-detail-topics-title">เรื่องในคลังคำ</h3>' +
      '<div class="word-detail-topic-chips">' +
      topics
        .map(
          (topic) =>
            '<span class="word-detail-topic-chip"><svg class="icon" aria-hidden="true"><use href="#i-' +
            escapeHtml(topic.icon || "book") +
            '"></use></svg><span>' +
            escapeHtml(topic.label) +
            "</span></span>"
        )
        .join("") +
      "</div></section>"
    );
  }

  function wordNoteSectionHtml(word) {
    const note = wordNoteText(word.id);
    const editing = wordNoteEditorId === word.id;
    const contents = editing
      ? '<form class="word-note-form" data-word-note-form>' +
        '<label class="word-note-editor-label" for="word-note-input">เขียนบันทึกส่วนตัว</label>' +
        '<textarea class="word-note-input" id="word-note-input" data-word-note-input name="note" rows="4" maxlength="' +
        WORD_NOTE_MAX_LENGTH +
        '" aria-describedby="word-note-help" aria-label="บันทึกส่วนตัวสำหรับ ' +
        escapeHtml(word.word) +
        '">' +
        escapeHtml(note) +
        "</textarea>" +
        '<p class="word-note-help" id="word-note-help">ไม่เกิน ' +
        WORD_NOTE_MAX_LENGTH +
        ' ตัวอักษร</p>' +
        '<div class="word-note-actions">' +
        '<button class="primary-button word-note-button" type="submit"><svg class="icon" aria-hidden="true"><use href="#i-check"></use></svg><span>บันทึก</span></button>' +
        '<button class="secondary-button word-note-button" type="button" data-word-note-cancel>ยกเลิก</button>' +
        "</div></form>"
      : (note
          ? '<p class="word-note-text">' + escapeHtml(note) + "</p>"
          : '<p class="word-note-empty">ยังไม่มีบันทึกส่วนตัวสำหรับคำนี้</p>') +
        '<div class="word-note-actions">' +
        '<button class="secondary-button word-note-button" type="button" data-word-note-edit><svg class="icon" aria-hidden="true"><use href="#i-pencil"></use></svg><span>' +
        (note ? "แก้ไขบันทึก" : "เพิ่มบันทึก") +
        "</span></button>" +
        (note
          ? '<button class="secondary-button word-note-button word-note-remove" type="button" data-word-note-remove><svg class="icon" aria-hidden="true"><use href="#i-trash"></use></svg><span>ลบบันทึก</span></button>'
          : "") +
        "</div>";

    return (
      '<section class="word-detail-section word-detail-note" aria-labelledby="word-note-title">' +
      '<h3 id="word-note-title">บันทึกส่วนตัว</h3>' +
      contents +
      "</section>"
    );
  }

  function renderWordDetail(word) {
    if (!word || !els.wordDetailContent) return;
    const phonetic = formatPhonetic(word.phonetic);
    const level = word.level || "A2";
    const mastery = clamp(masteryOf(word.id), 0, 3);
    const masteredLabel = masteryLabel(mastery);
    const exampleHtml =
      word.example || word.exampleTh
        ? '<section class="word-detail-section word-detail-example" aria-labelledby="word-detail-example-title">' +
          '<h3 id="word-detail-example-title">ตัวอย่างประโยค</h3>' +
          (word.example
            ? '<p class="word-detail-example-en">' +
              escapeHtml(word.example) +
              "</p>"
            : "") +
          (word.exampleTh
            ? '<p class="word-detail-example-th">' +
              escapeHtml(word.exampleTh) +
              "</p>"
            : "") +
          "</section>"
        : '<section class="word-detail-section word-detail-example" aria-label="ตัวอย่างประโยค">' +
          '<p class="word-detail-example-empty">ยังไม่มีตัวอย่างประโยคสำหรับคำนี้</p>' +
          "</section>";

    els.wordDetailContent.innerHTML =
      '<section class="word-detail-hero" aria-labelledby="word-detail-word-title">' +
      '<div class="word-detail-hero-top">' +
      '<span class="vocabulary-search-level word-detail-level" aria-label="ระดับ CEFR ' +
      escapeHtml(level) +
      '">' +
      escapeHtml(level) +
      "</span>" +
      '<div class="word-detail-mastery" aria-label="ความจำ: ' +
      escapeHtml(masteredLabel) +
      '">' +
      '<span class="mastery-dots" aria-hidden="true">' +
      masteryDotsHtml(mastery) +
      "</span>" +
      '<span class="mastery-text">' +
      escapeHtml(masteredLabel) +
      "</span>" +
      "</div>" +
      "</div>" +
      '<h3 class="word-detail-word" id="word-detail-word-title">' +
      escapeHtml(word.word) +
      "</h3>" +
      (phonetic
        ? '<p class="word-phonetic word-detail-phonetic">' +
          escapeHtml(phonetic) +
          "</p>"
        : "") +
      "</section>" +
      '<section class="word-detail-section word-detail-meaning" aria-labelledby="word-detail-meaning-title">' +
      '<h3 id="word-detail-meaning-title">ความหมายภาษาไทย</h3>' +
      '<p class="word-detail-meaning-text">' +
      escapeHtml(word.meaning || "—") +
      "</p>" +
      "</section>" +
      exampleHtml +
      wordNoteSectionHtml(word) +
      wordDetailTopicsHtml(word) +
      '<div class="word-detail-actions" role="group" aria-label="การจัดการคำศัพท์">' +
      '<button class="secondary-button word-detail-action word-detail-audio" type="button" data-speak="' +
      escapeHtml(word.word) +
      '" aria-label="ฟังเสียง ' +
      escapeHtml(word.word) +
      '">' +
      '<svg class="icon" aria-hidden="true"><use href="#i-volume-on"></use></svg>' +
      "<span>ฟังเสียง</span></button>" +
      favoriteToggleButtonHtml(word, {
        className: "secondary-button word-detail-action word-detail-favorite",
        label: true
      }) +
      '<button class="secondary-button word-detail-action word-detail-list-add" type="button" data-list-add="' +
      escapeHtml(word.id) +
      '" data-list-word="' +
      escapeHtml(word.word) +
      '" aria-label="เพิ่มคำว่า ' +
      escapeHtml(word.word) +
      ' ลงรายการ">' +
      '<svg class="icon" aria-hidden="true"><use href="#i-folder-plus"></use></svg>' +
      "<span>เพิ่มลงรายการ</span></button>" +
      "</div>";
  }

  function openWordDetails(wordId) {
    const word = wordById.get(wordId);
    if (!word) return;
    if (activeScreen === "search") {
      vocabularySearchReturnScrollY = window.scrollY || window.pageYOffset || 0;
    }
    flushVocabularySearchRecentSave();
    currentWordDetailId = word.id;
    wordNoteEditorId = null;
    Sound.click();
    cancelSpeech();
    renderWordDetail(word);
    showScreen("word", { history: "push", direction: "forward" });
    focusElementSoon(els.wordDetailTitle);
  }

  function startVocabularySearchFlashcards() {
    const matchingWords = vocabularySearchState.matches.slice(
      0,
      FLASH_SESSION_SIZE
    );
    if (!matchingWords.length) return;
    startFlashcards(
      matchingWords.map((word) => word.id),
      "all"
    );
  }

  function startVocabularySearchQuiz(modeOverride) {
    const matchingWords = vocabularySearchState.matches.slice(
      0,
      Math.min(getConfiguredQuizLength(), QUIZ_LENGTH)
    );
    if (!matchingWords.length) return;
    startQuiz("all", null, matchingWords, modeOverride, null, {
      fromSearch: true
    });
  }

  function returnToVocabularySearch() {
    flushVocabularySearchRecentSave();
    cancelSpeech();
    clearConfetti();
    if (goBackTo((entry) => entry.screen === "search")) return;
    showScreen("search", { history: "replace", direction: "back" });
    renderVocabularySearch();
    restoreVocabularySearchScroll();
    focusElementSoon(els.vocabularySearchTitle);
  }

  function renderFavorites() {
    const list = favoriteWords();
    const count = list.length;

    if (els.favoritesCountPill) {
      els.favoritesCountPill.textContent = formatNumber(count) + " คำ";
      els.favoritesCountPill.setAttribute(
        "aria-label",
        "จำนวนคำที่บันทึกไว้ " + formatNumber(count) + " คำ"
      );
    }
    if (els.favoritesQuickstart) {
      els.favoritesQuickstart.hidden = count === 0;
    }
    if (els.favoritesEmpty) {
      els.favoritesEmpty.hidden = count !== 0;
    }
    if (els.favoritesList) {
      els.favoritesList.hidden = count === 0;
      els.favoritesList.innerHTML = count
        ? list.map(favoriteRowHtml).join("")
        : "";
    }

    syncFavoritesEntry();
  }

  function openFavorites() {
    cancelSpeech();
    const fromFavorites = activeScreen === "favorites";
    showScreen("favorites", {
      history: fromFavorites ? "none" : "push",
      direction: "forward"
    });
    renderFavorites();

    focusElementSoon(els.favoritesTitle);
  }

  function startFavoritesFlash() {
    const list = favoriteWords();
    if (!list.length) {
      showToast("ยังไม่มีคำที่บันทึกไว้");
      return;
    }
    startFlashcards(list.map((word) => word.id), "all");
  }

  function startFavoritesQuiz(modeOverride) {
    const list = favoriteWords();
    if (!list.length) {
      showToast("ยังไม่มีคำที่บันทึกไว้");
      return;
    }
    startQuiz("all", null, list, modeOverride);
  }

  function listCardHtml(list, index) {
    const count = listWords(list).length;
    const tone = LIST_TONE_CLASSES[index % LIST_TONE_CLASSES.length];
    return (
      '<button class="list-card" type="button" data-list-open="' +
      escapeHtml(list.id) +
      '" style="--i:' +
      Math.min(index, STAGGER_CAP) +
      '" aria-label="เปิดรายการ ' +
      escapeHtml(list.name) +
      " " +
      formatNumber(count) +
      ' คำ">' +
      '<span class="list-card-icon ' +
      tone +
      '" aria-hidden="true"><svg class="icon"><use href="#i-folder"></use></svg></span>' +
      '<span class="list-card-name">' +
      escapeHtml(list.name) +
      "</span>" +
      '<span class="list-card-meta">' +
      formatNumber(count) +
      " คำ</span>" +
      '<span class="list-card-go" aria-hidden="true"><svg class="icon"><use href="#i-arrow-right"></use></svg></span>' +
      "</button>"
    );
  }

  function listWordRowHtml(word, index) {
    const phonetic = formatPhonetic(word.phonetic);
    const mastery = clamp(masteryOf(word.id), 0, 3);
    const masteredLabel = masteryLabel(mastery);

    return (
      '<article class="favorite-item" data-word-id="' +
      escapeHtml(word.id) +
      '" style="--i:' +
      Math.min(toNumber(index), STAGGER_CAP) +
      '">' +
      '<div class="favorite-copy">' +
      '<div class="favorite-word-row">' +
      '<h3 class="favorite-word">' +
      escapeHtml(word.word) +
      "</h3>" +
      wordNoteIndicatorHtml(word.id) +
      "</div>" +
      (phonetic
        ? '<p class="word-phonetic favorite-phonetic">' +
          escapeHtml(phonetic) +
          "</p>"
        : "") +
      '<p class="favorite-meaning">' +
      escapeHtml(word.meaning) +
      "</p>" +
      '<div class="favorite-mastery" aria-label="ความจำ: ' +
      escapeHtml(masteredLabel) +
      '">' +
      '<span class="mastery-dots" aria-hidden="true">' +
      masteryDotsHtml(mastery) +
      "</span>" +
      '<span class="mastery-text">' +
      escapeHtml(masteredLabel) +
      "</span>" +
      "</div>" +
      "</div>" +
      '<div class="favorite-actions">' +
      '<button class="mini-audio favorite-audio" type="button" data-speak="' +
      escapeHtml(word.word) +
      '" aria-label="ฟังเสียง ' +
      escapeHtml(word.word) +
      '">' +
      '<svg class="icon" aria-hidden="true"><use href="#i-volume-on"></use></svg>' +
      "</button>" +
      '<button class="mini-audio list-word-remove" type="button" data-list-remove-word="' +
      escapeHtml(word.id) +
      '" aria-label="นำคำว่า ' +
      escapeHtml(word.word) +
      ' ออกจากรายการ">' +
      '<svg class="icon" aria-hidden="true"><use href="#i-x"></use></svg>' +
      "</button>" +
      "</div>" +
      "</article>"
    );
  }

  function renderLists() {
    if (!els.listsGridView || !els.listDetailView) return;

    const activeList = listsState.activeListId
      ? listById(listsState.activeListId)
      : null;
    if (listsState.view === "detail" && !activeList) {
      listsState.view = "grid";
      listsState.activeListId = null;
    }
    const detail = listsState.view === "detail" && Boolean(activeList);

    els.listsGridView.hidden = detail;
    els.listDetailView.hidden = !detail;

    if (els.listsKicker) {
      els.listsKicker.textContent = detail
        ? "รายการของฉัน"
        : "รวมคำของฉันไว้เป็นรายการ";
    }
    if (els.listsTitle) {
      els.listsTitle.textContent = detail ? activeList.name : "รายการของฉัน";
    }
    if (els.listsBack) {
      els.listsBack.setAttribute(
        "aria-label",
        detail ? "กลับรายการของฉัน" : "กลับคลังคำศัพท์"
      );
    }

    if (!detail) {
      const count = state.lists.length;
      if (els.listsCountPill) {
        els.listsCountPill.textContent = formatNumber(count) + " รายการ";
        els.listsCountPill.setAttribute(
          "aria-label",
          "จำนวนรายการ " + formatNumber(count) + " รายการ"
        );
      }
      if (els.listsGrid) {
        els.listsGrid.hidden = count === 0;
        els.listsGrid.innerHTML = count
          ? state.lists.map(listCardHtml).join("")
          : "";
      }
      if (els.listsEmpty) els.listsEmpty.hidden = count !== 0;
    } else {
      const items = listWords(activeList);
      const wordCount = items.length;

      if (els.listsCountPill) {
        els.listsCountPill.textContent = formatNumber(wordCount) + " คำ";
        els.listsCountPill.setAttribute(
          "aria-label",
          "จำนวนคำในรายการ " + formatNumber(wordCount) + " คำ"
        );
      }
      if (els.listQuickstart) {
        els.listQuickstart.hidden = wordCount === 0;
      }
      if (els.listEmpty) {
        els.listEmpty.hidden = wordCount !== 0;
      }
      if (els.listWordList) {
        els.listWordList.hidden = wordCount === 0;
        els.listWordList.innerHTML = wordCount
          ? items.map(listWordRowHtml).join("")
          : "";
      }
    }

    syncListsEntry();
  }

  function openLists() {
    cancelSpeech();
    listsState.view = "grid";
    listsState.activeListId = null;
    const fromLists = activeScreen === "lists";
    showScreen("lists", {
      history: fromLists ? "none" : "push",
      direction: "forward"
    });
    renderLists();
    focusElementSoon(els.listsTitle);
  }

  function openListDetail(listId) {
    const list = listById(listId);
    if (!list) return;
    listsState.view = "detail";
    listsState.activeListId = list.id;
    renderLists();
    scrollToTopInstant();
    focusElementSoon(els.listsTitle);
  }

  function closeListDetail() {
    listsState.view = "grid";
    listsState.activeListId = null;
    renderLists();
    scrollToTopInstant();
    focusElementSoon(els.listsTitle);
  }

  function startListFlash(listId) {
    const list = listById(listId);
    const items = list ? listWords(list) : [];
    if (!items.length) {
      showToast("ยังไม่มีคำในรายการนี้");
      return;
    }
    startFlashcards(
      items.map((word) => word.id),
      "all",
      null,
      { listId: list.id }
    );
  }

  function startListQuiz(listId, modeOverride) {
    const list = listById(listId);
    const items = list ? listWords(list) : [];
    if (!items.length) {
      showToast("ยังไม่มีคำในรายการนี้");
      return;
    }
    startQuiz("all", null, items, modeOverride, list.id);
  }

  function renderListPickerOptions() {
    if (!els.listPickerOptions) return;
    const wordId = listPickerWordId;

    if (!state.lists.length) {
      els.listPickerOptions.innerHTML =
        '<p class="list-picker-empty">ยังไม่มีรายการ สร้างรายการแรกด้านล่างได้เลย</p>';
      return;
    }

    els.listPickerOptions.innerHTML = state.lists
      .map((list, index) => {
        const selected = listContainsWord(list, wordId);
        const count = listWords(list).length;
        const tone = LIST_TONE_CLASSES[index % LIST_TONE_CLASSES.length];
        return (
          '<button class="list-picker-option' +
          (selected ? " is-selected" : "") +
          '" type="button" data-list-picker-toggle="' +
          escapeHtml(list.id) +
          '" aria-pressed="' +
          String(selected) +
          '" aria-label="' +
          escapeHtml(
            (selected ? "นำออกจากรายการ " : "เพิ่มลงรายการ ") + list.name
          ) +
          '">' +
          '<span class="list-picker-icon ' +
          tone +
          '" aria-hidden="true"><svg class="icon"><use href="#i-folder"></use></svg></span>' +
          '<span class="list-picker-copy">' +
          '<span class="list-picker-name">' +
          escapeHtml(list.name) +
          "</span>" +
          '<span class="list-picker-count">' +
          formatNumber(count) +
          " คำ</span>" +
          "</span>" +
          '<span class="list-picker-check" aria-hidden="true">' +
          (selected
            ? '<svg class="icon"><use href="#i-check"></use></svg>'
            : "") +
          "</span>" +
          "</button>"
        );
      })
      .join("");
  }

  function openListPicker(wordId, trigger) {
    const word = wordById.get(wordId);
    if (!word) {
      showToast("ไม่พบคำนี้ในคลังคำ");
      return;
    }
    if (!els.listPickerModal) return;

    listPickerWordId = wordId;
    listModalLastFocus = trigger || document.activeElement;

    if (els.listPickerTitle) {
      els.listPickerTitle.textContent = "เพิ่ม “" + word.word + "” ลงรายการ";
    }
    if (els.listPickerCopy) {
      els.listPickerCopy.textContent =
        "เลือกได้หลายรายการ หรือสร้างรายการใหม่ให้คำนี้";
    }
    if (els.listPickerNewInput) els.listPickerNewInput.value = "";

    renderListPickerOptions();
    openModalLayer(els.listPickerModal);

    window.requestAnimationFrame(() => {
      if (
        !els.listPickerModal ||
        els.listPickerModal.hidden ||
        els.listPickerModal.classList.contains("is-closing")
      ) {
        return;
      }
      const firstOption = els.listPickerOptions
        ? els.listPickerOptions.querySelector("button")
        : null;
      const target = firstOption || els.listPickerNewInput;
      if (target) target.focus({ preventScroll: true });
    });
  }

  function closeListPicker(restoreFocus) {
    if (!els.listPickerModal || els.listPickerModal.hidden) return;
    if (els.listPickerModal.classList.contains("is-closing")) return;

    const lastFocus = listModalLastFocus;
    listPickerWordId = null;
    listModalLastFocus = null;

    if (
      restoreFocus !== false &&
      lastFocus &&
      typeof lastFocus.focus === "function"
    ) {
      lastFocus.focus();
    }
    closeModalLayer(els.listPickerModal);
  }

  function createListFromPicker() {
    if (!els.listPickerNewInput || !listPickerWordId) return;
    const name = normalizeListName(els.listPickerNewInput.value);
    if (!name) {
      showToast("ใส่ชื่อรายการก่อนนะ");
      els.listPickerNewInput.focus();
      return;
    }
    const word = wordById.get(listPickerWordId);
    if (!word) return;

    const list = createWordList(name, word.id);
    if (!list) return;

    els.listPickerNewInput.value = "";
    showToast("สร้างรายการ “" + list.name + "” และเพิ่มคำแล้ว");

    const row = els.listPickerOptions
      ? els.listPickerOptions.querySelector(
          '[data-list-picker-toggle="' + list.id + '"]'
        )
      : null;
    if (row) row.focus({ preventScroll: true });
  }

  function openListNameModal(mode, listId, trigger) {
    if (!els.listNameModal) return;
    const list = mode === "rename" && listId ? listById(listId) : null;
    if (mode === "rename" && !list) return;

    listNameMode = {
      mode: mode === "rename" ? "rename" : "create",
      listId: list ? list.id : null
    };
    listModalLastFocus = trigger || document.activeElement;

    if (els.listNameIconUse) {
      els.listNameIconUse.setAttribute(
        "href",
        list ? "#i-pencil" : "#i-folder-plus"
      );
    }
    if (els.listNameTitle) {
      els.listNameTitle.textContent = list
        ? "เปลี่ยนชื่อรายการ"
        : "สร้างรายการใหม่";
    }
    if (els.listNameCopy) {
      els.listNameCopy.textContent = list
        ? "ตั้งชื่อใหม่ให้รายการ “" + list.name + "”"
        : "ตั้งชื่อสั้น ๆ ที่ทำให้รู้ว่าอยากเก็บคำแบบไหนไว้ในรายการนี้";
    }
    if (els.listNameSaveLabel) {
      els.listNameSaveLabel.textContent = list ? "บันทึกชื่อ" : "สร้างรายการ";
    }
    if (els.listNameInput) els.listNameInput.value = list ? list.name : "";
    if (els.listNameError) {
      els.listNameError.textContent = "";
      els.listNameError.hidden = true;
    }

    openModalLayer(els.listNameModal);

    window.requestAnimationFrame(() => {
      if (
        !els.listNameInput ||
        !els.listNameModal ||
        els.listNameModal.hidden ||
        els.listNameModal.classList.contains("is-closing")
      ) {
        return;
      }
      els.listNameInput.focus({ preventScroll: true });
      els.listNameInput.select();
    });
  }

  function closeListNameModal(restoreFocus) {
    if (!els.listNameModal || els.listNameModal.hidden) return;
    if (els.listNameModal.classList.contains("is-closing")) return;

    const lastFocus = listModalLastFocus;
    listNameMode = null;
    listModalLastFocus = null;

    if (
      restoreFocus !== false &&
      lastFocus &&
      typeof lastFocus.focus === "function"
    ) {
      lastFocus.focus();
    }
    closeModalLayer(els.listNameModal);
  }

  function submitListNameModal() {
    if (!listNameMode) return;
    const name = normalizeListName(
      els.listNameInput ? els.listNameInput.value : ""
    );
    if (!name) {
      if (els.listNameError) {
        els.listNameError.textContent = "ใส่ชื่อรายการก่อนนะ";
        els.listNameError.hidden = false;
      }
      if (els.listNameInput) els.listNameInput.focus();
      return;
    }

    const mode = listNameMode.mode;
    const listId = listNameMode.listId;
    closeListNameModal(false);

    if (mode === "rename" && listId) {
      if (renameWordList(listId, name)) {
        showToast("เปลี่ยนชื่อรายการเป็น “" + name + "” แล้ว");
      }
    } else {
      const list = createWordList(name);
      if (list) showToast("สร้างรายการ “" + list.name + "” แล้ว");
    }
    focusElementSoon(els.listsTitle);
  }

  function openListDeleteConfirm(listId, trigger) {
    const list = listById(listId);
    if (!list) return;

    openStartConfirm({
      trigger: trigger || null,
      icon: "trash",
      title: "ลบรายการ “" + list.name + "”?",
      copy: "คำศัพท์ในรายการนี้จะยังอยู่ในคลังคำและรายการอื่นตามเดิม",
      confirmLabel: "ลบรายการ",
      rows: [
        { label: "รายการ", value: list.name },
        {
          label: "จำนวนคำ",
          value: formatNumber(listWords(list).length) + " คำ",
          highlight: true
        }
      ],
      action: function () {
        deleteWordList(list.id);
        focusElementSoon(els.listsTitle);
      }
    });
  }

  function handleListModalKeydown(event) {
    let openModal = null;
    if (
      els.listNameModal &&
      !els.listNameModal.hidden &&
      !els.listNameModal.classList.contains("is-closing")
    ) {
      openModal = els.listNameModal;
    } else if (
      els.listPickerModal &&
      !els.listPickerModal.hidden &&
      !els.listPickerModal.classList.contains("is-closing")
    ) {
      openModal = els.listPickerModal;
    }
    if (!openModal) return;

    if (event.key === "Escape") {
      event.preventDefault();
      if (openModal === els.listNameModal) closeListNameModal(true);
      else closeListPicker(true);
      return;
    }

    if (event.key !== "Tab") return;

    const focusable = $$(
      'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])',
      openModal
    );
    if (!focusable.length) return;

    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function topicFilteredWords(sortedWords, filter) {
    if (filter === "unseen") {
      return sortedWords.filter((word) => masteryOf(word.id) < 1);
    }
    if (filter === "known") {
      return sortedWords.filter((word) => masteryOf(word.id) >= 1);
    }
    return sortedWords.slice();
  }

  function wordMatchesTopicFilter(word) {
    if (topicState.filter === "unseen") return masteryOf(word.id) < 1;
    if (topicState.filter === "known") return masteryOf(word.id) >= 1;
    return true;
  }

  function topicEmptyMessage() {
    if (!topicState.sortedWords.length) return "ยังไม่มีคำในเรื่องนี้";
    if (topicState.filter === "known") {
      return "ยังไม่มีคำที่จำได้ในเรื่องนี้ กด “จำได้” ที่การ์ดเพื่อบันทึกคำที่แม่นแล้ว";
    }
    if (topicState.filter === "unseen") {
      return "ทุกคำในเรื่องนี้จำได้แล้ว! เก่งมาก";
    }
    return "ยังไม่มีคำในเรื่องนี้";
  }

  function renderTopicWordCards(list) {
    return list
      .map((word, index) => {
        const phonetic = formatPhonetic(word.phonetic);
        const level = LEVEL_ORDER.indexOf(word.level) !== -1 ? word.level : "";
        const mastery = clamp(masteryOf(word.id), 0, 3);
        const masteredLabel = masteryLabel(mastery);
        const wordLength = word.word.length;
        const wordClass =
          wordLength >= 12 ? " is-xlong" : wordLength >= 9 ? " is-long" : "";
        const hasExample = Boolean(word.example || word.exampleTh);

        return (
          '<article class="topic-card' +
          (mastery >= 1 ? " is-known" : "") +
          '" data-word-id="' +
          escapeHtml(word.id) +
          '" style="--i:' +
          Math.min(index, STAGGER_CAP) +
          '">' +
          '<div class="topic-card-stage">' +
          '<div class="topic-card-inner">' +
          '<div class="topic-card-face topic-card-front" data-topic-face="front">' +
          '<div class="topic-card-top">' +
          '<span class="topic-card-levels">' +
          (level
            ? '<span class="level-badge level-badge--' +
              level.toLowerCase() +
              '">' +
              escapeHtml(level) +
              "</span>"
            : "") +
          wordNoteIndicatorHtml(word.id) +
          "</span>" +
          favoriteToggleButtonHtml(word, {
            className: "mini-audio topic-card-favorite"
          }) +
          listAddButtonHtml(word, {
            className: "mini-audio topic-card-list"
          }) +
          '<button class="mini-audio topic-card-audio" type="button" data-speak="' +
          escapeHtml(word.word) +
          '" aria-label="ฟังเสียง ' +
          escapeHtml(word.word) +
          '">' +
          '<svg class="icon" aria-hidden="true"><use href="#i-volume-on"></use></svg>' +
          "</button>" +
          "</div>" +
          '<div class="topic-card-flip-area" role="button" tabindex="0" data-topic-flip aria-label="พลิกการ์ดคำว่า ' +
          escapeHtml(word.word) +
          '">' +
          '<p class="topic-card-word' +
          wordClass +
          '">' +
          escapeHtml(word.word) +
          "</p>" +
          (phonetic
            ? '<p class="word-phonetic topic-card-phonetic">' +
              escapeHtml(phonetic) +
              "</p>"
            : "") +
          '<span class="topic-card-hint"><svg class="icon" aria-hidden="true"><use href="#i-replay"></use></svg>แตะเพื่อพลิก</span>' +
          "</div>" +
          "</div>" +
          '<div class="topic-card-face topic-card-back" data-topic-face="back" aria-hidden="true">' +
          '<div class="topic-card-flip-area" role="button" tabindex="-1" data-topic-flip aria-label="พลิกกลับไปหน้าคำ">' +
          '<div class="topic-card-back-inner">' +
          '<p class="topic-card-meaning">' +
          escapeHtml(word.meaning) +
          "</p>" +
          (hasExample
            ? '<div class="topic-card-example">' +
              (word.example
                ? '<p class="topic-card-example-en">' +
                  escapeHtml(word.example) +
                  "</p>"
                : "") +
              (word.exampleTh
                ? '<p class="topic-card-example-th">' +
                  escapeHtml(word.exampleTh) +
                  "</p>"
                : "") +
              "</div>"
            : "") +
          '<span class="topic-card-hint">แตะเพื่อพลิกกลับ</span>' +
          "</div>" +
          "</div>" +
          "</div>" +
          "</div>" +
          "</div>" +
          '<div class="topic-card-actions">' +
          '<button class="topic-action topic-action-again" type="button" data-topic-answer="again">' +
          '<svg class="icon" aria-hidden="true"><use href="#i-replay"></use></svg>' +
          "<span>ยังไม่แม่น</span>" +
          "</button>" +
          '<button class="topic-action topic-action-known" type="button" data-topic-answer="known">' +
          '<svg class="icon" aria-hidden="true"><use href="#i-check"></use></svg>' +
          "<span>จำได้</span>" +
          "</button>" +
          "</div>" +
          '<div class="topic-card-mastery" aria-label="ความจำ: ' +
          escapeHtml(masteredLabel) +
          '">' +
          '<span class="mastery-dots" aria-hidden="true">' +
          masteryDotsHtml(mastery) +
          "</span>" +
          '<span class="mastery-text">' +
          escapeHtml(masteredLabel) +
          "</span>" +
          "</div>" +
          "</article>"
        );
      })
      .join("");
  }

  function setTopicCardFlipped(card, flipped) {
    if (!card) return;
    card.classList.toggle("is-flipped", flipped);

    const front = $('[data-topic-face="front"]', card);
    const back = $('[data-topic-face="back"]', card);

    if (front) {
      front.setAttribute("aria-hidden", flipped ? "true" : "false");
      const trigger = $("[data-topic-flip]", front);
      if (trigger) trigger.setAttribute("tabindex", flipped ? "-1" : "0");
      $$("button", front).forEach((button) => {
        button.setAttribute("tabindex", flipped ? "-1" : "0");
      });
    }

    if (back) {
      back.setAttribute("aria-hidden", flipped ? "false" : "true");
      const trigger = $("[data-topic-flip]", back);
      if (trigger) trigger.setAttribute("tabindex", flipped ? "0" : "-1");
    }
  }

  function toggleTopicCard(card) {
    if (!card) return;

    const flipped = !card.classList.contains("is-flipped");
    setTopicCardFlipped(card, flipped);
    Sound.flip();

    const active = document.activeElement;
    if (active && card.contains(active) && active.matches("[data-topic-flip]")) {
      const nextFace = flipped ? "back" : "front";
      const nextTrigger = $(
        '[data-topic-face="' + nextFace + '"] [data-topic-flip]',
        card
      );
      if (nextTrigger) nextTrigger.focus({ preventScroll: true });
    }
  }

  function removeTopicCard(card, word) {
    const index = topicState.visibleWords.findIndex(
      (item) => item.id === word.id
    );
    if (index !== -1) {
      topicState.visibleWords.splice(index, 1);
      if (index < topicState.renderedCount) {
        topicState.renderedCount = Math.max(0, topicState.renderedCount - 1);
      }
    }

    if (card && card.parentNode) card.parentNode.removeChild(card);

    if (!els.topicWordList) return;

    if (!topicState.visibleWords.length) {
      els.topicWordList.innerHTML =
        '<p class="topic-empty">' + escapeHtml(topicEmptyMessage()) + "</p>";
    } else if (topicState.renderedCount === 0) {
      appendTopicWordBatch();
    }
  }

  function handleTopicAnswer(card, answer) {
    if (!card || !els.topicWordList || !els.topicWordList.contains(card)) return;

    const word = wordById.get(card.dataset.wordId);
    if (!word) return;

    if (answer === "known") {
      adjustMastery(word.id, 1);
      Sound.correct();
    } else if (answer === "again") {
      setMastery(word.id, 0);
      Sound.wrong();
    } else {
      return;
    }

    const mastery = masteryOf(word.id);
    const masteredLabel = masteryLabel(mastery);

    card.classList.toggle("is-known", mastery >= 1);

    const dots = $(".mastery-dots", card);
    if (dots) dots.innerHTML = masteryDotsHtml(clamp(mastery, 0, 3));
    const label = $(".mastery-text", card);
    if (label) label.textContent = masteredLabel;
    const masteryRow = $(".topic-card-mastery", card);
    if (masteryRow) {
      masteryRow.setAttribute("aria-label", "ความจำ: " + masteredLabel);
    }

    if (wordMatchesTopicFilter(word)) {
      setTopicCardFlipped(card, false);
    } else {
      removeTopicCard(card, word);
    }

    updateTopicListFooter();
    refreshTopicStats();
  }

  function updateTopicListFooter() {
    const total = topicState.visibleWords.length;
    const remaining = Math.max(0, total - topicState.renderedCount);

    if (els.topicLoadMore) {
      els.topicLoadMore.hidden = remaining === 0;
      const label = els.topicLoadMore.querySelector("span");
      if (label) {
        label.textContent =
          remaining > 0
            ? "แสดงคำเพิ่ม (เหลือ " + formatNumber(remaining) + " คำ)"
            : "แสดงคำเพิ่ม";
      }
    }

    if (els.topicListEnd) {
      els.topicListEnd.hidden = remaining > 0 || total === 0;
      els.topicListEnd.textContent =
        remaining === 0 && total > 0
          ? (topicState.filter === "all"
              ? "ครบทุกคำในเรื่องนี้แล้ว • "
              : "ครบทุกคำในตัวกรองนี้แล้ว • ") +
            formatNumber(total) +
            " คำ"
          : "";
    }
  }

  function appendTopicWordBatch() {
    const total = topicState.visibleWords.length;
    const start = topicState.renderedCount;
    const end = Math.min(start + LIBRARY_WORD_BATCH, total);

    if (start >= end || !els.topicWordList) return;

    els.topicWordList.insertAdjacentHTML(
      "beforeend",
      renderTopicWordCards(topicState.visibleWords.slice(start, end))
    );
    topicState.renderedCount = end;
    updateTopicListFooter();
  }

  function syncTopicFilterUi(total, mastered) {
    if (!els.topicFilters) return;

    const totalCount =
      typeof total === "number" ? total : topicState.sortedWords.length;
    let masteredCount = mastered;

    if (typeof masteredCount !== "number") {
      masteredCount = 0;
      topicState.sortedWords.forEach((word) => {
        if (masteryOf(word.id) >= 1) masteredCount += 1;
      });
    }

    $$(".topic-filter", els.topicFilters).forEach((chip) => {
      const filterId = chip.dataset.topicFilter;
      const selected = filterId === topicState.filter;
      chip.classList.toggle("is-selected", selected);
      chip.setAttribute("aria-pressed", String(selected));

      const count = $(".topic-filter-count", chip);
      if (!count) return;

      if (filterId === "all") {
        count.textContent = formatNumber(totalCount);
      } else if (filterId === "known") {
        count.textContent = formatNumber(masteredCount);
      } else {
        count.textContent = formatNumber(
          Math.max(0, totalCount - masteredCount)
        );
      }
    });
  }

  function refreshTopicStats() {
    const total = topicState.sortedWords.length;
    let mastered = 0;

    topicState.sortedWords.forEach((word) => {
      if (masteryOf(word.id) >= 1) mastered += 1;
    });

    const percent = total ? Math.round((mastered / total) * 100) : 0;

    if (els.topicHeroMeta) {
      els.topicHeroMeta.textContent =
        formatNumber(total) +
        " คำ • แม่นแล้ว " +
        formatNumber(mastered) +
        " คำ";
    }
    if (els.topicHeroPercent) {
      els.topicHeroPercent.textContent = percent + "%";
    }
    if (els.topicHeroFill) {
      els.topicHeroFill.style.transform =
        "scaleX(" + (total ? mastered / total : 0) + ")";
    }
    updateTopicMasteryBadgeUi(topicState.topicId, total, mastered);
    const topic = LIBRARY_TOPIC_BY_ID.get(topicState.topicId);
    const levelFilter = state.levelFilter || "all";
    const practiceCount = topic ? topicPracticeWords(topic.id).length : 0;
    const quickStartDisabled =
      !topic || practiceCount === 0 || (bankLoading && levelFilter !== "all");

    [els.topicStartFlash, els.topicStartQuiz, els.topicStartMatch].forEach(
      (button) => {
        if (button) button.disabled = quickStartDisabled;
      }
    );

    if (topic) {
      const levelText =
        levelFilter === "all" ? "ทุกระดับ" : "ระดับ " + levelFilter;
      const setQuickLabel = (button, modeLabel) => {
        if (!button) return;
        button.setAttribute(
          "aria-label",
          modeLabel + "จากเรื่อง " + topic.label + " " + levelText
        );
      };
      setQuickLabel(els.topicStartFlash, "เริ่มการ์ดท่องจำ");
      setQuickLabel(els.topicStartQuiz, "เริ่มล่าคำศัพท์");
      setQuickLabel(els.topicStartMatch, "เริ่มจับคู่ศัพท์");
    }

    if (els.topicStudyNote) {
      if (bankLoading) {
        els.topicStudyNote.textContent =
          "กำลังโหลดคลังคำ 3,000+ รอสักครู่";
      } else if (practiceCount === 0) {
        els.topicStudyNote.textContent =
          levelFilter !== "all"
            ? "ไม่มีคำระดับ " +
              levelFilter +
              " ในเรื่องนี้ ลองเปลี่ยนระดับในหน้าแรก"
            : "ยังไม่มีคำในเรื่องนี้";
      } else if (levelFilter !== "all") {
        els.topicStudyNote.textContent =
          "ใช้เฉพาะคำระดับ " +
          levelFilter +
          " ในเรื่องนี้ " +
          formatNumber(practiceCount) +
          " คำ";
      } else {
        els.topicStudyNote.textContent =
          practiceCount > FLASH_SESSION_SIZE
            ? "เริ่มจาก 10 คำที่ยังไม่แม่นก่อน"
            : "มีคำให้ทวน " + formatNumber(practiceCount) + " คำในเรื่องนี้";
      }
    }
    syncTopicFilterUi(total, mastered);

    if (els.topicListCount) {
      const visibleCount =
        topicState.filter === "known"
          ? mastered
          : topicState.filter === "unseen"
            ? total - mastered
            : total;
      els.topicListCount.textContent =
        topicState.filter === "all"
          ? formatNumber(total) + " คำ"
          : formatNumber(visibleCount) + " จาก " + formatNumber(total) + " คำ";
    }
  }

  function renderTopicWordList() {
    const visible = topicFilteredWords(topicState.sortedWords, topicState.filter);
    topicState.visibleWords = visible;
    topicState.renderedCount = Math.min(visible.length, LIBRARY_WORD_BATCH);

    if (els.topicWordList) {
      if (!visible.length) {
        if (bankLoading) {
          els.topicWordList.setAttribute("aria-busy", "true");
          els.topicWordList.innerHTML = renderTopicWordSkeleton(2);
        } else {
          els.topicWordList.removeAttribute("aria-busy");
          els.topicWordList.innerHTML =
            '<p class="topic-empty">' + escapeHtml(topicEmptyMessage()) + "</p>";
        }
      } else {
        els.topicWordList.removeAttribute("aria-busy");
        els.topicWordList.innerHTML = renderTopicWordCards(
          visible.slice(0, topicState.renderedCount)
        );
      }
    }

    refreshTopicStats();
    updateTopicListFooter();
  }

  function renderTopicPage(topicId) {
    const topic = LIBRARY_TOPIC_BY_ID.get(topicId);
    if (!topic) return;

    const topicWords = wordsForLibraryTopic(topicId);
    const sortedWords = sortTopicWordsByLevel(topicWords);

    topicState.topicId = topicId;
    topicState.sortedWords = sortedWords;

    if (els.topicTitle) els.topicTitle.textContent = topic.label;
    if (els.topicCountPill) {
      els.topicCountPill.textContent = formatNumber(topicWords.length) + " คำ";
      els.topicCountPill.setAttribute(
        "aria-label",
        "จำนวน " + formatNumber(topicWords.length) + " คำในเรื่องนี้"
      );
    }
    if (els.topicHeroTitle) els.topicHeroTitle.textContent = topic.label;
    if (els.topicHeroIcon) {
      LIBRARY_TONES.forEach((tone) =>
        els.topicHeroIcon.classList.remove("tone-" + tone)
      );
      els.topicHeroIcon.classList.add("tone-" + topicTone(topic));
    }
    if (els.topicHeroUse) {
      els.topicHeroUse.setAttribute("href", "#i-" + topic.icon);
    }

    renderTopicWordList();
  }

  function topicPracticeEmptyMessage(topic) {
    if (state.levelFilter !== "all") {
      return (
        "ไม่มีคำระดับ " +
        state.levelFilter +
        " ในเรื่อง " +
        topic.label +
        " ลองเปลี่ยนระดับดูนะ"
      );
    }
    return "ยังไม่มีคำในเรื่อง" + topic.label;
  }

  function startTopicStudy(topicId) {
    const topic = LIBRARY_TOPIC_BY_ID.get(topicId);
    if (!topic) return;

    if (bankLoading && state.levelFilter !== "all") {
      showToast("กำลังโหลดคลังคำ 3,000+ รอสักครู่นะ");
      return;
    }

    const list = topicPracticeWords(topicId);
    if (!list.length) {
      showToast(topicPracticeEmptyMessage(topic));
      return;
    }

    const pickedIds = list
      .slice()
      .sort((first, second) => {
        const masteryDifference =
          masteryOf(first.id) - masteryOf(second.id);
        if (masteryDifference !== 0) return masteryDifference;

        const levelDifference =
          levelRank(first.level) - levelRank(second.level);
        if (levelDifference !== 0) return levelDifference;

        return first.word
          .toLowerCase()
          .localeCompare(second.word.toLowerCase());
      })
      .slice(0, FLASH_SESSION_SIZE)
      .map((word) => word.id);

    startFlashcards(pickedIds, "all", topicId);
  }

  function startTopicQuiz(topicId) {
    startQuiz("all", topicId);
  }

  function startTopicMatch(topicId) {
    startMatch("all", topicId);
  }

  function levelLabelForStartConfirm(levelFilter) {
    if (!levelFilter || levelFilter === "all") return "ทุกระดับ";
    const level = getLevelConfig(levelFilter);
    return level.short + " " + level.label;
  }

  function syncModalOpenClass() {
    const anyOpen =
      (els.resetModal && !els.resetModal.hidden) ||
      (els.restoreModal && !els.restoreModal.hidden) ||
      (els.startConfirmModal && !els.startConfirmModal.hidden) ||
      (els.listPickerModal && !els.listPickerModal.hidden) ||
      (els.listNameModal && !els.listNameModal.hidden) ||
      (els.quizSettings && els.quizSettings.open) ||
      (els.achievementShareDialog && els.achievementShareDialog.open);
    document.body.classList.toggle("modal-open", Boolean(anyOpen));
  }

  function openModalLayer(modal) {
    if (!modal) return;
    modalTokens.set(modal, (modalTokens.get(modal) || 0) + 1);
    const timer = modalTimers.get(modal);
    if (timer) {
      window.clearTimeout(timer);
      modalTimers.delete(modal);
    }
    modal.classList.remove("is-closing");
    modal.hidden = false;
    // Force a style flush so the entrance transition runs on reopen.
    void modal.offsetWidth;
    modal.classList.add("is-open");
    document.body.classList.add("modal-open");
  }

  function closeModalLayer(modal, onClosed) {
    if (!modal || modal.hidden) {
      if (typeof onClosed === "function") onClosed();
      return;
    }
    if (modal.classList.contains("is-closing")) return;

    const token = (modalTokens.get(modal) || 0) + 1;
    modalTokens.set(modal, token);
    modal.classList.remove("is-open");
    modal.classList.add("is-closing");

    const finish = () => {
      if (modalTokens.get(modal) !== token) return;
      const timer = modalTimers.get(modal);
      if (timer) {
        window.clearTimeout(timer);
        modalTimers.delete(modal);
      }
      modal.hidden = true;
      modal.classList.remove("is-closing", "is-open");
      syncModalOpenClass();
      if (typeof onClosed === "function") onClosed();
    };

    if (reducedMotion) {
      finish();
      return;
    }

    const timer = window.setTimeout(finish, MODAL_CLOSE_MS);
    modalTimers.set(modal, timer);
  }

  function closeOpenModalsImmediately() {
    if (els.quizSettings && els.quizSettings.open) els.quizSettings.close();
    if (
      els.achievementShareDialog &&
      els.achievementShareDialog.open &&
      typeof els.achievementShareDialog.close === "function"
    ) {
      els.achievementShareDialog.close();
    }
    releaseAchievementShareSession();
    [
      els.resetModal,
      els.restoreModal,
      els.startConfirmModal,
      els.listPickerModal,
      els.listNameModal
    ].forEach((modal) => {
      if (!modal) return;
      modalTokens.set(modal, (modalTokens.get(modal) || 0) + 1);
      const timer = modalTimers.get(modal);
      if (timer) {
        window.clearTimeout(timer);
        modalTimers.delete(modal);
      }
      modal.hidden = true;
      modal.classList.remove("is-open", "is-closing");
    });
    resetLastFocus = null;
    restoreLastFocus = null;
    pendingRestoreState = null;
    startConfirmAction = null;
    startConfirmLastFocus = null;
    listPickerWordId = null;
    listNameMode = null;
    listModalLastFocus = null;
    document.body.classList.remove("modal-open");
  }

  function openStartConfirm(options) {
    if (
      !els.startConfirmModal ||
      !options ||
      typeof options.action !== "function"
    ) {
      return;
    }

    startConfirmAction = options.action;
    startConfirmLastFocus = options.trigger || document.activeElement;

    if (els.startConfirmIconUse) {
      els.startConfirmIconUse.setAttribute(
        "href",
        "#i-" + (options.icon || "target")
      );
    }
    if (els.startConfirmTitle) {
      els.startConfirmTitle.textContent =
        options.title || "ยืนยันก่อนเริ่มเกม?";
    }
    if (els.startConfirmCopy) {
      els.startConfirmCopy.textContent =
        options.copy ||
        "ตรวจสอบหมวด ระดับคำ และความยากของรอบนี้ แล้วกดยืนยันเพื่อเริ่มได้เลย";
    }
    if (els.startConfirmAcceptLabel) {
      els.startConfirmAcceptLabel.textContent =
        options.confirmLabel || "ยืนยัน เริ่มเกม";
    }
    if (els.startConfirmSummary) {
      const rows = Array.isArray(options.rows) ? options.rows : [];
      els.startConfirmSummary.innerHTML = rows
        .map(
          (row) =>
            '<div class="start-confirm-row' +
            (row.highlight ? " is-highlight" : "") +
            '">' +
            "<dt>" +
            escapeHtml(row.label) +
            "</dt>" +
            "<dd>" +
            escapeHtml(row.value) +
            "</dd>" +
            "</div>"
        )
        .join("");
    }
    if (els.startConfirmNote) {
      const note = options.note ? String(options.note) : "";
      els.startConfirmNote.hidden = !note;
      els.startConfirmNote.textContent = note;
    }

    openModalLayer(els.startConfirmModal);

    if (els.startConfirmAccept) els.startConfirmAccept.focus();
  }

  function closeStartConfirm(restoreFocus) {
    if (!els.startConfirmModal || els.startConfirmModal.hidden) return;
    if (els.startConfirmModal.classList.contains("is-closing")) return;

    const lastFocus = startConfirmLastFocus;
    startConfirmAction = null;
    startConfirmLastFocus = null;

    if (
      restoreFocus !== false &&
      lastFocus &&
      typeof lastFocus.focus === "function"
    ) {
      lastFocus.focus();
    }
    closeModalLayer(els.startConfirmModal);
  }

  function acceptStartConfirm() {
    const action = startConfirmAction;
    if (!action) return;
    closeStartConfirm(true);
    action();
  }

  function handleStartConfirmKeydown(event) {
    if (!els.startConfirmModal || els.startConfirmModal.hidden) return;
    if (els.startConfirmModal.classList.contains("is-closing")) return;

    if (event.key === "Escape") {
      event.preventDefault();
      closeStartConfirm(true);
      return;
    }

    if (event.key !== "Tab") return;

    const focusable = $$("button:not([disabled])", els.startConfirmModal);
    if (!focusable.length) return;

    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function openHomeModeConfirm(mode, trigger) {
    const categoryId = activeCategory;
    const categoryName =
      categoryId === "all" ? "ทั้งหมด" : categoryLabel(categoryId);
    const levelText = levelLabelForStartConfirm(state.levelFilter);
    const available = selectedWords(categoryId).length;

    if (mode === "quiz") {
      const difficulty = getDifficulty();
      const quizMode = getQuizMode();
      openStartConfirm({
        trigger: trigger || null,
        icon: quizModeIcon(quizMode.id),
        title: "ยืนยันเริ่มล่าคำศัพท์?",
        rows: [
          { label: "หมวดคำ", value: categoryName },
          { label: "ระดับคำ", value: levelText },
          {
            label: "ความยาก",
            value:
              difficulty.label +
              " • " +
              difficulty.seconds +
              " วิ • " +
              difficulty.optionCount +
              " ตัวเลือก",
            highlight: true
          },
          { label: "รูปแบบคำถาม", value: quizMode.label + " • " + quizMode.hint },
          { label: "จำนวนข้อ", value: quizRunCountLabel(available) }
        ],
        action: function () {
          startQuiz(categoryId);
        }
      });
      return;
    }

    if (mode === "sentence") {
      const sentencePool = selectedWords(categoryId);
      const sentenceAvailable = countSentenceEligible(
        sentencePool,
        getConfiguredQuizLength()
      );
      if (!sentenceAvailable) {
        showToast(
          state.levelFilter !== "all"
            ? "ไม่มีประโยคตัวอย่างในระดับนี้ ลองเปลี่ยนระดับดูนะ"
            : "ไม่มีประโยคตัวอย่างในหมวดนี้"
        );
        return;
      }
      const difficulty = getDifficulty();
      openStartConfirm({
        trigger: trigger || null,
        icon: "pencil",
        title: "ยืนยันเริ่มเติมคำในประโยค?",
        rows: [
          { label: "หมวดคำ", value: categoryName },
          { label: "ระดับคำ", value: levelText },
          {
            label: "ความยาก",
            value:
              difficulty.label +
              " • " +
              difficulty.seconds +
              " วิ • " +
              difficulty.optionCount +
              " ตัวเลือก",
            highlight: true
          },
          { label: "รูปแบบ", value: "เติมคำในประโยคตัวอย่างสองภาษา" },
          { label: "จำนวนข้อ", value: sentenceAvailable + " ข้อ" }
        ],
        action: function () {
          startQuiz(categoryId, null, null, "sentence");
        }
      });
      return;
    }

    if (mode === "flash") {
      openStartConfirm({
        trigger: trigger || null,
        icon: "cards",
        title: "ยืนยันเริ่มการ์ดท่องจำ?",
        rows: [
          { label: "หมวดคำ", value: categoryName },
          { label: "ระดับคำ", value: levelText },
          {
            label: "รูปแบบ",
            value:
              "การ์ด " +
              Math.min(FLASH_SESSION_SIZE, available) +
              " ใบ • เริ่มจากคำที่ยังไม่แม่นก่อน",
            highlight: true
          }
        ],
        action: function () {
          startFlashcards(null, categoryId);
        }
      });
      return;
    }

    if (mode === "match") {
      openStartConfirm({
        trigger: trigger || null,
        icon: "grid",
        title: "ยืนยันเริ่มจับคู่ศัพท์?",
        rows: [
          { label: "หมวดคำ", value: categoryName },
          { label: "ระดับคำ", value: levelText },
          {
            label: "รูปแบบ",
            value:
              "จับคู่ " +
              Math.min(MATCH_PAIRS, available) +
              " คู่ • คำอังกฤษกับความหมายไทย",
            highlight: true
          }
        ],
        action: function () {
          startMatch(categoryId);
        }
      });
    }
  }

  function openTopicModeConfirm(topicId, mode, trigger) {
    const topic = LIBRARY_TOPIC_BY_ID.get(topicId);
    if (!topic) return;

    const levelFilter = state.levelFilter || "all";
    const levelText =
      levelFilter === "all" ? "ทุกระดับ" : levelLabelForStartConfirm(levelFilter);
    const available = topicPracticeWords(topicId).length;

    if (!available) {
      showToast(topicPracticeEmptyMessage(topic));
      return;
    }

    const scopeNote =
      "รอบนี้จะใช้เฉพาะคำในเรื่อง " +
      topic.label +
      (levelFilter === "all" ? "" : " ระดับ " + levelFilter) +
      " เท่านั้น";

    if (mode === "quiz") {
      const difficulty = getDifficulty();
      const quizMode = getQuizMode();
      openStartConfirm({
        trigger: trigger || null,
        icon: quizModeIcon(quizMode.id),
        title: "ยืนยันเริ่มล่าคำศัพท์?",
        rows: [
          { label: "เรื่อง", value: topic.label },
          { label: "ระดับคำ", value: levelText },
          {
            label: "ความยาก",
            value:
              difficulty.label +
              " • " +
              difficulty.seconds +
              " วิ • " +
              difficulty.optionCount +
              " ตัวเลือก",
            highlight: true
          },
          { label: "รูปแบบคำถาม", value: quizMode.label + " • " + quizMode.hint },
          { label: "จำนวนข้อ", value: quizRunCountLabel(available) }
        ],
        note: scopeNote,
        action: function () {
          startTopicQuiz(topicId);
        }
      });
      return;
    }

    if (mode === "match") {
      openStartConfirm({
        trigger: trigger || null,
        icon: "grid",
        title: "ยืนยันเริ่มจับคู่ศัพท์?",
        rows: [
          { label: "เรื่อง", value: topic.label },
          { label: "ระดับคำ", value: levelText },
          {
            label: "รูปแบบ",
            value:
              "จับคู่ " +
              Math.min(MATCH_PAIRS, available) +
              " คู่ • คำอังกฤษกับความหมายไทย",
            highlight: true
          }
        ],
        note: scopeNote,
        action: function () {
          startTopicMatch(topicId);
        }
      });
      return;
    }

    openStartConfirm({
      trigger: trigger || null,
      icon: "cards",
      title: "ยืนยันทบทวนเรื่อง " + topic.label + "?",
      rows: [
        { label: "เรื่อง", value: topic.label },
        { label: "ระดับคำ", value: levelText },
        {
          label: "รูปแบบ",
          value:
            "การ์ดท่องจำ " +
            Math.min(FLASH_SESSION_SIZE, available) +
            " ใบ • เริ่มจากคำที่ยังไม่แม่นก่อน",
          highlight: true
        }
      ],
      note: scopeNote,
      action: function () {
        startTopicStudy(topicId);
      }
    });
  }

  function openTopicStudyConfirm(topicId, trigger) {
    openTopicModeConfirm(topicId, "flash", trigger);
  }

  function openResetModal() {
    if (!els.resetModal) return;
    resetLastFocus = document.activeElement;
    openModalLayer(els.resetModal);
    window.requestAnimationFrame(() => {
      if (
        els.resetCancel &&
        els.resetModal &&
        !els.resetModal.hidden &&
        !els.resetModal.classList.contains("is-closing")
      ) {
        els.resetCancel.focus();
      }
    });
  }

  function closeResetModal(restoreFocus) {
    if (!els.resetModal || els.resetModal.hidden) return;
    if (els.resetModal.classList.contains("is-closing")) return;

    const lastFocus = resetLastFocus;
    resetLastFocus = null;

    if (
      restoreFocus !== false &&
      lastFocus &&
      typeof lastFocus.focus === "function"
    ) {
      lastFocus.focus();
    }
    closeModalLayer(els.resetModal);
  }

  function backupFileName() {
    return "wordpop-backup-" + todayKey() + ".json";
  }

  function exportProgressBackup() {
    try {
      normalizeState();
      const payload = JSON.stringify(state, null, 2);
      const blob = new Blob([payload], { type: "application/json" });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = backupFileName();
      link.style.display = "none";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(() => window.URL.revokeObjectURL(url), 5000);
      showToast("ส่งออกไฟล์สำรองแล้ว");
    } catch (error) {
      showToast("ส่งออกไฟล์สำรองไม่สำเร็จ");
    }
  }

  function parseBackupText(text) {
    if (typeof text !== "string" || !text.trim()) return null;
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch (error) {
      return null;
    }
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return null;
    }
    if (typeof parsed.xp !== "number" || !Number.isFinite(parsed.xp)) {
      return null;
    }
    if (
      !parsed.mastery ||
      typeof parsed.mastery !== "object" ||
      Array.isArray(parsed.mastery)
    ) {
      return null;
    }
    return normalizeSavedState(parsed);
  }

  function readBackupFile(file) {
    if (file && typeof file.text === "function") return file.text();
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(reader.error || new Error("read-failed"));
      reader.readAsText(file);
    });
  }

  function backupSummaryHtml(restoredState) {
    const rows = [
      { label: "XP ทั้งหมด", value: formatNumber(restoredState.xp) + " XP" },
      {
        label: "คำที่แม่นแล้ว",
        value: formatNumber(Object.keys(restoredState.mastery).length) + " คำ"
      },
      {
        label: "คำที่บันทึกไว้",
        value: formatNumber(restoredState.favorites.length) + " คำ"
      },
      {
        label: "รายการของฉัน",
        value: formatNumber(restoredState.lists.length) + " รายการ"
      }
    ];
    return rows
      .map(
        (row) =>
          '<div class="restore-row"><dt>' +
          escapeHtml(row.label) +
          "</dt><dd>" +
          escapeHtml(row.value) +
          "</dd></div>"
      )
      .join("");
  }

  function openRestoreModal(restoredState) {
    if (!els.restoreModal || !restoredState) return;
    pendingRestoreState = restoredState;
    restoreLastFocus = document.activeElement;
    if (els.restoreSummary) {
      els.restoreSummary.innerHTML = backupSummaryHtml(restoredState);
    }
    openModalLayer(els.restoreModal);
    window.requestAnimationFrame(() => {
      if (
        els.restoreCancel &&
        els.restoreModal &&
        !els.restoreModal.hidden &&
        !els.restoreModal.classList.contains("is-closing")
      ) {
        els.restoreCancel.focus();
      }
    });
  }

  function closeRestoreModal(restoreFocus) {
    if (!els.restoreModal || els.restoreModal.hidden) return;
    if (els.restoreModal.classList.contains("is-closing")) return;

    const lastFocus = restoreLastFocus;
    pendingRestoreState = null;
    restoreLastFocus = null;

    if (
      restoreFocus !== false &&
      lastFocus &&
      typeof lastFocus.focus === "function"
    ) {
      lastFocus.focus();
    }
    closeModalLayer(els.restoreModal);
  }

  function handleBackupFileChosen(file) {
    if (!file) return;
    readBackupFile(file)
      .then((text) => {
        const restored = parseBackupText(text);
        if (!restored) {
          showToast("ไฟล์สำรองไม่ถูกต้อง");
          return;
        }
        openRestoreModal(restored);
      })
      .catch(() => {
        showToast("อ่านไฟล์สำรองไม่สำเร็จ");
      });
  }

  function confirmRestoreProgress() {
    const restored = pendingRestoreState;
    if (!restored) return;
    pendingRestoreState = null;
    state = restored;
    normalizeState();
    const now = new Date();
    progressMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    selectedProgressDate = todayKey(now);
    closeRestoreModal(true);
    evaluateDailyQuests();
    renderHome();
    renderGoal();
    renderDailyQuestsCard();
    renderMonthlyProgress();
    showToast("กู้คืนความคืบหน้าแล้ว");
  }

  function handleRestoreModalKeydown(event) {
    if (!els.restoreModal || els.restoreModal.hidden) return;
    if (els.restoreModal.classList.contains("is-closing")) return;

    if (event.key === "Escape") {
      event.preventDefault();
      closeRestoreModal(true);
      return;
    }

    if (event.key !== "Tab") return;

    const focusable = $$(
      'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])',
      els.restoreModal
    );

    if (!focusable.length) return;

    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function handleModalKeydown(event) {
    if (!els.resetModal || els.resetModal.hidden) return;
    if (els.resetModal.classList.contains("is-closing")) return;

    if (event.key === "Escape") {
      event.preventDefault();
      closeResetModal(true);
      return;
    }

    if (event.key !== "Tab") return;

    const focusable = $$(
      'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])',
      els.resetModal
    );

    if (!focusable.length) return;

    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function findTargetInSentence(sentence, word) {
    const text = String(sentence || "");
    const targetRaw = String(word || "").trim();
    if (!text || !targetRaw) return null;

    const lowerText = text.toLowerCase();
    const boundary = /[A-Za-z0-9'-]/;
    const lowerTarget = targetRaw.toLowerCase();
    let searchFrom = 0;

    while (searchFrom <= lowerText.length - lowerTarget.length) {
      const index = lowerText.indexOf(lowerTarget, searchFrom);
      if (index === -1) break;
      const before = index > 0 ? text.charAt(index - 1) : "";
      const end = index + lowerTarget.length;
      const after = end < text.length ? text.charAt(end) : "";
      if (!boundary.test(before) && !boundary.test(after)) {
        return { start: index, end: end };
      }
      searchFrom = index + 1;
    }

    const collapsed = targetRaw.replace(/\s+/g, " ");
    if (collapsed !== targetRaw) {
      return findTargetInSentence(text, collapsed);
    }
    return null;
  }

  function sentenceExampleData(word) {
    if (!word || !word.word || !word.example || !word.exampleTh) return null;
    const match = findTargetInSentence(word.example, word.word);
    if (!match) return null;

    const before = word.example.slice(0, match.start);
    const after = word.example.slice(match.end);
    const blankText = "________";

    return {
      sentence: word.example,
      sentenceTh: word.exampleTh,
      blankedSentence: before + blankText + after,
      spokenBlanked: before + " ช่องว่าง " + after,
      blankedHtml:
        escapeHtml(before) +
        '<span class="question-blank" aria-hidden="true">' +
        blankText +
        "</span>" +
        escapeHtml(after)
    };
  }

  function countSentenceEligible(pool, limit) {
    if (!Array.isArray(pool) || !pool.length) return 0;
    const max =
      limit === undefined
        ? QUIZ_LENGTH
        : Math.max(1, Math.floor(toNumber(limit)));
    let count = 0;
    for (let index = 0; index < pool.length; index += 1) {
      if (count >= max) break;
      if (sentenceExampleData(pool[index])) count += 1;
    }
    return count;
  }

  function buildSentenceQuizDeck(pool, optionCount, random, limit) {
    const eligible = [];
    (pool || []).forEach((word) => {
      const exampleData = sentenceExampleData(word);
      if (exampleData) eligible.push({ word: word, data: exampleData });
    });

    const max =
      limit === undefined
        ? QUIZ_LENGTH
        : Math.max(1, Math.floor(toNumber(limit)));
    const picked = shuffle(eligible, random).slice(0, max);
    const distractorsNeeded = Math.max(1, (optionCount || 4) - 1);
    const keyOf = (value) => String(value || "").trim().toLowerCase();
    const poolCandidates = shuffle(eligible.map((entry) => entry.word), random);
    const bankCandidates = shuffle(words, random);

    return picked.map((entry) => {
      const word = entry.word;
      const seenWords = new Set([keyOf(word.word)]);
      const distractors = [];
      const candidates = poolCandidates.concat(bankCandidates);

      for (let index = 0; index < candidates.length; index += 1) {
        if (distractors.length >= distractorsNeeded) break;
        const candidate = candidates[index];
        if (!candidate || candidate.id === word.id) continue;
        const candidateKey = keyOf(candidate.word);
        if (!candidateKey || seenWords.has(candidateKey)) continue;
        if (findTargetInSentence(entry.data.sentence, candidate.word)) {
          continue;
        }
        seenWords.add(candidateKey);
        distractors.push(candidate);
      }

      const options = shuffle(
        [{ text: word.word, correct: true }].concat(
          distractors.map((candidate) => ({
            text: candidate.word,
            correct: false
          }))
        ),
        random
      );

      return {
        word: word,
        options: options,
        sentence: entry.data.sentence,
        sentenceTh: entry.data.sentenceTh,
        blankedSentence: entry.data.blankedSentence,
        spokenBlanked: entry.data.spokenBlanked,
        blankedHtml: entry.data.blankedHtml
      };
    });
  }

  function buildQuizDeck(pool, optionCount, mode, random, pickedWords, limit) {
    const max =
      limit === undefined
        ? QUIZ_LENGTH
        : Math.max(1, Math.floor(toNumber(limit)));
    const picked = Array.isArray(pickedWords)
      ? pickedWords.slice()
      : shuffle(pool, random).slice(0, max);
    const distractorsNeeded = Math.max(1, (optionCount || 4) - 1);
    const reverse = mode === "reverse" || mode === "typed";
    const keyOf = (value) => String(value || "").trim().toLowerCase();

    return picked.map((word) => {
      const poolPeers = pool.filter(
        (candidate) => candidate.id !== word.id
      );
      const sameLevel = words.filter(
        (candidate) =>
          candidate.id !== word.id && candidate.level === word.level
      );
      const otherLevels = words.filter(
        (candidate) =>
          candidate.id !== word.id && candidate.level !== word.level
      );

      const seenMeanings = new Set([keyOf(word.meaning)]);
      const seenWords = new Set([keyOf(word.word)]);
      const distractors = [];
      const candidates = shuffle(poolPeers, random).concat(
        shuffle(sameLevel, random),
        shuffle(otherLevels, random)
      );

      for (let index = 0; index < candidates.length; index += 1) {
        if (distractors.length >= distractorsNeeded) break;
        const candidate = candidates[index];
        const candidateMeaning = keyOf(candidate.meaning);
        const candidateWord = keyOf(candidate.word);
        if (reverse) {
          if (
            seenWords.has(candidateWord) ||
            seenMeanings.has(candidateMeaning)
          ) {
            continue;
          }
          seenWords.add(candidateWord);
          seenMeanings.add(candidateMeaning);
        } else {
          if (seenMeanings.has(candidateMeaning)) continue;
          seenMeanings.add(candidateMeaning);
        }
        distractors.push(candidate);
      }

      const options = shuffle(
        [{ text: reverse ? word.word : word.meaning, correct: true }].concat(
          distractors.map((candidate) => ({
            text: reverse ? candidate.word : candidate.meaning,
            correct: false
          }))
        ),
        random
      );

      return { word: word, options: options };
    });
  }

  function startQuiz(categoryId, topicId, poolOverride, modeOverride, sourceListId, options) {
    const topic = topicId ? LIBRARY_TOPIC_BY_ID.get(topicId) : null;
    if (topicId && !topic) return;

    const fromSearch = Boolean(options && options.fromSearch);
    const customPool = Array.isArray(poolOverride) ? poolOverride.slice() : null;
    const listId =
      sourceListId && listById(sourceListId) ? sourceListId : null;
    const mode =
      modeOverride === "sentence" || QUIZ_MODES[modeOverride]
        ? modeOverride
        : getQuizMode().id;

    const requestedCategory = categoryId || activeCategory;
    const category = topic
      ? "all"
      : categoryById.has(requestedCategory)
        ? requestedCategory
        : "all";

    if (!customPool && bankLoading && state.levelFilter !== "all") {
      showToast("กำลังโหลดคลังคำ 3,000+ รอสักครู่");
      return;
    }

    cancelSpeech();
    clearConfetti();
    stopQuizTimer();
    stopMatchTimer();
    clearMatchPending();

    const pool = customPool
      ? customPool
      : topic
        ? topicPracticeWords(topic.id)
        : selectedWords(category);
    const difficulty = getDifficulty();
    const runMode =
      mode !== "sentence" &&
      getQuizRunMode().id === "endless"
        ? "endless"
        : "standard";
    const deckLimit = getConfiguredQuizLength();
    let endlessRemaining = [];
    let deck;

    if (runMode === "endless") {
      endlessRemaining = shuffle(pool);
      const firstBatch = endlessRemaining.splice(0, QUIZ_LENGTH);
      deck = buildQuizDeck(
        pool,
        difficulty.optionCount,
        mode,
        null,
        firstBatch
      );
    } else {
      deck =
        mode === "sentence"
          ? buildSentenceQuizDeck(
              pool,
              difficulty.optionCount,
              null,
              deckLimit
            )
          : buildQuizDeck(
              pool,
              difficulty.optionCount,
              mode,
              null,
              null,
              deckLimit
            );
    }

    if (!deck.length) {
      showToast(
        mode === "sentence"
          ? state.levelFilter !== "all"
            ? "ไม่มีประโยคตัวอย่างในระดับนี้ ลองเปลี่ยนระดับดูนะ"
            : "ไม่มีประโยคตัวอย่างในหมวดนี้"
          : customPool
            ? listId
              ? "ยังไม่มีคำในรายการนี้"
              : "ยังไม่มีคำที่บันทึกไว้"
            : topic
              ? topicPracticeEmptyMessage(topic)
              : state.levelFilter !== "all"
                ? "ไม่มีคำในระดับนี้ ลองเปลี่ยนระดับดูนะ"
                : "ยังไม่มีคำในหมวดนี้"
      );
      return;
    }

    const origin = currentOrigin();

    quiz.active = true;
    quiz.category = category;
    quiz.topicId = topic ? topic.id : null;
    quiz.favoritesOnly = Boolean(customPool) && !listId && !fromSearch;
    quiz.listId = listId;
    quiz.origin = origin;
    quiz.mode = mode;
    quiz.runMode = runMode;
    quiz.fromSearch = fromSearch;
    quiz.sourcePool = pool.slice();
    quiz.endlessRemaining = endlessRemaining;
    quiz.lastWordId = null;
    quiz.deck = deck;
    quiz.index = 0;
    quiz.answeredCount = 0;
    quiz.attemptedCount = 0;
    quiz.optionCount = difficulty.optionCount;
    quiz.correct = 0;
    quiz.combo = 0;
    quiz.bestCombo = 0;
    quiz.xpEarned = 0;
    quiz.answered = false;
    quiz.missed = [];
    quiz.timerId = null;
    quiz.deadline = 0;
    quiz.seconds = difficulty.seconds;
    quiz.baseXp = difficulty.baseXp;
    quiz.difficulty = difficulty.id;
    quiz.timeLeft = difficulty.seconds;
    quiz.pendingGain = 0;
    quiz.selectedIndex = -1;
    quiz.lastTickSecond = -1;

    if (els.quizXpLive) els.quizXpLive.textContent = "+0";
    if (els.quizTitle) {
      const title =
        mode === "sentence"
          ? "เติมคำในประโยค"
          : mode === "text"
            ? "ล่าคำศัพท์"
            : "ล่าคำศัพท์ • " + QUIZ_MODES[mode].label;
      els.quizTitle.textContent =
        title + (quiz.runMode === "endless" ? " • นิรันดร์" : "");
    }

    showScreen("quiz", {
      history: "push",
      direction: "forward",
      origin: origin,
      topicId: quiz.topicId
    });
    renderQuizQuestion();
  }

  function renderQuizQuestion() {
    if (!quiz.active) return;

    const question = quiz.deck[quiz.index];
    if (!question) return;

    stopQuizTimer();
    cancelSpeech();

    const seconds = quiz.seconds || QUIZ_SECONDS;
    const listening = quiz.mode === "listening";
    const typedMode = quiz.mode === "typed";
    const dictationMode = quiz.mode === "dictation";
    const typedAnswerMode = typedMode || dictationMode;
    const reverse = quiz.mode === "reverse" || typedMode;
    const sentenceMode = quiz.mode === "sentence";

    if (els.quizQuestionCard && !reducedMotion) {
      if (quiz.refreshTimer) window.clearTimeout(quiz.refreshTimer);
      els.quizQuestionCard.classList.remove("is-refreshing");
      void els.quizQuestionCard.offsetWidth;
      els.quizQuestionCard.classList.add("is-refreshing");
      quiz.refreshTimer = window.setTimeout(() => {
        quiz.refreshTimer = null;
        if (els.quizQuestionCard) {
          els.quizQuestionCard.classList.remove("is-refreshing");
        }
      }, 240);
    }

    quiz.answered = false;
    quiz.pendingGain = 0;
    quiz.selectedIndex = -1;
    quiz.hintRevealed = [];
    quiz.hintShown = false;
    quiz.lastTickSecond = -1;
    quiz.timeLeft = seconds;
    quiz.deadline = window.performance.now() + seconds * 1000;

    if (els.quizQuestionCard) {
      els.quizQuestionCard.classList.toggle("is-listening", listening);
      els.quizQuestionCard.classList.toggle("is-reverse", reverse);
      els.quizQuestionCard.classList.toggle("is-typed", typedMode);
      els.quizQuestionCard.classList.toggle("is-dictation", dictationMode);
      els.quizQuestionCard.classList.toggle("is-sentence", sentenceMode);
    }
    if (els.quizSticker) {
      els.quizSticker.textContent = listening
        ? "ฟังเสียงแล้วคำนี้แปลว่าอะไร?"
        : dictationMode
          ? "ฟังเสียงแล้วพิมพ์คำที่ได้ยิน"
          : typedMode
            ? "เห็นความหมาย แล้วพิมพ์คำภาษาอังกฤษ"
            : reverse
              ? "ความหมายไทยนี้ตรงกับคำภาษาอังกฤษคำไหน?"
              : sentenceMode
                ? "เลือกคำที่หายไปในประโยค"
                : "คำนี้แปลว่าอะไร?";
    }
    if (els.quizWord) {
      if (listening) {
        els.quizWord.textContent = "ฟังเสียงคำนี้";
        els.quizWord.setAttribute(
          "aria-label",
          "ฟังเสียงคำนี้แล้วเลือกความหมายที่ถูกต้อง"
        );
        els.quizWord.classList.remove(
          "is-long",
          "is-xlong",
          "is-reverse",
          "is-sentence"
        );
        els.quizWord.classList.add("is-listening");
      } else if (dictationMode) {
        els.quizWord.textContent = "ฟังแล้วพิมพ์คำนี้";
        els.quizWord.setAttribute(
          "aria-label",
          "ฟังเสียงคำนี้แล้วพิมพ์คำที่ได้ยิน"
        );
        els.quizWord.classList.remove(
          "is-long",
          "is-xlong",
          "is-reverse",
          "is-sentence"
        );
        els.quizWord.classList.add("is-listening");
      } else if (reverse) {
        const meaningText = question.word.meaning || "";
        els.quizWord.textContent = meaningText;
        els.quizWord.setAttribute("aria-label", "ความหมาย " + meaningText);
        els.quizWord.classList.remove("is-listening", "is-sentence");
        els.quizWord.classList.add("is-reverse");
        els.quizWord.classList.toggle("is-long", meaningText.length >= 16);
        els.quizWord.classList.toggle("is-xlong", meaningText.length >= 24);
      } else if (sentenceMode) {
        els.quizWord.innerHTML = question.blankedHtml || "";
        els.quizWord.setAttribute(
          "aria-label",
          "เติมคำที่หายไปในประโยค: " + (question.spokenBlanked || "")
        );
        els.quizWord.classList.remove(
          "is-listening",
          "is-reverse",
          "is-long",
          "is-xlong"
        );
        els.quizWord.classList.add("is-sentence");
      } else {
        els.quizWord.textContent = question.word.word;
        els.quizWord.setAttribute(
          "aria-label",
          "คำว่า " + question.word.word
        );
        const wordLength = question.word.word.length;
        els.quizWord.classList.remove(
          "is-listening",
          "is-reverse",
          "is-sentence"
        );
        els.quizWord.classList.toggle("is-long", wordLength >= 10);
        els.quizWord.classList.toggle("is-xlong", wordLength >= 12);
      }
    }
    if (els.quizPhonetic) {
      const phoneticText =
        listening || dictationMode || reverse || sentenceMode
          ? ""
          : formatPhonetic(question.word.phonetic);
      els.quizPhonetic.textContent = phoneticText;
      els.quizPhonetic.hidden = !phoneticText;
    }
    if (els.quizCategory) {
      els.quizCategory.textContent = wordBadgeText(
        question.word,
        quiz.category
      );
    }
    if (els.quizAudio) {
      els.quizAudio.hidden =
        listening || dictationMode || reverse || sentenceMode;
      els.quizAudio.setAttribute(
        "aria-label",
        listening || dictationMode
          ? "ฟังเสียงคำอีกครั้ง"
          : "ฟังเสียงคำว่า " + question.word.word
      );
    }
    if (els.quizReplay) {
      els.quizReplay.hidden = !(listening || dictationMode);
      els.quizReplay.setAttribute("aria-label", "ฟังเสียงคำอีกครั้ง");
    }
    const endless = quiz.runMode === "endless";
    if (els.quizProgressLabel) {
      els.quizProgressLabel.textContent = endless
        ? "ข้อ " + String(quiz.answeredCount + 1)
        : "ข้อ " + String(quiz.index + 1) + " จาก " + String(quiz.deck.length);
    }
    if (els.quizProgressFill) {
      els.quizProgressFill.style.transform =
        "scaleX(" +
        (endless || !quiz.deck.length ? 0 : quiz.index / quiz.deck.length) +
        ")";
    }
    if (els.quizProgressTrack) {
      els.quizProgressTrack.hidden = endless;
      if (!endless) {
        els.quizProgressTrack.setAttribute(
          "aria-valuemax",
          String(quiz.deck.length)
        );
        els.quizProgressTrack.setAttribute("aria-valuenow", String(quiz.index));
      }
    }
    if (els.quizCombo) els.quizCombo.hidden = true;
    if (els.quizComboCount) els.quizComboCount.textContent = "x0";

    if (els.quizTimerFill) {
      els.quizTimerFill.style.transform = "scaleX(1)";
      els.quizTimerFill.style.background = "";
    }
    if (els.quizTimerRow) {
      els.quizTimerRow.classList.remove("is-low", "is-critical");
    }
    if (els.quizTimeText) els.quizTimeText.textContent = seconds + " วิ";
    if (els.quizTimerTrack) {
      els.quizTimerTrack.setAttribute("aria-valuemax", String(seconds));
      els.quizTimerTrack.setAttribute("aria-valuenow", String(seconds));
    }

    if (els.quizFeedback) {
      els.quizFeedback.hidden = true;
      els.quizFeedback.classList.remove("is-correct", "is-wrong");
    }
    if (els.quizFeedbackAudio) els.quizFeedbackAudio.hidden = true;

    if (els.quizTypedForm) els.quizTypedForm.hidden = !typedAnswerMode;
    if (els.quizAnswerHelp) {
      els.quizAnswerHelp.textContent = dictationMode
        ? "พิมพ์คำภาษาอังกฤษที่คุณได้ยิน"
        : "พิมพ์คำภาษาอังกฤษตามความหมายบนการ์ด";
    }
    if (els.quizAnswerInput) {
      els.quizAnswerInput.value = "";
      els.quizAnswerInput.disabled = false;
      els.quizAnswerInput.removeAttribute("aria-invalid");
    }
    if (els.quizAnswerError) {
      els.quizAnswerError.textContent = "";
      els.quizAnswerError.hidden = true;
    }
    if (els.quizHintButton) {
      els.quizHintButton.disabled = false;
      els.quizHintButton.setAttribute("aria-expanded", "false");
      const hintButtonLabel = els.quizHintButton.querySelector("span");
      if (hintButtonLabel) hintButtonLabel.textContent = "แสดงขีดคำใบ้";
    }
    if (els.quizHintText) {
      els.quizHintText.textContent = "";
      els.quizHintText.hidden = true;
    }
    if (els.quizAnswerSubmit) els.quizAnswerSubmit.disabled = false;

    if (els.quizOptions) {
      els.quizOptions.hidden = typedAnswerMode;
      els.quizOptions.innerHTML = typedAnswerMode
        ? ""
        : question.options
            .map((option, index) => {
              const letter = String.fromCharCode(65 + index);
              return (
                '<button class="option-button" type="button" data-option-index="' +
                index +
                '" style="--i:' +
                index +
                '" aria-label="ตัวเลือก ' +
                letter +
                ": " +
                escapeHtml(option.text) +
                '">' +
                '<span class="option-letter" aria-hidden="true">' +
                letter +
                "</span>" +
                '<span class="option-text">' +
                escapeHtml(option.text) +
                "</span>" +
                '<span class="option-mark" aria-hidden="true"></span>' +
                "</button>"
              );
            })
            .join("");
    }

    quiz.timerId = window.setInterval(tickQuizTimer, 80);

    if (listening || dictationMode) {
      speak(question.word.word);
    }

    window.requestAnimationFrame(() => {
      const focusTarget = typedAnswerMode ? els.quizAnswerInput : els.quizWord;
      if (activeScreen === "quiz" && !quiz.answered && focusTarget) {
        focusTarget.focus({ preventScroll: false });
      }
    });
  }

  function tickQuizTimer() {
    if (!quiz.active || quiz.answered) return;

    const remaining = Math.max(
      0,
      (quiz.deadline - window.performance.now()) / 1000
    );
    quiz.timeLeft = remaining;

    const seconds = quiz.seconds || QUIZ_SECONDS;
    const ratio = remaining / seconds;
    const percent = Math.max(0, Math.min(100, ratio * 100));

    if (els.quizTimerFill) {
      els.quizTimerFill.style.transform = "scaleX(" + percent / 100 + ")";
    }

    const displaySeconds =
      remaining <= 3 ? remaining.toFixed(1) : String(Math.ceil(remaining));

    if (els.quizTimeText) els.quizTimeText.textContent = displaySeconds + " วิ";
    if (els.quizTimerTrack) {
      els.quizTimerTrack.setAttribute(
        "aria-valuenow",
        String(Math.max(0, Math.ceil(remaining)))
      );
    }
    if (els.quizTimerRow) {
      const lowThreshold = Math.max(2.5, Math.min(5, seconds * 0.28));
      const isLow = remaining <= lowThreshold;
      els.quizTimerRow.classList.toggle("is-low", isLow);
      els.quizTimerRow.classList.toggle("is-critical", remaining <= 1.5);
      if (isLow) {
        const tickSecond = Math.ceil(remaining);
        if (tickSecond > 0 && tickSecond !== quiz.lastTickSecond) {
          quiz.lastTickSecond = tickSecond;
          Sound.tick(tickSecond);
        }
      }
    }

    if (remaining <= 0) {
      stopQuizTimer();
      handleQuizAnswer(null, true);
    }
  }

  function handleQuizAnswer(optionIndex, timedOut) {
    if (!quiz.active || quiz.answered) return;

    const question = quiz.deck[quiz.index];
    if (!question) return;
    const typedMode = quiz.mode === "typed";
    const dictationMode = quiz.mode === "dictation";
    const typedAnswerMode = typedMode || dictationMode;
    const reverse = quiz.mode === "reverse" || typedMode;
    const sentenceMode = quiz.mode === "sentence";

    const remaining = timedOut
      ? 0
      : Math.max(0, (quiz.deadline - window.performance.now()) / 1000);

    quiz.timeLeft = remaining;
    stopQuizTimer();
    quiz.answered = true;
    quiz.answeredCount += 1;
    if (!timedOut) quiz.attemptedCount += 1;
    if (quiz.refreshTimer) {
      window.clearTimeout(quiz.refreshTimer);
      quiz.refreshTimer = null;
    }
    if (els.quizQuestionCard) {
      els.quizQuestionCard.classList.remove("is-refreshing");
    }
    if (els.quizTimerRow) {
      els.quizTimerRow.classList.remove("is-low", "is-critical");
    }

    const selectedIndex =
      typedAnswerMode ||
      timedOut ||
      optionIndex === null ||
      optionIndex === undefined
        ? -1
        : optionIndex;
    const selectedOption =
      selectedIndex >= 0 ? question.options[selectedIndex] : null;
    const typedAnswer =
      typedAnswerMode && els.quizAnswerInput ? els.quizAnswerInput.value : "";
    const normalizeAnswer = (value) =>
      String(value || "")
        .trim()
        .toLowerCase()
        .replace(/\s+/g, " ");
    const isCorrect = typedAnswerMode
      ? !timedOut &&
        normalizeAnswer(typedAnswer) === normalizeAnswer(question.word.word)
      : Boolean(selectedOption && selectedOption.correct);

    quiz.selectedIndex = selectedIndex;

    if (isCorrect) {
      quiz.correct += 1;
      quiz.combo += 1;
      quiz.bestCombo = Math.max(quiz.bestCombo, quiz.combo);
      state.bestCombo = Math.max(state.bestCombo, quiz.combo);
      state.totalCorrect += 1;
      state.totalAnswered += 1;

      const seconds = quiz.seconds || QUIZ_SECONDS;
      const baseXp = quiz.baseXp || 10;
      const speedBonus = Math.min(
        5,
        Math.max(0, Math.round((remaining / seconds) * 5))
      );
      const gain = baseXp + speedBonus;

      quiz.pendingGain = gain;
      quiz.xpEarned += gain;

      awardXp(gain);
      adjustMastery(question.word.id, 1);

      if (els.quizXpLive) {
        els.quizXpLive.textContent = "+" + String(quiz.xpEarned);
      }

      Sound.correct();
    } else {
      quiz.combo = 0;
      quiz.pendingGain = 0;
      state.totalAnswered += 1;

      quiz.missed.push(question.word);
      addMissedWord(question.word.id);
      adjustMastery(question.word.id, -1);

      if (els.quizCombo) els.quizCombo.hidden = true;

      Sound.wrong();
    }

    saveState();

    if (els.quizOptions) {
      $$(".option-button", els.quizOptions).forEach((button, index) => {
        const option = question.options[index];
        const isCorrectOption = Boolean(option && option.correct);
        const isSelectedOption = index === selectedIndex;

        button.disabled = true;
        button.classList.toggle("is-correct", isCorrectOption);
        button.classList.toggle(
          "is-wrong",
          isSelectedOption && !isCorrectOption
        );
        button.classList.toggle(
          "is-dimmed",
          !isCorrectOption && !isSelectedOption
        );

        const mark = $(".option-mark", button);
        if (mark) {
          if (isCorrectOption) {
            mark.innerHTML =
              '<svg class="icon" aria-hidden="true"><use href="#i-check"></use></svg>';
          } else if (isSelectedOption) {
            mark.innerHTML =
              '<svg class="icon" aria-hidden="true"><use href="#i-x"></use></svg>';
          }
        }
      });
    }

    if (typedAnswerMode) {
      if (els.quizAnswerInput) els.quizAnswerInput.disabled = true;
      if (els.quizAnswerSubmit) els.quizAnswerSubmit.disabled = true;
      if (els.quizHintButton) els.quizHintButton.disabled = true;
    }

    if (isCorrect && quiz.combo >= 2) {
      if (els.quizCombo) els.quizCombo.hidden = false;
      if (els.quizComboCount) {
        els.quizComboCount.textContent = "x" + String(quiz.combo);
      }
      if (els.quizCombo) {
        els.quizCombo.classList.remove("is-hot");
        void els.quizCombo.offsetWidth;
        els.quizCombo.classList.add("is-hot");
      }
    }

    if (els.quizFeedback) {
      els.quizFeedback.hidden = false;
      els.quizFeedback.classList.toggle("is-correct", isCorrect);
      els.quizFeedback.classList.toggle("is-wrong", !isCorrect);
    }

    if (els.quizFeedbackUse) {
      els.quizFeedbackUse.setAttribute(
        "href",
        isCorrect ? "#i-check" : "#i-x"
      );
    }

    if (els.quizFeedbackTitle) {
      if (isCorrect) {
        els.quizFeedbackTitle.textContent =
          "ถูกต้อง! +" + String(quiz.pendingGain) + " XP";
      } else {
        els.quizFeedbackTitle.textContent = timedOut
          ? "หมดเวลา!"
          : "ยังไม่ใช่คำนี้";
      }
    }

    if (els.quizFeedbackSub) {
      if (isCorrect) {
        const speedBonus = quiz.pendingGain - (quiz.baseXp || 10);
        els.quizFeedbackSub.textContent =
          speedBonus > 0
            ? "โบนัสความไว +" +
              String(speedBonus) +
              " XP — กลับมาล่าคำต่อไปกัน!"
            : sentenceMode
              ? "เยี่ยม! จำคำนี้ให้ขึ้นใจ"
              : dictationMode
                ? "เยี่ยม! ฟังเก่งและสะกดถูกต้อง"
                : reverse
                  ? "เยี่ยม! จำคำภาษาอังกฤษนี้ให้ขึ้นใจ"
                  : "เยี่ยม! จำความหมายนี้ให้ขึ้นใจ";
      } else if (sentenceMode) {
        els.quizFeedbackSub.textContent =
          "คำที่ถูกต้องคือ “" + question.word.word + "”";
      } else if (dictationMode) {
        els.quizFeedbackSub.textContent =
          "คำภาษาอังกฤษที่คุณได้ยินคือ “" + question.word.word + "”";
      } else if (reverse) {
        els.quizFeedbackSub.textContent =
          "คำภาษาอังกฤษที่ถูกคือ “" + question.word.word + "”";
      } else {
        els.quizFeedbackSub.textContent =
          "ความหมายที่ถูกคือ “" + question.word.meaning + "”";
      }
    }

    const listening = quiz.mode === "listening";
    const revealAnswer = listening || dictationMode || reverse || sentenceMode;
    if (els.quizFeedbackReveal) {
      els.quizFeedbackReveal.hidden = !revealAnswer;
      if (revealAnswer) {
        if (els.quizFeedbackRevealLabel) {
          els.quizFeedbackRevealLabel.textContent =
            reverse || dictationMode
              ? "คำตอบภาษาอังกฤษ"
              : sentenceMode
                ? "คำที่หายไป"
                : "คำที่คุณได้ยิน";
        }
        if (els.quizFeedbackWord) {
          els.quizFeedbackWord.textContent = question.word.word;
        }
        if (els.quizFeedbackPhonetic) {
          const revealPhonetic = formatPhonetic(question.word.phonetic);
          els.quizFeedbackPhonetic.textContent = revealPhonetic;
          els.quizFeedbackPhonetic.hidden = !revealPhonetic;
        }
      }
    }

    if (els.quizFeedbackExampleEn) {
      els.quizFeedbackExampleEn.textContent = question.word.example;
    }
    if (els.quizFeedbackExampleTh) {
      els.quizFeedbackExampleTh.textContent = question.word.exampleTh;
    }
    if (els.quizFeedbackAudio) {
      els.quizFeedbackAudio.hidden = !sentenceMode;
      if (sentenceMode) {
        els.quizFeedbackAudio.setAttribute(
          "aria-label",
          "ฟังเสียงประโยคตัวอย่าง: " + question.word.example
        );
      }
    }
    if (els.quizNextLabel) {
      els.quizNextLabel.textContent =
        quiz.runMode === "endless"
          ? "ข้อต่อไป"
          : quiz.index === quiz.deck.length - 1
            ? "ดูผลลัพธ์"
            : "ข้อต่อไป";
    }

    window.setTimeout(() => {
      if (activeScreen !== "quiz" || !quiz.answered) return;
      if (els.quizFeedback) {
        els.quizFeedback.focus({ preventScroll: true });
        els.quizFeedback.scrollIntoView({
          behavior: reducedMotion ? "auto" : "smooth",
          block: "nearest"
        });
      }
    }, 70);

    if (timedOut && quiz.runMode === "endless") {
      finishQuiz(true);
    }
  }

  function nextQuizQuestion() {
    if (!quiz.active || !quiz.answered) return;

    const currentQuestion = quiz.deck[quiz.index];
    if (currentQuestion && currentQuestion.word) {
      quiz.lastWordId = currentQuestion.word.id;
    }

    if (quiz.index >= quiz.deck.length - 1) {
      if (quiz.runMode !== "endless") {
        finishQuiz();
        return;
      }

      if (!quiz.endlessRemaining.length) {
        quiz.endlessRemaining = shuffle(quiz.sourcePool);
        if (
          quiz.endlessRemaining.length > 1 &&
          quiz.endlessRemaining[0].id === quiz.lastWordId
        ) {
          const alternateIndex = quiz.endlessRemaining.findIndex(
            (word, index) => index > 0 && word.id !== quiz.lastWordId
          );
          if (alternateIndex > 0) {
            const firstWord = quiz.endlessRemaining[0];
            quiz.endlessRemaining[0] = quiz.endlessRemaining[alternateIndex];
            quiz.endlessRemaining[alternateIndex] = firstWord;
          }
        }
      }

      const nextBatch = quiz.endlessRemaining.splice(0, QUIZ_LENGTH);
      if (!nextBatch.length) {
        finishQuiz();
        return;
      }
      quiz.deck = buildQuizDeck(
        quiz.sourcePool,
        quiz.optionCount,
        quiz.mode,
        null,
        nextBatch
      );
      quiz.index = 0;
      renderQuizQuestion();
      return;
    }

    quiz.index += 1;
    renderQuizQuestion();
  }

  function showResult(result) {
    stopQuizTimer();
    stopMatchTimer();
    clearMatchPending();
    cancelSpeech();

    quiz.active = false;
    flash.active = false;
    match.active = false;
    match.lock = false;

    resultSerial += 1;
    result.resultId = resultSerial;
    result.origin = copyOrigin(result.origin || currentOrigin());
    lastResult = result;

    normalizeState();
    const historyEntry = dailyHistoryEntry(todayKey());
    historyEntry.sessions += 1;
    if (result.mode === "quiz") {
      historyEntry.quizRounds += 1;
    }
    const reviewedWords = Math.max(
      0,
      Math.round(toNumber(result.wordsReviewed))
    );
    if (reviewedWords > 0) historyEntry.words += reviewedWords;
    saveState();
    evaluateDailyQuests();
    const goalJustCompleted = checkGoalCelebration();

    if (els.resultXpPill) {
      els.resultXpPill.textContent = "+" + String(result.xpEarned || 0);
    }
    if (els.resultBadge) {
      els.resultBadge.classList.remove("is-good", "is-try");
      if (result.badgeTone) els.resultBadge.classList.add(result.badgeTone);
    }
    if (els.resultBadgeUse) {
      els.resultBadgeUse.setAttribute(
        "href",
        "#" + (result.badgeIcon || "i-trophy")
      );
    }
    if (els.resultKicker) els.resultKicker.textContent = result.kicker || "";
    if (els.resultTitle) els.resultTitle.textContent = result.title || "";
    if (els.resultCopy) els.resultCopy.textContent = result.copy || "";
    if (els.goalBanner) els.goalBanner.hidden = !goalJustCompleted;
    if (els.goalBannerText && goalJustCompleted) {
      els.goalBannerText.textContent =
        "ครบเป้าหมาย " + formatNumber(dailyGoalXp()) + " XP วันนี้แล้ว!";
    }

    if (els.resultStats) {
      const stats = Array.isArray(result.stats) ? result.stats : [];
      els.resultStats.innerHTML = stats
        .map(
          (stat, index) =>
            '<div class="stat-item" style="--i:' +
            Math.min(index, STAGGER_CAP) +
            '">' +
            '<span class="stat-value">' +
            escapeHtml(stat.value) +
            "</span>" +
            '<span class="stat-label">' +
            escapeHtml(stat.label) +
            "</span>" +
            "</div>"
        )
        .join("");
    }

    const missed = Array.isArray(result.missed) ? result.missed : [];

    if (els.resultMissed) els.resultMissed.hidden = missed.length === 0;
    if (els.resultMissedCount) {
      els.resultMissedCount.textContent = missed.length + " คำ";
    }
    if (els.resultMissedList) {
      els.resultMissedList.innerHTML = missed
        .map(
          (word, index) =>
            '<div class="missed-item" style="--i:' +
            Math.min(index, STAGGER_CAP) +
            '">' +
            "<div>" +
            "<strong>" +
            escapeHtml(word.word) +
            "</strong>" +
            wordNoteIndicatorHtml(word.id) +
            (formatPhonetic(word.phonetic)
              ? '<span class="missed-phonetic">' +
                escapeHtml(formatPhonetic(word.phonetic)) +
                "</span>"
              : "") +
            "<span>" +
            escapeHtml(word.meaning) +
            "</span>" +
            "</div>" +
            '<div class="missed-actions">' +
            '<button class="mini-audio" type="button" data-speak="' +
            escapeHtml(word.word) +
            '" aria-label="ฟังเสียง ' +
            escapeHtml(word.word) +
            '">' +
            '<svg class="icon" aria-hidden="true"><use href="#i-volume-on"></use></svg>' +
            "</button>" +
            favoriteToggleButtonHtml(word, {
              className: "mini-audio missed-favorite"
            }) +
            listAddButtonHtml(word, {
              className: "mini-audio missed-list-add"
            }) +
            "</div>" +
            "</div>"
        )
        .join("");
    }

    if (els.resultReview) {
      els.resultReview.hidden = typeof result.reviewMissed !== "function";
    }
    if (els.resultSearchButton) {
      els.resultSearchButton.hidden = !result.fromSearch;
    }

    const resultTopic =
      result.topicId && LIBRARY_TOPIC_BY_ID.has(result.topicId)
        ? LIBRARY_TOPIC_BY_ID.get(result.topicId)
        : null;

    if (els.resultTopicButton) {
      els.resultTopicButton.hidden = !resultTopic;
      if (resultTopic) {
        els.resultTopicButton.dataset.topicId = resultTopic.id;
        els.resultTopicButton.setAttribute(
          "aria-label",
          "กลับไปที่เรื่อง " + resultTopic.label
        );
      } else {
        delete els.resultTopicButton.dataset.topicId;
      }
    }
    if (els.resultTopicLabel) {
      els.resultTopicLabel.textContent = resultTopic
        ? "กลับไปเรื่อง " + resultTopic.label
        : "กลับไปที่เรื่องนี้";
    }

    showScreen("result", {
      history: "replace",
      direction: "forward",
      origin: result.origin,
      topicId: result.topicId
    });
    if (!result.isLoss) {
      burstConfetti(54);
      Sound.win();
    }
  }

  function finishQuiz(lostByTimeout) {
    if (!quiz.active) return;

    stopQuizTimer();
    quiz.active = false;

    const total =
      quiz.runMode === "endless" ? quiz.answeredCount : quiz.deck.length;
    const attempted = quiz.attemptedCount;
    const correct = quiz.correct;
    const accuracy = attempted
      ? Math.round((correct / attempted) * 100)
      : null;
    recordDailyQuizAnswers(correct, attempted);
    const missed = uniqueWords(quiz.missed);
    const category = quiz.category;
    const topicId = quiz.topicId || null;
    const favoritesOnly = quiz.favoritesOnly;
    const listId = quiz.listId || null;
    const quizMode = quiz.mode;
    const fromSearch = Boolean(quiz.fromSearch);
    const xpEarned = quiz.xpEarned;

    let badgeIcon = "i-trophy";
    let badgeTone = "";
    let title;
    let copy;

    if (lostByTimeout) {
      title = "หมดเวลาแล้ว!";
      copy =
        "ตอบถูก " +
        String(correct) +
        " ข้อก่อนเวลาหมด เกมนิรันดร์จบแล้ว ลองอีกครั้งเพื่อทำสถิติให้ดีขึ้น";
      badgeIcon = "i-clock";
      badgeTone = "is-try";
    } else if (accuracy >= 80) {
      title = "สุดยอดนักล่าคำศัพท์!";
      copy =
        "คุณตอบถูก " +
        String(correct) +
        " จาก " +
        String(total) +
        " ข้อ เก็บ XP ไปแบบเต็ม ๆ";
    } else if (accuracy >= 50) {
      title = "เก่งมาก! ใกล้จะเต็มแล้ว";
      copy =
        "ตอบถูก " +
        String(correct) +
        " จาก " +
        String(total) +
        " ข้อ ลองอีกรอบแล้วจะแม่นขึ้นแน่";
      badgeIcon = "i-star";
      badgeTone = "is-good";
    } else {
      title = "ทบทวนอีกนิด แล้วกลับมาลุย!";
      copy =
        "ตอบถูก " +
        String(correct) +
        " จาก " +
        String(total) +
        " ข้อ เก็บคำที่พลาดไปทวนก่อนได้เลย";
      badgeIcon = "i-sparkles";
      badgeTone = "is-try";
    }

    const stats = [
      { label: "ตอบถูก/ตอบแล้ว", value: correct + "/" + attempted },
      {
        label: "ความแม่นยำ",
        value: accuracy === null ? "—" : String(accuracy) + "%"
      },
      { label: "คอมโบสูงสุด", value: "x" + String(quiz.bestCombo) }
    ];

    showResult({
      mode: "quiz",
      isLoss: Boolean(lostByTimeout),
      category: category,
      topicId: topicId,
      origin: quiz.origin || currentOrigin(),
      wordsReviewed: total,
      xpEarned: xpEarned,
      missed: missed,
      fromSearch: fromSearch,
      replay: function () {
        if (fromSearch) {
          startVocabularySearchQuiz(quizMode);
        } else if (listId) {
          startListQuiz(listId, quizMode);
        } else if (favoritesOnly) {
          startFavoritesQuiz(quizMode);
        } else if (topicId) {
          startQuiz("all", topicId, null, quizMode);
        } else {
          startQuiz(category, null, null, quizMode);
        }
      },
      reviewMissed: missed.length
        ? function () {
            startFlashcards(
              missed.map((word) => word.id),
              category,
              topicId
            );
          }
        : null,
      kicker: lostByTimeout ? "จบเกมนิรันดร์" : "ภารกิจสำเร็จ",
      title: title,
      copy: copy,
      badgeIcon: badgeIcon,
      badgeTone: badgeTone,
      stats: stats
    });
  }

  function startFlashcards(wordIds, categoryId, topicId, options) {
    const requestedCategory = categoryId || activeCategory;
    const category = categoryById.has(requestedCategory)
      ? requestedCategory
      : "all";
    const topic =
      topicId && LIBRARY_TOPIC_BY_ID.has(topicId) ? topicId : null;
    const missedReview = Boolean(options && options.missedReview);
    const dueReview = Boolean(options && options.dueReview);
    const listId =
      options && options.listId && listById(options.listId)
        ? options.listId
        : null;

    if (
      !Array.isArray(wordIds) &&
      bankLoading &&
      state.levelFilter !== "all"
    ) {
      showToast("กำลังโหลดคลังคำ 3,000+ รอสักครู่นะ");
      return;
    }

    cancelSpeech();
    clearConfetti();
    stopQuizTimer();
    stopMatchTimer();
    clearMatchPending();

    let pool = [];
    let isCustom = false;

    if (Array.isArray(wordIds)) {
      const seen = new Set();
      wordIds.forEach((id) => {
        const word = wordById.get(id);
        if (word && !seen.has(word.id)) {
          seen.add(word.id);
          pool.push(word);
        }
      });
      isCustom = true;

      if (!pool.length) {
        showToast("ไม่มีคำสำหรับทวนในรอบนี้");
        return;
      }

      if (pool.length > FLASH_SESSION_SIZE && !missedReview && !dueReview) {
        pool = pool.slice(0, FLASH_SESSION_SIZE);
      }
    } else {
      const selected = selectedWords(category);

      pool = selected
        .map((word) => ({
          word: word,
          mastery: masteryOf(word.id),
          random: Math.random()
        }))
        .sort((a, b) => a.mastery - b.mastery || a.random - b.random)
        .slice(0, FLASH_SESSION_SIZE)
        .map((entry) => entry.word);
    }

    if (!pool.length) {
      showToast(
        state.levelFilter !== "all"
          ? "ไม่มีคำในระดับนี้ ลองเปลี่ยนระดับดูนะ"
          : "ยังไม่มีคำในหมวดนี้"
      );
      return;
    }

    const origin = currentOrigin();

    flash.active = true;
    flash.category = category;
    flash.topicId = topic;
    flash.listId = listId;
    flash.origin = origin;
    flash.queue = pool.slice();
    flash.initialIds = pool.map((word) => word.id);
    flash.index = 0;
    flash.totalUnique = pool.length;
    flash.knownCount = 0;
    flash.repeatCount = 0;
    flash.revealed = false;
    flash.xpEarned = 0;
    flash.isCustom = isCustom;
    flash.missedReview = missedReview;
    flash.dueReview = dueReview;
    flash.finished = false;

    if (els.flashXpLive) els.flashXpLive.textContent = "+0";

    showScreen("flash", {
      history: "push",
      direction: "forward",
      origin: origin,
      topicId: topic
    });
    renderFlashcard();
    window.requestAnimationFrame(() => {
      if (activeScreen === "flash" && flash.active && els.flashcard) {
        els.flashcard.focus({ preventScroll: true });
      }
    });
  }

  function renderFlashcard() {
    if (!flash.active || flash.finished) return;

    if (flash.index >= flash.queue.length) {
      finishFlashcards();
      return;
    }

    const word = flash.queue[flash.index];
    if (!word) {
      finishFlashcards();
      return;
    }

    flash.revealed = false;

    if (els.flashcard) {
      els.flashcard.classList.add("no-transition");
      els.flashcard.classList.remove("is-flipped");
      els.flashcard.setAttribute("aria-label", "พลิกการ์ดคำว่า " + word.word);
      els.flashcard.setAttribute("aria-disabled", "false");
      if (!reducedMotion) {
        els.flashcard.classList.remove("is-entering");
        void els.flashcard.offsetWidth;
        els.flashcard.classList.add("is-entering");
      }
    }

    if (els.flashWord) {
      els.flashWord.textContent = word.word;
      const wordLength = word.word.length;
      els.flashWord.classList.toggle("is-long", wordLength >= 9);
      els.flashWord.classList.toggle("is-xlong", wordLength >= 11);
    }
    if (els.flashPhonetic) {
      const phoneticText = formatPhonetic(word.phonetic);
      els.flashPhonetic.textContent = phoneticText;
      els.flashPhonetic.hidden = !phoneticText;
    }
    if (els.flashCategory) {
      els.flashCategory.textContent = wordBadgeText(word, flash.category);
    }
    if (els.flashMeaning) els.flashMeaning.textContent = word.meaning;
    if (els.flashExampleEn) els.flashExampleEn.textContent = word.example;
    if (els.flashExampleTh) els.flashExampleTh.textContent = word.exampleTh;
    if (els.flashNote) {
      const note = wordNoteText(word.id);
      els.flashNote.textContent = note ? "บันทึกส่วนตัว: " + note : "";
      els.flashNote.hidden = !note;
    }
    if (els.flashActions) els.flashActions.hidden = true;
    if (els.flashFlip) els.flashFlip.hidden = false;
    if (els.flashAudio) {
      els.flashAudio.setAttribute(
        "aria-label",
        "ฟังเสียงคำว่า " + word.word
      );
    }
    if (els.flashFavorite) {
      els.flashFavorite.dataset.favoriteToggle = word.id;
      els.flashFavorite.dataset.favoriteWord = word.word;
      syncFavoriteButton(els.flashFavorite);
    }
    if (els.flashAddList) {
      els.flashAddList.dataset.listAdd = word.id;
      els.flashAddList.dataset.listWord = word.word;
      els.flashAddList.setAttribute(
        "aria-label",
        "เพิ่มคำว่า " + word.word + " ลงรายการ"
      );
    }

    if (els.flashDots) {
      const level = masteryOf(word.id);
      Array.from(els.flashDots.children).forEach((dot, index) => {
        dot.classList.toggle("is-filled", index < level);
      });
    }

    if (els.flashProgressLabel) {
      els.flashProgressLabel.textContent =
        "ทบทวนแล้ว " +
        String(flash.knownCount) +
        " จาก " +
        String(flash.totalUnique) +
        " คำ";
    }
    if (els.flashProgressFill) {
      const percent = flash.totalUnique
        ? flash.knownCount / flash.totalUnique
        : 0;
      els.flashProgressFill.style.transform = "scaleX(" + percent + ")";
    }
    if (els.flashProgressTrack) {
      els.flashProgressTrack.setAttribute(
        "aria-valuemax",
        String(flash.totalUnique)
      );
      els.flashProgressTrack.setAttribute(
        "aria-valuenow",
        String(flash.knownCount)
      );
    }
    if (els.flashRepeatPill) {
      els.flashRepeatPill.hidden = flash.repeatCount === 0;
    }
    if (els.flashRepeatCount) {
      els.flashRepeatCount.textContent =
        "ทวนซ้ำ " + String(flash.repeatCount) + " ครั้ง";
    }
    if (els.flashXpLive) {
      els.flashXpLive.textContent = "+" + String(flash.xpEarned);
    }

    if (els.flashcard) {
      void els.flashcard.offsetWidth;
      els.flashcard.classList.remove("no-transition");
    }
  }

  function flipFlashCard() {
    if (!flash.active || flash.finished || flash.revealed) return;

    const word = flash.queue[flash.index];
    if (!word) return;

    flash.revealed = true;

    if (els.flashcard) {
      els.flashcard.classList.add("is-flipped");
      const note = wordNoteText(word.id);
      els.flashcard.setAttribute(
        "aria-label",
        "ความหมายของ " +
          word.word +
          ": " +
          word.meaning +
          (note ? " บันทึกส่วนตัว: " + note : "")
      );
      els.flashcard.setAttribute("aria-disabled", "true");
    }

    if (els.flashFlip) els.flashFlip.hidden = true;
    if (els.flashActions) els.flashActions.hidden = false;

    Sound.flip();
  }

  function handleFlashAnswer(known) {
    if (!flash.active || flash.finished || !flash.revealed) return;

    const word = flash.queue[flash.index];
    if (!word) return;

    if (known) {
      adjustMastery(word.id, 1);
      if (flash.missedReview) removeMissedWord(word.id);
      flash.knownCount += 1;
      flash.xpEarned += 5;
      awardXp(5);
      Sound.correct();
    } else {
      setMastery(word.id, 0);
      flash.queue.push(word);
      flash.repeatCount += 1;
      Sound.wrong();
    }

    flash.revealed = false;
    flash.index += 1;

    if (els.flashXpLive) {
      els.flashXpLive.textContent = "+" + String(flash.xpEarned);
    }

    if (
      flash.knownCount >= flash.totalUnique ||
      flash.index >= flash.queue.length
    ) {
      finishFlashcards();
    } else {
      renderFlashcard();
      window.requestAnimationFrame(() => {
        if (activeScreen === "flash" && flash.active && els.flashcard) {
          els.flashcard.focus({ preventScroll: true });
        }
      });
    }
  }

  function finishFlashcards() {
    if (!flash.active || flash.finished) return;

    flash.finished = true;
    flash.active = false;

    const category = flash.category;
    const topicId = flash.topicId || null;
    const listId = flash.listId || null;
    const dueReview = Boolean(flash.dueReview);
    const xpEarned = flash.xpEarned;
    const known = flash.knownCount;
    const total = flash.totalUnique;
    const repeats = flash.repeatCount;
    const replayIds = flash.isCustom ? flash.initialIds.slice() : null;

    let badgeIcon = "i-trophy";
    let badgeTone = "";
    let title;
    let copy;

    if (repeats === 0) {
      title = "ทวนครบแบบแม่นสุด ๆ!";
      copy =
        "จำได้ครบ " + String(known) + " จาก " + String(total) + " ใบ โดยไม่ต้องทวนซ้ำเลย";
    } else if (repeats <= 2) {
      title = "ทวนครบชุดแล้ว เก่งมาก!";
      copy =
        "จำได้ " +
        String(known) +
        " จาก " +
        String(total) +
        " ใบ และทวนซ้ำแค่ " +
        String(repeats) +
        " ครั้ง";
      badgeIcon = "i-star";
      badgeTone = "is-good";
    } else {
      title = "ทวนครบทุกใบแล้ว!";
      copy =
        "จำได้ " +
        String(known) +
        " จาก " +
        String(total) +
        " ใบ ผ่านการทวนซ้ำ " +
        String(repeats) +
        " ครั้ง สู้ต่อนะ";
      badgeIcon = "i-sparkles";
      badgeTone = "is-try";
    }

    showResult({
      mode: "flash",
      category: category,
      topicId: topicId,
      origin: flash.origin || currentOrigin(),
      wordsReviewed: total,
      xpEarned: xpEarned,
      missed: [],
      replay: function () {
        const replayOptions = {};
        if (listId) replayOptions.listId = listId;
        if (dueReview) replayOptions.dueReview = true;
        startFlashcards(
          replayIds,
          category,
          topicId,
          Object.keys(replayOptions).length ? replayOptions : undefined
        );
      },
      reviewMissed: null,
      kicker: "ทบทวนครบชุด",
      title: title,
      copy: copy,
      badgeIcon: badgeIcon,
      badgeTone: badgeTone,
      stats: [
        { label: "จำได้", value: known + "/" + total + " ใบ" },
        { label: "ทวนซ้ำ", value: repeats + " ครั้ง" },
        { label: "XP ที่ได้", value: "+" + String(xpEarned) }
      ]
    });
  }

  function startMatch(categoryId, topicId) {
    const topic = topicId ? LIBRARY_TOPIC_BY_ID.get(topicId) : null;
    if (topicId && !topic) return;

    const requestedCategory = categoryId || activeCategory;
    const category = topic
      ? "all"
      : categoryById.has(requestedCategory)
        ? requestedCategory
        : "all";

    if (bankLoading && state.levelFilter !== "all") {
      showToast("กำลังโหลดคลังคำ 3,000+ รอสักครู่นะ");
      return;
    }

    cancelSpeech();
    clearConfetti();
    stopQuizTimer();
    stopMatchTimer();
    clearMatchPending();

    const pool = shuffle(
      topic ? topicPracticeWords(topic.id) : selectedWords(category)
    ).slice(0, MATCH_PAIRS);

    if (!pool.length) {
      showToast(
        state.levelFilter !== "all"
          ? "ไม่มีคำในระดับนี้ ลองเปลี่ยนระดับดูนะ"
          : "ยังไม่มีคำในหมวดนี้"
      );
      return;
    }

    const origin = currentOrigin();

    match.active = true;
    match.category = category;
    match.topicId = topic ? topic.id : null;
    match.origin = origin;
    match.words = pool;
    match.tiles = [];
    match.selected = [];
    match.matches = 0;
    match.mistakes = 0;
    match.xpEarned = 0;
    match.timerId = null;
    match.timeoutId = null;
    match.startTime = 0;
    match.elapsed = 0;
    match.lock = false;
    match.started = false;
    match.finished = false;

    pool.forEach((word) => {
      match.tiles.push({
        uid: word.id + ":en",
        wordId: word.id,
        type: "en",
        text: word.word,
        matched: false
      });
      match.tiles.push({
        uid: word.id + ":th",
        wordId: word.id,
        type: "th",
        text: word.meaning,
        matched: false
      });
    });

    match.tiles = shuffle(match.tiles);

    if (els.matchGrid) {
      els.matchGrid.innerHTML = match.tiles
        .map(
          (tile, index) =>
            '<button class="match-tile' +
            (tile.text.length > 12 ? " is-long-text" : "") +
            '" type="button" data-match-uid="' +
            escapeHtml(tile.uid) +
            '" style="--i:' +
            index +
            '" aria-pressed="false" aria-label="' +
            (tile.type === "en"
              ? "คำภาษาอังกฤษ"
              : "ความหมายภาษาไทย") +
            ": " +
            escapeHtml(tile.text) +
            '">' +
            '<span class="match-tile-tag" aria-hidden="true">' +
            (tile.type === "en" ? "EN" : "TH") +
            "</span>" +
            '<span class="match-tile-text">' +
            escapeHtml(tile.text) +
            "</span>" +
            "</button>"
        )
        .join("");
    }

    if (els.matchPairTotal) els.matchPairTotal.textContent = String(pool.length);
    if (els.matchProgressTrack) {
      els.matchProgressTrack.setAttribute(
        "aria-valuemax",
        String(pool.length)
      );
      els.matchProgressTrack.setAttribute("aria-valuenow", "0");
    }
    if (els.matchXpLive) els.matchXpLive.textContent = "+0";
    if (els.matchTime) els.matchTime.textContent = "00:00";
    if (els.matchMistakes) els.matchMistakes.textContent = "พลาด 0 ครั้ง";
    if (els.matchProgressLabel) {
      els.matchProgressLabel.textContent =
        "จับคู่แล้ว 0 จาก " + String(pool.length) + " คู่";
    }
    if (els.matchProgressFill) {
      els.matchProgressFill.style.transform = "scaleX(0)";
    }

    showScreen("match", {
      history: "push",
      direction: "forward",
      origin: origin,
      topicId: match.topicId
    });
  }

  function startMatchClock() {
    if (match.started) return;

    match.started = true;
    match.startTime = window.performance.now();
    match.elapsed = 0;

    if (els.matchTime) els.matchTime.textContent = "00:00";

    match.timerId = window.setInterval(updateMatchClock, 250);
  }

  function updateMatchClock() {
    if (!match.active || match.finished) return;

    match.elapsed = window.performance.now() - match.startTime;

    if (els.matchTime) {
      els.matchTime.textContent = formatClock(match.elapsed);
    }
  }

  function findMatchTile(uid) {
    for (let index = 0; index < match.tiles.length; index += 1) {
      if (match.tiles[index].uid === uid) return match.tiles[index];
    }
    return null;
  }

  function findMatchButton(uid) {
    if (!els.matchGrid) return null;
    const buttons = $$(".match-tile", els.matchGrid);
    for (let index = 0; index < buttons.length; index += 1) {
      if (buttons[index].dataset.matchUid === uid) return buttons[index];
    }
    return null;
  }

  function updateMatchStatus() {
    const total = match.words.length;
    const done = match.matches;

    if (els.matchProgressLabel) {
      els.matchProgressLabel.textContent =
        "จับคู่แล้ว " + String(done) + " จาก " + String(total) + " คู่";
    }
    if (els.matchProgressTrack) {
      els.matchProgressTrack.setAttribute("aria-valuenow", String(done));
    }
    if (els.matchProgressFill) {
      els.matchProgressFill.style.transform =
        "scaleX(" + (total ? done / total : 0) + ")";
    }
    if (els.matchMistakes) {
      els.matchMistakes.textContent =
        "พลาด " + String(match.mistakes) + " ครั้ง";
    }
    if (els.matchXpLive) {
      els.matchXpLive.textContent = "+" + String(match.xpEarned);
    }
  }

  function handleMatchTileClick(event) {
    if (!match.active || match.finished || match.lock) return;

    const button = event.target.closest(".match-tile");
    if (!button || !els.matchGrid.contains(button) || button.disabled) return;

    const uid = button.dataset.matchUid;
    const tile = findMatchTile(uid);

    if (!tile || tile.matched) return;

    if (!match.started) {
      startMatchClock();
    }

    Sound.click();

    if (match.selected.length === 0) {
      match.selected = [uid];
      button.classList.add("is-selected");
      button.setAttribute("aria-pressed", "true");
      return;
    }

    if (match.selected.length === 1) {
      if (match.selected[0] === uid) {
        match.selected = [];
        button.classList.remove("is-selected");
        button.setAttribute("aria-pressed", "false");
        return;
      }

      const firstUid = match.selected[0];
      const firstTile = findMatchTile(firstUid);
      const firstButton = findMatchButton(firstUid);

      if (!firstTile || !firstButton) {
        match.selected = [uid];
        button.classList.add("is-selected");
        button.setAttribute("aria-pressed", "true");
        return;
      }

      if (firstTile.type === tile.type) {
        firstButton.classList.remove("is-selected");
        firstButton.setAttribute("aria-pressed", "false");
        match.selected = [uid];
        button.classList.add("is-selected");
        button.setAttribute("aria-pressed", "true");
        return;
      }

      if (firstTile.wordId === tile.wordId) {
        firstTile.matched = true;
        tile.matched = true;

        firstButton.classList.remove("is-selected");
        button.classList.remove("is-selected");

        firstButton.classList.add("is-matched");
        button.classList.add("is-matched");

        firstButton.disabled = true;
        button.disabled = true;

        firstButton.setAttribute("aria-pressed", "true");
        button.setAttribute("aria-pressed", "true");

        match.selected = [];
        match.matches += 1;

        awardXp(5);
        match.xpEarned += 5;
        updateMatchStatus();

        Sound.match(match.matches);

        if (match.matches >= match.words.length) {
          completeMatch();
        }
        return;
      }

      match.lock = true;
      match.mistakes += 1;
      addMissedWord(tile.wordId);
      addMissedWord(firstTile.wordId);
      match.selected = [firstUid, uid];

      firstButton.classList.remove("is-selected");
      button.classList.remove("is-selected");

      firstButton.classList.add("is-wrong");
      button.classList.add("is-wrong");

      firstButton.setAttribute("aria-pressed", "false");
      button.setAttribute("aria-pressed", "false");

      updateMatchStatus();
      Sound.wrong();

      match.timeoutId = window.setTimeout(() => {
        match.timeoutId = null;
        if (!match.active || match.finished) return;

        firstButton.classList.remove("is-wrong");
        button.classList.remove("is-wrong");

        match.selected = [];
        match.lock = false;
      }, 720);
    }
  }

  function completeMatch() {
    if (!match.active || match.finished) return;

    match.finished = true;
    match.active = false;
    match.lock = true;

    const elapsed = match.started
      ? Math.max(0, window.performance.now() - match.startTime)
      : 0;
    match.elapsed = elapsed;

    stopMatchTimer();
    clearMatchPending();

    let bonus = 0;
    if (match.mistakes === 0) {
      bonus = 5;
      awardXp(bonus);
      match.xpEarned += bonus;
    }

    const totalPairs = match.words.length;
    const category = match.category;
    const topicId = match.topicId || null;
    const mistakes = match.mistakes;
    const xpEarned = match.xpEarned;

    let badgeIcon = "i-trophy";
    let badgeTone = "";
    let title;
    let copy;

    if (mistakes === 0) {
      title = "จับคู่ครบแบบไร้ที่ติ!";
      copy =
        "ใช้เวลา " +
        formatClock(elapsed) +
        " โดยไม่พลาดเลย รับโบนัสไม่พลาดเพิ่ม 5 XP ไปด้วย";
    } else if (mistakes <= 2) {
      title = "จับคู่ครบแล้ว เก่งมาก!";
      copy =
        "ใช้เวลา " +
        formatClock(elapsed) +
        " พลาดแค่ " +
        String(mistakes) +
        " ครั้ง ใกล้ไร้ที่ติแล้ว";
      badgeIcon = "i-star";
      badgeTone = "is-good";
    } else {
      title = "จับคู่ครบทุกคู่แล้ว!";
      copy =
        "ใช้เวลา " +
        formatClock(elapsed) +
        " พลาด " +
        String(mistakes) +
        " ครั้ง ลองอีกรอบจะไวขึ้นแน่";
      badgeIcon = "i-sparkles";
      badgeTone = "is-try";
    }

    showResult({
      mode: "match",
      category: category,
      topicId: topicId,
      origin: match.origin || currentOrigin(),
      wordsReviewed: totalPairs,
      xpEarned: xpEarned,
      missed: [],
      replay: function () {
        if (topicId) {
          startMatch("all", topicId);
        } else {
          startMatch(category);
        }
      },
      reviewMissed: null,
      kicker: "จับคู่ครบทุกคู่",
      title: title,
      copy: copy,
      badgeIcon: badgeIcon,
      badgeTone: badgeTone,
      stats: [
        { label: "เวลา", value: formatClock(elapsed) },
        { label: "พลาด", value: mistakes + " ครั้ง" },
        { label: "จับคู่", value: totalPairs + " คู่" }
      ]
    });
  }

  function handleDocumentClick(event) {
    const backButton = event.target.closest("[data-go-home]");
    if (backButton) {
      event.preventDefault();
      Sound.click();
      goHome();
      return;
    }

    const libraryBackButton = event.target.closest("[data-go-library]");
    if (libraryBackButton) {
      event.preventDefault();
      Sound.click();
      returnToLibrary();
      return;
    }

    const favoriteButton = event.target.closest("[data-favorite-toggle]");
    if (favoriteButton) {
      event.preventDefault();
      toggleFavorite(favoriteButton.dataset.favoriteToggle);
      return;
    }

    const listAddButton = event.target.closest("[data-list-add]");
    if (listAddButton) {
      event.preventDefault();
      const wordId = listAddButton.dataset.listAdd;
      if (wordId) openListPicker(wordId, listAddButton);
      return;
    }

    const listRemoveButton = event.target.closest("[data-list-remove-word]");
    if (listRemoveButton) {
      event.preventDefault();
      const wordId = listRemoveButton.dataset.listRemoveWord;
      if (
        listsState.activeListId &&
        wordId &&
        removeWordFromList(listsState.activeListId, wordId)
      ) {
        showToast("นำคำออกจากรายการแล้ว");
      }
      return;
    }

    const speakButton = event.target.closest("[data-speak]");
    if (speakButton) {
      event.preventDefault();
      speak(speakButton.dataset.speak);
    }
  }

  const PRESSABLE_SELECTOR =
    "button, [role='button'], summary.settings-summary";
  const NAV_GUARD_SELECTOR = [
    "[data-go-home]",
    "[data-go-library]",
    "#brand-home",
    "#open-learning",
    "#goal-start-activity",
    "#open-library",
    "#open-vocabulary-search",
    "#vocabulary-search-quickstart",
    "#vocabulary-search-quiz-quickstart",
    "#open-favorites",
    "#open-lists",
    "#open-progress",
    "#open-achievements",
    "#achievements-back",
    "#lists-back",
    "#lists-create-button",
    ".list-card",
    ".list-add-button",
    "#list-start-flash",
    "#list-start-quiz",
    "#list-rename-button",
    "#list-delete-button",
    "[data-list-remove-word]",
    "[data-list-picker-toggle]",
    "#list-picker-new-create",
    "#list-picker-done",
    "#list-name-save",
    "#list-name-cancel",
    "#start-quiz",
    "#start-flash",
    "#start-match",
    "#start-sentence",
    ".topic-box",
    ".topic-quickstart-button",
    "[data-topic-answer]",
    "[data-favorite-toggle]",
    "#level-board-open",
    "#topic-load-more",
    "#vocabulary-search-load-more",
    "#result-replay",
    "#result-review",
    "#result-topic-button",
    "#result-search-button",
    "#result-home-button",
    "#favorites-start-flash",
    "#favorites-start-quiz",
    "#missed-review-start",
    "#due-review-start",
    "#quiz-next",
    "#flash-known",
    "#flash-again",
    "#flash-flip",
    "#start-confirm-accept",
    "#start-confirm-cancel",
    "#reset-confirm",
    "#reset-cancel",
    "#reset-progress",
    "#backup-export",
    "#backup-import",
    "#restore-confirm",
    "#restore-cancel",
    ".floating-nav-button"
  ].join(",");

  function clearPressedState() {
    $$(".is-pressing").forEach((element) => {
      element.classList.remove("is-pressing");
    });
  }

  function handlePointerDown(event) {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const target =
      event.target && event.target.closest
        ? event.target.closest(PRESSABLE_SELECTOR)
        : null;
    if (!target) return;
    if (
      target.disabled ||
      target.getAttribute("aria-disabled") === "true"
    ) {
      return;
    }
    clearPressedState();
    target.classList.add("is-pressing");
  }

  function handleGuardedClick(event) {
    const target =
      event.target && event.target.closest
        ? event.target.closest(NAV_GUARD_SELECTOR)
        : null;
    if (!target || target.disabled) return;

    const now = window.performance.now();
    const last = Number(target.dataset.guardAt || 0);
    if (last && now - last < NAV_GUARD_MS) {
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }
    target.dataset.guardAt = String(now);
  }

  function closeQuizSettings() {
    if (!els.quizSettings || !els.quizSettings.open) return;
    els.quizSettings.close();
    syncModalOpenClass();
  }

  function bindEvents() {
    document.addEventListener("click", handleGuardedClick, true);
    document.addEventListener("pointerdown", handlePointerDown, {
      passive: true
    });
    document.addEventListener("pointerup", clearPressedState, {
      passive: true
    });
    document.addEventListener("pointercancel", clearPressedState, {
      passive: true
    });
    window.addEventListener("blur", clearPressedState);
    window.addEventListener("popstate", handlePopState);

    if (els.floatingNav) {
      els.floatingNav.addEventListener("click", (event) => {
        const button = event.target.closest("[data-nav-target]");
        if (!button || !els.floatingNav.contains(button)) return;
        Sound.click();
        navigatePrimaryNavigation(button.dataset.navTarget);
      });
    }

    if (els.brandHome) {
      els.brandHome.addEventListener("click", () => {
        Sound.click();
        goHome();
      });
    }

    if (els.soundToggle) {
      els.soundToggle.addEventListener("click", toggleSound);
    }

    const homeGamesEntry = $("#open-games");
    if (homeGamesEntry) {
      homeGamesEntry.addEventListener("click", () => {
        Sound.click();
        openGames();
      });
    }

    if (els.openLearning) {
      els.openLearning.addEventListener("click", () => {
        Sound.click();
        openLearning();
      });
    }

    if (els.learnNavBack) {
      els.learnNavBack.addEventListener("click", () => {
        Sound.click();
        goBackInLearning();
      });
    }

    if (els.learnLevelBar) {
      els.learnLevelBar.addEventListener("click", (event) => {
        const chip = event.target.closest("[data-learn-level]");
        if (!chip || !els.learnLevelBar.contains(chip)) return;
        setLearningLevel(chip.dataset.learnLevel);
      });
    }

    if (els.learnReviewWeak) {
      els.learnReviewWeak.addEventListener("click", () => {
        Sound.click();
        startLearningWeakReview();
      });
    }

    if (els.learnModules) {
      els.learnModules.addEventListener("click", (event) => {
        const card = event.target.closest("[data-learn-module]");
        if (!card || !els.learnModules.contains(card)) return;
        const moduleId = card.dataset.learnModule;
        if (!learnModuleById(moduleId)) return;
        Sound.click();
        navigateLearning({ screen: "learn", view: "module", moduleId: moduleId });
      });
    }

    if (els.learnModuleStart) {
      els.learnModuleStart.addEventListener("click", () => {
        if (learnRoute.view !== "module") return;
        Sound.click();
        startLearningSession(learnRoute.moduleId, null, { mode: "practice" });
      });
    }

    if (els.learnModuleExamStart) {
      els.learnModuleExamStart.addEventListener("click", () => {
        if (learnRoute.view !== "module" || !learningModuleExamReady(learnRoute.moduleId)) return;
        Sound.click();
        startLearningSession(learnRoute.moduleId, null, { mode: "exam" });
      });
    }

    if (els.learnModuleItems) {
      els.learnModuleItems.addEventListener("click", (event) => {
        const row = event.target.closest("[data-learn-lesson]");
        if (!row || !els.learnModuleItems.contains(row)) return;
        if (learnRoute.view !== "module") return;
        const lessonId = row.dataset.learnLesson;
        if (!learnItemExists(learnRoute.moduleId, lessonId)) return;
        Sound.click();
        navigateLearning({
          screen: "learn",
          view: "lesson",
          moduleId: learnRoute.moduleId,
          lessonId: lessonId
        });
      });
    }

    if (els.learnGrammarStages) {
      els.learnGrammarStages.addEventListener("click", (event) => {
        const button = event.target.closest("[data-grammar-stage]");
        if (!button || !els.learnGrammarStages.contains(button)) return;
        const level = button.dataset.grammarStage;
        if (!grammarStageUnlocked(level) || selectedGrammarStage === level) return;
        Sound.click();
        selectedGrammarStage = level;
        grammarStageSelectionExplicit = true;
        renderLearningGrammarStages();
      });
    }

    if (els.learnGrammarGameModes) {
      els.learnGrammarGameModes.addEventListener("click", (event) => {
        const button = event.target.closest("[data-learn-game-mode]");
        if (!button || !els.learnGrammarGameModes.contains(button)) return;
        const mode = button.dataset.learnGameMode;
        if (!LEARNING_GAME_MODES[mode] || selectedLearningGameMode === mode) return;
        Sound.click();
        selectedLearningGameMode = mode;
        renderLearningGameModes();
        updateGrammarGameStart();
      });
    }

    if (els.learnGrammarGameStart) {
      els.learnGrammarGameStart.addEventListener("click", () => {
        if (els.learnGrammarGameStart.disabled) return;
        Sound.click();
        startLearningGrammarGame();
      });
    }

    if (els.learnQuestionErrorBack) {
      els.learnQuestionErrorBack.addEventListener("click", () => {
        if (!learnSession || !learnSession.invalid) return;
        Sound.click();
        goBackInLearning();
      });
    }

    if (els.learnLessonStart) {
      els.learnLessonStart.addEventListener("click", () => {
        if (learnRoute.view !== "lesson") return;
        Sound.click();
        startLearningSession(learnRoute.moduleId, learnRoute.lessonId);
      });
    }

    if (els.learnAudioButton) {
      els.learnAudioButton.addEventListener("click", () => {
        if (!learnSession || learnSession.finished) return;
        const entry = learnSession.entries[learnSession.index];
        const audioText = entry && entry.question ? entry.question.audioText : "";
        if (audioText) speak(audioText);
      });
    }

    if (els.learnAnswerMode) {
      els.learnAnswerMode.addEventListener("click", (event) => {
        const button = event.target.closest("[data-learn-answer-mode]");
        if (!button || !els.learnAnswerMode.contains(button)) return;
        if (!learnSession || learnSession.answered) return;
        const mode = button.dataset.learnAnswerMode;
        if (mode !== "typed" && mode !== "choice") return;
        if (learnAnswerMode === mode) return;
        Sound.click();
        setLearnAnswerMode(mode);
      });
    }

    if (els.learnOptions) {
      els.learnOptions.addEventListener("click", (event) => {
        const button = event.target.closest(".learn-option-button");
        if (!button || button.disabled || !els.learnOptions.contains(button)) return;
        if (!learnSession || learnSession.answered) return;
        const entry = learnSession.entries[learnSession.index];
        if (!entry || (entry.question.type !== "choice" && entry.question.type !== "translation")) return;
        const index = Number(button.dataset.learnChoice);
        if (!Number.isInteger(index)) return;
        const choice = learnSession.currentChoices[index];
        if (typeof choice !== "string") return;
        submitLearningAnswer(choice);
      });
    }

    if (els.learnAnswerInput) {
      els.learnAnswerInput.addEventListener("input", () => {
        els.learnAnswerInput.removeAttribute("aria-invalid");
      });
      els.learnAnswerInput.addEventListener("keydown", (event) => {
        if (event.key !== "Enter" || event.isComposing) return;
        event.preventDefault();
        if (!learnSession || learnSession.answered) return;
        const entry = learnSession.entries[learnSession.index];
        if (!entry || (learnAnswerMode !== "typed" && entry.question.type !== "fill")) return;
        if (entry.question.type === "order" || entry.question.type === "match") return;
        submitLearningAnswer(els.learnAnswerInput.value);
      });
    }

    if (els.learnSubmit) {
      els.learnSubmit.addEventListener("click", () => {
        if (!learnSession || learnSession.answered) return;
        const entry = learnSession.entries[learnSession.index];
        if (!entry) return;
        if (entry.question.type === "order") {
          const tokens = Array.isArray(entry.question.tokens) ? entry.question.tokens : [];
          if ((learnSession.orderTokens || []).length !== tokens.length) return;
          const answer = learnSession.orderTokens
            .map((tokenIndex) => tokens[tokenIndex] ? tokens[tokenIndex].text : "")
            .join(" ");
          Sound.click();
          submitLearningAnswer(answer);
          return;
        }
        if (entry.question.type === "match") {
          if (!learningMatchComplete(entry.question, learnSession.matchAnswers || {})) return;
          Sound.click();
          submitLearningAnswer();
          return;
        }
        if (entry.question.type === "fill" || learnAnswerMode === "typed") {
          const value = els.learnAnswerInput ? els.learnAnswerInput.value : "";
          if (!String(value).trim()) {
            if (els.learnAnswerInput) {
              els.learnAnswerInput.setAttribute("aria-invalid", "true");
              els.learnAnswerInput.focus();
            }
            return;
          }
          submitLearningAnswer(value);
        }
      });
    }

    if (els.learnOrderPool) {
      els.learnOrderPool.addEventListener("click", (event) => {
        const button = event.target.closest("[data-learn-order-add]");
        if (!button || !els.learnOrderPool.contains(button)) return;
        if (!learnSession || learnSession.answered) return;
        const entry = learnSession.entries[learnSession.index];
        if (!entry || entry.question.type !== "order" || !Array.isArray(entry.question.tokens)) return;
        const tokenIndex = Number(button.dataset.learnOrderAdd);
        if (!Number.isInteger(tokenIndex)) return;
        const pool = learnSession.orderPool || [];
        const position = pool.indexOf(tokenIndex);
        if (position === -1) return;
        pool.splice(position, 1);
        learnSession.orderTokens.push(tokenIndex);
        Sound.click();
        renderLearnOrder();
      });
    }

    if (els.learnOrderBuilt) {
      els.learnOrderBuilt.addEventListener("click", (event) => {
        const button = event.target.closest("[data-learn-order-remove]");
        if (!button || !els.learnOrderBuilt.contains(button)) return;
        if (!learnSession || learnSession.answered) return;
        const entry = learnSession.entries[learnSession.index];
        if (!entry || entry.question.type !== "order" || !Array.isArray(entry.question.tokens)) return;
        const builtIndex = Number(button.dataset.learnOrderRemove);
        if (!Number.isInteger(builtIndex)) return;
        const tokens = learnSession.orderTokens || [];
        if (builtIndex < 0 || builtIndex >= tokens.length) return;
        const removed = tokens.splice(builtIndex, 1)[0];
        learnSession.orderPool = learnSession.orderPool || [];
        learnSession.orderPool.push(removed);
        Sound.click();
        renderLearnOrder();
      });
    }

    if (els.learnOrderReset) {
      els.learnOrderReset.addEventListener("click", () => {
        if (!learnSession || learnSession.answered) return;
        const entry = learnSession.entries[learnSession.index];
        if (!entry || entry.question.type !== "order" || !Array.isArray(entry.question.tokens)) return;
        Sound.click();
        learnSession.orderTokens = [];
        learnSession.orderPool = shuffle(entry.question.tokens.map((token, index) => index));
        renderLearnOrder();
      });
    }

    if (els.learnMatchList) {
      els.learnMatchList.addEventListener("change", (event) => {
        const select = event.target.closest("[data-learn-match]");
        if (!select || !els.learnMatchList.contains(select)) return;
        if (!learnSession || learnSession.answered) return;
        const entry = learnSession.entries[learnSession.index];
        if (!entry || entry.question.type !== "match" || !Array.isArray(entry.question.matchPairs)) return;
        const index = Number(select.dataset.learnMatch);
        if (!Number.isInteger(index)) return;
        learnSession.matchAnswers = learnSession.matchAnswers || {};
        learnSession.matchAnswers[index] = select.value;
        if (els.learnSubmit && entry) {
          els.learnSubmit.disabled = !learningMatchComplete(entry.question, learnSession.matchAnswers);
        }
      });
    }

    if (els.learnMatchReset) {
      els.learnMatchReset.addEventListener("click", () => {
        if (!learnSession || learnSession.answered) return;
        const entry = learnSession.entries[learnSession.index];
        if (!entry || entry.question.type !== "match" || !Array.isArray(entry.question.matchPairs)) return;
        Sound.click();
        learnSession.matchAnswers = {};
        $$(".learn-match-select", els.learnMatchList).forEach((select) => {
          select.value = "";
          select.classList.remove("is-correct", "is-wrong");
        });
        if (els.learnSubmit) els.learnSubmit.disabled = true;
      });
    }

    if (els.learnNext) {
      els.learnNext.addEventListener("click", () => {
        if (!learnSession || !learnSession.answered || learnSession.finished) return;
        Sound.click();
        if (
          (learnSession.gameMode && learnSession.gameOver) ||
          learnSession.index >= learnSession.entries.length - 1
        ) {
          finishLearningSession();
          return;
        }
        learnSession.index += 1;
        renderLearningQuestion();
        if (!reducedMotion) scrollToTopSmooth();
        else scrollToTopInstant();
        if (els.learnQuestionTitle) focusElementSoon(els.learnQuestionTitle);
      });
    }

    if (els.learnResultMissed) {
      els.learnResultMissed.addEventListener("click", (event) => {
        const button = event.target.closest("[data-learn-review-lesson]");
        if (!button || !els.learnResultMissed.contains(button) || !learnSession) return;
        const lessonId = button.dataset.learnReviewLesson;
        const moduleId = learnSession.moduleId;
        if (!learnItemExists(moduleId, lessonId)) return;
        Sound.click();
        navigateLearning({
          screen: "learn",
          view: "lesson",
          moduleId: moduleId,
          lessonId: lessonId
        }, { focus: true });
      });
    }

    if (els.learnResultReviewErrors) {
      els.learnResultReviewErrors.addEventListener("click", () => {
        if (!learnSession || !learnSession.missed.length) return;
        const previous = learnSession;
        Sound.click();
        startLearningSession(previous.moduleId, null, {
          entries: previous.missed.slice(),
          mode: previous.gameMode ? "game" : "review",
          gameMode: previous.gameMode,
          grammarStage: previous.grammarStage
        });
      });
    }

    if (els.learnResultRepeat) {
      els.learnResultRepeat.addEventListener("click", () => {
        if (!learnLastSession) return;
        Sound.click();
        startLearningSession(
          learnLastSession.moduleId,
          learnLastSession.lessonId,
          {
            entries: learnLastSession.entries.slice(),
            mode: learnLastSession.mode,
            gameMode: learnLastSession.gameMode,
            grammarStage: learnLastSession.grammarStage
          }
        );
      });
    }

    if (els.learnResultModule) {
      els.learnResultModule.addEventListener("click", () => {
        Sound.click();
        const moduleId = learnSession ? learnSession.moduleId : learnRoute.moduleId;
        if (!moduleId || moduleId === "review") {
          navigateLearning(
            { screen: "learn", view: "hub" },
            { direction: "back", focus: true }
          );
          return;
        }
        navigateLearning(
          { screen: "learn", view: "module", moduleId: moduleId },
          { direction: "back", focus: true }
        );
      });
    }

    if (els.goalStartActivity) {
      els.goalStartActivity.addEventListener("click", (event) => {
        Sound.click();
        openHomeModeConfirm("quiz", event.currentTarget);
      });
    }

    if (els.quizSettings && els.settingsSummary) {
      els.settingsSummary.addEventListener("click", () => {
        if (els.quizSettings.open) return;
        if (typeof els.quizSettings.showModal !== "function") return;
        Sound.click();
        els.quizSettings.showModal();
        els.settingsSummary.setAttribute("aria-expanded", "true");
        document.body.classList.add("modal-open");
      });

      [$("#quiz-settings-close"), $("#quiz-settings-done")].forEach(
        (button) => {
          if (!button) return;
          button.addEventListener("click", () => {
            Sound.click();
            closeQuizSettings();
          });
        }
      );

      els.quizSettings.addEventListener("click", (event) => {
        if (event.target !== els.quizSettings) return;
        const bounds = els.quizSettings.getBoundingClientRect();
        const outside =
          event.clientX < bounds.left ||
          event.clientX > bounds.right ||
          event.clientY < bounds.top ||
          event.clientY > bounds.bottom;
        if (outside) closeQuizSettings();
      });

      els.quizSettings.addEventListener("close", () => {
        els.settingsSummary.setAttribute("aria-expanded", "false");
        syncModalOpenClass();
      });
    }

    if (els.weeklyBars) {
      els.weeklyBars.addEventListener("click", (event) => {
        const button = event.target.closest(".weekly-day");
        if (!button || !els.weeklyBars.contains(button)) return;
        const dateValue = button.dataset.historyDate;
        if (!dateValue || !validDateKey(dateValue)) return;
        if (dateValue === selectedHistoryDate) return;
        selectedHistoryDate = dateValue;
        Sound.click();
        renderWeeklyHistory();
        const nextButton = els.weeklyBars.querySelector(
          '[data-history-date="' + dateValue + '"]'
        );
        if (nextButton) nextButton.focus({ preventScroll: true });
      });
    }

    if (els.openProgress) {
      els.openProgress.addEventListener("click", () => {
        Sound.click();
        openProgress();
      });
    }

    if (els.openAchievements) {
      els.openAchievements.addEventListener("click", () => {
        Sound.click();
        openAchievements();
      });
    }

    if (els.achievementsBack) {
      els.achievementsBack.addEventListener("click", () => {
        Sound.click();
        returnToProfileFromAchievements();
      });
    }

    if (els.achievementGrid) {
      els.achievementGrid.addEventListener("click", (event) => {
        const button = event.target.closest("[data-achievement-share]");
        if (!button || !els.achievementGrid.contains(button)) return;
        const achievement = PROFILE_ACHIEVEMENTS.find(
          (item) => item.id === button.dataset.achievementShare
        );
        if (
          !achievement ||
          !validDateKey(
            state.achievementUnlockDates &&
              state.achievementUnlockDates[achievement.id]
          )
        ) {
          return;
        }
        Sound.click();
        openAchievementShare(achievement.id);
      });
    }

    if (els.achievementShareClose) {
      els.achievementShareClose.addEventListener("click", () => {
        Sound.click();
        closeAchievementShare();
      });
    }

    if (els.achievementShareSend) {
      els.achievementShareSend.addEventListener("click", shareAchievementImage);
    }

    if (els.achievementShareDownload) {
      els.achievementShareDownload.addEventListener(
        "click",
        downloadAchievementImage
      );
    }

    if (els.achievementShareDialog) {
      els.achievementShareDialog.addEventListener("close", () => {
        releaseAchievementShareSession();
        syncModalOpenClass();
      });
      els.achievementShareDialog.addEventListener("click", (event) => {
        if (event.target === els.achievementShareDialog) {
          closeAchievementShare();
        }
      });
    }

    if (els.progressMonthPrev) {
      els.progressMonthPrev.addEventListener("click", () => {
        changeProgressMonth(-1);
      });
    }

    if (els.progressMonthNext) {
      els.progressMonthNext.addEventListener("click", () => {
        changeProgressMonth(1);
      });
    }

    if (els.progressCalendar) {
      els.progressCalendar.addEventListener("click", (event) => {
        const button = event.target.closest(".progress-day");
        if (!button || !els.progressCalendar.contains(button)) {
          return;
        }
        const dateValue = button.dataset.progressDate;
        if (!dateValue || !validDateKey(dateValue)) return;
        if (dateValue === selectedProgressDate) return;
        selectedProgressDate = dateValue;
        Sound.click();
        renderMonthlyProgress();
        const nextButton = els.progressCalendar.querySelector(
          '[data-progress-date="' + dateValue + '"]'
        );
        if (nextButton) nextButton.focus({ preventScroll: true });
      });
    }

    if (els.progressGoalOptions) {
      els.progressGoalOptions.addEventListener("click", (event) => {
        const button = event.target.closest(".progress-goal-option");
        if (!button || !els.progressGoalOptions.contains(button)) return;
        const nextGoal = Number(button.dataset.dailyGoal);
        if (DAILY_GOAL_OPTIONS.indexOf(nextGoal) === -1) return;
        if (dailyGoalXp() === nextGoal) return;
        state.dailyGoal = nextGoal;
        saveState();
        syncDailyGoalUi();
        renderGoal();
        Sound.click();
        showToast(
          "ตั้งเป้าหมายรายวันเป็น " + formatNumber(nextGoal) + " XP แล้ว"
        );
      });
    }

    if (els.progressSpeechVoice) {
      els.progressSpeechVoice.addEventListener("change", () => {
        state.speechVoice = els.progressSpeechVoice.value || "";
        saveState();
        syncSpeechSettingsUi();
        Sound.click();
      });
    }

    if (els.progressSpeechRates) {
      els.progressSpeechRates.addEventListener("click", (event) => {
        const button = event.target.closest("[data-speech-rate]");
        if (!button || !els.progressSpeechRates.contains(button)) return;
        const rate = normalizeSpeechRate(button.dataset.speechRate);
        if (normalizeSpeechRate(state.speechRate) === rate) return;
        state.speechRate = rate;
        saveState();
        syncSpeechSettingsUi();
        Sound.click();
        showToast("ตั้งความเร็วเสียงเป็น " + formatSpeechRate(rate) + " แล้ว");
      });
    }

    if (els.progressSpeechTest) {
      els.progressSpeechTest.addEventListener("click", () => {
        Sound.click();
        speak("Hello! This is how your pronunciation voice sounds.");
      });
    }

    if (
      window.speechSynthesis &&
      typeof window.speechSynthesis.addEventListener === "function"
    ) {
      window.speechSynthesis.addEventListener("voiceschanged", () => {
        if (activeScreen === "progress") syncSpeechSettingsUi();
      });
    }

    if (els.openLibrary) {
      els.openLibrary.addEventListener("click", () => {
        Sound.click();
        openLibrary();
      });
    }

    if (els.openVocabularySearch) {
      els.openVocabularySearch.addEventListener("click", () => {
        Sound.click();
        openVocabularySearch();
      });
    }

    if (els.vocabularySearchInput) {
      els.vocabularySearchInput.addEventListener("input", () => {
        vocabularySearchState.query = els.vocabularySearchInput.value;
        vocabularySearchState.renderedCount = LIBRARY_WORD_BATCH;
        scheduleVocabularySearchRecentSave();
        renderVocabularySearch();
      });
      els.vocabularySearchInput.addEventListener("keydown", (event) => {
        if (event.key !== "Enter" || event.isComposing) return;
        event.preventDefault();
        flushVocabularySearchRecentSave();
      });
      els.vocabularySearchInput.addEventListener("blur", () => {
        flushVocabularySearchRecentSave();
      });
    }

    if (els.vocabularySearchClear) {
      els.vocabularySearchClear.addEventListener("click", () => {
        Sound.click();
        flushVocabularySearchRecentSave();
        clearVocabularySearchRecentTimer();
        vocabularySearchState.query = "";
        vocabularySearchState.renderedCount = LIBRARY_WORD_BATCH;
        if (els.vocabularySearchInput) {
          els.vocabularySearchInput.value = "";
          els.vocabularySearchInput.focus({ preventScroll: true });
        }
        renderVocabularySearch();
      });
    }

    if (els.vocabularySearchRecentList) {
      els.vocabularySearchRecentList.addEventListener("click", (event) => {
        const chip = event.target.closest("[data-recent-search]");
        if (!chip || !els.vocabularySearchRecentList.contains(chip)) return;
        const term = chip.dataset.recentSearch || "";
        if (!term.trim()) return;
        Sound.click();
        clearVocabularySearchRecentTimer();
        vocabularySearchState.query = term;
        vocabularySearchState.renderedCount = LIBRARY_WORD_BATCH;
        if (els.vocabularySearchInput) {
          els.vocabularySearchInput.value = term;
        }
        recordRecentSearch(term);
        renderVocabularySearch();
      });
    }

    if (els.vocabularySearchRecentClear) {
      els.vocabularySearchRecentClear.addEventListener("click", () => {
        clearVocabularySearchRecentTimer();
        if (!Array.isArray(state.recentSearches) || !state.recentSearches.length) {
          return;
        }
        Sound.click();
        state.recentSearches = [];
        saveState();
        renderVocabularySearchRecent();
        showToast("ล้างประวัติการค้นหาล่าสุดแล้ว");
      });
    }

    const vocabularySearchBack = $("#screen-search .back-button");
    if (vocabularySearchBack) {
      vocabularySearchBack.addEventListener("click", () => {
        flushVocabularySearchRecentSave();
      });
    }

    if (els.vocabularySearchLevels) {
      els.vocabularySearchLevels.addEventListener("click", (event) => {
        const chip = event.target.closest("[data-search-level]");
        if (!chip || !els.vocabularySearchLevels.contains(chip)) return;
        const level = chip.dataset.searchLevel;
        if (LEVEL_IDS.indexOf(level) === -1) return;
        if (vocabularySearchState.level === level) return;
        Sound.click();
        vocabularySearchState.level = level;
        vocabularySearchState.renderedCount = LIBRARY_WORD_BATCH;
        renderVocabularySearch();
      });
    }

    if (els.vocabularySearchTopic) {
      els.vocabularySearchTopic.addEventListener("change", () => {
        const selectedTopic = els.vocabularySearchTopic.value;
        const topic =
          selectedTopic === "all" ||
          LIBRARY_TOPIC_BY_ID.has(selectedTopic)
            ? selectedTopic
            : "all";
        if (vocabularySearchState.topic === topic) return;
        Sound.click();
        vocabularySearchState.topic = topic;
        vocabularySearchState.renderedCount = LIBRARY_WORD_BATCH;
        renderVocabularySearch();
      });
    }

    if (els.vocabularySearchResetFilters) {
      els.vocabularySearchResetFilters.addEventListener("click", () => {
        if (!vocabularySearchFiltersActive()) return;
        Sound.click();
        resetVocabularySearchFilters();
      });
    }

    if (els.vocabularySearchQuickstart) {
      els.vocabularySearchQuickstart.addEventListener("click", () => {
        if (!vocabularySearchState.matches.length) return;
        Sound.click();
        flushVocabularySearchRecentSave();
        startVocabularySearchFlashcards();
      });
    }

    if (els.vocabularySearchQuizQuickstart) {
      els.vocabularySearchQuizQuickstart.addEventListener("click", () => {
        if (!vocabularySearchState.matches.length) return;
        Sound.click();
        flushVocabularySearchRecentSave();
        startVocabularySearchQuiz();
      });
    }

    if (els.vocabularySearchLoadMore) {
      els.vocabularySearchLoadMore.addEventListener("click", () => {
        if (
          vocabularySearchState.renderedCount >=
          vocabularySearchState.matches.length
        ) {
          return;
        }
        Sound.click();
        vocabularySearchState.renderedCount = Math.min(
          vocabularySearchState.renderedCount + LIBRARY_WORD_BATCH,
          vocabularySearchState.matches.length
        );
        renderVocabularySearch();
      });
    }

    if (els.vocabularySearchResults) {
      els.vocabularySearchResults.addEventListener("click", (event) => {
        if (event.target.closest("button, a, input, select, textarea")) return;
        const card = event.target.closest(".vocabulary-search-result");
        if (
          !card ||
          !els.vocabularySearchResults.contains(card) ||
          !card.dataset.wordId
        ) {
          return;
        }
        openWordDetails(card.dataset.wordId);
      });
      els.vocabularySearchResults.addEventListener("keydown", (event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        const card = event.target.closest(".vocabulary-search-result");
        if (
          !card ||
          event.target !== card ||
          !els.vocabularySearchResults.contains(card) ||
          !card.dataset.wordId
        ) {
          return;
        }
        event.preventDefault();
        openWordDetails(card.dataset.wordId);
      });
    }

    if (els.wordDetailContent) {
      els.wordDetailContent.addEventListener("click", (event) => {
        const editButton = event.target.closest("[data-word-note-edit]");
        const cancelButton = event.target.closest("[data-word-note-cancel]");
        const removeButton = event.target.closest("[data-word-note-remove]");
        const actionButton = editButton || cancelButton || removeButton;
        if (!actionButton || !els.wordDetailContent.contains(actionButton)) return;

        const word = currentWordDetailId
          ? wordById.get(currentWordDetailId)
          : null;
        if (!word) return;
        event.preventDefault();
        Sound.click();

        if (editButton) {
          wordNoteEditorId = word.id;
          renderWordDetail(word);
          focusElementSoon($("[data-word-note-input]", els.wordDetailContent));
          return;
        }

        wordNoteEditorId = null;
        if (removeButton) {
          saveWordNote(word.id, "");
          renderWordDetail(word);
          focusElementSoon($("[data-word-note-edit]", els.wordDetailContent));
          showToast("ลบบันทึกส่วนตัวแล้ว");
          return;
        }

        renderWordDetail(word);
        focusElementSoon($("[data-word-note-edit]", els.wordDetailContent));
      });
      els.wordDetailContent.addEventListener("submit", (event) => {
        const form = event.target.closest("[data-word-note-form]");
        if (!form || !els.wordDetailContent.contains(form)) return;
        event.preventDefault();

        const word = currentWordDetailId
          ? wordById.get(currentWordDetailId)
          : null;
        if (!word) return;
        const input = $("[data-word-note-input]", form);
        const savedNote = saveWordNote(word.id, input ? input.value : "");
        wordNoteEditorId = null;
        renderWordDetail(word);
        focusElementSoon($("[data-word-note-edit]", els.wordDetailContent));
        Sound.click();
        showToast(savedNote ? "บันทึกส่วนตัวแล้ว" : "ลบบันทึกส่วนตัวแล้ว");
      });
    }

    if (els.wordDetailBack) {
      els.wordDetailBack.addEventListener("click", () => {
        Sound.click();
        returnToVocabularySearch();
      });
    }

    if (els.missedReview) {
      els.missedReview.addEventListener("click", (event) => {
        const startButton = event.target.closest("#missed-review-start");
        if (!startButton || !els.missedReview.contains(startButton)) return;
        Sound.click();
        openMissedReviewConfirm(startButton);
      });
    }

    if (els.dueReview) {
      els.dueReview.addEventListener("click", (event) => {
        const startButton = event.target.closest("#due-review-start");
        if (!startButton || !els.dueReview.contains(startButton)) return;
        Sound.click();
        openDueReviewConfirm(startButton);
      });
    }

    if (els.openFavorites) {
      els.openFavorites.addEventListener("click", () => {
        Sound.click();
        openFavorites();
      });
    }

    if (els.favoritesStartFlash) {
      els.favoritesStartFlash.addEventListener("click", () => {
        Sound.click();
        startFavoritesFlash();
      });
    }

    if (els.favoritesStartQuiz) {
      els.favoritesStartQuiz.addEventListener("click", () => {
        Sound.click();
        startFavoritesQuiz();
      });
    }

    if (els.openLists) {
      els.openLists.addEventListener("click", () => {
        Sound.click();
        openLists();
      });
    }

    if (els.listsBack) {
      els.listsBack.addEventListener("click", () => {
        Sound.click();
        if (listsState.view === "detail" && listsState.activeListId) {
          closeListDetail();
        } else {
          returnToLibrary();
        }
      });
    }

    if (els.listsCreateButton) {
      els.listsCreateButton.addEventListener("click", (event) => {
        Sound.click();
        openListNameModal("create", null, event.currentTarget);
      });
    }

    if (els.listsGrid) {
      els.listsGrid.addEventListener("click", (event) => {
        const card = event.target.closest(".list-card");
        if (!card || !els.listsGrid.contains(card)) return;
        const listId = card.dataset.listOpen;
        if (!listId || !listById(listId)) return;
        Sound.click();
        openListDetail(listId);
      });
    }

    if (els.listRenameButton) {
      els.listRenameButton.addEventListener("click", (event) => {
        if (!listsState.activeListId) return;
        Sound.click();
        openListNameModal(
          "rename",
          listsState.activeListId,
          event.currentTarget
        );
      });
    }

    if (els.listDeleteButton) {
      els.listDeleteButton.addEventListener("click", (event) => {
        if (!listsState.activeListId) return;
        Sound.click();
        openListDeleteConfirm(listsState.activeListId, event.currentTarget);
      });
    }

    if (els.listStartFlash) {
      els.listStartFlash.addEventListener("click", () => {
        if (!listsState.activeListId) return;
        Sound.click();
        startListFlash(listsState.activeListId);
      });
    }

    if (els.listStartQuiz) {
      els.listStartQuiz.addEventListener("click", () => {
        if (!listsState.activeListId) return;
        Sound.click();
        startListQuiz(listsState.activeListId);
      });
    }

    if (els.listPickerOptions) {
      els.listPickerOptions.addEventListener("click", (event) => {
        const button = event.target.closest("[data-list-picker-toggle]");
        if (!button || !els.listPickerOptions.contains(button)) return;
        const listId = button.dataset.listPickerToggle;
        if (!listPickerWordId || !listId) return;

        Sound.click();
        const added = toggleWordInList(listId, listPickerWordId);
        const list = listById(listId);
        showToast(
          added
            ? "เพิ่มลงรายการ “" + (list ? list.name : "") + "” แล้ว"
            : "นำออกจากรายการ “" + (list ? list.name : "") + "” แล้ว"
        );
        const nextButton = els.listPickerOptions.querySelector(
          '[data-list-picker-toggle="' + listId + '"]'
        );
        if (nextButton) nextButton.focus({ preventScroll: true });
      });
    }

    if (els.listPickerNewCreate) {
      els.listPickerNewCreate.addEventListener("click", () => {
        Sound.click();
        createListFromPicker();
      });
    }

    if (els.listPickerNewInput) {
      els.listPickerNewInput.addEventListener("keydown", (event) => {
        if (event.key !== "Enter" || event.isComposing) return;
        event.preventDefault();
        createListFromPicker();
      });
    }

    if (els.listPickerDone) {
      els.listPickerDone.addEventListener("click", () => {
        Sound.click();
        closeListPicker(true);
      });
    }

    if (els.listPickerModal) {
      els.listPickerModal.addEventListener("click", (event) => {
        if (event.target === els.listPickerModal) closeListPicker(true);
      });
    }

    if (els.listNameSave) {
      els.listNameSave.addEventListener("click", () => {
        Sound.click();
        submitListNameModal();
      });
    }

    if (els.listNameCancel) {
      els.listNameCancel.addEventListener("click", () => {
        closeListNameModal(true);
      });
    }

    if (els.listNameInput) {
      els.listNameInput.addEventListener("input", () => {
        if (els.listNameError && !els.listNameError.hidden) {
          els.listNameError.hidden = true;
          els.listNameError.textContent = "";
        }
      });
      els.listNameInput.addEventListener("keydown", (event) => {
        if (event.key !== "Enter" || event.isComposing) return;
        event.preventDefault();
        submitListNameModal();
      });
    }

    if (els.listNameModal) {
      els.listNameModal.addEventListener("click", (event) => {
        if (event.target === els.listNameModal) closeListNameModal(true);
      });
    }

    if (els.topicCarousel) {
      els.topicCarousel.addEventListener("click", (event) => {
        const box = event.target.closest(".topic-box");
        if (!box || !els.topicCarousel.contains(box)) return;

        const topicId = box.dataset.topicId;
        if (!LIBRARY_TOPIC_BY_ID.has(topicId)) return;

        Sound.click();
        openTopic(topicId);
      });

      els.topicCarousel.addEventListener("scroll", handleLibraryScroll, {
        passive: true
      });
    }

    if (els.libraryPrev) {
      els.libraryPrev.addEventListener("click", () => {
        Sound.click();
        scrollLibrary(-1);
      });
    }

    if (els.libraryNext) {
      els.libraryNext.addEventListener("click", () => {
        Sound.click();
        scrollLibrary(1);
      });
    }

    if (els.levelBoardOpen) {
      els.levelBoardOpen.addEventListener("click", () => {
        if (!activeLibraryTopicId) return;
        Sound.click();
        openTopic(activeLibraryTopicId);
      });
    }

    if (els.topicStudyButton) {
      els.topicStudyButton.addEventListener("click", (event) => {
        if (!currentTopicId) return;
        Sound.click();
        openTopicStudyConfirm(currentTopicId, event.currentTarget);
      });
    }

    const bindTopicQuickStartConfirm = (button, mode) => {
      if (!button) return;
      button.addEventListener(
        "click",
        (event) => {
          event.preventDefault();
          event.stopImmediatePropagation();
          if (!currentTopicId) return;
          Sound.click();
          openTopicModeConfirm(currentTopicId, mode, event.currentTarget);
        },
        true
      );
    };

    bindTopicQuickStartConfirm(els.topicStartFlash, "flash");
    bindTopicQuickStartConfirm(els.topicStartQuiz, "quiz");
    bindTopicQuickStartConfirm(els.topicStartMatch, "match");

    if (els.topicLoadMore) {
      els.topicLoadMore.addEventListener("click", () => {
        Sound.click();
        appendTopicWordBatch();
      });
    }

    if (els.topicFilters) {
      els.topicFilters.addEventListener("click", (event) => {
        const chip = event.target.closest(".topic-filter");
        if (!chip || !els.topicFilters.contains(chip)) return;

        const filterId = chip.dataset.topicFilter;
        if (
          filterId !== "all" &&
          filterId !== "unseen" &&
          filterId !== "known"
        ) {
          return;
        }
        if (topicState.filter === filterId) return;

        topicState.filter = filterId;
        Sound.click();
        renderTopicWordList();
      });
    }

    if (els.topicWordList) {
      els.topicWordList.addEventListener("click", (event) => {
        const flipTrigger = event.target.closest("[data-topic-flip]");
        if (flipTrigger && els.topicWordList.contains(flipTrigger)) {
          const card = flipTrigger.closest(".topic-card");
          if (card) toggleTopicCard(card);
          return;
        }

        const answerButton = event.target.closest("[data-topic-answer]");
        if (answerButton && els.topicWordList.contains(answerButton)) {
          const card = answerButton.closest(".topic-card");
          if (card) handleTopicAnswer(card, answerButton.dataset.topicAnswer);
        }
      });

      els.topicWordList.addEventListener("keydown", (event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        const flipTrigger = event.target.closest("[data-topic-flip]");
        if (!flipTrigger || !els.topicWordList.contains(flipTrigger)) return;
        event.preventDefault();
        const card = flipTrigger.closest(".topic-card");
        if (card) toggleTopicCard(card);
      });
    }

    if (els.categoryChips) {
      els.categoryChips.addEventListener("click", (event) => {
        const chip = event.target.closest(".category-chip");
        if (!chip || !els.categoryChips.contains(chip)) return;

        const categoryId = chip.dataset.category;
        if (!categoryById.has(categoryId)) return;

        activeCategory = categoryId;
        syncCategoryChips();
        syncSettingsUi();
        Sound.click();
      });
    }

    if (els.levelChips) {
      els.levelChips.addEventListener("click", (event) => {
        const chip = event.target.closest(".level-chip");
        if (!chip || !els.levelChips.contains(chip)) return;

        const levelId = chip.dataset.level;
        if (LEVEL_IDS.indexOf(levelId) === -1) return;

        state.levelFilter = levelId;
        saveState();
        syncSettingsUi();
        Sound.click();
      });
    }

    if (els.difficultyOptions) {
      els.difficultyOptions.addEventListener("click", (event) => {
        const button = event.target.closest(".difficulty-button");
        if (!button || !els.difficultyOptions.contains(button)) return;

        const difficultyId = button.dataset.difficulty;
        if (!DIFFICULTIES[difficultyId]) return;

        state.difficulty = difficultyId;
        saveState();
        syncSettingsUi();
        Sound.click();
      });
    }

    if (els.quizRunModeOptions) {
      els.quizRunModeOptions.addEventListener("click", (event) => {
        const button = event.target.closest(".quiz-run-mode-button");
        if (!button || !els.quizRunModeOptions.contains(button)) return;

        const runModeId = button.dataset.quizRunMode;
        if (!QUIZ_RUN_MODES[runModeId]) return;

        state.quizRunMode = runModeId;
        saveState();
        syncSettingsUi();
        Sound.click();
      });
    }

    if (els.quizLengthOptions) {
      els.quizLengthOptions.addEventListener("click", (event) => {
        const button = event.target.closest(".quiz-length-option");
        if (!button || !els.quizLengthOptions.contains(button)) return;

        const length = Number(button.dataset.quizLength);
        if (QUIZ_LENGTH_OPTIONS.indexOf(length) === -1) return;
        if (length === getConfiguredQuizLength()) return;

        state.quizLength = length;
        saveState();
        syncSettingsUi();
        Sound.click();
      });
    }

    if (els.quizModeOptions) {
      els.quizModeOptions.addEventListener("click", (event) => {
        const button = event.target.closest(".quiz-mode-button");
        if (!button || !els.quizModeOptions.contains(button)) return;

        const modeId = button.dataset.quizMode;
        if (!QUIZ_MODES[modeId]) return;

        state.quizMode = modeId;
        saveState();
        syncSettingsUi();
        Sound.click();
      });
    }

    const gameModeOptions = $("#games-mode-options");
    if (gameModeOptions) {
      gameModeOptions.addEventListener("click", (event) => {
        const button = event.target.closest("[data-game-mode]");
        if (!button || !gameModeOptions.contains(button)) return;
        const mode = button.dataset.gameMode;
        if (["quiz", "flash", "match", "sentence"].indexOf(mode) === -1) {
          return;
        }
        if (selectedGameMode === mode) return;

        selectedGameMode = mode;
        syncSettingsUi();
        Sound.click();
      });
    }

    const gamesStartButton = $("#games-start-button");
    if (gamesStartButton) {
      gamesStartButton.addEventListener("click", (event) => {
        Sound.click();
        openHomeModeConfirm(selectedGameMode, event.currentTarget);
      });
    }

    if (els.dailyAudio) {
      els.dailyAudio.addEventListener("click", () => {
        if (dailyWord) speak(dailyWord.word);
      });
    }

    if (els.dailyToggle) {
      els.dailyToggle.addEventListener("click", toggleDailyReveal);
    }

    if (els.quizAudio) {
      els.quizAudio.addEventListener("click", () => {
        if (!quiz.active) return;
        const question = quiz.deck[quiz.index];
        if (question) speak(question.word.word);
      });
    }

    if (els.quizReplay) {
      els.quizReplay.addEventListener("click", () => {
        if (!quiz.active) return;
        const question = quiz.deck[quiz.index];
        if (question) speak(question.word.word);
      });
    }

    if (els.quizFeedbackAudio) {
      els.quizFeedbackAudio.addEventListener("click", () => {
        if (!quiz.active || !quiz.answered) return;
        const question = quiz.deck[quiz.index];
        if (question && question.word && question.word.example) {
          speak(question.word.example);
        }
      });
    }

    if (els.quizOptions) {
      els.quizOptions.addEventListener("click", (event) => {
        const button = event.target.closest(".option-button");
        if (!button || button.disabled) return;
        if (!quiz.active || quiz.answered) return;

        const index = Number(button.dataset.optionIndex);
        if (!Number.isInteger(index)) return;

        handleQuizAnswer(index, false);
      });
    }

    if (els.quizTypedForm) {
      els.quizTypedForm.addEventListener("submit", (event) => {
        event.preventDefault();
        if (
          !quiz.active ||
          quiz.answered ||
          (quiz.mode !== "typed" && quiz.mode !== "dictation")
        ) {
          return;
        }

        const answer = els.quizAnswerInput ? els.quizAnswerInput.value : "";
        if (!String(answer).trim()) {
          if (els.quizAnswerInput) {
            els.quizAnswerInput.setAttribute("aria-invalid", "true");
            els.quizAnswerInput.focus();
          }
          if (els.quizAnswerError) {
            els.quizAnswerError.textContent = "พิมพ์คำตอบก่อน แล้วค่อยตรวจนะ";
            els.quizAnswerError.hidden = false;
          }
          return;
        }

        if (els.quizAnswerInput) {
          els.quizAnswerInput.removeAttribute("aria-invalid");
        }
        if (els.quizAnswerError) els.quizAnswerError.hidden = true;
        handleQuizAnswer(null, false);
      });
    }

    if (els.quizAnswerInput) {
      els.quizAnswerInput.addEventListener("input", () => {
        if (!els.quizAnswerInput.value.trim()) return;
        els.quizAnswerInput.removeAttribute("aria-invalid");
        if (els.quizAnswerError) els.quizAnswerError.hidden = true;
      });
    }

    if (els.quizHintButton) {
      els.quizHintButton.addEventListener("click", () => {
        if (
          !quiz.active ||
          quiz.answered ||
          (quiz.mode !== "typed" && quiz.mode !== "dictation")
        ) {
          return;
        }
        const question = quiz.deck[quiz.index];
        if (!question || !question.word) return;

        const characters = Array.from(String(question.word.word || "").trim());
        const isLetter = (character) =>
          character.toLowerCase() !== character.toUpperCase();
        const letterPositions = characters.reduce((positions, character, index) => {
          if (isLetter(character)) {
            positions.push({ index: index, ordinal: positions.length });
          }
          return positions;
        }, []);

        if (!quiz.hintShown) {
          quiz.hintShown = true;
          const hintPattern = characters
            .map((character) => (isLetter(character) ? "＿" : character))
            .join("");
          if (els.quizHintText) {
            els.quizHintText.textContent =
              "คำใบ้: " +
              hintPattern +
              " • " +
              String(letterPositions.length) +
              " ตัวอักษร • กดอีกครั้งเพื่อเปิดทีละตัว (ไม่มีผลต่อคะแนน)";
            els.quizHintText.hidden = false;
          }
          const hintButtonLabel = els.quizHintButton.querySelector("span");
          if (hintButtonLabel) {
            hintButtonLabel.textContent = "เปิดตัวอักษร 1 ตัว";
          }
          els.quizHintButton.setAttribute("aria-expanded", "true");
          Sound.click();
          return;
        }

        const hiddenPositions = letterPositions.filter(
          (position) => !quiz.hintRevealed.includes(position.index)
        );
        if (!hiddenPositions.length) {
          els.quizHintButton.disabled = true;
          return;
        }

        const chosenPosition =
          hiddenPositions[Math.floor(Math.random() * hiddenPositions.length)];
        quiz.hintRevealed.push(chosenPosition.index);
        const revealedPositions = new Set(quiz.hintRevealed);
        const hintPattern = characters
          .map((character, index) =>
            isLetter(character)
              ? revealedPositions.has(index)
                ? character
                : "＿"
              : character
          )
          .join("");
        const remaining = hiddenPositions.length - 1;
        if (els.quizHintText) {
          els.quizHintText.textContent =
            "คำใบ้: " +
            hintPattern +
            " • เปิดตัวอักษรตำแหน่ง " +
            String(chosenPosition.ordinal + 1) +
            " จาก " +
            String(letterPositions.length) +
            (remaining > 0
              ? " • เหลืออีก " + String(remaining) + " ตัว"
              : " • เปิดครบแล้ว") +
            " (ไม่มีผลต่อคะแนน)";
          els.quizHintText.hidden = false;
        }
        const hintButtonLabel = els.quizHintButton.querySelector("span");
        if (hintButtonLabel) {
          hintButtonLabel.textContent =
            remaining > 0 ? "เปิดตัวอักษร 1 ตัว" : "เปิดครบแล้ว";
        }
        els.quizHintButton.setAttribute("aria-expanded", "true");
        els.quizHintButton.disabled = remaining === 0;
        Sound.click();
      });
    }

    if (els.quizNext) {
      els.quizNext.addEventListener("click", () => {
        if (!quiz.answered) return;
        Sound.click();
        nextQuizQuestion();
      });
    }

    if (els.flashcard) {
      els.flashcard.addEventListener("click", () => {
        if (flash.active && !flash.revealed) flipFlashCard();
      });

      els.flashcard.addEventListener("keydown", (event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        if (!flash.active) return;
        event.preventDefault();
        if (!flash.revealed) flipFlashCard();
      });
    }

    if (els.flashFlip) {
      els.flashFlip.addEventListener("click", flipFlashCard);
    }

    if (els.flashAudio) {
      els.flashAudio.addEventListener("click", () => {
        if (!flash.active || flash.finished) return;
        const word = flash.queue[flash.index];
        if (word) speak(word.word);
      });
    }

    if (els.flashAgain) {
      els.flashAgain.addEventListener("click", () => {
        handleFlashAnswer(false);
      });
    }

    if (els.flashKnown) {
      els.flashKnown.addEventListener("click", () => {
        handleFlashAnswer(true);
      });
    }

    if (els.matchGrid) {
      els.matchGrid.addEventListener("click", handleMatchTileClick);
    }

    if (els.resultReplay) {
      els.resultReplay.addEventListener("click", () => {
        if (!lastResult || typeof lastResult.replay !== "function") return;
        Sound.click();
        lastResult.replay();
      });
    }

    if (els.resultReview) {
      els.resultReview.addEventListener("click", () => {
        if (!lastResult || typeof lastResult.reviewMissed !== "function") {
          return;
        }
        Sound.click();
        lastResult.reviewMissed();
      });
    }

    if (els.resultTopicButton) {
      els.resultTopicButton.addEventListener("click", () => {
        const topicId = lastResult && lastResult.topicId;
        if (!topicId || !LIBRARY_TOPIC_BY_ID.has(topicId)) return;
        Sound.click();
        cancelSpeech();
        clearConfetti();
        if (
          goBackTo(
            (entry) => entry.screen === "topic" && entry.topicId === topicId
          )
        ) {
          return;
        }
        openTopic(topicId);
      });
    }

    if (els.resultSearchButton) {
      els.resultSearchButton.addEventListener("click", () => {
        if (!lastResult || !lastResult.fromSearch) return;
        Sound.click();
        returnToVocabularySearch();
      });
    }

    if (els.resultHomeButton) {
      els.resultHomeButton.addEventListener("click", () => {
        Sound.click();
        goHome();
      });
    }

    if (els.resetProgress) {
      els.resetProgress.addEventListener("click", () => {
        Sound.click();
        openResetModal();
      });
    }

    if (els.resetCancel) {
      els.resetCancel.addEventListener("click", () => {
        closeResetModal(true);
      });
    }

    if (els.resetConfirm) {
      els.resetConfirm.addEventListener("click", () => {
        Sound.click();
        const soundOn = state.soundOn;
        const dailyGoal = state.dailyGoal;
        const speechVoice = state.speechVoice;
        const speechRate = state.speechRate;
        const levelFilter = state.levelFilter;
        const difficulty = state.difficulty;
        const quizMode = state.quizMode;
        const quizRunMode = state.quizRunMode;
        const quizLength = getConfiguredQuizLength();
        state = defaultState();
        state.soundOn = soundOn;
        state.dailyGoal = dailyGoal;
        state.speechVoice = speechVoice;
        state.speechRate = speechRate;
        state.levelFilter = levelFilter;
        state.difficulty = difficulty;
        state.quizMode = quizMode;
        state.quizRunMode = quizRunMode;
        state.quizLength = quizLength;
        state.todayDate = todayKey();
        saveState();
        closeResetModal(true);
        goHome();
        showToast("ล้างความคืบหน้าแล้ว");
      });
    }

    if (els.resetModal) {
      els.resetModal.addEventListener("click", (event) => {
        if (event.target === els.resetModal) closeResetModal(true);
      });
    }

    if (els.progressBackupExport) {
      els.progressBackupExport.addEventListener("click", () => {
        Sound.click();
        exportProgressBackup();
      });
    }

    if (els.progressBackupImport && els.progressBackupFile) {
      els.progressBackupImport.addEventListener("click", () => {
        Sound.click();
        els.progressBackupFile.click();
      });
    }

    if (els.progressBackupFile) {
      els.progressBackupFile.addEventListener("change", () => {
        const files = els.progressBackupFile.files;
        const file = files && files.length ? files[0] : null;
        els.progressBackupFile.value = "";
        handleBackupFileChosen(file);
      });
    }

    if (els.restoreCancel) {
      els.restoreCancel.addEventListener("click", () => {
        closeRestoreModal(true);
      });
    }

    if (els.restoreConfirm) {
      els.restoreConfirm.addEventListener("click", () => {
        Sound.click();
        confirmRestoreProgress();
      });
    }

    if (els.restoreModal) {
      els.restoreModal.addEventListener("click", (event) => {
        if (event.target === els.restoreModal) closeRestoreModal(true);
      });
    }

    if (els.startConfirmAccept) {
      els.startConfirmAccept.addEventListener("click", () => {
        Sound.click();
        acceptStartConfirm();
      });
    }

    if (els.startConfirmCancel) {
      els.startConfirmCancel.addEventListener("click", () => {
        Sound.click();
        closeStartConfirm(true);
      });
    }

    if (els.startConfirmModal) {
      els.startConfirmModal.addEventListener("click", (event) => {
        if (event.target === els.startConfirmModal) closeStartConfirm(true);
      });
    }

    document.addEventListener("click", handleDocumentClick);
    document.addEventListener("keydown", handleModalKeydown);
    document.addEventListener("keydown", handleRestoreModalKeydown);
    document.addEventListener("keydown", handleStartConfirmKeydown);
    document.addEventListener("keydown", handleListModalKeydown);
  }

  function init() {
    if (window.__WORD_POP_LEGACY_INITIALIZED__) return;

    initCategoryChips();
    initSettingsControls();
    bindEvents();

    if (els.goalRingProgress) {
      els.goalRingProgress.style.strokeDasharray =
        String(RING_CIRCUMFERENCE);
    }

    initHistoryRouting();
    window.__WORD_POP_LEGACY_INITIALIZED__ = true;
    window.__WORD_POP_LEGACY_BOOTSTRAPPING__ = false;
    window.dispatchEvent(new CustomEvent("wordpop:legacy-ready"));
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
