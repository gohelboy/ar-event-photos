const PHOTO_EXTENSIONS = new Set(["jpg", "jpeg", "png", "webp"]);
const VIDEO_EXTENSIONS = new Set(["mp4", "webm"]);

function extensionOf(filename) {
  const parts = filename.toLowerCase().split(".");
  return parts.length > 1 ? parts.pop() : "";
}

export function validatePhotoFile(file) {
  if (!file) return "Choose a photograph.";
  if (!PHOTO_EXTENSIONS.has(extensionOf(file.name))) {
    return "Photograph must be a JPG, JPEG, PNG, or WebP file.";
  }
  return "";
}

export function validateVideoFile(file) {
  if (!file) return "Choose the event video.";
  if (!VIDEO_EXTENSIONS.has(extensionOf(file.name)))
    return "Video must be an MP4 or WebM file.";
  return "";
}

export function loadImageSize(file) {
  const url = URL.createObjectURL(file);
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      if (!image.naturalWidth || !image.naturalHeight) {
        reject(new Error("The photograph could not be read."));
        return;
      }
      resolve({ width: image.naturalWidth, height: image.naturalHeight });
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("The photograph is invalid or unreadable."));
    };
    image.src = url;
  });
}

export function loadVideoSize(file) {
  const url = URL.createObjectURL(file);
  return new Promise((resolve, reject) => {
    const video = document.createElement("video");
    video.preload = "metadata";
    video.muted = true;
    video.playsInline = true;

    const cleanup = () => {
      video.removeAttribute("src");
      video.load();
      URL.revokeObjectURL(url);
    };

    video.onloadedmetadata = () => {
      if (!video.videoWidth || !video.videoHeight) {
        cleanup();
        reject(new Error("The video metadata could not be read."));
        return;
      }
      resolve({ width: video.videoWidth, height: video.videoHeight });
      cleanup();
    };
    video.onerror = () => {
      cleanup();
      reject(new Error("The video is corrupted or uses an unsupported codec."));
    };
    video.src = url;
  });
}
