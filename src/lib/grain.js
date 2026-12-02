// Textura de papel: off-white com grão fino e algumas fibras. Gerada uma vez em canvas.
function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

export function paperGrainURL(size = 320) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f6f4ef';
  ctx.fillRect(0, 0, size, size);

  // grão por pixel
  const img = ctx.getImageData(0, 0, size, size);
  const d = img.data;
  const r = rng(7);
  for (let i = 0; i < d.length; i += 4) {
    const n = (r() - 0.5) * 14;
    d[i] += n; d[i + 1] += n; d[i + 2] += n * 1.1;
  }
  ctx.putImageData(img, 0, 0);

  // fibras curtas e manchas suaves (repetição contínua: desenha também deslocado nas bordas)
  const r2 = rng(19);
  for (let k = 0; k < 70; k++) {
    const x = r2() * size, y = r2() * size, a = r2() * Math.PI, l = 3 + r2() * 10;
    ctx.strokeStyle = `rgba(120, 104, 80, ${0.05 + r2() * 0.06})`;
    ctx.lineWidth = 0.6;
    for (const [ox, oy] of [[0, 0], [size, 0], [-size, 0], [0, size], [0, -size]]) {
      ctx.beginPath();
      ctx.moveTo(x + ox, y + oy);
      ctx.lineTo(x + ox + Math.cos(a) * l, y + oy + Math.sin(a) * l);
      ctx.stroke();
    }
  }
  return c.toDataURL('image/png');
}
