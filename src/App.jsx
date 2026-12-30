import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { lazy, Suspense, useEffect } from "react";
import {
    Navigate,
    Outlet,
    Route,
    Routes,
    useLocation,
    useParams,
} from "react-router-dom";
import { isAdminSession, logoutAdmin } from "./api/auth.js";
import { queryKeys } from "./api/queries.js";
import CreditFooter from "./components/CreditFooter.jsx";
import PageState from "./components/PageState.jsx";
import { setPageMeta } from "./lib/seo.js";

const EventList = lazy(() => import("./admin/EventList.jsx"));
const EventEditor = lazy(() => import("./admin/EventEditor.jsx"));
const GuestApp = lazy(() => import("./guest/GuestApp.jsx"));
const LoginPage = lazy(() => import("./admin/LoginPage.jsx"));

const EVENT_ID = /^[a-z0-9-]{8,80}$/;

function GuestRoute() {
  const { eventId } = useParams();
  useEffect(() => {
    if (!EVENT_ID.test(eventId || "")) {
      setPageMeta({
        title: "Event unavailable · AR Photo Magnet",
        description: "This guest link is invalid.",
        robots: "noindex,nofollow",
      });
    }
  }, [eventId]);

  if (!EVENT_ID.test(eventId || "")) {
    return (
      <main className="grid min-h-dvh place-items-center bg-guest px-6 text-center text-paper">
        <div className="w-[min(440px,100%)]">
          <h1 className="font-display text-3xl">Event unavailable</h1>
          <p className="mt-3 text-paper/70">This guest link is invalid.</p>
          <CreditFooter className="text-paper/55" />
        </div>
      </main>
    );
  }
  return <GuestApp eventId={eventId} />;
}

function AdminEventRoute() {
  const { eventId } = useParams();
  if (!EVENT_ID.test(eventId || "")) {
    return <Navigate to="/" replace />;
  }
  return <EventEditor eventId={eventId} />;
}

function AdminGate() {
  const queryClient = useQueryClient();
  const sessionQuery = useQuery({
    queryKey: queryKeys.session,
    queryFn: isAdminSession,
    retry: false,
  });
  const logout = useMutation({
    mutationFn: logoutAdmin,
    onSuccess: () => {
      queryClient.setQueryData(queryKeys.session, false);
      queryClient.removeQueries({ queryKey: queryKeys.events });
    },
  });

  if (sessionQuery.isLoading) {
    return <PageState title="Loading" body="Checking your admin session…" />;
  }

  if (!sessionQuery.data) {
    return (
      <LoginPage
        onSuccess={() => queryClient.setQueryData(queryKeys.session, true)}
      />
    );
  }

  return <Outlet context={{ onLogout: () => logout.mutate() }} />;
}

export default function App() {
  const location = useLocation();
  const guest = location.pathname.startsWith("/e/");

  useEffect(() => {
    document.body.classList.toggle("is-guest", guest);
    return () => document.body.classList.remove("is-guest");
  }, [guest]);

  return (
    <Suspense
      fallback={
        <PageState
          guest={guest}
          title="Loading"
          body="Opening AR Photo Magnet…"
        />
      }
    >
      <Routes>
        <Route path="/e/:eventId" element={<GuestRoute />} />
        <Route element={<AdminGate />}>
          <Route path="/" element={<EventList />} />
          <Route path="/admin/:eventId" element={<AdminEventRoute />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
