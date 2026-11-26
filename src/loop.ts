// 每帧管线：追踪 -> 更新模型 -> 渲染 3D -> 绘制覆盖层。
import { $, video, setStatus } from "./dom";
import { view, head, hands } from "./runtime";
import { S } from "./state";
import { MP, FACE_MODEL, HAND_MODEL, LAYERS } from "./config";
import { updateHead, applyLayers } from "./head";
import { updateHand, drawHandVeil } from "./hands";
import { drawLabels } from "./labels";
import type { Lens } from "./labels";
import { t, tf, tLabel } from "./i18n";

let faceTracker: any = null, handTracker: any = null;
let pointer: { x: number; y: number } | null = null;
let frames = 0, fps = 0, fpsAt = 0, dataAt = 0;

export function hasHandTracker(): boolean { return !!handTracker; }

// 鼠标位置（X 光镜片模式在没检测到手时跟随光标）
export function initPointer(): void {
  const stage = $("stage");
  stage.addEventListener("pointermove", e => { const r = stage.getBoundingClientRect(); pointer = { x: e.clientX - r.left, y: e.clientY - r.top }; });
  stage.addEventListener("pointerleave", () => { pointer = null; });
}

// 手部追踪可后到：先让头部画面跑起来，手部模型在后台加载，避免首帧被网络拖住
export async function loadTrackers(onHandReady?: (ok: boolean) => void): Promise<void> {
  const vision: any = await import(/* @vite-ignore */ MP + "/vision_bundle.mjs");
  const files = await vision.FilesetResolver.forVisionTasks(MP + "/wasm");
  const mkFace = (d: string) => vision.FaceLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: FACE_MODEL, delegate: d },
    runningMode: "VIDEO", numFaces: 1, outputFacialTransformationMatrixes: true, outputFaceBlendshapes: true });
  const mkHand = (d: string) => vision.HandLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: HAND_MODEL, delegate: d },
    runningMode: "VIDEO", numHands: 2 });
  try { faceTracker = await mkFace("GPU"); } catch (e) { faceTracker = await mkFace("CPU"); }
  void (async () => {
    try { try { handTracker = await mkHand("GPU"); } catch (e) { handTracker = await mkHand("CPU"); } }
    catch (e) { handTracker = null; }                      // 头部视图不依赖手部追踪
    onHandReady?.(!!handTracker);
  })();
}

export function liveLoop(): void {
  let lastTime = -1, lostAt = 0, errored = false;
  function tick(): void {
    requestAnimationFrame(tick);
    if (video.readyState < 2 || video.currentTime === lastTime) return;
    lastTime = video.currentTime;
    const now = performance.now();
    let faceLms: any[] | null = null, handLms: any[][] = [], sides: boolean[] = [];
    try {
      const fr = faceTracker.detectForVideo(video, now);
      faceLms = fr.faceLandmarks && fr.faceLandmarks[0];
      const mat = fr.facialTransformationMatrixes && fr.facialTransformationMatrixes[0];
      if (faceLms && mat) {
        let jaw = 0;
        const bs = fr.faceBlendshapes && fr.faceBlendshapes[0];
        if (bs) for (const c of bs.categories) if (c.categoryName === "jawOpen") jaw = c.score;
        updateHead(mat.data, faceLms, jaw); lostAt = 0;
      } else { faceLms = null; if (!lostAt) lostAt = now; if (now - lostAt > 250) head.found = false; }
      if (handTracker && (S.hands || S.reveal === "lens" || S.showdata)) {
        const hr = handTracker.detectForVideo(video, now);
        handLms = hr.landmarks || [];
        const hd = hr.handedness || hr.handednesses || [];
        // The tracker names hands as if the picture were mirrored; ours is not, so the names are swapped.
        sides = handLms.map((h, i) => !!(hd[i] && hd[i][0] && hd[i][0].categoryName === "Left"));
      }
    } catch (e: any) {
      if (!errored) { errored = true; setStatus(tf("err.tracker", { msg: e.message }), "bad"); }
      return;
    }
    if (errored) { errored = false; setStatus(""); }   // 恢复后清掉上一次的错误提示
    renderFrame(now, faceLms, handLms, sides);
  }
  tick();
}

