import axios from "axios";
import { newId } from "../newId.js";

const api = axios.create({ headers: { "Cache-Control": "no-store" } });

async function request(config) {
  try {
    return (await api.request(config)).data;
  } catch (error) {
    const reason = error.response ? error.response.data?.error : "Could not reach the server.";
    const failure = new Error(reason || "Something went wrong. Try again.");
    failure.status = error.response?.status || 0;
    throw failure;
  }
}

const PART_SIZE = 4 * 1024 * 1024;
const TRIES = 4;
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Phones drop their connection now and then, so a failed send is tried again.
async function send(config) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await request(config);
    } catch (error) {
      if (attempt === TRIES || (error.status && error.status < 500)) throw error;
      await wait(1000 * attempt);
    }
  }
}

// Large files go up in parts: a slow connection then only has to finish a small
// piece at a time, and a drop does not start the whole file again.
async function upload(method, url, file, { params, onProgress } = {}) {
  const part = file.size > PART_SIZE ? newId() : undefined;
  for (let offset = 0; ; offset += PART_SIZE) {
    const piece = part ? file.slice(offset, offset + PART_SIZE) : file;
    const answer = await send({
      method,
      url,
      data: piece,
      params: part ? { ...params, part, offset, total: file.size } : params,
      headers: { "Content-Type": "application/octet-stream" },
      onUploadProgress: ({ loaded }) => onProgress?.(Math.min(1, (offset + loaded) / file.size)),
    });
    if (offset + piece.size >= file.size) return answer;
  }
}

const eventUrl = (id) => `/api/events/${id}`;

// No connection is not the same as signed out, so only the server's "no" counts.
export const isSignedIn = () =>
  request({ url: "/api/admin/session" }).then(() => true, (error) => {
    if (error.status === 401) return false;
    throw error;
  });
export const signIn = (password) =>
  request({ method: "post", url: "/api/admin/login", data: { password } });
export const signOut = () => request({ method: "post", url: "/api/admin/logout" });

export const listEvents = async () => (await request({ url: "/api/events" })).events;
export const createEvent = (name, type) =>
  request({ method: "post", url: "/api/events", data: { name, type } });
export const getEvent = (id) => request({ url: eventUrl(id) });
export const updateEvent = (id, data) => request({ method: "patch", url: eventUrl(id), data });
export const deleteEvent = (id) => request({ method: "delete", url: eventUrl(id) });
export const getActivity = (id) => request({ url: `${eventUrl(id)}/activity` });

export const uploadPhoto = (id, file, name, onProgress) =>
  upload("post", `${eventUrl(id)}/photos`, file, { params: { name }, onProgress });
export const deletePhoto = (id, photoId) =>
  request({ method: "delete", url: `${eventUrl(id)}/photos/${photoId}` });
export const uploadTracking = (id, photoId, blob) =>
  upload("put", `${eventUrl(id)}/photos/${photoId}/tracking`, blob);
export const uploadVideo = (id, file, name, onProgress) =>
  upload("put", `${eventUrl(id)}/video`, file, { params: { name }, onProgress });

export const getGuestEvent = (id) => request({ url: `/api/guest/${id}` });

// Counts only; never allowed to get in the way of the guest.
export function sendActivity(id, type) {
  const body = new Blob([JSON.stringify({ type })], { type: "application/json" });
  navigator.sendBeacon?.(`/api/guest/${id}/activity`, body);
}

// On a laptop "localhost" means nothing to a phone, so use the network address.
export async function getGuestUrl(id) {
  const { hostname, origin, protocol } = window.location;
  if (hostname !== "localhost" && hostname !== "127.0.0.1") return `${origin}/e/${id}`;
  const { urls } = await request({ url: "/api/host" });
  return `${urls.find((url) => url.startsWith(protocol)) || urls[0] || origin}/e/${id}`;
}
