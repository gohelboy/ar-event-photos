import { useEffect, useMemo, useRef, useState } from "react";
import CreditFooter from "../CreditFooter.jsx";
import {
  createEvent,
  deleteEvent,
  getEvent,
  getHostInfo,
  guestPath,
  guestUrl,
  listEvents,
  uploadMind,
  uploadPhoto,
  uploadVideo,
} from "../lib/api.js";
import { compilePhotos } from "../lib/compile.js";
import {
  loadImageSize,
  loadVideoSize,
  validatePhotoFile,
  validateVideoFile,
} from "../lib/files.js";
import { go } from "../lib/route.js";

export default function AdminApp({ eventId, onLogout }) {
  return eventId ? (
    <EventEditor eventId={eventId} onLogout={onLogout} />
  ) : (
    <EventList onLogout={onLogout} />
  );
}

function EventList({ onLogout }) {
  const [events, setEvents] = useState([]);
  const [localAdmin, setLocalAdmin] = useState(true);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    listEvents()
      .then((data) => {
        setEvents(Array.isArray(data.events) ? data.events : []);
        setLocalAdmin(data.local !== false);
      })
      .catch((loadError) => setError(loadError.message))
      .finally(() => setLoading(false));
  }, []);

  const onCreate = async (event) => {
    event.preventDefault();
    if (!name.trim() || saving) return;
    setSaving(true);
    try {
      const created = await createEvent(name);
      go(`/admin/${created.id}`);
    } catch (createError) {
      setError(createError.message);
      setSaving(false);
    }
  };

  return (
    <main className="page">
      <header className="topbar">
        <div className="topbar-row">
          <div>
            <p className="eyebrow">Admin</p>
            <h1>Events</h1>
          </div>
          <button type="button" className="text-button" onClick={onLogout}>
            Sign out
          </button>
        </div>
      </header>
      <p className="lede">
        {localAdmin
          ? "Create an event, add its photos and one video, then share the QR code with guests."
          : "This deploy serves prepared events. Create and upload on the local app, then deploy again."}
      </p>

      {localAdmin ? (
        <form className="create-form" onSubmit={onCreate}>
          <label>
            <span>Event name</span>
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Wedding reception"
              maxLength={80}
            />
          </label>
          <button
            type="submit"
            className="primary-button"
            disabled={!name.trim() || saving}
          >
            {saving ? "Creating…" : "Create event"}
          </button>
        </form>
      ) : null}

      {error ? <p className="form-error">{error}</p> : null}
      {loading ? <p className="muted">Loading events…</p> : null}

      {!loading && !events.length ? (
        <section className="empty-card">
          <strong>No events yet</strong>
          <p>
            {localAdmin
              ? "Create the first event to upload photos and generate a QR code."
              : "Prepare an event on the local app, then deploy again."}
          </p>
        </section>
      ) : null}

      <section className="event-list">
        {events.map((item) => (
          <button
            key={item.id}
            type="button"
            className="event-card"
            onClick={() => go(`/admin/${item.id}`)}
          >
            <div>
              <strong>{item.name}</strong>
              <span>
                {(item.photos || []).length} photo
                {(item.photos || []).length === 1 ? "" : "s"}
                {item.video ? " · video added" : " · no video"}
              </span>
            </div>
            <span className={`status-pill ${item.ready ? "is-ready" : ""}`}>
              {item.ready ? "Ready" : "Setup"}
            </span>
          </button>
        ))}
      </section>
      <CreditFooter />
    </main>
  );
}

