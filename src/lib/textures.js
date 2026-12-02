import * as THREE from 'three';
import { PALETTE, FONT_MONO, FONT_SANS } from './palette.js';

const MAX_ANISO = 8;
let renderer = null;
export function setTextureRenderer(r) { renderer = r; }

function finish(tex, { repeat = null, srgb = true } = {}) {
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer ? Math.min(MAX_ANISO, renderer.capabilities.getMaxAnisotropy()) : 4;
  if (repeat) {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat[0], repeat[1]);
  }
  tex.needsUpdate = true;
  return tex;
}

function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

// ---------- grão de papel (canvas reutilizado como base de todas as folhas) ----------
let paperCanvas = null;
function getPaperCanvas() {
  if (paperCanvas) return paperCanvas;
  const S = 512;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, S, S);
  const r = rng(7);
  const img = ctx.getImageData(0, 0, S, S);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (r() - 0.5) * 14;
    img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n;
  }
  ctx.putImageData(img, 0, 0);
  ctx.globalAlpha = 0.05;
  ctx.strokeStyle = '#6b5a40';
  for (let i = 0; i < 260; i++) {
    const x = r() * S, y = r() * S, a = r() * Math.PI, l = 4 + r() * 14;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  paperCanvas = c;
  return c;
}

let paperTex = null;
export function paperTexture() {
  if (!paperTex) paperTex = finish(new THREE.CanvasTexture(getPaperCanvas()), { repeat: [1, 1] });
  return paperTex;
}

// ---------- tampo cinza fosco ----------
export function deskTexture() {
  const S = 512;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, S, S);
  const r = rng(42);
  const img = ctx.getImageData(0, 0, S, S);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (r() - 0.5) * 22;
    img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n;
  }
  ctx.putImageData(img, 0, 0);
  // manchas largas e suaves (uso da mesa)
  for (let i = 0; i < 18; i++) {
    const x = r() * S, y = r() * S, rad = 40 + r() * 120;
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, `rgba(0,0,0,${0.025 + r() * 0.03})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);
  }
  return finish(new THREE.CanvasTexture(c), { repeat: [24, 24] });
}

// ---------- sombra de contato (retângulo desfocado) ----------
let shadowTex = null;
export function contactShadowTexture() {
  if (shadowTex) return shadowTex;
  const S = 256, pad = 40;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const ctx = c.getContext('2d');
  ctx.filter = 'blur(14px)';
  ctx.fillStyle = '#000';
  ctx.fillRect(pad, pad, S - pad * 2, S - pad * 2);
  shadowTex = finish(new THREE.CanvasTexture(c), { srgb: false });
  return shadowTex;
}
export const SHADOW_PAD_RATIO = 256 / (256 - 80);

// ---------- folha com desenho próprio ----------
// draw(ctx, W, H, u) — u = pixels por unidade de mundo
export function drawnTexture(wUnits, hUnits, draw, { ppu = 150, paper = true, bg = PALETTE.paper, transparent = false } = {}) {
  const max = 2048;
  const scale = Math.min(ppu, max / Math.max(wUnits, hUnits));
  const W = Math.round(wUnits * scale);
  const H = Math.round(hUnits * scale);
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  if (!transparent) {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    if (paper) {
      ctx.globalCompositeOperation = 'multiply';
      const pat = ctx.createPattern(getPaperCanvas(), 'repeat');
      ctx.fillStyle = pat;
      ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'source-over';
    }
  }
  draw(ctx, W, H, scale);
  return finish(new THREE.CanvasTexture(c));
}

export function font(px, { mono = true, weight = 500, italic = false } = {}) {
  return `${italic ? 'italic ' : ''}${weight} ${Math.round(px)}px ${mono ? FONT_MONO : FONT_SANS}`;
}

// Linhas de "texto" ilegível (rabiscos impressos) — para papéis decorativos.
export function scribbleLines(ctx, x, y, w, lineH, count, { color = PALETTE.ink, alpha = 0.28, seed = 3, thickness = 0.32 } = {}) {
  const r = rng(seed);
  ctx.save();
  ctx.fillStyle = color;
  ctx.globalAlpha = alpha;
  for (let i = 0; i < count; i++) {
    let cx = x;
    const end = x + w * (i % 5 === 4 ? 0.45 + r() * 0.2 : 0.82 + r() * 0.18);
    while (cx < end) {
      const ww = lineH * (0.6 + r() * 2.4);
      ctx.fillRect(cx, y + i * lineH, Math.min(ww, end - cx), lineH * thickness);
      cx += ww + lineH * 0.35;
    }
  }
  ctx.restore();
}

// Carimbo de tinta com falhas (transparente).
export function stampTexture(lines, { color = PALETTE.red, wUnits = 3, hUnits = 1.2, border = true, rotate = 0, seed = 11, size = 0.36 } = {}) {
  return drawnTexture(wUnits, hUnits, (ctx, W, H, u) => {
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.rotate(rotate);
    ctx.strokeStyle = ctx.fillStyle = color;
    const bw = W * 0.92, bh = H * 0.82;
    if (border) {
      ctx.lineWidth = u * 0.06;
      roundRect(ctx, -bw / 2, -bh / 2, bw, bh, u * 0.1);
      ctx.stroke();
      ctx.lineWidth = u * 0.02;
      roundRect(ctx, -bw / 2 + u * 0.09, -bh / 2 + u * 0.09, bw - u * 0.18, bh - u * 0.18, u * 0.06);
      ctx.stroke();
    }
    const arr = Array.isArray(lines) ? lines : [lines];
    const fs = u * size;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    arr.forEach((t, i) => {
      const big = i === 0;
      ctx.font = font(big ? fs : fs * 0.5, { weight: big ? 700 : 600 });
      const off = (i - (arr.length - 1) / 2) * fs * (arr.length > 1 ? 0.78 : 1);
      ctx.fillText(t, 0, off + (big && arr.length > 1 ? -fs * 0.08 : 0));
    });
    ctx.restore();
    // falhas de tinta
    const r = rng(seed);
    ctx.globalCompositeOperation = 'destination-out';
    const dots = Math.round(260 * wUnits * hUnits);
    for (let i = 0; i < dots; i++) {
      ctx.globalAlpha = 0.35 + r() * 0.65;
      ctx.beginPath();
      ctx.arc(r() * W, r() * H, r() * u * 0.028, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }, { transparent: true, ppu: 180 });
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Diagrama real (PNG) impresso sobre papel, com margem.
const loader = new THREE.TextureLoader();
export function imageOnPaper(url, wUnits, hUnits, { margin = 0.06 } = {}) {
  const tex = drawnTexture(wUnits, hUnits, () => {}, { ppu: 200 });
  const canvas = tex.image;
  loader.load(url, (img) => {
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    const m = Math.min(W, H) * margin;
    const iw = img.image.width, ih = img.image.height;
    const s = Math.min((W - 2 * m) / iw, (H - 2 * m) / ih);
    const dw = iw * s, dh = ih * s;
    ctx.globalCompositeOperation = 'multiply';
    ctx.drawImage(img.image, (W - dw) / 2, (H - dh) / 2, dw, dh);
    ctx.globalCompositeOperation = 'source-over';
    tex.needsUpdate = true;
  });
  return tex;
}
