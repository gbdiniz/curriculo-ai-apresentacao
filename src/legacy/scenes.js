import * as THREE from 'three';
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js';
import { PALETTE } from './lib/palette.js';
import { TEAM } from './content.js';
import { drawnTexture, font, scribbleLines, stampTexture, imageOnPaper, roundRect } from './lib/textures.js';
import { sheet, box, tray, tube, pin, clip, standee, pen, rubberStamp, decal, stamp, place, solidMat, contactShadow, deg } from './lib/objects.js';

// Cada construtor devolve:
//   group   -> conteúdo da cena (coordenadas locais; área útil ~16 × 9, centro na origem)
//   anchor  -> { mesh, w, h } folha onde o HTML do slide é "impresso" (vistas 'top')
//   enter   -> (tl, at) adiciona a animação de chegada à timeline
//   view    -> parâmetros de câmera para vistas 'three4'

// ---------------- animação ----------------
function rest(...objs) {
  for (const o of objs) o.userData.rest = { p: o.position.clone(), r: o.rotation.clone(), s: o.scale.clone() };
}
function drop(tl, o, at, { lift = 1.4, spin = 7, dx = 0, dz = 0, dur = 1.1 } = {}) {
  const R = o.userData.rest;
  tl.fromTo(o.position, { x: R.p.x + dx, y: R.p.y + lift, z: R.p.z + dz }, { x: R.p.x, y: R.p.y, z: R.p.z, duration: dur, ease: 'power3.out' }, at);
  tl.fromTo(o.rotation, { y: R.r.y + deg(spin) }, { y: R.r.y, duration: dur, ease: 'power3.out' }, at);
}
function rise(tl, pivot, at, dur = 0.9) {
  const R = pivot.userData.rest;
  tl.fromTo(pivot.rotation, { x: -Math.PI / 2 + 0.02 }, { x: R.r.x, duration: dur, ease: 'back.out(1.5)' }, at);
}
function pop(tl, o, at, dur = 0.55) {
  const s = o.userData.rest.s;
  tl.fromTo(o.scale, { x: 0.001, y: 0.001, z: 0.001 }, { x: s.x, y: s.y, z: s.z, duration: dur, ease: 'back.out(2.2)' }, at);
}
function grow(tl, o, axis, at, dur = 0.8, ease = 'power3.out') {
  const s = o.userData.rest.s;
  tl.fromTo(o.scale, { [axis]: 0.001 }, { [axis]: s[axis], duration: dur, ease }, at);
}
function drawTube(tl, mesh, at, dur = 1.4) {
  const total = mesh.geometry.index.count;
  const st = { v: 0 };
  tl.fromTo(st, { v: 0 }, {
    v: total, duration: dur, ease: 'power2.inOut',
    onUpdate: () => mesh.geometry.setDrawRange(0, Math.floor(st.v / 6) * 6),
    onComplete: () => mesh.geometry.setDrawRange(0, Infinity),
  }, at);
}

// ---------------- utilitários de desenho ----------------
function cardTexture(w, h, { title, sub = null, lines = 4, accent = null, seed = 1, titleSize = 0.34, bg = PALETTE.card, ruled = false }) {
  return drawnTexture(w, h, (ctx, W, H, u) => {
    const m = u * 0.16;
    if (ruled) {
      ctx.strokeStyle = 'rgba(31,78,70,0.18)';
      ctx.lineWidth = u * 0.012;
      for (let y = m + u * 0.55; y < H - m * 0.5; y += u * 0.2) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
      ctx.strokeStyle = 'rgba(179,54,43,0.35)';
      ctx.beginPath(); ctx.moveTo(m * 0.9, 0); ctx.lineTo(m * 0.9, H); ctx.stroke();
    }
    if (accent) { ctx.fillStyle = accent; ctx.fillRect(0, 0, W, u * 0.07); }
    ctx.fillStyle = PALETTE.ink;
    ctx.textBaseline = 'top';
    ctx.font = font(u * titleSize, { weight: 600 });
    ctx.fillText(title, ruled ? m * 2.4 : m * 1.4, m);
    let y = m + u * titleSize * 1.25;
    if (sub) {
      ctx.font = font(u * titleSize * 0.52, { weight: 500 });
      ctx.globalAlpha = 0.75;
      ctx.fillText(sub, m * 1.4, y);
      ctx.globalAlpha = 1;
      y += u * titleSize * 0.8;
    }
    if (lines) scribbleLines(ctx, m * 1.4, y + u * 0.08, W - m * 2.8, u * 0.17, lines, { seed });
  }, { bg });
}

function resumeTexture(w, h, seed = 5) {
  return drawnTexture(w, h, (ctx, W, H, u) => {
    const m = u * 0.3;
    ctx.fillStyle = PALETTE.ink;
    ctx.globalAlpha = 0.85;
    ctx.fillRect(m, m, W * 0.42, u * 0.16);
    ctx.globalAlpha = 0.5;
    ctx.fillRect(m, m + u * 0.26, W * 0.28, u * 0.08);
    ctx.globalAlpha = 1;
    let y = m + u * 0.6;
    for (let s = 0; s < 4; s++) {
      ctx.fillStyle = PALETTE.green;
      ctx.globalAlpha = 0.8;
      ctx.fillRect(m, y, W * 0.18, u * 0.07);
      ctx.globalAlpha = 1;
      scribbleLines(ctx, m, y + u * 0.18, W - 2 * m, u * 0.13, 3 + (s % 2), { seed: seed + s, alpha: 0.24 });
      y += u * 0.95;
    }
  });
}


// Texto 3D (uma malha): geometria no plano XY, extrudada em +Z, linha de base em y = 0.
// Devolve um grupo-pivô (para animar) com a malha centralizada em X (ou alinhada à esquerda).
function text3D(str, plex, { size = 1, depth = 0.3, mat, align = 'center', castShadow = true } = {}) {
  const geo = new TextGeometry(str, {
    font: plex, size, depth, curveSegments: 8,
    bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.022, bevelSegments: 2,
  });
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  geo.translate(align === 'center' ? -(bb.min.x + bb.max.x) / 2 : 0, 0, 0.03);
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = castShadow;
  m.receiveShadow = true;
  const pivot = new THREE.Group();
  pivot.add(m);
  return pivot;
}

// Cordão (fita) deitado sobre a mesa, seguindo pontos [x, z].
function ribbon(pts, { width = 0.3, color = PALETTE.green, y = 0.03 } = {}) {
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)));
  const N = 60, pos = [], idx = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const p = curve.getPoint(t), d = curve.getTangent(t);
    const nx = -d.z, nz = d.x, len = Math.hypot(nx, nz) || 1;
    const lift = y + Math.sin(t * Math.PI) * 0.05;
    pos.push(p.x + nx / len * width / 2, lift, p.z + nz / len * width / 2, p.x - nx / len * width / 2, lift, p.z - nz / len * width / 2);
    if (i < N) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.75, side: THREE.DoubleSide }));
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

