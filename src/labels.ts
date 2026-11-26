// 标签：把解剖标签投影到屏幕，做背面/剖切剔除，并排成两列避免重叠。
import type * as THREE_NS from "three";
import { view, head, hands, clip } from "./runtime";
import { META } from "./assets";
import { S } from "./state";
import { HEAD_C, LABEL_COLOR } from "./config";
import { tLabel } from "./i18n";

export interface Lens { x: number; y: number; r: number; }

const labelState: Record<string, any> = {};   // text -> { side, wy, rank }，让标签平滑滑动而不是跳变
let lp!: THREE_NS.Vector3, ln!: THREE_NS.Vector3, lc!: THREE_NS.Vector3;
let frameNo = 0, headSplit = 0;

export function initLabelMath(THREE: typeof THREE_NS): void {
  lp = new THREE.Vector3(); ln = new THREE.Vector3(); lc = new THREE.Vector3();
}

// head/view-space point -> heads-up layer pixels (mirrored like the picture)
function toScreen(v: THREE_NS.Vector3): { x: number; y: number } {
  const W = view.W, H = view.H;
  lc.copy(v).applyMatrix4(view.cam.projectionMatrix);
  return { x: W - (lc.x + 1) / 2 * W, y: (1 - lc.y) / 2 * H };
}

function collectHeadLabels(lens: Lens | null): any[] {
  const out: any[] = [], solid = S.style === "solid", M = head.group.matrix;
  for (const L of META.labels) {
    if (!S[L.layer]) continue;
    if (solid && S.muscles && (L.layer === "skull" || L.layer === "brain")) continue;   // hidden under the muscles
    if (solid && S.skull && L.layer === "brain") continue;                               // hidden inside the skull
    let best: any = null;
    for (const p of L.pts) {
      lp.fromArray(p); if (L.jaw) lp.applyMatrix4(head.jawM);
      if (clip.on && clip.x * lp.x + clip.y * lp.y < clip.w) continue;   // cut away
      ln.set(lp.x - HEAD_C[0], lp.y - HEAD_C[1], lp.z - HEAD_C[2]).transformDirection(M);
      lp.applyMatrix4(M);
      const facing = -(ln.x * lp.x + ln.y * lp.y + ln.z * lp.z) / (lp.length() || 1);
      if (solid && facing < 0.12) continue;                                                // on the far side
      const s = toScreen(lp);
      if (lens && Math.hypot(s.x - lens.x, s.y - lens.y) > lens.r) continue;
      if (!best || facing > best.facing) best = { text: tLabel(L.t), color: LABEL_COLOR[L.layer], ax: s.x, ay: s.y, facing };
    }
    if (best) out.push(best);
  }
  return out;
}

