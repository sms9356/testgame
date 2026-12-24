import * as THREE from './vendor/three.module.js';
import { outTex } from './outdoorTex.js?v=563';
import { LAMP_LENS } from './outdoorModels.js?v=563';
import { LAMPS } from './streetPlan.js?v=563';

let turf;
export function turfMaterial() {
  if (turf) return turf;
  // 다진 마사토 흙 운동장: Poly Haven baseball_playground(CC0)를 Blender 에서 UV 2m 한 칸에 맞춰 밝고 누렇게 구운 세트 (outdoorTex.js · docs/TEXTURE_SOURCES.md 4차)
  //   예전 캔버스(모래 점 · 발자국 · 잡초를 그린 1024)는 멀리서 반복 무늬가 보였다
  turf=new THREE.MeshStandardMaterial({map:outTex('masato'),normalMap:outTex('masato','normal'),normalScale:new THREE.Vector2(.8,.8),roughness:.79,metalness:0});
  turf.name='school-turf';turf.userData.surface='dirt';return turf;   // 발소리: 다진 마사토 흙
}

// 캠퍼스 가로등 자리 (streetV2 휴지통 · 벤치가 피해 간다)
export const CAMPUS_LAMPS=LAMPS.filter(l=>l[4]!=='canopy').map(([x,z])=>[x,z]);   // 자리 · 방향 · 종류는 streetPlan.js — 기둥 · 등갓 · 충돌은 streetV2.js 가 재배치 · 굽기가 끝난 뒤 세운다
// 1m = UV 1 상자 (긴 부재에 텍스처가 늘어나지 않게)
const boxM=(w,h,d)=>{const g=new THREE.BoxGeometry(w,h,d),p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv;for(let i=0;i<p.count;i++){const ax=Math.abs(n.getX(i))>.5?0:Math.abs(n.getY(i))>.5?1:2,c=[p.getX(i),p.getY(i),p.getZ(i)];uv.setXY(i,ax===0?c[2]:c[0],ax===1?c[2]:c[1]);}return g;};
export function buildCampusDesign({out,facade,brick,concrete,metal,colliders}) {
  const design=new THREE.Group();design.name='campus-renovation';out.add(design);
  const steel=metal.clone();steel.color.set(0x39464a);steel.roughness=.65;
  const trim=new THREE.MeshStandardMaterial({color:0x929b97,roughness:.72,metalness:.3});
  // 정면 마감 (8차): 층 띠 · 캐노피를 노출 콘크리트(연석 텍스처 · CC0 concrete_floor_worn_001) 프리캐스트로, 캐노피 앞판은 알루미늄 복합판
  const precast=new THREE.MeshStandardMaterial({map:outTex('curb','map',[1,1]),normalMap:outTex('curb','normal'),color:0xc4c0b6,roughness:.86});
  const alu=new THREE.MeshStandardMaterial({map:outTex('greymetal'),color:0xc8ccce,roughness:.38,metalness:.7});
  // 가로등 빛 자리 (모든 가로등이 외등 회로 · 조명 풀에 들어간다 — 예전엔 줄지어 선 등 66기가 빛 없는 모형이었다)
  const lights=LAMPS.map(([x,z,dx,dz,k])=>k==='cobra'?{x:x+dx*LAMP_LENS.z,y:LAMP_LENS.y-.1,z:z+dz*LAMP_LENS.z,kind:'street',street:true}:{x:x+dx*.25,y:k==='post'?3.30:2.72,z:z+dz*.25,kind:'street',street:true,post:true});
  const add=(parent,geometry,material,x,y,z)=>{const m=new THREE.Mesh(geometry,material);m.position.set(x,y,z);m.receiveShadow=true;m.castShadow=false;parent.add(m);return m;};
  // Horizontal courses and narrow brick piers align with floor slabs and wall
  // divisions, leaving existing windows, doors and roof access unobstructed.
  const front=new THREE.Group();front.name='school-facade-detail';facade.add(front);
  for(const y of [4.02,8.02,12.22])add(front,boxM(73.1,.18,.18),precast,0,y,10.09);
  for(const x of [-36.45,-28,-20,-12,12,20,28,36.45])add(front,new THREE.BoxGeometry(.32,11.95,.13),brick,x,6,10.05);
  for(const x of [-36.45,36.45]){add(front,new THREE.BoxGeometry(.18,12,.35),concrete,x,6,-9.95);add(front,new THREE.BoxGeometry(.18,.2,20),trim,x,12.2,0);}
  // Slim entry canopy follows the existing porch footprint; no posts in the door.
  add(front,boxM(6.2,.07,2.95),precast,0,3.245,11.325);
  add(front,boxM(6.24,.16,.05),alu,0,3.24,12.82);for(const sx of [-1,1])add(front,boxM(.05,.16,2.95),alu,sx*3.12,3.24,11.325);   // 캐노피 앞판 · 옆판 (문 위 · 기둥 없음)
  // 교명판: 짙은 화강석 판 위 주물 청동 글씨 (돋을새김 그림자 · 고정 볼트) — 2048 캔버스
  const signCanvas=document.createElement('canvas');signCanvas.width=2048;signCanvas.height=256;const sc=signCanvas.getContext('2d');
  sc.fillStyle='#2b2d2c';sc.fillRect(0,0,2048,256);
  for(let i=0;i<5200;i++){const v=40+Math.random()*60|0;sc.fillStyle=`rgba(${v},${v},${v+4},${(.15+Math.random()*.35).toFixed(2)})`;sc.fillRect(Math.random()*2048,Math.random()*256,1+Math.random()*3,1+Math.random()*2);}   // 화강석 결정
  sc.strokeStyle='#5a5a54';sc.lineWidth=6;sc.strokeRect(10,10,2028,236);
  sc.font='bold 150px "Noto Sans KR","Malgun Gothic",sans-serif';sc.textAlign='center';sc.textBaseline='middle';
  const T='서 린 고 등 학 교';sc.fillStyle='rgba(0,0,0,.65)';sc.fillText(T,1032,140);   // 돋을새김 그림자
  const gr=sc.createLinearGradient(0,50,0,210);gr.addColorStop(0,'#e8cf8c');gr.addColorStop(.45,'#b8934a');gr.addColorStop(.55,'#8a6a2e');gr.addColorStop(1,'#c9a860');sc.fillStyle=gr;sc.fillText(T,1024,132);
  sc.fillStyle='#8a8a80';for(const bx of [40,2008])for(const by of [40,216]){sc.beginPath();sc.arc(bx,by,9,0,7);sc.fill();}
  const signMap=new THREE.CanvasTexture(signCanvas);signMap.colorSpace=THREE.SRGBColorSpace;signMap.anisotropy=8;
  add(front,new THREE.BoxGeometry(5.6,.72,.08),steel,0,4.7,10.35);
  add(front,new THREE.PlaneGeometry(5.5,.67),new THREE.MeshStandardMaterial({map:signMap,roughness:.55,metalness:.25}),0,4.7,10.397);
  return {lights,lampCount:LAMPS.length};
}
