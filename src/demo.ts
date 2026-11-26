// 内置演示场景（用 #demo 打开）：不需要摄像头，用假人与数据集自带的手部走完同一条渲染管线。
import { $, setStatus } from "./dom";
import { view, head } from "./runtime";
import { META, FIT_IDS } from "./assets";
import { updateHead } from "./head";
import { renderFrame } from "./loop";

export function demoLoop(): void {
  $("intro").hidden = true;
  setStatus("Demo scene (no camera).", "ok");
  const THREE = view.THREE;
  const params = new URLSearchParams(location.search), still = params.has("still");
  const base = META.demoHand, cx = base[9][0], cy = base[9][1], cz = base[9][2];
  const demo: any = demoLoop;
  function tick(): void {
    if (!still) requestAnimationFrame(tick);
    const now = performance.now(), t = still ? 1.2 : now / 1000;
    const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-0.06 + 0.05 * Math.sin(t * 0.7), 0.42 * Math.sin(t * 0.5 + 0.9), 0.04, "YXZ"));
    m.setPosition(-5 + 2 * Math.sin(t * 0.4), 1.5, -46);
    const lms: any[] = [];
    for (const id of FIT_IDS) {
      const v = new THREE.Vector3().fromArray(META.fit[id]).applyMatrix4(m).applyMatrix4(view.baseProj);
      lms[id] = { x: (v.x + 1) / 2, y: (1 - v.y) / 2, z: 0 };
    }
    updateHead(m.elements, lms, 0.5 + 0.5 * Math.sin(t * 1.3));
    // the dataset's right hand, fingers pointing up, palm to the camera, placed at the side of the picture
    const k = 0.0021 * view.H / view.W * (4 / 3);
    const hand = base.map(p => ({ x: 0.2 - (p[0] - cx) * k, y: 0.56 + (p[2] - cz) * k * view.W / view.H, z: (p[1] - cy) * k }));
    renderFrame(now, FIT_IDS.map(id => lms[id]), [hand], [true]);
    if (params.has("dump") && now > 1500 && !demo.dumped) {      // flatten the layers into one picture for testing
      demo.dumped = true;
      const W = view.W, H = view.H;
      const c = document.createElement("canvas"); c.width = W; c.height = H;
      const x = c.getContext("2d") as CanvasRenderingContext2D;
      x.fillStyle = "#0b1220"; x.fillRect(0, 0, W, H);
      x.save(); x.translate(W, 0); x.scale(-1, 1);
      x.drawImage($<HTMLCanvasElement>("shade"), 0, 0, W, H);
      x.drawImage($<HTMLCanvasElement>("gl"), 0, 0, W, H);
      x.restore();
      x.drawImage($<HTMLCanvasElement>("hud"), 0, 0);
      const img = new Image(); img.src = c.toDataURL("image/png");
      img.style.cssText = "position:fixed;left:0;top:0;z-index:99;width:" + W + "px;height:" + H + "px";
      document.body.appendChild(img);
      console.log("DEMO dumped", W, H, "fit", head.fitS.toFixed(3), head.fitX.toFixed(3), head.fitY.toFixed(3));
    }
  }
  tick();
}
