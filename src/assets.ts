// 模型数据：元信息与量化网格全部来自 meshdata.ts（由原单文件拆出）。
import type * as THREE_NS from "three";
import { MESH_META, MESH_BASE64 } from "./assets/meshdata";
import type { MeshMeta } from "./types";

export const META: MeshMeta = MESH_META;

// 用于把模型钉到脸上的 13 个面部关键点编号
export const FIT_IDS: number[] = Object.keys(META.fit).map(Number);

// 把 16 位量化的顶点还原为 Float32 位置，并组装成 BufferGeometry。
// 注意：依赖数据本身满足 offV 为偶数、每个网格顶点数 < 65536（Uint16 索引上限）。
export function decodeMeshes(THREE: typeof THREE_NS): Record<string, THREE_NS.BufferGeometry> {
  const bin = atob(MESH_BASE64.trim());
  const u8 = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  const out: Record<string, THREE_NS.BufferGeometry> = {};
  const buf = u8.buffer as ArrayBuffer;
  for (const m of META.meshes) {
    const q = new Uint16Array(buf, m.offV, m.nv * 3), pos = new Float32Array(m.nv * 3);
    for (let i = 0; i < q.length; i++) pos[i] = m.min[i % 3] + q[i] / 65535 * m.size[i % 3];
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setIndex(new THREE.BufferAttribute(new Uint16Array(buf, m.offI, m.ni).slice(), 1));
    geo.computeVertexNormals();
    out[m.name] = geo;
  }
  return out;
}