// 合成一帧：先画手部遮罩与骨架，再叠 3D，最后画 HUD
export function renderFrame(now: number, faceLms: any[] | null, handLms: any[][], sides: boolean[]): void {
  const W = view.W, H = view.H;
  // hands
  const sg = $<HTMLCanvasElement>("shade").getContext("2d") as CanvasRenderingContext2D;
  sg.clearRect(0, 0, W, H);
  hands.rigs.forEach((rig, i) => {
    const lms = handLms[i];
    if (lms && S.hands) {
      updateHand(rig, lms, sides[i]);
      drawHandVeil(sg, lms, (1 - S.real) * 0.92);
      for (const m of [rig.palm, ...rig.bones]) { (m.material as any).uniforms.uGain.value = S.style === "solid" ? Math.min(1.25, 0.6 + 0.4 * S.bright) : S.bright * 1.15;
                                                 (m.material as any).uniforms.uFeather.value = S.feather * 0.75; }
    } else rig.group.visible = false;
  });
  if (!head.found) head.group.visible = false;
  applyLayers();

  // x-ray lens: a round window; outside it you see the plain camera picture
  let mask = "none", lens: Lens | null = null;
  if (S.reveal === "lens") {
    const rad = (0.07 + 0.38 * S.cut) * W;
    let cx: number, cy: number;                              // in the canvas's own (unmirrored) pixel space
    if (handLms[0]) { cx = handLms[0][8].x * W; cy = handLms[0][8].y * H; }
    else if (pointer) { cx = W - pointer.x; cy = pointer.y; }
    else if (faceLms) { cx = faceLms[1].x * W; cy = faceLms[1].y * H; }
    else { cx = W / 2; cy = H / 2; }
    mask = "radial-gradient(circle " + rad.toFixed(1) + "px at " + cx.toFixed(1) + "px " + cy.toFixed(1) + "px, #000 " + (98 - 78 * S.feather).toFixed(0) + "%, transparent 100%)";
    lens = { x: W - cx, y: cy, r: rad };
  }
  for (const id of ["gl", "shade"]) { const st = $<HTMLCanvasElement>(id).style as any; st.maskImage = mask; st.webkitMaskImage = mask; }

  view.renderer.clear();
  view.renderer.render(view.headScene, view.cam);
  view.renderer.clearDepth();
  view.renderer.render(view.handScene, view.ortho);

  // heads-up layer: lens ring, and the tracking points when switched on
  const g = $<HTMLCanvasElement>("hud").getContext("2d") as CanvasRenderingContext2D;
  g.clearRect(0, 0, W, H);
  if (lens) { g.strokeStyle = "rgba(163,230,53,.9)"; g.lineWidth = 2; g.beginPath(); g.arc(lens.x, lens.y, lens.r, 0, 6.3); g.stroke(); }
  if (S.labels) drawLabels(g, lens);
  if (S.showdata) {
    if (faceLms) { g.fillStyle = "rgba(127,255,170,.85)"; for (const p of faceLms) g.fillRect((1 - p.x) * W - 1, p.y * H - 1, 2, 2); }
    g.strokeStyle = "rgba(255,183,3,.9)"; g.fillStyle = "#ffb703"; g.lineWidth = 1.5;
    for (const lms of handLms) {
      for (const c of [[0,1,2,3,4],[0,5,6,7,8],[5,9,10,11,12],[9,13,14,15,16],[13,17,18,19,20],[0,17]]) {
        g.beginPath(); c.forEach((i, k) => { const x = (1 - lms[i].x) * W, y = lms[i].y * H; k ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke();
      }
      for (const p of lms) { g.beginPath(); g.arc((1 - p.x) * W, p.y * H, 3, 0, 6.3); g.fill(); }
    }
    if (now - dataAt > 120) {
      dataAt = now;
      // CJK 字符占两个西文字宽，按显示宽度补齐才能保持两列对齐
      const wide = (s: string) => Array.from(s).reduce((n, ch) => n + (/[\u3040-\u9fff]/.test(ch) ? 2 : 1), 0);
      const pad = (k: string) => k + " ".repeat(Math.max(1, 12 - wide(k)));
      const rows: string[][] = [];
      if (head.found) {
        const eu = new view.THREE.Euler().setFromQuaternion(head.quat, "YXZ"), deg = (r: number) => (r * 57.2958).toFixed(0) + "°";
        rows.push([t("hud.face"), tf("hud.tracked", { n: faceLms ? faceLms.length : 0 })],
                  [t("hud.distance"), tf("hud.estimate", { cm: (-head.pos.z).toFixed(0) })],
                  [t("hud.angles"), deg(eu.y) + " / " + deg(eu.x) + " / " + deg(eu.z)],
                  [t("hud.jaw"), head.jaw.toFixed(2)]);
      } else rows.push([t("hud.face"), t("hud.notFound")]);
      rows.push([t("hud.hands"), handLms.length ? handLms.map((h, i) => tLabel(sides[i] ? "right" : "left")).join(" + ") : t("hud.none")]);
      if (handLms[0]) rows.push([t("hud.indexTip"), (1 - handLms[0][8].x).toFixed(2) + ", " + handLms[0][8].y.toFixed(2)]);
      rows.push([t("hud.layers"), LAYERS.filter(k => S[k]).map(k => t("diag." + k)).join(", ") || t("hud.none")],
                [t("hud.speed"), tf("hud.fps", { n: fps })]);
      $("data").textContent = rows.map(r => pad(r[0]) + r[1]).join("\n");
    }
  }
  frames++;
  if (now - fpsAt >= 1000) { fps = Math.round(frames * 1000 / (now - fpsAt)); frames = 0; fpsAt = now; }
}
