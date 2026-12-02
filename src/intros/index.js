import { reduceMotion } from '../lib/surgir.js';
import { createPortas } from './portas.js';
import { createIcones3d } from './icones3d.js';

// Entradas próprias de cada slide (`intro` em content.js). Sem `intro`, o slide usa só a cascata "surgir".
// Cada tipo devolve { reset(), play(), setPixelRatio?(r) }:
//  reset -> volta ao estado antes da entrada (conteúdo escondido); chamado ao sair do slide
//  play  -> toca a entrada; chamado quando a câmera está pousando no slide
const TYPES = {
  portas: createPortas,
  icones3d: createIcones3d,
};

export function createIntro(entry, ctx) {
  const cfg = entry.slide.intro;
  if (!cfg || reduceMotion) return null;
  const make = TYPES[cfg.type];
  if (!make) throw new Error(`Entrada desconhecida: ${cfg.type}`);
  return make(entry, ctx);
}
