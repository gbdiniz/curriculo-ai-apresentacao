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

- **Documento-mundo:** uma mesa de trabalho contínua (cinza fosco). Cada slide é um arranjo de papéis
  num ponto da mesa e a câmera viaja entre eles. Na conclusão, ela recua e mostra a mesa inteira como linha do tempo.
- **Câmera mista:** vista de cima nos slides de conteúdo; perspectiva 3/4 na capa e na demo.
- **Texto híbrido:** o conteúdo é HTML real "impresso" sobre a folha-âncora de cada cena via homografia
  CSS (`matrix3d`), acompanhando a folha em 3D. Os objetos são 100% procedurais (sem modelos externos).
- **Paleta:** papel `#f6f4ef`, tinta `#1c2430`, verde `#1f4e46` (ok), âmbar (warn), vermelho carimbo (crit).
  Tipografia IBM Plex Sans + Mono.
- **Números:** apenas os verificáveis no repositório: 231 casos de teste (96 unit + 25 integração + 109 auditoria + 1 smoke,
  commit `b30178d`), 2 roteiros E2E Playwright cobrindo 10 cenários, 20 endpoints REST, contrato OpenAPI.

## Estrutura

```
src/content.js    textos dos 13 slides + roteiros "Falar"
src/scenes.js     as cenas procedurais de cada slide
src/world.js      renderer, mesa, luz, poses de câmera
src/overlay.js    homografia que cola o HTML na folha 3D
src/main.js       navegação, transições, loop
src/presenter.js  janela do apresentador
public/diagrams/  diagramas UML reais copiados do repositório do sistema
```
