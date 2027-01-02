import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { createEvent } from "../api/events.js";
import Button, { buttonClass } from "../components/Button.jsx";
import FileButton from "../components/FileButton.jsx";
import Print from "../components/Print.jsx";
import { guessType, typeOf, useLook } from "../eventTypes.js";
import { VIDEO_TYPES } from "../media/prepareVideo.js";
import { PHOTO_TYPES } from "../media/resizePhoto.js";
import { EmptyPrints, EmptyVideo } from "./EmptyMedia.jsx";
import TypePicker from "./TypePicker.jsx";
import { convertEarly, handOver, useLeaveWarning } from "./useMedia.js";

const PHOTO_LIMIT = 12;

const HEADING =
  "[grid-area:1/1] border-b-3 pb-1.5 font-display text-[clamp(2rem,9.5vw,3.25rem)] leading-[1.1] font-extrabold wrap-break-word whitespace-pre-wrap [font-synthesis:none]";

// Typed straight into the heading guests will see. The hidden copy of the text
// makes the field exactly as tall as it needs to be.
function NameField({ value, onChange, example }) {
  return (
    <div>
      <label htmlFor="event-name" className="font-bold">Name</label>
      <div className="mt-1 grid">
        <span aria-hidden="true" className={`${HEADING} invisible min-w-0`}>{value || example}&#8203;</span>
        <textarea
          id="event-name"
          rows={1}
          value={value}
          onChange={(change) => onChange(change.target.value.replace(/\n/g, " "))}
          onKeyDown={(key) => {
            if (key.key !== "Enter") return;
            key.preventDefault();
            key.currentTarget.blur();
          }}
          placeholder={example}
          maxLength={80}
          required
          autoComplete="off"
          enterKeyHint="done"
          autoFocus={window.matchMedia("(pointer: fine)").matches}
          className={`${HEADING} w-full min-w-0 resize-none overflow-hidden border-ink bg-transparent outline-none placeholder:text-soft placeholder:opacity-75 focus:border-accent`}
        />
      </div>
    </div>
  );
}

function ChosenVideo({ video, onChange }) {
  const [progress, setProgress] = useState(0);
  const [done, setDone] = useState(false);
  useEffect(() => {
    let current = true;
    setDone(false);
    video.follow((value) => current && setProgress(value)).then(
      () => current && setDone(true),
      (error) => {
        if (!current) return;
        toast(error.message);
        onChange(null);
      },
    );
    return () => {
      current = false;
    };
  }, [video]);
  return (
    <div className="mt-3 flex items-end gap-5">
      <video
        key={video.preview}
        src={`${video.preview}#t=0.01`}
        muted
        playsInline
        preload="metadata"
        className="print max-h-44 w-auto max-w-[62%] bg-black"
      />
      <div>
        <p role="status">{done ? "Ready to go" : `Converting, ${Math.round(progress * 100)}%`}</p>
        <FileButton accept={VIDEO_TYPES} onFiles={([file]) => onChange(file)} className={buttonClass("plain", "text-base")}>
          Change
        </FileButton>
      </div>
    </div>
  );
}

