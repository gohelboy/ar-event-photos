import { createReadStream, cpSync, existsSync, mkdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const clientDir = path.dirname(fileURLToPath(import.meta.url));
const xrDir = path.join(
  clientDir,
  "node_modules",
  "@8thwall",
  "engine-binary",
  "dist",
);

const MIME_TYPES = {
  ".js": "text/javascript; charset=utf-8",
  ".wasm": "application/wasm",
  ".json": "application/json; charset=utf-8",
  ".data": "application/octet-stream",
};

function safeXrFile(requestUrl) {
  const relative = decodeURIComponent(String(requestUrl || "").split("?")[0])
    .replace(/^\/+/, "");
  const file = path.normalize(path.join(xrDir, relative));
  const root = xrDir.endsWith(path.sep) ? xrDir : `${xrDir}${path.sep}`;
  if (file !== xrDir && !file.startsWith(root)) return null;
  if (!existsSync(file) || !statSync(file).isFile()) return null;
  return file;
}

export function eighthWallAssets() {
  return {
    name: "eighth-wall-assets",
    configureServer(server) {
      server.middlewares.use("/xr", (req, res, next) => {
        const file = safeXrFile(req.url);
        if (!file) {
          next();
          return;
        }
        res.setHeader(
          "Content-Type",
          MIME_TYPES[path.extname(file).toLowerCase()] ||
            "application/octet-stream",
        );
        res.setHeader("Cache-Control", "public, max-age=3600");
        createReadStream(file).pipe(res);
      });
    },
    closeBundle() {
      if (!existsSync(xrDir)) {
        throw new Error(
          "8th Wall engine files are missing. Run npm install in client/.",
        );
      }
      const dest = path.join(clientDir, "dist", "xr");
      mkdirSync(dest, { recursive: true });
      cpSync(xrDir, dest, { recursive: true });
    },
  };
}
