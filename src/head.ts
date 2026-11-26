// 头部：模型装配、位姿平滑、屏幕贴合校正与图层/剖切应用。
import type * as THREE_NS from "three";
import { view, head, clip, idle } from "./runtime";
import { META, FIT_IDS } from "./assets";
import { makeMat } from "./materials";
import { S } from "./state";
import { XRAY_GAIN } from "./config";

let tmpM!: THREE_NS.Matrix4, tmpP!: THREE_NS.Vector3, tmpQ!: THREE_NS.Quaternion, tmpS!: THREE_NS.Vector3;
let tmpV!: THREE_NS.Vector3, fitM!: THREE_NS.Matrix4, corr!: THREE_NS.Matrix4;

export function initHeadMath(THREE: typeof THREE_NS): void {
  tmpM = new THREE.Matrix4(); tmpP = new THREE.Vector3(); tmpQ = new THREE.Quaternion(); tmpS = new THREE.Vector3();
  tmpV = new THREE.Vector3(); fitM = new THREE.Matrix4(); corr = new THREE.Matrix4();
  head.jawM = new THREE.Matrix4();
  head.pos = new THREE.Vector3(); head.quat = new THREE.Quaternion(); head.scl = new THREE.Vector3(1, 1, 1);
}

export function buildHead(THREE: typeof THREE_NS, geos: Record<string, THREE_NS.BufferGeometry>): void {
  const group = new THREE.Group(); group.matrixAutoUpdate = false; group.visible = false;
  view.headScene.add(group);
  const jawPivot = new THREE.Group(); jawPivot.position.fromArray(META.jawPivot); group.add(jawPivot);
  head.group = group; head.jawPivot = jawPivot;

  const add = (name: string, geo: THREE_NS.BufferGeometry, layer: string, xray: number, solid: number,
               order: number, parent?: THREE_NS.Group | null, mode?: number): THREE_NS.Mesh => {
    const mesh = new THREE.Mesh(geo, makeMat(THREE, xray, solid, mode));
    mesh.renderOrder = order; mesh.frustumCulled = false;
    (parent || group).add(mesh);
    head.meshes[name] = { mesh, layer, fixedMode: mode };
    return mesh;
  };
  (add("veil", geos.skin, "veil", 0x04070d, 0x04070d, -10, null, 2).material as any).uniforms.uFade.value = 1;
  (add("outline", geos.skin, "outline", 0x6fb6ff, 0x6fb6ff, 1, null, 0).material as any).uniforms.uFade.value = 1;
  add("muscles", geos.muscles, "muscles", 0xff6b5e, 0xb5453c, 2);
  add("cranium", geos.cranium, "skull", 0xbfe3ff, 0xe9e2cf, 3);
  const jaw = add("jaw", geos.jaw, "skull", 0xbfe3ff, 0xe9e2cf, 3, jawPivot);
  jaw.position.fromArray(META.jawPivot).multiplyScalar(-1);
  add("eyes", geos.eyes, "eyes", 0xfff3a8, 0xf4f4ee, 4);
  add("cerebrum", geos.cerebrum, "brain", 0xff9fc0, 0xe2a39d, 5);
  add("hindbrain", geos.hindbrain, "brain", 0xffc37a, 0xd6ad84, 5);
}

