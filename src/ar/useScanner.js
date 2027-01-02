import { useEffect, useRef, useState } from "react";
import { closeCamera, hasTorch, openCamera, setTorch } from "./camera.js";
import { play } from "./player.js";

const files = new Map();
function loadTargets(url) {
  if (!files.has(url)) {
    const job = fetch(url).then((response) => {
      if (!response.ok) throw new Error("Could not load the photos for this event.");
      return response.arrayBuffer();
    });
    job.catch(() => files.delete(url));
    files.set(url, job);
  }
  return files.get(url);
}

// Fetches everything the camera needs while the guest reads the page.
export const preloadScanner = (event) =>
  Promise.all([import("./photoTracker.js"), import("./videoPlane.js"), loadTargets(event.targetsUrl)]);

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

// Resolves once the camera picture is really on the screen.
async function firstPicture(video) {
  if (video.requestVideoFrameCallback) {
    await Promise.race([new Promise((resolve) => video.requestVideoFrameCallback(resolve)), wait(1000)]);
  }
  await nextFrame();
  await nextFrame();
}

// phase: starting, scanning, playing, lost, error
export function useScanner({ event, player, containerRef, cameraRef, onScan }) {
  const [phase, setPhase] = useState("starting");
  const [problem, setProblem] = useState("");
  const [muted, setMuted] = useState(false);
  const [torch, setTorchState] = useState({ available: false, on: false });
  const [attempt, setAttempt] = useState(0);
  const session = useRef(null);
  const onScanRef = useRef(onScan);
  onScanRef.current = onScan;

  useEffect(() => {
    const current = { stopped: false, stream: null, tracker: null, plane: null, photo: null };
    session.current = current;
    setPhase("starting");

    const start = async () => {
      // The loading screen stays up until all of this is done.
      const loading = preloadScanner(event);
      loading.catch(() => {});
      await attachCamera();
      if (current.stopped) return;
      const [{ PhotoTracker }, { VideoPlane }, targets] = await loading;
      if (current.stopped) return;

      const plane = new VideoPlane(player);
      const tracker = new PhotoTracker({
        container: containerRef.current,
        video: cameraRef.current,
        // The tracking file lists the photos in the same order as the event.
        onFound: (index) => {
          const photo = event.photos[index];
          plane.show(photo);
          setPhase("playing");
          navigator.vibrate?.(18);
          play(player).then(() => setMuted(player.muted));
          if (current.photo !== photo) onScanRef.current();
          current.photo = photo;
        },
        onLost: () => {
          player.pause();
          setPhase("lost");
        },
        onFrame: () => tracker.active >= 0 && plane.update(performance.now()),
        onError: fail,
      });
      Object.assign(current, { tracker, plane });
      tracker.group.add(plane.mesh);
      await tracker.start(targets);
      await firstPicture(cameraRef.current);
      // A photo may already have been found behind the loading screen.
      if (!current.stopped) setPhase((now) => (now === "starting" ? "scanning" : now));
    };

    const attachCamera = async () => {
      const stream = await openCamera();
      if (current.stopped) return closeCamera(stream);
      closeCamera(current.stream);
      current.stream = stream;
      cameraRef.current.srcObject = stream;
      await cameraRef.current.play();
      setTorchState({ available: hasTorch(stream), on: false });
    };

    const release = () => {
      current.stopped = true;
      current.tracker?.stop();
      current.plane?.dispose();
      closeCamera(current.stream);
      player.pause();
    };
    const fail = (error) => {
      if (current.stopped) return;
      console.error(error);
      release();
      setProblem(error?.reason || "failed");
      setPhase("error");
    };

    // Phones stop the camera when the browser goes to the background.
    const onVisibility = () => {
      if (current.stopped || !current.stream) return;
      if (document.hidden) {
        player.pause();
        return;
      }
      if (current.stream.getVideoTracks()[0]?.readyState === "ended") attachCamera().catch(fail);
      else cameraRef.current?.play().catch(() => {});
      if (current.tracker?.active >= 0) play(player);
    };
    document.addEventListener("visibilitychange", onVisibility);

    // Keeps the screen on while scanning.
    let wakeLock;
    navigator.wakeLock?.request("screen").then((lock) => {
      wakeLock = lock;
      if (current.stopped) lock.release();
    }, () => {});

    start().catch(fail);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      wakeLock?.release().catch(() => {});
      if (!current.stopped) release();
    };
  }, [attempt, cameraRef, containerRef, event, player]);

  return {
    phase,
    problem,
    muted,
    torch,
    toggleSound() {
      player.muted = !player.muted;
      setMuted(player.muted);
      // Turning sound on can stop the video on iPhone unless it is started again.
      if (session.current.tracker?.active >= 0) play(player).then(() => setMuted(player.muted));
    },
    async toggleTorch() {
      const on = !torch.on;
      const available = await setTorch(session.current.stream, on).then(() => true, () => false);
      setTorchState({ available, on: available && on });
    },
    pause: (paused) => session.current.tracker?.setPaused(paused),
    capture: () => session.current.tracker.snapshot(),
    retry: () => setAttempt((value) => value + 1),
  };
}
