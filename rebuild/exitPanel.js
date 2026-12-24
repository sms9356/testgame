// 2008 한국식 유도등의 빛나는 판 (함체는 assets/models/fac/SM_FAC_EXL{D,L,R}.glb · 글씨는 모델에 굽지 않는다)
//   EXLD 피난구유도등: 녹색 바탕 · 흰 그림과 '비상구' — 문 위. 화살표가 없다 (여기가 나가는 문이라는 뜻)
//   EXLL · EXLR 통로유도등: 흰 바탕 · 녹색 화살표와 '비상구' — 복도 · 계단참. L/R = 판을 마주 본 사람의 왼쪽 · 오른쪽
import * as THREE from '../vendor/three.module.js';

export const EXIT_DIR = Object.freeze({ 'fac/SM_FAC_EXLD': 0, 'fac/SM_FAC_EXLL': -1, 'fac/SM_FAC_EXLR': 1 });
export const PANEL = Object.freeze({ w: .394, h: .1815, y: .10375, z: .0328 });
const W = 512, H = 236, GREEN = '#0b8a46', WHITE = '#f3fbf2', PAPER = '#eef4ea';

// 문으로 뛰어나가는 사람 (100 × 100 칸 · 오른쪽을 본다): 머리 · 몸통 · 팔다리를 굵은 선으로
function runner(g) {
  const limb = (w, ...p) => { g.lineWidth = w; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
  g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.arc(63, 13, 9, 0, 7); g.fill();
  limb(17, 55, 32, 46, 53); limb(8, 58, 29, 73, 42, 87, 35); limb(8, 51, 29, 33, 32, 25, 47); limb(11, 48, 56, 66, 65, 61, 87, 69, 88); limb(11, 44, 56, 38, 76, 15, 82);
}
// 문틀 안쪽은 밝은 면: 사람은 문에 걸친 만큼 색이 뒤집힌다
function picto(g, x, y, s, fg, bg, dir) {
  g.save(); g.translate(x + (dir < 0 ? s : 0), y); g.scale((dir < 0 ? -1 : 1) * s / 100, s / 100); g.fillStyle = g.strokeStyle = fg; runner(g);
  g.beginPath(); g.rect(52, -2, 50, 104); g.fill(); g.save(); g.clip(); g.fillStyle = g.strokeStyle = bg; runner(g); g.restore(); g.restore();
}
function arrow(g, x, y, s, dir, fg) {
  g.save(); g.translate(x, y); g.scale(dir * s, s); g.fillStyle = fg; g.beginPath(); g.moveTo(.5, 0); g.lineTo(.02, -.46); g.lineTo(.02, -.17); g.lineTo(-.5, -.17); g.lineTo(-.5, .17); g.lineTo(.02, .17); g.lineTo(.02, .46); g.closePath(); g.fill(); g.restore();
}
export function drawExitPanel(g, dir) {
  const door = !dir, fg = door ? WHITE : GREEN, bg = door ? GREEN : PAPER; g.fillStyle = bg; g.fillRect(0, 0, W, H); g.textAlign = 'center'; g.textBaseline = 'middle';
  const word = (x, a, b) => { g.fillStyle = fg; g.font = `bold ${a}px "Malgun Gothic", "Noto Sans KR", sans-serif`; g.fillText('비상구', x, 96); g.font = `bold ${b}px Arial, sans-serif`; g.fillText('E X I T', x, 178); };
  if (door) { picto(g, 34, 34, 168, fg, bg, 1); word(356, 88, 40); }
  else { picto(g, dir > 0 ? 24 : W - 24 - 124, 56, 124, fg, bg, dir); word(W / 2 + dir * 4, 66, 32); arrow(g, W / 2 + dir * 186, H / 2, 92, dir, fg); }
  // 형광등이 뒤에서 비추는 판: 가운데가 조금 밝고 가장자리가 어둡다 · 오래된 판의 누런 기
  const v = g.createRadialGradient(W / 2, H / 2, 60, W / 2, H / 2, 300); v.addColorStop(0, 'rgba(255,255,235,.10)'); v.addColorStop(.6, 'rgba(120,110,60,.05)'); v.addColorStop(1, 'rgba(10,20,8,.34)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
}
const mats = {};
export function exitPanelMaterial(dir) {
  if (mats[dir]) return mats[dir]; const c = document.createElement('canvas'); c.width = W; c.height = H; drawExitPanel(c.getContext('2d'), dir);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return mats[dir] = Object.assign(new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: dir ? .55 : .85, roughness: .38 }), { name: 'MI_FAC_EXIT_PANEL' });
}
// 모델을 읽은 뒤 한 번 (rebuild/modelRetex.js): 함체 앞에 빛나는 판을 붙인다
export function addExitPanel(name, scene) {
  const dir = EXIT_DIR[name]; if (dir === undefined || typeof document === 'undefined') return false;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(PANEL.w, PANEL.h), exitPanelMaterial(dir)); m.position.set(0, PANEL.y, PANEL.z); m.name = 'exit_panel'; scene.add(m); return true;
}
