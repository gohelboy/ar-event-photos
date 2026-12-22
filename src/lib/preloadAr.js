let preloadedVideo = null;
let preloadedVideoUrl = "";

function waitForVideo(video) {
  if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA)
    return Promise.resolve();

  return new Promise((resolve, reject) => {
    const cleanup = () => {
      video.removeEventListener("loadeddata", onReady);
      video.removeEventListener("error", onError);
    };
    const onReady = () => {
      cleanup();
      resolve();
    };
    const onError = () => {
      cleanup();
      reject(new Error("The video could not be preloaded."));
    };

    video.addEventListener("loadeddata", onReady);
    video.addEventListener("error", onError);
    if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) onReady();
  });
}

function warmVideo(url) {
  if (preloadedVideo && preloadedVideoUrl === url) {
    return waitForVideo(preloadedVideo);
  }

  if (preloadedVideo) {
    preloadedVideo.remove();
    preloadedVideo = null;
    preloadedVideoUrl = "";
  }

  const video = document.createElement("video");
  video.src = url;
  video.preload = "auto";
  video.muted = true;
  video.playsInline = true;
  video.setAttribute("playsinline", "");
  video.hidden = true;
  document.body.appendChild(video);
  preloadedVideo = video;
  preloadedVideoUrl = url;
  return waitForVideo(video);
}

function warmMind(url) {
  return fetch(url, { cache: "force-cache" }).then(() => undefined);
}

export function preloadGuestAr(event) {
  if (!event?.ready || !event.video?.url || !event.mindUrl) {
    return Promise.resolve();
  }

  return Promise.all([
    import("../ar/ARViewer.jsx"),
    warmVideo(event.video.url),
    warmMind(event.mindUrl),
  ]);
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
