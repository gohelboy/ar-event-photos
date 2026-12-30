import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Check,
  Copy,
  ExternalLink,
  ImagePlus,
  Pencil,
  QrCode,
  Trash2,
  Upload,
  Video,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { toast } from "sonner";
import {
  deleteEvent,
  deletePhoto,
  getEvent,
  getHostInfo,
  guestPath,
  guestUrl,
  renameEvent,
  uploadPhoto,
  uploadVideo,
} from "../api/events.js";
import { queryKeys } from "../api/queries.js";
import { prepareEventTracking } from "../ar/prepareEvent.js";
import AdminShell from "../components/AdminShell.jsx";
import Button from "../components/Button.jsx";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import StatusBadge from "../components/StatusBadge.jsx";
import { cn } from "../lib/cn.js";
import {
  loadImageSize,
  loadVideoSize,
  validatePhotoFile,
  validateVideoFile,
} from "../lib/files.js";
import { setPageMeta } from "../lib/seo.js";

function DropZone({ accept, multiple, disabled, onFiles, children }) {
  const [active, setActive] = useState(false);

  return (
    <label
      className={cn(
        "grid min-h-28 cursor-pointer gap-3 rounded-3xl border border-dashed p-4 transition-[border-color,background-color] duration-150",
        active ? "border-copper bg-copper/5" : "border-line bg-paper",
        disabled && "pointer-events-none opacity-50",
      )}
      onDragOver={(event) => {
        event.preventDefault();
        setActive(true);
      }}
      onDragLeave={() => setActive(false)}
      onDrop={(event) => {
        event.preventDefault();
        setActive(false);
        onFiles([...(event.dataTransfer.files || [])]);
      }}
    >
      {children}
      <input
        type="file"
        accept={accept}
        multiple={multiple}
        disabled={disabled}
        className="sr-only"
        onChange={(event) => {
          onFiles([...(event.target.files || [])]);
          event.target.value = "";
        }}
      />
    </label>
  );
}

function scrollToId(id) {
  document.getElementById(id)?.scrollIntoView({
    behavior: "smooth",
    block: "start",
  });
}

