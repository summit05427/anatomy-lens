// 极薄的 DOM 访问层，避免每个模块重复写 getElementById 与状态栏逻辑。
export const $ = <T extends HTMLElement = HTMLElement>(id: string): T => document.getElementById(id) as T;

export const statusEl = $("status");
export const video = $<HTMLVideoElement>("video");
export const stage = $("stage");

export function setStatus(text: string, cls?: string): void {
  statusEl.textContent = text;
  statusEl.className = cls || "";
}
