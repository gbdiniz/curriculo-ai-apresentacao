import * as THREE from 'three';

// Mapeia um elemento HTML (W×H px) sobre os 4 cantos projetados de uma folha 3D,
// via homografia em CSS matrix3d — o texto parece impresso no papel e acompanha
// qualquer rotação/inclinação da folha.

function adj(m) {
  return [
    m[4] * m[8] - m[5] * m[7], m[2] * m[7] - m[1] * m[8], m[1] * m[5] - m[2] * m[4],
    m[5] * m[6] - m[3] * m[8], m[0] * m[8] - m[2] * m[6], m[2] * m[3] - m[0] * m[5],
    m[3] * m[7] - m[4] * m[6], m[1] * m[6] - m[0] * m[7], m[0] * m[4] - m[1] * m[3],
  ];
}
function multmm(a, b) {
  const c = new Array(9);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    let s = 0;
    for (let k = 0; k < 3; k++) s += a[3 * i + k] * b[3 * k + j];
    c[3 * i + j] = s;
  }
  return c;
}
function multmv(m, v) {
  return [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
}
function basisToPoints(p) {
  const m = [p[0], p[2], p[4], p[1], p[3], p[5], 1, 1, 1];
  const v = multmv(adj(m), [p[6], p[7], 1]);
  return multmm(m, [v[0], 0, 0, 0, v[1], 0, 0, 0, v[2]]);
}
export function homography(src, dst) {
  const s = basisToPoints(src);
  const d = basisToPoints(dst);
  const t = multmm(d, adj(s));
  for (let i = 0; i < 9; i++) t[i] /= t[8];
  return `matrix3d(${t[0]},${t[3]},0,${t[6]},${t[1]},${t[4]},0,${t[7]},0,0,1,0,${t[2]},${t[5]},0,${t[8]})`;
}

const v = new THREE.Vector3();
export function projectCorners(mesh, w, h, camera, vw, vh) {
  // ordem: TL, TR, BR, BL (topo da página = -Z local)
  const corners = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
  const out = [];
  for (const [x, z] of corners) {
    v.set(x, 0.001, z).applyMatrix4(mesh.matrixWorld).project(camera);
    out.push((v.x * 0.5 + 0.5) * vw, (-v.y * 0.5 + 0.5) * vh);
  }
  return out;
}

export function mapElementToSheet(el, W, H, mesh, w, h, camera) {
  const vw = window.innerWidth, vh = window.innerHeight;
  const dst = projectCorners(mesh, w, h, camera, vw, vh);
  el.style.transform = homography([0, 0, W, 0, W, H, 0, H], dst);
}

export function projectPoint(worldPos, camera) {
  v.copy(worldPos).project(camera);
  return { x: (v.x * 0.5 + 0.5) * window.innerWidth, y: (-v.y * 0.5 + 0.5) * window.innerHeight, behind: v.z > 1 };
}
