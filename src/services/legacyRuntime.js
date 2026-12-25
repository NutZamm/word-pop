const LEGACY_SHELL_URL = "/legacy/shell.html";
const LEGACY_SCRIPT_URLS = [
  "/legacy/words.js",
  "/legacy/learning-content.js",
  "/legacy/app.js"
];
const LEGACY_INITIALIZATION_TIMEOUT_MS = 10000;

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

function isScriptErrorFor(url, event) {
  if (!event.filename) return false;

  try {
    const expected = new URL(url, window.location.href);
    const actual = new URL(event.filename, window.location.href);
    return actual.origin === expected.origin && actual.pathname === expected.pathname;
  } catch (error) {
    return false;
  }
}

function createScriptError(url, event) {
  const location = event.lineno
    ? `:${event.lineno}${event.colno ? `:${event.colno}` : ""}`
    : "";
  const message = event.message || "JavaScript syntax or runtime error.";
  return new Error(`Word Pop runtime script failed (${url}${location}): ${message}`);
}

function loadScript(url) {
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    let settled = false;

    const cleanup = () => {
      window.removeEventListener("error", handleScriptError);
    };
    const rejectScript = (error) => {
      if (settled) return;
      settled = true;
      cleanup();
      script.remove();
      reject(error);
    };
    const handleScriptError = (event) => {
      if (isScriptErrorFor(url, event)) {
        rejectScript(createScriptError(url, event));
      }
    };

    script.src = url;
    script.async = false;
    script.dataset.wordPopLegacy = "true";
    script.onload = () => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve();
    };
    script.onerror = () => {
      rejectScript(new Error(`Word Pop runtime script could not be loaded: ${url}`));
    };

    window.addEventListener("error", handleScriptError);
    document.body.appendChild(script);
  });
}

function waitForLegacyInitialization() {
  if (window.__WORD_POP_LEGACY_INITIALIZED__ === true) {
    return Promise.resolve();
  }
  if (window.__WORD_POP_LEGACY_ERROR__) {
    return Promise.reject(new Error(window.__WORD_POP_LEGACY_ERROR__));
  }

  return new Promise((resolve, reject) => {
    let settled = false;
    let timer = null;

    const cleanup = () => {
      window.removeEventListener("wordpop:legacy-ready", handleReady);
      window.removeEventListener("wordpop:legacy-error", handleLegacyError);
      window.removeEventListener("error", handleScriptError);
      if (timer !== null) window.clearTimeout(timer);
    };
    const finish = (callback, value) => {
      if (settled) return;
      settled = true;
      cleanup();
      callback(value);
    };
    const handleReady = () => {
      if (window.__WORD_POP_LEGACY_INITIALIZED__ === true) {
        finish(resolve);
      }
    };
    const handleLegacyError = (event) => {
      const message =
        event.detail?.message ||
        window.__WORD_POP_LEGACY_ERROR__ ||
        "Word Pop could not initialize its legacy runtime.";
      finish(reject, new Error(message));
    };
    const handleScriptError = (event) => {
      if (isScriptErrorFor("/legacy/app.js", event)) {
        finish(reject, createScriptError("/legacy/app.js", event));
      }
    };

    window.addEventListener("wordpop:legacy-ready", handleReady);
    window.addEventListener("wordpop:legacy-error", handleLegacyError);
    window.addEventListener("error", handleScriptError);
    timer = window.setTimeout(() => {
      finish(
        reject,
        new Error(
          `Word Pop legacy runtime did not initialize within ${LEGACY_INITIALIZATION_TIMEOUT_MS} ms.`
        )
      );
    }, LEGACY_INITIALIZATION_TIMEOUT_MS);

    if (window.__WORD_POP_LEGACY_INITIALIZED__ === true) handleReady();
    else if (window.__WORD_POP_LEGACY_ERROR__) handleLegacyError({ detail: {} });
  });
}

export function bootLegacyRuntime() {
  if (window.__WORD_POP_LEGACY_INITIALIZED__ === true) {
    window.__WORD_POP_LEGACY_READY__ = true;
    return Promise.resolve();
  }
  if (runtimePromise) return runtimePromise;

  window.__WORD_POP_LEGACY_READY__ = false;
  window.__WORD_POP_LEGACY_ERROR__ = "";
  runtimePromise = (async () => {
    try {
      for (const url of LEGACY_SCRIPT_URLS) {
        await loadScript(url);
      }
      await waitForLegacyInitialization();
      if (window.__WORD_POP_LEGACY_INITIALIZED__ !== true) {
        throw new Error("Word Pop legacy runtime did not finish initialization.");
      }
      window.__WORD_POP_LEGACY_READY__ = true;
    } catch (error) {
      window.__WORD_POP_LEGACY_READY__ = false;
      throw error;
    }
  })().catch((error) => {
    runtimePromise = null;
    throw error;
  });

  return runtimePromise;
}
