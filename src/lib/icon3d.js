import * as THREE from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// Ícone Lucide (traço de 2px numa grade 24 × 24) → ícone 3D CHEIO (não vazado):
//  - traço que contorna uma área (fechado, ou quase: a lâmpada) → forma preenchida, extrudada com
//    borda arredondada; o bisel cresce 1px para fora, cobrindo a mesma área do traço original;
//  - traço solto fora das formas (a base da lâmpada) → tubo sólido (cápsula) na mesma cor;
//  - traço dentro de uma forma (o "!" do alerta) → detalhe em relevo nas duas faces, em outra cor.
// Centrado na origem, eixo Y para cima, 1 unidade = 1px da grade. Espessura total = 2 · radius · depth.
// Devolve { body, detail } (detail = null se o ícone não tiver detalhes internos).
const MIN_AREA = 8; // px² da grade: abaixo disso o traço é uma linha, não um contorno

function shoelace(pts) {
  let a = 0;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) a += (pts[j].x - pts[i].x) * (pts[j].y + pts[i].y);
  return a / 2;
}

function inside(p, poly) {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if ((a.y > p.y) !== (b.y > p.y) && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) hit = !hit;
  }
  return hit;
}

// geometrias indexadas só com position/normal, para poderem ser fundidas
function clean(g) {
  g.deleteAttribute('uv');
  return g;
}

function tube(pts, radius) {
  const joint = new THREE.SphereGeometry(radius, 18, 12);
  const parts = [];
  const up = new THREE.Vector3(0, 1, 0);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const one = new THREE.Vector3(1, 1, 1);
  const v = pts.map((p) => new THREE.Vector3(p.x, p.y, 0));
  v.forEach((p) => parts.push(clean(joint.clone().translate(p.x, p.y, 0))));
  for (let i = 1; i < v.length; i++) {
    const a = v[i - 1], b = v[i];
    const dir = b.clone().sub(a);
    const seg = new THREE.CylinderGeometry(radius, radius, dir.length(), 18, 1, true);
    q.setFromUnitVectors(up, dir.normalize());
    m.compose(a.clone().add(b).multiplyScalar(0.5), q, one);
    parts.push(clean(seg.applyMatrix4(m)));
  }
  joint.dispose();
  return parts;
}

export function iconGeometry(svgText, { radius = 1, depth = 1.6, divisions = 12 } = {}) {
  const T = 2 * radius * depth;      // espessura total
  const bevel = Math.min(0.9, T / 2 - 0.2);
  const core = T - 2 * bevel;

  // pontos de cada traço, já com Y para cima e centrados
  const subs = [];
  for (const path of new SVGLoader().parse(svgText).paths) {
    for (const sub of path.subPaths) {
      const pts = [];
      for (const p of sub.getPoints(divisions)) {
        const v = new THREE.Vector2(p.x - 12, 12 - p.y);
        if (!pts.length || pts[pts.length - 1].distanceTo(v) > 1e-4) pts.push(v);
      }
      subs.push(pts);
    }
  }

  const fills = subs.filter((pts) => Math.abs(shoelace(pts)) > MIN_AREA);
  const body = [];
  const detail = [];
  for (const pts of fills) {
    const ring = pts.length > 2 && pts[0].distanceTo(pts[pts.length - 1]) < 1e-3 ? pts.slice(0, -1) : pts;
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(ring), {
      depth: core, bevelEnabled: true, bevelThickness: bevel, bevelSize: radius, bevelSegments: 6, curveSegments: divisions,
    });
    g.translate(0, 0, -core / 2);
    // funde os vértices repetidos para o bisel ficar liso (normais recalculadas e suavizadas)
    clean(g).deleteAttribute('normal');
    const smooth = mergeVertices(g, 1e-4);
    g.dispose();
    smooth.computeVertexNormals();
    body.push(smooth);
  }
  for (const pts of subs) {
    if (fills.includes(pts)) continue;
    const mid = pts[Math.floor(pts.length / 2)];
    if (fills.some((f) => inside(mid, f))) {
      // detalhe interno em relevo, metade afundado na face; uma cópia em cada face
      for (const side of [1, -1]) {
        tube(pts, radius * 0.9).forEach((g) => detail.push(g.scale(1, 1, 0.5).translate(0, 0, side * (T / 2))));
      }
    } else {
      tube(pts, radius).forEach((g) => body.push(g.scale(1, 1, depth)));
    }
  }

  const merge = (parts) => {
    if (!parts.length) return null;
    const g = mergeGeometries(parts);
    parts.forEach((p) => p.dispose());
    g.computeBoundingBox();
    return g;
  };
  return { body: merge(body), detail: merge(detail) };
}
