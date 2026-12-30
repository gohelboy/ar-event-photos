import tailwindcss from "@tailwindcss/vite";
import basicSsl from "@vitejs/plugin-basic-ssl";
import react from "@vitejs/plugin-react";
import {
  cpSync,
  createReadStream,
  existsSync,
  mkdirSync,
  readFileSync,
  statSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const clientDir = path.dirname(fileURLToPath(import.meta.url));
const xrDir = path.join(clientDir, "node_modules", "@8thwall", "engine-binary", "dist");

function serverPort() {
  const envFile = path.join(clientDir, "..", "server", ".env");
  if (!existsSync(envFile)) return 8787;
  const match = readFileSync(envFile, "utf8").match(/^PORT=(\d+)\s*$/m);
  const port = Number(match?.[1] || 8787);
  return Number.isInteger(port) && port > 0 ? port : 8787;
}

function eighthWallAssets() {
  return {
    name: "eighth-wall-assets",
    configureServer(server) {
      server.middlewares.use("/xr", (req, res, next) => {
        const relative = decodeURIComponent(String(req.url || "").split("?")[0]).replace(
          /^\/+/,
          "",
        );
        const file = path.normalize(path.join(xrDir, relative));
        if (!file.startsWith(xrDir) || !existsSync(file) || !statSync(file).isFile()) {
          next();
          return;
        }
        if (file.endsWith(".js")) res.setHeader("Content-Type", "text/javascript");
        createReadStream(file).pipe(res);
      });
    },
    closeBundle() {
      const dest = path.join(clientDir, "dist", "xr");
      mkdirSync(dest, { recursive: true });
      cpSync(xrDir, dest, { recursive: true });
    },
  };
}

export default defineConfig(({ mode }) => {
  const https = mode === "https";
  const apiOrigin =
    process.env.API_ORIGIN ||
    `${https ? "https" : "http"}://127.0.0.1:${serverPort()}`;
  const proxy = {
    "/api": { target: apiOrigin, changeOrigin: true, secure: false },
    "/events": { target: apiOrigin, changeOrigin: true, secure: false },
  };
  return {
    plugins: [react(), tailwindcss(), eighthWallAssets(), https ? basicSsl() : null].filter(
      Boolean,
    ),
    server: {
      host: true,
      proxy,
    },
    preview: {
      host: true,
      proxy,
    },
    resolve: {
      dedupe: ["three"],
    },
  };
});
