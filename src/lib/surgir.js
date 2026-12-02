// Entrada dos textos: a mesma do sistema (Curriculo.ai, src/ProfessionalProfile.Api/wwwroot/js/surgir.js,
// atributo data-surgir): cada elemento aparece subindo 14px, 420 ms, em cascata de 45 ms (máx. 360 ms).
export const SURGIR = '.deco .ico, h2, h3, .slide__text p, .slide__text li, .slide__text tr, .demo-url, .media';

export const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function cancelar(targets) {
  targets.forEach((el) => el.getAnimations?.().forEach((a) => a.cancel()));
}

export function surgir(targets) {
  cancelar(targets);
  targets.forEach((el) => { el.style.visibility = 'visible'; });
  if (reduceMotion) return;
  targets.forEach((el, indice) => {
    if (typeof el.animate !== 'function') return;
    el.animate(
      [
        { opacity: 0, transform: 'translateY(14px)' },
        { opacity: 1, transform: 'translateY(0)' },
      ],
      {
        duration: 420,
        delay: Math.min(indice * 45, 360),
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
        fill: 'backwards',
      },
    );
  });
}

export function esconder(targets) {
  cancelar(targets);
  targets.forEach((el) => { el.style.visibility = 'hidden'; });
}
