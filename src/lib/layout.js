// Medidas no slide em unidades de design (1600 × 900), ignorando as transformações 3D e a câmera.

// canto superior esquerdo de um elemento, relativo ao slide `root`
export function offsetIn(node, root) {
  let x = 0, y = 0, n = node;
  while (n && n !== root) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
  return { x, y };
}

// centro do texto (não da caixa) de um elemento de bloco alinhado à esquerda, como um título
export function textCenter(node, root) {
  const { x, y } = offsetIn(node, root);
  const range = document.createRange();
  range.selectNodeContents(node);
  const tr = range.getBoundingClientRect();
  const br = node.getBoundingClientRect();
  const w = br.width > 0 ? node.offsetWidth * (tr.width / br.width) : node.offsetWidth;
  return { x: x + w / 2, y: y + node.offsetHeight / 2 };
}
