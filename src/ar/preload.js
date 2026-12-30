import { withMediaCors } from "../lib/media.js";
import { loadEighthWallEngine } from "./eighthWallEngine.js";
import { waitForVideo } from "./overlay.js";

let preloadedVideo = null;
let preloadedVideoUrl = "";
const warmed = new Map();

function warmVideo(url) {
  if (preloadedVideo && preloadedVideoUrl === url) {
    return waitForVideo(preloadedVideo, "The video could not be preloaded.");
  }

  if (preloadedVideo) {
    preloadedVideo.remove();
    preloadedVideo = null;
    preloadedVideoUrl = "";
  }

  const video = withMediaCors(document.createElement("video"), url);
  video.src = url;
  video.preload = "auto";
  video.muted = true;
  video.playsInline = true;
  video.setAttribute("playsinline", "");
  video.hidden = true;
  document.body.appendChild(video);
  preloadedVideo = video;
  preloadedVideoUrl = url;
  return waitForVideo(video, "The video could not be preloaded.");
}

function warmUrl(url) {
  return fetch(url, { cache: "force-cache" }).then(() => undefined);
}

export function preloadGuestAr(event) {
  if (!event?.ready || !event.video?.url) {
    return Promise.resolve();
  }

  const existing = warmed.get(event.id);
  if (existing) return existing;

  const jobs = [import("./ARViewer.jsx"), warmVideo(event.video.url)];
  if (event.mindUrl) jobs.push(warmUrl(event.mindUrl));
  if (event.eighthWallReady) {
    jobs.push(loadEighthWallEngine().catch(() => undefined));
    for (const url of event.eighthWallTargets || []) {
      jobs.push(warmUrl(url));
    }
  }

  const job = Promise.all(jobs);
  warmed.set(event.id, job);
  return job;
}

export function takePreloadedVideo(url) {
  if (!preloadedVideo || preloadedVideoUrl !== url) return null;
  const video = preloadedVideo;
  preloadedVideo = null;
  preloadedVideoUrl = "";
  return video;
}

export function releaseSessionVideo(video, url) {
  if (!video || !url || video.src !== resolveMediaUrl(url)) return;
  video.pause();
  video.hidden = true;
  if (preloadedVideo && preloadedVideo !== video) preloadedVideo.remove();
  preloadedVideo = video;
  preloadedVideoUrl = url;
}

function resolveMediaUrl(url) {
  return new URL(url, window.location.origin).href;
}
