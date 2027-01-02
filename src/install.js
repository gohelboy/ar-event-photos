import { useSyncExternalStore } from "react";

// Chrome and Edge say when the app can be installed, sometimes before the page
// is drawn, so this file is loaded first.
let prompt = null;
const listeners = new Set();
const setPrompt = (next) => {
  prompt = next;
  listeners.forEach((tell) => tell());
};

window.addEventListener("beforeinstallprompt", (event) => {
  // Also keeps the browser's own banner from covering a guest's camera button.
  event.preventDefault();
  setPrompt(event);
});
window.addEventListener("appinstalled", () => setPrompt(null));

const subscribe = (tell) => {
  listeners.add(tell);
  return () => listeners.delete(tell);
};

// The way this browser installs apps, or null when it cannot right now.
export const useInstallPrompt = () => useSyncExternalStore(subscribe, () => prompt);

// A prompt works once. Chrome sends a new one if the person says no.
export function askToInstall() {
  prompt?.prompt().catch(() => {});
  setPrompt(null);
}

export const isInstalled = () =>
  window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;

// Guests only ever need the one page they scanned, so only hosts get offline files.
export function startServiceWorker() {
  if (!import.meta.env.PROD || window.location.pathname.startsWith("/e/")) return;
  navigator.serviceWorker?.register("/sw.js").catch(() => {});
}
