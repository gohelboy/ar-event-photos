import { useQuery } from "@tanstack/react-query";
import { Camera, ScanLine } from "lucide-react";
import { lazy, Suspense, useEffect, useState } from "react";
import { getGuestEvent } from "../api/events.js";
import { queryKeys } from "../api/queries.js";
import { preloadGuestAr } from "../ar/preload.js";
import BrandMark from "../components/BrandMark.jsx";
import Button from "../components/Button.jsx";
import CreditFooter from "../components/CreditFooter.jsx";
import PageState from "../components/PageState.jsx";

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
  const [sessionEngine, setSessionEngine] = useState("");
  const [prepareState, setPrepareState] = useState("idle");
  const eventQuery = useQuery({
    queryKey: queryKeys.guestEvent(eventId),
    queryFn: () => getGuestEvent(eventId),
  });
  const event = eventQuery.data;

  useEffect(() => {
    if (!event?.ready || sessionEngine) {
      if (!event?.ready) setPrepareState("idle");
      return undefined;
    }

    let cancelled = false;
    setPrepareState("loading");
    preloadGuestAr(event)
      .then(() => {
        if (!cancelled) setPrepareState("ready");
      })
      .catch(() => {
        if (!cancelled) setPrepareState("ready");
      });

    return () => {
      cancelled = true;
    };
  }, [event, sessionEngine]);

  useEffect(() => {
    const onPopState = () => setSessionEngine("");
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const openCamera = (engine) => {
    if (!event?.ready) return;
    if (engine === "eighthwall" && !event.eighthWallReady) return;
    unlockVideoPlayback(event.video.url);
    window.history.pushState({ ar: true }, "", window.location.href);
    setSessionEngine(engine);
  };

  if (sessionEngine && event?.ready) {
    return (
      <Suspense
        fallback={
          <PageState
            guest
            title="Opening camera"
            body="Starting the AR session…"
          />
        }
      >
        <ARViewer
          engine={sessionEngine}
          photos={event.photos}
          mindUrl={event.mindUrl}
          targetUrls={event.eighthWallTargets}
          videoUrl={event.video.url}
        />
      </Suspense>
    );
  }

  if (eventQuery.error) {
    return (
      <main className="grid min-h-dvh place-items-center bg-guest px-6 text-center text-paper">
        <div>
          <h1 className="font-display text-3xl">Event unavailable</h1>
          <p className="mt-3 text-paper/70">{eventQuery.error.message}</p>
          <CreditFooter className="text-paper/55" />
        </div>
      </main>
    );
  }

  if (!event) {
    return (
      <main className="grid min-h-dvh place-items-center bg-guest text-paper">
        <p>Loading event…</p>
      </main>
    );
  }

  const preparing = event.ready && prepareState === "loading";
  const cameraReady = event.ready && prepareState === "ready";
  const photos = Array.isArray(event.photos) ? event.photos : [];

  return (
    <main className="min-h-dvh bg-guest text-paper">
      <div className="mx-auto flex min-h-dvh w-[min(460px,calc(100%-32px))] flex-col pt-[calc(16px+env(safe-area-inset-top))]">
        <BrandMark light />
        <div className="mt-6">
          <h1 className="font-display wrap-break text-4xl leading-none sm:text-5xl">
            {event.name}
          </h1>
          <p className="mt-3 text-paper/75">
            {event.ready
              ? cameraReady
                ? "Point your camera at any photo from this event. The video plays inside the photograph."
                : preparing
                  ? "Preparing the camera and video…"
                  : "Open the camera and point it at any photo from this event."
              : "This event is not ready yet. Please ask the host."}
          </p>
        </div>

        {photos.length ? (
          <div className="mt-6 flex gap-3 overflow-x-auto pb-2 [-ms-overflow-style:none] scrollbar-none">
            {photos.map((photo) => (
              <img
                key={photo.id}
                src={photo.url}
                alt={photo.name}
                width={photo.width || 160}
                height={photo.height || 200}
                className="h-28 w-24 shrink-0 rounded-2xl object-cover"
              />
            ))}
          </div>
        ) : null}

        <ol className="mt-6 grid gap-2 text-sm text-paper/75">
          <li className="rounded-2xl bg-white/6 px-4 py-3">
            1. Open the camera
          </li>
          <li className="rounded-2xl bg-white/6 px-4 py-3">
            2. Point it at a printed event photo
          </li>
          <li className="rounded-2xl bg-white/6 px-4 py-3">
            3. Watch the video play inside the photo
          </li>
        </ol>

        <p className="mt-5 text-sm text-paper/55">
          Hold the phone steady, fill the frame with the photo, and keep the
          lights on.
        </p>

        <div className="guest-sticky-action grid gap-3">
          <Button
            variant="light"
            className="min-h-14 w-full text-base"
            disabled={!event.ready || preparing}
            onClick={() => openCamera("mindar")}
          >
            <Camera size={18} aria-hidden="true" />
            {preparing ? "Preparing…" : "Open camera"}
          </Button>
          {event.eighthWallReady ? (
            <Button
              variant="secondary"
              className="w-full border-white/15 bg-white/5 text-paper hover:bg-white/10"
              disabled={!event.ready || preparing}
              onClick={() => openCamera("eighthwall")}
            >
              <ScanLine size={18} aria-hidden="true" />
              Try 8th Wall camera
            </Button>
          ) : null}
          <CreditFooter className="pt-2 text-paper/55" />
        </div>
      </div>
    </main>
  );
}
