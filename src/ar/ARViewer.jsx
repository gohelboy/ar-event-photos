import { useRef } from "react";
import CreditFooter from "../CreditFooter.jsx";
import useARSession from "./useARSession.js";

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

export default function ARViewer({ photos, mindUrl, videoUrl }) {
  const containerRef = useRef(null);
  const { status, error } = useARSession({
    containerRef,
    photos,
    mindUrl,
    videoUrl,
  });

  return (
    <section className="ar-screen">
      <div ref={containerRef} className="ar-container" />
      <div className="ar-overlay">
        {STATUS_LABELS[status] ? (
          <p className={`status status-${status}`}>{STATUS_LABELS[status]}</p>
        ) : null}
        {error ? <p className="ar-error">{error}</p> : null}
        <CreditFooter overlay />
      </div>
    </section>
  );
}
