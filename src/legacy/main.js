import '@fontsource/ibm-plex-sans/latin-400.css';
import '@fontsource/ibm-plex-sans/latin-500.css';
import '@fontsource/ibm-plex-sans/latin-600.css';
import '@fontsource/ibm-plex-sans/latin-700.css';
import '@fontsource/ibm-plex-sans/latin-400-italic.css';
import '@fontsource/ibm-plex-mono/latin-400.css';
import '@fontsource/ibm-plex-mono/latin-500.css';
import '@fontsource/ibm-plex-mono/latin-600.css';
import '@fontsource/ibm-plex-mono/latin-700.css';
import './style.css';

import * as THREE from 'three';
import { gsap } from 'gsap';
import { SLIDES } from './content.js';
import { createWorld, gridPosition, topPose, perspPose, orbitPose, fitDistance, SCENE_D } from './world.js';
import { buildScene } from './scenes.js';
import { mapElementToSheet, projectPoint } from './overlay.js';
import { createSync } from './sync.js';
import { loadAssets } from './assets.js';

const PANEL_W = 1000;
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const TRAVEL = reduceMotion ? 0.7 : 1.9;

async function loadFonts() {
  const specs = ['500 16px "IBM Plex Mono"', '600 16px "IBM Plex Mono"', '700 16px "IBM Plex Mono"', '500 16px "IBM Plex Sans"', '600 16px "IBM Plex Sans"'];
  await Promise.all(specs.map((s) => document.fonts.load(s)));
}

