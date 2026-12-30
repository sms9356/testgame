import { THREE, readChar } from '../../tests/helpers/charRig.mjs';
const g = await readChar(process.argv[2]); const s = g.scene; s.updateMatrixWorld(true);
const p = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3(); let n = 0;
s.traverse(o => { if (o.isMesh) { console.log('MESH', o.name, o.geometry.attributes.position.count, o.parent.name); return; } if (/_0[123]_[lr]$/.test(o.name) && !/^(index|thumb)_0._r/.test(o.name)) return; o.matrixWorld.decompose(p, q, sc); console.log((o.isBone ? 'B ' : 'N ') + o.name.padEnd(14), '<', o.parent?.name, 'w', p.toArray().map(v => v.toFixed(3)).join(' '), 'q', q.toArray().map(v => v.toFixed(3)).join(' '), 's', sc.x.toFixed(3), 'l', o.position.toArray().map(v => v.toFixed(3)).join(' ')); });
for (const a of g.animations) console.log(a.name, a.duration.toFixed(2), a.tracks.length, [...new Set(a.tracks.map(t => t.name.split('.').pop() + (t.times.length)))].slice(0, 12).join(' '));
