import { CONFIG } from './config.js';
import { icon } from './icons.js';

// Cada slide:
//  id     -> chave da cena em scenes.js
//  label  -> título do slide (HUD / apresentador)
//  kind   -> (opcional) 'cover' (capa 3D) | 'team' (Quem Somos) | 'end' (conclusão, sem imagem)
//  icons  -> até 3 ícones decorativos (nomes Lucide, ver src/icons.js)
//  media  -> (opcional) legenda do quadro de imagem; o arquivo é public/images/<id>.jpg|png|webp
//  intro  -> (opcional) entrada própria do slide: { type: 'icones3d' | 'portas', ... } (ver src/intros/);
//            sem intro, os textos entram só com a cascata "surgir"
//  html   -> texto do slide (plano 2D); o quadro de imagem alterna de lado a cada slide
//  notes  -> roteiro "Falar" (janela do apresentador)
//
// Números: conferidos no repositório D:\Projetos\C#\Curriculo.ai (branch main): endpoints e rubrica no código;
// testes em docs/quality/FINAL-TEST-RESULTS.md (2026-11-27), pois a pasta tests/ não está mais no repositório.

// Integrantes (slide "Quem Somos"). Foto: coloque o arquivo em public/team/ com o nome indicado;
// enquanto ele não existir, o crachá mostra as iniciais.
export const TEAM = [
  {
    first: 'Gabriel Diniz', last: 'dos Santos', initials: 'GD',
    role: 'Desenvolvedor full-stack',
    linkedin: 'linkedin.com/in/…', github: 'github.com/…',
    photo: 'team/gabriel-diniz.png',
  },
  {
    first: 'Gabriel Roese', last: 'de Carli', initials: 'GR',
    role: 'Desenvolvedor full-stack',
    linkedin: 'linkedin.com/in/…', github: 'github.com/…',
    photo: 'team/gabriel-de-carli.png',
  },
];

