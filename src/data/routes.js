const ROUTES = {
  home: { title: "หน้าแรก", navigation: "home" },
  games: { title: "เกมฝึกคำศัพท์", navigation: "games" },
  learn: { title: "ห้องเรียนภาษาอังกฤษ", navigation: "learn" },
  quiz: { title: "ล่าคำศัพท์", navigation: "games" },
  flash: { title: "การ์ดท่องจำ", navigation: "games" },
  match: { title: "จับคู่ศัพท์", navigation: "games" },
  result: { title: "สรุปผลการฝึก", navigation: "games" },
  library: { title: "คลังคำศัพท์", navigation: "collection" },
  search: { title: "ค้นหาคำศัพท์", navigation: "collection" },
  word: { title: "รายละเอียดคำศัพท์", navigation: "collection" },
  topic: { title: "คำศัพท์ตามเรื่อง", navigation: "collection" },
  families: { title: "ครอบครัวคำ", navigation: "collection" },
  family: { title: "รายละเอียดครอบครัวคำ", navigation: "collection" },
  "family-challenge": { title: "ท้าทายครอบครัวคำ", navigation: "games" },
  favorites: { title: "คำที่บันทึกไว้", navigation: "collection" },
  lists: { title: "รายการคำของฉัน", navigation: "collection" },
  progress: { title: "ความคืบหน้า", navigation: "profile" },
  achievements: { title: "ความสำเร็จ", navigation: "profile" }
};

const NAVIGATION_TARGETS = new Set([
  "home",
  "learn",
  "games",
  "collection",
  "profile"
]);

export function readRouteSnapshot(hash = window.location.hash, fallbackScreen = "home") {
  const path = String(hash || "")
    .replace(/^#\/?/, "")
    .split(/[?#]/, 1)[0]
    .split("/")
    .filter(Boolean);
  const requestedScreen = path[0] || fallbackScreen;
  const screen = Object.prototype.hasOwnProperty.call(ROUTES, requestedScreen)
    ? requestedScreen
    : Object.prototype.hasOwnProperty.call(ROUTES, fallbackScreen)
      ? fallbackScreen
      : "home";
  const metadata = ROUTES[screen];

  return {
    screen,
    title: metadata.title,
    primaryNavigation: metadata.navigation,
    segments: path.slice(1),
    hash: hash || "#/home"
  };
}

export function isNavigationTarget(target) {
  return NAVIGATION_TARGETS.has(target);
}
