// La línea negra de los contornos: cada pieza se dibuja otra vez, del revés y un poco más gorda. El dibujo es el mismo que hacía el efecto de three
// (OutlineEffect), pero aquel recorría la escena entera tres veces por fotograma y cambiaba el material de cada pieza. Aquí se va apuntando lo que
// se dibuja y, cuando acaban las piezas y antes del cielo, salen sus contornos seguidos y con los mismos pocos materiales: es la mitad de trabajo.
import * as THREE from './vendor/three.module.min.js';

const VS = `#include <common>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
uniform float grosor;
void main() {
#include <beginnormal_vertex>
#include <morphnormal_vertex>
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <begin_vertex>
#include <morphtarget_vertex>
#include <skinning_vertex>
#include <project_vertex>
 vec4 q = projectionMatrix * modelViewMatrix * vec4(transformed - objectNormal, 1.0);
 gl_Position += normalize(gl_Position - q) * grosor * gl_Position.w;
#include <fog_vertex>
}`, FS = `#include <common>
#include <fog_pars_fragment>
uniform vec4 tinta;
void main() { gl_FragColor = tinta;
#include <colorspace_fragment>
#include <fog_fragment>
}`;
let act = null;   // el contorno que está apuntando ahora mismo
THREE.Object3D.prototype.onAfterRender = function (r, scene, camera, geometry, material, group) { if (act !== null && this.isMesh === true) act.apunta(this, geometry, material, group); };

// Una pieza invisible que se dibuja después de todas las demás: ahí es cuando salen los contornos. La segunda recoge los de las piezas transparentes
const nada = new THREE.BufferGeometry(); nada.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
const aviso = (orden, transparent) => { const m = new THREE.Mesh(nada, new THREE.ShaderMaterial({ transparent, depthTest: false, depthWrite: false, colorWrite: false, vertexShader: 'void main() { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }', fragmentShader: 'void main() { gl_FragColor = vec4(0.0); }' })); m.frustumCulled = false; m.renderOrder = orden; m.matrixAutoUpdate = m.matrixWorldAutoUpdate = false; m.onAfterRender = () => {}; m.raycast = () => {}; return m; };

export class Contorno {
  constructor(renderer, { defaultThickness = 0.004, defaultColor = [0, 0, 0] } = {}) {
    this.r = renderer; this.th = defaultThickness; this.co = defaultColor; this.cajas = new Map(); this.usadas = []; this.lejos = 0;
    this.fin = [aviso(39, false), aviso(1e6, true)]; for (const f of this.fin) f.onBeforeRender = (r, scene, camera) => this.suelta(scene, camera);
  }
  // Apunta una pieza recién dibujada en el montón de las que llevan la misma línea
  apunta(o, geometry, m, group) {
    const p = m.userData.outlineParameters; if (p !== undefined && p.visible === false) return;
    const f = m.__ct; let c = f; const th = p?.thickness ?? this.th, co = p?.color ?? this.co, al = p?.alpha ?? m.opacity;
    if (!f || f.th !== th || f.co !== co || f.al !== al || f.de !== this) { if (m.wireframe || m.depthTest === false) return; c = m.__ct = { th, co, al, de: this, id: `${th}|${co === this.co ? 'T' : co.join()}|${al}|${m.transparent || al < 1 ? 1 : 0}|${m.fog === false ? 0 : 1}|`, k: [] }; }
    if (geometry.attributes.normal === undefined) return;
    // Cada clase de pieza (suelta, repetida, con huesos o que cambia de forma) lleva su propio material: así three no tiene que rehacer nada al pasar de una a otra
    const n = (o.isInstancedMesh === true ? (o.instanceColor !== null ? 2 : 1) : 0) + (o.isSkinnedMesh === true ? 3 : 0) + (geometry.morphAttributes.position !== undefined ? 6 : 0);
    let q = c.k[n]; if (q === undefined) { const id = c.id + n; q = this.cajas.get(id); if (!q) this.cajas.set(id, (q = { m: this.pluma(c, m), co: c.co, n: 0, o: [], g: [], r: [] })); c.k[n] = q; }
    if (q.n === 0) this.usadas.push(q); q.o[q.n] = o; q.g[q.n] = geometry; q.r[q.n++] = group;
  }
  pluma(c, m) { return new THREE.ShaderMaterial({ side: THREE.BackSide, fog: m.fog !== false, transparent: m.transparent || c.al < 1, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), grosor: { value: c.th }, tinta: { value: new THREE.Vector4(0, 0, 0, c.al) } }, vertexShader: VS, fragmentShader: FS }); }
  suelta(scene, camera) {
    const U = this.usadas; if (!U.length) return; const antes = act; act = null;
    for (const q of U) { const t = q.m.uniforms.tinta.value; t.x = q.co[0]; t.y = q.co[1]; t.z = q.co[2]; for (let i = 0; i < q.n; i++) this.r.renderBufferDirect(camera, scene, q.g[i], q.m, q.o[i], q.r[i]); q.n = 0; }
    U.length = 0; act = antes;
  }
  render(scene, camera) {
    const ch = scene.children, antes = act; for (const f of this.fin) { f.parent = scene; ch.push(f); } act = this;
    try { this.r.render(scene, camera); } finally { act = antes; for (let i = ch.length - 1, k = 0; i >= 0 && k < 2; i--) if (this.fin.includes(ch[i])) { ch.splice(i, 1); k++; } for (const q of this.usadas) q.n = 0; this.usadas.length = 0; }
  }
}
