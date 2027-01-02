// The event's one video. It is made before the guest taps "Start camera",
// because phones allow sound only on a video that was started by a tap.
export function createPlayer(url) {
  const player = document.createElement("video");
  player.playsInline = true;
  player.loop = true;
  player.preload = "auto";
  player.src = url;
  player.className = "event-video";
  document.body.append(player);
  return player;
}

// Must run inside a tap.
export function unlock(player) {
  player.muted = false;
  player.play().catch(() => {});
  player.pause();
}

// Starts with sound, or silently if the phone refuses sound.
export async function play(player) {
  try {
    await player.play();
  } catch (error) {
    // Losing the photo pauses the video and cancels a start still in progress.
    if (error?.name === "AbortError") return;
    if (player.muted || error?.name !== "NotAllowedError") {
      console.warn("The video did not start.", error);
      return;
    }
    player.muted = true;
    await play(player);
  }
}

export function removePlayer(player) {
  player.pause();
  player.removeAttribute("src");
  player.load();
  player.remove();
}
