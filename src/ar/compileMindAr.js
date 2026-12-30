import { withMediaCors } from "../lib/media.js";

const COMPILE_MAX_EDGE = 1600;

function loadHtmlImage(url) {
  return new Promise((resolve, reject) => {
    const image = withMediaCors(new Image(), url);
    image.onload = () => resolve(image);
    image.onerror = () =>
      reject(new Error("The photograph could not be read."));
    image.src = url;
  });
}

async function imageForCompile(url) {
  const image = await loadHtmlImage(url);
  const longest = Math.max(image.naturalWidth, image.naturalHeight);
  if (longest <= COMPILE_MAX_EDGE) return image;

  const scale = COMPILE_MAX_EDGE / longest;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.naturalWidth * scale);
  canvas.height = Math.round(image.naturalHeight * scale);
  canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas;
}

export async function compileMindAr(photoUrls, onProgress) {
  const targets = [];
  for (const photoUrl of photoUrls) {
    targets.push(await imageForCompile(photoUrl));
  }

  const { Compiler } = await import("mind-ar/dist/mindar-image.prod.js");
  const compiler = new Compiler();
  await compiler.compileImageTargets(targets, onProgress);
  const buffer = await compiler.exportData();
  return new Blob([buffer], { type: "application/octet-stream" });
}
