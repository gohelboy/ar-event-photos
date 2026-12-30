import * as THREE from "three";
import { withMediaCors } from "../lib/media.js";

export function createOverlayVideo(videoUrl) {
  const video = withMediaCors(document.createElement("video"), videoUrl);
  video.src = videoUrl;
  video.loop = true;
  video.muted = false;
  video.playsInline = true;
  video.preload = "auto";
  video.setAttribute("playsinline", "");
  video.hidden = true;
  document.body.appendChild(video);
  return video;
}

export function waitForVideo(
  video,
  message = "The video could not be loaded for AR playback.",
) {
  if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
    return Promise.resolve();
  }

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
      reject(new Error(message));
    };

    video.addEventListener("loadeddata", onReady);
    video.addEventListener("error", onError);
    if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) onReady();
  });
}

export function createVideoPlane(photo, overlayVideo) {
  const geometry = new THREE.PlaneGeometry(1, photo.height / photo.width);
  const texture = new THREE.VideoTexture(overlayVideo);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;
  fitVideoToPhoto(texture, overlayVideo, photo.width / photo.height);

  overlayVideo.addEventListener("loadedmetadata", () => {
    fitVideoToPhoto(texture, overlayVideo, photo.width / photo.height);
  });

  const material = new THREE.MeshBasicMaterial({
    map: texture,
    toneMapped: false,
  });
  return {
    geometry,
    material,
    texture,
    mesh: new THREE.Mesh(geometry, material),
  };
}

export function fitVideoToPhoto(texture, video, photoAspect) {
  const videoAspect = video.videoWidth / video.videoHeight;
  if (!videoAspect || !photoAspect) return;

  if (videoAspect > photoAspect) {
    const repeatX = photoAspect / videoAspect;
    texture.repeat.set(repeatX, 1);
    texture.offset.set((1 - repeatX) / 2, 0);
  } else if (videoAspect < photoAspect) {
    const repeatY = videoAspect / photoAspect;
    texture.repeat.set(1, repeatY);
    texture.offset.set(0, (1 - repeatY) / 2);
  } else {
    texture.repeat.set(1, 1);
    texture.offset.set(0, 0);
  }
}

export function getCameraSupportError() {
  if (!window.isSecureContext) {
    return "Camera access needs HTTPS, or localhost.";
  }
  if (!navigator.mediaDevices?.getUserMedia) {
    return "This browser does not support camera access required for AR.";
  }
  return "";
}
