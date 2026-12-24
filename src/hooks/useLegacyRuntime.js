import { useEffect, useState } from "react";
import { bootLegacyRuntime, loadLegacyMarkup } from "../services/legacyRuntime.js";

export function useLegacyRuntime() {
  const [markup, setMarkup] = useState(null);
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let mounted = true;

    loadLegacyMarkup()
      .then((nextMarkup) => {
        if (mounted) setMarkup(nextMarkup);
      })
      .catch((loadError) => {
        if (mounted) setError(loadError.message || "โหลด Word Pop ไม่สำเร็จ");
      });

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (markup === null) return undefined;
    let mounted = true;

    bootLegacyRuntime()
      .then(() => {
        if (mounted) setReady(true);
      })
      .catch((loadError) => {
        if (mounted) setError(loadError.message || "เริ่มระบบ Word Pop ไม่สำเร็จ");
      });

    return () => {
      mounted = false;
    };
  }, [markup]);

  return {
    markup,
    error,
    loading: markup === null && !error,
    ready
  };
}
