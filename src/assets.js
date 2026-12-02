import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { TTFLoader } from 'three/examples/jsm/loaders/TTFLoader.js';
import { Font } from 'three/examples/jsm/loaders/FontLoader.js';
import titleFontUrl from '@fontsource/oswald/files/oswald-latin-700-normal.woff?url';

// Recursos externos carregados antes de montar a mesa.
// robo.glb: mascote do sistema (branch qa/full-stack-integration-audit, wwwroot/modelos/robo.glb).
export async function loadAssets() {
  const [robot, font] = await Promise.all([
    new GLTFLoader().loadAsync('models/robo.glb'),
    new TTFLoader().loadAsync(titleFontUrl).then((json) => new Font(json)),
  ]);
  return { robot, font };
}
