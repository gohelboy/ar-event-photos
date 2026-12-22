import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import basicSsl from "@vitejs/plugin-basic-ssl";
import { createEventMiddleware } from "./server/eventApi.js";

function localEventsPlugin(https) {
  return {
    name: "local-events",
    configureServer(server) {
      server.middlewares.use(createEventMiddleware({ https }));
    },
    configurePreviewServer(server) {
      server.middlewares.use(createEventMiddleware({ https: false }));
    },
  };
}

export default defineConfig(({ mode }) => {
  const https = mode === "https";
  return {
    plugins: [
      react(),
      localEventsPlugin(https),
      https ? basicSsl() : null,
    ].filter(Boolean),
    server: {
      host: true,
    },
    preview: {
      host: true,
    },
    resolve: {
      dedupe: ["three"],
    },
  };
});
