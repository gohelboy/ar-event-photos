async function parseJson(response) {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || "Request failed.");
  }
  return data;
}

export function getHostInfo() {
  return fetch("/api/host").then(parseJson);
}

export function listEvents() {
  return fetch("/api/events").then(parseJson);
}

export function createEvent(name) {
  return fetch("/api/events", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name }),
  }).then(parseJson);
}

export function getEvent(id) {
  return fetch(`/api/events/${id}`).then(parseJson);
}

export async function getGuestEvent(id) {
  const response = await fetch(`/events/${id}/event.json`, { cache: "no-store" });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.id) {
    throw new Error("Event not found.");
  }
  return data;
}

export function deleteEvent(id) {
  return fetch(`/api/events/${id}`, { method: "DELETE" }).then(parseJson);
}

export function uploadPhoto(eventId, file, size) {
  const params = new URLSearchParams({
    name: file.name,
    width: String(size.width),
    height: String(size.height),
  });
  return fetch(`/api/events/${eventId}/photos?${params}`, {
    method: "POST",
    headers: { "Content-Type": file.type || "application/octet-stream" },
    body: file,
  }).then(parseJson);
}

export function uploadVideo(eventId, file, size) {
  const params = new URLSearchParams({
    name: file.name,
    width: String(size.width),
    height: String(size.height),
  });
  return fetch(`/api/events/${eventId}/video?${params}`, {
    method: "POST",
    headers: { "Content-Type": file.type || "application/octet-stream" },
    body: file,
  }).then(parseJson);
}

export function uploadMind(eventId, blob) {
  return fetch(`/api/events/${eventId}/mind`, {
    method: "POST",
    headers: { "Content-Type": "application/octet-stream" },
    body: blob,
  }).then(parseJson);
}

export function guestPath(eventId) {
  return `/e/${eventId}`;
}

export function guestUrl(eventId, lanUrls = []) {
  const host = window.location.hostname;
  if (host !== "localhost" && host !== "127.0.0.1") {
    return `${window.location.origin}${guestPath(eventId)}`;
  }

  const pageIsHttps = window.location.protocol === "https:";
  const preferred =
    lanUrls.find((url) => (pageIsHttps ? url.startsWith("https://") : true)) || lanUrls[0];
  return `${preferred || window.location.origin}${guestPath(eventId)}`;
}