export const SLIDES = [
  {
    id: 'capa',
    label: 'Capa',
    kind: 'cover',
    // Capa: título em letras 3D + cabeça do robô (src/cover.js), sem texto HTML.
    html: '',
    notes: `Boa noite, professor Orlando. Hoje apresentamos o projeto Curriculo.ai.

Ao longo de todo este semestre desenvolvemos o projeto de ponta a ponta: da engenharia de requisitos no TP1, passando pela modelagem estática e dinâmica da UML nos TPs 2, 3 e 4, até a consolidação de uma aplicação full-stack em C# .NET 10, com Razor Pages, API REST, persistência relacional e suíte de testes automatizados.

Vamos apresentar o problema, como o sistema foi projetado e construído, demonstrar o software rodando e detalhar a arquitetura de back-end.`,
  },
  {
    id: 'equipe',
    label: 'Quem Somos',
    icons: ['users', 'graduation-cap', 'code-xml'],
    kind: 'team',
    html: `
      <div class="team">
        <h2>Quem <em class="hl">somos</em></h2>
        <div class="team__people">
          ${TEAM.map((p) => `
          <article class="person">
            <figure class="media media--photo" data-src="${p.photo}"><figcaption>foto · ${p.first}</figcaption></figure>
            <div>
              <h3>${p.first} <span>${p.last}</span></h3>
              <p class="role">${p.role}</p>
              <p class="links">
                <span>${icon('linkedin', 'ico ico--link')}${p.linkedin}</span>
                <span>${icon('github', 'ico ico--link')}${p.github}</span>
              </p>
            </div>
          </article>`).join('')}
        </div>
      </div>`,
    notes: `Antes de entrar no projeto, quem somos nós.

Somos Gabriel Diniz dos Santos e Gabriel Roese de Carli, e atuamos os dois como desenvolvedores full-stack: dividimos requisitos, modelagem, back-end, integração com IA e testes ao longo do semestre.`,
  },
  {
    id: 'problema',
    label: 'O que é o projeto e por que ele foi criado',
    icons: ['eye-off', 'scan-search', 'lightbulb'],
    // entrada: um ícone 3D de problema e outro de solução giram, voam até os títulos das colunas e esmaecem
    intro: {
      type: 'icones3d',
      icons: [
        { name: 'triangle-alert', color: 'red' },
        { name: 'lightbulb', color: 'green' },
      ],
    },
    html: `
      <div class="page page--stack">
        <h2 class="page-h">O que é o <em class="hl">projeto</em> e por que ele foi criado</h2>
        <div class="page--split">
        <section>
          <h3 class="split-title ink-red">Problema</h3>
          <ul>
            <li>Triagens de currículo opacas, sem critérios claros.</li>
            <li>Ferramentas de scraping que exigem credenciais de redes sociais.</li>
            <li>Candidatos iniciantes sem feedback acionável sobre pontos fortes e fracos.</li>
          </ul>
        </section>
        <section>
          <h3 class="split-title ink-green">Solução</h3>
          <ul>
            <li>Avaliação baseada em <b>texto colado</b>: sem login em plataformas de terceiros.</li>
            <li>Diagnóstico explicável em <b>6 dimensões</b> com score determinístico.</li>
            <li>Privacidade preservada e boas práticas de dados.</li>
          </ul>
        </section>
        </div>
      </div>`,
    notes: `Identificamos que muitos profissionais em início de carreira enfrentam processos seletivos sem entender onde seus currículos falham.

As ferramentas do mercado ou funcionam como caixas-pretas, que cospem uma nota sem explicação, ou exigem integrações invasivas.

O Curriculo.ai resolve isso: o usuário simplesmente cola o texto do seu perfil e o sistema gera uma avaliação transparente, apontando acertos, falhas e indicações concretas de evolução, com histórico completo de acompanhamento.`,
  },
  {
    id: 'tp1',
    label: 'TP1 · Requisitos',
    icons: ['clipboard-list', 'list-checks', 'target'],
    html: `
      <div class="page">
        <h2><em class="hl">Escopo</em> antes do código</h2>
        <div class="cols">
          <div>
            <p class="sub">Requisitos funcionais</p>
            <ul class="mono-list">
              <li><code>RF01–RF04</code> Usuário e perfil profissional</li>
              <li><code>RF05–RF08</code> Análise, score geral e categorias</li>
              <li><code>RF09–RF11</code> Nova análise, histórico e evolução</li>
            </ul>
          </div>
          <div>
            <p class="sub">Não funcionais</p>
            <ul class="mono-list">
              <li><code>RNF02</code> Tempo de resposta adequado</li>
              <li><code>RNF03</code> Proteção de dados profissionais</li>
            </ul>
            <p class="note">11 RFs · 5 RNFs · linguagem oficial: C#</p>
          </div>
        </div>
      </div>`,
    notes: `No TP1, nosso foco foi a delimitação estrita do escopo, sem tocar em código prematuramente.

Definimos C# como a linguagem oficial e elencamos 11 requisitos funcionais e 5 não funcionais.

Esse levantamento foi a nossa âncora: o sistema deveria permitir cadastrar o perfil, gerar pontuação categorizada e, fundamentalmente, permitir consultar análises passadas para medir a evolução do profissional ao longo do tempo.`,
  },
  {
    id: 'tp2',
    label: 'TP2 · Casos de uso',
    icons: ['users', 'workflow', 'network'],
    html: `
      <div class="page">
        <h2>Quem <em class="hl">faz o quê</em></h2>
        <ul>
          <li><b>Atores:</b> <code>Usuário</code> (primário, humano) e <code>Motor de Análise</code> (secundário, sistema).</li>
          <li><b>Casos requeridos:</b> <code>UC01</code> Cadastrar · <code>UC03/04</code> Perfil · <code>UC05</code> Analisar · <code>UC07</code> Histórico · <code>UC08</code> Evolução.</li>
          <li><b>Nova análise</b> (<code>UC06</code>) com relação de inclusão.</li>
        </ul>
      </div>`,
    notes: `No TP2 convertemos os requisitos em casos de uso formais.

Mapeamos o Usuário como ator primário e o Motor de Análise como ator secundário de sistema.

Modelamos os 8 casos de uso requeridos, de UC01 a UC08, destacando que a "Nova Análise" (UC06) possui uma relação de inclusão.`,
  },
  {
    id: 'tp3',
    label: 'TP3 · Classes',
    icons: ['boxes', 'diamond', 'file-spreadsheet'],
    html: `
      <div class="page">
        <h2>12 <em class="hl">classes</em>, composição forte</h2>
        <ul>
          <li><code>Usuario</code>, <code>PerfilProfissional</code>, <code>Experiencia</code>, <code>Formacao</code>, <code>Analise</code>, <code>CategoriaScore</code>, <code>ItemDiagnostico</code>…</li>
          <li><b>Losango preto:</b> o Perfil compõe suas seções; a Análise compõe suas categorias.</li>
          <li><b>Entregável prático:</b> leitura e escrita em CSV com C# (<code>ProfessionalProfile.Csv</code>).</li>
        </ul>
      </div>`,
    notes: `No TP3 entramos na fase de Elaboração. Fizemos a análise gramatical dos casos de uso para extrair as entidades candidatas.

Definimos 12 classes com suas multiplicidades e composições, como o fato de um Perfil possuir de zero a muitas Experiências (1 para 0..*) e uma Análise compor seus Itens de Diagnóstico.

Para atender à diretriz prática do TP3, implementamos o primeiro software funcional, gravando e lendo esses dados em arquivos CSV estruturados em C#.`,
  },
  {
    id: 'tp4',
    label: 'TP4 · Mudanças',
    icons: ['history', 'snowflake', 'list-todo'],
    html: `
      <div class="page">
        <h2><em class="hl">Mudanças</em> reais do cliente</h2>
        <ul>
          <li><code>CR-01</code> (RF12) · <b>Snapshot imutável</b> do objetivo profissional, congelado na data da análise.</li>
          <li><code>CR-02</code> (RF13 / UC15) · Acompanhamento de indicações:
            <span class="pill pill--amber">Pending</span>
            <span class="pill pill--green">Accepted</span>
            <span class="pill pill--red">Dismissed</span></li>
          <li>Diagramas de sequência e comunicação: Controller → Service → Banco.</li>
        </ul>
      </div>`,
    notes: `No TP4 entramos na fase de Construção, tratando mudanças reais solicitadas pelo cliente.

Identificamos dois problemas críticos. Primeiro: se o usuário alterasse o currículo hoje, as análises antigas ficavam desconexas. Criamos o CR-01, que congela um snapshot imutável do objetivo na data da análise.

Segundo: criamos o CR-02 e o UC15, permitindo que o usuário acompanhe as sugestões de melhoria marcando-as como Pendente, Aceita ou Ignorada.

Modelamos isso dinamicamente com diagramas de sequência e comunicação, mostrando a ordem temporal das mensagens entre Controller, Service e Banco.`,
  },
  {
    id: 'arquitetura',
    label: 'Como o sistema realmente funciona?',
    icons: ['layers', 'server', 'database'],
    html: `
      <div class="page">
        <h2>Como o sistema realmente <em class="hl">funciona</em>?</h2>
        <ol class="layers">
          <li><span>Apresentação</span><div>Razor Pages + ViewComponents · Identity com cookie</div></li>
          <li><span>Controle</span><div>API REST · <b>20 endpoints</b> · OpenAPI · rate limit</div></li>
          <li><span>Domínio</span><div><code>AnaliseService</code> <code>EvaluationService</code> <code>ScoreAggregator</code></div></li>
          <li><span>Persistência</span><div>EF Core code-first + SQLite (WAL) · 5 migrações</div></li>
        </ol>
        <p class="sub">Relações-chave</p>
        <p class="mono-line"><code>User 1:1 Profile</code> · <code>Profile 1:N Analyses</code> (cascade) · <code>Analysis 1:N DimensionScores</code> (chave única AnalysisId + Code)</p>
      </div>`,
    notes: `Para o fechamento do bloco, consolidamos uma arquitetura limpa em .NET 10.

A interface é feita em Razor Pages, servidas pelo próprio ASP.NET Core, com autenticação por cookie via Identity. Ao lado delas, uma API REST com 20 endpoints e contrato OpenAPI: os Controllers validam DTOs e delegam para os Serviços de Domínio, os mesmos usados pelas páginas.

O banco de dados evoluiu do CSV do TP3 para um banco relacional SQLite operando em modo WAL (Write-Ahead Logging), garantindo concorrência rápida e integridade.

Toda a modelagem do diagrama de classes foi espelhada em entidades do EF Core, com chaves estrangeiras e deleção em cascata.`,
  },
  {
    id: 'jev-porque',
    label: 'Integração de IA · JEV',
    icons: ['message-square', 'brain', 'shield-check'],
    html: `
      <div class="page page--stack">
        <h2 class="page-h">Integração de IA · <em class="hl">JEV</em></h2>
        <div class="page--split">
        <section>
          <p class="k ink-red">LLM de chat</p>
          <h3>Prompt-and-parse</h3>
          <ul>
            <li>Gera parágrafos e "conversa".</li>
            <li>JSON frágil: pode quebrar ou inventar justificativas.</li>
            <li>Mais tokens de saída, mais latência.</li>
          </ul>
        </section>
        <section>
          <p class="k ink-green">Jev · TypeSafe</p>
          <h3>Decisão tipada</h3>
          <ul>
            <li>Modelo <i>System One</i>: rápido e determinístico.</li>
            <li>Responde perguntas com dados tipados e <b>confiança</b>.</li>
            <li>Primitiva <code>score</code>: posição ponderada numa escala ordenada.</li>
          </ul>
        </section>
        </div>
      </div>`,
    notes: `Professor, quando decidimos integrar inteligência artificial para avaliar o texto do currículo, nossa maior preocupação arquitetural foi não cair na fragilidade dos LLMs tradicionais.

Em um chat comum, a IA tenta "conversar" e você precisa fazer um parsing arriscado de JSON, que pode falhar ou inventar justificativas.

Por isso adotamos o Jev, desenvolvido pela TypeSafe e disponibilizado pelo OpenRouter. O Jev não é um gerador de texto: é um modelo de decisão do tipo System One. Ele responde perguntas com dados tipados e valores de confiança, prontos para consumo em código.`,
  },
  {
    id: 'jev-como',
    label: 'Motor com 6 dimensões',
    icons: ['cpu', 'radar', 'hexagon'],
    html: `
      <div class="page">
        <h2>Motor com <em class="hl">6 dimensões</em></h2>
        <ul>
          <li><b>Estado:</b> texto do perfil enviado como dado <i>não confiável</i>, separado da rubrica.</li>
          <li><b>Perguntas:</b> uma por dimensão, cada uma com instruções e critérios de nível 0–4.</li>
          <li><b>Resposta:</b> vetor de probabilidades com confiança, sem alucinação sintática.</li>
          <li><b>Desacoplado:</b> <code>IJevClient</code> injetado por dependência; trocar o provedor não muda o domínio.</li>
        </ul>
        <p class="mono-line"><code>POST /api/alpha/decisions · model: typesafe/jev-1.13</code></p>
      </div>`,
    notes: `Na prática, o back-end faz uma única chamada HTTP à Decisions API do OpenRouter.

Enviamos o estado da aplicação, que é o texto do currículo tratado como dado não confiável e separado das instruções, e seis perguntas tipadas, uma por dimensão da rubrica, cada uma com seus critérios de nível de 0 a 4.

O Jev avalia as evidências e devolve um vetor de probabilidades com grau de confiança. É rápido e elimina o risco de alucinação sintática no nosso back-end.

E como o cliente é injetado por uma interface, o IJevClient, trocar o provedor não altera nenhuma regra de domínio.`,
  },
  {
    id: 'rubrica',
    label: 'Sistema de notas e rank',
    icons: ['calculator', 'gauge', 'medal'],
    html: `
      <div class="page">
        <h2>Sistema de <em class="hl">notas e rank</em></h2>
        <table class="rubric">
          <tr><td><code>POS</code></td><td>Posicionamento profissional</td></tr>
          <tr><td><code>APR</code></td><td>Apresentação pessoal (seção Sobre)</td></tr>
          <tr><td><code>EXP</code></td><td>Experiência profissional</td></tr>
          <tr><td><code>COM</code></td><td>Competências</td></tr>
          <tr><td><code>FOR</code></td><td>Formação e desenvolvimento</td></tr>
          <tr><td><code>PRJ</code></td><td>Projetos e evidências</td></tr>
        </table>
        <p class="formula"><code>score = round( média(n₁…n₆) × 25 )</code> <span>cada nota 0–4 · peso 1/6</span></p>
        <p class="mono-line">Severidade: <span class="pill pill--red">crit &lt; 1,5</span> <span class="pill pill--amber">warn &lt; 2,5</span> <span class="pill pill--green">ok</span></p>
        <p class="mono-line">Conceito: <code>S ≥ 95</code> <code>A ≥ 85</code> <code>B+ ≥ 70</code> <code>B ≥ 60</code> <code>C+ ≥ 50</code> <code>C ≥ 40</code> <code>D</code></p>
      </div>`,
    notes: `Um dos maiores cuidados deste projeto foi garantir que a pontuação não fosse uma alucinação de IA.

A IA atua exclusivamente como extratora de evidências a partir do texto bruto. O cálculo da nota é 100% determinístico, executado no back-end pelo serviço ScoreAggregator.

Avaliamos 6 dimensões fixas com pesos iguais de 1/6. Cada dimensão recebe uma nota de 0 a 4; o back-end tira a média e multiplica por 25, gerando um score auditável de 0 a 100. Por exemplo: notas 3, 2, 4, 1, 3 e 2 somam 15, média 2,5, score 63.

Cada dimensão ainda recebe uma severidade: crítica abaixo de 1,5, atenção abaixo de 2,5. E o score vira um conceito, como um rank: S a partir de 95, A a partir de 85, depois B+, B, C+, C e D; os 63 do exemplo são um B. Se qualquer dimensão faltar, o score não é inventado: fica "não disponível".`,
  },
  {
    id: 'demo',
    label: 'Demonstração prática',
    icons: ['monitor-play', 'mouse-pointer-click', 'globe'],
    media: 'screenshot do sistema',
    html: `
      <div class="free free--demo">
        <h2><em class="hl">Demonstração</em> prática</h2>
        <a class="demo-url" href="${CONFIG.demoUrl}" target="_blank" rel="noopener">${CONFIG.demoUrl.replace(/^https?:\/\//, '')}</a>
        <ol class="demo-steps">
          <li>Login e envio do perfil em texto</li>
          <li>Diagnóstico 6D e decisão de indicação</li>
          <li>Histórico com snapshot congelado</li>
        </ol>
      </div>`,
    notes: `Vou trocar agora para a aba do sistema, para vermos o Curriculo.ai operando em tempo real. [Troca de aba]

Vou colar um currículo de exemplo, com experiências e projetos, e solicitar a análise. Observem que a API processa o texto, aciona o motor determinístico e retorna o score global com as 6 notas dimensionadas e os apontamentos de melhoria.

Na Leitura da análise, cada indicação pode ser marcada como "Aceita" ou "Dispensada", que é o acompanhamento do CR-02 do TP4. E, ao navegar para o Histórico, o snapshot do objetivo original está congelado e preservado.`,
  },
  {
    id: 'qualidade',
    label: 'Cobertura de testes',
    icons: ['flask-conical', 'circle-check-big', 'bug'],
    html: `
      <div class="page">
        <h2>Cobertura de <em class="hl">testes</em></h2>
        <table class="tests">
          <tr><td>98</td><td>Unitários (xUnit) · rubrica, score, conceito, snapshot</td></tr>
          <tr><td>55</td><td>Web · Razor Pages, antiforgery, isolamento entre usuários</td></tr>
          <tr><td>42</td><td>IA · cliente Jev, falhas do provedor, <i>prompt injection</i></td></tr>
          <tr><td>19</td><td>API · contratos REST e códigos de erro</td></tr>
          <tr><td>12</td><td>Integração · SQLite, idempotência, fluxos do TP4</td></tr>
        </table>
        <p class="mono-line">226 testes .NET aprovados · + 7 cenários E2E Playwright (Chromium) · 0 defeitos pendentes</p>
      </div>`,
    notes: `Como preconizado na disciplina, software de qualidade exige validação contínua.

Criamos uma suíte com 226 testes automatizados em .NET, divididos em cinco projetos: 98 unitários, 55 da camada web com as Razor Pages, 42 da integração com IA, 19 dos contratos da API e 12 de integração com o banco. Todos passam, sem defeitos pendentes. Além disso, 7 cenários E2E com Playwright no Chromium percorrem o fluxo real do usuário, do cadastro à exclusão da conta, com um mock HTTPS da IA para não gerar chamadas pagas.

Essa postura de engenharia nos deu segurança para refatorar o código do CSV para o SQLite sem quebrar nenhuma regra contratual do TP1.`,
  },
  {
    id: 'conclusao',
    label: 'Conclusão',
    icons: ['flag', 'rocket', 'handshake'],
    kind: 'end',
    html: `
      <div class="free free--fim">
        <h2>Do requisito ao back-end <em class="hl">testado</em></h2>
        <ol class="timeline">
          <li><code>TP1</code> 11 RFs e escopo em C#</li>
          <li><code>TP2</code> Casos de uso UC01–UC08</li>
          <li><code>TP3</code> 12 classes e CSV</li>
          <li><code>TP4</code> CR-01 / CR-02 e sequência</li>
          <li><code>TP5</code> .NET 10 · Razor + API · SQLite WAL · 226 testes</li>
        </ol>
        <p class="thanks">Obrigado. Arguição técnica.</p>
      </div>`,
    notes: `Concluímos este projeto de bloco cumprindo rigorosamente todo o ciclo de vida do software: partimos dos requisitos brutos, refinamos a modelagem conceitual e estática da UML, incorporamos mudanças de negócio na fase dinâmica e entregamos um back-end moderno, testado e funcional.

Agradecemos as orientações do professor Orlando e ficamos à disposição para a arguição técnica.`,
  },
];
