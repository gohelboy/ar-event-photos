export const VIDEO_TYPES = ".mp4,.mov,.m4v,.webm,video/mp4,video/quicktime,video/webm";
const UPLOAD_LIMIT = 200 * 1024 * 1024;
const MAX_EDGE = 1280;
const MAX_BITRATE = 5_000_000;
const TARGET_BITRATE = 3_000_000;

const even = (value) => Math.max(2, Math.round(value / 2) * 2);

// Turns any phone video into an MP4 that every phone can play and that starts
// before it has fully downloaded. Returns the original if nothing can be gained.
async function convert(file, onProgress, signal) {
  const {
    ALL_FORMATS, BlobSource, BufferTarget, Conversion, Input, Mp4OutputFormat, Output,
  } = await import("mediabunny");
  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
  try {
    const video = await input.getPrimaryVideoTrack();
    if (!video) return file;
    const width = await video.getDisplayWidth();
    const height = await video.getDisplayHeight();
    const scale = Math.min(1, MAX_EDGE / Math.max(width, height));
    const { averageBitrate } = await video.computePacketStats(200);
    const transcode =
      scale < 1 || averageBitrate > MAX_BITRATE || (await video.getCodec()) !== "avc";

    const output = new Output({
      format: new Mp4OutputFormat({ fastStart: "in-memory" }),
      target: new BufferTarget(),
    });
    const conversion = await Conversion.init({
      input,
      output,
      tracks: "primary",
      showWarnings: false,
      video: transcode
        ? {
            codec: "avc",
            width: even(width * scale),
            height: even(height * scale),
            fit: "fill",
            bitrate: TARGET_BITRATE,
            forceTranscode: true,
          }
        : {},
      audio: { codec: "aac" },
    });
    // Losing the picture or the sound would be worse than a larger file.
    if (!conversion.isValid || conversion.discardedTracks.length) return file;
    conversion.onProgress = onProgress;
    signal?.addEventListener("abort", () => conversion.cancel());
    await conversion.execute();
    return new Blob([output.target.buffer], { type: "video/mp4" });
  } finally {
    input.dispose();
  }
}

// Rejects files this browser cannot show a picture from.
async function checkPlays(blob) {
  const url = URL.createObjectURL(blob);
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  video.preload = "auto";
  try {
    await new Promise((resolve, reject) => {
      const fail = () => reject(new Error("This video can't be played. Save it as an MP4 and try again."));
      setTimeout(fail, 20_000);
      video.onerror = fail;
      video.onloadeddata = () => (video.videoWidth ? resolve() : fail());
      video.src = url;
    });
  } finally {
    video.removeAttribute("src");
    video.load();
    URL.revokeObjectURL(url);
  }
}

export async function prepareVideo(file, onProgress, signal) {
  let blob = file;
  try {
    blob = await convert(file, onProgress, signal);
  } catch (error) {
    if (signal?.aborted) throw error;
    console.warn("Video conversion failed, using the original file.", error);
  }
  if (blob.size > UPLOAD_LIMIT) {
    throw new Error("This video is over 200 MB. Trim it or choose a shorter one.");
  }
  await checkPlays(blob);
  return blob;
}
