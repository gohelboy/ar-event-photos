export function preferTrackingCamera(constraints = {}) {
  const video =
    constraints.video && typeof constraints.video === "object"
      ? { ...constraints.video }
      : {};

  if (!video.facingMode && !video.deviceId) {
    video.facingMode = { ideal: "environment" };
  }
  if (!video.width) video.width = { ideal: 1280 };
  if (!video.height) video.height = { ideal: 720 };

  return {
    ...constraints,
    audio: false,
    video,
  };
}

export function installTrackingCamera() {
  const media = navigator.mediaDevices;
  if (!media?.getUserMedia) return () => {};

  const original = media.getUserMedia.bind(media);
  media.getUserMedia = (constraints) =>
    original(preferTrackingCamera(constraints || {}));

  return () => {
    media.getUserMedia = original;
  };
}
