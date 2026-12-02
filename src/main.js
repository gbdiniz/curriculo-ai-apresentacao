import '@fontsource/ibm-plex-sans/latin-400.css';
import '@fontsource/ibm-plex-sans/latin-500.css';
import '@fontsource/ibm-plex-sans/latin-600.css';
import '@fontsource/ibm-plex-sans/latin-700.css';
import '@fontsource/ibm-plex-sans/latin-400-italic.css';
import '@fontsource/ibm-plex-mono/latin-400.css';
import '@fontsource/ibm-plex-mono/latin-500.css';
import '@fontsource/ibm-plex-mono/latin-600.css';
import '@fontsource/ibm-plex-mono/latin-700.css';
import '@fontsource/oswald/latin-600.css';
import '@fontsource/oswald/latin-700.css';
import './style.css';

import { gsap } from 'gsap';
import { SLIDES } from './content.js';
import { createSync } from './sync.js';
import { loadAssets } from './assets.js';
import { createCover } from './cover.js';
import { paperGrainURL } from './lib/grain.js';
import { icon } from './icons.js';
import { SURGIR, surgir, esconder, reduceMotion } from './lib/surgir.js';
import { createIntro } from './intros/index.js';

// ---------- plano 2D ----------
// Cada slide é uma região de 1600 × 900 (unidades de design) num único "papel" contínuo.
// A câmera é { x, y } (centro, em unidades do plano) + zoom z (1 = slide preenche a janela).
const DW = 1600, DH = 900;
const STEP_X = DW + 560, STEP_Y = DH + 460;
const COLS = 5;
const GRAIN = 320;
const TRAVEL = reduceMotion ? 0.6 : 1.7;
// Efeitos 3D dos slides (CSS): inclinação máxima pelo mouse e giro na chegada/saída, em graus.
const TILT = { x: 4.5, y: 3 };
const SWING = { x: 22, y: 14 };
const PERSP = 2200;

function cellOf(i) {
  const row = Math.floor(i / COLS);
  const c = i % COLS;
  const col = row % 2 === 0 ? c : COLS - 1 - c; // serpentina
  return { x: col * STEP_X, y: row * STEP_Y };
}

async function loadFonts() {
  const specs = ['500 16px "IBM Plex Mono"', '600 16px "IBM Plex Mono"', '700 16px "IBM Plex Mono"', '400 16px "IBM Plex Sans"', '600 16px "IBM Plex Sans"', '600 16px Oswald', '700 16px Oswald'];
  await Promise.all(specs.map((s) => document.fonts.load(s)));
}

// Quadro de imagem: tenta public/<data-src>(.jpg|.png|.webp); se existir, substitui o tracejado.
function loadMedia(el) {
  const src = el.dataset.src;
  if (!src) return;
  const candidates = /\.\w+$/.test(src) ? [src] : ['.jpg', '.png', '.webp'].map((ext) => src + ext);
  const tryNext = () => {
    const url = candidates.shift();
    if (!url) return;
    const img = new Image();
    img.onload = () => {
      img.alt = el.querySelector('figcaption')?.textContent ?? '';
      el.appendChild(img);
      el.classList.add('has-img');
    };
    img.onerror = tryNext;
    img.src = url;
  };
  tryNext();
}

