const LOCAL_ADMIN_MESSAGE = "Prepare events on the local app, then deploy.";

async function parseJson(response) {
  const data = await response.json().catch(() => null);
  if (!data || typeof data !== "object") {
    throw new Error(LOCAL_ADMIN_MESSAGE);
  }
  if (!response.ok) {
    throw new Error(data.error || "Request failed.");
  }
  return data;
}

async function readStaticJson(url) {
  const response = await fetch(url, { cache: "no-store" });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data || typeof data !== "object") {
    throw new Error("Event not found.");
  }
  return data;
}

export async function getHostInfo() {
  try {
    return await fetch("/api/host").then(parseJson);
  } catch {
    return {
      https: window.location.protocol === "https:",
      urls: [],
      local: false,
    };
  }
}

export async function listEvents() {
  try {
    const data = await fetch("/api/events").then(parseJson);
    return {
      events: Array.isArray(data.events) ? data.events : [],
      local: true,
    };
  } catch {
    try {
      const data = await readStaticJson("/events/index.json");
      return {
        events: Array.isArray(data.events) ? data.events : [],
        local: false,
      };
    } catch {
      throw new Error("Could not load events.");
    }
  }
}

export function createEvent(name) {
  return fetch("/api/events", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name }),
  }).then(parseJson);
}

export async function getEvent(id) {
  try {
    return await fetch(`/api/events/${id}`).then(parseJson);
  } catch {
    return getGuestEvent(id);
  }
}

export async function getGuestEvent(id) {
  const data = await readStaticJson(`/events/${id}/event.json`);
  if (!data.id) {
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
    lanUrls.find((url) => (pageIsHttps ? url.startsWith("https://") : true)) ||
    lanUrls[0];
  return `${preferred || window.location.origin}${guestPath(eventId)}`;
}
