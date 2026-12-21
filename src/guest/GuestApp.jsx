import { lazy, Suspense, useEffect, useState } from "react";
import CreditFooter from "../CreditFooter.jsx";
import { getGuestEvent } from "../lib/api.js";

const ARViewer = lazy(() => import("../ar/ARViewer.jsx"));

function unlockVideoPlayback(url) {
  const video = document.createElement("video");
  video.src = url;
  video.playsInline = true;
  video.setAttribute("playsinline", "");
  const started = video.play();
  const cleanup = () => {
    video.pause();
    video.removeAttribute("src");
    video.load();
  };
  if (!started) {
    cleanup();
    return;
  }
  started.then(cleanup).catch(() => {
    video.muted = true;
    video.play().then(cleanup).catch(cleanup);
  });
}

export default function GuestApp({ eventId }) {
  const [event, setEvent] = useState(null);
  const [error, setError] = useState("");
  const [sessionActive, setSessionActive] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getGuestEvent(eventId)
      .then((loaded) => {
        if (!cancelled) setEvent(loaded);
      })
      .catch((loadError) => {
        if (!cancelled) setError(loadError.message);
      });
    return () => {
      cancelled = true;
    };
  }, [eventId]);

  useEffect(() => {
    const onPopState = () => setSessionActive(false);
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const openCamera = () => {
    if (!event?.ready) return;
    unlockVideoPlayback(event.video.url);
    window.history.pushState({ ar: true }, "", window.location.href);
    setSessionActive(true);
  };

  if (sessionActive && event?.ready) {
    return (
      <Suspense
        fallback={
          <main className="guest-page attendee-page">
            <p className="muted">Starting camera…</p>
            <CreditFooter />
          </main>
        }
      >
        <ARViewer photos={event.photos} mindUrl={event.mindUrl} videoUrl={event.video.url} />
      </Suspense>
    );
  }

  if (error) {
    return (
      <main className="guest-page attendee-page">
        <h1>Event unavailable</h1>
        <p className="lede">{error}</p>
        <CreditFooter />
      </main>
    );
  }

  if (!event) {
    return (
      <main className="guest-page attendee-page">
        <p className="muted">Loading event…</p>
        <CreditFooter />
      </main>
    );
  }

  return (
    <main className="guest-page attendee-page">
      <h1>{event.name}</h1>
      <p className="lede">
        {event.ready
          ? "Open the camera and point it at any photo from this event to play the video."
          : "This event is not ready yet. Please ask the host."}
      </p>
      <button type="button" className="primary-button guest-start" disabled={!event.ready} onClick={openCamera}>
        Open camera
      </button>
      <CreditFooter />
    </main>
  );
}
