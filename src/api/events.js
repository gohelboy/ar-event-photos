import { api, apiErrorMessage, publicApi } from "./client.js";

function wrap(error, fallback) {
  throw new Error(apiErrorMessage(error, fallback));
}

export async function getHostInfo() {
  try {
    const { data } = await api.get("/api/host");
    return data;
  } catch (error) {
    wrap(error, "Could not load host information.");
  }
}

export async function listEvents() {
  try {
    const { data } = await api.get("/api/events");
    return {
      events: Array.isArray(data.events) ? data.events : [],
    };
  } catch (error) {
    wrap(error, "Could not load events.");
  }
}

export async function createEvent(name) {
  try {
    const { data } = await api.post("/api/events", { name });
    return data;
  } catch (error) {
    wrap(error, "Could not create the event.");
  }
}

export async function renameEvent(id, name) {
  try {
    const { data } = await api.patch(`/api/events/${id}`, { name });
    return data;
  } catch (error) {
    wrap(error, "Could not rename the event.");
  }
}

export async function getEvent(id) {
  try {
    const { data } = await api.get(`/api/events/${id}`);
    return data;
  } catch (error) {
    wrap(error, "Could not load the event.");
  }
}

export async function getGuestEvent(id) {
  try {
    const { data } = await publicApi.get(`/events/${id}/event.json`);
    if (!data || typeof data !== "object" || !data.id) {
      throw new Error("Event not found.");
    }
    return data;
  } catch (error) {
    wrap(error, "This event is unavailable.");
  }
}

export async function deleteEvent(id) {
  try {
    const { data } = await api.delete(`/api/events/${id}`);
    return data;
  } catch (error) {
    wrap(error, "Could not delete the event.");
  }
}

export async function deletePhoto(eventId, photoId) {
  try {
    const { data } = await api.delete(`/api/events/${eventId}/photos/${photoId}`);
    return data;
  } catch (error) {
    wrap(error, "Could not delete the photograph.");
  }
}

export async function uploadPhoto(eventId, file, size, onProgress) {
  const params = new URLSearchParams({
    name: file.name,
    width: String(size.width),
    height: String(size.height),
  });
  try {
    const { data } = await api.post(
      `/api/events/${eventId}/photos?${params}`,
      file,
      {
        headers: { "Content-Type": file.type || "application/octet-stream" },
        onUploadProgress: (progressEvent) => {
          if (!progressEvent.total) return;
          onProgress?.(
            Math.round((progressEvent.loaded / progressEvent.total) * 100),
          );
        },
      },
    );
    return data;
  } catch (error) {
    wrap(error, "Could not upload the photograph.");
  }
}

export async function uploadVideo(eventId, file, size, onProgress) {
  const params = new URLSearchParams({
    name: file.name,
    width: String(size.width),
    height: String(size.height),
  });
  try {
    const { data } = await api.post(
      `/api/events/${eventId}/video?${params}`,
      file,
      {
        headers: { "Content-Type": file.type || "application/octet-stream" },
        onUploadProgress: (progressEvent) => {
          if (!progressEvent.total) return;
          onProgress?.(
            Math.round((progressEvent.loaded / progressEvent.total) * 100),
          );
        },
      },
    );
    return data;
  } catch (error) {
    wrap(error, "Could not upload the video.");
  }
}

export async function uploadMind(eventId, blob) {
  try {
    const { data } = await api.post(`/api/events/${eventId}/mind`, blob, {
      headers: { "Content-Type": "application/octet-stream" },
    });
    return data;
  } catch (error) {
    wrap(error, "Could not save tracking data.");
  }
}

export async function uploadEighthWall(eventId, targets) {
  try {
    const { data } = await api.post(`/api/events/${eventId}/eighthwall`, {
      targets,
    });
    return data;
  } catch (error) {
    wrap(error, "Could not save 8th Wall tracking.");
  }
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
