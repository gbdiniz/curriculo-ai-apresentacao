import * as THREE from 'three';
import { PALETTE } from './lib/palette.js';
import { setTextureRenderer } from './lib/textures.js';

const deg = THREE.MathUtils.degToRad;

// Área útil de cada cena no plano da mesa (unidades de mundo).
export const SCENE_W = 16.4;
export const SCENE_D = 9.4;
const SPACING_X = 24;
const SPACING_Z = 18;
const COLS = 5;

export function gridPosition(i) {
  const row = Math.floor(i / COLS);
  const c = i % COLS;
  const col = row % 2 === 0 ? c : COLS - 1 - c;
  return new THREE.Vector3((col - (COLS - 1) / 2) * SPACING_X, 0, (row - 1) * SPACING_Z);
}

export function createWorld(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  setTextureRenderer(renderer);

  const scene = new THREE.Scene();
  const bg = new THREE.Color(PALETTE.deskDark);
  scene.background = bg;
  scene.fog = new THREE.Fog(bg, 70, 190);

  const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 400);

  // Mesa: tampo liso (cor sólida, sem textura repetida)
  const desk = new THREE.Mesh(
    new THREE.PlaneGeometry(320, 320),
    new THREE.MeshStandardMaterial({ color: PALETTE.desk, roughness: 0.96, metalness: 0 }),
  );
  desk.rotation.x = -Math.PI / 2;
  desk.receiveShadow = true;
  scene.add(desk);

  // Luz: céu/chão suave + "janela" direcional com sombra que acompanha o foco.
  scene.add(new THREE.HemisphereLight('#fbfaf6', '#6d6f72', 1.35));
  const sun = new THREE.DirectionalLight('#fff6e8', 2.1);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  sun.shadow.radius = 5;
  const sunOffset = new THREE.Vector3(-9, 22, -6);
  setShadowArea(18);
  scene.add(sun, sun.target);

  function setShadowArea(half) {
    const c = sun.shadow.camera;
    c.left = -half; c.right = half; c.top = half; c.bottom = -half;
    c.near = 1; c.far = 80;
    c.updateProjectionMatrix();
  }

  function focusLight(target, half = 18) {
    sun.position.copy(target).add(sunOffset);
    sun.target.position.copy(target);
    sun.target.updateMatrixWorld();
    setShadowArea(half);
    markShadowDirty(0.1);
  }

  // Sombras só são recalculadas enquanto algo se move (economia em GPU integrada).
  let shadowDirtyUntil = 0;
  function markShadowDirty(seconds) {
    shadowDirtyUntil = Math.max(shadowDirtyUntil, performance.now() + seconds * 1000);
  }

  // Qualidade adaptativa
  const ratios = [Math.min(window.devicePixelRatio, 1.75), 1.25, 1, 0.85].filter((v, i, a) => i === 0 || v < a[0]);
  let ratioIdx = 0;
  let frameAcc = 0, frameN = 0, lastCheck = performance.now();
  function setRatio(i) {
    ratioIdx = i;
    renderer.setPixelRatio(ratios[i]);
    resize();
  }

  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  renderer.setPixelRatio(ratios[0]);
  resize();

  function render(dt) {
    if (performance.now() < shadowDirtyUntil) renderer.shadowMap.needsUpdate = true;
    renderer.render(scene, camera);
    frameAcc += dt; frameN++;
    const now = performance.now();
    if (now - lastCheck > 2500 && frameN > 30) {
      const avg = frameAcc / frameN;
      if (avg > 1 / 45 && ratioIdx < ratios.length - 1) setRatio(ratioIdx + 1);
      frameAcc = 0; frameN = 0; lastCheck = now;
    }
  }

  return { renderer, scene, camera, resize, render, focusLight, markShadowDirty };
}

// ---------- poses de câmera ----------
const TOP_TILT = deg(13);

export function fitDistance(camera, w, d) {
  const vf = deg(camera.fov) / 2;
  const byD = (d / 2) / Math.tan(vf);
  const byW = (w / 2) / (Math.tan(vf) * camera.aspect);
  return Math.max(byD, byW);
}

// Vista de cima levemente inclinada, enquadrando a área da cena.
// straight = câmera a 90° (perpendicular à mesa). Um desvio mínimo mantém o "topo da tela" = -Z no lookAt.
export function topPose(camera, center, { straight = false } = {}) {
  const tilt = straight ? 0.0005 : TOP_TILT;
  const dist = fitDistance(camera, SCENE_W, SCENE_D) * 1.02;
  const target = center.clone();
  const pos = target.clone().add(new THREE.Vector3(0, Math.cos(tilt) * dist, Math.sin(tilt) * dist));
  return { pos, target };
}

// Perspectiva frontal: câmera reta (azimute 0°), inclinada, enquadrando a área da cena.
const PERSP_EL = deg(50);
export function perspPose(camera, center) {
  const dist = fitDistance(camera, SCENE_W, SCENE_D * Math.sin(PERSP_EL)) * 1.26;
  const target = center.clone().add(new THREE.Vector3(0, 0, 0.35));
  const pos = target.clone().add(new THREE.Vector3(0, Math.sin(PERSP_EL) * dist, Math.cos(PERSP_EL) * dist));
  return { pos, target };
}

// Perspectiva 3/4: azimute 0 = câmera vindo de +Z (de frente).
export function orbitPose(center, { azimuth = -25, elevation = 36, distance = 22, offset = [0, 0], targetY = 0 } = {}) {
  const target = center.clone().add(new THREE.Vector3(offset[0], targetY, offset[1]));
  const el = deg(elevation), az = deg(azimuth);
  const pos = target.clone().add(new THREE.Vector3(
    Math.sin(az) * Math.cos(el) * distance,
    Math.sin(el) * distance,
    Math.cos(az) * Math.cos(el) * distance,
  ));
  return { pos, target };
}
