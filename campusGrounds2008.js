// 2008년 10월 밤 · 캠퍼스 바깥마당 마감 (외부 팀): 흙 운동장 트랙 · 붉은 벽돌 담장 + 철망 · 교명석 · 현수막 · 등하교 안전 표지 ·
//   교직원 주차장(2008년식 무상표 박스형 승용차 · 승합차) · 은행나무(10월 노란 잎) · 향나무 · 낙엽 · 분리수거장.
//   ── 모두 InstancedMesh / 합친 메시 · 공용 재질 · 그림자 드리우는 조명 없음. 인도(window.__pathNET) · 금지 구역 · 충돌 상자 · 조사 지점은 피한다.
import * as THREE from './vendor/three.module.js';
import { mergeGeometries } from './vendor/addons/utils/BufferGeometryUtils.js';
import * as PT from './rebuild/periodTex.js?v=561';
import { outTex, OUT_TILE } from './outdoorTex.js?v=561';
import { carParts, carPaintUV, carMaterials, plateGeometryFor } from './carKit.js?v=561';
import { clutterKit } from './decorKit.js?v=561';   // 소품 사실감: 은행잎 · 나무껍질 · 향나무 · 차 도장 텍스처 (모듈 캐시 한 벌)
import { out08Instances, out08Mat, texBoxes, placeMatrix } from './outdoorModels.js?v=561';
import { LAMPS } from './streetPlan.js?v=561';
import { vegFromInstanced, installVegTick } from './vegModels.js?v=561';

const S = (c, r = .7, m = 0, e) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...(e || {}) });
const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
// 옛 체육관(x 27.4~48.6, z 11.8~37.2) · 옛 야외농구장(z 37.6~54.2) 터: 건물 · 코트를 옮긴 뒤 인도 연석에 둘러싸인 빈 잔디만 남았다
//   → 2008년 학교 숲 쉼터: 국화 화단 2 · 등나무 그늘막(퍼걸러) + 마주 보는 벤치 2 · 디딤돌 · 기증 표석 · 둘레 은행나무 · 향나무
//   (메시 하나 · 정점 색 · 그림자 없음 — clutterKit, 나무는 기존 은행나무/향나무 인스턴스에 더한다)
export const LAWN_GARDEN = { bedA: [40, 21.5], bedB: [40, 30.0], perg: [40, 41.5] };
export const LAWN_TREES = [[34.0, 17.5], [46.5, 17.5], [34.0, 34.5], [46.5, 34.5], [34.5, 49.5], [43.5, 49.5]];
export const LAWN_JUNIPER = [[35.6, 25.8], [44.4, 25.8]];
let seed = 20081012; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };

// 현수막 (흰 천 · 붉은 · 남색 글씨)
function bannerTex(lines, accent = '#b0201c') {
  return canvasTex(1024, 192, (g, w, h) => {
    g.fillStyle = '#efece2'; g.fillRect(0, 0, w, h); g.fillStyle = accent; g.fillRect(0, 0, w, 14); g.fillRect(0, h - 14, w, 14);
    g.textAlign = 'center'; g.fillStyle = accent; g.font = 'bold 64px "Noto Sans KR", sans-serif'; g.fillText(lines[0], w / 2, 90, w - 60);
    g.fillStyle = '#1c2a5a'; g.font = 'bold 36px "Noto Sans KR", sans-serif'; g.fillText(lines[1], w / 2, 150, w - 60);
    g.fillStyle = 'rgba(80,70,50,.18)'; for (let i = 0; i < 6; i++) g.fillRect(rnd() * w, 0, 2, h);   // 접힌 주름
  });
}
function signTex(draw, w = 256, h = 256) { return canvasTex(w, h, draw); }

