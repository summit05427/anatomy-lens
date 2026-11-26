// 空闲展示：在未开启摄像头时，用同一套模型与着色器在舞台两侧渲染两个自动旋转的展示件。
// 与正式追踪共用场景，点击启动后直接接续，不必重新加载 three.js 与网格。
import type * as THREE_NS from "three";
import { $ } from "./dom";
import { view, head, hands, idle } from "./runtime";
import { META, FIT_IDS } from "./assets";
import { updateHead } from "./head";
import { renderFrame } from "./loop";

let raf = 0;
let running = false;
let startedAt = 0;
let mat4: THREE_NS.Matrix4 | null = null;

// 两个展示件的屏幕中心（未镜像的画布坐标，右侧会被 CSS 镜像到约 70%）
// 颅骨世界坐标按 FOV 63°、z=-48 推算；画布整体镜像，所以 +x 才显示在左侧
const SKULL_POS = [29.7, -5.5, -48] as const;
const SKULL_SCALE = 1.05;
const HAND_X = 0.243, HAND_Y = 0.508;

export function startIdle(): void {
  const THREE = view.THREE;
  if (!THREE || running) return;
  running = true; startedAt = performance.now();
  idle.on = true;
  mat4 = new THREE.Matrix4();
  // 以颅骨包围盒中心为旋转轴，避免绕头骨原点旋转时画面中心左右漂移
  const cran = head.meshes.cranium.mesh.geometry;
  cran.computeBoundingBox();
  const pivot = cran.boundingBox!.getCenter(new THREE.Vector3());
  const pivotInv = new THREE.Matrix4().makeTranslation(-pivot.x, -pivot.y, -pivot.z);
  const rot = new THREE.Matrix4(), eul = new THREE.Euler(), scl = new THREE.Vector3(SKULL_SCALE, SKULL_SCALE, SKULL_SCALE);
  const base = META.demoHand, cx = base[9][0], cy = base[9][1], cz = base[9][2];
  const k = 0.0021 * view.H / view.W * (4 / 3) * 1.22;  // 与演示场景一致的手部缩放，展示态略放大
  const v = new THREE.Vector3();

  function tick(): void {
    if (!running) return;
    raf = requestAnimationFrame(tick);
    const now = performance.now(), t = (now - startedAt) / 1000;

    // 颅骨：绕自身中心匀速旋转，叠加轻微点头与下颌开合
    const m = mat4!;
    eul.set(-0.06 + 0.04 * Math.sin(t * 0.7), 0.9 * Math.sin(t * 0.35), 0, "YXZ");
    rot.makeRotationFromEuler(eul).scale(scl);
    m.copy(rot).multiply(pivotInv);
    m.setPosition(SKULL_POS[0], SKULL_POS[1] + 1.2 * Math.sin(t * 0.5), SKULL_POS[2]);
    const lms: any[] = [];
    for (const id of FIT_IDS) {
      v.fromArray(META.fit[id]).applyMatrix4(m).applyMatrix4(view.baseProj);
      lms[id] = { x: (v.x + 1) / 2, y: (1 - v.y) / 2, z: 0 };
    }
    updateHead(m.elements, lms, 0.08 + 0.05 * Math.sin(t * 0.8));
    // 展示态不需要把模型钉到人脸上；清掉贴合校正，避免平滑滞后让整个画面左右漂移
    view.cam.projectionMatrix.copy(view.baseProj!);
    view.cam.projectionMatrixInverse.copy(view.cam.projectionMatrix).invert();

    // 手骨：绕手掌中心左右摆动，避免转到完全侧面的角度
    const a = 0.5 * Math.sin(t * 0.42);
    const ca = Math.cos(a), sa = Math.sin(a);
    const hand = base.map(p => {
      const dx = p[0] - cx, dz = p[1] - cy;
      return { x: HAND_X + (dx * ca - dz * sa) * k,
               y: HAND_Y + (p[2] - cz) * k * view.W / view.H,
               z: (dx * sa + dz * ca) * k };
    });
    renderFrame(now, FIT_IDS.map(id => lms[id]), [hand], [true]);
  }
  tick();
}

// 启动摄像头时收起展示：清空画布并把追踪状态归零，避免残留姿态影响首帧
export function stopIdle(): void {
  running = false;
  idle.on = false;
  if (raf) cancelAnimationFrame(raf);
  raf = 0;
  head.found = false; head.fitS = 1; head.fitX = 0; head.fitY = 0; head.jaw = 0;
  if (head.group) head.group.visible = false;
  for (const r of hands.rigs) { r.group.visible = false; r.pts = null; r.seen = 0; }
  view.renderer?.clear();
  for (const id of ["shade", "hud"]) {
    const c = $<HTMLCanvasElement>(id);
    (c.getContext("2d") as CanvasRenderingContext2D).clearRect(0, 0, c.width, c.height);
  }
}
