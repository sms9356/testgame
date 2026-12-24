import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as THREE from '../vendor/three.module.js';
import {collectCampusCctvFeeds} from '../campusCctvLive.js';

test('south-room transformed CCTV optical axis and floor elevation remain correct',()=>{
 const floor=new THREE.Group();floor.position.y=4;
 const south=new THREE.Group();south.rotation.y=Math.PI;floor.add(south);
 const mount=new THREE.Group();mount.position.set(-3.75,3.588,-2);mount.rotation.y=Math.PI*.75;south.add(mount);
 const lens=new THREE.Group();lens.rotation.x=.35;mount.add(lens);
 const f=collectCampusCctvFeeds([{id:'s',label:'2F classroom',floor:1,lens,eye:[0,-.24,.312],parent:south}])[0];
 assert.ok(f.position[0]>3);assert.ok(f.position[1]>7);assert.ok(f.position[2]>1.5);
 assert.ok(f.target[0]<f.position[0]);assert.ok(f.target[2]>f.position[2]);assert.ok(f.target[1]<f.position[1]);
});
test('registered CCTV mounts replace duplicate imported cameras and cover every area',async()=>{
 const w=await readFile(new URL('../world.js',import.meta.url),'utf8');
 assert.doesNotMatch(w,/model\('security_camera_01'/);
 assert.match(w,/const CCTV_CAMERAS = \[\]/);assert.match(w,/return \{ CCTV_CAMERAS,/);
 assert.match(w,/cctv\(cx - 3\.75, CH, -2\.0, Math\.PI \* \.75/);
 assert.match(w,/for \(const f of \[8,9,10\]\)/);
 for(const name of ['체육관 · 무대/코트','수영장 · 풀 홀','급식실 · 식당','옥상 · 발전기/출입구','경비실 · 관제 데스크'])assert.ok(w.includes(name));
 assert.match(w,/at:gymAt\(GYM_AT\.cam\),y:GYM_AT\.cam\[2\][^\n]*label:'체육관 · 무대\/코트',root:'GYM_items'/);assert.match(w,/at:poolAt\(POOL_AT\.cam\),y:POOL_AT\.cam\[2\][^\n]*label:'수영장 · 풀 홀',root:'POOL_items'/);
 for(const f of ['../gymPlan.js','../poolPlan.js']){const P=await import(f),[x,z,y]=P.ANCHORS.cam,r=P.roomAt(x,z);assert.equal(r.id,'hall',f);assert.ok(y>r.y+2.5&&y<r.ce,f+' 높이 '+y);assert.ok(Math.min(x-r.x1,r.x2-x,z-r.z1,r.z2-z)<.5,f+' 벽에 붙는다');}
 assert.match(w,/GATE_Z-\.79/);assert.match(w,/mountY:3\.388/);
});
test('guardroom uses real target textures, persistent channels and empty booth; recorded clues remain',async()=>{
 const g=await readFile(new URL('../game.js',import.meta.url),'utf8'),r=await readFile(new URL('../guardRoom.js',import.meta.url),'utf8');
 // CCTV 개편: 옛 카메라(world.CCTV_CAMERAS)는 걷어내고 새 세트(RBG.cctvFeeds · rebuild/cctvSet.js)만 채널로
 assert.match(g,/removeOldCctv\(\); campusCctv\.setFeeds\(RBG\.cctvFeeds\(\)\)/); assert.doesNotMatch(g,/collectCampusCctvFeeds\(world\.CCTV_CAMERAS\)/);
 assert.match(g,/setLiveTextures\(campusCctv.textures\)/);
 assert.match(g,/restoreChannels\(FL.guardCctvChannels/);assert.doesNotMatch(g,/guardNPC|GUARD_WALK/);assert.match(g,/kind: 'gradio'/);assert.match(g,/kind: 'glog'/);assert.match(g,/id: 'ts_guard'/);
 assert.doesNotMatch(g,/fzP\._drawCCTVFrame\(/);assert.match(g,/CCTV 녹화 — 10.12 23:31/);
 assert.match(r,/liveScreenMaterials\[i\]/);
});
