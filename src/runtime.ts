// 跨模块共享的可变运行时容器。
// 这里只放「运行期会被替换或修改」的引用与数值，不放任何业务逻辑，
// 这样各模块可以自由读写同一份状态，又不会形成循环依赖。
import type * as THREE_NS from "three";
import type { HeadMesh } from "./types";

export interface ViewState {
  THREE: typeof THREE_NS | null;
  renderer: THREE_NS.WebGLRenderer | null;
  headScene: THREE_NS.Scene | null;
  handScene: THREE_NS.Scene | null;
  cam: THREE_NS.PerspectiveCamera | null;
  ortho: THREE_NS.OrthographicCamera | null;
  W: number;
  H: number;
  baseProj: THREE_NS.Matrix4 | null;
}

export interface MeshEntryMap { [name: string]: HeadMesh; }

// 头部模型与追踪结果
export interface HeadState {
  group: THREE_NS.Group | null;
  jawPivot: THREE_NS.Group | null;
  meshes: MeshEntryMap;
  jawM: THREE_NS.Matrix4 | null;
  found: boolean;
  pos: THREE_NS.Vector3 | null;
  quat: THREE_NS.Quaternion | null;
  scl: THREE_NS.Vector3 | null;
  fitS: number;
  fitX: number;
  fitY: number;
  jaw: number;
}

// 单只手的装配结果
export interface HandRig {
  group: THREE_NS.Group;
  palm: THREE_NS.Mesh;
  bones: THREE_NS.Mesh[];
  pts: THREE_NS.Vector3[] | null;
  seen: number;
}

// 当前剖切平面状态（供着色器与标签共用）
export interface ClipState { on: number; x: number; y: number; w: number; }

export const view: ViewState = {
  THREE: null, renderer: null, headScene: null, handScene: null,
  cam: null, ortho: null, W: 640, H: 480, baseProj: null
};

export const head: HeadState = {
  group: null, jawPivot: null, meshes: {}, jawM: null,
  found: false, pos: null, quat: null, scl: null,
  fitS: 1, fitX: 0, fitY: 0, jaw: 0
};

export const hands: { rigs: HandRig[] } = { rigs: [] };

// 空闲展示态：为 true 时隐藏头部轮廓等只在实时画面里有意义的图层
export const idle = { on: false };

export const clip: ClipState = { on: 0, x: 1, y: 0, w: 0 };