async function boot() {
  const [, assets] = await Promise.all([loadFonts(), loadAssets()]);
  const stage = document.getElementById('stage');
  const plane = document.getElementById('plane');
  stage.style.backgroundImage = `url(${paperGrainURL(GRAIN)})`;

  // ---------- slides no plano ----------
  let flip = false;
  const entries = SLIDES.map((slide, i) => {
    const pos = cellOf(i);
    const el = document.createElement('section');
    el.className = `slide slide--${slide.kind ?? 'content'}`;
    el.dataset.index = i;
    el.style.left = pos.x + 'px';
    el.style.top = pos.y + 'px';
    el.setAttribute('aria-label', slide.label);
    const deco = slide.icons?.length
      ? `<div class="deco">${slide.icons.slice(0, 3).map((n, k) => icon(n, `ico ico--${k}`)).join('')}</div>`
      : '';
    if (!slide.kind) {
      // texto + quadro de imagem, alternando o lado
      if (/page--split/.test(slide.html)) el.classList.add('slide--wide');
      if (flip) el.classList.add('is-flip');
      flip = !flip;
      el.innerHTML = `
        <div class="slide__text">${deco}${slide.html}</div>
        <figure class="media" data-src="images/${slide.id}"><figcaption>imagem · ${slide.media ?? slide.label}</figcaption></figure>`;
    } else {
      el.innerHTML = slide.html ? `<div class="slide__text">${deco}${slide.html}</div>` : '';
    }
    plane.appendChild(el);
    el.querySelectorAll('.media').forEach(loadMedia);
    // só o que está visível entra na cascata (ex.: a fileira de ícones está oculta via CSS)
    const targets = [...el.querySelectorAll(SURGIR)].filter((t) => t.getClientRects().length > 0);
    targets.forEach((t) => t.setAttribute('data-surgir', ''));
    const entry = { slide, el, targets, cx: pos.x + DW / 2, cy: pos.y + DH / 2, rot: { rx: 0, ry: 0 } };
    entry.intro = createIntro(entry, { DW, DH }); // entrada própria do slide (src/intros/)
    entry.intro?.reset();
    return entry;
  });

  const coverEntry = entries.find((e) => e.slide.kind === 'cover');
  const cover = coverEntry ? createCover(coverEntry.el, assets, { DW, DH }) : null;

  // ---------- câmera ----------
  const cam = { x: entries[0].cx, y: entries[0].cy, z: 1 };
  let fit = 1;
  function measure() {
    fit = Math.min(window.innerWidth / DW, window.innerHeight / DH);
    const ratio = Math.min(2.5, (window.devicePixelRatio || 1) * fit);
    cover?.setPixelRatio(ratio);
    entries.forEach((e) => e.intro?.setPixelRatio?.(ratio));
  }
  measure();

  function applyCamera() {
    const s = fit * cam.z;
    const tx = window.innerWidth / 2 - cam.x * s;
    const ty = window.innerHeight / 2 - cam.y * s;
    plane.style.transform = `translate(${tx}px, ${ty}px) scale(${s})`;
    // o grão do papel acompanha o plano (dá a sensação de deslocamento)
    stage.style.backgroundSize = `${GRAIN * s}px ${GRAIN * s}px`;
    stage.style.backgroundPosition = `${tx}px ${ty}px`;
  }

  let current = -1;
  let tl = null;
  let traveling = false;
  const mouse = { x: 0, y: 0 };

  // ---------- 3D dos slides ----------
  // giro = e.rot (chegada/saída, via GSAP) + tilt (mouse, suavizado, só no slide atual)
  const tilt = { rx: 0, ry: 0 };
  let leaving = null;
  function render3d(e, mrx = 0, mry = 0) {
    if (!e || e.slide.kind === 'cover') return;
    const rx = e.rot.rx + mrx, ry = e.rot.ry + mry;
    e.el.style.transform = `perspective(${PERSP}px) rotateX(${rx.toFixed(3)}deg) rotateY(${ry.toFixed(3)}deg)`;
    // luz vem do alto à esquerda; o giro desloca a extrusão dos títulos e as sombras
    e.el.style.setProperty('--lx', (1 - ry * 0.09).toFixed(3));
    e.el.style.setProperty('--ly', (1.2 + rx * 0.09).toFixed(3));
  }
  function rest3d(e) {
    if (!e) return;
    gsap.killTweensOf(e.rot);
    e.rot.rx = 0; e.rot.ry = 0;
    render3d(e);
  }

  const hudIndex = document.getElementById('hud-index');
  const hudLabel = document.getElementById('hud-label');
  const hudBar = document.getElementById('hud-bar');

  function goTo(i, { instant = false, broadcast = true } = {}) {
    i = Math.max(0, Math.min(SLIDES.length - 1, i));
    if (i === current && !instant) return;
    const prev = entries[current];
    current = i;
    if (tl) tl.kill();
    const e = entries[i];
    entries.forEach((x) => x.el.classList.toggle('is-current', x === e));

    const from = { ...cam };
    const dx = (e.cx - from.x) / STEP_X, dy = (e.cy - from.y) / STEP_Y;
    const sx = Math.sign(Math.round(dx * 100)), sy = Math.sign(Math.round(dy * 100));
    const dist = Math.hypot(dx, dy);
    const dur = instant || dist < 1e-3 ? 0 : Math.min(TRAVEL * 1.5, TRAVEL * (0.75 + dist * 0.18));
    // afasta (zoom out) no meio do caminho e aproxima na chegada
    const dip = Math.min(0.62, 0.42 + dist * 0.06);
    traveling = dur > 0;
    plane.classList.toggle('is-moving', traveling);
    const prox = { p: 0 };
    tl = gsap.timeline({
      onComplete: () => {
        traveling = false;
        plane.classList.remove('is-moving');
        rest3d(leaving);
        leaving = null;
        // o slide que ficou para trás volta ao estado inicial (a entrada se repete ao voltar)
        entries.forEach((x) => {
          if (x === e) return;
          if (x.intro) x.intro.reset();
          else if (x.targets.length) esconder(x.targets);
        });
      },
    });
    tl.to(prox, {
      p: 1, duration: dur, ease: 'power2.inOut',
      onUpdate: () => {
        const p = prox.p;
        cam.x = from.x + (e.cx - from.x) * p;
        cam.y = from.y + (e.cy - from.y) * p;
        cam.z = from.z + (1 - from.z) * p - Math.sin(Math.PI * p) * dip;
        applyCamera();
      },
    });
    if (e.slide.kind === 'cover' && cover) tl.call(() => cover.enter(gsap), null, Math.max(0, dur - 0.5));

    // giro 3D: o slide anterior vira para longe; o novo chega virado e se endireita ao pousar
    if (leaving && leaving !== e) rest3d(leaving);
    leaving = null;
    if (dur > 0 && !reduceMotion && prev !== e) {
      if (prev) {
        leaving = prev;
        gsap.killTweensOf(prev.rot);
        gsap.to(prev.rot, { rx: -sy * SWING.y, ry: sx * SWING.x, duration: dur * 0.55, ease: 'power2.in' });
      }
      gsap.killTweensOf(e.rot);
      e.rot.rx = sy * SWING.y; e.rot.ry = -sx * SWING.x;
      render3d(e);
      tl.to(e.rot, { rx: 0, ry: 0, duration: 1.3, ease: 'power3.out' }, Math.max(0, dur - 0.6));
    } else {
      rest3d(e);
    }
    if (e.intro && prev !== e) {
      e.intro.reset();
      tl.call(() => e.intro.play(), null, Math.max(0, dur - 0.35));
    } else if (e.targets.length && prev !== e) {
      esconder(e.targets);
      tl.call(() => surgir(e.targets), null, Math.max(0, dur - 0.35));
    }

    hudIndex.textContent = `${String(i + 1).padStart(2, '0')} / ${String(SLIDES.length).padStart(2, '0')}`;
    hudLabel.textContent = e.slide.label;
    hudBar.style.transform = `scaleX(${(i + 1) / SLIDES.length})`;
    document.body.dataset.slide = e.slide.id;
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

  let idleTimer = setTimeout(() => document.body.classList.add('idle'), 2500);
  window.addEventListener('pointermove', (ev) => {
    mouse.x = (ev.clientX / window.innerWidth) * 2 - 1;
    mouse.y = (ev.clientY / window.innerHeight) * 2 - 1;
    document.body.classList.remove('idle');
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => document.body.classList.add('idle'), 2500);
  });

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

  window.addEventListener('resize', () => { measure(); applyCamera(); });

  // ---------- loop (só a capa 3D precisa de quadros contínuos) ----------
  let last = performance.now();
  let lastRaf = last;
  function coverVisible() {
    if (!coverEntry) return false;
    const s = fit * cam.z;
    return Math.abs(coverEntry.cx - cam.x) * s < window.innerWidth / 2 + DW * s / 2
      && Math.abs(coverEntry.cy - cam.y) * s < window.innerHeight / 2 + DH * s / 2;
  }
  function tick(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (cover && coverVisible()) cover.update(dt, mouse);
    // inclinação pelo mouse no slide atual; parado (idle) volta a ficar reto
    const cur = entries[current];
    if (cur && cur.slide.kind !== 'cover') {
      const still = reduceMotion || document.body.classList.contains('idle');
      const trx = still ? 0 : mouse.y * TILT.y;
      const try_ = still ? 0 : -mouse.x * TILT.x;
      const k = Math.min(1, dt * 4);
      tilt.rx += (trx - tilt.rx) * k;
      tilt.ry += (try_ - tilt.ry) * k;
      render3d(cur, tilt.rx, tilt.ry);
    }
    render3d(leaving);
  }
  function frame(now) {
    lastRaf = performance.now();
    tick(now);
    requestAnimationFrame(frame);
  }
  // Só em desenvolvimento: se o navegador congelar o rAF (pré-visualização / aba oculta),
  // um timer conduz GSAP e o render para permitir inspeção.
  if (import.meta.env.DEV) {
    setInterval(() => {
      if (performance.now() - lastRaf < 250) return;
      gsap.ticker.tick();
      tick(performance.now());
    }, 40);
  }

  // ---------- início ----------
  const fromHash = Number((location.hash.match(/#\/(\d+)/) || [])[1]) - 1;
  const start = Number.isFinite(fromHash) && fromHash >= 0 ? fromHash : 0;
  cam.x = entries[start].cx; cam.y = entries[start].cy;
  requestAnimationFrame(frame);
  if (import.meta.env.DEV) window.__app = { entries, goTo, cam, cover, applyCamera, tilt, mouse };
  document.body.classList.add('ready');
  goTo(start);
  // primeiro pouso: começa afastado sobre o papel e aproxima do slide inicial
  const z = { v: 0.55 };
  gsap.to(z, { v: 1, duration: reduceMotion ? 0.3 : 1.3, ease: 'power3.out', onUpdate: () => { cam.z = z.v; applyCamera(); } });
}

boot().catch((err) => {
  console.error(err);
  document.getElementById('loader').textContent = 'Erro ao carregar: ' + err.message;
});
