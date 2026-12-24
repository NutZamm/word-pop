import { useMemo } from "react";
import { useLegacyRuntime } from "../hooks/useLegacyRuntime.js";

export default function LegacyPages({ route }) {
  const { markup, error, loading, ready } = useLegacyRuntime();
  const markupHTML = useMemo(() => ({ __html: markup || "" }), [markup]);

  if (error) {
    return (
      <main className="legacy-runtime-error" role="alert">
        <h1>เปิด Word Pop ไม่สำเร็จ</h1>
        <p>{error}</p>
        <button type="button" onClick={() => window.location.reload()}>
          ลองอีกครั้ง
        </button>
      </main>
    );
  }

  if (loading) {
    return (
      <main className="legacy-loading" role="status" aria-live="polite">
        <span className="legacy-loading-mark" aria-hidden="true">W!</span>
        <p>กำลังเปิด Word Pop!</p>
      </main>
    );
  }

  return (
    <div
      className="legacy-pages"
      data-current-screen={route.screen}
      aria-busy={!ready}
      dangerouslySetInnerHTML={markupHTML}
    />
  );
}
