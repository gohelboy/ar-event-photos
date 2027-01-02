import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { uploadPhoto, uploadTracking, uploadVideo } from "../api/events.js";
import { preparePhoto } from "../ar/preparePhoto.js";
import { prepareVideo } from "../media/prepareVideo.js";
import { resizePhoto } from "../media/resizePhoto.js";
import { newId } from "../newId.js";

// Asks before the page is closed while something would be lost. Returns a
// click handler that asks the same for links inside the app.
export function useLeaveWarning(active, question) {
  useEffect(() => {
    if (!active) return undefined;
    const warn = (event) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [active]);
  return (click) => {
    if (active && !window.confirm(question)) click.preventDefault();
  };
}

// Starts converting a video before its event exists, so the wait happens while
// the host is still typing. Whoever follows it gets the progress and the result.
export function convertEarly(file) {
  const stop = new AbortController();
  let progress = 0;
  let tell = () => {};
  const result = prepareVideo(
    file,
    (value) => {
      progress = value;
      tell(value);
    },
    stop.signal,
  );
  result.catch(() => {});
  return {
    file,
    cancel: () => stop.abort(),
    follow: (listener) => {
      tell = listener;
      listener(progress);
      return result;
    },
  };
}

// Files chosen while creating an event, waiting for its page to open.
const waiting = new Map();
export const handOver = (eventId, files) => waiting.set(eventId, files);
export function useHandedOver(eventId, start) {
  useEffect(() => {
    const files = waiting.get(eventId);
    waiting.delete(eventId);
    if (files) start(files);
    // Runs once for each event, whatever "start" is by then.
  }, [eventId]);
}

// Photos upload one after another. Failed ones stay until retried or removed.
export function usePhotoUploads(eventId, save) {
  const [uploads, setUploads] = useState([]);
  const queue = useRef(Promise.resolve());

  const change = (id, next) =>
    setUploads((items) => items.map((item) => (item.id === id ? { ...item, ...next } : item)));
  const remove = (item) => {
    URL.revokeObjectURL(item.preview);
    setUploads((items) => items.filter((entry) => entry.id !== item.id));
  };
  const send = (item) => {
    change(item.id, { error: "", progress: 0 });
    queue.current = queue.current.then(async () => {
      try {
        const file = await resizePhoto(item.file);
        save(await uploadPhoto(eventId, file, item.file.name, (progress) => change(item.id, { progress })));
        remove(item);
      } catch (error) {
        change(item.id, { error: error.message });
      }
    });
  };
  const add = (files) => {
    const items = files.map((file) => ({
      id: newId(),
      file,
      preview: URL.createObjectURL(file),
      progress: 0,
      error: "",
    }));
    setUploads((current) => [...current, ...items]);
    items.forEach(send);
  };

  return { uploads, add, retry: send, remove };
}

// Converts and uploads the event's video.
export function useVideoUpload(eventId, save) {
  const [job, setJob] = useState(null);
  useEffect(() => () => toast.dismiss("video"), []);

  const start = async (file, early) => {
    const step = (label) => (progress) => setJob({ label, progress });
    toast.dismiss("video");
    step("Converting the video")(0);
    try {
      const converting = step("Converting the video");
      const blob = await (early ? early.follow(converting) : prepareVideo(file, converting));
      step("Uploading the video")(0);
      save(await uploadVideo(eventId, blob, file.name, step("Uploading the video")));
    } catch (error) {
      toast(error.message, {
        id: "video",
        duration: 15_000,
        action: { label: "Try again", onClick: () => start(file) },
      });
    } finally {
      setJob(null);
    }
  };

  return { job, start };
}

// Prepares every photo that still needs it, without being asked. It picks up
// where it left off if the page was closed half way.
export function usePhotoPreparation(event, save) {
  const [progress, setProgress] = useState(0);
  const [failed, setFailed] = useState("");
  const next = event?.photos.find((photo) => !photo.tracked);
  const eventId = event?.id;
  const photoId = next?.id;
  const url = next?.url;
  const saveRef = useRef(save);
  saveRef.current = save;

  useEffect(() => {
    if (!photoId || failed) return undefined;
    let cancelled = false;
    setProgress(0);
    (async () => {
      try {
        const blob = await preparePhoto(url, (value) => !cancelled && setProgress(value));
        if (cancelled) return;
        const saved = await uploadTracking(eventId, photoId, blob);
        if (!cancelled) saveRef.current(saved);
      } catch (error) {
        if (!cancelled) setFailed(error.message);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [eventId, failed, photoId, url]);

  // Shown as one bar for all photos, not one bar for each.
  const total = event?.photos.length || 1;
  const done = event?.photos.filter((photo) => photo.tracked).length || 0;
  return {
    active: Boolean(photoId),
    progress: (done + progress) / total,
    failed,
    retry: () => setFailed(""),
  };
}
