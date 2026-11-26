// 入口与装配：只有这里知道各模块的初始化顺序。
import { $, video, setStatus, showLoader, hideLoader } from "./dom";
import { view } from "./runtime";
import { THREE_URL } from "./config";
import { syncUI, bindUI } from "./state";
import { decodeMeshes } from "./assets";
import { initScene, resize } from "./scene";
import { buildHead, initHeadMath } from "./head";
import { buildHands, initHandMath } from "./hands";
import { initLabelMath } from "./labels";
import { applyStyle } from "./materials";
import { initPointer, loadTrackers, liveLoop } from "./loop";
import { demoLoop } from "./demo";
import { startIdle, stopIdle } from "./idle";
import { applyI18n, bindLangToggle, t, tf } from "./i18n";

const DEMO = location.hash === "#demo";
const stage = $("stage");
const app = $("app");
const RAIL_KEY = "anatomylens_rail_collapsed";

// 折叠：只切换 class，舞台尺寸由 ResizeObserver 自动重算；状态写入 localStorage 记住用户选择
const collapseBtn = $("collapse");
try { if (localStorage.getItem(RAIL_KEY) === "1") app.classList.add("collapsed"); } catch (e) {}
function syncRailLabel(): void {
  const collapsed = app.classList.contains("collapsed");
  collapseBtn.dataset.i18nLabel = collapsed ? "ui.expand" : "ui.collapse";
  collapseBtn.setAttribute("aria-expanded", String(!collapsed));
  applyI18n();
}
collapseBtn.onclick = () => {
  const collapsed = app.classList.toggle("collapsed");
  try { localStorage.setItem(RAIL_KEY, collapsed ? "1" : "0"); } catch (e) {}
  syncRailLabel();
};

bindLangToggle($("lang"), () => syncUI());   // 语言切换后重刷动态文案（如剖切滑杆标题）
syncRailLabel();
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

let booted = false;
async function boot(): Promise<void> {
  if (booted) return;
  view.THREE = await import(/* @vite-ignore */ DEMO && new URLSearchParams(location.search).get("three") || THREE_URL);
  initHeadMath(view.THREE); initHandMath(view.THREE); initLabelMath(view.THREE);
  buildScene();
  booted = true;
}

$("start").onclick = async () => {
  $<HTMLButtonElement>("start").disabled = true;
  let stageKey = "stage.camera";
  showLoader(stageKey);
  try {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error(t("err.noCamera"));
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 }, aspectRatio: { ideal: 16 / 9 } }, audio: false });
    video.srcObject = stream;
    await video.play();
    if (video.videoWidth && video.videoHeight) stage.style.setProperty("--ar", (video.videoWidth / video.videoHeight).toFixed(4));
    $("intro").hidden = true;
    stopIdle();                                          // 收开展示件，让出实时画面
    stageKey = "stage.engine"; showLoader(stageKey);
    await boot();
    stageKey = "stage.trackers"; showLoader(stageKey);
    let handReady = false;
    await loadTrackers(ok => { handReady = ok; $<HTMLInputElement>("L_hands").disabled = !ok; });
    if (!handReady) $<HTMLInputElement>("L_hands").disabled = true;
    resize();
    liveLoop();
    // 等首帧渲染完成再收起加载状态，避免出现"空画面 + 无提示"
    requestAnimationFrame(() => requestAnimationFrame(hideLoader));
  } catch (err: any) {
    hideLoader();
    $<HTMLButtonElement>("start").disabled = false; $("intro").hidden = false;
    const denied = err && (err.name === "NotAllowedError" || err.name === "SecurityError");
    const msg = err && err.message ? err.message : String(err);
    setStatus(denied ? t("err.cameraBlocked") : tf("err.load", { stage: t(stageKey), msg }), "bad");
  }
};

if (DEMO) {
  showLoader("stage.engine");
  boot().then(demoLoop).then(() => requestAnimationFrame(() => requestAnimationFrame(hideLoader)))
    .catch((e: any) => { hideLoader(); setStatus(tf("err.load", { stage: t("stage.engine"), msg: e.message }), "bad"); });
} else {
  // 先建好场景并展示两个自动旋转模型，点启动后直接进入追踪
  boot()
    .then(() => { $("intro").classList.add("idle-ready"); startIdle(); })
    .catch((e: any) => setStatus(tf("err.load", { stage: t("stage.engine"), msg: e.message }), "bad"));
}
