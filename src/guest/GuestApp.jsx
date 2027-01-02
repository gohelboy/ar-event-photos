import { useQuery } from "@tanstack/react-query";
import { Camera } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { getGuestEvent, sendActivity } from "../api/events.js";
import { createPlayer, removePlayer, unlock } from "../ar/player.js";
import { preloadScanner } from "../ar/useScanner.js";
import BrandMark from "../components/BrandMark.jsx";
import Button, { buttonClass } from "../components/Button.jsx";
import EventName from "../components/EventName.jsx";
import Message, { Opening } from "../components/Message.jsx";
import Print from "../components/Print.jsx";
import { typeOf, useLook } from "../eventTypes.js";
import { isComputer, isInApp, isIOS, realBrowserLink } from "./browser.js";
import Scanner from "./Scanner.jsx";
import VideoPlayer from "./VideoPlayer.jsx";

// Few photos are shown large, many small, so they fit beside the text.
const wideSize = (count) =>
  count === 1 ? "wide:max-h-[56dvh]" : count <= 4 ? "wide:max-h-[31dvh]" : "wide:max-h-[19dvh]";

function usePlayer(url) {
  const [player, setPlayer] = useState(null);
  useEffect(() => {
    if (!url) return undefined;
    const next = createPlayer(url);
    setPlayer(next);
    return () => removePlayer(next);
  }, [url]);
  return player;
}

const CHECK_MS = 10_000;

// The camera and the full-screen video close with the phone's back button.
function useView() {
  const [view, setView] = useState("");
  useEffect(() => {
    const onPop = () => setView("");
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  const open = (next) => {
    window.history.pushState({ view: next }, "");
    setView(next);
  };
  return { view, setView, open, close: () => window.history.back() };
}

function PhoneCode() {
  const code = useQuery({
    queryKey: ["qr", window.location.href],
    queryFn: async () => (await import("../media/qr.js")).qrDataUrl(window.location.href),
  });
  return (
    <div className="mt-6 flex items-center gap-5">
      {code.data ? <img src={code.data} alt="QR code for this page" className="print w-36" /> : null}
      <p className="text-lg">
        <strong className="block">This works on a phone.</strong>
        Scan the code to open it there.
      </p>
    </div>
  );
}

export default function GuestApp() {
  const { eventId } = useParams();
  const query = useQuery({
    queryKey: ["guest-event", eventId],
    queryFn: () => getGuestEvent(eventId),
    staleTime: Infinity,
    // Early guests are let in by themselves once the event opens.
    refetchInterval: ({ state }) => (state.data && state.data.state !== "ready" ? CHECK_MS : false),
  });
  const event = query.data;
  const ready = event?.state === "ready";
  const player = usePlayer(event?.video?.url);
  const { view, setView, open, close } = useView();
  const visited = useRef(false);
  useLook(event && typeOf(event.type).id);

  useEffect(() => {
    if (!ready) return;
    document.title = event.name;
    // Loads in the background; the camera reports any real failure itself.
    preloadScanner(event).catch(() => {});
    if (visited.current) return;
    visited.current = true;
    sendActivity(event.id, "visit");
  }, [event, ready]);

  if (query.isLoading) return <Opening />;
  if (query.error) {
    return (
      <Message title="This event didn't open" body={`${query.error.message} Scan the QR code again, or ask the host for a new link.`}>
        <Button onClick={() => query.refetch()}>Try again</Button>
      </Message>
    );
  }
  if (!ready) {
    return (
      <Message
        title={event.name}
        body={event.state === "paused" ? "This event is closed for now. It opens here by itself when the host resumes it." : "Almost ready. This page opens by itself when the host is done."}
      >
        <Button onClick={() => query.refetch()}>Check again</Button>
      </Message>
    );
  }

  const start = () => {
    unlock(player);
    open("camera");
  };
  const watch = () => {
    unlock(player);
    sendActivity(event.id, "watch");
    open("video");
  };

  const watchInstead = () => {
    sendActivity(event.id, "watch");
    setView("video");
  };

  if (view === "camera") {
    return <Scanner event={event} player={player} onClose={close} onWatch={watchInstead} />;
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <div className="decor shrink-0" aria-hidden="true" />
      <main className="flex w-full flex-1 flex-col wide:mx-auto wide:grid wide:max-w-6xl wide:grid-cols-[1.1fr_1fr] wide:grid-rows-[auto_1fr] wide:gap-x-6">
        <div className="safe-top mx-auto w-full max-w-2xl px-5"><BrandMark /></div>

        <ul
          className="my-auto flex snap-x items-center gap-7 overflow-x-auto px-8 py-[min(28px,3.4dvh)] [scrollbar-width:none] wide:flex-wrap wide:justify-center wide:overflow-visible"
          aria-label="Photos to look for"
        >
          {event.photos.map((photo, index) => (
            <li key={photo.id} className="shrink-0 snap-center first:ml-auto last:mr-auto wide:mx-0!">
              <Print
                photo={photo}
                index={index}
                imageClass={`h-auto max-h-[min(29dvh,300px,max(96px,100dvh-470px))] w-auto max-w-[66vw] wide:max-w-[32vw] ${wideSize(event.photos.length)}`}
              />
            </li>
          ))}
        </ul>

        <div className="mx-auto w-full max-w-2xl wide:col-start-2 wide:row-span-2 wide:row-start-1 wide:self-center">
          <div className="px-5 text-lg short:text-base">
            <EventName name={event.name} />
            {event.message ? <p className="mt-3 wrap-break-word short:mt-2">{event.message}</p> : null}
            <p className="mt-3 max-w-[36ch] text-soft short:mt-2">
              {event.photos.length > 1 ? "Find one of these photos" : "Find this photo"}, point your phone at it, and it plays.
            </p>
            {isComputer() ? <PhoneCode /> : null}
          </div>

          <div className="safe-bottom sticky bottom-0 mt-5 grid gap-1 bg-enamel px-5 pt-2 short:mt-1 wide:max-w-lg wide:short:grid-cols-[3fr_2fr] lg:static">
            {isInApp ? (
              <a className={buttonClass("secondary", "mb-1.5 wide:short:col-span-2")} href={realBrowserLink()}>
                Open in {isIOS ? "Safari" : "Chrome"} for the camera
              </a>
            ) : null}
            <Button className="min-h-16 text-xl short:min-h-14" disabled={!player} onClick={start}>
              <Camera size={26} aria-hidden="true" /> Start camera
            </Button>
            <Button variant="plain" className="text-base short:min-h-11" disabled={!player} onClick={watch}>
              Watch without a photo
            </Button>
          </div>
        </div>
      </main>
      {view === "video" ? <VideoPlayer player={player} onClose={close} /> : null}
    </div>
  );
}