export default function EventEditor({ eventId }) {
  const { onLogout } = useOutletContext();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const shareFieldRef = useRef(null);
  const shareSectionRef = useRef(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [uploadProgress, setUploadProgress] = useState(null);
  const [compileProgress, setCompileProgress] = useState(null);
  const [qrImage, setQrImage] = useState("");
  const [copied, setCopied] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmPhoto, setConfirmPhoto] = useState(null);
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState("");

  const eventQuery = useQuery({
    queryKey: queryKeys.event(eventId),
    queryFn: () => getEvent(eventId),
  });
  const hostQuery = useQuery({
    queryKey: queryKeys.host,
    queryFn: getHostInfo,
  });

  const event = eventQuery.data
    ? {
        ...eventQuery.data,
        photos: Array.isArray(eventQuery.data.photos)
          ? eventQuery.data.photos
          : [],
      }
    : null;
  const lanUrls = hostQuery.data?.urls || [];
  const shareUrl = useMemo(
    () => (event ? guestUrl(event.id, lanUrls) : ""),
    [event, lanUrls],
  );

  const refreshEvent = (next) => {
    queryClient.setQueryData(queryKeys.event(eventId), next);
    queryClient.invalidateQueries({ queryKey: queryKeys.events });
    queryClient.invalidateQueries({ queryKey: queryKeys.guestEvent(eventId) });
  };

  useEffect(() => {
    setPageMeta({
      title: event?.name
        ? `${event.name} · AR Photo Magnet`
        : "Event setup · AR Photo Magnet",
      description: "Add photos and a video, prepare tracking, and share the guest QR code.",
      robots: "noindex,nofollow",
      path: `/admin/${eventId}`,
    });
  }, [event?.name, eventId]);

  useEffect(() => {
    if (!event?.ready || !shareUrl) {
      setQrImage("");
      return undefined;
    }

    let cancelled = false;
    import("qrcode")
      .then(({ default: QRCode }) =>
        QRCode.toDataURL(shareUrl, {
          margin: 1,
          width: 320,
          color: { dark: "#1b1612", light: "#fffaf4" },
        }),
      )
      .then((image) => {
        if (!cancelled) setQrImage(image);
      })
      .catch(() => {
        if (!cancelled) setError("Could not generate the QR code.");
      });

    return () => {
      cancelled = true;
    };
  }, [event?.ready, shareUrl]);

  const photoLimit = event?.photoLimit || 12;
  const photoSlotsLeft = Math.max(0, photoLimit - (event?.photos.length || 0));

  const addPhotos = async (files) => {
    if (!files.length || busy) return;
    if (!photoSlotsLeft) {
      setError(`An event can have at most ${photoLimit} photographs.`);
      return;
    }
    setBusy("photos");
    setError("");
    let nextError = "";
    let latest = event;
    const allowed = files.slice(0, photoSlotsLeft);
    if (files.length > allowed.length) {
      nextError = `An event can have at most ${photoLimit} photographs.`;
    }
    for (const file of allowed) {
      const fileError = validatePhotoFile(file);
      if (fileError) {
        nextError = fileError;
        continue;
      }
      try {
        const size = await loadImageSize(file);
        latest = await uploadPhoto(eventId, file, size, setUploadProgress);
      } catch (uploadError) {
        nextError = uploadError.message;
      }
    }
    if (latest) refreshEvent(latest);
    setError(nextError);
    setUploadProgress(null);
    setBusy("");
    if (!nextError) toast.success("Photos added");
  };

  const addVideo = async (files) => {
    const file = files[0];
    const fileError = validateVideoFile(file);
    if (fileError) {
      setError(fileError);
      return;
    }

    setBusy("video");
    try {
      const size = await loadVideoSize(file);
      refreshEvent(await uploadVideo(eventId, file, size, setUploadProgress));
      setError("");
      toast.success("Video saved");
    } catch (uploadError) {
      setError(uploadError.message);
    } finally {
      setUploadProgress(null);
      setBusy("");
    }
  };

  const prepare = useMutation({
    mutationFn: async () => {
      setCompileProgress(0);
      return prepareEventTracking(eventId, event, setCompileProgress);
    },
    onSuccess: (next) => {
      refreshEvent(next);
      setError("");
      toast.success("Event is ready to share");
    },
    onError: async (compileError) => {
      try {
        refreshEvent(await getEvent(eventId));
      } catch {
        // Keep the current event if a refresh fails.
      }
      setError(
        compileError.message || "Could not compile the event photographs.",
      );
    },
    onSettled: () => setCompileProgress(null),
  });

  const remove = useMutation({
    mutationFn: () => deleteEvent(eventId),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: queryKeys.event(eventId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.events });
      toast.success("Event deleted");
      navigate("/");
    },
    onError: (deleteError) => setError(deleteError.message),
  });

  const rename = useMutation({
    mutationFn: (name) => renameEvent(eventId, name),
    onSuccess: (next) => {
      refreshEvent(next);
      setEditingName(false);
      setError("");
      toast.success("Event renamed");
    },
    onError: (renameError) => setError(renameError.message),
  });

  const removePhoto = useMutation({
    mutationFn: (photoId) => deletePhoto(eventId, photoId),
    onSuccess: (next) => {
      refreshEvent(next);
      setConfirmPhoto(null);
      setError("");
      toast.success("Photo deleted");
    },
    onError: (deleteError) => setError(deleteError.message),
  });

  const copyShareUrl = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setError("");
      toast.success("Guest link copied");
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      shareFieldRef.current?.focus();
      shareFieldRef.current?.select();
      setError("Select the link and copy it.");
    }
  };

  if (eventQuery.isLoading) {
    return (
      <AdminShell onLogout={onLogout} backTo="/" backLabel="Events" title="Event">
        <div className="h-72 animate-pulse rounded-3xl bg-paper-2" />
      </AdminShell>
    );
  }

  if (!event) {
    return (
      <AdminShell onLogout={onLogout} backTo="/" backLabel="Events" title="Event">
        <p className="text-danger">
          {eventQuery.error?.message || error || "Event not found."}
        </p>
      </AdminShell>
    );
  }

  const canPrepare = Boolean(
    event.photos.length &&
      event.video &&
      compileProgress === null &&
      !busy &&
      !prepare.isPending,
  );
  const prepareHint = !event.photos.length
    ? "Add at least one photo to continue."
    : !event.video
      ? "Add the event video to continue."
      : event.ready && event.eighthWallReady
        ? "Prepare again to rebuild tracking with the latest photos."
        : event.ready
          ? "Prepare again to add 8th Wall tracking for comparison."
          : "Prepare tracking so any event photo can play the video.";

  const steps = [
    ["Photos", event.photos.length > 0, "photos-section"],
    ["Video", Boolean(event.video), "video-section"],
    ["Share", event.ready, "share-section"],
  ];

  return (
    <AdminShell
      onLogout={onLogout}
      backTo="/"
      backLabel="Events"
      title={event.name}
    >
      <div className="flex flex-col gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-copper">
            Event setup
          </p>
          {editingName ? (
            <form
              className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-end"
              onSubmit={(submitEvent) => {
                submitEvent.preventDefault();
                if (!nameDraft.trim() || rename.isPending) return;
                rename.mutate(nameDraft);
              }}
            >
              <label className="grid flex-1 gap-2 text-sm font-medium">
                Event name
                <input
                  name="eventName"
                  value={nameDraft}
                  onChange={(changeEvent) => setNameDraft(changeEvent.target.value)}
                  maxLength={80}
                  autoComplete="off"
                  className="min-h-12 rounded-2xl border border-line bg-card px-4"
                />
              </label>
              <div className="grid grid-cols-2 gap-2 sm:flex">
                <Button
                  type="submit"
                  disabled={!nameDraft.trim() || rename.isPending}
                >
                  {rename.isPending ? "Saving…" : "Save name"}
                </Button>
                <Button
                  variant="secondary"
                  disabled={rename.isPending}
                  onClick={() => {
                    setEditingName(false);
                    setNameDraft(event.name);
                  }}
                >
                  Cancel
                </Button>
              </div>
            </form>
          ) : (
            <div className="mt-2 flex items-start gap-3">
              <h1 className="font-display min-w-0 wrap-break-word text-4xl sm:text-5xl">
                {event.name}
              </h1>
              <Button
                variant="secondary"
                className="mt-1 shrink-0 px-3"
                aria-label="Rename event"
                onClick={() => {
                  setNameDraft(event.name);
                  setEditingName(true);
                }}
              >
                <Pencil size={16} aria-hidden="true" />
                <span className="hidden sm:inline">Rename</span>
              </Button>
            </div>
          )}
        </div>
        <StatusBadge
          ready={event.ready}
          readyLabel="Ready to share"
          pendingLabel="Setup needed"
        />
      </div>

      <nav aria-label="Event setup steps" className="mt-5">
        <ol className="grid grid-cols-3 gap-2">
          {steps.map(([label, done, target], index) => (
            <li key={label}>
              <button
                type="button"
                className={cn(
                  "flex min-h-12 w-full flex-col items-center justify-center gap-1 rounded-2xl border px-2 py-2 text-center text-sm sm:flex-row sm:gap-2 sm:px-4",
                  done
                    ? "border-ready/20 bg-ready/8 text-ready"
                    : "border-line bg-card text-muted",
                )}
                onClick={() => scrollToId(target)}
              >
                <span className="grid size-7 place-items-center rounded-full bg-paper text-xs font-semibold">
                  {done ? <Check size={14} aria-hidden="true" /> : index + 1}
                </span>
                {label}
              </button>
            </li>
          ))}
        </ol>
      </nav>

      <section className="mt-5 grid gap-4 lg:grid-cols-2">
        <article id="photos-section" className="surface scroll-mt-24 p-4 sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl">Photos</h2>
              <p className="mt-1 text-sm text-muted">
                Guests can scan any photo from this event.
              </p>
            </div>
            <span className="text-sm tabular-nums text-muted">
              {event.photos.length} / {photoLimit}
            </span>
          </div>

          {event.photos.length ? (
            <div className="mt-4 grid grid-cols-2 gap-3">
              {event.photos.map((photo) => (
                <figure
                  key={photo.id}
                  className="overflow-hidden rounded-2xl bg-paper"
                >
                  <img
                    src={photo.url}
                    alt={photo.name}
                    width={photo.width || 320}
                    height={photo.height || 240}
                    loading="lazy"
                    decoding="async"
                    className="h-32 w-full object-cover sm:h-36"
                  />
                  <figcaption className="flex items-center gap-2 px-2 py-2">
                    <span className="min-w-0 flex-1 truncate px-1 text-sm">
                      {photo.name}
                    </span>
                    <button
                      type="button"
                      className="grid size-12 shrink-0 place-items-center rounded-full text-danger hover:bg-danger/10"
                      aria-label={`Delete ${photo.name}`}
                      disabled={Boolean(busy) || removePhoto.isPending}
                      onClick={() => setConfirmPhoto(photo)}
                    >
                      <Trash2 size={16} aria-hidden="true" />
                    </button>
                  </figcaption>
                </figure>
              ))}
            </div>
          ) : null}

          <div className="mt-4">
            <DropZone
              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
              multiple
              disabled={Boolean(busy) || !photoSlotsLeft}
              onFiles={addPhotos}
            >
              <div className="grid min-h-24 place-items-center text-center">
                <ImagePlus className="text-copper" aria-hidden="true" />
                <strong>
                  {!photoSlotsLeft
                    ? "Photo limit reached"
                    : event.photos.length
                      ? "Add more photos"
                      : "Add photos"}
                </strong>
                <span className="text-sm text-muted">
                  {!photoSlotsLeft
                    ? `This event already has ${photoLimit} photographs.`
                    : (
                      <>
                        <span className="sm:hidden">
                          Tap to choose JPG, PNG, or WebP
                        </span>
                        <span className="hidden sm:inline">
                          Drop or choose JPG, PNG, or WebP
                        </span>
                      </>
                    )}
                </span>
              </div>
            </DropZone>
          </div>
        </article>

        <article id="video-section" className="surface scroll-mt-24 p-4 sm:p-5">
          <div>
            <h2 className="font-display text-2xl">Video</h2>
            <p className="mt-1 text-sm text-muted">
              One video plays for every photo in this event.
            </p>
          </div>

          {event.video ? (
            <div className="mt-4 overflow-hidden rounded-2xl bg-ink">
              <video
                src={event.video.url}
                muted
                playsInline
                preload="metadata"
                controls
                className="max-h-56 w-full sm:max-h-64"
              />
              <div className="bg-card px-3 py-2">
                <strong className="block truncate">{event.video.name}</strong>
                <small className="text-muted">
                  {event.video.width} × {event.video.height}
                </small>
              </div>
            </div>
          ) : null}

          <div className="mt-4">
            <DropZone
              accept=".mp4,.webm,video/mp4,video/webm"
              disabled={Boolean(busy)}
              onFiles={addVideo}
            >
              <div className="grid min-h-24 place-items-center text-center">
                <Video className="text-copper" aria-hidden="true" />
                <strong>{event.video ? "Replace video" : "Add video"}</strong>
                <span className="text-sm text-muted">
                  <span className="sm:hidden">Tap to choose MP4 or WebM</span>
                  <span className="hidden sm:inline">
                    Drop or choose MP4 or WebM
                  </span>
                </span>
              </div>
            </DropZone>
          </div>
        </article>
      </section>

      {error ? (
        <p className="mt-4 text-danger" aria-live="polite">
          {error}
        </p>
      ) : null}
      {busy ? (
        <p className="mt-4 text-sm text-muted" aria-live="polite">
          Uploading {busy}
          {uploadProgress !== null ? `… ${uploadProgress}%` : "…"}
        </p>
      ) : null}

      <section id="prepare-section" className="surface mt-5 scroll-mt-24 p-4 sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-2xl">Prepare tracking</h2>
            <p className="mt-1 text-sm text-muted">{prepareHint}</p>
          </div>
          <Button
            className="w-full sm:w-auto"
            disabled={!canPrepare}
            onClick={() => prepare.mutate()}
          >
            <Upload size={16} aria-hidden="true" />
            {compileProgress !== null
              ? "Preparing…"
              : event.ready
                ? "Prepare again"
                : "Prepare event"}
          </Button>
        </div>
        {compileProgress !== null ? (
          <div className="mt-4" aria-live="polite">
            <div className="h-2 overflow-hidden rounded-full bg-paper-2">
              <div
                className="h-full rounded-full bg-copper transition-[width] duration-150"
                style={{ width: `${Math.round(compileProgress)}%` }}
              />
            </div>
            <p className="mt-2 text-sm text-muted">
              Preparing photos… {Math.round(compileProgress)}%
            </p>
          </div>
        ) : null}
      </section>

      {event.ready ? (
        <section
          id="share-section"
          ref={shareSectionRef}
          className="surface mt-5 grid scroll-mt-24 gap-5 p-4 sm:p-5 lg:grid-cols-[1fr_auto] lg:items-center"
        >
          {qrImage ? (
            <img
              src={qrImage}
              alt={`QR code for ${event.name}`}
              width={240}
              height={240}
              className="mx-auto w-[min(240px,100%)] rounded-3xl bg-paper p-3 lg:order-2"
            />
          ) : (
            <p className="text-center text-muted lg:order-2">
              Generating QR code…
            </p>
          )}
          <div className="lg:order-1">
            <p className="inline-flex items-center gap-2 text-sm font-semibold text-copper">
              <QrCode size={16} aria-hidden="true" />
              Guest QR code
            </p>
            <h2 className="font-display mt-2 text-3xl">Share with guests</h2>
            <p className="mt-2 text-muted">
              Attendees scan this, open the camera, and point it at any event
              photo.
            </p>
            <textarea
              ref={shareFieldRef}
              className="mt-4 min-h-16 w-full rounded-2xl border border-line bg-paper px-4 py-3 text-sm text-muted"
              value={shareUrl}
              readOnly
              rows={2}
              onFocus={(focusEvent) => focusEvent.currentTarget.select()}
            />
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <a
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-line bg-paper px-5 text-sm font-semibold text-ink no-underline"
                href={guestPath(event.id)}
              >
                <ExternalLink size={16} aria-hidden="true" />
                Open guest page
              </a>
              <Button
                variant="secondary"
                className="w-full"
                onClick={copyShareUrl}
              >
                {copied ? (
                  <Check size={16} aria-hidden="true" />
                ) : (
                  <Copy size={16} aria-hidden="true" />
                )}
                {copied ? "Copied" : "Copy link"}
              </Button>
            </div>
            {!window.isSecureContext || shareUrl.startsWith("http://") ? (
              <p className="mt-3 text-sm text-danger">
                Phone camera needs the HTTPS URL. Start the app with npm run
                dev:https.
              </p>
            ) : null}
          </div>
        </section>
      ) : (
        <div id="share-section" className="sr-only">
          Share becomes available after the event is prepared.
        </div>
      )}

      <div className="mt-6">
        <Button
          variant="danger"
          className="w-full sm:w-auto"
          onClick={() => setConfirmDelete(true)}
        >
          <Trash2 size={16} aria-hidden="true" />
          Delete event
        </Button>
      </div>

      <div className="h-24 sm:hidden" aria-hidden="true" />

      <div className="sticky-action sm:hidden">
        {event.ready ? (
          <Button className="w-full" onClick={() => scrollToId("share-section")}>
            <QrCode size={16} aria-hidden="true" />
            Show guest QR code
          </Button>
        ) : (
          <Button
            className="w-full"
            disabled={!canPrepare}
            onClick={() => prepare.mutate()}
          >
            <Upload size={16} aria-hidden="true" />
            {compileProgress !== null ? "Preparing…" : "Prepare event"}
          </Button>
        )}
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title="Delete this event?"
        body="This removes the photos, video, tracking files, and guest QR code."
        confirmLabel="Delete event"
        busy={remove.isPending}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => remove.mutate()}
      />

      <ConfirmDialog
        open={Boolean(confirmPhoto)}
        title="Delete this photo?"
        body="Guests will no longer be able to scan this photograph. Prepare the event again after changing photos."
        confirmLabel="Delete photo"
        busy={removePhoto.isPending}
        onCancel={() => setConfirmPhoto(null)}
        onConfirm={() => {
          if (confirmPhoto) removePhoto.mutate(confirmPhoto.id);
        }}
      />
    </AdminShell>
  );
}
