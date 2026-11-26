// 入口与装配：只有这里知道各模块的初始化顺序。
import { $, video, setStatus } from "./dom";
import { view } from "./runtime";
import { THREE_URL } from "./config";
import { syncUI, bindUI } from "./state";
import { decodeMeshes } from "./assets";
import { initScene, resize } from "./scene";
import { buildHead, initHeadMath } from "./head";
import { buildHands, initHandMath } from "./hands";
import { initLabelMath } from "./labels";
import { applyStyle } from "./materials";
import { initPointer, loadTrackers, liveLoop, hasHandTracker } from "./loop";
import { demoLoop } from "./demo";

const DEMO = location.hash === "#demo";
const stage = $("stage");

bindUI({ applyStyle });
syncUI();
initPointer();
new ResizeObserver(resize).observe(stage);

function buildScene(): void {
  initScene(view.THREE);
  const geos = decodeMeshes(view.THREE);
  buildHead(view.THREE, geos);
  buildHands(view.THREE, geos);
  applyStyle();
  resize();
}

async function boot(): Promise<void> {
  view.THREE = await import(/* @vite-ignore */ DEMO && new URLSearchParams(location.search).get("three") || THREE_URL);
  initHeadMath(view.THREE); initHandMath(view.THREE); initLabelMath(view.THREE);
  buildScene();
}

$("start").onclick = async () => {
  $<HTMLButtonElement>("start").disabled = true;
  let stageName = "camera";
  try {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia)
      throw new Error("this browser will not give this page a camera. Try Chrome or Edge.");
    setStatus("Asking for the camera…");
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
    video.srcObject = stream;
    await video.play();
    if (video.videoWidth && video.videoHeight) stage.style.setProperty("--ar", (video.videoWidth / video.videoHeight).toFixed(4));
    $("intro").hidden = true;
    stageName = "3D engine";
    setStatus("Loading the 3D anatomy…");
    await boot();
    stageName = "trackers";
    setStatus("Loading the face and hand trackers (first time takes a few seconds)…");
    await loadTrackers();
    if (!hasHandTracker()) $<HTMLInputElement>("L_hands").disabled = true;
    resize();
    liveLoop();
  } catch (err: any) {
    $<HTMLButtonElement>("start").disabled = false; $("intro").hidden = false;
    const denied = err && (err.name === "NotAllowedError" || err.name === "SecurityError");
    const msg = err && err.message ? err.message : String(err);
    setStatus(denied ? "Camera blocked. Allow camera access for this page and click Start again."
            : "Could not load the " + stageName + ": " + msg, "bad");
  }
};

if (DEMO) boot().then(demoLoop).catch((e: any) => setStatus("Demo failed: " + e.message, "bad"));
