// 渲染器与相机：负责画布尺寸、像素比与两套投影的维护。
import type * as THREE_NS from "three";
import { $, stage } from "./dom";
import { view } from "./runtime";
import { CAMERA_FOV } from "./config";

export function initScene(THREE: typeof THREE_NS): void {
  const renderer = new THREE.WebGLRenderer({ canvas: $<HTMLCanvasElement>("gl"), alpha: true, antialias: true });
  renderer.setClearColor(0x000000, 0);
  renderer.autoClear = false;
  view.THREE = THREE;
  view.renderer = renderer;
  view.headScene = new THREE.Scene();
  view.handScene = new THREE.Scene();
  view.cam = new THREE.PerspectiveCamera(CAMERA_FOV, view.W / view.H, 1, 10000);
  view.ortho = new THREE.OrthographicCamera(0, view.W, view.H, 0, -5000, 5000);
}

// 舞台尺寸变化时同步画布、相机与投影基准
export function resize(): void {
  const r = stage.getBoundingClientRect();
  view.W = Math.max(2, Math.round(r.width));
  view.H = Math.max(2, Math.round(r.height));
  if (view.renderer) {
    view.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    view.renderer.setSize(view.W, view.H, false);
    view.cam.aspect = view.W / view.H; view.cam.updateProjectionMatrix();
    view.baseProj = view.cam.projectionMatrix.clone();
    view.ortho.right = view.W; view.ortho.top = view.H; view.ortho.updateProjectionMatrix();
  }
  for (const id of ["shade", "hud"]) { const c = $<HTMLCanvasElement>(id); c.width = view.W; c.height = view.H; }
}
