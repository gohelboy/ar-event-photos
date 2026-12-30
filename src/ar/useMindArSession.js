import { useCallback, useEffect, useRef, useState } from "react";
import { MindARThree } from "mind-ar/dist/mindar-image-three.prod.js";
import { installTrackingCamera } from "./camera.js";
import {
  createOverlayVideo,
  createVideoPlane,
  getCameraSupportError,
  waitForVideo,
} from "./overlay.js";
import { releaseSessionVideo, takePreloadedVideo } from "./preload.js";

export default function useMindArSession({
  containerRef,
  photos,
  mindUrl,
  videoUrl,
}) {
  const [status, setStatus] = useState("loading-media");
  const [error, setError] = useState("");

  const sessionRef = useRef(null);
  const trackingRef = useRef(false);
  const foundOnceRef = useRef(false);

  const stopSession = useCallback(() => {
    const session = sessionRef.current;
    sessionRef.current = null;
    trackingRef.current = false;
    if (session) {
      session.cancelled = true;
      cleanupSession(session);
    }
  }, []);

  const startSession = useCallback(async () => {
    const container = containerRef.current;
    if (!container || !photos?.length || !mindUrl || !videoUrl) {
      setStatus("error");
      setError("Photographs, tracking data, and video are all required.");
      return;
    }

    const supportError = getCameraSupportError();
    if (supportError) {
      setStatus("error");
      setError(supportError);
      return;
    }

    stopSession();

    const session = { cancelled: false, videoUrl };
    sessionRef.current = session;
    trackingRef.current = false;
    foundOnceRef.current = false;
    setError("");
    setStatus("loading-media");

    try {
      let overlayVideo = takePreloadedVideo(videoUrl);
      session.ownsVideo = !overlayVideo;
      if (!overlayVideo) {
        overlayVideo = createOverlayVideo(videoUrl);
      } else {
        overlayVideo.loop = true;
        overlayVideo.muted = false;
        overlayVideo.removeAttribute("muted");
      }
      session.overlayVideo = overlayVideo;
      await waitForVideo(overlayVideo);
      if (session.cancelled) {
        cleanupSession(session);
        return;
      }

      setStatus("loading-tracking");
      const mindarThree = new MindARThree({
        container,
        imageTargetSrc: mindUrl,
        uiLoading: "no",
        uiScanning: "no",
        uiError: "no",
        maxTrack: 1,
        filterMinCF: 0.0001,
        filterBeta: 0.001,
        warmupTolerance: 3,
        missTolerance: 8,
      });
      session.mindarThree = mindarThree;
      session.container = container;

      const planes = photos.map((photo) =>
        createVideoPlane(photo, overlayVideo),
      );
      session.planes = planes;
      let activeTargets = 0;

      const playVideo = async () => {
        if (session.cancelled || !trackingRef.current) return;
        try {
          overlayVideo.muted = false;
          overlayVideo.removeAttribute("muted");
          await overlayVideo.play();
        } catch {
          overlayVideo.muted = true;
          overlayVideo.setAttribute("muted", "");
          try {
            await overlayVideo.play();
          } catch {
            if (!session.cancelled) {
              setStatus("detected");
              setError("Video playback was rejected by the browser.");
            }
            return;
          }
        }

        if (!session.cancelled && trackingRef.current) {
          setStatus("playing");
          setError("");
        }
      };

      photos.forEach((_, index) => {
        const anchor = mindarThree.addAnchor(index);
        anchor.group.add(planes[index].mesh);

        anchor.onTargetFound = () => {
          if (session.cancelled) return;
          activeTargets += 1;
          foundOnceRef.current = true;
          trackingRef.current = true;
          setStatus("detected");
          playVideo();
        };

        anchor.onTargetLost = () => {
          if (session.cancelled) return;
          activeTargets = Math.max(0, activeTargets - 1);
          if (activeTargets > 0) return;
          trackingRef.current = false;
          overlayVideo.pause();
          setStatus(foundOnceRef.current ? "lost" : "searching");
        };
      });

      setStatus("starting-camera");
      await startMindAR(mindarThree, session);
      if (session.cancelled) {
        cleanupSession(session);
        return;
      }

      const { renderer, scene, camera } = mindarThree;
      renderer.setAnimationLoop(() => {
        if (!session.cancelled) renderer.render(scene, camera);
      });

      setStatus((current) =>
        current === "detected" || current === "playing" || current === "lost"
          ? current
          : "searching",
      );
    } catch (startError) {
      if (session.cancelled) {
        cleanupSession(session);
        return;
      }

      cleanupSession(session);
      if (sessionRef.current === session) sessionRef.current = null;
      setStatus("error");
      setError(
        startError?.name
          ? describeCameraError(startError)
          : startError?.message || "Tracking initialisation failed.",
      );
    }
  }, [containerRef, mindUrl, photos, stopSession, videoUrl]);

  useEffect(() => {
    startSession();
    return stopSession;
  }, [startSession, stopSession]);

  return { status, error };
}

