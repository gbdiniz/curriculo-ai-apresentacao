import * as THREE from 'three';
import { PALETTE } from './palette.js';
import { paperTexture, contactShadowTexture, SHADOW_PAD_RATIO, stampTexture } from './textures.js';

const deg = THREE.MathUtils.degToRad;
export { deg };

const matCache = new Map();
function paperMat(color = PALETTE.paper) {
  const key = 'paper' + color;
  if (!matCache.has(key)) {
    matCache.set(key, new THREE.MeshStandardMaterial({ color, map: paperTexture(), roughness: 0.93, metalness: 0 }));
  }
  return matCache.get(key);
}

export function solidMat(color, { roughness = 0.85, metalness = 0, transparent = false, opacity = 1 } = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, transparent, opacity });
}

// Folha deitada na mesa. O topo da página aponta para -Z (topo da tela na vista de cima).
// y = altura de camada (evita z-fighting entre folhas sobrepostas).
export function sheet({ w, h, map = null, color = null, y = 0.01, curl = 0, shadow = 0.32, transparent = false, opacity = 1, castShadow = false, segments = null }) {
  const g = new THREE.Group();
  const seg = segments ?? (curl ? 20 : 1);
  const geo = new THREE.PlaneGeometry(w, h, seg, seg);
  geo.rotateX(-Math.PI / 2);
  if (curl) {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) / (w / 2);
      const z = p.getZ(i) / (h / 2);
      p.setY(i, curl * (Math.pow(Math.abs(x), 3) * 0.7 + Math.pow(Math.max(0, z), 4) * 0.3));
    }
    geo.computeVertexNormals();
  }
  let material;
  if (map) {
    material = new THREE.MeshStandardMaterial({ map, color: color ?? '#ffffff', roughness: 0.92, metalness: 0, transparent, opacity, side: THREE.DoubleSide });
  } else if (transparent) {
    material = new THREE.MeshStandardMaterial({ color: color ?? PALETTE.paper, map: paperTexture(), roughness: 0.6, transparent, opacity, side: THREE.DoubleSide, depthWrite: false });
  } else {
    material = paperMat(color ?? PALETTE.paper);
  }
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.y = y;
  mesh.receiveShadow = true;
  mesh.castShadow = castShadow;
  g.add(mesh);
  if (shadow) g.add(contactShadow(w, h, shadow, y));
  g.userData.mesh = mesh;
  g.userData.size = { w, h };
  return g;
}

export function contactShadow(w, h, opacity = 0.3, y = 0.01, spread = 0.22) {
  const geo = new THREE.PlaneGeometry((w + spread) * SHADOW_PAD_RATIO, (h + spread) * SHADOW_PAD_RATIO);
  geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
    map: contactShadowTexture(), color: '#000', transparent: true, opacity, depthWrite: false,
  }));
  m.position.set(0.06, Math.max(0.0015, y - 0.004), 0.1);
  m.renderOrder = -1;
  return m;
}

// Decalque (carimbo, etiqueta) logo acima de uma superfície.
export function decal(map, w, h, { y = 0.02, opacity = 0.92 } = {}) {
  const geo = new THREE.PlaneGeometry(w, h);
  geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
    map, transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
  }));
  m.position.y = y;
  return m;
}

export function stamp(lines, { color = PALETTE.red, w = 3, h = 1.2, y = 0.03, rot = 0, size, seed } = {}) {
  const d = decal(stampTexture(lines, { color, wUnits: w, hUnits: h, size, seed }), w, h, { y });
  d.rotation.y = rot;
  return d;
}

export function box({ w, h, d, color = PALETTE.kraft, map = null, roughness = 0.9, metalness = 0 }) {
  const mat = new THREE.MeshStandardMaterial({ color, map, roughness, metalness });
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.y = h / 2;
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

// Bandeja / caixa aberta.
export function tray({ w, d, h = 0.5, wall = 0.08, color = PALETTE.paper }) {
  const g = new THREE.Group();
  const mat = solidMat(color, { roughness: 0.9 });
  const add = (bw, bh, bd, x, y, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), mat);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    g.add(m);
  };
  add(w, wall, d, 0, wall / 2, 0);
  add(w, h, wall, 0, h / 2, -d / 2 + wall / 2);
  add(w, h, wall, 0, h / 2, d / 2 - wall / 2);
  add(wall, h, d, -w / 2 + wall / 2, h / 2, 0);
  add(wall, h, d, w / 2 - wall / 2, h / 2, 0);
  g.add(contactShadow(w, d, 0.35, 0.01, 0.5));
  return g;
}

