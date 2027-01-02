import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Toaster } from "sonner";
import App from "./App.jsx";
import { startServiceWorker } from "./install.js";
import "./styles/app.css";

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false, staleTime: 10_000 } },
});

startServiceWorker();

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <App />
        {/* Above the button at the bottom of most screens. */}
        <Toaster
          position="bottom-center"
          offset={{ bottom: 112 }}
          mobileOffset={{ bottom: "calc(112px + env(safe-area-inset-bottom))" }}
          toastOptions={{
            unstyled: true,
            classNames: {
              toast: "flex w-full items-center justify-between gap-4 rounded-xl bg-ink px-4 py-3.5 font-sans text-base text-enamel",
              actionButton: "shrink-0 font-bold underline underline-offset-4",
            },
          }}
        />
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
);
