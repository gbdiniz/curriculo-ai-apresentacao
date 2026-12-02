import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { gsap } from 'gsap';
import { iconGeometry } from '../lib/icon3d.js';
import { iconSvg } from '../icons.js';
import { PALETTE } from '../lib/palette.js';
import { surgir, esconder } from '../lib/surgir.js';
import { textCenter } from '../lib/layout.js';

// Entrada "icones3d": ícones Lucide em 3D, cheios (src/lib/icon3d.js), surgem girando sobre o papel vazio,
// assentam de frente balançando de leve e então voam até o título da sua coluna, encolhendo e
// esmaecendo enquanto o conteúdo do slide entra (cascata "surgir" + divisória desenhada).
//   intro: { type: 'icones3d', icons: [{ name: 'triangle-alert', color: 'red' }, { name: 'lightbulb', color: 'green' }] }
//   name  -> ícone Lucide (registrado em src/icons.js)
//   color -> chave de PALETTE (src/lib/palette.js) ou cor CSS
//   detail-> (opcional) cor dos detalhes internos em relevo, como o "!" do alerta; padrão: PALETTE.card
//   to    -> (opcional) seletor do elemento onde o ícone pousa; padrão: o k-ésimo `.split-title` do slide
const START_PX = 300;  // altura do ícone ao girar, em px do slide
const END_PX = 58;     // altura ao pousar no título
const GAP_PX = 520;    // distância entre os centros dos ícones ao girar
const T_VIRAR = 2.2;   // s: quando os ícones partem para os títulos

function shadowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(28, 36, 48, 0.55)');
  grad.addColorStop(0.55, 'rgba(28, 36, 48, 0.18)');
  grad.addColorStop(1, 'rgba(28, 36, 48, 0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createIcones3d({ slide, el, targets }, { DW, DH }) {
  const cfg = slide.intro;
  const layer = document.createElement('div');
  layer.className = 'intro3d';
  layer.setAttribute('aria-hidden', 'true');
  const canvas = document.createElement('canvas');
  layer.appendChild(canvas);
  el.appendChild(layer);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.setSize(DW, DH, false);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.75;
  pmrem.dispose();
  const key = new THREE.DirectionalLight('#fff6e8', 2.2);
  key.position.set(-8, 12, 16); // mesma luz da capa: alto à esquerda
  scene.add(key);

  const camera = new THREE.PerspectiveCamera(30, DW / DH, 0.1, 200);
  camera.position.set(0, 0, 30);
  const halfH = Math.tan(THREE.MathUtils.degToRad(15)) * 30;
  const upp = (2 * halfH) / DH; // unidades do mundo por px do slide
  const toWorld = (p) => new THREE.Vector3((p.x - DW / 2) * upp, (DH / 2 - p.y) * upp, 0);

  const shadowTex = shadowTexture();
  const icons = cfg.icons.map((ic, k) => {
    const { body, detail } = iconGeometry(iconSvg(ic.name));
    const bb = body.boundingBox;
    const h = bb.max.y - bb.min.y;
    const glossy = (color) => new THREE.MeshPhysicalMaterial({
      color, roughness: 0.32, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.18,
    });
    const spinner = new THREE.Group();           // giro principal (entrada e voo)
    spinner.add(new THREE.Mesh(body, glossy(PALETTE[ic.color] ?? ic.color)));
    if (detail) spinner.add(new THREE.Mesh(detail, glossy(PALETTE[ic.detail] ?? ic.detail ?? PALETTE.card)));
    const wobble = new THREE.Group();            // balanço suave enquanto está parado
    wobble.add(spinner);
    const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false });
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), shadowMat);
    shadow.position.set(0, bb.min.y - 3.2, -2);
    const holder = new THREE.Group();            // posição + escala no slide
    holder.add(wobble, shadow);
    holder.visible = false;
    scene.add(holder);
    return {
      k, cfg: ic, holder, wobble, spinner, shadow, shadowMat,
      width: bb.max.x - bb.min.x, h, dir: k % 2 ? 1 : -1, amp: 0, end: null,
    };
  });

  const split = el.querySelector('.page--split');
  let tl = null;
  let running = false;

  function render() {
    const t = performance.now() / 1000;
    for (const ic of icons) {
      ic.wobble.rotation.y = Math.sin(t * 1.7 + ic.k * 1.3) * 0.3 * ic.amp;
      ic.wobble.position.y = Math.sin(t * 2.1 + ic.k * 2) * 0.55 * ic.amp;
      // a sombra estreita quando o ícone está de perfil
      const face = Math.abs(Math.cos(ic.spinner.rotation.y + ic.wobble.rotation.y));
      ic.shadow.scale.set(ic.width * (0.28 + 0.62 * face), 3.4, 1);
    }
    renderer.render(scene, camera);
  }
  function start() { if (!running) { running = true; gsap.ticker.add(render); } }
  function stop() { if (running) { running = false; gsap.ticker.remove(render); } }

  // onde cada ícone gira e onde pousa (medido uma vez: o slide tem tamanho fixo e as fontes já carregaram)
  function measure() {
    if (icons[0].end) return;
    const titles = el.querySelectorAll('.split-title');
    const n = icons.length;
    icons.forEach((ic) => {
      const sx = DW / 2 + (ic.k - (n - 1) / 2) * GAP_PX;
      ic.startPos = toWorld({ x: sx, y: DH / 2 - 10 });
      const to = ic.cfg.to ? el.querySelector(ic.cfg.to) : titles[ic.k];
      ic.end = to ? toWorld(textCenter(to, el)) : ic.startPos.clone();
      ic.s0 = (START_PX * upp) / ic.h;
      ic.s1 = (END_PX * upp) / ic.h;
    });
  }

  function reset() {
    tl?.kill();
    stop();
    gsap.set(layer, { autoAlpha: 0 });
    icons.forEach((ic) => { ic.holder.visible = false; });
    if (split) gsap.set(split, { '--split': 0 });
    esconder(targets);
  }

  function play() {
    reset();
    measure();
    gsap.set(layer, { autoAlpha: 1 });
    tl = gsap.timeline({ onComplete: stop });
    start();
    for (const ic of icons) {
      const d = ic.k * 0.18;
      ic.holder.visible = true;
      ic.holder.position.copy(ic.startPos);
      ic.holder.scale.setScalar(0.001);
      ic.spinner.rotation.set(0.5, ic.dir * Math.PI * 4, 0);
      ic.amp = 0;
      ic.shadowMat.opacity = 1;
      // entrada: cresce girando rápido e desacelera até ficar de frente
      tl.to(ic.holder.scale, { x: ic.s0, y: ic.s0, z: ic.s0, duration: 0.9, ease: 'back.out(1.7)' }, d);
      tl.to(ic.spinner.rotation, { x: 0, y: 0, duration: 1.9, ease: 'power3.out' }, d);
      tl.to(ic, { amp: 1, duration: 0.6, ease: 'sine.inOut' }, d + 1.2);
      // voo até o título: encolhe, dá uma última volta e some
      const at = T_VIRAR + ic.k * 0.08;
      tl.to(ic, { amp: 0, duration: 0.35, ease: 'sine.out' }, at);
      tl.to(ic.shadowMat, { opacity: 0, duration: 0.3 }, at);
      tl.to(ic.holder.position, { x: ic.end.x, y: ic.end.y, duration: 0.8, ease: 'power3.inOut' }, at);
      tl.to(ic.holder.scale, { x: ic.s1, y: ic.s1, z: ic.s1, duration: 0.8, ease: 'power3.inOut' }, at);
      tl.to(ic.spinner.rotation, { y: -ic.dir * Math.PI * 2, duration: 0.8, ease: 'power2.in' }, at);
    }
    tl.to(layer, { autoAlpha: 0, duration: 0.45, ease: 'power1.in' }, T_VIRAR + 0.42);
    tl.call(() => surgir(targets), null, T_VIRAR + 0.35);
    if (split) tl.to(split, { '--split': 1, duration: 1.0, ease: 'power2.out' }, T_VIRAR + 0.5);
  }

  return {
    reset,
    play,
    setPixelRatio(r) { renderer.setPixelRatio(r); renderer.setSize(DW, DH, false); },
  };
}
