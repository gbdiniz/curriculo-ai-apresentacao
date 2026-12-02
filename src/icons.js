// Ícones SVG (Lucide, licença ISC) importados como texto e embutidos no HTML dos slides.
// Só os ícones listados aqui entram no build; para usar outro, acrescente o nome na lista
// (inclusive os das entradas 3D, `intro.icons` em content.js).
const files = import.meta.glob(
  '/node_modules/lucide-static/icons/{triangle-alert,users,graduation-cap,code-xml,eye-off,scan-search,lightbulb,clipboard-list,list-checks,target,workflow,network,boxes,diamond,file-spreadsheet,history,snowflake,list-todo,layers,server,database,message-square,brain,shield-check,cpu,radar,hexagon,calculator,gauge,medal,monitor-play,mouse-pointer-click,globe,flask-conical,circle-check-big,bug,flag,rocket,handshake,linkedin,github}.svg',
  { query: '?raw', import: 'default', eager: true },
);

const ICONS = {};
for (const [path, svg] of Object.entries(files)) {
  const name = path.split('/').pop().replace('.svg', '');
  ICONS[name] = svg.replace(/<!--[\s\S]*?-->\s*/, '');
}

export function icon(name, cls = 'ico') {
  const svg = ICONS[name];
  if (!svg) throw new Error(`Ícone não encontrado: ${name}`);
  return svg.replace('class="lucide', `aria-hidden="true" class="${cls} lucide`);
}

// SVG puro (sem classes), para quem constrói o ícone em 3D (src/intros/icones3d.js).
export function iconSvg(name) {
  const svg = ICONS[name];
  if (!svg) throw new Error(`Ícone não encontrado: ${name}`);
  return svg;
}
