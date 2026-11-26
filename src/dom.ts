// 极薄的 DOM 访问层，避免每个模块重复写 getElementById 与状态栏逻辑。
import { t, tf } from "./i18n";

export const $ = <T extends HTMLElement = HTMLElement>(id: string): T => document.getElementById(id) as T;

export const statusEl = $("status");
export const video = $<HTMLVideoElement>("video");
export const stage = $("stage");

const loaderEl = $("loader");
const loaderStageEl = $("loaderStage");

// 状态行只用于报错：正常流程不再显示提示文案，避免干扰舞台
export function setStatus(text: string, cls?: string): void {
  const bad = cls === "bad";
  statusEl.textContent = bad ? text : "";
  statusEl.className = cls || "";
  statusEl.hidden = !bad;
}

// 侧栏加载状态：stageKey 取自 i18n 的 stage.*（如 stage.engine）
export function showLoader(stageKey?: string): void {
  loaderStageEl.textContent = stageKey ? tf("loader.stage", { stage: t(stageKey) }) : "";
  loaderEl.setAttribute("aria-busy", "true");
  loaderEl.hidden = false;
}

export function hideLoader(): void {
  loaderEl.setAttribute("aria-busy", "false");
  loaderEl.hidden = true;
}