// Crachá: faixa da marca, foto (ou iniciais), nome, papel e contatos.
// Se public/<person.photo> existir, a foto substitui as iniciais quando carregar.
function badgeTexture(person, w, h) {
  let circle;
  const tex = drawnTexture(w, h, (ctx, W, H, u) => {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    // furo da presilha
    ctx.fillStyle = 'rgba(28,36,48,0.55)';
    roundRect(ctx, W / 2 - u * 0.32, u * 0.16, u * 0.64, u * 0.16, u * 0.08); ctx.fill();
    // faixa da marca
    ctx.fillStyle = PALETTE.green;
    ctx.fillRect(0, u * 0.5, W, u * 0.72);
    ctx.fillStyle = '#ffffff';
    ctx.font = font(u * 0.3, { weight: 700 });
    ctx.fillText('CURRICULO/AI', W / 2, u * 0.98);
    // foto / iniciais
    circle = { x: W / 2, y: u * 2.45, r: u * 0.95 };
    ctx.fillStyle = PALETTE.greenSoft;
    ctx.beginPath(); ctx.arc(circle.x, circle.y, circle.r, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = u * 0.05; ctx.strokeStyle = PALETTE.green; ctx.stroke();
    ctx.fillStyle = PALETTE.green;
    ctx.font = font(u * 0.78, { weight: 600, mono: false });
    ctx.fillText(person.initials, W / 2, circle.y + u * 0.28);
    // nome
    ctx.fillStyle = PALETTE.ink;
    ctx.font = font(u * 0.44, { weight: 600, mono: false });
    ctx.fillText(person.first, W / 2, u * 3.95);
    ctx.font = font(u * 0.3, { weight: 500, mono: false });
    ctx.globalAlpha = 0.8;
    ctx.fillText(person.last, W / 2, u * 4.38);
    ctx.globalAlpha = 1;
    // papel
    ctx.fillStyle = PALETTE.red;
    ctx.font = font(u * 0.2, { weight: 600 });
    ctx.fillText(person.role.toUpperCase(), W / 2, u * 4.82);
    // contatos
    ctx.strokeStyle = PALETTE.line; ctx.lineWidth = u * 0.02;
    ctx.beginPath(); ctx.moveTo(u * 0.4, u * 5.02); ctx.lineTo(W - u * 0.4, u * 5.02); ctx.stroke();
    ctx.fillStyle = PALETTE.ink;
    ctx.globalAlpha = 0.8;
    ctx.font = font(u * 0.17, { weight: 500 });
    ctx.fillText(person.linkedin, W / 2, u * 5.3);
    ctx.fillText(person.github, W / 2, u * 5.56);
    ctx.globalAlpha = 1;
  }, { ppu: 300, bg: PALETTE.card });
  if (person.photo) {
    const img = new Image();
    img.onload = () => {
      const ctx = tex.image.getContext('2d');
      const { x, y, r } = circle;
      const s = Math.max((2 * r) / img.width, (2 * r) / img.height);
      ctx.save();
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
      ctx.drawImage(img, x - img.width * s / 2, y - img.height * s / 2, img.width * s, img.height * s);
      ctx.restore();
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.lineWidth = r * 0.055; ctx.strokeStyle = PALETTE.green; ctx.stroke();
      tex.needsUpdate = true;
    };
    img.src = person.photo;
  }
  return tex;
}

// ======================================================================
const builders = {
  // 01 ─ Capa: vista de cima a 90°. Nome do projeto em letras 3D deitadas na mesa
  //      (espessura voltada para a câmera) + o robô do sistema (robo.glb) deitado de costas, só em idle.
  capa({ font: plex, robot }) {
    const g = new THREE.Group();
    const content = new THREE.Group();
    g.add(content);

    // ---- título: uma malha por letra; geometria no plano XY extrudada em +Z,
    //      o grupo gira -90° em X: altura da letra -> -Z (topo da tela), espessura -> +Y (para cima).
    const TEXT = 'CURRICULO/AI';
    const size = 1.7, depth = 0.45;
    const k = size / plex.data.resolution;
    const inkMat = new THREE.MeshStandardMaterial({ color: PALETTE.ink, roughness: 0.42, metalness: 0.08 });
    const redMat = new THREE.MeshStandardMaterial({ color: PALETTE.red, roughness: 0.4, metalness: 0.05 });
    const title = new THREE.Group();
    title.rotation.x = -Math.PI / 2;
    const letters = [];
    let x = 0;
    for (const ch of TEXT) {
      const adv = plex.data.glyphs[ch].ha * k;
      const geo = new TextGeometry(ch, {
        font: plex, size, depth, curveSegments: 8,
        bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.025, bevelSegments: 2,
      });
      geo.translate(-adv / 2, 0, 0.035);
      const m = new THREE.Mesh(geo, ch === '/' ? redMat : inkMat);
      m.castShadow = m.receiveShadow = false; // capa sem sombras
      const pivot = new THREE.Group();
      pivot.position.x = x + adv / 2;
      pivot.add(m);
      title.add(pivot);
      letters.push(pivot);
      x += adv;
    }
    letters.forEach((l) => { l.position.x -= x / 2; });
    content.add(title);

    // ---- robô deitado de costas, rosto para a câmera
    const bot = new THREE.Group();
    const model = robot.scene;
    model.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = false; });
    const lying = new THREE.Group();
    lying.add(model);
    lying.rotation.x = -Math.PI / 2; // frente (+Z) -> para cima; cabeça (+Y) -> topo da tela
    bot.add(lying);
    let b3 = new THREE.Box3().setFromObject(bot);
    const s = 4.4 / (b3.max.z - b3.min.z);
    lying.scale.setScalar(s);
    b3 = new THREE.Box3().setFromObject(bot);
    lying.position.y = -b3.min.y + 0.01;
    content.add(bot);

    // alinha o robô à direita do título, centralizado na altura do texto
    content.updateMatrixWorld(true);
    const tb = new THREE.Box3().setFromObject(title);
    const bb = new THREE.Box3().setFromObject(bot);
    bot.position.x = tb.max.x + 0.5 - bb.min.x;
    bot.position.z = (tb.min.z + tb.max.z) / 2 - (bb.min.z + bb.max.z) / 2;
    bot.rotation.y = deg(-8);
    // escala a composição para caber no quadro (vista de cima ≈ 16.4 × 9.4) e centraliza na origem
    content.updateMatrixWorld(true);
    const all = new THREE.Box3().setFromObject(content);
    const fit = Math.min(13.6 / (all.max.x - all.min.x), 6.8 / (all.max.z - all.min.z));
    content.scale.setScalar(fit);
    content.position.x = -fit * (all.min.x + all.max.x) / 2;
    content.position.z = -fit * (all.min.z + all.max.z) / 2;

    // só a animação padrão (idle), em loop
    const mixer = new THREE.AnimationMixer(model);
    mixer.clipAction(THREE.AnimationClip.findByName(robot.animations, 'idle')).play();

    rest(bot, ...letters);
    return {
      group: g,
      anchor: null,
      view: { straight: true },
      update(dt) { mixer.update(dt); },
      enter(tl, at) {
        // letras caem sobre a mesa (eixo +Z local do título = para cima no mundo)
        letters.forEach((l, i) => {
          tl.fromTo(l.position, { z: 5 }, { z: 0, duration: 0.85, ease: 'bounce.out' }, at + i * 0.07);
          tl.fromTo(l.rotation, { z: deg((i % 2 ? 1 : -1) * 14) }, { z: 0, duration: 0.85, ease: 'power3.out' }, at + i * 0.07);
        });
        drop(tl, bot, at + 0.5, { lift: 3, spin: 10, dur: 1 });
      },
    };
  },

  // 02 ─ Quem Somos: dois crachás com cordão sobre a mesa + "Quem somos" em letras 3D deitadas.
  equipe({ font: plex }) {
    const g = new THREE.Group();
    const inkMat = new THREE.MeshStandardMaterial({ color: PALETTE.ink, roughness: 0.42, metalness: 0.08 });
    const title = text3D('Quem somos', plex, { size: 0.95, depth: 0.28, mat: inkMat });
    title.rotation.x = -Math.PI / 2;
    title.position.set(0, 0, -3.15);
    g.add(title);

    const BW = 3.8, BH = 5.8;
    const badges = TEAM.map((person, i) => {
      const b = new THREE.Group();
      b.add(sheet({ w: BW, h: BH, map: badgeTexture(person, BW, BH), y: 0.02, shadow: 0.4 }));
      // presilha metálica no furo do crachá
      const clipBar = box({ w: 0.62, h: 0.05, d: 0.3, color: PALETTE.metal, roughness: 0.3, metalness: 0.8 });
      clipBar.position.set(0, 0.03, -BH / 2 + 0.24);
      b.add(clipBar);
      // cordão saindo para trás e para fora
      const side = i === 0 ? -1 : 1;
      b.add(ribbon([
        [0, -BH / 2 + 0.2], [side * 0.5, -BH / 2 - 0.8], [side * 1.6, -BH / 2 - 1.4], [side * 3.2, -BH / 2 - 1.7], [side * 5.2, -BH / 2 - 1.5], [side * 8, -BH / 2 - 1.2],
      ], { width: 0.34, color: PALETTE.green }));
      place(b, side * 3.05, 1.35, side * 5);
      g.add(b);
      return b;
    });

    rest(title, ...badges);
    return {
      group: g, anchor: null,
      enter(tl, at) {
        tl.fromTo(title.position, { y: 2.4 }, { y: 0, duration: 0.9, ease: 'bounce.out' }, at);
        badges.forEach((b, i) => drop(tl, b, at + 0.25 + i * 0.18, { lift: 2.2, spin: (i ? -1 : 1) * 14, dz: 1 }));
      },
    };
  },

  // 03 ─ O que é o projeto: título em letras 3D em pé no fundo; na frente, a comparação
  //      numa prancheta apoiada (legível com a câmera baixa) + a caixa-preta lacrada.
  problema({ font: plex }) {
    const g = new THREE.Group();
    // TESTE de legibilidade: letras claras sobre fundo escuro. A luz principal vem de trás,
    // então um leve emissivo mantém a face frontal das letras clara.
    const inkMat = new THREE.MeshStandardMaterial({ color: PALETTE.paper, roughness: 0.55, emissive: PALETTE.paper, emissiveIntensity: 0.28 });
    const redMat = new THREE.MeshStandardMaterial({ color: '#e0574a', roughness: 0.5, emissive: '#e0574a', emissiveIntensity: 0.22 });
    const size = 1.25, lineGap = size * 1.38, baseY = 0.35;

    // fundo escuro atrás do título: piso + parede (ciclorama simples)
    const darkMat = new THREE.MeshStandardMaterial({ color: '#1b1f25', roughness: 0.95, metalness: 0 });
    const backFloor = new THREE.Mesh(new THREE.PlaneGeometry(44, 7), darkMat);
    backFloor.rotation.x = -Math.PI / 2;
    backFloor.position.set(0, 0.004, -6.4);
    backFloor.receiveShadow = true;
    const backWall = new THREE.Mesh(new THREE.PlaneGeometry(44, 16), darkMat);
    backWall.position.set(0, 8, -9.9);
    backWall.receiveShadow = true;
    g.add(backFloor, backWall);
    const lines = [
      [['O', inkMat], ['que', inkMat], ['é', inkMat], ['o', inkMat], ['projeto', inkMat]],
      [['e', inkMat], ['por', redMat], ['que', redMat], ['ele', inkMat], ['foi', inkMat], ['criado', inkMat]],
    ];
    const words = [];
    const titleZ = -6.2;
    const adv = plex.data.glyphs.o.ha * (size / plex.data.resolution);
    lines.forEach((ws, li) => {
      const chars = ws.reduce((n, [w]) => n + w.length, 0) + ws.length - 1;
      let x = -chars * adv / 2;
      ws.forEach(([w, mat]) => {
        const m = text3D(w, plex, { size, depth: 0.34, mat, align: 'left' });
        m.children[0].position.y = baseY + (lines.length - 1 - li) * lineGap;
        m.position.set(x, 0, titleZ);
        g.add(m);
        words.push(m);
        x += (w.length + 1) * adv;
      });
    });

    // prancheta apoiada: pivô na borda da frente, inclinada para a câmera
    const SW = 8, SH = 4.8, tilt = deg(28);
    const pivot = new THREE.Group();
    const board = box({ w: SW + 0.4, h: 0.08, d: SH + 0.5, color: PALETTE.board, roughness: 0.8 });
    board.position.set(0, -0.04, -(SH + 0.5) / 2);
    const anchor = sheet({ w: SW, h: SH, y: 0.012, shadow: 0 });
    anchor.position.z = -SH / 2 - 0.1;
    const bar = box({ w: 2.4, h: 0.14, d: 0.32, color: PALETTE.metal, roughness: 0.3, metalness: 0.85 });
    bar.position.set(0, 0.02, -SH - 0.32);
    pivot.add(board, anchor, bar);
    pivot.rotation.x = tilt;
    // perna de apoio atrás da prancheta
    const ty = Math.sin(tilt) * SH * 0.75, tz = -Math.cos(tilt) * SH * 0.75;
    const leg = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.06, Math.hypot(ty, 1.6)), solidMat(PALETTE.board, { roughness: 0.8 }));
    leg.castShadow = leg.receiveShadow = true;
    leg.position.set(0, ty / 2, tz - 0.8);
    leg.rotation.x = -Math.atan2(ty, 1.6);
    const stand = new THREE.Group();
    const standShadow = contactShadow(SW + 0.4, SH * Math.cos(tilt) + 1.2, 0.3, 0.01, 0.6);
    standShadow.position.z = -(SH * Math.cos(tilt)) / 2 - 0.3;
    stand.add(pivot, leg, standShadow);
    place(stand, -2.3, 5.4, 0);
    g.add(stand);

    const blackBox = new THREE.Group();
    const bb = box({ w: 3.2, h: 1.5, d: 2.6, color: '#25272a', roughness: 0.75 });
    blackBox.add(bb);
    const tape = box({ w: 3.24, h: 0.02, d: 0.5, color: '#8a6f4a' });
    tape.position.y = 1.51;
    blackBox.add(tape);
    const q = stamp(['NOTA 4,2', 'SEM EXPLICAÇÃO'], { color: PALETTE.red, w: 2.6, h: 1.1, y: 0, size: 0.42, seed: 5 });
    q.rotation.x = Math.PI / 2;
    q.position.set(0, 0.75, 1.31);
    blackBox.add(q);
    blackBox.add(contactShadow(3.2, 2.6, 0.5, 0.01, 0.8));
    place(blackBox, 5.7, 3.4, -14);
    g.add(blackBox);
    const p = place(pen(PALETTE.red, 2.8), 5.3, 5.8, 12);
    g.add(p);

    rest(stand, blackBox, p, ...words);
    return {
      group: g,
      anchor: { mesh: anchor.userData.mesh, w: SW, h: SH },
      view: { azimuth: 0, elevation: 28, distance: 26, targetY: 1.2, offset: [0, 0.2] },
      enter(tl, at) {
        // título estático (teste de legibilidade, sem animação)
        drop(tl, stand, at + 0.35, { lift: 1.2, spin: 4 });
        drop(tl, blackBox, at + 0.5, { lift: 3, spin: -25 });
        drop(tl, p, at + 0.75, { lift: 1, spin: 40 });
      },
    };
  },

  // 03 ─ TP1: fichas de requisitos com clipes + post-its RNF + carimbo de escopo.
  tp1() {
    const g = new THREE.Group();
    const anchor = place(sheet({ w: 9, h: 6, y: 0.03, shadow: 0.38 }), 1.9, 0.1, 1);
    g.add(anchor);
    const groups = [
      { codes: ['RF04', 'RF03', 'RF02', 'RF01'], label: 'Usuário e perfil', z: -2.8 },
      { codes: ['RF08', 'RF07', 'RF06', 'RF05'], label: 'Análise e score', z: 0 },
      { codes: ['RF11', 'RF10', 'RF09'], label: 'Histórico e evolução', z: 2.8 },
    ];
    const stacks = [];
    groups.forEach((grp, gi) => {
      const s = new THREE.Group();
      grp.codes.forEach((code, i) => {
        const top = i === grp.codes.length - 1;
        const c = sheet({
          w: 2.8, h: 1.7, y: 0.01 + i * 0.004, shadow: 0.25,
          map: cardTexture(2.8, 1.7, { title: code, sub: top ? grp.label : null, lines: 3, seed: gi * 10 + i, ruled: true }),
        });
        c.position.set(i * 0.1, 0, i * 0.08);
        c.rotation.y = deg((i - 1.5) * 2.5);
        s.add(c);
      });
      const cl = clip(1);
      cl.position.set(-1.32 + grp.codes.length * 0.1, 0.03, 0.15);
      cl.rotation.y = deg(-4);
      s.add(cl);
      place(s, -5.8, grp.z, gi % 2 ? -3 : 4);
      g.add(s);
      stacks.push(s);
    });
    const postit = (code, label, color, x, z, r) => place(sheet({
      w: 1.7, h: 1.7, y: 0.02, shadow: 0.3,
      map: drawnTexture(1.7, 1.7, (ctx, W, H, u) => {
        ctx.fillStyle = PALETTE.ink; ctx.textBaseline = 'top';
        ctx.font = font(u * 0.3, { weight: 700 }); ctx.fillText(code, u * 0.16, u * 0.18);
        ctx.font = font(u * 0.15, { mono: false, weight: 500 });
        label.split('\n').forEach((l, i) => ctx.fillText(l, u * 0.16, u * 0.62 + i * u * 0.22));
      }, { bg: color }),
    }), x, z, r);
    const n1 = postit('RNF02', 'Tempo de\nresposta', '#f3e3b5', 7.2, -3.2, 8);
    const n2 = postit('RNF03', 'Proteção\nde dados', '#d6eadf', 7.4, -1.3, -6);
    const sc = stamp(['ESCOPO · C#', 'TP1 · RUP INICIAÇÃO'], { color: PALETTE.red, w: 3, h: 1.2, y: 0.045, size: 0.4, seed: 8 });
    place(sc, 5.3, 3.55, -7);
    g.add(n1, n2, sc);
    rest(anchor, n1, n2, sc, ...stacks);
    return {
      group: g, anchor: { mesh: anchor.userData.mesh, w: 9, h: 6 },
      enter(tl, at) {
        drop(tl, anchor, at, { lift: 0.8 });
        stacks.forEach((s, i) => drop(tl, s, at + 0.2 + i * 0.15, { dx: -3, lift: 0.6, spin: -10 }));
        drop(tl, n1, at + 0.6, { lift: 1.2, spin: 15 });
        drop(tl, n2, at + 0.72, { lift: 1.2, spin: -15 });
        pop(tl, sc, at + 1.1, 0.35);
      },
    };
  },

  // 04 ─ TP2: diagrama de casos de uso impresso + pop-ups (ator, casos, motor).
  tp2() {
    const g = new THREE.Group();
    const anchor = place(sheet({ w: 8.2, h: 6, y: 0.03, shadow: 0.38 }), -3.7, 0.4, -1);
    g.add(anchor);
    const print = place(sheet({ w: 5.8, h: 3.92, map: imageOnPaper('diagrams/diagrama-casos-de-uso-tp2.png', 5.8, 3.92), y: 0.012, shadow: 0.3 }), 4.7, 2.1, 3);
    g.add(print);

    const base = place(sheet({ w: 6.4, h: 2.4, y: 0.012, shadow: 0.32, color: PALETTE.card }), 4.6, -2.7, -2);
    g.add(base);
    const pops = [];
    const figure = standee(drawnTexture(1.1, 1.9, (ctx, W, H, u) => {
      ctx.fillStyle = PALETTE.card; ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = u * 0.035;
      ctx.beginPath(); ctx.arc(W / 2, u * 0.3, u * 0.24, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      roundRect(ctx, W * 0.14, u * 0.58, W * 0.72, H - u * 0.9, u * 0.18); ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(W / 2, u * 0.62); ctx.lineTo(W / 2, u * 1.15);
      ctx.moveTo(W * 0.28, u * 0.82); ctx.lineTo(W * 0.72, u * 0.82);
      ctx.moveTo(W / 2, u * 1.15); ctx.lineTo(W * 0.32, u * 1.5);
      ctx.moveTo(W / 2, u * 1.15); ctx.lineTo(W * 0.68, u * 1.5);
      ctx.stroke();
      ctx.fillStyle = PALETTE.ink; ctx.font = font(u * 0.14, { weight: 600 }); ctx.textAlign = 'center';
      ctx.fillText('Usuário', W / 2, H - u * 0.1);
    }, { transparent: true }), 1.1, 1.9, { lean: deg(-48) });
    const ellipse = (code, label) => standee(drawnTexture(1.7, 0.85, (ctx, W, H, u) => {
      ctx.fillStyle = PALETTE.card; ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = u * 0.03;
      ctx.beginPath(); ctx.ellipse(W / 2, H / 2, W / 2 - u * 0.03, H / 2 - u * 0.03, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = PALETTE.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = font(u * 0.19, { weight: 700 }); ctx.fillText(code, W / 2, H * 0.38);
      ctx.font = font(u * 0.12, { mono: false, weight: 500 }); ctx.fillText(label, W / 2, H * 0.66);
    }, { transparent: true }), 1.7, 0.85, { lean: deg(-52) });
    const motor = standee(drawnTexture(1.4, 1, (ctx, W, H, u) => {
      ctx.fillStyle = PALETTE.greenSoft; ctx.strokeStyle = PALETTE.green; ctx.lineWidth = u * 0.04;
      ctx.fillRect(0, 0, W, H); ctx.strokeRect(u * 0.02, u * 0.02, W - u * 0.04, H - u * 0.04);
      ctx.fillStyle = PALETTE.green; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = font(u * 0.11, { weight: 500 }); ctx.fillText('«sistema»', W / 2, H * 0.3);
      ctx.font = font(u * 0.15, { weight: 700 }); ctx.fillText('Motor de', W / 2, H * 0.55); ctx.fillText('Análise', W / 2, H * 0.75);
    }, { transparent: false }), 1.4, 1, { lean: deg(-48) });
    const items = [
      [figure, -2.5, 0.35],
      [ellipse('UC05', 'Analisar perfil'), -0.9, 0.2],
      [ellipse('UC06', 'Nova análise'), 0.75, 0.25],
      [ellipse('UC07', 'Histórico'), 2.3, 0.2],
      [motor, 3.9, 0.3],
    ];
    const baseGroup = new THREE.Group();
    items.forEach(([s, x, z]) => {
      s.position.set(x, 0.02, z);
      baseGroup.add(s);
      pops.push(s);
    });
    place(baseGroup, 4.1, -2.7, -2);
    baseGroup.scale.setScalar(0.92);
    g.add(baseGroup);

    rest(anchor, print, base, ...pops);
    return {
      group: g, anchor: { mesh: anchor.userData.mesh, w: 8.2, h: 6 },
      enter(tl, at) {
        drop(tl, anchor, at, { lift: 0.8 });
        drop(tl, print, at + 0.25, { dx: 2 });
        drop(tl, base, at + 0.15, { lift: 0.6 });
        pops.forEach((s, i) => rise(tl, s, at + 0.7 + i * 0.12));
      },
    };
  },

  // 05 ─ TP3: diagrama de classes impresso, cartões de classe ligados por barbante, CSV.
  tp3() {
    const g = new THREE.Group();
    const anchor = place(sheet({ w: 8, h: 5.6, y: 0.03, shadow: 0.38 }), -3.8, 0.7, -1.2);
    g.add(anchor);
    const print = place(sheet({ w: 4.3, h: 6.5, map: imageOnPaper('diagrams/diagrama-perfil-tp3.png', 4.3, 6.5, { margin: 0.04 }), y: 0.015, shadow: 0.32 }), 5.5, 0.3, 5);
    g.add(print);
    const names = [['Usuario', 1], ['PerfilProfissional', 1], ['Analise', 1], ['ItemDiagnostico', 0]];
    const xs = [-6.6, -3.6, -0.5, 2.4];
    const cards = names.map(([n], i) => {
      const c = place(sheet({ w: 2.4, h: 1.25, y: 0.012, shadow: 0.28, map: cardTexture(2.4, 1.25, { title: n, lines: 2, titleSize: n.length > 12 ? 0.165 : n.length > 7 ? 0.24 : 0.28, accent: PALETTE.green, seed: 30 + i }) }), xs[i], -3.65 + (i % 2) * 0.15, (i - 1.5) * 3);
      g.add(c);
      return c;
    });
    const pins = xs.map((x, i) => {
      const pp = pin(PALETTE.ink, 0.9);
      pp.position.set(x + 0.85, 0.02, -3.85 + (i % 2) * 0.15);
      g.add(pp);
      return pp;
    });
    const pts = pins.map((pp) => new THREE.Vector3(pp.position.x, 0.12, pp.position.z));
    pts.push(new THREE.Vector3(4.6, 0.12, -2.4));
    const str = tube(pts, { radius: 0.022, color: PALETTE.ink });
    g.add(str);
    const csv = place(sheet({
      w: 4.4, h: 2.5, y: 0.01, shadow: 0.3,
      map: drawnTexture(4.4, 2.5, (ctx, W, H, u) => {
        for (let r = 0; r < 8; r++) { if (r % 2) { ctx.fillStyle = 'rgba(31,78,70,0.12)'; ctx.fillRect(0, r * H / 8, W, H / 8); } }
        ctx.fillStyle = PALETTE.ink; ctx.font = font(u * 0.14, { weight: 600 }); ctx.textBaseline = 'middle';
        const rows = ['id;nome;email;criadoEm', '1;Ana;ana@…;2026-09-02', '2;Bruno;bruno@…;2026-09-05', 'id;usuarioId;objetivo', '1;1;Back-end .NET', '2;2;Dados / BI', 'PerfilProfissional.csv', ''];
        rows.forEach((t, r) => { ctx.globalAlpha = r === 6 ? 1 : 0.75; ctx.fillText(t, u * 0.3, (r + 0.5) * H / 8); });
        ctx.globalAlpha = 1;
      }),
    }), -5.5, 3.7, -6);
    g.add(csv);
    rest(anchor, print, csv, ...cards, ...pins);
    return {
      group: g, anchor: { mesh: anchor.userData.mesh, w: 8, h: 5.6 },
      enter(tl, at) {
        drop(tl, anchor, at, { lift: 0.8 });
        drop(tl, print, at + 0.2, { dx: 2, spin: 8 });
        cards.forEach((c, i) => drop(tl, c, at + 0.35 + i * 0.1, { lift: 1, spin: 10 }));
        pins.forEach((pp, i) => drop(tl, pp, at + 0.8 + i * 0.1, { lift: 1.5, spin: 0, dur: 0.6 }));
        drawTube(tl, str, at + 1.2, 1.2);
        drop(tl, csv, at + 0.4, { dx: -2 });
      },
    };
  },

  // 06 ─ TP4: envelope lacrado (snapshot), bandejas de indicações, tira de sequência.
  tp4() {
    const g = new THREE.Group();
    const anchor = place(sheet({ w: 8.4, h: 5.8, y: 0.03, shadow: 0.38 }), -3.5, -0.3, 1);
    g.add(anchor);

    const env = new THREE.Group();
    const envSheet = sheet({
      w: 4.4, h: 2.8, y: 0.02, shadow: 0.38,
      map: drawnTexture(4.4, 2.8, (ctx, W, H, u) => {
        ctx.strokeStyle = 'rgba(80,60,30,0.35)'; ctx.lineWidth = u * 0.02;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W / 2, H * 0.42); ctx.lineTo(W, 0); ctx.stroke();
        ctx.fillStyle = PALETTE.ink; ctx.font = font(u * 0.18, { weight: 600 }); ctx.textBaseline = 'top';
        ctx.fillText('OBJETIVO PROFISSIONAL', u * 0.3, H * 0.64);
        ctx.font = font(u * 0.13, { weight: 500 }); ctx.globalAlpha = 0.75;
        ctx.fillText('snapshot imutável · congelado na análise', u * 0.3, H * 0.64 + u * 0.28);
        ctx.globalAlpha = 1;
      }, { bg: PALETTE.kraft }),
    });
    env.add(envSheet);
    const seal = new THREE.Group();
    const wax = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.09, 28), solidMat(PALETTE.red, { roughness: 0.45 }));
    wax.castShadow = true;
    const emb = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.035, 8, 24), solidMat('#8f241c', { roughness: 0.5 }));
    emb.rotation.x = Math.PI / 2;
    emb.position.y = 0.05;
    seal.add(wax, emb);
    seal.position.set(0, 0.07, -1.4 + 2.8 * 0.42);
    env.add(seal);
    place(env, 4.6, -2.4, -7);
    g.add(env);

    const states = [['PENDING', PALETTE.amber], ['ACCEPTED', PALETTE.green], ['DISMISSED', PALETTE.red]];
    const trays = [];
    const traysCards = [];
    states.forEach(([label, color], i) => {
      const t = tray({ w: 1.9, d: 2.3, h: 0.42, color: PALETTE.card });
      const lab = decal(stampTexture(label, { color, wUnits: 1.9, hUnits: 0.5, border: true, size: 0.26, seed: 40 + i }), 1.9, 0.5, { y: 0.02 });
      lab.position.z = 1.5;
      t.add(lab);
      const n = i === 1 ? 3 : 2;
      for (let k = 0; k < n; k++) {
        const c = sheet({ w: 1.5, h: 1.0, y: 0.1 + k * 0.03, shadow: 0, map: cardTexture(1.5, 1.0, { title: `IND-0${i * 3 + k + 1}`, lines: 2, titleSize: 0.2, accent: color, seed: 50 + i * 3 + k }) });
        c.position.set((k - 0.5) * 0.08, 0, -0.3 + k * 0.12);
        c.rotation.y = deg((k - 1) * 5);
        t.add(c);
        traysCards.push(c);
      }
      place(t, 2.9 + i * 2.15, 1.2, -2 + i);
      g.add(t);
      trays.push(t);
    });

    const strip = place(sheet({ w: 9.6, h: 2.32, map: imageOnPaper('diagrams/seq-criar-analise-snapshot.png', 9.6, 2.32, { margin: 0.03 }), y: 0.012, shadow: 0.3 }), -1.6, 3.95, -1);
    g.add(strip);
    rest(anchor, env, seal, strip, ...trays, ...traysCards);
    return {
      group: g, anchor: { mesh: anchor.userData.mesh, w: 8.4, h: 5.8 },
      enter(tl, at) {
        drop(tl, anchor, at, { lift: 0.8 });
        drop(tl, env, at + 0.2, { lift: 1.5, spin: -12 });
        pop(tl, seal, at + 1.0, 0.5);
        trays.forEach((t, i) => drop(tl, t, at + 0.3 + i * 0.12, { lift: 1.2, spin: 0 }));
        traysCards.forEach((c, i) => drop(tl, c, at + 0.8 + i * 0.07, { lift: 1.5, spin: 25, dur: 0.7 }));
        grow(tl, strip, 'x', at + 0.4, 1.1);
      },
    };
  },

  // 07 ─ Arquitetura: camadas de acetato que explodem + fichário de entidades.
  arquitetura() {
    const g = new THREE.Group();
    const anchor = place(sheet({ w: 8.6, h: 6.6, y: 0.03, shadow: 0.38 }), -3.5, 0.25, -0.8);
    g.add(anchor);
    const defs = [
      ['PERSISTÊNCIA', 'EF Core · SQLite (WAL)', PALETTE.ink],
      ['DOMÍNIO', 'EvaluationService · ScoreAggregator', PALETTE.green],
      ['CONTROLE', 'API REST · 20 endpoints', PALETTE.amber],
      ['APRESENTAÇÃO', 'SPA · ASP.NET Core', PALETTE.red],
    ];
    const layers = [];
    const stack = new THREE.Group();
    defs.forEach(([t, s, color], i) => {
      const L = sheet({
        w: 4, h: 2.3, y: 0, shadow: 0, transparent: true, opacity: 0.86, castShadow: true,
        map: drawnTexture(4, 2.3, (ctx, W, H, u) => {
          ctx.fillStyle = 'rgba(255,253,248,0.82)'; ctx.fillRect(0, 0, W, H);
          ctx.strokeStyle = color; ctx.lineWidth = u * 0.05; ctx.strokeRect(u * 0.03, u * 0.03, W - u * 0.06, H - u * 0.06);
          ctx.fillStyle = color; ctx.fillRect(u * 0.03, u * 0.03, u * 0.18, H - u * 0.06);
          ctx.fillStyle = PALETTE.ink; ctx.textBaseline = 'top';
          ctx.font = font(u * 0.28, { weight: 700 }); ctx.fillText(t, u * 0.38, u * 0.3);
          ctx.font = font(u * 0.15, { weight: 500 }); ctx.globalAlpha = 0.8; ctx.fillText(s, u * 0.38, u * 0.78);
          ctx.globalAlpha = 1;
          scribbleLines(ctx, u * 0.38, u * 1.25, W - u * 0.8, u * 0.16, 4, { seed: 60 + i, alpha: 0.18 });
        }, { transparent: true }),
      });
      L.position.set(0, 0.2 + i * 0.6, -i * 0.55);
      stack.add(L);
      layers.push(L);
    });
    // colunas-guia
    [[-2, -1.15], [2, -1.15], [-2, 1.15], [2, 1.15]].forEach(([x, z]) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 2.5, 6), solidMat(PALETTE.metal, { metalness: 0.7, roughness: 0.35 }));
      col.position.set(x, 1.25, z - 0.6);
      col.rotation.x = deg(-9);
      stack.add(col);
    });
    stack.add(contactShadow(4, 2.3, 0.28, 0.01, 0.8));
    place(stack, 4.7, -0.3, 2);
    g.add(stack);

    const filebox = tray({ w: 3.8, d: 2.1, h: 0.7, color: PALETTE.kraft });
    const tabs = ['User', 'Profile', 'Analyses', 'DimensionScores'];
    const fcards = tabs.map((t, i) => {
      const s = standee(drawnTexture(3.4, 1.1, (ctx, W, H, u) => {
        ctx.fillStyle = PALETTE.card; ctx.fillRect(0, u * 0.3, W, H - u * 0.3);
        const tx = u * 0.2 + i * u * 0.75;
        ctx.fillRect(tx, 0, u * 1.2 + (t.length > 8 ? u * 0.6 : 0), u * 0.34);
        ctx.strokeStyle = PALETTE.line; ctx.lineWidth = u * 0.02; ctx.strokeRect(0, u * 0.3, W, H - u * 0.3);
        ctx.fillStyle = PALETTE.ink; ctx.font = font(u * 0.17, { weight: 700 }); ctx.textBaseline = 'middle';
        ctx.fillText(t, tx + u * 0.12, u * 0.18);
        ctx.fillStyle = PALETTE.green; ctx.font = font(u * 0.11, { weight: 500 });
        ctx.fillText(['1:1 Profile', '1:N Analyses', '1:N DimensionScores', 'único (AnalysisId, Code)'][i], u * 0.2, u * 0.62);
      }, { transparent: true }), 3.4, 1.1, { lean: deg(-38) });
      s.position.set(0, 0.06, -0.75 + i * 0.45);
      filebox.add(s);
      return s;
    });
    place(filebox, 5.0, 3.15, -3);
    g.add(filebox);
    rest(anchor, filebox, ...layers, ...fcards);
    return {
      group: g, anchor: { mesh: anchor.userData.mesh, w: 8.6, h: 6.6 },
      enter(tl, at) {
        drop(tl, anchor, at, { lift: 0.8 });
        layers.forEach((L, i) => {
          const R = L.userData.rest;
          tl.fromTo(L.position, { y: 0.02 + i * 0.01, z: 0 }, { y: R.p.y, z: R.p.z, duration: 1.1, ease: 'power3.inOut' }, at + 0.5 + i * 0.12);
        });
        drop(tl, filebox, at + 0.3, { lift: 1, spin: 0 });
        fcards.forEach((s, i) => rise(tl, s, at + 0.8 + i * 0.1, 0.7));
      },
    };
  },

  // 08 ─ Jev, por quê: rolo de impressora cuspindo texto vs formulário tipado.
  'jev-porque'() {
    const g = new THREE.Group();
    const anchor = place(sheet({ w: 9.4, h: 5.8, y: 0.03, shadow: 0.38 }), 0.2, 0.55, 0.6);
    g.add(anchor);

    const roll = new THREE.Group();
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 3, 32), solidMat(PALETTE.paper, { roughness: 0.9 }));
    cyl.rotation.z = Math.PI / 2;
    cyl.position.y = 0.5;
    cyl.castShadow = true;
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 3.05, 16), solidMat(PALETTE.kraft));
    core.rotation.z = Math.PI / 2;
    core.position.y = 0.5;
    roll.add(cyl, core, contactShadow(3, 1, 0.4, 0.01, 0.4));
    place(roll, -6.4, -3.6, 0);
    g.add(roll);

    const streamTex = drawnTexture(2.8, 7.5, (ctx, W, H, u) => {
      ctx.fillStyle = PALETTE.ink; ctx.textBaseline = 'top';
      const lines = [
        'Claro! Vou analisar o', 'seu perfil com carinho.', '', 'Aqui está o resultado:', '```json', '{ "score": "7,5/10",',
        '  "justificativa": "O', '  candidato demonstra', '  grande potencial e…', '  "forças": [', '    "comunicação",', '    …', '```', '', 'Espero ter ajudado! Se', 'quiser, posso também…',
      ];
      ctx.font = font(u * 0.15, { weight: 500 });
      lines.forEach((t, i) => { ctx.globalAlpha = 0.7; ctx.fillText(t, u * 0.2, u * 0.25 + i * u * 0.32); });
      ctx.globalAlpha = 1;
      ctx.strokeStyle = PALETTE.red; ctx.lineWidth = u * 0.04;
      [[5, 0.2, 2.4], [6, 0.2, 2.5], [8, 0.2, 2.3]].forEach(([li, x0, x1]) => {
        const y = u * 0.25 + li * u * 0.32 + u * 0.1;
        ctx.beginPath(); ctx.moveTo(x0 * u, y); ctx.lineTo(x1 * u, y); ctx.stroke();
      });
      ctx.fillStyle = PALETTE.red; ctx.font = font(u * 0.17, { weight: 700 });
      ctx.fillText('✗ JSON inválido', u * 0.2, u * 5.6);
      ctx.fillText('✗ justificativa inventada', u * 0.2, u * 5.95);
    });
    const streamPivot = new THREE.Group();
    const stream = sheet({ w: 2.8, h: 7.5, map: streamTex, y: 0.01, curl: 0.25, shadow: 0.28 });
    stream.position.z = 3.75;
    streamPivot.add(stream);
    place(streamPivot, -6.4, -3.3, 4);
    g.add(streamPivot);

    const formTex = drawnTexture(3.3, 4.6, (ctx, W, H, u) => {
      ctx.fillStyle = PALETTE.green; ctx.fillRect(0, 0, W, u * 0.5);
      ctx.fillStyle = PALETTE.card; ctx.font = font(u * 0.17, { weight: 700 }); ctx.textBaseline = 'middle';
      ctx.fillText('DECISÃO TIPADA', u * 0.2, u * 0.25);
      ctx.fillStyle = PALETTE.ink;
      ['POS', 'APR', 'EXP', 'COM', 'FOR', 'PRJ'].forEach((c, i) => {
        const y = u * 0.95 + i * u * 0.6;
        ctx.font = font(u * 0.18, { weight: 700 }); ctx.fillText(c, u * 0.2, y);
        for (let k = 0; k < 5; k++) {
          ctx.beginPath(); ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = u * 0.02;
          ctx.arc(u * 1.0 + k * u * 0.38, y, u * 0.12, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.font = font(u * 0.1, { weight: 500 }); ctx.globalAlpha = 0.6;
        ctx.fillText('0  1  2  3  4', u * 0.93, y + u * 0.22);
        ctx.globalAlpha = 1;
      });
    });
    const form = place(sheet({ w: 3.3, h: 4.6, map: formTex, y: 0.015, shadow: 0.32 }), 6.5, -0.5, 5);
    g.add(form);
    const picks = [3, 2, 4, 1, 3, 2];
    const bubbles = picks.map((k, i) => {
      const b = new THREE.Mesh(new THREE.CircleGeometry(0.085, 20), new THREE.MeshBasicMaterial({ color: PALETTE.green }));
      b.rotation.x = -Math.PI / 2;
      // posição no espaço da folha: u→unidade
      b.position.set(-1.65 + 1.0 + k * 0.38, 0.03, -2.3 + 0.95 + i * 0.6);
      form.add(b);
      return b;
    });
    rest(anchor, roll, streamPivot, form, ...bubbles);
    return {
      group: g, anchor: { mesh: anchor.userData.mesh, w: 9.4, h: 5.8 },
      enter(tl, at) {
        drop(tl, anchor, at, { lift: 0.8 });
        drop(tl, roll, at + 0.2, { lift: 1.5, spin: 0 });
        grow(tl, streamPivot, 'z', at + 0.6, 1.4, 'power2.out');
        drop(tl, form, at + 0.35, { dx: 2 });
        bubbles.forEach((b, i) => pop(tl, b, at + 1.1 + i * 0.12, 0.3));
      },
    };
  },

  // 09 ─ Jev, como: formulário de 6 perguntas com distribuição de probabilidade, cabo até o OpenRouter.
  'jev-como'() {
    const g = new THREE.Group();
    const anchor = place(sheet({ w: 9, h: 6, y: 0.03, shadow: 0.38 }), -2.9, 0.45, -0.6);
    g.add(anchor);
    const codes = ['POS', 'APR', 'EXP', 'COM', 'FOR', 'PRJ'];
    const formW = 3.9, formH = 5.4;
    const formTex = drawnTexture(formW, formH, (ctx, W, H, u) => {
      ctx.fillStyle = PALETTE.ink; ctx.textBaseline = 'middle';
      ctx.font = font(u * 0.16, { weight: 700 }); ctx.fillText('questions{} · primitiva score', u * 0.22, u * 0.32);
      ctx.strokeStyle = PALETTE.line; ctx.lineWidth = u * 0.02;
      codes.forEach((c, i) => {
        const y = u * 0.95 + i * u * 0.75;
        ctx.font = font(u * 0.18, { weight: 700 }); ctx.fillText(c, u * 0.22, y);
        ctx.beginPath(); ctx.moveTo(u * 0.9, y + u * 0.18); ctx.lineTo(W - u * 0.25, y + u * 0.18); ctx.stroke();
        ctx.font = font(u * 0.09, { weight: 500 }); ctx.globalAlpha = 0.55;
        for (let k = 0; k < 5; k++) ctx.fillText(String(k), u * 1.05 + k * u * 0.55, y + u * 0.3);
        ctx.globalAlpha = 1;
      });
    });
    const form = place(sheet({ w: formW, h: formH, map: formTex, y: 0.015, shadow: 0.32 }), 5.5, 0.1, 3);
    g.add(form);
    const dists = [
      [0.02, 0.06, 0.2, 0.58, 0.14], [0.05, 0.18, 0.55, 0.18, 0.04], [0.01, 0.03, 0.08, 0.26, 0.62],
      [0.12, 0.6, 0.2, 0.06, 0.02], [0.03, 0.1, 0.22, 0.5, 0.15], [0.06, 0.2, 0.52, 0.18, 0.04],
    ];
    const bars = [];
    dists.forEach((d, i) => {
      d.forEach((p, k) => {
        const geo = new THREE.PlaneGeometry(0.34, 0.62);
        geo.translate(0, 0.31, 0);
        geo.rotateX(-Math.PI / 2);
        const max = Math.max(...d);
        const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: p === max ? PALETTE.green : '#9fb9b2', transparent: true, opacity: 0.9 }));
        // base da barra na linha da pergunta (eixo -Z = para cima na folha)
        m.position.set(-formW / 2 + 1.05 + k * 0.55 + 0.05, 0.03, -formH / 2 + 0.95 + i * 0.75 + 0.18);
        m.scale.z = Math.max(0.04, p / max);
        form.add(m);
        bars.push(m);
      });
    });
    const router = new THREE.Group();
    const rb = box({ w: 2.6, h: 0.5, d: 1.1, color: PALETTE.ink, roughness: 0.5 });
    router.add(rb);
    const rl = decal(stampTexture('OPENROUTER', { color: '#e9e6df', wUnits: 2.4, hUnits: 0.5, border: false, size: 0.3, seed: 70 }), 2.4, 0.5, { y: 0.52 });
    router.add(rl);
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshBasicMaterial({ color: '#5fd38f' }));
    led.position.set(1.05, 0.52, 0.35);
    router.add(led, contactShadow(2.6, 1.1, 0.45, 0.01, 0.4));
    place(router, 1.3, -3.85, 0);
    g.add(router);
    const cable = tube([
      new THREE.Vector3(2.6, 0.25, -3.85), new THREE.Vector3(3.4, 0.08, -3.4), new THREE.Vector3(4.1, 0.08, -3.9),
      new THREE.Vector3(5.0, 0.08, -3.3), new THREE.Vector3(5.3, 0.06, -2.7),
    ], { radius: 0.05, color: '#2b2f36' });
    g.add(cable);
    const adapter = box({ w: 0.7, h: 0.28, d: 0.4, color: PALETTE.green, roughness: 0.5 });
    place(adapter, 4.1, -3.9, 20, 0.14);
    g.add(adapter);
    rest(anchor, form, router, adapter, ...bars);
    return {
      group: g, anchor: { mesh: anchor.userData.mesh, w: 9, h: 6 },
      enter(tl, at) {
        drop(tl, anchor, at, { lift: 0.8 });
        drop(tl, form, at + 0.25, { dx: 2 });
        drop(tl, router, at + 0.3, { lift: 1.6, spin: 0 });
        drawTube(tl, cable, at + 0.8, 0.9);
        pop(tl, adapter, at + 1.4, 0.4);
        bars.forEach((b, i) => grow(tl, b, 'z', at + 1.2 + Math.floor(i / 5) * 0.1 + (i % 5) * 0.03, 0.6));
      },
    };
  },

  // 10 ─ Rubrica + score: radar de barbante sobre 6 eixos, carimbo do score.
  rubrica() {
    const g = new THREE.Group();
    const anchor = place(sheet({ w: 8.2, h: 6.7, y: 0.03, shadow: 0.38 }), -3.8, 0.25, -0.8);
    g.add(anchor);
    const R = 2.45;
    const codes = ['POS', 'APR', 'EXP', 'COM', 'FOR', 'PRJ'];
    const scores = [3, 2, 4, 1, 3, 2];
    const ang = (i) => deg(-90 + i * 60);
    const S = 6.4;
    const radarTex = drawnTexture(S, S, (ctx, W, H, u) => {
      const cx = W / 2, cy = H / 2;
      ctx.strokeStyle = PALETTE.line; ctx.lineWidth = u * 0.02;
      for (let l = 1; l <= 4; l++) {
        ctx.beginPath();
        for (let i = 0; i <= 6; i++) {
          const a = ang(i % 6), r = (R * l / 4) * u;
          const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
          i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        }
        ctx.stroke();
      }
      ctx.fillStyle = PALETTE.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      codes.forEach((c, i) => {
        const a = ang(i);
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * R * u, cy + Math.sin(a) * R * u); ctx.stroke();
        ctx.font = font(u * 0.24, { weight: 700 });
        ctx.fillText(c, cx + Math.cos(a) * (R + 0.42) * u, cy + Math.sin(a) * (R + 0.42) * u);
        ctx.font = font(u * 0.14, { weight: 600 }); ctx.fillStyle = PALETTE.green;
        ctx.fillText(String(scores[i]), cx + Math.cos(a) * (R + 0.42) * u, cy + Math.sin(a) * (R + 0.42) * u + u * 0.25);
        ctx.fillStyle = PALETTE.ink;
      });
    });
    const radar = place(sheet({ w: S, h: S, map: radarTex, y: 0.015, shadow: 0.32 }), 4.4, 0.1, 2);
    g.add(radar);
    const pins = [];
    const pts = [];
    codes.forEach((c, i) => {
      const r = R * scores[i] / 4;
      const x = Math.cos(ang(i)) * r, z = Math.sin(ang(i)) * r;
      const pp = pin(PALETTE.red, 0.85);
      pp.position.set(x, 0.015, z);
      radar.add(pp);
      pins.push(pp);
      pts.push(new THREE.Vector3(x, 0.13, z));
    });
    pts.push(pts[0].clone());
    // polígono de barbante: segmentos retos entre os alfinetes
    const poly = new THREE.CurvePath();
    for (let i = 0; i < pts.length - 1; i++) poly.add(new THREE.LineCurve3(pts[i], pts[i + 1]));
    const str = new THREE.Mesh(new THREE.TubeGeometry(poly, 180, 0.03, 6, false), solidMat(PALETTE.red, { roughness: 0.7 }));
    str.castShadow = true;
    radar.add(str);
    const sc = stamp(['63', 'SCORE / 100'], { color: PALETTE.green, w: 2.2, h: 1.35, y: 0.045, size: 0.72, seed: 77 });
    place(sc, 6.9, 3.45, -10);
    g.add(sc);
    rest(anchor, radar, sc, ...pins);
    return {
      group: g, anchor: { mesh: anchor.userData.mesh, w: 8.2, h: 6.7 },
      enter(tl, at) {
        drop(tl, anchor, at, { lift: 0.8 });
        drop(tl, radar, at + 0.2, { dx: 2 });
        pins.forEach((pp, i) => drop(tl, pp, at + 0.7 + i * 0.1, { lift: 1.6, spin: 0, dur: 0.6 }));
        drawTube(tl, str, at + 1.3, 1.3);
        pop(tl, sc, at + 2.4, 0.4);
      },
    };
  },

  // 11 ─ Demo: notebook de papel com o sistema + tenda "AO VIVO".
  demo() {
    const g = new THREE.Group();
    const laptop = new THREE.Group();
    const base = box({ w: 5, h: 0.22, d: 3.4, color: '#2a2e35', roughness: 0.45, metalness: 0.2 });
    laptop.add(base);
    const kb = sheet({
      w: 4.4, h: 2.1, y: 0.225, shadow: 0,
      map: drawnTexture(4.4, 2.1, (ctx, W, H, u) => {
        ctx.fillStyle = '#3a3f47';
        for (let r = 0; r < 4; r++) for (let c = 0; c < 12; c++) {
          roundRect(ctx, u * 0.1 + c * u * 0.35, u * 0.1 + r * u * 0.38, u * 0.3, u * 0.32, u * 0.04); ctx.fill();
        }
        roundRect(ctx, W * 0.32, H - u * 0.42, W * 0.36, u * 0.3, u * 0.04); ctx.fill();
      }, { bg: '#2a2e35', paper: false }),
    });
    kb.position.z = -0.45;
    laptop.add(kb);
    const hinge = new THREE.Group();
    hinge.position.set(0, 0.22, -1.7);
    const lid = box({ w: 5, h: 0.14, d: 3.3, color: '#2a2e35', roughness: 0.45, metalness: 0.2 });
    lid.position.set(0, 0.07, 1.65);
    const screenTex = drawnTexture(4.6, 2.9, (ctx, W, H, u) => {
      ctx.fillStyle = PALETTE.paper; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = PALETTE.ink; ctx.fillRect(0, 0, W, u * 0.32);
      ctx.fillStyle = PALETTE.paper; ctx.font = font(u * 0.15, { weight: 700 }); ctx.textBaseline = 'middle';
      ctx.fillText('CURRICULO/AI  VER.1.0', u * 0.15, u * 0.16);
      // gauge
      const cx = u * 1.1, cy = u * 1.65, r = u * 0.65;
      ctx.lineWidth = u * 0.14; ctx.strokeStyle = PALETTE.line;
      ctx.beginPath(); ctx.arc(cx, cy, r, Math.PI * 0.8, Math.PI * 2.2); ctx.stroke();
      ctx.strokeStyle = PALETTE.green;
      ctx.beginPath(); ctx.arc(cx, cy, r, Math.PI * 0.8, Math.PI * (0.8 + 1.4 * 0.63)); ctx.stroke();
      ctx.fillStyle = PALETTE.ink; ctx.textAlign = 'center'; ctx.font = font(u * 0.42, { weight: 700 });
      ctx.fillText('63', cx, cy);
      ctx.textAlign = 'left';
      ['POS', 'APR', 'EXP', 'COM', 'FOR', 'PRJ'].forEach((c, i) => {
        const y = u * 0.65 + i * u * 0.36, v = [3, 2, 4, 1, 3, 2][i];
        ctx.font = font(u * 0.13, { weight: 600 }); ctx.fillStyle = PALETTE.ink; ctx.fillText(c, u * 2.15, y);
        ctx.fillStyle = PALETTE.line; ctx.fillRect(u * 2.65, y - u * 0.06, u * 1.6, u * 0.12);
        ctx.fillStyle = v < 1.5 ? PALETTE.red : v < 2.5 ? PALETTE.amber : PALETTE.green;
        ctx.fillRect(u * 2.65, y - u * 0.06, u * 1.6 * v / 4, u * 0.12);
      });
    }, { paper: false });
    // Tela na face interna da tampa (-Y local): ao abrir, fica voltada para a câmera.
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 2.9), new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false }));
    scr.rotation.set(Math.PI / 2, 0, 0);
    scr.position.set(0, -0.006, 1.65);
    hinge.add(lid, scr);
    hinge.rotation.x = deg(-108);
    laptop.add(hinge, contactShadow(5, 3.4, 0.5, 0.01, 0.6));
    place(laptop, 2.6, 0.4, -14);
    g.add(laptop);

    // tenda AO VIVO
    const tent = new THREE.Group();
    const face = (rx) => {
      const pv = new THREE.Group();
      const m = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.3), new THREE.MeshStandardMaterial({
        map: stampTexture(['AO VIVO', 'TROCA DE ABA'], { color: PALETTE.red, wUnits: 2.6, hUnits: 1.3, size: 0.48, seed: 90 }),
        transparent: true, side: THREE.DoubleSide, roughness: 0.9,
      }));
      const bg = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.3), new THREE.MeshStandardMaterial({ color: PALETTE.card, map: null, roughness: 0.9, side: THREE.DoubleSide }));
      bg.position.z = -0.002; m.position.y = bg.position.y = 0.65;
      bg.castShadow = true;
      pv.add(bg, m);
      pv.rotation.x = rx;
      return pv;
    };
    const f1 = face(deg(-28));
    f1.position.z = 0.55;
    const f2 = face(deg(28));
    f2.position.z = -0.55;
    f2.rotation.y = Math.PI;
    tent.add(f1, f2, contactShadow(2.6, 1.3, 0.35, 0.01, 0.3));
    place(tent, 6.4, 3.2, -24);
    g.add(tent);
    const p = place(pen(PALETTE.green), -1.2, 3.4, 12);
    g.add(p);
    rest(hinge, tent, laptop, p);
    return {
      group: g, anchor: null,
      view: { azimuth: 0, elevation: 24, distance: 17, offset: [1.4, 1.2] },
      enter(tl, at) {
        drop(tl, laptop, at, { lift: 0.5, spin: -6 });
        tl.fromTo(hinge.rotation, { x: 0 }, { x: deg(-108), duration: 1.4, ease: 'power3.inOut' }, at + 0.6);
        drop(tl, tent, at + 0.5, { lift: 2, spin: 30 });
        drop(tl, p, at + 0.7, { lift: 1, spin: 30 });
      },
    };
  },

  // 12 ─ Qualidade: pranchetas com checklist sendo carimbado.
  qualidade() {
    const g = new THREE.Group();
    const anchor = place(sheet({ w: 8.6, h: 6.2, y: 0.03, shadow: 0.38 }), -3.4, 0.25, 0.8);
    g.add(anchor);
    const board = (rows, seed) => {
      const c = new THREE.Group();
      const b = box({ w: 4, h: 0.08, d: 5.6, color: PALETTE.board, roughness: 0.6 });
      c.add(b);
      const sh = sheet({
        w: 3.6, h: 4.9, y: 0.09, shadow: 0,
        map: drawnTexture(3.6, 4.9, (ctx, W, H, u) => {
          ctx.fillStyle = PALETTE.ink; ctx.textBaseline = 'middle';
          ctx.font = font(u * 0.17, { weight: 700 }); ctx.fillText(rows[0], u * 0.25, u * 0.55);
          rows.slice(1).forEach((t, i) => {
            const y = u * 1.1 + i * u * 0.48;
            ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = u * 0.02;
            ctx.strokeRect(u * 0.25, y - u * 0.11, u * 0.22, u * 0.22);
            ctx.font = font(u * 0.12, { weight: 500 }); ctx.globalAlpha = 0.85;
            ctx.fillText(t, u * 0.62, y);
            ctx.globalAlpha = 1;
          });
        }),
      });
      sh.position.z = 0.25;
      c.add(sh);
      const cb = box({ w: 1.6, h: 0.16, d: 0.5, color: PALETTE.metal, metalness: 0.8, roughness: 0.3 });
      cb.position.set(0, 0.0, -2.5);
      c.add(cb);
      c.add(contactShadow(4, 5.6, 0.45, 0.01, 0.5));
      return c;
    };
    const rows1 = ['xUnit · regras e contratos', 'ScoreAggregator · média × 25', 'not_available sem 6 notas', 'Snapshot imutável (CR-01)', 'Decisão Pending/Accepted', 'CSRF + cookie Identity', 'Idempotency-Key (lease)', 'Rubrica v1.0.0 · 6 dims'];
    const c1 = place(board(rows1, 1), 4.6, -0.1, 4);
    const c2 = place(board(['Playwright · E2E', 'login → enviar perfil', 'painel → diagnóstico', 'aceitar indicação', 'histórico + snapshot'], 2), 7.4, 1.8, 16);
    c2.position.y = -0.02;
    g.add(c2, c1);
    const checks = rows1.slice(1).map((_, i) => {
      const d = decal(stampTexture('✓', { color: PALETTE.green, wUnits: 0.5, hUnits: 0.5, border: false, size: 0.55, seed: 100 + i }), 0.5, 0.5, { y: 0.11 });
      d.position.set(-1.8 + 0.36, 0.11, -2.45 + 0.25 + 1.1 + i * 0.48);
      c1.add(d);
      return d;
    });
    const sc = stamp(['231 ✓', 'CASOS DE TESTE'], { color: PALETTE.green, w: 3.4, h: 1.4, y: 0.15, size: 0.62, seed: 120 });
    place(sc, 5.0, 3.4, -9);
    g.add(sc);
    rest(anchor, c1, c2, sc, ...checks);
    return {
      group: g, anchor: { mesh: anchor.userData.mesh, w: 8.6, h: 6.2 },
      enter(tl, at) {
        drop(tl, anchor, at, { lift: 0.8 });
        drop(tl, c2, at + 0.2, { dx: 2, lift: 1 });
        drop(tl, c1, at + 0.35, { dx: 2, lift: 1.2 });
        checks.forEach((d, i) => pop(tl, d, at + 1.0 + i * 0.12, 0.3));
        pop(tl, sc, at + 2.0, 0.4);
      },
    };
  },
};

export function buildScene(id, assets) {
  const b = builders[id];
  return b ? b(assets) : null;
}
