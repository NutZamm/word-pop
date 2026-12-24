import { useEffect, useState } from "react";
import { isNavigationTarget, readRouteSnapshot } from "../data/routes.js";

export function useLegacyRouter() {
  const [route, setRoute] = useState(() =>
    readRouteSnapshot(window.location.hash, document.body.dataset.screen || "home")
  );
  const [activeNavigation, setActiveNavigation] = useState(
    () => route.primaryNavigation
  );

  useEffect(() => {
    const updateRoute = (fallbackScreen) => {
      const nextRoute = readRouteSnapshot(
        window.location.hash,
        fallbackScreen || document.body.dataset.screen || "home"
      );
      setRoute(nextRoute);
      return nextRoute;
    };

    const handleScreenChange = (event) => {
      const nextRoute = updateRoute(event.detail?.screen);
      setActiveNavigation(nextRoute.primaryNavigation);
    };

    const handleNavigationChange = (event) => {
      const nextRoute = updateRoute();
      const target = event.detail?.target;
      setActiveNavigation(
        isNavigationTarget(target) ? target : nextRoute.primaryNavigation
      );
    };

    const handleBrowserNavigation = () => {
      const nextRoute = updateRoute();
      setActiveNavigation(nextRoute.primaryNavigation);
    };

    window.addEventListener("wordpop:screen-change", handleScreenChange);
    window.addEventListener("wordpop:navigation-change", handleNavigationChange);
    window.addEventListener("popstate", handleBrowserNavigation);
    window.addEventListener("hashchange", handleBrowserNavigation);

    return () => {
      window.removeEventListener("wordpop:screen-change", handleScreenChange);
      window.removeEventListener("wordpop:navigation-change", handleNavigationChange);
      window.removeEventListener("popstate", handleBrowserNavigation);
      window.removeEventListener("hashchange", handleBrowserNavigation);
    };
  }, []);

  function selectNavigation(target) {
    if (isNavigationTarget(target)) setActiveNavigation(target);
  }

  return { route, activeNavigation, selectNavigation };
}
