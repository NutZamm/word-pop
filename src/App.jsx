import AppLayout from "./layouts/AppLayout.jsx";
import LegacyPages from "./pages/LegacyPages.jsx";
import { useLegacyRouter } from "./hooks/useLegacyRouter.js";

export default function App() {
  const { route, activeNavigation, selectNavigation } = useLegacyRouter();

  return (
    <AppLayout
      route={route}
      activeNavigation={activeNavigation}
      onNavigationSelect={selectNavigation}
    >
      <LegacyPages route={route} />
    </AppLayout>
  );
}
