import { useQuery } from "@tanstack/react-query";
import { Camera } from "lucide-react";
import { lazy, Suspense, useEffect, useState } from "react";
import { getGuestEvent } from "../api/events.js";
import { queryKeys } from "../api/queries.js";
import { preloadGuestAr } from "../ar/preload.js";
import BrandMark from "../components/BrandMark.jsx";
import Button from "../components/Button.jsx";
import CreditFooter from "../components/CreditFooter.jsx";
import PageState from "../components/PageState.jsx";
import { setPageMeta } from "../lib/seo.js";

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
    setPageMeta({
      title: eventQuery.error
        ? "Event unavailable · AR Photo Magnet"
        : event?.name
          ? `${event.name} · AR Photo Magnet`
          : "Guest event · AR Photo Magnet",
      description: eventQuery.error
        ? "This guest event is unavailable."
        : event?.name
          ? `Point your camera at any photo from ${event.name} to play the event video.`
          : "Open the camera and point it at an event photo to play the video.",
      robots: eventQuery.error ? "noindex,nofollow" : "index,follow",
      path: `/e/${eventId}`,
    });
  }, [event?.name, eventId, eventQuery.error]);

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
  const photos = Array.isArray(event.photos) ? event.photos : [];

  return (
    <main className="min-h-dvh bg-guest text-paper">
      <div className="mx-auto flex min-h-dvh w-[min(420px,calc(100%-32px))] flex-col pt-[calc(16px+env(safe-area-inset-top))]">
        <div className="flex items-center gap-2.5 text-sm text-paper/70">
          <BrandMark compact light />
          <span>AR Photo Magnet</span>
        </div>

        <h1 className="font-display mt-8 wrap-break-word text-4xl leading-none">
          {event.name}
        </h1>
        <p className="mt-3 text-paper/70">
          {event.ready
            ? "Point the camera at a printed photo."
            : "This event is not ready yet."}
        </p>

        {photos.length ? (
          <div className="mt-6 flex gap-2.5 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none]">
            {photos.map((photo, index) => (
              <img
                key={photo.id}
                src={photo.url}
                alt={photo.name}
                width={photo.width || 160}
                height={photo.height || 200}
                loading={index === 0 ? "eager" : "lazy"}
                decoding="async"
                className="h-28 w-20 shrink-0 rounded-2xl object-cover"
              />
            ))}
          </div>
        ) : null}

        <div className="guest-sticky-action grid gap-2">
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
            <button
              type="button"
              className="min-h-12 w-full text-sm font-medium text-paper/65 disabled:opacity-40"
              disabled={!event.ready || preparing}
              onClick={() => openCamera("eighthwall")}
            >
              Try 8th Wall
            </button>
          ) : null}
          <CreditFooter className="pt-1 text-paper/45" />
        </div>
      </div>
    </main>
  );
}
