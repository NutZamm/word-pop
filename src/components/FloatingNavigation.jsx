const NAV_ITEMS = [
  { target: "home", label: "หน้าแรก", icon: "home" },
  { target: "learn", label: "เรียน", icon: "school" },
  { target: "games", label: "เกม", icon: "gamepad" },
  { target: "collection", label: "คลัง", icon: "bookmark" },
  { target: "profile", label: "โปรไฟล์", icon: "user" }
];

export default function FloatingNavigation({ activeNavigation, onSelect }) {
  const activeIndex = Math.max(
    0,
    NAV_ITEMS.findIndex((item) => item.target === activeNavigation)
  );

  return (
    <nav
      className="floating-nav"
      id="floating-nav"
      aria-label="เมนูหลัก"
      style={{ "--nav-offset": `${activeIndex * 100}%` }}
    >
      <span className="floating-nav-indicator" aria-hidden="true" />
      {NAV_ITEMS.map((item) => (
        <button
          className="floating-nav-button"
          key={item.target}
          type="button"
          data-nav-target={item.target}
          aria-current={activeNavigation === item.target ? "page" : undefined}
          onClick={() => onSelect(item.target)}
        >
          <svg className="icon" aria-hidden="true">
            <use href={`#i-${item.icon}`} />
          </svg>
          <span>{item.label}</span>
        </button>
      ))}
    </nav>
  );
}
