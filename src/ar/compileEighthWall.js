import { withMediaCors } from "../lib/media.js";

const MIN_WIDTH = 480;
const MIN_HEIGHT = 640;
const MAX_EDGE = 2048;
const LUMINANCE_HEIGHT = 640;

function loadHtmlImage(url) {
  return new Promise((resolve, reject) => {
    const image = withMediaCors(new Image(), url);
    image.onload = () => resolve(image);
    image.onerror = () =>
      reject(new Error("The photograph could not be read."));
    image.src = url;
  });
}

function canvasToJpeg(canvas, quality = 0.92) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("Could not create the 8th Wall tracking image."));
          return;
        }
        resolve(blob);
      },
      "image/jpeg",
      quality,
    );
  });
}

function drawScaled(image, width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  context.drawImage(image, 0, 0, width, height);
  return canvas;
}

function toGrayscale(canvas) {
  const context = canvas.getContext("2d");
  const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
  for (let index = 0; index < pixels.data.length; index += 4) {
    const gray = Math.round(
      pixels.data[index] * 0.299 +
        pixels.data[index + 1] * 0.587 +
        pixels.data[index + 2] * 0.114,
    );
    pixels.data[index] = gray;
    pixels.data[index + 1] = gray;
    pixels.data[index + 2] = gray;
  }
  context.putImageData(pixels, 0, 0);
}

export async function compileEighthWallTargets(eventId, photos, onProgress) {
  const targets = [];

  for (let index = 0; index < photos.length; index += 1) {
    const photo = photos[index];
    const image = await loadHtmlImage(photo.url);
    const minScale = Math.max(
      1,
      MIN_WIDTH / image.naturalWidth,
      MIN_HEIGHT / image.naturalHeight,
    );
    const maxScale =
      MAX_EDGE / Math.max(image.naturalWidth, image.naturalHeight);
    const scale = Math.min(minScale, maxScale);
    const width = Math.max(MIN_WIDTH, Math.round(image.naturalWidth * scale));
    const height = Math.max(
      MIN_HEIGHT,
      Math.round(image.naturalHeight * scale),
    );
    const source = drawScaled(image, width, height);

    const luminanceHeight = LUMINANCE_HEIGHT;
    const luminanceWidth = Math.max(
      1,
      Math.round((width / height) * luminanceHeight),
    );
    const luminance = drawScaled(source, luminanceWidth, luminanceHeight);
    toGrayscale(luminance);

    const name = photo.id;
    targets.push({
      name,
      luminance: await canvasToJpeg(luminance, 0.95),
      json: {
        imagePath: `/events/${eventId}/eighthwall/${name}_luminance.jpg`,
        metadata: { photoId: photo.id },
        name,
        type: "PLANAR",
        properties: {
          left: 0,
          top: 0,
          width,
          height,
          isRotated: false,
          originalWidth: width,
          originalHeight: height,
        },
        resources: {
          luminanceImage: `${name}_luminance.jpg`,
        },
      },
    });

    onProgress?.(Math.round(((index + 1) / photos.length) * 100));
  }

  return targets;
}
