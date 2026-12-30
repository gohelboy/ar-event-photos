import { useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { installTrackingCamera } from "./camera.js";
import { loadEighthWallEngine } from "./eighthWallEngine.js";
import {
  createOverlayVideo,
  createVideoPlane,
  getCameraSupportError,
  waitForVideo,
} from "./overlay.js";
import { releaseSessionVideo, takePreloadedVideo } from "./preload.js";

export default function useEighthWallSession({
  containerRef,
  photos,
  targetUrls,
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
    if (!container || !photos?.length || !targetUrls?.length || !videoUrl) {
      setStatus("error");
      setError("Photographs, 8th Wall targets, and video are all required.");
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
      window.THREE = THREE;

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
      const XR8 = await loadEighthWallEngine();
      const imageTargetData = await Promise.all(
        targetUrls.map(async (url) => {
          const response = await fetch(url, { cache: "no-store" });
          if (!response.ok)
            throw new Error(
              "8th Wall tracking files are missing. Prepare the event again.",
            );
          return response.json();
        }),
      );
      if (session.cancelled) {
        cleanupSession(session);
        return;
      }

      const canvas = document.createElement("canvas");
      canvas.id = "eighthwall-camera";
      container.appendChild(canvas);
      fillCameraCanvas(canvas, container);
      session.canvas = canvas;
      session.container = container;
      session.XR8 = XR8;
      session.fillCanvas = () => fillCameraCanvas(canvas, container);
      window.addEventListener("resize", session.fillCanvas);
      window.addEventListener("orientationchange", session.fillCanvas);

      const planes = new Map();
      photos.forEach((photo) => {
        const plane = createVideoPlane(photo, overlayVideo);
        plane.mesh.visible = false;
        planes.set(photo.id, plane);
      });
      session.planes = [...planes.values()];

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

      const showTarget = ({ detail }) => {
        if (session.cancelled) return;
        const plane = planes.get(detail.name);
        if (!plane) return;
        plane.mesh.position.copy(detail.position);
        plane.mesh.quaternion.copy(detail.rotation);
        plane.mesh.scale.set(detail.scale, detail.scale, detail.scale);
        if (
          detail.scaledWidth &&
          detail.scaledHeight &&
          (plane.scaledWidth !== detail.scaledWidth ||
            plane.scaledHeight !== detail.scaledHeight)
        ) {
          plane.mesh.geometry.dispose();
          plane.geometry = new THREE.PlaneGeometry(
            detail.scaledWidth,
            detail.scaledHeight,
          );
          plane.mesh.geometry = plane.geometry;
          plane.scaledWidth = detail.scaledWidth;
          plane.scaledHeight = detail.scaledHeight;
        }
        plane.mesh.visible = true;
        foundOnceRef.current = true;
        trackingRef.current = true;
        setStatus("detected");
        playVideo();
      };

      const hideTarget = ({ detail }) => {
        if (session.cancelled) return;
        const plane = planes.get(detail.name);
        if (plane) plane.mesh.visible = false;
        const stillVisible = [...planes.values()].some(
          (item) => item.mesh.visible,
        );
        if (stillVisible) return;
        trackingRef.current = false;
        overlayVideo.pause();
        setStatus(foundOnceRef.current ? "lost" : "searching");
      };

      XR8.XrController.configure({
        disableWorldTracking: true,
        imageTargetData,
      });

      session.restoreCamera = installTrackingCamera();

      XR8.addCameraPipelineModules([
        XR8.GlTextureRenderer.pipelineModule(),
        {
          name: "full-window-canvas",
          onAttach: session.fillCanvas,
          onStart: session.fillCanvas,
          onVideoSizeChange: session.fillCanvas,
          onCanvasSizeChange: session.fillCanvas,
          onDeviceOrientationChange: session.fillCanvas,
        },
        XR8.Threejs.pipelineModule(),
        XR8.XrController.pipelineModule(),
        {
          name: "photo-magnet",
          onStart: () => {
            const { scene, camera } = XR8.Threejs.xrScene();
            planes.forEach((plane) => scene.add(plane.mesh));
            XR8.XrController.updateCameraProjectionMatrix({
              origin: camera.position,
              facing: camera.quaternion,
            });
          },
          listeners: [
            {
              event: "reality.imagescanning",
              process: () => setStatus("searching"),
            },
            { event: "reality.imagefound", process: showTarget },
            { event: "reality.imageupdated", process: showTarget },
            { event: "reality.imagelost", process: hideTarget },
          ],
        },
      ]);

      setStatus("starting-camera");
      XR8.run({
        canvas,
        allowedDevices: XR8.XrConfig.device().ANY,
        cameraConfig: { direction: XR8.XrConfig.camera().BACK },
        glContextConfig: { alpha: false, preserveDrawingBuffer: false },
        sessionConfiguration: { disableXrTablet: true },
      });
      window.setTimeout(() => session.restoreCamera?.(), 8000);

      if (session.cancelled) {
        cleanupSession(session);
        return;
      }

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
      setError(startError?.message || "8th Wall tracking failed to start.");
    }
  }, [containerRef, photos, stopSession, targetUrls, videoUrl]);

  useEffect(() => {
    startSession();
    return stopSession;
  }, [startSession, stopSession]);

  return { status, error };
}

function fillCameraCanvas(canvas, container) {
  const width = Math.max(1, container?.clientWidth || window.innerWidth);
  const height = Math.max(1, container?.clientHeight || window.innerHeight);
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.style.position = "absolute";
  canvas.style.left = "0";
  canvas.style.top = "0";
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  const bufferWidth = Math.round(width * pixelRatio);
  const bufferHeight = Math.round(height * pixelRatio);
  if (canvas.width !== bufferWidth) canvas.width = bufferWidth;
  if (canvas.height !== bufferHeight) canvas.height = bufferHeight;
}

function cleanupSession(session) {
  const { XR8, overlayVideo, planes, container, canvas } = session;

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

  if (session.fillCanvas) {
    window.removeEventListener("resize", session.fillCanvas);
    window.removeEventListener("orientationchange", session.fillCanvas);
  }
  session.restoreCamera?.();

  try {
    XR8?.stop?.();
    XR8?.clearCameraPipelineModules?.();
  } catch {
    // Engine cleanup is best-effort when the session is already closed.
  }

  planes?.forEach((plane) => {
    plane.mesh.parent?.remove(plane.mesh);
    plane.geometry.dispose();
    plane.material.dispose();
    plane.texture.dispose();
  });

  canvas?.remove();
  container?.querySelectorAll("canvas, video").forEach((element) => {
    element.srcObject?.getTracks?.().forEach((track) => track.stop());
    element.remove();
  });
}
