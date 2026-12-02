import { CONFIG } from './config.js';

// Cada slide:
//  id     -> chave da cena em scenes.js
//  label  -> nome curto (apresentador / linha do tempo)
//  view   -> 'top' (vista de cima, texto impresso na folha-âncora) | 'three4' (perspectiva, texto livre) | 'overview'
//  html   -> conteúdo impresso na folha-âncora (top) ou camada livre (three4/overview)
//  notes  -> roteiro "Falar" (janela do apresentador)
//
// Números: apenas os verificáveis no git (commit b30178d para testes; HEAD para endpoints).

export const SLIDES = [
  {
    id: 'capa',
    label: 'Capa',
    view: 'three4',
    html: `
      <div class="free free--capa">
        <p class="k">Projeto de Bloco · Desenvolvimento Back-End</p>
        <h1 class="wordmark">CURRICULO<span>/</span>AI</h1>
        <p class="lead">Diagnóstico explicável e avaliação de perfis profissionais via back-end .NET 10</p>
        <p class="byline">Gabriel Diniz dos Santos · Gabriel Roese de Carli</p>
        <p class="k">Instituto Infnet · 2026</p>
      </div>`,
    notes: `Boa noite, professor Orlando. Hoje apresentamos o projeto Curriculo.ai.

Ao longo de todo este semestre desenvolvemos o projeto de ponta a ponta: da engenharia de requisitos no TP1, passando pela modelagem estática e dinâmica da UML nos TPs 2, 3 e 4, até a consolidação de uma API REST completa em C# .NET com persistência relacional e suíte de testes automatizados.

Vamos apresentar o problema, como o sistema foi projetado e construído, demonstrar o software rodando e detalhar a arquitetura de back-end.`,
  },
  {
    id: 'problema',
    label: 'Problema × Solução',
    view: 'top',
    html: `
      <div class="page page--split">
        <section>
          <p class="k ink-red">Problema</p>
          <h2>Caixa-preta</h2>
          <ul>
            <li>Triagens de currículo opacas, sem critérios claros.</li>
            <li>Ferramentas de scraping que exigem credenciais de redes sociais.</li>
            <li>Candidatos iniciantes sem feedback acionável sobre pontos fortes e fracos.</li>
          </ul>
        </section>
        <section>
          <p class="k ink-green">Solução</p>
          <h2>Transparente</h2>
          <ul>
            <li>Avaliação baseada em <b>texto colado</b>: sem login em plataformas de terceiros.</li>
            <li>Diagnóstico explicável em <b>6 dimensões</b> com score determinístico.</li>
            <li>Privacidade preservada e boas práticas de dados.</li>
          </ul>
        </section>
      </div>`,
    notes: `Identificamos que muitos profissionais em início de carreira enfrentam processos seletivos sem entender onde seus currículos falham.

As ferramentas do mercado ou funcionam como caixas-pretas, que cospem uma nota sem explicação, ou exigem integrações invasivas.

O Curriculo.ai resolve isso: o usuário simplesmente cola o texto do seu perfil e o sistema gera uma avaliação transparente, apontando acertos, falhas e indicações concretas de evolução, com histórico completo de acompanhamento.`,
  },
  {
    id: 'tp1',
    label: 'TP1 · Requisitos',
    view: 'top',
    html: `
      <div class="page">
        <p class="k">TP1 · RUP / Iniciação</p>
        <h2>Escopo antes do código</h2>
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
    view: 'top',
    html: `
      <div class="page">
        <p class="k">TP2 · Casos de uso</p>
        <h2>Quem faz o quê</h2>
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
    view: 'top',
    html: `
      <div class="page">
        <p class="k">TP3 · Elaboração</p>
        <h2>12 classes, composição forte</h2>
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
    view: 'top',
    html: `
      <div class="page">
        <p class="k">TP4 · Construção</p>
        <h2>Mudanças reais do cliente</h2>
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
    label: 'Arquitetura & banco',
    view: 'top',
    html: `
      <div class="page">
        <p class="k">Back-end .NET 10</p>
        <h2>Arquitetura em camadas</h2>
        <ol class="layers">
          <li><span>Apresentação</span><div>SPA em JS servida pelo ASP.NET Core</div></li>
          <li><span>Controle</span><div>API REST · <b>20 endpoints</b> · contrato OpenAPI</div></li>
          <li><span>Domínio</span><div><code>EvaluationService</code> <code>HistoryService</code> <code>ScoreAggregator</code></div></li>
          <li><span>Persistência</span><div>EF Core code-first + SQLite (WAL)</div></li>
        </ol>
        <p class="sub">Relações-chave</p>
        <p class="mono-line"><code>User 1:1 Profile</code> · <code>Profile 1:N Analyses</code> (cascade) · <code>Analysis 1:N DimensionScores</code> (chave única AnalysisId + Code)</p>
      </div>`,
    notes: `Para o fechamento do bloco, consolidamos uma arquitetura limpa em .NET 10.

A API é desacoplada: os Controllers recebem as requisições HTTP REST, validam DTOs e delegam para os Serviços de Domínio. São 20 endpoints, com contrato OpenAPI.

O banco de dados evoluiu do CSV do TP3 para um banco relacional SQLite operando em modo WAL (Write-Ahead Logging), garantindo concorrência rápida e integridade.

Toda a modelagem do diagrama de classes foi espelhada em entidades do EF Core, com chaves estrangeiras e deleção em cascata.`,
  },
  {
    id: 'jev-porque',
    label: 'IA · Por que o Jev',
    view: 'top',
    html: `
      <div class="page page--split">
        <section>
          <p class="k ink-red">LLM de chat</p>
          <h2>Prompt-and-parse</h2>
          <ul>
            <li>Gera parágrafos e "conversa".</li>
            <li>JSON frágil: pode quebrar ou inventar justificativas.</li>
            <li>Mais tokens de saída, mais latência.</li>
          </ul>
        </section>
        <section>
          <p class="k ink-green">Jev · TypeSafe</p>
          <h2>Decisão tipada</h2>
          <ul>
            <li>Modelo <i>System One</i>: rápido e determinístico.</li>
            <li>Responde perguntas com dados tipados e <b>confiança</b>.</li>
            <li>Primitiva <code>score</code>: posição ponderada numa escala ordenada.</li>
          </ul>
        </section>
      </div>`,
    notes: `Professor, quando decidimos integrar inteligência artificial para avaliar o texto do currículo, nossa maior preocupação arquitetural foi não cair na fragilidade dos LLMs tradicionais.

Em um chat comum, a IA tenta "conversar" e você precisa fazer um parsing arriscado de JSON, que pode falhar ou inventar justificativas.

Por isso adotamos o Jev, desenvolvido pela TypeSafe e disponibilizado pelo OpenRouter. O Jev não é um gerador de texto: é um modelo de decisão do tipo System One. Ele responde perguntas com dados tipados e valores de confiança, prontos para consumo em código.`,
  },
  {
    id: 'jev-como',
    label: 'IA · Como o Jev decide',
    view: 'top',
    html: `
      <div class="page">
        <p class="k">OpenRouter · Decisions API</p>
        <h2>1 chamada, 6 perguntas</h2>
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
    label: 'Rubrica 6D & score',
    view: 'top',
    html: `
      <div class="page">
        <p class="k">Rubrica linkedin-profile-v1.0.0 · fórmula equal-six-v1.0.0</p>
        <h2>Score 100% determinístico</h2>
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
      </div>`,
    notes: `Um dos maiores cuidados deste projeto foi garantir que a pontuação não fosse uma alucinação de IA.

A IA atua exclusivamente como extratora de evidências a partir do texto bruto. O cálculo da nota é 100% determinístico, executado no back-end pelo serviço ScoreAggregator.

Avaliamos 6 dimensões fixas com pesos iguais de 1/6. Cada dimensão recebe uma nota de 0 a 4; o back-end tira a média e multiplica por 25, gerando um score auditável de 0 a 100. Por exemplo: notas 3, 2, 4, 1, 3 e 2 somam 15, média 2,5, score 63.

Cada dimensão ainda recebe uma severidade: crítica abaixo de 1,5, atenção abaixo de 2,5. Se qualquer dimensão faltar, o score não é inventado: fica "não disponível".`,
  },
  {
    id: 'demo',
    label: 'Demonstração',
    view: 'three4',
    html: `
      <div class="free free--demo">
        <p class="k">Demonstração prática</p>
        <h2>Ao vivo</h2>
        <a class="demo-url" href="${CONFIG.demoUrl}" target="_blank" rel="noopener">${CONFIG.demoUrl.replace(/^https?:\/\//, '')}</a>
        <ol class="demo-steps">
          <li>Login e envio do perfil em texto</li>
          <li>Diagnóstico 6D e decisão de indicação</li>
          <li>Histórico com snapshot congelado</li>
        </ol>
      </div>`,
    notes: `Vou trocar agora para a aba do sistema, para vermos o Curriculo.ai operando em tempo real. [Troca de aba]

Vou colar um currículo de exemplo, com experiências e projetos, e solicitar a análise. Observem que a API processa o texto, aciona o motor determinístico e retorna o score global com as 6 notas dimensionadas e os apontamentos de melhoria.

Aqui na indicação posso marcar como "Aceita", disparando o endpoint PATCH do TP4. E, ao navegar para o Histórico, o snapshot do objetivo original está congelado e preservado.`,
  },
  {
    id: 'qualidade',
    label: 'Qualidade & testes',
    view: 'top',
    html: `
      <div class="page">
        <p class="k">Qualidade</p>
        <h2>231 casos de teste automatizados</h2>
        <table class="tests">
          <tr><td>96</td><td>Unitários (xUnit) · cálculo das 6 dimensões, snapshot, rubrica</td></tr>
          <tr><td>25</td><td>Integração · contratos da API, CSRF, fluxos do TP4</td></tr>
          <tr><td>109</td><td>Auditoria · ciclo de vida da análise, idempotência, fencing</td></tr>
          <tr><td>1</td><td>Smoke com o Jev real</td></tr>
        </table>
        <p class="mono-line">+ 2 roteiros E2E Playwright cobrindo 10 cenários do usuário</p>
      </div>`,
    notes: `Como preconizado na disciplina, software de qualidade exige validação contínua.

Criamos uma suíte com 231 casos de teste automatizados: 96 unitários em xUnit, 25 de integração cobrindo os contratos da API, 109 de auditoria cobrindo o ciclo de vida da análise e a idempotência, e um smoke test contra o Jev real. Além disso, 2 roteiros E2E com Playwright cobrem 10 cenários do fluxo real do usuário.

Essa postura de engenharia nos deu segurança para refatorar o código do CSV para o SQLite sem quebrar nenhuma regra contratual do TP1.`,
  },
  {
    id: 'conclusao',
    label: 'Conclusão',
    view: 'overview',
    html: `
      <div class="free free--fim">
        <p class="k">Conclusão & evolução do semestre</p>
        <h2>Do requisito ao back-end testado</h2>
        <ol class="timeline">
          <li><code>TP1</code> 11 RFs e escopo em C#</li>
          <li><code>TP2</code> Casos de uso UC01–UC08</li>
          <li><code>TP3</code> 12 classes e CSV</li>
          <li><code>TP4</code> CR-01 / CR-02 e sequência</li>
          <li><code>TP5</code> .NET 10 · API REST · SQLite WAL · 231 testes</li>
        </ol>
        <p class="thanks">Obrigado. Arguição técnica.</p>
      </div>`,
    notes: `Concluímos este projeto de bloco cumprindo rigorosamente todo o ciclo de vida do software: partimos dos requisitos brutos, refinamos a modelagem conceitual e estática da UML, incorporamos mudanças de negócio na fase dinâmica e entregamos um back-end moderno, testado e funcional.

Agradecemos as orientações do professor Orlando e ficamos à disposição para a arguição técnica.`,
  },
];
