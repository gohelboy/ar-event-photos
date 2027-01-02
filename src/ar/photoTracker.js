import * as THREE from "three";
import { Controller } from "mind-ar/dist/mindar-image.prod.js";
import { PoseSmoother } from "./poseSmoother.js";

// MindAR's own player draws live video under a position measured from an older
// frame, so the overlay trails behind the photo when the phone moves. This loop
// uses MindAR only to find and follow photos, and always draws the exact frame
// that was measured. Overlay and photo therefore cannot drift apart.

// Long side of the frame used for measuring. Detection looks at 256px squares,
// so this size covers more of the view per look than full resolution would.
const TRACK_LONG_EDGE = 854;
// Typical field of view along the long side of a phone's main camera video.
const LONG_EDGE_FOV = 64;
const FRAMES_TO_SHOW = 2;
const FRAMES_TO_LOSE = 6;
// Corner movement, as a share of photo size, that earns a second measurement.
const REFINE_MOVEMENT = 0.015;

// MindAR's first guess can be slightly skewed, and following the photo never
// corrects that, so the video would stay bent until the photo is lost.
function straighten(pose) {
  const column = (i) => new THREE.Vector3(...pose.map((row) => row[i])).normalize();
  const across = column(0);
  const down = column(1);
  const sum = across.clone().add(down).normalize();
  const difference = across.sub(down).normalize();
  const x = sum.clone().add(difference).normalize();
  const y = sum.sub(difference).normalize();
  const z = x.clone().cross(y);
  return ["x", "y", "z"].map((axis, row) => [x[axis], y[axis], z[axis], pose[row][3]]);
}

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

export class PhotoTracker {
  constructor({ container, video, onFound, onLost, onFrame, onError }) {
    Object.assign(this, { container, video, onFound, onLost, onFrame, onError });
    this.running = false;
    this.paused = false;
    this.active = -1;

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.autoClear = false;
    // Until something is drawn, three.js clears to solid black, which would
    // cover the live camera until the first photo is found.
    this.renderer.setClearColor(0x000000, 0);
    this.canvas = this.renderer.domElement;
    this.canvas.className = "ar-canvas";
    container.append(this.canvas);

    this.frame = document.createElement("canvas");
    this.frameContext = this.frame.getContext("2d", { alpha: false });
    this.input = document.createElement("canvas");
    this.inputContext = this.input.getContext("2d", { alpha: false });

    this.backdropScene = new THREE.Scene();
    this.backdropCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.backdrop = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.MeshBasicMaterial({ depthTest: false, depthWrite: false, toneMapped: false }),
    );
    this.backdropScene.add(this.backdrop);

