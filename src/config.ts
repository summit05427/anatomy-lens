// 全局常量与默认值：这里只放不随运行变化的数据，便于集中查阅与调整。
import type { Settings, LayerKey } from "./types";

// 外部依赖地址
export const THREE_URL = "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
export const MP = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14";
export const MODELS = "https://storage.googleapis.com/mediapipe-models/";
export const FACE_MODEL = MODELS + "face_landmarker/face_landmarker/float16/1/face_landmarker.task";
export const HAND_MODEL = MODELS + "hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";

// MediaPipe 按 63 度垂直视场角假设摆放人脸，相机必须与之一致
export const CAMERA_FOV = 63;

// 用户设置的默认值
export const DEFAULTS: Settings = {
  skull: true, brain: false, muscles: false, eyes: true, outline: true, hands: true,
  style: "xray", bright: 1, real: 0.12, feather: 0.2, reveal: "whole", cut: 0.5, showdata: false,
  fs: 1, fw: 1, fh: 1, fd: 1, fx: 0, fy: 0, fz: 0, labels: false
};

// 布尔型图层的键，对应设置面板里的复选框 id：L_<key>
export const LAYERS: LayerKey[] = ["skull", "brain", "muscles", "eyes", "outline", "hands"];

// 数值型滑杆的键，对应控件 id 与数值标签 id：<key> 与 <key>v
export const SLIDERS = ["bright", "real", "feather", "cut", "fs", "fw", "fh", "fd", "fx", "fy", "fz"] as const;

// 各层在 X 光模式下的发光增益，避免多层叠加后整片发白
export const XRAY_GAIN: Record<string, number> = { outline: 0.55, muscles: 0.5, cerebrum: 0.36, hindbrain: 0.6, eyes: 0.9 };

// 手部 21 个关键点之间的指骨连线（每组为一个骨段）
export const BONES: [number, number][] = [[1,2],[2,3],[3,4],[5,6],[6,7],[7,8],[9,10],[10,11],[11,12],[13,14],[14,15],[15,16],[17,18],[18,19],[19,20]];

// 头部大致中心，用于判断标签所在面是否朝向镜头（单位：脑袋局部坐标 cm）
export const HEAD_C = [0, 3.2, -4.8];

// 标签文字颜色，按所属图层取色
export const LABEL_COLOR: Record<string, string> = { skull: "#d9f0ff", brain: "#ffc2d6", muscles: "#ffb3aa", eyes: "#fff3a8", hands: "#d9f0ff" };
