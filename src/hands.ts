// 手部：骨骼装配、按关键点驱动，以及遮住真手的暗色遮罩。
import type * as THREE_NS from "three";
import { view, hands } from "./runtime";
import type { HandRig } from "./runtime";
import { makeMat } from "./materials";
import { S } from "./state";
import { BONES } from "./config";

let vA!: THREE_NS.Vector3, vB!: THREE_NS.Vector3, vC!: THREE_NS.Vector3;
let e1!: THREE_NS.Vector3, e2!: THREE_NS.Vector3, e3!: THREE_NS.Vector3;
let hm!: THREE_NS.Matrix4, tmpV!: THREE_NS.Vector3;

export function initHandMath(THREE: typeof THREE_NS): void {
  tmpV = new THREE.Vector3();
  vA = new THREE.Vector3(); vB = new THREE.Vector3(); vC = new THREE.Vector3();
  e1 = new THREE.Vector3(); e2 = new THREE.Vector3(); e3 = new THREE.Vector3(); hm = new THREE.Matrix4();
}

export function buildHands(THREE: typeof THREE_NS, geos: Record<string, THREE_NS.BufferGeometry>): void {
  for (let h = 0; h < 2; h++) {
    const group = new THREE.Group(); group.visible = false; view.handScene.add(group);
    const mk = (geo: THREE_NS.BufferGeometry): THREE_NS.Mesh => {
      const m = new THREE.Mesh(geo, makeMat(THREE, 0xd9f0ff, 0xe9e2cf));
      m.material.uniforms.uOrtho.value = 1;
      m.matrixAutoUpdate = false; m.frustumCulled = false; group.add(m); return m;
    };
    hands.rigs.push({ group, palm: mk(geos.hand_palm), bones: BONES.map(([a, b]) => mk(geos["hand_b_" + a + "_" + b])),
                      pts: null, seen: 0 });
  }
}

export function updateHand(rig: HandRig, lms: any[], isRight: boolean): void {
  const THREE = view.THREE, W = view.W, H = view.H;
  // tracker coordinates -> stage pixels, with depth scaled like x (closer to the camera = larger z)
  if (!rig.pts) rig.pts = lms.map(() => new THREE.Vector3());
  const fresh = !rig.group.visible;
  lms.forEach((p, i) => { tmpV.set(p.x * W, (1 - p.y) * H, -p.z * W); if (fresh) rig.pts[i].copy(tmpV); else rig.pts[i].lerp(tmpV, 0.65); });
  const P = rig.pts, sign = isRight ? 1 : -1;
  // palm block (wrist bones + the four finger metacarpals) follows wrist, index knuckle and little-finger knuckle
  e1.subVectors(P[5], P[0]); e2.subVectors(P[17], P[0]);
  e3.crossVectors(e1, e2).normalize().multiplyScalar(sign * Math.sqrt(e1.length() * e2.length()));
  rig.palm.matrix.makeBasis(e1, e2, e3).setPosition(P[0]);
  rig.palm.matrixWorldNeedsUpdate = true;
  // every finger bone spans two tracked joints; its roll comes from the line across the knuckles
  vC.subVectors(P[17], P[5]).normalize();
  BONES.forEach(([a, b], i) => {
    vA.subVectors(P[b], P[a]);
    let len = vA.length(); if (len < 1e-6) len = 1e-6;
    vA.divideScalar(len);
    vB.copy(vC).addScaledVector(vA, -vC.dot(vA));
    if (vB.lengthSq() < 1e-6) vB.set(1, 0, 0); vB.normalize();
    e3.crossVectors(vA, vB).multiplyScalar(sign);
    const L = len * (b % 4 === 0 ? 0.8 : 1);              // fingertip points sit past the end of the bone
    hm.makeBasis(e1.copy(vA).multiplyScalar(L), e2.copy(vB).multiplyScalar(L), e3.multiplyScalar(L)).setPosition(P[a]);
    rig.bones[i].matrix.copy(hm);
    rig.bones[i].matrixWorldNeedsUpdate = true;
  });
  rig.group.visible = true;
}

// the dark "veil" that hides the real hand so the bones read clearly (drawn on the 2D layer under the 3D one)
export function drawHandVeil(g: CanvasRenderingContext2D, lms: any[], alpha: number): void {
  const W = view.W, H = view.H;
  const px = (i: number) => lms[i].x * W, py = (i: number) => lms[i].y * H;
  const d = Math.hypot(px(5) - px(17), py(5) - py(17)) || 1;
  g.fillStyle = g.strokeStyle = "rgba(4,7,13," + alpha.toFixed(3) + ")";
  g.lineJoin = g.lineCap = "round";
  const path = new Path2D();
  [0, 1, 2, 5, 9, 13, 17].forEach((i, k) => k ? path.lineTo(px(i), py(i)) : path.moveTo(px(i), py(i)));
  path.closePath();
  const fingers = new Path2D();
  for (const c of [[1,2,3,4],[5,6,7,8],[9,10,11,12],[13,14,15,16],[17,18,19,20]])
    c.forEach((i, k) => k ? fingers.lineTo(px(i), py(i)) : fingers.moveTo(px(i), py(i)));
  // draw opaque on a scratch canvas first so overlapping strokes do not darken twice
  const sc = (drawHandVeil as any).sc || ((drawHandVeil as any).sc = document.createElement("canvas"));
  if (sc.width !== W || sc.height !== H) { sc.width = W; sc.height = H; }
  const s = sc.getContext("2d") as CanvasRenderingContext2D;
  s.clearRect(0, 0, W, H); s.fillStyle = s.strokeStyle = "#04070d"; s.lineJoin = s.lineCap = "round";
  s.lineWidth = d * 0.34; s.fill(path); s.stroke(path); s.lineWidth = d * 0.36; s.stroke(fingers);
  const blur = S.feather * d * 0.22;                     // soften the hand's dark outline by the same setting
  g.filter = blur > 0.5 ? "blur(" + blur.toFixed(1) + "px)" : "none";
  g.globalAlpha = alpha; g.drawImage(sc, 0, 0); g.globalAlpha = 1; g.filter = "none";
}
