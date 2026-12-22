import {
  mkdir,
  readFile,
  readdir,
  rename,
  rm,
  writeFile,
} from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { randomUUID } from "node:crypto";

const DATA_DIR = path.resolve("public/events");
const ID_PATTERN = /^[a-z0-9-]{8,80}$/;
const PHOTO_LIMIT = 20 * 1024 * 1024;
const VIDEO_LIMIT = 200 * 1024 * 1024;
const MIND_LIMIT = 80 * 1024 * 1024;

function assertId(id) {
  if (!ID_PATTERN.test(id)) {
    const error = new Error("Invalid id.");
    error.status = 400;
    throw error;
  }
}

function eventDir(id) {
  assertId(id);
  return path.join(DATA_DIR, id);
}

function metaFile(id) {
  return path.join(eventDir(id), "meta.json");
}

async function writeJson(file, value) {
  const temp = `${file}.tmp`;
  await writeFile(temp, JSON.stringify(value, null, 2));
  await rename(temp, file);
}

async function readEvent(id) {
  try {
    return JSON.parse(await readFile(metaFile(id), "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") {
      const missing = new Error("Event not found.");
      missing.status = 404;
      throw missing;
    }
    throw error;
  }
}

function publicEvent(event) {
  return {
    id: event.id,
    name: event.name,
    createdAt: event.createdAt,
    photos: event.photos.map((photo) => ({
      id: photo.id,
      name: photo.name,
      width: photo.width,
      height: photo.height,
      url: `/events/${event.id}/photos/${photo.file}`,
    })),
    video: event.video
      ? {
          name: event.video.name,
          width: event.video.width,
          height: event.video.height,
          url: `/events/${event.id}/${event.video.file}`,
        }
      : null,
    ready: Boolean(event.mindFile && event.video && event.photos.length),
    mindUrl: event.mindFile ? `/events/${event.id}/${event.mindFile}` : "",
  };
}

async function saveEvent(event) {
  await writeJson(metaFile(event.id), event);
  await writeJson(
    path.join(eventDir(event.id), "event.json"),
    publicEvent(event),
  );
  await writeIndex();
}

async function writeIndex() {
  await writeJson(path.join(DATA_DIR, "index.json"), {
    events: await listEvents(),
  });
}

export function listLanUrls(port, https) {
  const urls = [];
  for (const [name, addresses] of Object.entries(os.networkInterfaces())) {
    for (const address of addresses || []) {
      if (address.family !== "IPv4" || address.internal) continue;
      if (address.address.startsWith("169.254.")) continue;
      urls.push({
        name,
        url: `${https ? "https" : "http"}://${address.address}:${port}`,
        wifi: /wi-?fi/i.test(name),
      });
    }
  }

  return urls
    .sort((left, right) => Number(right.wifi) - Number(left.wifi))
    .map((entry) => entry.url);
}

export async function listEvents() {
  await mkdir(DATA_DIR, { recursive: true });
  const ids = await readdir(DATA_DIR);
  const events = [];
  for (const id of ids) {
    try {
      events.push(publicEvent(await readEvent(id)));
    } catch {
      // Skip incomplete folders.
    }
  }
  const listed = events.sort((left, right) =>
    right.createdAt.localeCompare(left.createdAt),
  );
  await writeJson(path.join(DATA_DIR, "index.json"), { events: listed });
  return listed;
}

export async function createEvent(name) {
  const trimmed = String(name || "").trim();
  if (!trimmed) {
    const error = new Error("Event name is required.");
    error.status = 400;
    throw error;
  }

  const event = {
    id: randomUUID(),
    name: trimmed.slice(0, 80),
    createdAt: new Date().toISOString(),
    photos: [],
    video: null,
    mindFile: null,
  };

  await mkdir(path.join(eventDir(event.id), "photos"), { recursive: true });
  await saveEvent(event);
  return publicEvent(event);
}

export async function getEvent(id) {
  return publicEvent(await readEvent(id));
}

export async function deleteEvent(id) {
  await readEvent(id);
  await rm(eventDir(id), { recursive: true, force: true });
  await writeIndex();
}

export async function addPhoto(id, { name, width, height, bytes, extension }) {
  if (bytes.length > PHOTO_LIMIT) {
    const error = new Error("Photograph is too large.");
    error.status = 413;
    throw error;
  }

  const event = await readEvent(id);
  const photo = {
    id: randomUUID(),
    name: String(name || "photo").slice(0, 120),
    width: Number(width) || 0,
    height: Number(height) || 0,
    file: `${randomUUID()}.${extension}`,
  };

  if (!photo.width || !photo.height) {
    const error = new Error("Photograph size is required.");
    error.status = 400;
    throw error;
  }

  await writeFile(path.join(eventDir(id), "photos", photo.file), bytes);
  event.photos.push(photo);
  event.mindFile = null;
  await saveEvent(event);
  return publicEvent(event);
}

export async function saveVideo(id, { name, width, height, bytes, extension }) {
  if (bytes.length > VIDEO_LIMIT) {
    const error = new Error("Video is too large.");
    error.status = 413;
    throw error;
  }

  const event = await readEvent(id);
  const file = `video.${extension}`;
  await writeFile(path.join(eventDir(id), file), bytes);
  event.video = {
    name: String(name || file).slice(0, 120),
    width: Number(width) || 0,
    height: Number(height) || 0,
    file,
  };
  await saveEvent(event);
  return publicEvent(event);
}

export async function saveMind(id, bytes) {
  if (!bytes.length || bytes.length > MIND_LIMIT) {
    const error = new Error("Tracking file is invalid.");
    error.status = 400;
    throw error;
  }

  const event = await readEvent(id);
  if (!event.photos.length) {
    const error = new Error("Add photographs before compiling.");
    error.status = 400;
    throw error;
  }

  await writeFile(path.join(eventDir(id), "targets.mind"), bytes);
  event.mindFile = "targets.mind";
  await saveEvent(event);
  return publicEvent(event);
}
