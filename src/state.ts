// 用户设置：唯一的状态来源，负责持久化、界面同步与控件事件绑定。
import { $ } from "./dom";
import { DEFAULTS, LAYERS, SLIDERS } from "./config";
import type { Settings } from "./types";

const STORAGE_KEY = "anatomylens_settings";

export const S: Settings = Object.assign({}, DEFAULTS);
try { Object.assign(S, JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}")); } catch (e) {}

export function save(): void { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(S)); } catch (e) {} }

// 把 S 回写到控件上（单向：状态 -> 界面）
export function syncUI(): void {
  for (const k of LAYERS) $<HTMLInputElement>("L_" + k).checked = S[k];
  for (const b of Array.from($("style").children)) (b as HTMLButtonElement).classList.toggle("on", (b as HTMLButtonElement).dataset.style === S.style);
  for (const k of SLIDERS) $<HTMLInputElement>(k).value = String(S[k]);
  for (const k of ["fs", "fw", "fh", "fd"]) $(k + "v").textContent = Math.round(S[k] * 100) + "%";
  for (const k of ["fx", "fy", "fz"]) $(k + "v").textContent = (S[k] > 0 ? "+" : "") + S[k].toFixed(1) + " cm";
  $("featherv").textContent = Math.round(S.feather * 100) + "%";
  $<HTMLInputElement>("labels").checked = S.labels;
  $<HTMLSelectElement>("reveal").value = S.reveal;
  $<HTMLInputElement>("showdata").checked = S.showdata;
  $("data").hidden = !S.showdata;
  $("cutrow").hidden = S.reveal === "whole";
  $("cutlabel").textContent = S.reveal === "lens" ? "Lens size" : "Cut position";
}

// 绑定控件事件。applyStyle 由材质模块提供，避免 state 反向依赖渲染层。
export function bindUI({ applyStyle }: { applyStyle: () => void }): void {
  for (const k of LAYERS) $<HTMLInputElement>("L_" + k).onchange = e => { S[k] = (e.target as HTMLInputElement).checked; save(); };
  for (const b of Array.from($("style").children)) {
    const btn = b as HTMLButtonElement;
    btn.onclick = () => { S.style = btn.dataset.style as Settings["style"]; save(); syncUI(); applyStyle(); };
  }
  for (const k of SLIDERS) $<HTMLInputElement>(k).oninput = e => { S[k] = parseFloat((e.target as HTMLInputElement).value); save(); syncUI(); };
  $<HTMLInputElement>("labels").onchange = e => { S.labels = (e.target as HTMLInputElement).checked; save(); };
  $<HTMLSelectElement>("reveal").onchange = e => { S.reveal = (e.target as HTMLSelectElement).value as Settings["reveal"]; S.cut = 0.5; save(); syncUI(); };
  $<HTMLInputElement>("showdata").onchange = e => { S.showdata = (e.target as HTMLInputElement).checked; save(); syncUI(); };
  $("fitreset").onclick = () => { S.fs = S.fw = S.fh = S.fd = 1; S.fx = S.fy = S.fz = 0; save(); syncUI(); };
  for (const b of Array.from(document.querySelectorAll("[data-preset]"))) {
    const btn = b as HTMLButtonElement;
    btn.onclick = () => {
      const p = btn.dataset.preset;
      S.skull = p === "skull" || p === "all"; S.brain = p === "brain" || p === "all";
      S.muscles = p === "muscles" || p === "all"; S.eyes = p !== "brain"; S.outline = true;
      save(); syncUI();
    };
  }
}
