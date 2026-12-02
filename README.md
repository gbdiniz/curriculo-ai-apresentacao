# Curriculo.ai · Apresentação 3D

Apresentação do Projeto de Bloco (Infnet 2026) do sistema **Curriculo.ai** (`D:\Projetos\C#\xRayLinkedin`).
Stack: **Three.js + GSAP + HTML/CSS/JS**, empacotado com **Vite** em site estático (sem CDN — roda offline).

## Rodar

```powershell
npm install
npm run dev        # http://localhost:5173
npm run build      # gera dist/ para hospedar no subdomínio
npm run preview    # serve dist/ localmente (plano B offline)
```

## Antes da banca

- `src/config.js` → `demoUrl` com o subdomínio real do sistema (aparece no slide de demonstração).
- Testar no notebook da apresentação (alvo: GPU integrada; a qualidade cai sozinha se o fps baixar).

## Controles

| Tecla | Ação |
|---|---|
| `→` `Espaço` `PgDn` `Enter` | próximo slide (funciona com passador) |
| `←` `PgUp` `Backspace` | anterior |
| `N` | abre a janela do apresentador (roteiro, próximo slide, cronômetro) |
| `F` | tela cheia |
| `H` | esconde a barra inferior |
| `?` | ajuda |

A janela do apresentador conversa com a apresentação por `BroadcastChannel` (mesma origem): os botões
dela também avançam os slides. O cronômetro começa no primeiro avanço a partir da capa.

## Conceito

- **Plano 2D contínuo:** um único "papel" off-white com grão. Cada slide é uma região de 1600 × 900
  nesse plano (grade em serpentina, 5 colunas) e a câmera recua, desliza e aproxima entre eles (DOM + GSAP).
- **Capa 3D:** o único WebGL. Título CURRICULO/AI em letras 3D (Oswald 700) e a cabeça do robô do sistema
  (`public/models/robo.glb`) no canto inferior direito, só em idle, olhando na direção do mouse.
- **Slides de conteúdo:** títulos em Oswald (palavra principal em `<em class="hl">`, na cor primária), texto em
  IBM Plex e um quadro de imagem que alterna de lado. Para preencher, coloque
  `public/images/<id-do-slide>.jpg|png|webp` (ids em `src/content.js`). Fotos da equipe em `public/team/`.
- **Efeitos 3D (só CSS):** cada slide tem perspectiva própria, com texto e imagem em profundidades diferentes;
  inclina levemente na direção do mouse (volta a ficar reto quando o mouse para), gira ao chegar e ao sair,
  e os títulos têm extrusão cuja direção acompanha a inclinação. Ajustes em `TILT`/`SWING`/`PERSP` (`src/main.js`).
- **Paleta:** papel `#f6f4ef`, tinta `#1c2430`, primária `#ff3d00` (signal orange do Curriculo.ai),
  verde `#1f4e46` (ok), âmbar (warn), vermelho (crit).
- **Números:** conferidos no repositório `Curriculo.ai` (branch `main`): 20 endpoints REST e rubrica `equal-six-v1.0.0`
  no código; 226 testes .NET (98 unit + 55 web + 42 IA + 19 API + 12 integração) e 7 cenários E2E Playwright segundo
  `docs/quality/FINAL-TEST-RESULTS.md` (2026-11-27), já que a pasta `tests/` saiu do repositório.

## Estrutura

```
src/content.js    textos dos 14 slides, equipe e roteiros "Falar"
src/main.js       plano 2D, câmera, transições, navegação
src/cover.js      capa 3D (título + robô)
src/assets.js     carrega o robô (GLB) e a fonte do título 3D
src/presenter.js  janela do apresentador
src/legacy/       código da estética anterior (mesa 3D), fora do build
public/diagrams/  diagramas UML reais copiados do repositório do sistema```
