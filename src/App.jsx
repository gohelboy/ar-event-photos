import { useQuery, useQueryClient } from "@tanstack/react-query";
import { lazy, Suspense, useLayoutEffect } from "react";
import { Navigate, Outlet, Route, Routes, useLocation, useNavigationType } from "react-router-dom";
import { isSignedIn, signOut } from "./api/events.js";
import Button from "./components/Button.jsx";
import Message, { ErrorBoundary, Opening } from "./components/Message.jsx";

const LoginPage = lazy(() => import("./admin/LoginPage.jsx"));
const EventList = lazy(() => import("./admin/EventList.jsx"));
const NewEvent = lazy(() => import("./admin/NewEvent.jsx"));
const EventPage = lazy(() => import("./admin/EventPage.jsx"));
const GuestApp = lazy(() => import("./guest/GuestApp.jsx"));

function HostPages() {
  const queryClient = useQueryClient();
  const session = useQuery({ queryKey: ["session"], queryFn: isSignedIn, staleTime: Infinity });
  const setSignedIn = (signedIn) => {
    // Nothing from the last session may stay on a shared computer.
    queryClient.removeQueries({ predicate: (item) => item.queryKey[0] !== "session" });
    queryClient.setQueryData(["session"], signedIn);
  };
  if (session.isLoading) return <Opening />;
  if (session.data === undefined) {
    return (
      <Message title="No connection" body="Your events are safe. Check your internet, then try again.">
        <Button disabled={session.isFetching} onClick={() => session.refetch()}>Try again</Button>
      </Message>
    );
  }
  if (!session.data) return <LoginPage onSuccess={() => setSignedIn(true)} />;
  return <Outlet context={{ onSignOut: () => signOut().finally(() => setSignedIn(false)) }} />;
}

// A new page starts at its top; going back keeps the place it was left at.
function useStartAtTop() {
  const { pathname } = useLocation();
  const how = useNavigationType();
  useLayoutEffect(() => {
    if (how !== "POP") window.scrollTo(0, 0);
  }, [pathname, how]);
}

export default function App() {
  useStartAtTop();
  return (
    <ErrorBoundary>
      <Suspense fallback={<Opening />}>
        <Routes>
          <Route path="/e/:eventId" element={<GuestApp />} />
          <Route element={<HostPages />}>
            <Route path="/" element={<EventList />} />
            <Route path="/new" element={<NewEvent />} />
            <Route path="/admin/:eventId" element={<EventPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </ErrorBoundary>
  );
}
