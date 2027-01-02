import * as THREE from "three";

// Holds the overlay steady when the phone is almost still and steps aside as
// soon as it really moves. Movement is judged by how far the photo's corners
// shift on screen, because that is what people notice.
const STILL = 0.0015; // share of photo size
const MOVING = 0.012;
const MIN_FOLLOW = 0.25;

const CORNERS = [[-1, -1], [1, -1], [1, 1], [-1, 1]];

export class PoseSmoother {
  constructor() {
    this.position = new THREE.Vector3();
    this.rotation = new THREE.Quaternion();
    this.scale = new THREE.Vector3(1, 1, 1);
    this.ready = false;
  }

  reset() {
    this.ready = false;
  }

  smooth(matrix, width, height, focal, out) {
    const position = new THREE.Vector3();
    const rotation = new THREE.Quaternion();
    matrix.decompose(position, rotation, this.scale);
    if (!this.ready) {
      this.ready = true;
      this.position.copy(position);
      this.rotation.copy(rotation);
      return out.copy(matrix);
    }
    const project = (x, y, p, r) => {
      const v = new THREE.Vector3((x * width) / 2, (y * height) / 2, 0).applyQuaternion(r).add(p);
      return [(v.x / -v.z) * focal, (v.y / -v.z) * focal];
    };
    let shift = 0;
    const seen = CORNERS.map(([x, y]) => {
      const next = project(x, y, position, rotation);
      const last = project(x, y, this.position, this.rotation);
      shift = Math.max(shift, Math.hypot(next[0] - last[0], next[1] - last[1]));
      return next;
    });
    const size = Math.hypot(seen[0][0] - seen[2][0], seen[0][1] - seen[2][1]) || 1;
    const speed = THREE.MathUtils.clamp((shift / size - STILL) / (MOVING - STILL), 0, 1);
    const follow = MIN_FOLLOW + (1 - MIN_FOLLOW) * speed;
    this.position.lerp(position, follow);
    this.rotation.slerp(rotation, follow);
    return out.compose(this.position, this.rotation, this.scale);
  }
}
