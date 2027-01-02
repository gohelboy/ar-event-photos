import { Camera, Flashlight, FlashlightOff, Maximize, Play, Volume2, VolumeX, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { sendActivity } from "../api/events.js";
import { useScanner } from "../ar/useScanner.js";
import Button, { IconButton } from "../components/Button.jsx";
import CameraHelp from "./CameraHelp.jsx";
import VideoPlayer from "./VideoPlayer.jsx";

const TIPS = [
  "Point at one of these photos",
  "Move closer, until the photo fills the frame",
  "Hold steady for a second",
  "Tilt away from shiny reflections",
  "Find some more light",
];
const TIP_MS = 6000;
const ROUND = "bg-black/70 text-white active:bg-black";

// Starts with the basics and moves on while nothing has been found.
function useTip(active) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (!active) return undefined;
    setIndex(0);
    const timer = setInterval(() => setIndex((value) => value + 1), TIP_MS);
    return () => clearInterval(timer);
  }, [active]);
  return { text: TIPS[index % TIPS.length], stuck: index >= 2 };
}

async function sharePicture(blob, name) {
  const file = new File([blob], `${name}.jpg`, { type: "image/jpeg" });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (error) {
      if (error?.name === "AbortError") return;
    }
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  toast("Picture saved");
}

export default function Scanner({ event, player, onClose, onWatch }) {
  const containerRef = useRef(null);
  const cameraRef = useRef(null);
  const [fullScreen, setFullScreen] = useState(false);
  const scanner = useScanner({
    event,
    player,
    containerRef,
    cameraRef,
    onScan: () => sendActivity(event.id, "scan"),
  });
  const { phase, torch, muted } = scanner;
  const tip = useTip(phase === "scanning");
  const status = {
    starting: "Getting the camera ready",
    scanning: tip.text,
    playing: "Video playing",
    lost: "Point back at the photo",
    error: "",
  }[phase];

  const showFullScreen = (open) => {
    scanner.pause(open);
    setFullScreen(open);
    if (open) sendActivity(event.id, "watch");
  };
  const takePicture = async () => {
    try {
      await sharePicture(await scanner.capture(), event.name);
    } catch {
      toast("The picture could not be saved. Try again.");
    }
  };

  return (
    <div className="scanner">
      <video ref={cameraRef} className="scanner-camera" playsInline muted aria-hidden="true" />
      <div ref={containerRef} className="absolute inset-0" aria-hidden="true" />

      {phase === "starting" ? (
        <div className="absolute inset-0 grid place-items-center bg-enamel pb-44 text-ink wide:short:pb-24" aria-hidden="true">
          <Camera size={56} className="animate-pulse" />
        </div>
      ) : null}

      {phase === "scanning" || phase === "lost" ? (
        <div className="pointer-events-none absolute inset-0 grid place-items-center pb-44 wide:short:pb-24">
          <div className="relative aspect-4/5 w-[min(64vw,38dvh)] rounded-xs border-6 border-white">
            <span className="magnet absolute -top-4 left-1/2 -translate-x-1/2" />
          </div>
        </div>
      ) : null}

      <div className="safe-top absolute top-0 right-[max(16px,env(safe-area-inset-right))] left-[max(16px,env(safe-area-inset-left))] flex gap-3">
        <IconButton label="Close camera" className={`${ROUND} mr-auto`} onClick={onClose}>
          <X aria-hidden="true" />
        </IconButton>
        {torch.available ? (
          <IconButton label={torch.on ? "Turn light off" : "Turn light on"} className={ROUND} onClick={scanner.toggleTorch}>
            {torch.on ? <Flashlight aria-hidden="true" /> : <FlashlightOff aria-hidden="true" />}
          </IconButton>
        ) : null}
        {phase === "playing" ? (
          <IconButton label={muted ? "Turn sound on" : "Turn sound off"} className={ROUND} onClick={scanner.toggleSound}>
            {muted ? <VolumeX aria-hidden="true" /> : <Volume2 aria-hidden="true" />}
          </IconButton>
        ) : null}
      </div>

      {phase === "playing" ? (
        <div className="safe-bottom absolute inset-x-0 bottom-0 grid justify-items-center gap-4">
          <p className="sr-only" role="status">{status}</p>
          {muted ? (
            <Button onClick={scanner.toggleSound}>
              <VolumeX aria-hidden="true" /> Tap for sound
            </Button>
          ) : null}
          <div className="flex items-center gap-5 pl-17">
            <button
              type="button"
              aria-label="Take a picture"
              title="Take a picture"
              onClick={takePicture}
              className="grid size-19 place-items-center rounded-full border-5 border-white bg-accent text-on-accent active:bg-accent-deep"
            >
              <Camera size={30} aria-hidden="true" />
            </button>
            <IconButton label="Watch full screen" className={ROUND} onClick={() => showFullScreen(true)}>
              <Maximize aria-hidden="true" />
            </IconButton>
          </div>
        </div>
      ) : phase === "error" ? (
        <CameraHelp problem={scanner.problem} onRetry={scanner.retry} onWatch={onWatch} />
      ) : (
        <div className="safe-bottom absolute inset-x-0 bottom-0 bg-enamel px-5 pt-4 text-ink">
          <div className="mx-auto flex max-w-md items-center gap-4">
            <span className="flex shrink-0 pl-1" aria-hidden="true">
              {event.photos.slice(0, 3).map((photo, index) => (
                <img
                  key={photo.id}
                  src={photo.thumb}
                  alt=""
                  className="print -mr-5 h-16 w-13 border-3 object-cover last:mr-0"
                  style={{ rotate: `${index * 6 - 5}deg` }}
                />
              ))}
            </span>
            <p role="status" className="text-lg leading-snug font-bold text-balance">{status}</p>
          </div>
          {phase === "lost" ? (
            <Button className="mt-4 flex w-full" onClick={() => showFullScreen(true)}>
              <Play aria-hidden="true" /> Keep watching here
            </Button>
          ) : tip.stuck ? (
            <Button variant="secondary" className="mt-4 flex w-full" onClick={onWatch}>
              Watch without a photo
            </Button>
          ) : null}
        </div>
      )}

      {fullScreen ? <VideoPlayer player={player} onClose={() => showFullScreen(false)} /> : null}
    </div>
  );
}
