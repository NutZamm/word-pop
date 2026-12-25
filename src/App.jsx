import AppLayout from "./layouts/AppLayout.jsx";
import LegacyPages from "./pages/LegacyPages.jsx";
import { useLegacyRouter } from "./hooks/useLegacyRouter.js";

export default function App() {
  const { route, activeNavigation } = useLegacyRouter();

  return (
    <AppLayout
      route={route}
      activeNavigation={activeNavigation}
    >
      <LegacyPages route={route} />
    </AppLayout>
  );
}