function EventEditor({ eventId, onLogout }) {
  const [event, setEvent] = useState(null);
  const [localAdmin, setLocalAdmin] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [compileProgress, setCompileProgress] = useState(null);
  const [lanUrls, setLanUrls] = useState([]);
  const [qrImage, setQrImage] = useState("");
  const [copied, setCopied] = useState(false);
  const shareFieldRef = useRef(null);

  const shareUrl = useMemo(
    () => (event ? guestUrl(event.id, lanUrls) : ""),
    [event, lanUrls],
  );

  useEffect(() => {
    let cancelled = false;
    Promise.all([getEvent(eventId), getHostInfo()])
      .then(([loaded, host]) => {
        if (cancelled) return;
        setEvent({
          ...loaded,
          photos: Array.isArray(loaded.photos) ? loaded.photos : [],
        });
        setLanUrls(host.urls || []);
        setLocalAdmin(host.local !== false);
      })
      .catch((loadError) => {
        if (!cancelled) setError(loadError.message);
      });
    return () => {
      cancelled = true;
    };
  }, [eventId]);

  useEffect(() => {
    if (!event?.ready || !shareUrl) {
      setQrImage("");
      return;
    }

    let cancelled = false;
    import("qrcode")
      .then(({ default: QRCode }) =>
        QRCode.toDataURL(shareUrl, {
          margin: 1,
          width: 320,
          color: { dark: "#1a1512", light: "#f6f0e8" },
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

  const addPhotos = async (changeEvent) => {
    const files = [...(changeEvent.target.files || [])];
    changeEvent.target.value = "";
    if (!files.length || busy) return;

    setBusy("photos");
    let nextError = "";
    let latest = event;
    for (const file of files) {
      const fileError = validatePhotoFile(file);
      if (fileError) {
        nextError = fileError;
        continue;
      }
      try {
        const size = await loadImageSize(file);
        latest = await uploadPhoto(eventId, file, size);
      } catch (uploadError) {
        nextError = uploadError.message;
      }
    }
    setEvent(latest);
    setError(nextError);
    setBusy("");
  };

  const addVideo = async (changeEvent) => {
    const file = changeEvent.target.files?.[0];
    changeEvent.target.value = "";
    const fileError = validateVideoFile(file);
    if (fileError) {
      setError(fileError);
      return;
    }

    setBusy("video");
    try {
      const size = await loadVideoSize(file);
      setEvent(await uploadVideo(eventId, file, size));
      setError("");
    } catch (uploadError) {
      setError(uploadError.message);
    } finally {
      setBusy("");
    }
  };

  const prepareEvent = async () => {
    if (
      !event?.photos.length ||
      !event.video ||
      event.ready ||
      compileProgress !== null
    )
      return;
    try {
      setCompileProgress(0);
      const mindBlob = await compilePhotos(
        event.photos.map((photo) => photo.url),
        setCompileProgress,
      );
      setEvent(await uploadMind(eventId, mindBlob));
      setError("");
    } catch (compileError) {
      setError(
        compileError.message || "Could not compile the event photographs.",
      );
    } finally {
      setCompileProgress(null);
    }
  };

  const removeEvent = async () => {
    if (!window.confirm("Delete this event and its files?")) return;
    try {
      await deleteEvent(eventId);
      go("/");
    } catch (deleteError) {
      setError(deleteError.message);
    }
  };

  const copyShareUrl = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setError("");
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      shareFieldRef.current?.focus();
      shareFieldRef.current?.select();
      setError("Select the link and copy it.");
    }
  };

  if (!event && !error) {
    return (
      <main className="page editor-page">
        <p className="muted">Loading event…</p>
        <CreditFooter />
      </main>
    );
  }

  if (!event) {
    return (
      <main className="page editor-page">
        <p className="form-error">{error}</p>
        <button type="button" className="ghost-button" onClick={() => go("/")}>
          Back to events
        </button>
        <CreditFooter />
      </main>
    );
  }

  const canPrepare = Boolean(
    event.photos.length &&
    event.video &&
    !event.ready &&
    compileProgress === null &&
    !busy,
  );
  const prepareHint = !event.photos.length
    ? "Add at least one photo to continue."
    : !event.video
      ? "Add the event video to continue."
      : event.ready
        ? "Guests can scan the QR code below."
        : "Prepare tracking so any event photo can play the video.";

  return (
    <main className={`page editor-page${event.ready ? " is-ready" : ""}`}>
      <header className="topbar">
        <div className="topbar-row">
          <button type="button" className="text-button" onClick={() => go("/")}>
            Events
          </button>
          <button type="button" className="text-button" onClick={onLogout}>
            Sign out
          </button>
        </div>
        <div className="editor-heading">
          <div>
            <p className="eyebrow">Event</p>
            <h1>{event.name}</h1>
          </div>
          <span className={`status-pill ${event.ready ? "is-ready" : ""}`}>
            {event.ready ? "Ready to share" : "Setup needed"}
          </span>
        </div>
      </header>

      <ol className="setup-steps">
        <li className={event.photos.length ? "is-done" : ""}>1. Photos</li>
        <li className={event.video ? "is-done" : ""}>2. Video</li>
        <li className={event.ready ? "is-done" : ""}>3. Share</li>
      </ol>

      <section className="setup-grid">
        <article className="panel">
          <div className="panel-head">
            <div>
              <h2>Photos</h2>
              <p>Guests can scan any photo from this event.</p>
            </div>
            <span>{event.photos.length}</span>
          </div>

          {event.photos.length ? (
            <div
              className={`photo-grid compact-grid${event.photos.length === 1 ? " single-photo" : ""}`}
            >
              {event.photos.map((photo) => (
                <article key={photo.id} className="photo-card">
                  <img
                    src={photo.url}
                    alt={photo.name}
                    loading="lazy"
                    decoding="async"
                  />
                  <strong>{photo.name}</strong>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-drop">JPG, PNG, or WebP</div>
          )}

          {localAdmin ? (
            <label className="file-button">
              {event.photos.length ? "Add more photos" : "Add photos"}
              <input
                type="file"
                accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                multiple
                disabled={Boolean(busy)}
                onChange={addPhotos}
              />
            </label>
          ) : null}
        </article>

        <article className="panel">
          <div className="panel-head">
            <div>
              <h2>Video</h2>
              <p>One video plays for every photo in this event.</p>
            </div>
          </div>

          {event.video ? (
            <div className="video-preview">
              <video
                src={event.video.url}
                muted
                playsInline
                preload="metadata"
                controls
              />
              <strong>{event.video.name}</strong>
              <small>
                {event.video.width} × {event.video.height}
              </small>
            </div>
          ) : (
            <div className="empty-drop">MP4 or WebM</div>
          )}

          {localAdmin ? (
            <label className="file-button">
              {event.video ? "Replace video" : "Add video"}
              <input
                type="file"
                accept=".mp4,.webm,video/mp4,video/webm"
                disabled={Boolean(busy)}
                onChange={addVideo}
              />
            </label>
          ) : null}
        </article>
      </section>

      {error ? <p className="form-error">{error}</p> : null}
      {busy ? <p className="compile-status">Uploading {busy}…</p> : null}
      {compileProgress !== null ? (
        <p className="compile-status" aria-live="polite">
          Preparing photos… {Math.round(compileProgress)}%
        </p>
      ) : null}

      <section className={`prepare-bar${event.ready ? " is-ready" : ""}`}>
        <p>
          {localAdmin
            ? prepareHint
            : event.ready
              ? "Guests can scan the QR code below."
              : "Prepare this event on the local app, then deploy."}
        </p>
        {localAdmin && !(event.ready && compileProgress === null) ? (
          <button
            type="button"
            className="primary-button"
            disabled={!canPrepare}
            onClick={prepareEvent}
          >
            {compileProgress !== null ? "Preparing…" : "Prepare event"}
          </button>
        ) : null}
      </section>

      {event.ready ? (
        <section className="qr-card share-card">
          <div>
            <h2>Guest QR code</h2>
            <p>
              Attendees scan this, open the camera, and point it at any event
              photo.
            </p>
            <textarea
              ref={shareFieldRef}
              className="share-url"
              value={shareUrl}
              readOnly
              rows={2}
              onFocus={(focusEvent) => focusEvent.currentTarget.select()}
            />
            <div className="qr-actions">
              <a className="ghost-button" href={guestPath(event.id)}>
                Open guest page
              </a>
              <button
                type="button"
                className="ghost-button"
                onClick={copyShareUrl}
              >
                {copied ? "Copied" : "Copy link"}
              </button>
            </div>
            {!window.isSecureContext || shareUrl.startsWith("http://") ? (
              <p className="form-error">
                Phone camera needs the HTTPS URL. Start the app with npm run
                dev:https.
              </p>
            ) : null}
          </div>
          {qrImage ? (
            <img src={qrImage} alt={`QR code for ${event.name}`} />
          ) : (
            <p className="muted">Generating QR code…</p>
          )}
        </section>
      ) : null}

      {localAdmin ? (
        <button type="button" className="danger-button" onClick={removeEvent}>
          Delete event
        </button>
      ) : null}
      <CreditFooter />
    </main>
  );
}
