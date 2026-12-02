import { gsap } from 'gsap';
import { surgir, esconder } from '../lib/surgir.js';

// Entrada "portas": duas portas escuras cobrem o slide, cada uma com metade do mesmo título
// (as duas cópias animam juntas). Na chegada: palavras sobem, a régua laranja se desenha, as portas
// abrem nas dobradiças e o conteúdo entra: divisória desenhada de cima para baixo, colunas vindo das
// laterais e a cascata "surgir" dos textos.
//   intro: { type: 'portas', title: ['O que é o *projeto*', 'e por que ele foi criado'] }  (*palavra* = cor primária)
function html(lines) {
  const title = lines
    .map((l) => `<span class="op-line">${l.split(' ')
      .map((w) => `<span class="op-w"><span>${w.replace(/\*(.+?)\*/g, '<em class="hl">$1</em>')}</span></span>`)
      .join(' ')}</span>`)
    .join('');
  const door = (side) => `<div class="opening__door opening__door--${side}"><div class="opening__title">${title}<i class="opening__rule"></i></div></div>`;
  return `<div class="opening" aria-hidden="true">${door('l')}${door('r')}</div>`;
}

export function createPortas({ slide, el, targets }) {
  el.insertAdjacentHTML('beforeend', html(slide.intro.title));
  const op = el.querySelector('.opening');
  const doors = op.querySelectorAll('.opening__door');
  const words = op.querySelectorAll('.op-w > span');
  const rules = op.querySelectorAll('.opening__rule');
  const split = el.querySelector('.page--split');
  const sections = el.querySelectorAll('.page--split > section');
  let tl = null;

  function reset() {
    tl?.kill();
    gsap.set(op, { autoAlpha: 1 });
    gsap.set(doors, { rotationY: 0, autoAlpha: 1 });
    gsap.set(words, { yPercent: 115 });
    gsap.set(rules, { scaleX: 0 });
    if (split) gsap.set(split, { '--split': 0 });
    gsap.set(sections, { x: 0, clearProps: 'transform' });
    esconder(targets);
  }

  function play() {
    reset();
    const n = words.length / 2; // mesma palavra nas duas portas anima junto
    tl = gsap.timeline();
    tl.to(words, { yPercent: 0, duration: 0.85, ease: 'power3.out', stagger: (i) => (i % n) * 0.075 }, 0.1);
    tl.to(rules, { scaleX: 1, duration: 0.7, ease: 'power2.inOut' }, 0.1 + n * 0.075 + 0.2);
    tl.addLabel('abrir', '+=0.75');
    tl.to(doors[0], { rotationY: -105, duration: 1.25, ease: 'power3.inOut' }, 'abrir');
    tl.to(doors[1], { rotationY: 105, duration: 1.25, ease: 'power3.inOut' }, 'abrir');
    tl.set(op, { autoAlpha: 0 }, 'abrir+=1.25');
    tl.call(() => surgir(targets), null, 'abrir+=0.3');
    if (split) tl.to(split, { '--split': 1, duration: 1.0, ease: 'power2.out' }, 'abrir+=0.55');
    if (sections[0]) tl.from(sections[0], { x: -70, duration: 1.1, ease: 'power3.out' }, 'abrir+=0.3');
    if (sections[1]) tl.from(sections[1], { x: 70, duration: 1.1, ease: 'power3.out' }, 'abrir+=0.4');
  }

  return { reset, play };
}
