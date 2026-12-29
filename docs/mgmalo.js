// Party Animal — 1 contra todos: el móvil del malo ve el minijuego en 3D desde su sitio. (También la usa Guerra de globos,
// donde los dos apuntan sobre el juego: E.yo dice de quién es el móvil.)
// En vez de otra escena, el móvil monta la misma del juego (la función play de cada minijuego) en modo espejo: no juega nadie en
// ella, solo repite lo que cuenta la tablet en sus avisos (las posiciones, cada ataque nuevo…) y se mira con la cámara del malo.
// Cada play() mira si info.espejo existe y, si es así, deja puesto en él aplica(lv) y termina.
import * as THREE from './vendor/three.module.min.js';
import { Stage, setup, relXY, clamp, lerp } from './mgkit.js';
import { callado } from './sfx.js';

// Monta el espejo dentro de map (el plano del mando). Si no se puede (sin 3D), devuelve null y el mando sigue con su plano de siempre.
export function vista(c, map, play) {
  let stage;
  try { stage = new Stage(`${c.mg.id}-malo`, map); } catch (e) { console.warn(e); return null; }
  // Los mismos y en el mismo orden que en la pantalla: en un reto entre dos no están los demás de la partida (y contarlos rompía la vista)
  const pl0 = c.mg.tm.flat().map((id) => c.s.pl.find((p) => p.id === id)).filter(Boolean);
  const E = { stage, aplica: null, frena: 0, yo: c.mine?.id }, info = setup({ id: c.mg.id, mg: c.mg, pl: pl0.map((p) => ({ ...p })), onLive() {}, espejo: E });
  // (mientras se monta no corre nada: play() llega hasta el espejo de un tirón)
  callado(() => play(stage, info).catch((e) => { console.error(e); E.roto = true; }));
  if (!E.aplica) { stage.dispose(); return null; }
  map.classList.add('v3');
  c.onLeave(() => stage.dispose());
  const ray = new THREE.Raycaster(), p2 = new THREE.Vector2(), pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), at = new THREE.Vector3();
  let ult = null;
  map.donde = (x, z, y = 0) => { stage.camera.updateMatrixWorld(); at.set(x, y, z).project(stage.camera); return [clamp((at.x + 1) / 2, 0.02, 0.98), clamp((1 - at.y) / 2, 0.02, 0.98)]; };   // (para el dedo de la explicación)
  return {
    E, stage,
    pon(lv) { if (lv === ult || !stage.alive) return; ult = lv; try { callado(() => E.aplica(lv)); } catch (e) { console.warn(e); } },
    // Punto del suelo (a la altura y) que hay debajo del dedo. fuera: el dedo está fuera de la vista
    suelo(e, y = 0) {
      const [u, v] = relXY(map, e); p2.set(clamp(u, 0, 1) * 2 - 1, 1 - clamp(v, 0, 1) * 2); stage.camera.updateMatrixWorld(); ray.setFromCamera(p2, stage.camera); pl.constant = -y;
      const q = ray.ray.intersectPlane(pl, at) || at.copy(ray.ray.direction).multiplyScalar(200).add(ray.ray.origin);
      return { x: q.x, z: q.z, fuera: u < -0.02 || v < -0.02 || u > 1.02 || v > 1.02 };
    },
  };
}

