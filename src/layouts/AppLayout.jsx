import FloatingNavigation from "../components/FloatingNavigation.jsx";

export default function AppLayout({
  route,
  activeNavigation,
  onNavigationSelect,
  children
}) {
  return (
    <div className="app-shell min-h-dvh" data-app-route={route.screen}>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {route.title}
      </p>
      {children}
      <FloatingNavigation
        activeNavigation={activeNavigation}
        onSelect={onNavigationSelect}
      />
    </div>
  );
}
