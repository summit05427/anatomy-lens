// 中英双语：所有界面文案集中在这里，DOM 通过 data-i18n 声明，画布标签通过 tLabel 查询。
export type Lang = "en" | "zh";

const STORAGE_KEY = "anatomylens_lang";

function detect(): Lang {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved === "en" || saved === "zh") return saved;
  return /^zh/i.test(navigator.language || "") ? "zh" : "en";
}

let lang: Lang = detect();

type Dict = Record<string, string>;

const EN: Dict = {
  "intro.desc": "See the skull, brain and muscles inside your own head, tracked live through your camera. Hold a hand up to see its bones.",
  "intro.start": "Start camera",
  "panel.layers": "Layers",
  "preset.skull": "Skull",
  "preset.brain": "Brain",
  "preset.muscles": "Muscles",
  "preset.all": "Everything",
  "layer.skull": "Skull",
  "layer.brain": "Brain",
  "layer.muscles": "Muscles",
  "layer.eyes": "Eyes",
  "layer.outline": "Head outline",
  "layer.hands": "Hand bones",
  "layer.labels": "Show labels",
  "panel.look": "Look",
  "style.xray": "X-ray",
  "style.solid": "Solid",
  "look.brightness": "Brightness",
  "panel.mixed": "Mixed reality",
  "mixed.real": "Real me showing through",
  "mixed.feather": "Edge feather",
  "mixed.reveal": "Reveal",
  "reveal.whole": "Whole head",
  "reveal.left": "Left half only",
  "reveal.right": "Right half only",
  "reveal.top": "Top of the head only",
  "reveal.bottom": "Lower face only",
  "reveal.lens": "X-ray lens (follows your fingertip)",
  "reveal.cut": "Cut position",
  "reveal.lensSize": "Lens size",
  "panel.fit": "Fit to my head",
  "fit.size": "Overall size",
  "fit.width": "Width",
  "fit.height": "Height",
  "fit.depth": "Depth",
  "fit.leftRight": "Left / right",
  "fit.upDown": "Up / down",
  "fit.fwdBack": "Forward / back",
  "fit.reset": "Reset fit",
  "fit.tip": "Tip: pick the Solid look and set \"Real me showing through\" to about half, then line the skull up with your face.",
  "panel.data": "Diagnostics",
  "data.show": "Show tracking data",
  "note.device": "The anatomy is a real 3D dataset of one adult, scaled and pinned to your head. It shows where structures typically sit, not a scan of you, and it is not a medical tool. Video is processed on this computer and never uploaded.",
  "note.credits": "Anatomy models: BodyParts3D, © The Database Center for Life Science, licensed under CC Attribution-Share Alike 2.1 Japan. Models were simplified and re-aligned.",
  "ui.collapse": "Collapse panel",
  "ui.expand": "Expand panel",
  "ui.language": "Switch language",
  "err.cameraBlocked": "Camera blocked. Allow camera access for this page and start again.",
  "err.noCamera": "This browser will not give this page a camera. Try Chrome or Edge.",
  "err.load": "Could not load the {stage}: {msg}",
  "err.tracker": "The tracker hit an error: {msg}",
  "loader.title": "Loading",
  "loader.stage": "Loading {stage}…",
  "stage.camera": "camera",
  "stage.engine": "3D engine",
  "stage.trackers": "trackers",
  "hud.face": "face",
  "hud.tracked": "{n} points tracked",
  "hud.notFound": "not found",
  "hud.distance": "distance",
  "hud.estimate": "{cm} cm (estimate)",
  "hud.angles": "head angles",
  "hud.jaw": "jaw open",
  "hud.hands": "hands",
  "hud.indexTip": "index fingertip",
  "hud.layers": "layers",
  "hud.speed": "speed",
  "hud.fps": "{n} frames/s",
  "hud.none": "none",
  "diag.skull": "skull",
  "diag.brain": "brain",
  "diag.muscles": "muscles",
  "diag.eyes": "eyes",
  "diag.outline": "outline",
  "diag.hands": "hands"
};

