const LEGACY_SHELL_URL = "/legacy/shell.html";
const LEGACY_SCRIPT_URLS = [
  "/legacy/words.js",
  "/legacy/learning-content.js",
  "/legacy/app.js"
];

let runtimePromise = null;

export async function loadLegacyMarkup() {
  const response = await fetch(LEGACY_SHELL_URL, { cache: "no-cache" });
  if (!response.ok) {
    throw new Error(`Word Pop markup could not be loaded (${response.status}).`);
  }

  const documentMarkup = await response.text();
  const parsedDocument = new DOMParser().parseFromString(documentMarkup, "text/html");
  parsedDocument.body.querySelectorAll("script").forEach((script) => script.remove());
  parsedDocument.body.querySelector("#floating-nav")?.remove();

  return parsedDocument.body.innerHTML;
}

function loadScript(url) {
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = url;
    script.async = false;
    script.dataset.wordPopLegacy = "true";
    script.onload = () => resolve();
    script.onerror = () => {
      script.remove();
      reject(new Error(`Word Pop runtime script could not be loaded: ${url}`));
    };
    document.body.appendChild(script);
  });
}

export function bootLegacyRuntime() {
  if (window.__WORD_POP_LEGACY_READY__) return Promise.resolve();
  if (runtimePromise) return runtimePromise;

  runtimePromise = (async () => {
    for (const url of LEGACY_SCRIPT_URLS) {
      await loadScript(url);
    }
    window.__WORD_POP_LEGACY_READY__ = true;
  })().catch((error) => {
    runtimePromise = null;
    throw error;
  });

  return runtimePromise;
}
