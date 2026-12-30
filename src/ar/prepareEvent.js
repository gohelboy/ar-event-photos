import { uploadEighthWall, uploadMind } from "../api/events.js";
import { compileEighthWallTargets } from "./compileEighthWall.js";
import { compileMindAr } from "./compileMindAr.js";

async function blobToBase64(blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

export async function prepareEventTracking(eventId, event, onProgress) {
  const mindBlob = await compileMindAr(
    event.photos.map((photo) => photo.url),
    (progress) => onProgress?.(progress * 0.7),
  );
  await uploadMind(eventId, mindBlob);

  const compiled = await compileEighthWallTargets(
    eventId,
    event.photos,
    (progress) => onProgress?.(70 + progress * 0.3),
  );
  const targets = [];
  for (const target of compiled) {
    targets.push({
      name: target.name,
      json: target.json,
      luminance: await blobToBase64(target.luminance),
    });
  }
  return uploadEighthWall(eventId, targets);
}
