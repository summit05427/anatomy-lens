// 关键数据契约：扩展时先看这里，不必翻实现。
export type LayerKey = "skull" | "brain" | "muscles" | "eyes" | "outline" | "hands";

export interface MeshEntry {
  name: string;
  nv: number;                 // 顶点数
  ni: number;                 // 索引数
  min: number[];              // 量化反解的下界（每轴）
  size: number[];             // 量化反解的跨度（每轴）
  offV: number;               // 顶点数据在二进制中的字节偏移
  offI: number;               // 索引数据在二进制中的字节偏移
}

export interface LabelDef {
  t: string;                  // 标签文字
  layer: LayerKey;
  jaw: number;                // 是否需要跟随下颌
  pts: number[][];            // 候选锚点（局部坐标 cm）
}

export interface MeshMeta {
  labels: LabelDef[];
  meshes: MeshEntry[];
  jawPivot: [number, number, number];
  demoHand: number[][];
  fit: Record<string, [number, number, number]>;   // 面部关键点编号 -> 模型局部坐标
}

export interface Settings {
  skull: boolean; brain: boolean; muscles: boolean; eyes: boolean; outline: boolean; hands: boolean;
  style: "xray" | "solid";
  bright: number; real: number; feather: number; cut: number;
  reveal: "whole" | "left" | "right" | "top" | "bottom" | "lens";
  showdata: boolean; labels: boolean;
  fs: number; fw: number; fh: number; fd: number; fx: number; fy: number; fz: number;
  [key: string]: any;         // 允许按图层键动态读写（如 S[layer]）
}

export interface HeadMesh {
  mesh: any;                  // THREE.Mesh
  layer: string;
  fixedMode?: number;
}