export function tube(points, { radius = 0.025, color = PALETTE.red, segments = 120 } = {}) {
  const curve = new THREE.CatmullRomCurve3(points, false, 'catmullrom', 0.2);
  const geo = new THREE.TubeGeometry(curve, segments, radius, 6, false);
  const m = new THREE.Mesh(geo, solidMat(color, { roughness: 0.7 }));
  m.castShadow = true;
  return m;
}

export function pin(color = PALETTE.ink, scale = 1) {
  const g = new THREE.Group();
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.13 * scale, 16, 12), solidMat(color, { roughness: 0.35 }));
  head.position.y = 0.16 * scale;
  head.castShadow = true;
  const needle = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.2 * scale, 6), solidMat(PALETTE.metal, { metalness: 0.8, roughness: 0.3 }));
  needle.position.y = 0.05 * scale;
  g.add(head, needle);
  return g;
}

// Clipe de metal (dois arcos).
export function clip(len = 0.9) {
  const pts = [];
  const w = 0.16;
  pts.push(new THREE.Vector3(-w, 0, len * 0.5), new THREE.Vector3(-w, 0, -len * 0.45), new THREE.Vector3(0, 0, -len * 0.55),
    new THREE.Vector3(w, 0, -len * 0.45), new THREE.Vector3(w, 0, len * 0.35), new THREE.Vector3(0, 0, len * 0.45),
    new THREE.Vector3(-w * 0.5, 0, len * 0.3), new THREE.Vector3(-w * 0.5, 0, -len * 0.3));
  const m = tube(pts, { radius: 0.018, color: PALETTE.metal, segments: 60 });
  m.material.metalness = 0.85;
  m.material.roughness = 0.25;
  m.position.y = 0.04;
  return m;
}

// Plano em pé (pop-up / recorte). Pivô na base; inclinação para trás em `lean` rad.
export function standee(map, w, h, { lean = deg(-50), alphaTest = 0.5 } = {}) {
  const pivot = new THREE.Group();
  const geo = new THREE.PlaneGeometry(w, h);
  geo.translate(0, h / 2, 0);
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map, transparent: false, alphaTest, side: THREE.DoubleSide, roughness: 0.9 }));
  m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest });
  m.castShadow = true;
  m.receiveShadow = true;
  pivot.add(m);
  pivot.rotation.x = lean;
  pivot.userData.lean = lean;
  return pivot;
}

// Caneta simples.
export function pen(color = PALETTE.ink, len = 3.2) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, len, 16), solidMat(color, { roughness: 0.4 }));
  body.rotation.z = Math.PI / 2;
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.3, 16), solidMat(PALETTE.metal, { metalness: 0.8, roughness: 0.3 }));
  tip.rotation.z = -Math.PI / 2;
  tip.position.x = len / 2 + 0.15;
  const capClip = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.03, 0.05), solidMat(PALETTE.metal, { metalness: 0.8, roughness: 0.3 }));
  capClip.position.set(-len / 2 + 0.6, 0.1, 0);
  g.add(body, tip, capClip);
  g.position.y = 0.09;
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  g.add(contactShadow(len + 0.3, 0.2, 0.35, 0.01, 0.15));
  return g;
}

// Carimbo físico (cabo + base).
export function rubberStamp(inkColor = PALETTE.red) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.3, 0.9), solidMat('#3b3226', { roughness: 0.6 }));
  base.position.y = 0.25;
  const rubber = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.1, 0.85), solidMat(inkColor, { roughness: 0.8 }));
  rubber.position.y = 0.05;
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.6, 20), solidMat('#5b4a35', { roughness: 0.5 }));
  neck.position.y = 0.7;
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 16), solidMat('#2a2420', { roughness: 0.35 }));
  knob.position.y = 1.2;
  knob.scale.y = 0.75;
  g.add(base, rubber, neck, knob);
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  g.add(contactShadow(1.5, 0.9, 0.45, 0.01, 0.3));
  return g;
}

// Utilitário: posiciona e rotaciona (graus) no plano da mesa.
export function place(obj, x, z, rotDeg = 0, y = null) {
  obj.position.x = x;
  obj.position.z = z;
  if (y !== null) obj.position.y = y;
  obj.rotation.y = deg(rotDeg);
  return obj;
}
