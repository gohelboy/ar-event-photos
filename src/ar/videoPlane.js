import * as THREE from "three";

const FADE_MS = 220;
// Slightly larger than the photo, so its edge never shows around the video.
const BLEED = 1.015;

// The video laid over a photo. One unit wide, centred on the photo.
export class VideoPlane {
  constructor(player) {
    this.player = player;
    this.texture = new THREE.VideoTexture(player);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.generateMipmaps = false;
    this.material = new THREE.MeshBasicMaterial({
      map: this.texture,
      toneMapped: false,
      transparent: true,
      opacity: 0,
      depthTest: false,
    });
    this.geometry = new THREE.PlaneGeometry(BLEED, BLEED);
    this.mesh = new THREE.Mesh(this.geometry, this.material);
  }

  // Takes the shape of the photo that was just found.
  show(photo) {
    this.aspect = photo.width / photo.height;
    this.mesh.scale.y = 1 / this.aspect;
    this.startedAt = 0;
    this.material.opacity = 0;
  }

  // Fades in only once there is a picture, so a slow network never shows black.
  update(now) {
    if (this.player.readyState < 2) return;
    if (!this.startedAt) {
      this.startedAt = now;
      this.cover();
    }
    this.material.opacity = Math.min(1, (now - this.startedAt) / FADE_MS);
  }

  // Fills the photo without stretching the video.
  cover() {
    const video = this.player.videoWidth / this.player.videoHeight;
    const x = Math.min(1, this.aspect / video);
    const y = Math.min(1, video / this.aspect);
    this.texture.repeat.set(x, y);
    this.texture.offset.set((1 - x) / 2, (1 - y) / 2);
  }

  dispose() {
    this.texture.dispose();
    this.material.dispose();
    this.geometry.dispose();
  }
}