async function startMindAR(mindarThree, session) {
  const mediaDevices = navigator.mediaDevices;
  const restoreCamera = installTrackingCamera();
  const trackingGetUserMedia = mediaDevices.getUserMedia.bind(mediaDevices);
  let cameraError = null;

  mediaDevices.getUserMedia = async (constraints) => {
    try {
      return await trackingGetUserMedia(constraints);
    } catch (error) {
      cameraError = error;
      throw error;
    }
  };

  let timeoutId;
  const timeout = new Promise((_, reject) => {
    timeoutId = window.setTimeout(() => {
      reject(
        new Error(
          "Tracking initialisation timed out. Check the tracking file and camera access.",
        ),
      );
    }, 25000);
  });

  try {
    await Promise.race([mindarThree.start(), timeout]);
    if (session.cancelled) throw new Error("AR session was cancelled.");
  } catch (error) {
    throw cameraError || error;
  } finally {
    window.clearTimeout(timeoutId);
    restoreCamera();
  }
}

function cleanupSession(session) {
  const { mindarThree, overlayVideo, planes, container } = session;

  mindarThree?.renderer?.setAnimationLoop(null);

  if (overlayVideo) {
    overlayVideo.pause();
    if (session.ownsVideo) {
      overlayVideo.removeAttribute("src");
      overlayVideo.load();
      overlayVideo.remove();
    } else {
      releaseSessionVideo(overlayVideo, session.videoUrl);
    }
  }

  if (mindarThree) {
    mindarThree.resize = () => {};
    mindarThree.video?.srcObject
      ?.getTracks?.()
      .forEach((track) => track.stop());

    try {
      if (mindarThree.video?.srcObject) {
        mindarThree.stop();
      } else {
        mindarThree.controller?.stopProcessVideo?.();
        mindarThree.video?.remove();
      }
    } catch {
      mindarThree.video?.remove();
    }

    mindarThree.renderer?.dispose();
  }

  planes?.forEach((plane) => {
    plane.mesh.parent?.remove(plane.mesh);
    plane.geometry.dispose();
    plane.material.dispose();
    plane.texture.dispose();
  });

  container?.querySelectorAll("canvas, video").forEach((element) => {
    element.srcObject?.getTracks?.().forEach((track) => track.stop());
    element.remove();
  });
}

function describeCameraError(error) {
  const name = error?.name || "";
  if (name === "NotAllowedError" || name === "PermissionDeniedError") {
    return "Camera permission was denied. Allow camera access and try again.";
  }
  if (name === "NotFoundError" || name === "DevicesNotFoundError") {
    return "No camera was found on this device.";
  }
  if (name === "NotReadableError" || name === "TrackStartError") {
    return "The camera is unavailable. Close other apps using it and try again.";
  }
  if (name === "OverconstrainedError")
    return "The rear camera could not be opened.";
  return error?.message || "The camera could not be started.";
}
