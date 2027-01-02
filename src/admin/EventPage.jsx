import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ImagePlus, QrCode, Settings, Video } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { getActivity, getEvent } from "../api/events.js";
import Button, { IconButton, buttonClass } from "../components/Button.jsx";
import EventName from "../components/EventName.jsx";
import FileButton from "../components/FileButton.jsx";
import Message, { Opening } from "../components/Message.jsx";
import Print from "../components/Print.jsx";
import ProgressBar from "../components/ProgressBar.jsx";
import { STATUS, typeOf, useLook } from "../eventTypes.js";
import { VIDEO_TYPES } from "../media/prepareVideo.js";
import { PHOTO_TYPES } from "../media/resizePhoto.js";
import { EmptyPrints, EmptyVideo } from "./EmptyMedia.jsx";
import PhotoSheet from "./PhotoSheet.jsx";
import SettingsSheet from "./SettingsSheet.jsx";
import ShareSheet, { useGuestLink } from "./ShareSheet.jsx";
import { useHandedOver, useLeaveWarning, usePhotoPreparation, usePhotoUploads, useVideoUpload } from "./useMedia.js";

function UploadingPhoto({ upload, photos }) {
  return (
    <li className="mb-7 break-inside-avoid">
      <img src={upload.preview} alt="" className={`print w-full ${upload.error ? "" : "opacity-60"}`} />
      {upload.error ? (
        <div role="alert" className="mt-2">
          <p>{upload.error}</p>
          <Button variant="plain" className="mr-5 text-base" onClick={() => photos.retry(upload)}>Try again</Button>
          <Button variant="plain" className="text-base" onClick={() => photos.remove(upload)}>Remove</Button>
        </div>
      ) : (
        <p className="mt-2">{upload.progress ? `Uploading, ${Math.round(upload.progress * 100)}%` : "Waiting"}</p>
      )}
    </li>
  );
}

// Always shows the one thing to do next.
function NextStep({ event, addPhotos, video, preparation, onShare }) {
  if (preparation.failed) {
    return (
      <div className="flex items-center justify-between gap-4">
        <p role="alert" className="font-bold">{preparation.failed}</p>
        <Button onClick={preparation.retry}>Try again</Button>
      </div>
    );
  }
  if (!event.photos.length) {
    return (
      <FileButton accept={PHOTO_TYPES} multiple onFiles={addPhotos} className={buttonClass("primary", "w-full sm:w-80")}>
        <ImagePlus aria-hidden="true" /> Add photos
      </FileButton>
    );
  }
  if (video.job) return <ProgressBar value={video.job.progress} label={video.job.label} />;
  if (!event.video) {
    return (
      <FileButton accept={VIDEO_TYPES} onFiles={([file]) => video.start(file)} className={buttonClass("primary", "w-full sm:w-80")}>
        <Video aria-hidden="true" /> Choose the video
      </FileButton>
    );
  }
  if (preparation.active) return <ProgressBar value={preparation.progress} label="Getting the photos ready" />;
  return (
    <Button className="w-full sm:w-80" onClick={onShare}>
      <QrCode aria-hidden="true" /> Show the QR code
    </Button>
  );
}

const COUNTS = [
  ["visit", "opened the page"],
  ["scan", "scanned a photo"],
  ["watch", "watched full screen"],
];

function GuestCounts({ eventId }) {
  const { data } = useQuery({
    queryKey: ["activity", eventId],
    queryFn: () => getActivity(eventId),
    refetchInterval: 15_000,
  });
  if (!data?.visit) return <p className="text-lg text-soft">Nobody has opened it yet. Scan the sign to try it first.</p>;
  return (
    <ul className="grid gap-3">
      {COUNTS.map(([key, words]) => (
        <li key={key} className="leading-tight">
          <span className="block font-display text-4xl leading-none font-extrabold tabular-nums [font-synthesis:none]">
            {data[key].toLocaleString()}
          </span>
          {words}
        </li>
      ))}
    </ul>
  );
}

// The printed sign in miniature. Its code works, so a phone can try it at once.
function TableSign({ event, onOpen }) {
  const link = useGuestLink(event.id);
  return (
    <button type="button" aria-label="Show the QR code" className="relative block w-full rotate-2 transition-transform duration-200 hover:rotate-0" onClick={onOpen}>
      <span className="snap print block bg-enamel pb-4 text-center">
        <span className="decor block [--decor-height:clamp(28px,3vw,48px)]" />
        <span className="mt-2 line-clamp-2 block px-2 font-display text-lg leading-tight font-extrabold wrap-break-word [font-synthesis:none] lg:text-2xl">{event.name}</span>
        <span className="mx-auto mt-3 block aspect-square w-[78%] bg-white">
          {link.data ? <img src={link.data.qr} alt="" className="size-full" /> : null}
        </span>
        <span className="mt-3 block text-base leading-tight font-bold max-lg:hidden">Scan, point, and watch.</span>
      </span>
      <span className="magnet absolute -top-2 left-1/2 -translate-x-1/2" />
    </button>
  );
}

