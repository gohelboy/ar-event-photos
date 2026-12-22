import { lazy, Suspense, useEffect, useState } from "react";
import CreditFooter from "./CreditFooter.jsx";
import { isAdminSession, logoutAdmin } from "./lib/auth.js";
import { readRoute } from "./lib/route.js";

const AdminApp = lazy(() => import("./admin/AdminApp.jsx"));
const GuestApp = lazy(() => import("./guest/GuestApp.jsx"));
const LoginPage = lazy(() => import("./admin/LoginPage.jsx"));

function PageFallback({ guest }) {
  return (
    <main className={guest ? "guest-page attendee-page" : "page"}>
      <p className="muted">{guest ? "Loading event…" : "Loading…"}</p>
      <CreditFooter />
    </main>
  );
}

export default function App() {
  const [route, setRoute] = useState(() => readRoute());
  const [authed, setAuthed] = useState(() => isAdminSession());

  useEffect(() => {
    const sync = () => setRoute(readRoute());
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);

  let page = null;
  if (route.name === "guest") page = <GuestApp eventId={route.eventId} />;
  else if (!authed) page = <LoginPage onSuccess={() => setAuthed(true)} />;
  else {
    page = (
      <AdminApp
        eventId={route.name === "admin-event" ? route.eventId : ""}
        onLogout={() => {
          logoutAdmin();
          setAuthed(false);
        }}
      />
    );
  }

  return (
    <Suspense fallback={<PageFallback guest={route.name === "guest"} />}>
      {page}
    </Suspense>
  );
}