async function boot() {
  const [, assets] = await Promise.all([loadFonts(), loadAssets()]);
  const canvas = document.getElementById('gl');
  const world = createWorld(canvas);
  const { camera, scene } = world;

  // ---------- cenas na mesa ----------
  const entries = SLIDES.map((slide, i) => {
    const built = slide.view === 'overview' ? null : buildScene(slide.id, assets);
    const center = gridPosition(i);
    if (built) {
      built.group.position.copy(center);
      scene.add(built.group);
    }
    return { slide, built, center };
  });
  scene.updateMatrixWorld(true);

  const gridCenter = new THREE.Box3().setFromPoints(entries.filter((e) => e.built).map((e) => e.center)).getCenter(new THREE.Vector3());

  // Slides cujo texto é "impresso" numa folha 3D (vista de cima ou perspectiva frontal).
  function onSheet(e) {
    return ['top', 'persp', 'front'].includes(e.slide.view) && !!e.built?.anchor;
  }

  // ---------- painéis HTML ----------
  const panelsRoot = document.getElementById('panels');
  const labelsRoot = document.getElementById('labels');
  entries.forEach((e, i) => {
    const el = document.createElement('div');
    if (onSheet(e)) {
      const { w, h } = e.built.anchor;
      el.className = 'panel panel--sheet';
      el.style.width = PANEL_W + 'px';
      el.style.height = Math.round(PANEL_W * h / w) + 'px';
    } else {
      el.className = 'panel panel--free';
    }
    el.innerHTML = e.slide.html;
    el.dataset.index = i;
    panelsRoot.appendChild(el);
    e.el = el;

    if (e.built) {
      const lab = document.createElement('div');
      lab.className = 'scene-label';
      lab.innerHTML = `<span>${String(i + 1).padStart(2, '0')}</span>${e.slide.short ?? e.slide.label}`;
      labelsRoot.appendChild(lab);
      e.label = lab;
    }
  });

  // ---------- poses ----------
  function poseFor(i) {
    const e = entries[i];
    if (e.slide.view === 'top') return topPose(camera, e.center, { straight: !!e.built?.view?.straight });
    if (e.slide.view === 'persp') return perspPose(camera, e.center);
    if (e.slide.view === 'three4' || e.slide.view === 'front') return orbitPose(e.center, e.built.view);
    const d = fitDistance(camera, 150, 62);
    return orbitPose(gridCenter, { azimuth: 0, elevation: 62, distance: d * 1.24, offset: [-31, -6] });
  }

  const cam = { pos: new THREE.Vector3(), target: new THREE.Vector3() };
  const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  let current = -1;
  let tl = null;
  let traveling = false;
  let overviewMix = 0;

  const hudIndex = document.getElementById('hud-index');
  const hudLabel = document.getElementById('hud-label');
  const hudBar = document.getElementById('hud-bar');

  function showPanel(i, show) {
    const el = entries[i]?.el;
    if (!el) return;
    gsap.killTweensOf(el);
    if (show) {
      el.classList.add('is-active');
      gsap.fromTo(el, { opacity: 0 }, { opacity: 1, duration: reduceMotion ? 0.2 : 0.7, ease: 'power2.out' });
    } else {
      gsap.to(el, { opacity: 0, duration: 0.25, onComplete: () => el.classList.remove('is-active') });
    }
  }

  function goTo(i, { instant = false, broadcast = true } = {}) {
    i = Math.max(0, Math.min(SLIDES.length - 1, i));
    if (i === current && !instant) return;
    const prev = current;
    current = i;
    if (prev >= 0) showPanel(prev, false);
    if (tl) tl.kill();

    const from = { pos: cam.pos.clone(), target: cam.target.clone() };
    const to = poseFor(i);
    const e = entries[i];
    const toOverview = e.slide.view === 'overview';

    tl = gsap.timeline();
    traveling = true;
    let arrive = 0.05;
    if (instant) {
      cam.pos.copy(to.pos);
      cam.target.copy(to.target);
    } else {
      const dist = from.target.distanceTo(to.target);
      const lift = Math.min(9, dist * 0.22);
      const dur = Math.min(TRAVEL * 1.4, TRAVEL * (0.6 + dist / 40));
      const prox = { p: 0 };
      tl.to(prox, {
        p: 1, duration: dur, ease: 'power2.inOut',
        onUpdate: () => {
          const p = prox.p;
          cam.pos.lerpVectors(from.pos, to.pos, p);
          cam.pos.y += Math.sin(Math.PI * p) * lift;
          cam.target.lerpVectors(from.target, to.target, p);
        },
      }, 0);
      if (e.built) e.built.enter(tl, dur * 0.42);
      arrive = Math.max(0.05, dur - 0.15);
    }
    if (instant && e.built) e.built.enter(tl, 0.1);
    gsap.to({ v: overviewMix }, { v: toOverview ? 1 : 0, duration: 0.8, delay: instant ? 0 : TRAVEL * 0.5, onUpdate() { overviewMix = this.targets()[0].v; } });

    tl.call(() => { traveling = false; showPanel(i, true); }, null, arrive);
    world.markShadowDirty((tl.duration() || 1) + 3.2);

    hudIndex.textContent = `${String(i + 1).padStart(2, '0')} / ${String(SLIDES.length).padStart(2, '0')}`;
    hudLabel.textContent = e.slide.label;
    hudBar.style.transform = `scaleX(${(i + 1) / SLIDES.length})`;
    document.body.dataset.view = e.slide.view;
    history.replaceState(null, '', `#/${i + 1}`);
    if (broadcast) sync.sendState(i);
  }

  // ---------- sincronização com a janela do apresentador ----------
  const sync = createSync({
    onCommand(cmd) {
      if (cmd.type === 'next') goTo(current + 1);
      if (cmd.type === 'prev') goTo(current - 1);
      if (cmd.type === 'go') goTo(cmd.index);
      if (cmd.type === 'hello') sync.sendState(current);
    },
  });

  // ---------- entrada ----------
  window.addEventListener('keydown', (ev) => {
    if (ev.target instanceof HTMLInputElement) return;
    const k = ev.key;
    if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(k)) { ev.preventDefault(); goTo(current + 1); }
    else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(k)) { ev.preventDefault(); goTo(current - 1); }
    else if (k === 'Home') goTo(0);
    else if (k === 'End') goTo(SLIDES.length - 1);
    else if (k === 'f' || k === 'F') toggleFullscreen();
    else if (k === 'n' || k === 'N') openPresenter();
    else if (k === 'h' || k === 'H') document.body.classList.toggle('hide-hud');
    else if (k === '?') document.body.classList.toggle('show-help');
    else if (/^[1-9]$/.test(k) && ev.altKey) goTo(Number(k) - 1);
  });

  let wheelLock = 0;
  window.addEventListener('wheel', (ev) => {
    const now = performance.now();
    if (now < wheelLock || Math.abs(ev.deltaY) < 25) return;
    wheelLock = now + 1100;
    goTo(current + (ev.deltaY > 0 ? 1 : -1));
  }, { passive: true });

  let touchX = null;
  window.addEventListener('touchstart', (ev) => { touchX = ev.touches[0].clientX; }, { passive: true });
  window.addEventListener('touchend', (ev) => {
    if (touchX === null) return;
    const dx = ev.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 50) goTo(current + (dx < 0 ? 1 : -1));
    touchX = null;
  });

  window.addEventListener('pointermove', (ev) => {
    mouse.x = (ev.clientX / window.innerWidth) * 2 - 1;
    mouse.y = (ev.clientY / window.innerHeight) * 2 - 1;
    document.body.classList.remove('idle');
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => document.body.classList.add('idle'), 2500);
  });
  let idleTimer = setTimeout(() => document.body.classList.add('idle'), 2500);

  document.getElementById('btn-prev').addEventListener('click', () => goTo(current - 1));
  document.getElementById('btn-next').addEventListener('click', () => goTo(current + 1));
  document.getElementById('btn-notes').addEventListener('click', openPresenter);
  document.getElementById('btn-full').addEventListener('click', toggleFullscreen);

  function toggleFullscreen() {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.();
  }
  function openPresenter() {
    window.open('presenter.html', 'curriculo-ai-presenter', 'width=1100,height=720');
  }

  window.addEventListener('resize', () => {
    world.resize();
    // reenquadra a pose atual sem animação de viagem
    if (!traveling && current >= 0) {
      const p = poseFor(current);
      cam.pos.copy(p.pos);
      cam.target.copy(p.target);
    }
  });

  // ---------- loop ----------
  const right = new THREE.Vector3();
  const up = new THREE.Vector3();
  const lookAt = new THREE.Vector3();
  const tmp = new THREE.Vector3();
  let last = performance.now();
  let t = 0;
  let lastRaf = performance.now();
  function frame(now) {
    lastRaf = performance.now();
    tick(now);
    requestAnimationFrame(frame);
  }
  // Só em desenvolvimento: se o navegador congelar o rAF (aba em segundo plano / pré-visualização),
  // um timer conduz GSAP e o render para permitir inspeção.
  if (import.meta.env.DEV) {
    setInterval(() => {
      if (performance.now() - lastRaf < 250) return;
      gsap.ticker.tick();
      tick(performance.now());
    }, 40);
  }
  function tick(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    t += dt;
    mouse.sx += (mouse.x - mouse.sx) * Math.min(1, dt * 2.5);
    mouse.sy += (mouse.y - mouse.sy) * Math.min(1, dt * 2.5);

    // paralaxe sutil + respiração
    camera.position.copy(cam.pos);
    camera.lookAt(cam.target);
    camera.updateMatrixWorld();
    right.setFromMatrixColumn(camera.matrixWorld, 0);
    up.setFromMatrixColumn(camera.matrixWorld, 1);
    const amp = reduceMotion ? 0 : (current >= 0 && onSheet(entries[current]) ? 0.16 : 0.45);
    camera.position.addScaledVector(right, mouse.sx * amp + Math.sin(t * 0.35) * amp * 0.25);
    camera.position.addScaledVector(up, -mouse.sy * amp * 0.6 + Math.cos(t * 0.27) * amp * 0.2);
    lookAt.copy(cam.target);
    // Reusa o "up" da orientação base: evita giro de guinada quando a câmera olha a 90° para baixo.
    camera.up.copy(up);
    camera.lookAt(lookAt);
    camera.up.set(0, 1, 0);
    camera.updateMatrixWorld();

    for (const e of entries) e.built?.update?.(dt);
    world.focusLight(cam.target, 18 + overviewMix * 44);
    scene.fog.near = 70 + overviewMix * 60;
    scene.fog.far = 190 + overviewMix * 120;
    world.render(dt);

    // texto impresso acompanha a folha
    if (current >= 0) {
      const e = entries[current];
      if (e.el.classList.contains('is-active') && onSheet(e)) {
        const { mesh, w, h } = e.built.anchor;
        mapElementToSheet(e.el, PANEL_W, parseFloat(e.el.style.height), mesh, w, h, camera);
      }
    }
    // etiquetas da visão geral
    labelsRoot.style.opacity = overviewMix.toFixed(3);
    if (overviewMix > 0.01) {
      for (const e of entries) {
        if (!e.label) continue;
        tmp.copy(e.center).add(new THREE.Vector3(0, 0, -SCENE_D / 2 - 0.6));
        const p = projectPoint(tmp, camera);
        e.label.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -100%)`;
      }
    }
  }

  // ---------- início ----------
  const fromHash = Number((location.hash.match(/#\/(\d+)/) || [])[1]) - 1;
  const start = Number.isFinite(fromHash) && fromHash >= 0 ? fromHash : 0;
  // começa no alto, sobre a mesa, e "pousa" na primeira cena
  const intro = poseFor(start);
  cam.target.copy(intro.target);
  cam.pos.copy(intro.target).add(new THREE.Vector3(0, 60, 30));
  requestAnimationFrame(frame);
  if (import.meta.env.DEV) window.__app = { entries, goTo, cam, camera, world };
  document.body.classList.add('ready');
  goTo(start);
}

boot().catch((err) => {
  console.error(err);
  document.getElementById('loader').textContent = 'Erro ao montar a mesa: ' + err.message;
});
