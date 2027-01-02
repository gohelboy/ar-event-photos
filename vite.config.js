import tailwindcss from "@tailwindcss/vite";
import basicSsl from "@vitejs/plugin-basic-ssl";
import react from "@vitejs/plugin-react";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const clientDir = path.dirname(fileURLToPath(import.meta.url));

function serverPort() {
  const envFile = path.join(clientDir, "..", "server", ".env");
  if (!existsSync(envFile)) return 8787;
  const match = readFileSync(envFile, "utf8").match(/^PORT=(\d+)\s*$/m);
  return Number(match?.[1]) || 8787;
}

// The site's public address, for search engines and link previews. Vercel
// provides it; elsewhere, set VITE_SITE_URL.
const { VERCEL_PROJECT_PRODUCTION_URL: vercelHost } = process.env;
process.env.VITE_SITE_URL ??= vercelHost ? `https://${vercelHost}` : "";

export default defineConfig(({ mode }) => {
  const https = mode === "https";
  const target =
    process.env.API_ORIGIN || `${https ? "https" : "http"}://127.0.0.1:${serverPort()}`;
  // "secure: false" only accepts the server's own local test certificate.
  const proxy = Object.fromEntries(
    ["/api", "/events"].map((route) => [route, { target, changeOrigin: true, secure: false }]),
  );
  return {
    plugins: [react(), tailwindcss(), https && basicSsl()],
    server: { host: true, proxy },
    preview: { host: true, proxy },
    resolve: { dedupe: ["three"] },
    build: {
      // MindAR is one large file that loads only with the camera.
      chunkSizeWarningLimit: 2000,
      // Drawings stay separate files, so a guest loads only their event's.
      assetsInlineLimit: (file) => (file.endsWith(".svg") ? false : undefined),
    },
  };
});
