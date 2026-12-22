import {
  addPhoto,
  createEvent,
  deleteEvent,
  getEvent,
  listEvents,
  listLanUrls,
  saveMind,
  saveVideo,
} from "./eventStore.js";

function sendJson(res, status, body) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify(body));
}

function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > limit) {
        const error = new Error("File too large.");
        error.status = 413;
        reject(error);
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

function extensionOf(name, fallback) {
  const parts = String(name || "")
    .toLowerCase()
    .split(".");
  return parts.length > 1 ? parts.pop() : fallback;
}

export function createEventMiddleware({ https }) {
  return async function eventMiddleware(req, res, next) {
    const url = new URL(req.url, "http://localhost");
    if (!url.pathname.startsWith("/api/")) {
      next();
      return;
    }

    try {
      const parts = url.pathname.split("/").filter(Boolean);
      const port = req.socket.localPort;
      const secure = Boolean(req.socket.encrypted) || https;

      if (req.method === "GET" && url.pathname === "/api/host") {
        sendJson(res, 200, { https: secure, urls: listLanUrls(port, secure) });
        return;
      }

      if (req.method === "GET" && url.pathname === "/api/events") {
        sendJson(res, 200, { events: await listEvents() });
        return;
      }

      if (req.method === "POST" && url.pathname === "/api/events") {
        const body = JSON.parse(
          (await readBody(req, 10_000)).toString("utf8") || "{}",
        );
        sendJson(res, 201, await createEvent(body.name));
        return;
      }

      if (parts[0] === "api" && parts[1] === "events" && parts[2]) {
        const eventId = parts[2];

        if (req.method === "GET" && parts.length === 3) {
          sendJson(res, 200, await getEvent(eventId));
          return;
        }

        if (req.method === "DELETE" && parts.length === 3) {
          await deleteEvent(eventId);
          sendJson(res, 200, { ok: true });
          return;
        }

        if (req.method === "POST" && parts[3] === "photos") {
          const name = url.searchParams.get("name") || "photo.jpg";
          const extension = extensionOf(name, "jpg");
          if (!["jpg", "jpeg", "png", "webp"].includes(extension)) {
            sendJson(res, 400, {
              error: "Photograph must be a JPG, JPEG, PNG, or WebP file.",
            });
            return;
          }
          sendJson(
            res,
            201,
            await addPhoto(eventId, {
              name,
              width: url.searchParams.get("width"),
              height: url.searchParams.get("height"),
              bytes: await readBody(req, 20 * 1024 * 1024),
              extension: extension === "jpeg" ? "jpg" : extension,
            }),
          );
          return;
        }

        if (req.method === "POST" && parts[3] === "video") {
          const name = url.searchParams.get("name") || "video.mp4";
          const extension = extensionOf(name, "mp4");
          if (!["mp4", "webm"].includes(extension)) {
            sendJson(res, 400, { error: "Video must be an MP4 or WebM file." });
            return;
          }
          sendJson(
            res,
            201,
            await saveVideo(eventId, {
              name,
              width: url.searchParams.get("width"),
              height: url.searchParams.get("height"),
              bytes: await readBody(req, 200 * 1024 * 1024),
              extension,
            }),
          );
          return;
        }

        if (req.method === "POST" && parts[3] === "mind") {
          sendJson(
            res,
            201,
            await saveMind(eventId, await readBody(req, 80 * 1024 * 1024)),
          );
          return;
        }
      }

      sendJson(res, 404, { error: "Not found." });
    } catch (error) {
      sendJson(res, error.status || 500, {
        error: error.message || "Server error.",
      });
    }
  };
}
