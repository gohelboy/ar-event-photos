const ENGINE_SRC = "/xr/xr.js";

let loading = null;

async function ensureThree() {
  if (window.THREE) return;
  window.THREE = await import("three");
}

function waitForXr() {
  if (window.XR8) return Promise.resolve(window.XR8);

  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${ENGINE_SRC}"]`);
    const onReady = () => {
      if (!window.XR8) {
        reject(new Error("8th Wall failed to start."));
        return;
      }
      resolve(window.XR8);
    };

    window.addEventListener("xrloaded", onReady, { once: true });
    if (window.XR8) {
      onReady();
      return;
    }

    if (!existing) {
      const script = document.createElement("script");
      script.src = ENGINE_SRC;
      script.async = true;
      script.crossOrigin = "anonymous";
      script.dataset.preloadChunks = "slam";
      script.onerror = () =>
        reject(new Error("Could not load the 8th Wall engine."));
      document.head.appendChild(script);
    }
  });
}

export function loadEighthWallEngine() {
  if (loading) return loading;

  loading = ensureThree()
    .then(waitForXr)
    .then(async (XR8) => {
      await XR8.loadChunk("slam");
      return XR8;
    })
    .catch((error) => {
      loading = null;
      throw error;
    });

  return loading;
}
