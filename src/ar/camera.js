class CameraError extends Error {
  constructor(reason) {
    super(reason);
    this.reason = reason;
  }
}

const REASONS = {
  NotAllowedError: "denied",
  PermissionDeniedError: "denied",
  SecurityError: "denied",
  NotFoundError: "missing",
  DevicesNotFoundError: "missing",
  NotReadableError: "busy",
  TrackStartError: "busy",
  AbortError: "busy",
};

export async function openCamera() {
  if (!window.isSecureContext) throw new CameraError("insecure");
  if (!navigator.mediaDevices?.getUserMedia) throw new CameraError("unsupported");
  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: {
        facingMode: { ideal: "environment" },
        width: { ideal: 1280 },
        height: { ideal: 720 },
        frameRate: { ideal: 30 },
        // Without this, Chrome may crop the picture to fit the size above.
        resizeMode: { ideal: "none" },
      },
    });
  } catch (error) {
    throw new CameraError(REASONS[error?.name] || "failed");
  }
  const [track] = stream.getVideoTracks();
  if (abilities(track).focusMode?.includes?.("continuous")) {
    track.applyConstraints({ advanced: [{ focusMode: "continuous" }] }).catch(() => {});
  }
  return stream;
}

function abilities(track) {
  return track?.getCapabilities?.() || {};
}

export const closeCamera = (stream) => stream?.getTracks().forEach((track) => track.stop());
export const hasTorch = (stream) => Boolean(abilities(stream?.getVideoTracks()[0]).torch);
export const setTorch = (stream, on) =>
  stream.getVideoTracks()[0].applyConstraints({ advanced: [{ torch: on }] });