export default function EventPage() {
  const { eventId } = useParams();
  const queryClient = useQueryClient();
  // In the address, so the phone's back button closes the QR code.
  const [params, setParams] = useSearchParams();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [openPhoto, setOpenPhoto] = useState("");
  const query = useQuery({ queryKey: ["event", eventId], queryFn: () => getEvent(eventId) });
  const event = query.data;
  const save = (next) => queryClient.setQueryData(["event", eventId], next);
  const photos = usePhotoUploads(eventId, save);
  const video = useVideoUpload(eventId, save);
  const preparation = usePhotoPreparation(event, save);
  useLook(event && typeOf(event.type).id);
  // Anything chosen while the event was being created starts right away.
  useHandedOver(eventId, (files) => {
    photos.add(files.photos);
    if (files.video) video.start(files.video.file, files.video);
  });
  const onLeave = useLeaveWarning(
    Boolean(video.job) || photos.uploads.length > 0,
    "Files are still being added. Leave this page anyway?",
  );
  useEffect(() => {
    if (event) document.title = event.name;
  }, [event]);

  if (query.isLoading) return <Opening />;
  if (!event) {
    return (
      <Message title="This event didn't open" body={query.error.message}>
        <Link to="/" className={buttonClass("primary")}>Back to your events</Link>
      </Message>
    );
  }

  const room = event.photoLimit - event.photos.length - photos.uploads.length;
  const addPhotos = (files) => {
    if (files.length > room) toast(`An event can have ${event.photoLimit} photos. Only the first ${room} were added.`);
    photos.add(files.slice(0, room));
  };
  const started = event.photos.length > 0 || photos.uploads.length > 0;

  const open = event.status === "ready" || event.status === "paused";
  const share = () => setParams({ share: "" });

  return (
    <div className="flex min-h-dvh flex-col">
      <div className="decor shrink-0" aria-hidden="true" />
      <header className="page safe-top flex items-center justify-between">
        <Link to="/" onClick={onLeave} className="-ml-2 flex min-h-12 items-center gap-2 rounded-lg px-2 font-bold">
          <ArrowLeft aria-hidden="true" /> Events
        </Link>
        <IconButton label="Event settings" className="-mr-3 hover:bg-enamel-deep" onClick={() => setSettingsOpen(true)}>
          <Settings aria-hidden="true" />
        </IconButton>
      </header>

      <main className={`page grid flex-1 content-start gap-x-14 gap-y-10 pt-4 pb-12 ${open ? "lg:grid-cols-[1fr_280px]" : ""}`}>
        <div className="min-w-0 lg:col-span-full">
          <EventName name={event.name} />
          <p className="mt-2 text-lg font-bold">{STATUS[event.status]}</p>
        </div>

        {open ? (
          <section
            className="grid grid-cols-[minmax(0,10.5rem)_1fr] items-center gap-7 pl-1 lg:order-last lg:grid-cols-1 lg:content-start"
            aria-label="Guests"
          >
            <TableSign event={event} onOpen={share} />
            <GuestCounts eventId={eventId} />
          </section>
        ) : null}

        <div className="grid min-w-0 content-start gap-10">
          <section aria-labelledby="photos-title">
            <div className="flex items-center justify-between gap-4">
              <h2 id="photos-title" className="text-2xl">Photos you will print</h2>
              {room > 0 && event.photos.length ? (
                <FileButton accept={PHOTO_TYPES} multiple onFiles={addPhotos} className={buttonClass("plain", "shrink-0 text-base")}>
                  Add more
                </FileButton>
              ) : null}
            </div>
            {started ? (
              <ul className="mt-5 columns-2 gap-6 px-1 sm:columns-3">
                {event.photos.map((photo, index) => (
                  <li key={photo.id} className="mb-7 break-inside-avoid pt-2">
                    <button type="button" className="block w-full text-left" aria-label={photo.name} onClick={() => setOpenPhoto(photo.id)}>
                      <Print photo={photo} index={index} imageClass="h-auto w-full" />
                      {photo.quality === "poor" ? <span className="mt-2.5 block font-bold">Hard for phones to find</span> : null}
                    </button>
                  </li>
                ))}
                {photos.uploads.map((upload) => <UploadingPhoto key={upload.id} upload={upload} photos={photos} />)}
              </ul>
            ) : (
              <EmptyPrints onFiles={addPhotos}>Up to {event.photoLimit}. Busy, detailed pictures work best.</EmptyPrints>
            )}
          </section>

          <section aria-labelledby="video-title">
            <div className="flex items-center justify-between gap-4">
              <h2 id="video-title" className="text-2xl">The video they play</h2>
              {event.video ? (
                <FileButton
                  accept={VIDEO_TYPES}
                  disabled={Boolean(video.job)}
                  onFiles={([file]) => video.start(file)}
                  className={buttonClass("plain", "shrink-0 text-base")}
                >
                  Replace
                </FileButton>
              ) : null}
            </div>
            {event.video ? (
              /* The small time offset makes iPhones show the first picture. */
              <video
                key={event.video.url}
                src={`${event.video.url}#t=0.01`}
                aria-label={event.video.name}
                controls
                playsInline
                preload="metadata"
                className="print mt-4 h-auto max-h-[56dvh] w-auto max-w-full bg-black"
              />
            ) : video.job ? (
              <p className="mt-2 text-lg text-soft">On its way.</p>
            ) : (
              <EmptyVideo onFiles={([file]) => video.start(file)} />
            )}
          </section>
        </div>
      </main>

      <div className="safe-bottom sticky bottom-0 bg-enamel-deep pt-4 wide:short:static">
        <div className="page">
          <NextStep
            event={event}
            addPhotos={addPhotos}
            video={video}
            preparation={preparation}
            onShare={share}
          />
        </div>
      </div>

      <PhotoSheet
        eventId={eventId}
        photo={event.photos.find((photo) => photo.id === openPhoto)}
        save={save}
        onClose={() => setOpenPhoto("")}
      />
      <SettingsSheet open={settingsOpen} event={event} save={save} onClose={() => setSettingsOpen(false)} />
      <ShareSheet open={params.has("share")} event={event} onClose={() => setParams({}, { replace: true })} />
    </div>
  );
}