export function installCampusGrounds({ scene, world, floors, footprints = [] }) {
  const OUT = world.OUT || scene, F0 = floors[0], C = F0.col || (F0.col = []);
  const NET = window.__pathNET || [], KEEP = window.__pathKEEP || [];
  const spots = [...(world.props || []), ...(world.items || [])].filter(p => !p.floor && (p.pos || p.mesh)).map(p => { const v = p.pos || p.mesh.position; return [v.x, v.z]; });
  const onPath = (x, z, m = 0) => NET.some(r => x > r[0] - m && x < r[1] + m && z > r[2] - m && z < r[3] + m);
  const inBlock = (x, z, m = .3) => [...KEEP, ...footprints].some(b => x > b[0] - m && x < b[1] + m && z > b[2] - m && z < b[3] + m);
  const hitCol = (x, z, m = .35) => C.some(c => !c.off && c.x1 != null && x > c.x1 - m && x < c.x2 + m && z > c.z1 - m && z < c.z2 + m);
  const nearSpot = (x, z, r = 2.2) => spots.some(([sx, sz]) => Math.hypot(sx - x, sz - z) < r);
  const used = [];
  const free = (x, z, r = .5) => !onPath(x, z, r) && !inBlock(x, z, r * .6) && !hitCol(x, z, r) && !nearSpot(x, z) && !used.some(([ux, uz, ur]) => Math.hypot(ux - x, uz - z) < ur + r);
  const col = (x1, x2, z1, z2, h) => C.push({ x1, x2, z1, z2, h, grounds08: true });
  const root = new THREE.Group(); root.name = 'GROUNDS_2008'; root.userData.rbKeep = root.userData.facKeep = root.userData.facNew = true;
  const add = (g, m, shadow = false) => { const o = new THREE.Mesh(g, m); o.receiveShadow = true; o.castShadow = shadow; root.add(o); return o; };
  const info = {};

  // ── 1) 운동장 트랙: 붉은 우레탄 그대로 (예전엔 여기서 마사토 흙으로 덮어썼다 — 사용자 결정으로 되돌림). 트랙 재질은 world.js PB('track') 의
  //   assets/tex/track_* (Poly Haven rubberized_track CC0 를 Blender 에서 4m 한 칸으로 구움) · 흰 레인 선은 그대로, 안쪽 운동장만 마사토
  info.track = 0;

  // ── 2) 외곽 담장: 붉은 벽돌 + 위에 철망 (정문 좌우 남쪽 담) ──
  // 정문 서쪽 담(-114.5 ~ -4.5)의 충돌 상자는 중심점(-59.5, 70)이 제2주차장 정리 영역 안이라 시설 재건축 때 함께 지워졌다
  //   → 담 메시는 그대로라 플레이어 · 카메라가 담을 통과해 거리로 나갔다. 빠진 구간만 다시 세운다 (facKeep: 이후 정리에도 남는다)
  { const has = C.some(c => !c.off && c.x1 != null && c.x1 < -40 && c.x2 > -20 && c.z1 < 70 && c.z2 > 70);
    if (!has) { const r = { x1: -114.5, x2: -4.5, z1: 69.75, z2: 70.25, facKeep: true, grounds08: true }; C.push(r); (F0.walls || (F0.walls = [])).push(r); info.westWallCol = true; } }
  { let wallMat = null; scene.traverse(o => { if (!wallMat && o.isMesh && o.material && o.material.bumpScale === .015 && o.material.map) wallMat = o.material; });
    if (wallMat) { wallMat.map = outTex('wallbrick'); wallMat.normalMap = outTex('wallbrick', 'normal'); wallMat.bumpMap = null; wallMat.color.set(0xffffff); wallMat.roughness = .88; wallMat.needsUpdate = true; info.brick = true; }   // 실사 적벽돌 (brick_wall_10 CC0, boxMesh UV 1 = 4m 한 칸)
    // 철망: 담 위 0.9m · 2.5m 마다 ㄱ자 지주 (한 벌) + 마름모 철망 (알파 텍스처 한 장)
    const mWire = new THREE.MeshStandardMaterial({ color: 0xb0b4b4, map: outTex('chainlink', 'map', [.12 / OUT_TILE.chainlink, .12 / OUT_TILE.chainlink]), transparent: true, opacity: 2.2, alphaTest: .02, side: THREE.DoubleSide, roughness: .55, metalness: .45, depthWrite: false });   // 실사 철망 (ambientCG Fence006 CC0, UV 0.12m → 0.6m 한 칸) · opacity > 1: 멀리서도 회색 막으로
    const mPostW = S(0x3c4244, .5, .6); const wires = [], posts = [], Z = 70, Y0 = 2.8, H = .9;
    for (const [x1, x2] of [[-114.5, -5.3], [5.3, 114.5]]) {
      const g = new THREE.PlaneGeometry(x2 - x1, H); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (x2 - x1) / .12, uv.getY(i) * H / .12);
      g.translate((x1 + x2) / 2, Y0 + H / 2, Z); wires.push(g);
      for (let x = x1; x <= x2 + .01; x += 2.5) posts.push(new THREE.BoxGeometry(.05, H + .12, .05).translate(x, Y0 + H / 2, Z));
      posts.push(new THREE.BoxGeometry(x2 - x1, .03, .03).translate((x1 + x2) / 2, Y0 + H, Z));
    }
    add(mergeGeometries(wires), mWire); add(mergeGeometries(posts), mPostW);
    // 담쟁이 (10월: 붉게 물든 잎) — 안쪽 벽면 군데군데
    const ivyTex = canvasTex(256, 256, (g, w, h) => { for (let i = 0; i < 900; i++) { const x = rnd() * w, y = h - Math.pow(rnd(), .6) * h; g.fillStyle = ['#7a2a18', '#9a3a1c', '#5a4a1c', '#3c4a22', '#b0501e'][i % 5]; g.globalAlpha = .9; g.beginPath(); g.ellipse(x, y, 5 + rnd() * 4, 3 + rnd() * 3, rnd() * 3, 0, 7); g.fill(); } });
    const mIvy = new THREE.MeshStandardMaterial({ map: ivyTex, alphaTest: .4, transparent: false, side: THREE.DoubleSide, roughness: .85 });
    const ivy = []; for (const x of [-96, -78, -61, -44, -33, 19, 52, 66, 83, 101]) { const w = 2.5 + rnd() * 3, h = 1.6 + rnd() * 1.1; ivy.push(new THREE.PlaneGeometry(w, h).translate(x, h / 2, Z - .27)); }
    add(mergeGeometries(ivy), mIvy);
  }

  // ── 3) 교명석 (정문 안 서쪽) · 향나무 2 · 정문 바깥 등하교 안전 표지 ──
  const mStone = S(0x8a8478, .85), mDark = S(0x2a2c2e, .6, .3);
  { const x = -9.2, z = 68.3; if (!hitCol(x, z, .2)) {
      const base = new THREE.BoxGeometry(3.2, .35, 1.2).translate(x, .175, z), rock = new THREE.DodecahedronGeometry(1, 0).scale(1.45, .78, .42).translate(x, 1.05, z);
      add(mergeGeometries([base.toNonIndexed(), rock.index ? rock.toNonIndexed() : rock]), mStone, true);   // 정십이면체(Polyhedron)는 이미 non-indexed — toNonIndexed() 경고 방지
      const t = signTex((g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#1a1612'; g.font = 'bold 96px "Noto Serif KR", serif'; g.textAlign = 'center'; g.fillText('서린고등학교', w / 2, 120); g.font = '40px "Noto Serif KR", serif'; g.fillText('誠實 · 勤勉 · 創意', w / 2, 190); }, 1024, 224);
      const p = add(new THREE.PlaneGeometry(2.2, .48), new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: .9, polygonOffset: true, polygonOffsetFactor: -2 }));
      p.position.set(x, 1.12, z - .37); p.rotation.y = Math.PI;
      col(x - 1.6, x + 1.6, z - .6, z + .6); used.push([x, z, 1.8]); info.nameStone = true; } }
  // 등하교 안전 표지 (정문 바깥 · 인도 쪽): 원형 '30' 서행 + 등하교 안전 지도 판
  { const x = 6.4, z = 71.4; const pole = new THREE.CylinderGeometry(.04, .04, 2.6, 8).translate(x, 1.3, z);
    add(pole, mDark); col(x - .1, x + .1, z - .1, z + .1);
    const t1 = signTex((g, w, h) => { g.fillStyle = '#fff'; g.beginPath(); g.arc(128, 128, 124, 0, 7); g.fill(); g.strokeStyle = '#c81e1e'; g.lineWidth = 26; g.beginPath(); g.arc(128, 128, 108, 0, 7); g.stroke(); g.fillStyle = '#111'; g.font = 'bold 110px sans-serif'; g.textAlign = 'center'; g.fillText('30', 128, 166); });
    const p1 = add(new THREE.CircleGeometry(.32, 24), new THREE.MeshStandardMaterial({ map: t1, roughness: .6 })); p1.position.set(x, 2.35, z + .05);
    const t2 = signTex((g, w, h) => { g.fillStyle = '#f2d21c'; g.fillRect(0, 0, w, h); g.fillStyle = '#111'; g.textAlign = 'center'; g.font = 'bold 44px sans-serif'; g.fillText('등하교 안전 지도', w / 2, 58); g.font = 'bold 34px sans-serif'; g.fillText('학교 앞 서행 · 주정차 금지', w / 2, 108); g.font = '26px sans-serif'; g.fillText('07:30 ~ 08:30  /  16:30 ~ 22:00', w / 2, 150); }, 512, 176);
    const p2 = add(new THREE.PlaneGeometry(.9, .31), new THREE.MeshStandardMaterial({ map: t2, roughness: .6 })); p2.position.set(x, 1.8, z + .05); }

  // ── 4) 현수막 2: 바깥(거리 쪽) 수시 합격 · 안쪽(운동장 쪽) 축제 ──
  { const mk = (t, w, h, x, y, z, ry) => { const m = add(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: .95, side: THREE.FrontSide })); m.position.set(x, y, z); m.rotation.y = ry; };
    mk(bannerTex(['축  2009학년도 수시모집 합격', '3학년 김○○(○○대)  이○○(○○교대)  박○○(○○대)  외 27명  — 서린고등학교 동문회 —']), 8, 1.5, 14, 1.75, 69.71, Math.PI);
    mk(bannerTex(['제41회 서린제 · 10. 15(수) ~ 17(금)', '학교폭력 없는 행복한 학교 · 10월은 독서의 달'], '#1c4a8a'), 7, 1.3, -20, 1.75, 69.71, Math.PI);
    const ropes = [new THREE.BoxGeometry(.02, .02, .3).translate(10, 2.5, 69.8), new THREE.BoxGeometry(.02, .02, .3).translate(18, 2.5, 69.8)]; add(mergeGeometries(ropes), mDark); }

  // ── 5) 교직원 주차장 (옛 제1주차장 터, 정문 동쪽 · 남쪽 담장 밑): 아스팔트 + 흰 주차선 · 카 스토퍼 · 차량 7대 ──
  { const X1 = 17.5, X2 = 44.5, Z1 = 59.2, Z2 = 69.2, SL = 2.5, ZS = 63.9;   // 담장 쪽 한 줄 주차 (앞쪽은 통로 → 동쪽 산책로 · 남부 대로)
    const asp = canvasTex(1024, 384, (g, w, h) => { g.fillStyle = '#3a3a3a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { g.fillStyle = rnd() < .5 ? 'rgba(20,20,20,.5)' : 'rgba(110,108,100,.45)'; g.fillRect(rnd() * w, rnd() * h, 2, 2); }
      const sx = w / (X2 - X1), sz = h / (Z2 - Z1); g.fillStyle = 'rgba(232,228,214,.85)'; for (let x = X1 + .5; x <= X2 - .4; x += SL) g.fillRect((x - X1) * sx - 3, (ZS - Z1) * sz, 6, (Z2 - .2 - ZS) * sz); g.fillRect(4, (ZS - Z1) * sz, w - 8, 6);
      g.fillStyle = 'rgba(30,30,30,.35)'; for (let i = 0; i < 14; i++) { const x = rnd() * w, y = (ZS - Z1) * sz + rnd() * 120; g.beginPath(); g.ellipse(x, y, 30 + rnd() * 30, 14, 0, 0, 7); g.fill(); } });   // 기름 얼룩
    const lot = new THREE.PlaneGeometry(X2 - X1, Z2 - Z1); lot.rotateX(-Math.PI / 2); lot.translate((X1 + X2) / 2, .016, (Z1 + Z2) / 2);
    const aT = c => { const t = new THREE.TextureLoader().load(new URL(`./assets/tex/asphalt_${c}.webp`, import.meta.url).href); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set((X2 - X1) / 4, (Z2 - Z1) / 4); t.anisotropy = 8; return t; };   // 실사 아스팔트 요철 · 거칠기 (Poly Haven asphalt_02, CC0) — 색 · 주차선은 캔버스 그대로
    add(lot, new THREE.MeshStandardMaterial({ map: asp, normalMap: aT('normal'), roughnessMap: aT('rough'), roughness: 1, polygonOffset: true, polygonOffsetFactor: -1, userData: { surface: 'asphalt' } }));
    // 차량: 2008년식 세단 · 경차 해치백 · SUV (로고 · 상표 없음) — carKit 부품마다 InstancedMesh 1 (차체색은 인스턴스 색)
    const geo = { sedan: carParts('sedan'), mini: carParts('mini'), van: carParts('suv') };
    const CM = carMaterials(PT.shared('carPaint', PT.carPaint)); CM.glass.roughnessMap = PT.shared('screenRough', PT.screenRough);   // 유리: 짙은 색 + 먼지 · 물 얼룩 거칠기
    const slots = []; for (let x = X1 + .5 + SL / 2; x < X2 - .5; x += SL) slots.push(x);
    const pick = [['sedan', 0xd8d8d2], ['sedan', 0x2a2c30], ['van', 0xc8ccc8], ['mini', 0x22304a], ['sedan', 0x9aa0a6], null, ['sedan', 0x5a1c1c], null, ['mini', 0x3a5a7a], ['sedan', 0xd0ccc0]];
    const per = {}; let cars = 0;
    slots.forEach((x, i) => { const c = pick[i % pick.length]; const z = (ZS + Z2) / 2 + .05;
      if (!c || hitCol(x, z, .9) || nearSpot(x, z, 3)) return; (per[c[0]] ||= []).push([x, z, c[1], rnd() < .5 ? Math.PI / 2 : -Math.PI / 2]); cars++; });
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), Sc = new THREE.Vector3(1, 1, 1), Yv = new THREE.Vector3(0, 1, 0), col3 = new THREE.Color();
    const plates = []; let plateI = 7;   // 번호판: 차마다 다른 번호(아틀라스 칸) → 전부 한 메시로 합친다 (InstancedMesh 3 → 메시 1)
    for (const [k, L] of Object.entries(per)) { for (const [part, g0] of Object.entries(geo[k])) { if (part === 'plate') { L.forEach(([x, z, , ry]) => { Q.setFromAxisAngle(Yv, ry); P.set(x, 0, z); M.compose(P, Q, Sc); plates.push(plateGeometryFor(g0, plateI += 5).applyMatrix4(M)); }); continue; } const g = part === 'paint' ? carPaintUV(g0) : part === 'glass' ? PT.boxProjectUV(g0, 1.2) : g0; const im = new THREE.InstancedMesh(g, CM[part], L.length); im.castShadow = part === 'paint'; im.receiveShadow = part === 'paint';
        L.forEach(([x, z, c, ry], i) => { Q.setFromAxisAngle(Yv, ry); P.set(x, 0, z); M.compose(P, Q, Sc); im.setMatrixAt(i, M); if (part === 'paint') im.setColorAt(i, col3.set(c)); });
        im.computeBoundingSphere(); root.add(im); }
      L.forEach(([x, z]) => { col(x - 1, x + 1, z - 2.45, z + 2.45, 1.5); used.push([x, z, 2.6]); }); }
    if (plates.length) add(mergeGeometries(plates), CM.plate);
    // 카 스토퍼 (콘크리트) — 빈 칸 포함
    const stops = slots.map(x => new THREE.BoxGeometry(1.4, .12, .16).translate(x, .06, Z2 - .75)); add(mergeGeometries(stops), mStone);
    // 주차장 표지판
    const t = signTex((g, w, h) => { g.fillStyle = '#1c3a7a'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = 'bold 150px sans-serif'; g.textAlign = 'center'; g.fillText('P', 70, 170); g.font = 'bold 54px sans-serif'; g.fillText('교직원', 320, 100); g.fillText('주차장', 320, 175); g.font = '24px sans-serif'; g.fillText('외부 차량 주차 금지', w / 2, 232); }, 512, 256);
    const sp = add(new THREE.PlaneGeometry(1, .5), new THREE.MeshStandardMaterial({ map: t, roughness: .6 })); sp.position.set(X1 + .3, 1.9, Z1 + .5); sp.rotation.y = -Math.PI / 2;
    add(new THREE.CylinderGeometry(.04, .04, 2.2, 8).translate(X1 + .35, 1.1, Z1 + .5), mDark); col(X1 + .25, X1 + .45, Z1 + .4, Z1 + .6);
    info.cars = cars;
    // 분리수거장 (주차장 동쪽 끝 · 담장 밑): 슬래브 + 녹색 철망 칸막이 + 골강판 지붕 + 수거함 4 (캔 · 병 / 플라스틱 / 종이 / 일반)
    { const x0 = 47.2, z0 = 66.6; if (!hitCol(x0, z0, 1.6) && !onPath(x0, z0, 1.8) && !nearSpot(x0, z0, 2.5)) {
        const fr = [new THREE.BoxGeometry(4.2, .1, 2.2).translate(x0, .05, z0)]; for (const dx of [-2, 2]) for (const dz of [-1, 1]) fr.push(new THREE.BoxGeometry(.07, 2.3, .07).translate(x0 + dx, 1.15, z0 + dz));
        fr.push(new THREE.BoxGeometry(4.5, .05, 2.5).rotateX(.08).translate(x0, 2.35, z0)); add(mergeGeometries(fr), S(0x5c6a60, .6, .4), true);
        // 수거함 4 (11차 · 예전: 색만 다른 민 상자 4메시): 아틀라스 한 장(512 × 256 · 칸마다 앞면 라벨 · 투입구 · 몸통 · 뚜껑 색) + 한 메시
        const binC = ['#c8a020', '#2a6a9a', '#3a7a3a', '#5e6062'], binN = [['캔 · 병', 'CAN · BOTTLE'], ['플라스틱', 'PLASTIC'], ['종이', 'PAPER'], ['일반쓰레기', '종량제 봉투']];
        const binT = signTex((g, w, h) => { binC.forEach((c, i) => { const x = i * 128; g.fillStyle = c; g.fillRect(x, 0, 128, 224);
            g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x, 224, 128, 32); g.fillStyle = c; g.fillRect(x, 226, 128, 28); g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x, 226, 128, 28);   // 뚜껑 (조금 어둡게)
            g.fillStyle = '#141414'; g.fillRect(x + 18, 18, 92, 26); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x + 18, 18, 92, 3);   // 투입구
            g.fillStyle = '#f2f0e8'; g.fillRect(x + 12, 64, 104, 70); g.fillStyle = '#1a1a1a'; g.textAlign = 'center'; g.font = 'bold 22px "Noto Sans KR", sans-serif'; g.fillText(binN[i][0], x + 64, 98, 96); g.font = '12px "Noto Sans KR", sans-serif'; g.fillText(binN[i][1], x + 64, 120, 96);
            g.fillStyle = 'rgba(30,25,20,.22)'; for (let k = 0; k < 5; k++) g.fillRect(x + 8 + k * 23, 150 + (k % 3) * 9, 2, 60 - (k % 2) * 20);   // 빗물 자국
            g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x, 212, 128, 12); }); }, 512, 256);
        const bG = [], uvR = (G, f, u0, v0, u1, v1) => { const U = G.attributes.uv; for (let k = f * 4; k < f * 4 + 4; k++) U.setXY(k, u0 + U.getX(k) * (u1 - u0), v0 + U.getY(k) * (v1 - v0)); };
        binC.forEach((c, i) => { const u0 = i / 4 + .004, u1 = (i + 1) / 4 - .004, bx0 = x0 - 1.4 + i * .93;
          const body = new THREE.BoxGeometry(.82, .95, .72); for (let f = 0; f < 6; f++) f === 5 ? uvR(body, f, u0, .25, u1, 1) : uvR(body, f, u0, .14, u1, .16); bG.push(body.translate(bx0, .575, z0 + .4));
          const lid = new THREE.BoxGeometry(.88, .07, .78); for (let f = 0; f < 6; f++) uvR(lid, f, u0, .03, u1, .07); bG.push(lid.rotateX(-.04).translate(bx0, 1.085, z0 + .41));
          const hnd = new THREE.BoxGeometry(.3, .03, .04); for (let f = 0; f < 6; f++) uvR(hnd, f, u0, .03, u1, .07); bG.push(hnd.translate(bx0, 1.05, z0 + .015)); });
        add(mergeGeometries(bG), new THREE.MeshStandardMaterial({ map: binT, roughness: .6 }), true);
        const st = signTex((g, w, h) => { g.fillStyle = '#2a5a3a'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = 'bold 60px sans-serif'; g.fillText('분리수거장', w / 2, 70); g.font = '34px sans-serif'; g.fillText('캔·병   플라스틱   종이   일반', w / 2, 128); }, 512, 160);
        const sm = add(new THREE.PlaneGeometry(1.8, .56), new THREE.MeshStandardMaterial({ map: st, roughness: .7 })); sm.position.set(x0, 1.9, z0 - 1.06); sm.rotation.y = Math.PI;
        // 수거함 앞 (슬래브 안쪽): 노끈으로 묶은 폐신문 더미 · 흰 종량제 봉투 · 페트병 그물 자루 — 수거 전날 밤 모습 (상표 없음)
        const pp = [0, 1, 2].map(k => new THREE.BoxGeometry(.42, .22, .32).rotateY((k - 1) * .12).translate(x0 + 1.5 + (k % 2) * .05, .21 + k * .22, z0 - .62));
        add(mergeGeometries(pp), S(0xc8c0a8, .95)); add(new THREE.BoxGeometry(.43, .012, .025).translate(x0 + 1.5, .32, z0 - .62), S(0x8a6a3a, .9));
        add(mergeGeometries([new THREE.SphereGeometry(.26, 8, 6).scale(1, 1.15, 1).translate(x0 - 1.55, .38, z0 - .6), new THREE.SphereGeometry(.22, 8, 6).scale(1, 1.1, 1).translate(x0 - 1.05, .34, z0 - .72)]), S(0xe6e6de, .55));
        add(new THREE.CylinderGeometry(.24, .2, .8, 8).translate(x0 + .45, .5, z0 - .65), S(0x5a8aa8, .85));
        col(x0 - 2.1, x0 + 2.1, z0 - 1.1, z0 + 1.1, 2.4); used.push([x0, z0, 2.6]); info.recycle = true; } }
  }

  // ── 5b) 학교 숲 쉼터 (옛 체육관 · 농구장 터): 나무보다 먼저 자리를 잡는다 ──
  { const K = clutterKit('grounds08_garden'); let parts = 0;
    if (!K.lite) {
      const brick = 0x8a4a38, cap = 0xa8a294, soil = 0x2e2218, wood = 0x7a5232, steel = 0x4a5056, stone = 0x8c887e, leaf = 0x2f4a26;
      const MUMS = [0xd8a818, 0xe8e2cc, 0x8a1e28, 0x7a3a8a, 0xc86a18];   // 10월 국화: 노랑 · 흰 · 자주 · 보라 · 주황
      // (1) 국화 화단 2: 붉은 벽돌 테두리(높이 .38) + 갓돌 + 흙 + 국화 포기
      const bed = (cx, cz, W, D) => { if (!free(cx, cz, 1.2)) return;
        K.box(W, .38, .2, brick, cx, 0, cz - D / 2 + .1); K.box(W, .38, .2, brick, cx, 0, cz + D / 2 - .1); K.box(.2, .38, D - .4, brick, cx - W / 2 + .1, 0, cz); K.box(.2, .38, D - .4, brick, cx + W / 2 - .1, 0, cz);
        K.box(W + .06, .05, .26, cap, cx, .38, cz - D / 2 + .1); K.box(W + .06, .05, .26, cap, cx, .38, cz + D / 2 - .1); K.box(.26, .05, D - .46, cap, cx - W / 2 + .1, .38, cz); K.box(.26, .05, D - .46, cap, cx + W / 2 - .1, .38, cz);
        K.box(W - .4, .3, D - .4, soil, cx, 0, cz);
        for (let i = 0; i < Math.floor((W - .6) / .42); i++) for (let j = 0; j < Math.floor((D - .6) / .42); j++) { const x = cx - W / 2 + .5 + i * .42 + (rnd() - .5) * .1, z = cz - D / 2 + .5 + j * .42 + (rnd() - .5) * .1, c = MUMS[(i + j * 2 + (rnd() * 2 | 0)) % MUMS.length];
          K.sph(.13, leaf, x, .38, z, 6, 4); K.sph(.1, c, x + .03, .47, z - .02, 6, 4); K.sph(.08, c, x - .06, .45, z + .05, 6, 4); }
        col(cx - W / 2, cx + W / 2, cz - D / 2, cz + D / 2, .45); used.push([cx, cz, Math.max(W, D) / 2 + .6]); parts++; };
      bed(LAWN_GARDEN.bedA[0], LAWN_GARDEN.bedA[1], 7.0, 2.2); bed(LAWN_GARDEN.bedB[0], LAWN_GARDEN.bedB[1], 5.0, 2.0);
      // (2) 등나무 그늘막 5 × 3m: 각관 기둥 6 · 보 · 나무 살대 · 살대 위 마른 등나무 덩굴 · 아래 마주 보는 벤치 2 (가운데 통로 1.3m)
      { const [cx, cz] = LAWN_GARDEN.perg, W = 5, D = 3, H = 2.5;
        if (free(cx, cz, 2.4)) {
          // (8차) 목재 = rough_wood 결 텍스처 (보 · 살대 · 벤치), 철 기둥 = 녹 흐른 초록 도장, 덩굴 = 등나무 잎 카드 묶음 (out08 vine · 예전 공 덩어리 자리 그대로)
          const WB = [], ST = [], VN = [];
          for (const dx of [-W / 2, 0, W / 2]) for (const dz of [-D / 2, D / 2]) { ST.push([.12, H, .12, cx + dx, H / 2, cz + dz]); col(cx + dx - .08, cx + dx + .08, cz + dz - .08, cz + dz + .08); }
          for (const dz of [-D / 2, D / 2]) WB.push([W + .3, .14, .1, cx, H + .07, cz + dz]);
          for (let x = -W / 2; x <= W / 2 + .01; x += .42) WB.push([.07, .09, D + .5, cx + x, H + .185, cz]);
          for (let k = 0; k < 26; k++) { const r = .22 + rnd() * .16, x = cx + (rnd() - .5) * W, z = cz + (rnd() - .5) * D; VN.push(placeMatrix(x, H + .23, z, k * 1.7, [.62 + r, .42 + r, .62 + r])); }   // 덩굴 묶음 (늘어짐 .65 ~ .8m)
          for (const s of [-1, 1]) { const bz = cz + s * .85;   // 벤치: 좌판 · 등받이(바깥쪽) · 다리
            WB.push([3.2, .05, .42, cx, .445, bz], [3.2, .32, .05, cx, .66, bz + s * .2]);
            for (const lx of [-1.4, 0, 1.4]) ST.push([.06, .42, .38, cx + lx, .21, bz]);
            col(cx - 1.6, cx + 1.6, bz - .25, bz + .25, .8); }
          root.add(texBoxes(WB, out08Mat('wood'), { grain: true, name: 'pergola-wood' }), texBoxes(ST, out08Mat('paint'), { name: 'pergola-steel' }));
          out08Instances(root, 'vine', VN);
          // 디딤돌: 서쪽 산책로(x 30) → 그늘막 (나무가 디딤돌 위에 서지 않게 자리 잡아 둔다)
          for (let x = 30.6; x < cx - W / 2 - .2; x += .75) { K.box(.55, .05, .45, stone, x, 0, cz + (rnd() - .5) * .12, rnd() * .3); used.push([x, cz, .4]); }
          // 기증 표석 (화강석 · 글씨는 멀리서 안 보이니 판석만)
          K.box(.9, .5, .3, stone, cx - W / 2 - .9, 0, cz - D / 2 - .4, .15); col(cx - W / 2 - 1.35, cx - W / 2 - .45, cz - D / 2 - .6, cz - D / 2 - .2, .5);
          used.push([cx, cz, 3.2]); parts++; } }
      if (parts) K.finish(root);
    }
    info.lawnGarden = parts; }

  // ── 6) 은행나무(노랗게 물든 10월) · 향나무 · 낙엽 ──
  { const trunkG = new THREE.CylinderGeometry(.13, .2, 3.2, 7).translate(0, 1.6, 0);
    const crown = mergeGeometries([new THREE.IcosahedronGeometry(1.5, 1).scale(1, 1.5, 1).translate(0, 4.6, 0), new THREE.IcosahedronGeometry(1.1, 1).translate(.5, 3.6, .3), new THREE.IcosahedronGeometry(1.0, 1).translate(-.5, 6.0, -.2)]);
    const juniper = mergeGeometries([new THREE.ConeGeometry(.75, 1.6, 8).translate(0, 1.1, 0), new THREE.ConeGeometry(.6, 1.4, 8).translate(0, 2.0, 0), new THREE.ConeGeometry(.42, 1.1, 8).translate(0, 2.8, 0)].map(g => g.toNonIndexed()));
    const cands = []; // 담장 밑 · 운동장 가장자리 · 본관 앞 광장 둘레 (인도 바깥)
    for (let x = -108; x <= 108; x += 7.5) cands.push([x + rnd() * 2, 68.0]);
    for (let z = 18; z <= 54; z += 6) { cands.push([-31.2, z]); cands.push([31.6, z]); }
    for (let x = -46; x <= 46; x += 8) cands.push([x + 2, 9.0]);
    cands.push(...LAWN_TREES);   // 옛 체육관 · 농구장 터 (빈 잔디) → 학교 숲 쉼터 둘레

    const ginkgo = []; for (const [x, z] of cands) if (free(x, z, 1.6)) { ginkgo.push([x, z]); used.push([x, z, 1.6]); col(x - .22, x + .22, z - .22, z + .22); }
    const jun = []; for (const [x, z] of [[-12, 68.4], [-6.5, 68.5], [-16, 67.6], [11.8, 68.3], [-38, 11.2], [38, 11.2], ...LAWN_JUNIPER]) if (free(x, z, .8)) { jun.push([x, z]); used.push([x, z, .8]); col(x - .5, x + .5, z - .5, z + .5); }
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), Sc = new THREE.Vector3(), Yv = new THREE.Vector3(0, 1, 0), cc = new THREE.Color();
    const inst = (g, m, L, shadow, color, uvS = 0) => { if (!L.length) return; if (g.attributes.uv) g.deleteAttribute('uv'); if (uvS) g = PT.boxProjectUV(g, uvS);   // 알베도만 (노멀 맵 없음 → 달빛에 보랏빛으로 번지지 않는다)   // uv 없음 → 단색 보강(노멀 맵)이 덮지 않는다 (잎 덩어리가 하늘빛에 보랏빛으로 번졌다)
      const im = new THREE.InstancedMesh(g, m, L.length); im.castShadow = shadow; im.receiveShadow = true;
      L.forEach(([x, z], i) => { const s = .85 + rnd() * .35; Q.setFromAxisAngle(Yv, rnd() * 6.28); P.set(x, 0, z); Sc.set(s, s, s); M.compose(P, Q, Sc); im.setMatrixAt(i, M); if (color) im.setColorAt(i, cc.setHSL(color[0] + rnd() * color[1], color[2], color[3] + rnd() * .08)); });
      im.computeBoundingSphere(); root.add(im); return im; };
    // 잎 덩어리: 달빛(푸른 방향광 · 반구광)만 받으면 노랑의 파랑 성분이 없어 보랏빛 회색으로 죽는다 → 약한 주황 자체광으로 10월 은행잎 색을 지킨다
    const fol = outTex('ginkgo_leaf'), mCrown = S(0xfff0c8, .9, 0, { emissive: 0x8a5a10, emissiveIntensity: .42, map: fol, emissiveMap: fol });   /* 은행잎 수관: ambientCG LeafSet009 잎 1700장을 Blender 에서 노랗게 흩뿌려 1.6m 한 칸으로 구움 */   // 부채꼴 잎 무더기 · 그늘 틈 (예전 민무늬 노랑 덩어리) mCrown.userData.noDetail = true; mCrown.name = 'ginkgo-crown-2008';
    const gTrunk = inst(trunkG, S(0xa89e90, .95, 0, { map: outTex('bark'), normalMap: outTex('bark', 'normal') }), ginkgo, true, null, 1.2);   /* 실사 줄기 (tree_bark_03 CC0, 1.2m 한 칸) */ const gCrown = inst(crown, mCrown, ginkgo, true, null, 1.6);
    // 실물 은행 모델 (veg09): 위 줄기 · 수관 InstancedMesh 는 행렬 원본(숨김)으로 남는다 — 자리 · 난수열 · 재배치 그대로, 모델이 뜨면 덩어리를 숨긴다
    if (gCrown) { vegFromInstanced(root, gCrown, 'grounds', { species: () => 'ginkgo', scale: { ginkgo: 1 }, hideWith: [gTrunk].filter(Boolean), color: new THREE.Color(0x8a6420) }); installVegTick(scene); }   // 잎 색: 짙은 금빛 (수관 원본엔 개체 색이 없다)
    inst(juniper, S(0x1f3a24, .9, 0, { flatShading: true, map: PT.shared('needleFoliage', PT.needleFoliage) }), jun, true, null, .8);
    // 낙엽: 은행잎 · 마른 잎 — 나무 밑에 많이, 인도 위로도 조금 날린다 (평평한 작은 판 한 벌)
    const leafG = new THREE.PlaneGeometry(.11, .09).rotateX(-Math.PI / 2); const leaves = [];
    for (const [x, z] of ginkgo) for (let k = 0; k < 90; k++) { const a = rnd() * 6.28, r = Math.pow(rnd(), .7) * 3.4; leaves.push([x + Math.cos(a) * r, z + Math.sin(a) * r, 1]); }
    for (let k = 0; k < 900; k++) { const r = NET[(rnd() * NET.length) | 0]; if (!r) break; leaves.push([r[0] + rnd() * (r[1] - r[0]), r[2] + rnd() * (r[3] - r[2]), 0]); }
    if (leaves.length) { const im = new THREE.InstancedMesh(leafG, S(0xffffff, .9, 0, { side: THREE.DoubleSide }), leaves.length); im.receiveShadow = true; im.name = 'grounds08_leaves';
      leaves.forEach(([x, z, g], i) => { Q.setFromAxisAngle(Yv, rnd() * 6.28); P.set(x, (onPath(x, z, .1) ? .02 : -.012) + rnd() * .006, z);   // 잔디(-0.02) 위 낙엽은 잔디에 붙인다 — 예전엔 인도 높이(.02)로 깔려 잔디 위 4cm 에 떠 있었다 const s = .7 + rnd() * .7; Sc.set(s, 1, s); M.compose(P, Q, Sc); im.setMatrixAt(i, M);
        im.setColorAt(i, g && rnd() < .8 ? cc.setHSL(.12 + rnd() * .03, .78, .45 + rnd() * .1) : cc.setHSL(.07 + rnd() * .04, .5, .22 + rnd() * .1)); });
      im.computeBoundingSphere(); root.add(im); }
    // 원래 캠퍼스 나무(world: 120그루 한 벌)의 수관 색 — 정문 옆 벚나무가 10월에 분홍 꽃빛(H .9~.95)이라 안개 속에서 보랏빛 회색으로 보였다
    //   → 벚나무는 붉은 단풍, 나머지는 은행 · 느티 가을빛(호박색 · 마른 올리브)으로. 개체 색만 바꾼다 (형상 · 충돌 그대로)
    { let n = 0; const hc = { h: 0, s: 0, l: 0 }; scene.traverse(o => { if (!o.isInstancedMesh || !o.instanceColor || o.parent === root || o.count < 60 || o.count > 200 || !o.material || !(o.material.flatShading || o.material.userData.campusCrown)) return;
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); if (o.geometry.boundingBox.max.y < 5.5) return;
        for (let i = 0; i < o.count; i++) { o.getColorAt(i, cc); cc.getHSL(hc);
          if (hc.h > .8) cc.setHSL(.03 + rnd() * .04, .62, .26 + rnd() * .08);                       // 벚나무 단풍
          else if (rnd() < .4) cc.setHSL(.10 + rnd() * .03, .6, .2 + rnd() * .08);                  // 은행 · 느티 노란 잎
          else cc.setHSL(.13 + rnd() * .07, .38, .09 + rnd() * .06);                                // 마른 올리브 (밤 실루엣)
          o.setColorAt(i, cc); }
        o.instanceColor.needsUpdate = true; for (const m of [o.material, o.userData.cards?.material]) if (m && m.emissive) { m.emissive.set(0x3a2208); m.emissiveIntensity = .22; } o.userData.cards?.instanceColor && (o.userData.cards.instanceColor.needsUpdate = true); n++; });   // 잎 카드(world.js)도 같은 가을빛
      info.autumnCrowns = n; }
    info.ginkgo = ginkgo.length; info.juniper = jun.length; info.leaves = leaves.length; }

  // ── 9) 증축 (2008년 공립 고교답게): 철거된 자전거 보관소 자리에 지붕 있는 자전거 보관대 + 체육 창고 별동, 체육관 앞마당 퍼걸러 ──
  //   재질 4종 공유 · 타입별 지오메트리 병합 (메시 4개) · 새 조명/그림자 없음 · 충돌 상자는 기둥 · 창고 벽만
  { const B = { steel: [], roof: [], brick: [], plate: [] }; const bx = (k, w, h, d, x, y, z, ry = 0, rx = 0) => { const g = new THREE.BoxGeometry(w, h, d); if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); g.translate(x, y, z); B[k].push(g); };
    // (a) 자전거 보관대 9.0 × 3.0 (x 53~62, z -6.6~-3.6): 외팔 각관 기둥 + 파란 FRP 골판 경사지붕 + 바닥 거치대 레일
    { const x0 = 53, x1 = 62, z0 = -6.6, z1 = -3.6; for (let x = x0 + .2; x <= x1 - .1; x += 2.2) { bx('steel', .1, 2.35, .1, x, 1.175, z0 + .25); col(x - .08, x + .08, z0 + .17, z0 + .33); bx('steel', .08, .08, 3.0, x, 2.3, (z0 + z1) / 2, 0, -.08); }
      bx('roof', x1 - x0 + .4, .04, 3.3, (x0 + x1) / 2, 2.42, (z0 + z1) / 2, 0, -.08); bx('steel', x1 - x0, .06, .06, (x0 + x1) / 2, 2.35, z0 + .25);
      for (let x = x0 + .5; x < x1 - .3; x += .6) bx('steel', .03, .35, .5, x, .18, (z0 + z1) / 2 + .3);
      bx('steel', x1 - x0 - .6, .04, .04, (x0 + x1) / 2, .34, (z0 + z1) / 2 + .3); info.bikeShed = 1; }
    // (b) 체육 창고 별동 3.2 × 2.4 (보관대 서쪽 끝 · 벽돌 + 철문 + 날짜판 '증축 2004'): 벽에 충돌
    { const cx = 51.1, cz = -5.1, w = 3.2, d = 2.4, h = 2.6; bx('brick', w, h, .2, cx, h / 2, cz - d / 2); bx('brick', .2, h, d, cx - w / 2, h / 2, cz); bx('brick', .2, h, d, cx + w / 2, h / 2, cz);
      bx('brick', w - 1.4, h, .2, cx - .7 - .0, h / 2, cz + d / 2); bx('steel', 1.2, 2.1, .06, cx + .8, 1.05, cz + d / 2 + .02); bx('plate', w + .3, .12, d + .3, cx, h + .06, cz);
      col(cx - w / 2 - .1, cx + w / 2 + .1, cz - d / 2 - .1, cz + d / 2 + .1); info.storeAnnex = 1;
      const c = document.createElement('canvas'); c.width = 128; c.height = 48; const g2 = c.getContext('2d'); g2.fillStyle = '#c8c0a8'; g2.fillRect(0, 0, 128, 48); g2.fillStyle = '#3a3228'; g2.font = 'bold 18px sans-serif'; g2.textAlign = 'center'; g2.fillText('증축 2004', 64, 22); g2.font = '11px sans-serif'; g2.fillText('체육 창고 · 서린고', 64, 40);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const pl = new THREE.Mesh(new THREE.PlaneGeometry(.6, .22), new THREE.MeshBasicMaterial({ map: t })); pl.position.set(cx - .9, 1.7, cz + d / 2 + .11); root.add(pl); }
    // (c) 체육관 앞마당 퍼걸러 (현관 캐노피와 테니스장 사이 · 길 동쪽 가장자리): 각관 기둥 4 + 목재 살대
    { const x0 = 87.0, x1 = 92.0, z0 = -25.2, z1 = -23.8; [[x0, z0], [x1, z0], [x0, z1], [x1, z1]].forEach(([x, z]) => { bx('steel', .12, 2.6, .12, x, 1.3, z); col(x - .08, x + .08, z - .08, z + .08); });
      [z0, z1].forEach(z => bx('plate', x1 - x0 + .4, .14, .1, (x0 + x1) / 2, 2.62, z)); for (let x = x0; x <= x1 + .01; x += .5) bx('plate', .08, .1, z1 - z0 + .6, x, 2.74, (z0 + z1) / 2); info.pergola = 1; }
    B.conc = []; B.alu = []; B.brick2 = [];
    // 표지판 (캔버스 한 장 · 여러 판이 같은 재질)
    const plate = (txt, sub, x, y, z, ry = 0) => { const c = document.createElement('canvas'); c.width = 128; c.height = 48; const g2 = c.getContext('2d'); g2.fillStyle = '#c8c0a8'; g2.fillRect(0, 0, 128, 48); g2.fillStyle = '#3a3228'; g2.font = 'bold 18px sans-serif'; g2.textAlign = 'center'; g2.fillText(txt, 64, 22); g2.font = '11px sans-serif'; g2.fillText(sub, 64, 40);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const pl = new THREE.Mesh(new THREE.PlaneGeometry(.6, .22), new THREE.MeshBasicMaterial({ map: t })); pl.position.set(x, y, z); pl.rotation.y = ry; root.add(pl); };
    scene.updateMatrixWorld(true);
    const RBM = scene.getObjectByName('REBUILD_MAIN'); const rc = new THREE.Raycaster(); const rbl = []; if (RBM) RBM.traverse(o => { if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh) rbl.push(o); });
    const faceZ = (x, y, fromZ, dir) => { if (!RBM) return null; rc.set(new THREE.Vector3(x, y, fromZ), new THREE.Vector3(0, 0, dir)); rc.far = 12; const h = rc.intersectObjects(rbl, false).find(h => h.object.visible && !h.object.isInstancedMesh); return h ? h.point.z : null; };
    // (d) 본관 앞 회랑 (지붕 있는 통로 · 필로티식): 본관 남쪽 앞 광장 인도(z 10.5~13.6) 위 — 급식실 현관 ~ 본관 중앙 현관 서쪽까지
    //     기둥은 인도 남쪽 가장자리 밖(z 14.0) 한 줄 · 지붕은 본관 벽에서 기둥까지 (높이 3.0, 2층 띠 아래) · 다른 길 · 시설 · 조사 지점과 겹치는 칸은 건너뛴다
    { const zp = 14.0, yR = 3.0; let n = 0, xa = null; const span = [];
      const okP = x => !NET.some(r => x > r[0] - .4 && x < r[1] + .4 && zp > r[2] - .3 && zp < r[3] + .3) && !hitCol(x, zp, .4) && !nearSpot(x, zp, 1.2);
      for (let x = -49.0; x <= -8.0; x += 4.1) { const dx = [0, .7, -.7, 1.3, -1.3].find(d => okP(x + d)); span.push(dx == null ? null : x + dx); }
      // 이어진 칸끼리만 지붕을 잇는다 (빠진 기둥 자리에서 끊음)
      let run = []; const flush = () => { if (run.length >= 2) { const x0 = run[0], x1 = run[run.length - 1], wz = (faceZ((x0 + x1) / 2, 2.6, 20, -1) ?? 10.35) + .02;
          run.forEach(x => { bx('steel', .14, yR, .14, x, yR / 2, zp); col(x - .09, x + .09, zp - .09, zp + .09); n++; });
          bx('steel', x1 - x0 + .2, .16, .12, (x0 + x1) / 2, yR - .08, zp); bx('alu', x1 - x0 + .4, .06, zp - wz + .35, (x0 + x1) / 2, yR + .03, (zp + wz + .35) / 2, 0, 0);
          bx('alu', x1 - x0 + .4, .16, .04, (x0 + x1) / 2, yR + .02, zp + .35); for (const x of run) bx('steel', .08, .1, zp - wz, x, yR - .05, (zp + wz) / 2);
          for (const [lx, lz, , , k] of LAMPS) if (k === 'canopy' && lx > x0 && lx < x1) { bx('alu', 1.24, .05, .22, lx, yR - .025, lz); const t = new THREE.Mesh(new THREE.BoxGeometry(1.16, .03, .14), out08Mat('lens')); t.position.set(lx, yR - .063, lz); root.add(t); info.walkwayLamps = (info.walkwayLamps || 0) + 1; } } run = []; };   // 회랑 천장등 (외등 회로)
      span.forEach(x => { if (x == null) return; if (run.length && x - run[run.length - 1] > 6.6) flush(); run.push(x); }); flush(); info.walkwayPosts = n; }
    // (e) 옥탑 계단실: 평지붕 시설(청운학사 · 학생회관 · 역사관 · 급식실 · 수영장 · 체육관)에 옥상 출입 계단실 (도장 콘크리트 + 철문 + 환기창)
    { let n = 0; const bb = new THREE.Box3();
      for (const id of ['dorm', 'union', 'hist', 'cafe', 'pool', 'gym']) { const G = scene.getObjectByName('FAC_' + id), S = G && G.getObjectByName(id + '_SLAB'); if (!S) continue; bb.setFromObject(S); const top = bb.max.y; if (!(top > 4 && top < 12)) continue;
        const w = 3.0, d = 2.6, h = 2.5, cx = bb.max.x - w / 2 - 1.6, cz = bb.min.z + d / 2 + 1.6;
        bx('conc', w, h, d, cx, top + h / 2, cz); bx('conc', w + .3, .14, d + .3, cx, top + h + .07, cz); bx('steel', .9, 2.0, .05, cx - .5, top + 1.0, cz + d / 2 + .03); bx('alu', .8, .3, .04, cx + .7, top + 1.9, cz + d / 2 + .02); n++; }
      info.rooftopStairs = n; }
    // (f) 본관 동쪽 증축 날개 (2004): x = 30 신축 이음 — 외벽 앞뒤에 신축 줄눈 덮개(알루미늄 · 전체 높이) · 증축부 하단 벽돌 띠 다른 색 · 이음 옆 '증축 2004' 머릿돌
    //   이음은 교실 창 한가운데(x 30.2)를 가로지르던 것 → 방 경계 기둥 피복(34.5 ± .27) 바로 옆 창 없는 벽, 머릿돌은 창턱(0.9) 아래 낮은 자리
    { const xj = 34.14; let ok = 0;
      for (const [from, dir] of [[20, -1], [-14, 1]]) { const z = faceZ(xj + 1.5, .5, from, dir);   /* 창턱 아래 벽돌 면 (창 높이에서 쏘면 유리에 맞는다) */ if (z == null) continue; const o = -dir * .025;   // 벽 바깥으로 2.5cm
        bx('alu', .18, 14.3, .05, xj, 7.15, z + o); bx('brick2', 49.6 - xj - .3, .78, .04, (xj + .15 + 49.6) / 2, .47, z + o * .8);
        plate('증축 2004', '본관 동관 · 서린고', xj + 1.45, .6, z + o * 2.4, dir > 0 ? Math.PI : 0); ok++; }
      info.wingJoint = ok; }
    const M = { steel: new THREE.MeshStandardMaterial({ color: 0x6a7076, roughness: .5, metalness: .6 }), roof: new THREE.MeshStandardMaterial({ color: 0x3a6a9a, roughness: .45, transparent: true, opacity: .85, side: THREE.DoubleSide }),
      brick: new THREE.MeshStandardMaterial({ color: 0x9a5a44, roughness: .9 }), plate: new THREE.MeshStandardMaterial({ color: 0x8a6a48, roughness: .8 }),
      conc: new THREE.MeshStandardMaterial({ color: 0xd8d4c8, roughness: .9 }), alu: new THREE.MeshStandardMaterial({ color: 0xb8bcc0, roughness: .4, metalness: .5 }), brick2: new THREE.MeshStandardMaterial({ color: 0x7a4436, roughness: .9 }) };
    for (const k in B) if (B[k].length) { const m = add(mergeGeometries(B[k]), M[k]); m.name = 'grounds08_ext_' + k; B[k].forEach(g => g.dispose()); } }

  OUT.add(root); window.__grounds = info; return info;
}
