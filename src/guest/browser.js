const agent = navigator.userAgent;

export const isIOS =
  /iPhone|iPad|iPod/.test(agent) || (/Macintosh/.test(agent) && navigator.maxTouchPoints > 1);
const isAndroid = /Android/.test(agent);
// Browsers built into social apps often block the camera.
export const isInApp =
  /FBAN|FBAV|FB_IAB|Instagram|Line\/|MicroMessenger|musical_ly|TikTok|Snapchat|LinkedInApp|Twitter/i.test(agent) ||
  (isAndroid && /; wv\)/.test(agent));
export const isComputer = () =>
  !isIOS && !isAndroid && window.matchMedia("(pointer: fine) and (min-width: 900px)").matches;

// A link that leaves the in-app browser for the phone's real one.
export function realBrowserLink() {
  const { host, pathname, href, protocol } = window.location;
  if (isAndroid) {
    return `intent://${host}${pathname}#Intent;scheme=${protocol.slice(0, -1)};package=com.android.chrome;end`;
  }
  return `x-safari-${href}`;
}
