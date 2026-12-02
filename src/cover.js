import * as THREE from 'three';
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js';
import { PALETTE } from './lib/palette.js';

// Capa: canvas WebGL transparente dentro do slide 01 (move junto com o plano 2D).
//  - título CURRICULO/AI em letras 3D escuras (Oswald 700, barra na cor primária), visto de frente, no alto à esquerda;
//  - robô (robo.glb) no canto inferior direito, cortado pela borda: só a cabeça aparece.
//    Animação padrão (idle) + a cabeça vira levemente na direção do mouse.
export function createCover(container, { robot, font: plex }, { DW, DH }) {
  const canvas = document.createElement('canvas');
  canvas.className = 'cover-gl';
  canvas.setAttribute('aria-hidden', 'true');
  container.appendChild(canvas);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setSize(DW, DH, false);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, DW / DH, 0.1, 200);
  camera.position.set(0, 0, 30);
  const halfH = Math.tan(THREE.MathUtils.degToRad(15)) * 30;
  const halfW = halfH * (DW / DH);

  scene.add(new THREE.HemisphereLight('#fbfaf6', '#6d6f72', 1.35));
  const key = new THREE.DirectionalLight('#fff6e8', 2.1);
  key.position.set(-8, 12, 16);
  scene.add(key);

  // ---------- título ----------
  const TEXT = 'CURRICULO/AI';
  const size = 2.6, depth = 0.55;
  const k = size / plex.data.resolution;
  const inkMat = new THREE.MeshStandardMaterial({ color: PALETTE.ink, roughness: 0.42, metalness: 0.08 });
  const primaryMat = new THREE.MeshStandardMaterial({ color: PALETTE.primary, roughness: 0.4, metalness: 0.05 });
  const title = new THREE.Group();
  const letters = [];
  let x = 0;
  for (const ch of TEXT) {
    const adv = plex.data.glyphs[ch].ha * k;
    const geo = new TextGeometry(ch, {
      font: plex, size, depth, curveSegments: 8,
      bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.03, bevelSegments: 2,
    });
    geo.translate(-adv / 2, 0, -depth);
    const pivot = new THREE.Group();
    pivot.position.x = x + adv / 2;
    pivot.add(new THREE.Mesh(geo, ch === '/' ? primaryMat : inkMat));
    title.add(pivot);
    letters.push(pivot);
    x += adv;
  }
  // um pouco acima e à esquerda do centro
  const titleW = x;
  title.position.set(-halfW + halfW * 0.14, halfH * 0.3, 0);
  scene.add(title);
  letters.forEach((l) => { l.userData.restY = l.position.y; });

  // ---------- robô: só a cabeça, saindo da borda inferior direita ----------
  const model = robot.scene;
  const head = model.getObjectByName('cabeca');
  const bot = new THREE.Group();
  bot.add(model);
  scene.add(bot);
  model.updateMatrixWorld(true);
  const headBox0 = new THREE.Box3().setFromObject(head);
  const s = (halfH * 2 * 0.54) / (headBox0.max.y - headBox0.min.y); // cabeça ≈ 54% da altura
  model.scale.setScalar(s);
  model.updateMatrixWorld(true);
  const hb = new THREE.Box3().setFromObject(head);
  const hc = hb.getCenter(new THREE.Vector3());
  model.position.sub(hc); // pivô do grupo = centro da cabeça
  const headW = hb.max.x - hb.min.x;
  const headH = hb.max.y - hb.min.y;
  const restBot = new THREE.Vector3(halfW - headW * 0.5 - halfW * 0.05, -halfH + headH * 0.5 - halfH * 0.02, -2);
  bot.position.copy(restBot);
  // a linha de corte (borda do slide) fica logo abaixo do queixo

  const mixer = new THREE.AnimationMixer(model);
  const idle = THREE.AnimationClip.findByName(robot.animations, 'idle');
  mixer.clipAction(idle).play();
  const headBase = head.quaternion.clone(); // rotação da cabeça sem o "olhar" (vinda da animação)
  const look = new THREE.Euler();
  const lookQ = new THREE.Quaternion();
  const aim = { yaw: 0, pitch: 0 };

  // posição da cabeça na tela do slide (0..1), para o olhar mirar o cursor
  const headScreen = restBot.clone().project(camera);

  function update(dt, mouse) {
    head.quaternion.copy(headBase); // desfaz o olhar do quadro anterior
    mixer.update(dt);
    headBase.copy(head.quaternion);
    // mouse: coordenadas normalizadas da janela (-1..1); a capa ocupa a janela quando ativa
    const tx = THREE.MathUtils.clamp((mouse.x - headScreen.x) * 0.45, -0.55, 0.55);
    const ty = THREE.MathUtils.clamp((-mouse.y - headScreen.y) * -0.3, -0.3, 0.3);
    aim.yaw += (tx - aim.yaw) * Math.min(1, dt * 4);
    aim.pitch += (ty - aim.pitch) * Math.min(1, dt * 4);
    look.set(aim.pitch, aim.yaw, 0);
    lookQ.setFromEuler(look);
    head.quaternion.multiply(lookQ);
    renderer.render(scene, camera);
  }

  let played = false;
  function enter(gsap) {
    if (played) return;
    played = true;
    letters.forEach((l, i) => {
      gsap.fromTo(l.position, { y: l.userData.restY + 7 }, { y: l.userData.restY, duration: 0.9, ease: 'bounce.out', delay: 0.15 + i * 0.06 });
    });
    gsap.fromTo(bot.position, { y: restBot.y - headH * 1.2 }, { y: restBot.y, duration: 1.2, ease: 'back.out(1.4)', delay: 0.7 });
  }

  return {
    canvas,
    setPixelRatio(r) { renderer.setPixelRatio(r); renderer.setSize(DW, DH, false); },
    update,
    enter,
    debug: { scene, camera, bot, title, titleW },
  };
}