const ZH: Dict = {
  "intro.desc": "透过摄像头实时看到自己头骨、脑与肌肉的位置。抬起手，还能看到手指的骨骼。",
  "intro.start": "启动摄像头",
  "panel.layers": "图层",
  "preset.skull": "颅骨",
  "preset.brain": "脑",
  "preset.muscles": "肌肉",
  "preset.all": "全部",
  "layer.skull": "颅骨",
  "layer.brain": "脑",
  "layer.muscles": "肌肉",
  "layer.eyes": "眼球",
  "layer.outline": "头部轮廓",
  "layer.hands": "手部骨骼",
  "layer.labels": "显示标注",
  "panel.look": "外观",
  "style.xray": "X 光",
  "style.solid": "实体",
  "look.brightness": "亮度",
  "panel.mixed": "虚实混合",
  "mixed.real": "真实画面透出",
  "mixed.feather": "边缘柔化",
  "mixed.reveal": "揭示方式",
  "reveal.whole": "完整头部",
  "reveal.left": "仅左半",
  "reveal.right": "仅右半",
  "reveal.top": "仅头顶",
  "reveal.bottom": "仅下半脸",
  "reveal.lens": "X 光镜片（跟随指尖）",
  "reveal.cut": "剖切位置",
  "reveal.lensSize": "镜片大小",
  "panel.fit": "贴合我的头部",
  "fit.size": "整体大小",
  "fit.width": "宽度",
  "fit.height": "高度",
  "fit.depth": "深度",
  "fit.leftRight": "左右",
  "fit.upDown": "上下",
  "fit.fwdBack": "前后",
  "fit.reset": "重置贴合",
  "fit.tip": "提示：先切到「实体」，把「真实画面透出」调到一半左右，再让颅骨与自己的脸对齐。",
  "panel.data": "诊断",
  "data.show": "显示追踪数据",
  "note.device": "解剖模型来自一名成年人的真实三维数据集，被整体缩放并对齐到你的头部。它展示结构的常见位置，不是对你本人的扫描，也不构成医疗工具。视频只在本机处理，不会上传。",
  "note.credits": "解剖模型：BodyParts3D，© The Database Center for Life Science，依据 CC Attribution-Share Alike 2.1 Japan 许可使用；模型经过简化与重新对齐。",
  "ui.collapse": "收起面板",
  "ui.expand": "展开面板",
  "ui.language": "切换语言",
  "err.cameraBlocked": "摄像头被拒绝。请为本页面允许摄像头权限后重新启动。",
  "err.noCamera": "当前浏览器不允许本页面使用摄像头，请使用 Chrome 或 Edge。",
  "err.load": "无法加载{stage}：{msg}",
  "err.tracker": "追踪器出错：{msg}",
  "loader.title": "加载中",
  "loader.stage": "正在加载 {stage}…",
  "stage.camera": "摄像头",
  "stage.engine": "3D 引擎",
  "stage.trackers": "追踪器",
  "hud.face": "人脸",
  "hud.tracked": "{n} 个点",
  "hud.notFound": "未检测到",
  "hud.distance": "距离",
  "hud.estimate": "{cm} cm（估算）",
  "hud.angles": "头部角度",
  "hud.jaw": "张嘴程度",
  "hud.hands": "手部",
  "hud.indexTip": "食指尖",
  "hud.layers": "图层",
  "hud.speed": "帧率",
  "hud.fps": "{n} 帧/秒",
  "hud.none": "无",
  "diag.skull": "颅骨",
  "diag.brain": "脑",
  "diag.muscles": "肌肉",
  "diag.eyes": "眼球",
  "diag.outline": "轮廓",
  "diag.hands": "手骨"
};

const DICT: Record<Lang, Dict> = { en: EN, zh: ZH };

export function getLang(): Lang { return lang; }

export function t(key: string): string {
  return (DICT[lang] && DICT[lang][key]) || EN[key] || key;
}

// 带占位符的文案：tf("err.load", { stage: "3D 引擎", msg: "..." })
export function tf(key: string, vars: Record<string, string | number>): string {
  return t(key).replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ""));
}

// 画布里的解剖标签：按英文原名映射到中文
const LABEL_ZH: Dict = {
  "Frontal bone": "额骨",
  "Parietal bone": "顶骨",
  "Temporal bone": "颞骨",
  "Occipital bone": "枕骨",
  "Nasal bone": "鼻骨",
  "Zygomatic bone (cheekbone)": "颧骨",
  "Maxilla (upper jaw)": "上颌骨",
  "Teeth": "牙齿",
  "Mandible (lower jaw)": "下颌骨",
  "Eyeball": "眼球",
  "Frontal lobe": "额叶",
  "Parietal lobe": "顶叶",
  "Temporal lobe": "颞叶",
  "Occipital lobe": "枕叶",
  "Cerebellum": "小脑",
  "Pons (brainstem)": "脑桥",
  "Medulla oblongata": "延髓",
  "Frontalis": "额肌",
  "Temporalis": "颞肌",
  "Orbicularis oculi": "眼轮匝肌",
  "Nasalis": "鼻肌",
  "Zygomaticus major": "颧大肌",
  "Masseter": "咬肌",
  "Orbicularis oris": "口轮匝肌",
  "Depressor anguli oris": "降口角肌",
  "Mentalis": "颏肌",
  "Distal phalanx": "远节指骨",
  "Middle phalanx": "中节指骨",
  "Proximal phalanx": "近节指骨",
  "Metacarpal": "掌骨",
  "Carpal bones (wrist)": "腕骨",
  "right": "右手",
  "left": "左手",
  "none": "无"
};

export function tLabel(en: string): string {
  return lang === "zh" ? (LABEL_ZH[en] || en) : en;
}

// 把 data-i18n 标注的静态文案写回 DOM
export function applyI18n(): void {
  document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
  for (const el of Array.from(document.querySelectorAll<HTMLElement>("[data-i18n]"))) {
    el.textContent = t(el.dataset.i18n as string);
  }
  for (const el of Array.from(document.querySelectorAll<HTMLElement>("[data-i18n-label]"))) {
    el.setAttribute("aria-label", t(el.dataset.i18nLabel as string));
    el.setAttribute("title", t(el.dataset.i18nLabel as string));
  }
  const btn = document.getElementById("lang");
  if (btn) btn.textContent = lang === "zh" ? "EN" : "中文";
}

export function setLang(next: Lang, onChange?: () => void): void {
  lang = next;
  try { localStorage.setItem(STORAGE_KEY, lang); } catch (e) {}
  applyI18n();
  if (onChange) onChange();
}

export function bindLangToggle(btn: HTMLElement, onChange?: () => void): void {
  btn.addEventListener("click", () => setLang(lang === "zh" ? "en" : "zh", onChange));
  applyI18n();
}
