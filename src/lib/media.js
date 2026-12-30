export function withMediaCors(element, url) {
  try {
    const resolved = new URL(url, window.location.origin);
    if (resolved.origin !== window.location.origin) {
      element.crossOrigin = "anonymous";
    }
  } catch {
    // Keep the default same-origin load for invalid URLs.
  }
  return element;
}
