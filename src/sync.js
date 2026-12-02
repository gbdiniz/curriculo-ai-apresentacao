import { SLIDES } from './content.js';

// Canal entre a apresentação e a janela do apresentador (mesma origem).
const CHANNEL = 'curriculo-ai-presenter';

export function createSync({ onCommand }) {
  const ch = 'BroadcastChannel' in window ? new BroadcastChannel(CHANNEL) : null;
  let startedAt = null;
  ch?.addEventListener('message', (ev) => {
    const msg = ev.data || {};
    if (msg.type === 'reset-timer') { startedAt = Date.now(); send(lastIndex); return; }
    onCommand(msg);
  });
  let lastIndex = 0;
  function send(index) {
    lastIndex = index;
    ch?.postMessage({ type: 'state', index, total: SLIDES.length, startedAt });
  }
  return {
    sendState(index) {
      // o cronômetro começa no primeiro avanço a partir da capa
      if (startedAt === null && index > 0) startedAt = Date.now();
      send(index);
    },
  };
}

export { CHANNEL };
