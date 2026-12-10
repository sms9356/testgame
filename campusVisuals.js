import * as THREE from './vendor/three.module.js';
import { outTex } from './outdoorTex.js?v=508';

let turf;
export function turfMaterial() {
  if (turf) return turf;
  // 다진 마사토 흙 운동장: Poly Haven baseball_playground(CC0)를 Blender 에서 UV 2m 한 칸에 맞춰 밝고 누렇게 구운 세트 (outdoorTex.js · docs/TEXTURE_SOURCES.md 4차)
  //   예전 캔버스(모래 점 · 발자국 · 잡초를 그린 1024)는 멀리서 반복 무늬가 보였다
  turf=new THREE.MeshStandardMaterial({map:outTex('masato'),normalMap:outTex('masato','normal'),normalScale:new THREE.Vector2(.8,.8),roughness:.79,metalness:0});
  turf.name='school-turf';turf.userData.surface='dirt';return turf;   // 발소리: 다진 마사토 흙
}

// 캠퍼스 가로등 자리 (streetV2 휴지통 · 벤치가 피해 간다)
export const CAMPUS_LAMPS=[[-4.3,15.5],[4.3,15.5],[-24.8,29],[24.8,29],[-24.8,50],[24.8,50],[-4.3,58.5],[4.3,58.5],[-4.3,65.5],[4.3,65.5],[-15.5,14.5],[23.5,14.5],[-11,-23],[11,-23]];
export function buildCampusDesign({out,facade,brick,concrete,metal,colliders}) {
  const design=new THREE.Group();design.name='campus-renovation';out.add(design);
  const steel=metal.clone();steel.color.set(0x39464a);steel.roughness=.65;
  const trim=new THREE.MeshStandardMaterial({color:0x929b97,roughness:.72,metalness:.3});
  const diffuser=new THREE.MeshStandardMaterial({color:0xf3e7ce,emissive:0xffae5a,emissiveIntensity:.7,roughness:.7});
  const positions=CAMPUS_LAMPS;   // streetV2 가 피해 간다 (굽기 뒤엔 'campus-lamp' 묶음이 남지 않는다)
  const lights=[];
  const add=(parent,geometry,material,x,y,z)=>{const m=new THREE.Mesh(geometry,material);m.position.set(x,y,z);m.receiveShadow=true;m.castShadow=false;parent.add(m);return m;};
  for(const [x,z]of positions){
    const g=new THREE.Group();g.position.set(x,0,z);design.add(g);g.name='campus-lamp';
    add(g,new THREE.CylinderGeometry(.3,.34,.15,12),concrete,0,.075,0);
    add(g,new THREE.CylinderGeometry(.075,.12,4.5,10),steel,0,2.35,0);
    const arm=add(g,new THREE.BoxGeometry(.85,.07,.075),steel,x<0?.33:-.33,4.57,0);
    add(g,new THREE.BoxGeometry(.57,.12,.32),steel,arm.position.x,4.5,0);
    add(g,new THREE.BoxGeometry(.48,.025,.25),diffuser,arm.position.x,4.43,0);
    lights.push({x:x+arm.position.x,y:4.25,z,kind:'street',street:true});
    colliders.push({x1:x-.22,x2:x+.22,z1:z-.22,z2:z+.22,campusLamp:true});
  }
  // Horizontal courses and narrow brick piers align with floor slabs and wall
  // divisions, leaving existing windows, doors and roof access unobstructed.
  const front=new THREE.Group();front.name='school-facade-detail';facade.add(front);
  for(const y of [4.02,8.02,12.22])add(front,new THREE.BoxGeometry(73.1,.18,.18),trim,0,y,10.09);
  for(const x of [-36.45,-28,-20,-12,12,20,28,36.45])add(front,new THREE.BoxGeometry(.32,11.95,.13),brick,x,6,10.05);
  for(const x of [-36.45,36.45]){add(front,new THREE.BoxGeometry(.18,12,.35),concrete,x,6,-9.95);add(front,new THREE.BoxGeometry(.18,.2,20),trim,x,12.2,0);}
  // Slim entry canopy follows the existing porch footprint; no posts in the door.
  add(front,new THREE.BoxGeometry(6.2,.07,2.95),trim,0,3.245,11.325);
  const signCanvas=document.createElement('canvas');signCanvas.width=1024;signCanvas.height=256;const sc=signCanvas.getContext('2d');sc.fillStyle='#253b3e';sc.fillRect(0,0,1024,256);sc.strokeStyle='#b9ac85';sc.lineWidth=8;sc.strokeRect(12,12,1000,232);sc.fillStyle='#e8e3d2';sc.font='bold 94px sans-serif';sc.textAlign='center';sc.fillText('서 린 고 등 학 교',512,164);
  const signMap=new THREE.CanvasTexture(signCanvas);signMap.colorSpace=THREE.SRGBColorSpace;
  add(front,new THREE.BoxGeometry(5.6,.72,.08),steel,0,4.7,10.35);
  add(front,new THREE.PlaneGeometry(5.5,.67),new THREE.MeshStandardMaterial({map:signMap,roughness:.8}),0,4.7,10.397);
  return {lights,fixtureMaterial:diffuser,lampCount:positions.length};
}