function layoutLabels(g: CanvasRenderingContext2D, items: any[], cx: number, halfWidth: number, key: string, splitX?: number): void {
  const W = view.W, H = view.H;
  if (splitX === undefined) splitX = cx;            // where "left of the subject" ends and "right" begins
  // two columns beside the subject; each label joins the column on its own side, then they are spread so none overlap
  const cols: { left: any[]; right: any[] } = { left: [], right: [] };
  for (const it of items) {
    const st = labelState[key + it.text] || (labelState[key + it.text] = { side: it.ax < splitX ? "left" : "right", y: null, seen: 0 });
    if (st.side === "left" && it.ax > splitX + halfWidth * 0.15) st.side = "right";
    else if (st.side === "right" && it.ax < splitX - halfWidth * 0.15) st.side = "left";
    it.st = st; cols[st.side as "left" | "right"].push(it);
  }
  g.font = "600 12.5px system-ui,-apple-system,Segoe UI,Roboto,sans-serif"; g.textBaseline = "middle"; g.lineJoin = "round";
  for (const side of ["left", "right"] as const) {
    const list = cols[side], gap = 18;
    // Smooth each label's wanted height, and keep last frame's order unless two labels are clearly the other way round,
    // so labels neither overlap nor flicker between slots.
    for (const it of list) {
      const st = it.st;
      if (st.wy === undefined || frameNo - st.seen > 3) { st.wy = it.ay; st.rank = undefined; } else st.wy += (it.ay - st.wy) * 0.5;
      st.seen = frameNo;
    }
    list.sort((p, q) => (p.st.rank === undefined || q.st.rank === undefined || p.st.side !== p.st.rankSide || q.st.side !== q.st.rankSide)
                        ? p.st.wy - q.st.wy : p.st.rank - q.st.rank);
    for (let swapped = true, guard = 0; swapped && guard < 40; guard++) {
      swapped = false;
      for (let i = 0; i + 1 < list.length; i++)
        if (list[i].st.wy > list[i + 1].st.wy + 7) { const tmp = list[i]; list[i] = list[i + 1]; list[i + 1] = tmp; swapped = true; }
    }
    list.forEach((it, i) => { it.st.rank = i; it.st.rankSide = side; });
    let prev = -1e9;
    for (const it of list) { it.ty = Math.max(it.st.wy, prev + gap); prev = it.ty; }
    const over = prev - (H - 12); if (over > 0) for (const it of list) it.ty -= over;      // keep the stack on screen
    const under = list.length ? 12 - list[0].ty : 0; if (under > 0) for (const it of list) it.ty += under;
    // 按本列最长文字宽度收边，避免长标签被舞台左右边缘裁掉
    const maxW = list.reduce((m, it) => Math.max(m, g.measureText(it.text).width), 0);
    const tx = side === "left" ? Math.max(8 + maxW, cx - halfWidth - 22)
                               : Math.min(W - 8 - maxW, cx + halfWidth + 22);
    for (const it of list) {
      const y = it.ty;
      g.strokeStyle = it.color; g.globalAlpha = 0.75; g.lineWidth = 1;
      g.beginPath(); g.moveTo(it.ax, it.ay); g.lineTo(tx + (side === "left" ? 5 : -5), y); g.stroke();
      g.globalAlpha = 1; g.fillStyle = it.color; g.beginPath(); g.arc(it.ax, it.ay, 2.6, 0, 6.3); g.fill();
      g.textAlign = side === "left" ? "right" : "left";
      g.strokeStyle = "rgba(4,7,13,.9)"; g.lineWidth = 3.5; g.strokeText(it.text, tx, y);
      g.fillText(it.text, tx, y);
    }
  }
}

export function drawLabels(g: CanvasRenderingContext2D, lens: Lens | null): void {
  const W = view.W, H = view.H;
  frameNo++;
  let hx = W / 2, halfW = W * 0.16;
  if (head.found && head.group.visible) {
    lp.fromArray(HEAD_C).applyMatrix4(head.group.matrix);
    const c = toScreen(lp); lp.x += 10.5 * S.fs * S.fw; const e = toScreen(lp);
    hx = c.x; halfW = Math.abs(e.x - c.x);
    const items = collectHeadLabels(lens);
    // when the head is turned most points sit on one side, so split nearer the middle of the points to balance the columns
    const xs = items.map(it => it.ax).sort((a, b) => a - b), med = xs.length ? xs[xs.length >> 1] : hx;
    headSplit += ((hx + med) / 2 - headSplit) * 0.2;
    layoutLabels(g, items, hx, halfW, "h:", headSplit);
  }
  if (S.hands) hands.rigs.forEach((rig, i) => {
    if (!rig.group.visible || !rig.pts) return;
    const P = rig.pts, at = (a: number, b: number, k: number) => ({ ax: W - (P[a].x + (P[b].x - P[a].x) * k), ay: H - (P[a].y + (P[b].y - P[a].y) * k) });
    const items = [["Distal phalanx", 11, 12, 0.5], ["Middle phalanx", 10, 11, 0.5], ["Proximal phalanx", 9, 10, 0.5],
                   ["Metacarpal", 0, 9, 0.62], ["Carpal bones (wrist)", 0, 9, 0.1]]
      .map(([text, a, b, k]) => Object.assign({ text: tLabel(text as string), color: LABEL_COLOR.hands }, at(a as number, b as number, k as number)))
      .filter(it => !lens || Math.hypot(it.ax - lens.x, it.ay - lens.y) <= lens.r);
    let lo = 1e9, hi = -1e9; for (const p of P) { lo = Math.min(lo, W - p.x); hi = Math.max(hi, W - p.x); }
    // put all of a hand's labels on its outer side, away from the head
    const mid = (lo + hi) / 2, outerRight = mid > hx, far = outerRight ? lo - 1e4 : hi + 1e4;
    layoutLabels(g, items, far, outerRight ? hi - far : far - lo, "hand" + i + ":");
  });
}
