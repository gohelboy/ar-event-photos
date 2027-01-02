// The camera never sees a printed photo in more detail than this, so a larger
// picture would only make preparing and downloading slower.
const MAX_EDGE = 1024;

export async function preparePhoto(url, onProgress) {
  const image = new Image();
  image.src = url;
  try {
    await image.decode();
  } catch {
    throw new Error("The photo could not be loaded. Check your connection.");
  }
  const scale = Math.min(1, MAX_EDGE / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.naturalWidth * scale);
  canvas.height = Math.round(image.naturalHeight * scale);
  const context = canvas.getContext("2d");
  context.imageSmoothingQuality = "high";
  context.drawImage(image, 0, 0, canvas.width, canvas.height);

  const { Compiler } = await import("mind-ar/dist/mindar-image.prod.js");
  const compiler = new Compiler();
  await compiler.compileImageTargets([canvas], (percent) => onProgress?.(percent / 100));
  return new Blob([compiler.exportData()], { type: "application/octet-stream" });
}
