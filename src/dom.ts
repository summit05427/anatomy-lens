// 极薄的 DOM 访问层，避免每个模块重复写 getElementById 与状态栏逻辑。
export const $ = <T extends HTMLElement = HTMLElement>(id: string): T => document.getElementById(id) as T;

export const statusEl = $("status");
export const video = $<HTMLVideoElement>("video");
export const stage = $("stage");

// 状态行只用于报错：正常流程不再显示提示文案，避免干扰舞台
export function setStatus(text: string, cls?: string): void {
  const bad = cls === "bad";
  statusEl.textContent = bad ? text : "";
  statusEl.className = cls || "";
  statusEl.hidden = !bad;
}
