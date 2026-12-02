import '@fontsource/ibm-plex-sans/latin-400.css';
import '@fontsource/ibm-plex-sans/latin-600.css';
import '@fontsource/ibm-plex-mono/latin-500.css';
import '@fontsource/ibm-plex-mono/latin-600.css';
import './presenter.css';
import { SLIDES } from './content.js';
import { CONFIG } from './config.js';
import { CHANNEL } from './sync.js';

const ch = new BroadcastChannel(CHANNEL);
const $ = (id) => document.getElementById(id);
let index = -1;
let startedAt = null;

const list = $('p-list');
SLIDES.forEach((s, i) => {
  const li = document.createElement('li');
  li.innerHTML = `<button data-i="${i}"><span>${String(i + 1).padStart(2, '0')}</span>${s.label}</button>`;
  list.appendChild(li);
});
list.addEventListener('click', (ev) => {
  const b = ev.target.closest('button[data-i]');
  if (b) ch.postMessage({ type: 'go', index: Number(b.dataset.i) });
});

function render() {
  if (index < 0) return;
  const s = SLIDES[index];
  $('p-index').textContent = `${String(index + 1).padStart(2, '0')} / ${String(SLIDES.length).padStart(2, '0')}`;
  $('p-title').textContent = s.label;
  $('p-notes').innerHTML = s.notes.split(/\n\s*\n/).map((p) => `<p>${p.trim()}</p>`).join('');
  $('p-next-title').textContent = SLIDES[index + 1]?.label ?? 'Fim';
  [...list.children].forEach((li, i) => li.classList.toggle('is-current', i === index));
}

ch.addEventListener('message', (ev) => {
  const m = ev.data || {};
  if (m.type !== 'state') return;
  index = m.index;
  startedAt = m.startedAt;
  render();
});
ch.postMessage({ type: 'hello' });

$('p-prev').addEventListener('click', () => ch.postMessage({ type: 'prev' }));
$('p-next').addEventListener('click', () => ch.postMessage({ type: 'next' }));
$('p-reset').addEventListener('click', () => ch.postMessage({ type: 'reset-timer' }));
window.addEventListener('keydown', (ev) => {
  if (['ArrowRight', 'PageDown', ' ', 'Enter'].includes(ev.key)) { ev.preventDefault(); ch.postMessage({ type: 'next' }); }
  if (['ArrowLeft', 'PageUp', 'Backspace'].includes(ev.key)) { ev.preventDefault(); ch.postMessage({ type: 'prev' }); }
});

const target = CONFIG.targetMinutes * 60;
$('p-target').textContent = `/ ${String(CONFIG.targetMinutes).padStart(2, '0')}:00`;
setInterval(() => {
  const el = $('p-elapsed');
  if (!startedAt) { el.textContent = '00:00'; return; }
  const sec = Math.floor((Date.now() - startedAt) / 1000);
  el.textContent = `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
  el.classList.toggle('warn', sec > target * 0.85 && sec <= target);
  el.classList.toggle('over', sec > target);
}, 500);