    this.scene = new THREE.Scene();
    this.camera = new THREE.Camera();
    // Spans one unit across the found photo's width, centred on the photo.
    this.group = new THREE.Group();
    this.group.matrixAutoUpdate = false;
    this.group.visible = false;
    this.scene.add(this.group);
    this.smoother = new PoseSmoother();
    this.onResize = () => this.layout();
    window.addEventListener("resize", this.onResize);
  }

  async start(targetBuffer) {
    this.targetBuffer = targetBuffer;
    this.prepare();
    // The first pass compiles the GPU programs, which is slow.
    this.grabFrame();
    this.controller.dummyRun(this.input);
    this.running = true;
    this.loop().catch((error) => {
      if (this.running) this.onError?.(error);
    });
  }

  // Stops measuring, for example while a video plays full screen.
  setPaused(paused) {
    this.paused = paused;
    if (paused) {
      this.hide();
      this.render();
    }
  }

  prepare() {
    const { videoWidth, videoHeight } = this.video;
    this.videoWidth = videoWidth;
    this.videoHeight = videoHeight;
    // MindAR takes a square picture for a phone on its side and turns it, so a
    // square camera loses two rows at the top and bottom.
    this.trim = videoWidth === videoHeight ? 2 : 0;
    Object.assign(this.frame, { width: videoWidth, height: videoHeight - this.trim * 2 });
    const scale = Math.min(1, TRACK_LONG_EDGE / Math.max(videoWidth, videoHeight));
    const width = Math.round(this.frame.width * scale);
    const height = Math.round(this.frame.height * scale);
    Object.assign(this.input, { width, height });

    this.controller?.dispose();
    const controller = new Controller({ inputWidth: width, inputHeight: height, maxTrack: 1 });
    const focal = Math.max(width, height) / 2 / Math.tan((LONG_EDGE_FOV * Math.PI) / 360);
    controller.projectionTransform = [
      [focal, 0, width / 2],
      [0, focal, height / 2],
      [0, 0, 1],
    ];
    this.sizes = controller.addImageTargetsFromBuffer(this.targetBuffer).dimensions;
    this.controller = controller;
    this.focal = focal;

    this.texture?.dispose();
    this.texture = new THREE.CanvasTexture(this.frame);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.minFilter = THREE.LinearFilter;
    this.texture.generateMipmaps = false;
    this.backdrop.material.map = this.texture;
    this.backdrop.material.needsUpdate = true;
    this.layout();
  }

  // Scales the camera picture to cover the screen, cropping the overflow.
  layout() {
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    if (!width || !height || !this.input.width) return;
    this.renderer.setSize(width, height);
    const cover = Math.max(width / this.input.width, height / this.input.height);
    const x = (this.input.width * cover) / width;
    const y = (this.input.height * cover) / height;
    this.backdrop.scale.set(x, y, 1);

    const near = 10;
    const far = 100000;
    const projection = new THREE.Matrix4().set(
      ((2 * this.focal) / this.input.width) * x, 0, 0, 0,
      0, ((2 * this.focal) / this.input.height) * y, 0, 0,
      0, 0, -(far + near) / (far - near), (-2 * far * near) / (far - near),
      0, 0, -1, 0,
    );
    this.camera.projectionMatrix.copy(projection);
    this.camera.projectionMatrixInverse.copy(projection).invert();
  }

  grabFrame() {
    this.frameContext.drawImage(this.video, 0, -this.trim, this.videoWidth, this.videoHeight);
    this.inputContext.drawImage(this.frame, 0, 0, this.input.width, this.input.height);
  }

  async loop() {
    let seen = 0;
    let missed = 0;
    let pose = null;
    let target = -1;

    while (this.running) {
      if (this.paused) {
        pose = null;
        seen = 0;
        await nextFrame();
        continue;
      }
      if (this.video.videoWidth !== this.videoWidth || this.video.videoHeight !== this.videoHeight) {
        if (this.video.videoWidth) {
          // The phone was turned, so the camera picture changed shape.
          this.prepare();
          pose = null;
        }
      }
      this.grabFrame();
      const { controller } = this;
      const input = controller.inputLoader.loadInput(this.input);
      try {
        if (!pose) {
          const indexes = this.active >= 0 ? [this.active] : this.sizes.map((_, index) => index);
          const match = await controller._detectAndMatch(input, indexes);
          if (match.targetIndex !== -1) {
            target = match.targetIndex;
            pose = straighten(match.modelViewTransform);
            this.smoother.reset();
          }
        }
        if (pose) pose = await this.measure(input, pose, target);
      } finally {
        input.dispose();
      }
      if (!this.running) return;
      if (this.paused) continue;

      if (pose) {
        missed = 0;
        seen += 1;
        if (seen >= FRAMES_TO_SHOW) this.show(target, pose);
      } else {
        seen = 0;
        missed += 1;
        if (this.active >= 0 && missed > FRAMES_TO_LOSE) this.hide();
      }
      this.render();
      this.onFrame?.();
      await nextFrame();
    }
  }

  async measure(input, from, target) {
    let pose = await this.controller._trackAndUpdate(input, from, target);
    if (!pose) return null;
    if (this.movement(from, pose, target) > REFINE_MOVEMENT) {
      // Large steps land close but not exactly; measuring again settles them.
      pose = (await this.controller._trackAndUpdate(input, pose, target)) || pose;
    }
    return pose;
  }

  corners(pose, target) {
    const [width, height] = this.sizes[target];
    return [[0, 0], [width, 0], [width, height], [0, height]].map(([x, y]) => {
      const [u, v, w] = pose.map((row) => row[0] * x + row[1] * y + row[3]);
      return [(u / w) * this.focal, (v / w) * this.focal];
    });
  }

  movement(from, to, target) {
    const a = this.corners(from, target);
    const b = this.corners(to, target);
    const size = Math.hypot(b[0][0] - b[2][0], b[0][1] - b[2][1]) || 1;
    return Math.max(...a.map((p, i) => Math.hypot(p[0] - b[i][0], p[1] - b[i][1]))) / size;
  }

  show(target, pose) {
    const [width, height] = this.sizes[target];
    const matrix = new THREE.Matrix4()
      .fromArray(this.controller.getWorldMatrix(pose, target))
      .multiply(new THREE.Matrix4().makeTranslation(width / 2, height / 2, 0));
    const { group } = this;
    this.smoother.smooth(matrix, width, height, this.focal, group.matrix);
    group.matrix.scale(new THREE.Vector3(width, width, width));
    group.matrixWorldNeedsUpdate = true;
    if (this.active === target) return;
    this.hide();
    this.active = target;
    group.visible = true;
    this.onFound?.(target);
  }

  hide() {
    if (this.active < 0) return;
    this.group.visible = false;
    this.active = -1;
    this.smoother.reset();
    this.onLost?.();
  }

  render() {
    this.renderer.clear();
    if (this.active < 0) return; // The live camera shows through.
    this.texture.needsUpdate = true;
    this.renderer.render(this.backdropScene, this.backdropCamera);
    this.renderer.render(this.scene, this.camera);
  }

  // The picture on screen right now, including the playing video.
  async snapshot() {
    if (this.active < 0) {
      this.grabFrame();
      this.texture.needsUpdate = true;
      this.renderer.render(this.backdropScene, this.backdropCamera);
    } else this.render();
    return new Promise((resolve, reject) => {
      this.canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error("Could not take the photo."))),
        "image/jpeg",
        0.92,
      );
    });
  }

  stop() {
    this.running = false;
    window.removeEventListener("resize", this.onResize);
    this.controller?.dispose();
    this.texture?.dispose();
    this.backdrop.geometry.dispose();
    this.backdrop.material.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.canvas.remove();
  }
}
