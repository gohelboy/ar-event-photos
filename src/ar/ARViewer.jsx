import { useRef } from "react";
import { X } from "lucide-react";
import CreditFooter from "../components/CreditFooter.jsx";
import useMindArSession from "./useMindArSession.js";
import useEighthWallSession from "./useEighthWallSession.js";

const STATUS_LABELS = {
  "loading-media": "Loading video",
  "loading-tracking": "Loading tracking",
  "starting-camera": "Starting camera",
  searching: "Point at a photo",
  detected: "Photo found",
  playing: "Playing video",
  lost: "Photo lost",
  error: "Camera error",
};

function MindArScreen({ photos, mindUrl, videoUrl }) {
  const containerRef = useRef(null);
  const { status, error } = useMindArSession({
    containerRef,
    photos,
    mindUrl,
    videoUrl,
  });
  return <ArScreen containerRef={containerRef} status={status} error={error} />;
}

function EighthWallScreen({ photos, targetUrls, videoUrl }) {
  const containerRef = useRef(null);
  const { status, error } = useEighthWallSession({
    containerRef,
    photos,
    targetUrls,
    videoUrl,
  });
  return <ArScreen containerRef={containerRef} status={status} error={error} />;
}

function ArScreen({ containerRef, status, error }) {
  return (
    <section className="ar-screen">
      <div ref={containerRef} className="ar-container" />
      <div className="ar-overlay">
        <button
          type="button"
          className="ar-close"
          onClick={() => window.history.back()}
        >
          <X size={18} aria-hidden="true" />
          Close
        </button>
        {STATUS_LABELS[status] ? (
          <p className={`ar-status status-${status}`} aria-live="polite">
            {STATUS_LABELS[status]}
          </p>
        ) : null}
        {error ? (
          <p className="ar-error" aria-live="polite">
            {error}
          </p>
        ) : null}
        <CreditFooter overlay />
      </div>
    </section>
  );
}

export default function ARViewer({
  engine,
  photos,
  mindUrl,
  targetUrls,
  videoUrl,
}) {
  if (engine === "eighthwall") {
    return (
      <EighthWallScreen
        photos={photos}
        targetUrls={targetUrls}
        videoUrl={videoUrl}
      />
    );
  }
  return <MindArScreen photos={photos} mindUrl={mindUrl} videoUrl={videoUrl} />;
}
