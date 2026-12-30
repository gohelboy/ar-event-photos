import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import basicSsl from "@vitejs/plugin-basic-ssl";
import tailwindcss from "@tailwindcss/vite";
import { eighthWallAssets } from "./vite-plugin-xr.js";

const apiOrigin = process.env.API_ORIGIN || "http://127.0.0.1:8787";

const proxy = {
  "/api": { target: apiOrigin, changeOrigin: true },
  "/events": { target: apiOrigin, changeOrigin: true },
};

export default defineConfig(({ mode }) => {
  const https = mode === "https";
  return {
    plugins: [
      react(),
      tailwindcss(),
      eighthWallAssets(),
      https ? basicSsl() : null,
    ].filter(Boolean),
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