export default function NewEvent() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [picked, setPicked] = useState("");
  const [photos, setPhotos] = useState([]);
  const [video, setVideo] = useState(null);
  const created = useRef(false);
  // "Priya's wedding" already says what it is.
  const type = picked || guessType(name);
  useLook(type);
  const onLeave = useLeaveWarning(
    photos.length > 0 || Boolean(video),
    "Leave without creating the event? The photos and video you chose will be cleared.",
  );
  useEffect(() => {
    document.title = "New event";
  }, []);

  const videoRef = useRef(null);
  videoRef.current = video;
  useEffect(() => () => {
    if (!created.current) videoRef.current?.cancel();
  }, []);
  const chooseVideo = (file) => {
    video?.cancel();
    setVideo(file ? { ...convertEarly(file), preview: URL.createObjectURL(file) } : null);
  };
  const addPhotos = (files) => {
    const room = PHOTO_LIMIT - photos.length;
    if (files.length > room) toast(`An event can have ${PHOTO_LIMIT} photos. Only the first ${room} were added.`);
    setPhotos([...photos, ...files.slice(0, room).map((file) => ({ file, thumb: URL.createObjectURL(file) }))]);
  };

  const create = useMutation({
    mutationFn: () => createEvent(name, type),
    onSuccess: (event) => {
      created.current = true;
      handOver(event.id, { photos: photos.map((photo) => photo.file), video });
      queryClient.setQueryData(["event", event.id], event);
      navigate(`/admin/${event.id}`, { replace: true });
    },
    onError: (error) => toast(error.message),
  });

  return (
    <form
      className="flex min-h-dvh flex-col"
      onSubmit={(submit) => {
        submit.preventDefault();
        create.mutate();
      }}
    >
      <div className="decor shrink-0" aria-hidden="true" />
      <header className="page safe-top">
        <Link to="/" onClick={onLeave} className="-ml-2 inline-flex min-h-12 items-center gap-2 rounded-lg px-2 font-bold">
          <ArrowLeft aria-hidden="true" /> Events
        </Link>
      </header>
      <main className="page grid flex-1 content-start gap-x-14 gap-y-9 pt-4 pb-10 lg:grid-cols-2">
        <h1 className="sr-only">New event</h1>
        <div className="grid min-w-0 content-start gap-8">
          <NameField value={name} onChange={setName} example={typeOf(picked || "wedding").example} />
          <TypePicker value={picked || (type === "other" ? "" : type)} onChange={setPicked} />
        </div>
        <div className="grid min-w-0 content-start gap-9">
          <section aria-labelledby="new-photos">
            <div className="flex items-center justify-between gap-4">
              <h2 id="new-photos" className="text-2xl">Photos you will print</h2>
              {photos.length && photos.length < PHOTO_LIMIT ? (
                <FileButton accept={PHOTO_TYPES} multiple onFiles={addPhotos} className={buttonClass("plain", "shrink-0 text-base")}>
                  Add more
                </FileButton>
              ) : null}
            </div>
            {photos.length ? (
              <ul className="mt-4 flex flex-wrap items-center gap-5 pt-1">
                {photos.map((photo, index) => (
                  <li key={photo.thumb} className="relative">
                    <Print photo={photo} index={index} imageClass="h-28 w-auto max-w-44 object-cover" />
                    <button
                      type="button"
                      aria-label={`Remove ${photo.file.name}`}
                      className="absolute -right-3.5 -bottom-3.5 grid size-11 place-items-center"
                      onClick={() => setPhotos(photos.filter((item) => item !== photo))}
                    >
                      <span className="grid size-7 place-items-center rounded-full bg-ink text-enamel"><X size={18} aria-hidden="true" /></span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyPrints onFiles={addPhotos}>Up to {PHOTO_LIMIT}. Busy, detailed pictures work best.</EmptyPrints>
            )}
          </section>
          <section aria-labelledby="new-video">
            <h2 id="new-video" className="text-2xl">The video they play</h2>
            {video ? <ChosenVideo video={video} onChange={chooseVideo} /> : <EmptyVideo onFiles={([file]) => chooseVideo(file)} />}
          </section>
        </div>
      </main>
      <div className="safe-bottom sticky bottom-0 bg-enamel-deep pt-4 wide:short:static">
        <div className="page flex flex-wrap items-center gap-x-6 gap-y-2">
          <Button type="submit" className="w-full sm:w-80" disabled={create.isPending}>
            {create.isPending ? "Creating…" : "Create event"}
          </Button>
          {photos.length && video ? null : <p className="text-soft max-sm:hidden">You can add photos and the video later too.</p>}
        </div>
      </div>
    </form>
  );
}