export function updateHead(matrixData: ArrayLike<number>, lms: any[], jawOpen: number): void {
  tmpM.fromArray(matrixData as number[]);
  const e = tmpM.elements;                               // accept either memory layout
  if (Math.abs(e[12]) + Math.abs(e[13]) + Math.abs(e[14]) < 1e-6 && Math.abs(e[3]) + Math.abs(e[7]) + Math.abs(e[11]) > 1e-3) tmpM.transpose();
  tmpM.decompose(tmpP, tmpQ, tmpS);
  if (!head.found) { head.pos.copy(tmpP); head.quat.copy(tmpQ); head.scl.copy(tmpS); head.fitS = 1; head.fitX = head.fitY = 0; }
  else { head.pos.lerp(tmpP, 0.6); head.quat.slerp(tmpQ, 0.55); head.scl.lerp(tmpS, 0.5); }
  head.found = true;
  head.jaw += (jawOpen - head.jaw) * 0.6;
  tmpM.compose(head.pos, head.quat, head.scl);           // smoothed pose

  // Pin the model to the face on screen: compare where key face points land with where the tracker saw them.
  let pmx = 0, pmy = 0, qmx = 0, qmy = 0; const P: number[][] = [], Q: number[][] = [];
  for (const id of FIT_IDS) {
    tmpV.fromArray(META.fit[id]).applyMatrix4(tmpM).applyMatrix4(view.baseProj);
    const q = lms[id]; if (!q) continue;
    P.push([tmpV.x, tmpV.y]); Q.push([q.x * 2 - 1, 1 - q.y * 2]);
  }
  for (let i = 0; i < P.length; i++) { pmx += P[i][0]; pmy += P[i][1]; qmx += Q[i][0]; qmy += Q[i][1]; }
  pmx /= P.length; pmy /= P.length; qmx /= P.length; qmy /= P.length;
  let num = 0, den = 0;
  for (let i = 0; i < P.length; i++) {
    const ax = P[i][0] - pmx, ay = P[i][1] - pmy;
    num += ax * (Q[i][0] - qmx) + ay * (Q[i][1] - qmy); den += ax * ax + ay * ay;
  }
  const s = Math.max(0.6, Math.min(1.6, den > 1e-9 ? num / den : 1));
  head.fitS += (s - head.fitS) * 0.5;
  head.fitX += (qmx - head.fitS * pmx - head.fitX) * 0.7;
  head.fitY += (qmy - head.fitS * pmy - head.fitY) * 0.7;
  corr.set(head.fitS, 0, 0, head.fitX,  0, head.fitS, 0, head.fitY,  0, 0, 1, 0,  0, 0, 0, 1);
  view.cam.projectionMatrix.copy(view.baseProj).premultiply(corr);
  view.cam.projectionMatrixInverse.copy(view.cam.projectionMatrix).invert();

  // the user's manual fit: overall size, per-axis stretch and position (local +x is your left, so the mirror view flips it)
  fitM.makeScale(S.fs * S.fw, S.fs * S.fh, S.fs * S.fd).setPosition(-S.fx, S.fy, S.fz);
  head.group.matrix.copy(tmpM).multiply(fitM);
  head.group.matrixWorldNeedsUpdate = true;          // we set the matrix by hand, so tell three.js it changed
  head.group.visible = true;
  head.jawPivot.rotation.x = Math.min(1, Math.max(0, head.jaw)) * 0.36;
}

// 按当前设置应用图层可见性、发光增益与剖切平面
export function applyLayers(): void {
  const reveal = S.reveal;
  let clipOn = 0, cx = 1, cy = 0, cz = 0, cw = 0;
  if (reveal === "left")   { clipOn = 1; cx = 1;  cy = 0; cw = (S.cut - 0.5) * 16; }      // your left = +x
  if (reveal === "right")  { clipOn = 1; cx = -1; cy = 0; cw = (S.cut - 0.5) * 16; }
  if (reveal === "top")    { clipOn = 1; cx = 0; cy = 1;  cw = -9 + (1 - S.cut) * 22; }
  if (reveal === "bottom") { clipOn = 1; cx = 0; cy = -1; cw = -(-9 + S.cut * 22); }
  clip.on = clipOn; clip.x = cx; clip.y = cy; clip.w = cw;
  head.jawPivot.updateMatrix(); head.meshes.jaw.mesh.updateMatrix();
  head.jawM.copy(head.jawPivot.matrix).multiply(head.meshes.jaw.mesh.matrix);
  const heavy = (S.skull ? 1 : 0) + (S.brain ? 1 : 0) + (S.muscles ? 1 : 0);
  const share = 1 / (0.4 + 0.6 * Math.max(1, heavy));        // several glowing layers at once would wash out to white
  for (const k in head.meshes) {
    const { mesh, layer } = head.meshes[k], u = mesh.material.uniforms;
    mesh.visible = layer === "veil" ? true : !!S[layer];
    if (idle.on && (layer === "outline" || layer === "veil")) mesh.visible = false;   // 展示态只留骨骼，避免整头轮廓与暗色遮罩抢戏
    // x-ray light adds up, so layers with many overlapping surfaces get a lower share
    u.uGain.value = (S.style === "solid" && k !== "outline") ? Math.min(1.25, 0.6 + 0.4 * S.bright) : S.bright * (XRAY_GAIN[k] || 1) * (layer === "outline" ? 1 : share);
    u.uOpacity.value = layer === "veil" ? 1 - S.real : 1;
    u.uClipOn.value = clipOn; u.uClip.value.set(cx, cy, cz, cw);
    u.uFeather.value = S.feather * 0.75; u.uCutSoft.value = S.feather * 5;   // outline softness, and up to 5 cm of fade at a cut
    if (k === "jaw") u.uToHead.value.copy(head.jawPivot.matrix).multiply(mesh.matrix); else u.uToHead.value.identity();
  }
}