// Cámara que, mirando siempre hacia el mismo lado, se aleja lo justo para que quepan todos los puntos.
// cab: cuánto mira hacia abajo (grados) · giro: hacia dónde (0 = +z, 180 = −z) · m: márgenes [izquierda, arriba, derecha, abajo] de 0 a 1
export function encuadra(cam, asp, { cab, giro = 0, fov = 50, pts, m = [0.04, 0.04, 0.04, 0.04] }) {
  const a = (cab * Math.PI) / 180, g = (giro * Math.PI) / 180, F = new THREE.Vector3(Math.sin(g) * Math.cos(a), -Math.sin(a), Math.cos(g) * Math.cos(a)), R = new THREE.Vector3().crossVectors(F, new THREE.Vector3(0, 1, 0)).normalize(), U = new THREE.Vector3().crossVectors(R, F);
  const t = Math.tan((fov * Math.PI) / 360), tR = t * asp * (1 - m[2] * 2), tL = t * asp * (1 - m[0] * 2), tT = t * (1 - m[1] * 2), tB = t * (1 - m[3] * 2);
  let r1 = -1e9, r2 = 1e9, u1 = -1e9, u2 = 1e9; const v = new THREE.Vector3();
  for (const p of pts) { v.set(...p); const x = v.dot(R), y = v.dot(U), z = v.dot(F); r1 = Math.max(r1, x - tR * z); r2 = Math.min(r2, x + tL * z); u1 = Math.max(u1, y - tT * z); u2 = Math.min(u2, y + tB * z); }
  const z = Math.min((r2 - r1) / (tL + tR), (u2 - u1) / (tT + tB)), x = (r1 + tR * z + r2 - tL * z) / 2, y = (u1 + tT * z + u2 - tB * z) / 2;
  cam.fov = fov; cam.aspect = asp; cam.position.set(0, 0, 0).addScaledVector(R, x).addScaledVector(U, y).addScaledVector(F, z); cam.up.set(0, 1, 0); cam.lookAt(v.copy(cam.position).add(F)); cam.updateProjectionMatrix();
}

// Los avisos llegan unas 10 veces por segundo: entre uno y otro, la figura va de donde está a donde dice el último
export function hacia(o, x, z, y = 0, d = 0.115) {
  if (o.e1 && Math.hypot(x - o.x, z - o.z) > 3.2) o.e1 = null;   // ha reaparecido en otro sitio
  if (!o.e1) { o.x = x; o.z = z; o.y = y; }
  o.e0 = [o.x, o.y || 0, o.z]; o.e1 = [x, y, z]; o.ek = 0; o.ed = d; o.vx = (x - o.x) / d; o.vz = (z - o.z) / d;
}
export function sigue(o, dt) {
  if (!o.e1) return;
  o.ek = Math.min(1.6, o.ek + dt / o.ed); const k = Math.min(1.15, o.ek);
  o.x = lerp(o.e0[0], o.e1[0], k); o.y = Math.max(0, lerp(o.e0[1], o.e1[1], k)); o.z = lerp(o.e0[2], o.e1[2], k);
  if (o.ek >= 1.6) o.vx = o.vz = 0;
}

// Las manos del malo, abajo en su vista (son las de su propio muñeco), con lo que lleve elegido.
export function manos(stage, a, { sep = 0.62, baja = 0.62, lejos = 1.9, k = 0.62 } = {}) {
  const cam = stage.camera, g = new THREE.Group(), l = a.userData.arms.map((b, i) => { const h = new THREE.Group(), s = i ? 1 : -1; h.add(b); b.position.set(0, 0, 0); b.rotation.set(0, 0, 0); h.scale.setScalar(k); h.userData.s = s; g.add(h); return h; });
  const cosa = new THREE.Group(); g.add(cosa); stage.scene.add(cam); cam.add(g); g.position.z = -lejos;
  let tir = -1, t = 0;
  return {
    g, l, cosa, tira: () => { tir = 0; },
    // ancho: medio ancho de lo que se ve a esa distancia; así quedan siempre en las esquinas de abajo
    paso(dt) {
      t += dt; const h = Math.tan((cam.fov * Math.PI) / 360) * lejos, w = h * cam.aspect, q = tir >= 0 ? Math.sin(Math.min(1, tir / 0.34) * Math.PI) : 0; if (tir >= 0 && (tir += dt) > 0.34) tir = -1;
      l.forEach((o, i) => { const s = o.userData.s; o.position.set(s * Math.min(w * sep, 1.05), -h * baja - 0.12 + Math.sin(t * 1.7 + i * 2) * 0.012 + (i ? q * 0.22 : 0), 0.1 - (i ? q * 0.5 : 0)); o.rotation.set(1.95 + (i ? q * 0.5 : 0), 0, s * 0.42); });
      cosa.position.set(l[1].position.x - 0.1, l[1].position.y + 0.2 - q * 0.3, l[1].position.z - 0.32 - q * 0.5); cosa.visible = tir < 0 || tir > 0.24;
    },
  };
}
