import os
import subprocess

try:
    import pymupdf as fitz
except ImportError:
    try:
        import fitz
    except ImportError:
        fitz = None

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

CSS_STYLES = """
  @page {
    size: A4;
    margin: 11mm 13mm 11mm 13mm;
  }
  * {
    box-sizing: border-box;
  }
  body {
    font-family: Arial, Helvetica, sans-serif;
    color: #111111;
    font-size: 8.5pt;
    line-height: 1.28;
    margin: 0;
    padding: 0;
  }
  .header {
    text-align: center;
    margin-bottom: 6pt;
  }
  .name {
    font-size: 17pt;
    font-weight: bold;
    text-transform: uppercase;
    letter-spacing: 0.6pt;
    margin-bottom: 2pt;
    color: #000000;
  }
  .role {
    font-size: 9pt;
    font-weight: bold;
    text-transform: uppercase;
    letter-spacing: 0.15pt;
    margin-bottom: 3pt;
    color: #222222;
  }
  .contact-info {
    font-size: 8.2pt;
    color: #333333;
    line-height: 1.32;
  }
  .contact-info a {
    color: #1155cc;
    text-decoration: underline;
  }
  .section-title {
    font-size: 9.3pt;
    font-weight: bold;
    text-transform: uppercase;
    letter-spacing: 0.25pt;
    margin-top: 7pt;
    margin-bottom: 3pt;
    color: #000000;
    border-bottom: 1px solid #222222;
    padding-bottom: 1.5pt;
  }
  p {
    margin: 0 0 3pt 0;
    text-align: left;
  }
  .skills-list p {
    margin: 0 0 2pt 0;
    text-align: left;
  }
  .skills-label {
    font-weight: bold;
    color: #000000;
  }
  .job {
    margin-bottom: 4.5pt;
  }
  .job-row {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 8pt;
    margin-bottom: 1.5pt;
  }
  .job-header {
    font-weight: bold;
    font-size: 8.7pt;
    color: #000000;
  }
  .job-period {
    font-weight: bold;
    font-size: 8.1pt;
    color: #333333;
    white-space: nowrap;
  }
  ul {
    margin: 0 0 3pt 0;
    padding-left: 12pt;
  }
  li {
    margin-bottom: 1.8pt;
    text-align: left;
  }
  .two-col {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8pt;
    font-size: 8.1pt;
  }
  .cert-category {
    font-weight: bold;
    font-size: 7.9pt;
    margin-top: 1.5pt;
    margin-bottom: 1pt;
    text-transform: uppercase;
    color: #222222;
  }
"""


def generate_dev_html():
    return f"""<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<title>CURRICULO - FELIPE GARDENGHI - DESENVOLVEDOR</title>
<style>{CSS_STYLES}</style>
</head>
<body>

<div class="header">
  <div class="name">FELIPE GARDENGHI</div>
  <div class="role">DESENVOLVEDOR BACKEND / FULL-STACK | C# .NET 8, JAVA 21, ORACLE PL/SQL, REACT &amp; ANGULAR</div>
  <div class="contact-info">
    Sert&atilde;ozinho, SP | (16) 99373-3667 | <a href="mailto:felipegg.dev@gmail.com">felipegg.dev@gmail.com</a><br>
    <a href="https://linkedin.com/in/felipegardenghi">linkedin.com/in/felipegardenghi</a> | <a href="https://github.com/felipegardenghidev">github.com/felipegardenghidev</a> | <a href="https://felipegardenghi.com.br/tech">felipegardenghi.com.br/tech</a>
  </div>
</div>

<div class="section-title">RESUMO PROFISSIONAL</div>
<p>
Desenvolvedor com <strong>3+ anos de experi&ecirc;ncia e atua&ccedil;&atilde;o corporativa</strong> (incluindo 2 anos na multinacional <strong>Nova Smar S/A</strong>) e graduando em <strong>Ci&ecirc;ncia de Dados (UNIVESP)</strong>. Atua na engenharia de microsservi&ccedil;os em <strong>C# / .NET 8</strong> (Clean Architecture, CQRS, EF Core, Dapper) e <strong>Java 21 / Spring Boot 3</strong> (Arquitetura Hexagonal, Virtual Threads, Outbox ACID, RabbitMQ, Redis Lua), bancos corporativos (<strong>Oracle PL/SQL, TOTVS Protheus</strong>) e frontends modernos (<strong>React 19, Next.js 16, Angular 19, TypeScript</strong>) com ampla cobertura de testes automatizados e CI/CD.
</p>

<div class="section-title">HABILIDADES T&Eacute;CNICAS</div>
<div class="skills-list">
  <p><span class="skills-label">Backend &amp; Arquitetura:</span> C# 12 / .NET 8 (ASP.NET Core, EF Core, Dapper), Java 21 / Spring Boot 3, Python 3.11 (FastAPI), PHP (OCI8), Clean/Hexagonal Architecture, DDD, CQRS, REST APIs, RabbitMQ, Redis Lua.</p>
  <p><span class="skills-label">Frontend &amp; Web:</span> TypeScript, React 19, Next.js 16, Angular 19 (Signals &amp; Web Workers), JavaScript ES6+, HTML5, CSS3, Tailwind CSS v4, PWA (Service Workers &amp; WebRTC).</p>
  <p><span class="skills-label">Dados, Cloud &amp; Qualidade:</span> Oracle Database (PL/SQL, Triggers, Procedures), TOTVS Protheus, PostgreSQL, MySQL, Docker, Terraform (AWS), GitHub Actions (CI/CD), xUnit, JUnit 5, Vitest, Playwright E2E, Testcontainers.</p>
  <p><span class="skills-label">Idiomas:</span> Portugu&ecirc;s (Nativo) &bull; Ingl&ecirc;s (B2 &ndash; Intermedi&aacute;rio Avan&ccedil;ado) &bull; Alem&atilde;o (A1 &ndash; B&aacute;sico).</p>
</div>

<div class="section-title">EXPERI&Ecirc;NCIA PROFISSIONAL</div>

<div class="job">
  <div class="job-row">
    <div class="job-header">Desenvolvedor de Software (Est&aacute;gio) | Nova Smar S/A &ndash; Sert&atilde;ozinho, SP</div>
    <div class="job-period">12/2024 &ndash; 12/2026 (2 anos)</div>
  </div>
  <ul>
    <li>Desenvolveu e implantou em produ&ccedil;&atilde;o dashboard financeiro em intranet (PHP OCI8 parametrizado, JS, Oracle PL/SQL) integrado ao ERP <strong>TOTVS Protheus</strong>, substituindo planilhas manuais por sistema multiusu&aacute;rio audit&aacute;vel de fluxo de caixa.</li>
    <li>Implementou triggers, procedures e consultas otimizadas em Oracle 12c e MySQL, eliminando retrabalho operacional e garantindo integridade transacional.</li>
    <li>Criou relat&oacute;rios cont&aacute;beis e de concilia&ccedil;&atilde;o de estoque que viabilizaram a conclus&atilde;o do <strong>invent&aacute;rio corporativo em tempo recorde em 2025</strong>, al&eacute;m de atuar em suporte N2 e documenta&ccedil;&atilde;o t&eacute;cnica.</li>
  </ul>
</div>

<div class="job">
  <div class="job-row">
    <div class="job-header">Opera&ccedil;&atilde;o Digital &amp; E-commerce | Canivete da Ro&ccedil;a (Pr&oacute;prio) &amp; Limiar Games Store</div>
    <div class="job-period">09/2019 &ndash; 11/2024 (5 anos)</div>
  </div>
  <ul>
    <li>Gerenciou opera&ccedil;&atilde;o pr&oacute;pria de e-commerce em m&uacute;ltiplos marketplaces por 5 anos, alcan&ccedil;ando selo <strong>Mercadol&iacute;der em menos de 1 ano</strong>, agregando vis&atilde;o estrat&eacute;gica de produto, estoque, integra&ccedil;&otilde;es e convers&atilde;o.</li>
  </ul>
</div>

<div class="section-title">PROJETOS EM DESTAQUE (PRODU&Ccedil;&Atilde;O &amp; GITHUB)</div>

<div class="job">
  <div class="job-row">
    <div class="job-header">Ecossistema FinRisk: Fraud API (Java 21), Order API (.NET 8) &amp; Cockpit (Angular 19)</div>
    <div class="job-period">19 ADRs &bull; 98+ Testes</div>
  </div>
  <ul>
    <li><strong>Fraud Detection API (Java 21):</strong> Arquitetura Hexagonal, Virtual Threads, 7 regras antifraude em tempo real (<strong>&lt;10ms</strong>, Haversine, Z-Score), Redis Lua + Resilience4j, Outbox ACID, RabbitMQ e 46+ testes (Testcontainers/JaCoCo).</li>
    <li><strong>Order Processing API (.NET 8) &amp; FinRisk Hub (Angular 19):</strong> Clean Architecture, CQRS h&iacute;brido (EF Core + Dapper), Channels ass&iacute;ncronos (28 testes xUnit) e cockpit com Signals, Monte Carlo Web Worker (60 FPS), 24 testes Vitest e Docker Nginx.</li>
  </ul>
</div>

<div class="job">
  <div class="job-row">
    <div class="job-header">AgroFinance RWA Dashboard | Next.js 16 &middot; React 19 &middot; TypeScript &middot; TradingView</div>
    <div class="job-period">9 ADRs &bull; 138 Testes</div>
  </div>
  <ul>
    <li>Plataforma de cust&oacute;dia de ativos (RWA/CPR) com aritm&eacute;tica exata (Decimal.js), simula&ccedil;&atilde;o Monte Carlo em Web Worker a 60 FPS e cobertura de <strong>130 testes Vitest + 8 su&iacute;tes E2E Playwright (100% passing)</strong>.</li>
  </ul>
</div>

<div class="job">
  <div class="job-row">
    <div class="job-header">Novo Clube &ndash; Novo Shopping (PWA) | ES6+ Vanilla JS &middot; Service Worker &middot; WebRTC &middot; Vercel</div>
    <div class="job-period">Co-desenvolvido em equipe</div>
  </div>
  <ul>
    <li>PWA de fidelidade gamificado desenvolvido em conjunto com <strong>Gabriel Selin (github.com/gselin)</strong> para TCC de Publicidade do Novo Shopping Ribeir&atilde;o Preto, em produ&ccedil;&atilde;o na Vercel: perfis familiares isolados, leitura de notas fiscais via c&acirc;mera WebRTC e modo offline.</li>
  </ul>
</div>

<div class="job">
  <div class="job-row">
    <div class="job-header">Im&oacute;veis Pricing ML | Python 3.11 &middot; LightGBM &middot; SHAP &middot; Streamlit</div>
    <div class="job-period">R&sup2; = 0.835 (XAI)</div>
  </div>
  <ul>
    <li>Pipeline completo de ML com scraping de +1.100 an&uacute;ncios reais, engenharia de atributos espaciais, modelo LightGBM e explicabilidade em Reais via SHAP.</li>
  </ul>
</div>

<div class="section-title">FORMA&Ccedil;&Atilde;O ACAD&Ecirc;MICA &amp; CERTIFICA&Ccedil;&Otilde;ES (+400H)</div>
<div class="job">
  <div class="job-row">
    <div class="job-header">Bacharelado em Ci&ecirc;ncia de Dados | UNIVESP &ndash; Universidade Virtual do Estado de S&atilde;o Paulo</div>
    <div class="job-period">07/2024 &ndash; Prev. 06/2027</div>
  </div>
</div>
<div class="two-col">
  <div>
    <ul>
      <li><strong>Oracle Database &amp; Admin SQL</strong> (96h) &ndash; Alura, 2025</li>
      <li><strong>React, Front-end &amp; UI Design</strong> (141h) &ndash; Alura, 2025</li>
      <li><strong>PHP Web &amp; Laravel APIs</strong> (60h) &ndash; Alura, 2025</li>
    </ul>
  </div>
  <div>
    <ul>
      <li><strong>Power BI Avan&ccedil;ado</strong> (32h) &ndash; SENAI, 2025</li>
      <li><strong>Git, CI/CD, Microsservi&ccedil;os &amp; QA</strong> (30h) &ndash; Alura, 2025</li>
      <li><strong>White Belt Six Sigma</strong> &ndash; RL / UNIVESP, 2026</li>
    </ul>
  </div>
</div>

</body>
</html>"""


def generate_dados_html():
    return f"""<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<title>CURRICULO - FELIPE GARDENGHI - ANALISTA E CIENTISTA DE DADOS</title>
<style>{CSS_STYLES}</style>
</head>
<body>

<div class="header">
  <div class="name">FELIPE GARDENGHI</div>
  <div class="role">ANALISTA DE DADOS / CIENTISTA DE DADOS | PYTHON, SQL (ORACLE), POWER BI &amp; MACHINE LEARNING</div>
  <div class="contact-info">
    Sert&atilde;ozinho, SP | (16) 99373-3667 | <a href="mailto:felipegg.dev@gmail.com">felipegg.dev@gmail.com</a><br>
    <a href="https://linkedin.com/in/felipegardenghi">linkedin.com/in/felipegardenghi</a> | <a href="https://github.com/felipegardenghidev">github.com/felipegardenghidev</a> | <a href="https://felipegardenghi.com.br/tech">felipegardenghi.com.br/tech</a>
  </div>
</div>

<div class="section-title">RESUMO PROFISSIONAL</div>
<p>
Graduando em <strong>Bacharelado em Ci&ecirc;ncia de Dados (UNIVESP)</strong> com <strong>2 anos de atua&ccedil;&atilde;o corporativa</strong> em dados, banco de dados relacional e sistemas anal&iacute;ticos na multinacional <strong>Nova Smar S/A</strong>. Experi&ecirc;ncia em modelagem e otimiza&ccedil;&atilde;o <strong>Oracle PL/SQL</strong> integrada ao ERP <strong>TOTVS Protheus</strong>, constru&ccedil;&atilde;o de dashboards gerenciais, pipelines de <strong>Machine Learning em Python</strong> (LightGBM, Scikit-Learn, SHAP / XAI), estat&iacute;stica aplicada (Z-Score, Monte Carlo) e <strong>Power BI Avan&ccedil;ado (DAX)</strong>. Vis&atilde;o de neg&oacute;cio consolidada por 5 anos de gest&atilde;o orientada a KPIs no e-commerce (Mercadol&iacute;der).
</p>

<div class="section-title">HABILIDADES T&Eacute;CNICAS</div>
<div class="skills-list">
  <p><span class="skills-label">Ci&ecirc;ncia de Dados &amp; ML:</span> Python 3.11, Pandas, NumPy, Scikit-Learn, LightGBM, XGBoost, SHAP (Explainable AI), Feature Engineering, Valida&ccedil;&atilde;o Cruzada, Estat&iacute;stica (Z-Score, Simula&ccedil;&atilde;o Monte Carlo), Web Scraping.</p>
  <p><span class="skills-label">SQL, Bancos &amp; ETL:</span> Oracle Database 12c (PL/SQL, Triggers, Procedures, Views, Otimiza&ccedil;&atilde;o &ndash; 96h Alura), PostgreSQL, MySQL, SQL Server, Redis, Integra&ccedil;&atilde;o ERP TOTVS Protheus, Saneamento e Concilia&ccedil;&atilde;o de Dados.</p>
  <p><span class="skills-label">BI, Visualiza&ccedil;&atilde;o &amp; Engenharia:</span> Power BI Avan&ccedil;ado (DAX, Power Query, Star Schema &ndash; 32h SENAI), Streamlit, Dashboards Web (TypeScript, React, PHP/JS), Git, Docker, CI/CD, APIs REST (FastAPI, .NET 8, Java 21), White Belt Six Sigma.</p>
  <p><span class="skills-label">Idiomas:</span> Portugu&ecirc;s (Nativo) &bull; Ingl&ecirc;s (B2 &ndash; Intermedi&aacute;rio Avan&ccedil;ado) &bull; Alem&atilde;o (A1 &ndash; B&aacute;sico).</p>
</div>

<div class="section-title">EXPERI&Ecirc;NCIA PROFISSIONAL</div>

<div class="job">
  <div class="job-row">
    <div class="job-header">Desenvolvedor de Software &amp; Dados (Est&aacute;gio) | Nova Smar S/A &ndash; Sert&atilde;ozinho, SP</div>
    <div class="job-period">12/2024 &ndash; 12/2026 (2 anos)</div>
  </div>
  <ul>
    <li>Desenvolveu em produ&ccedil;&atilde;o dashboard anal&iacute;tico financeiro (Oracle PL/SQL, PHP OCI8, JS) integrado ao <strong>TOTVS Protheus</strong>, substituindo planilhas manuais por indicadores em tempo real de fluxo de caixa para a controladoria.</li>
    <li>Escreveu consultas SQL complexas, triggers e procedures PL/SQL (Oracle DB e MySQL) para automa&ccedil;&atilde;o de valida&ccedil;&otilde;es, saneamento de base e integridade transacional de dados corporativos.</li>
    <li>Construiu relat&oacute;rios anal&iacute;ticos de contabilidade e concilia&ccedil;&atilde;o de estoque decisivos para a conclus&atilde;o do <strong>invent&aacute;rio corporativo em tempo recorde em 2025</strong>.</li>
  </ul>
</div>

<div class="job">
  <div class="job-row">
    <div class="job-header">An&aacute;lise Comercial &amp; E-commerce | Canivete da Ro&ccedil;a (Pr&oacute;prio) &amp; Limiar Games Store</div>
    <div class="job-period">09/2019 &ndash; 11/2024 (5 anos)</div>
  </div>
  <ul>
    <li>Conduziu an&aacute;lise de margem, precifica&ccedil;&atilde;o, giro de estoque e ROAS em campanhas pagas em m&uacute;ltiplos marketplaces, conquistando a qualifica&ccedil;&atilde;o <strong>Mercadol&iacute;der em menos de 1 ano</strong>.</li>
  </ul>
</div>

<div class="section-title">PROJETOS DE DADOS, BI &amp; MACHINE LEARNING (PRODU&Ccedil;&Atilde;O &amp; GITHUB)</div>

<div class="job">
  <div class="job-row">
    <div class="job-header">Im&oacute;veis Pricing ML &ndash; Intelig&ecirc;ncia Imobili&aacute;ria | Python 3.11 &middot; LightGBM &middot; SHAP &middot; Streamlit</div>
    <div class="job-period">R&sup2; = 0.835 &bull; +1.100 registros</div>
  </div>
  <ul>
    <li>Pipeline End-to-End: coleta via web scraping (+1.100 an&uacute;ncios reais), limpeza, EDA, engenharia de atributos espaciais, valida&ccedil;&atilde;o cruzada com <strong>LightGBM (R&sup2; = 0.835)</strong> e explicabilidade em Reais via <strong>SHAP (XAI)</strong> em simulador Streamlit.</li>
  </ul>
</div>

<div class="job">
  <div class="job-row">
    <div class="job-header">Fraud Detection &amp; Risk Engine | Estat&iacute;stica (Z-Score) &middot; Haversine &middot; Redis Lua &middot; Java 21</div>
    <div class="job-period">&lt;10ms &bull; 46+ Testes &bull; 9 ADRs</div>
  </div>
  <ul>
    <li>Motor anal&iacute;tico de detec&ccedil;&atilde;o de anomalias em tempo real com 7 regras: desvio comportamental via <strong>Z-Score (&ge; 3.0&sigma;)</strong>, <em>Impossible Travel</em> (Haversine &gt;800 km/h), detec&ccedil;&atilde;o de <em>Smurfing</em> e janela deslizante at&ocirc;mica em Redis Lua.</li>
  </ul>
</div>

<div class="job">
  <div class="job-row">
    <div class="job-header">AgroFinance RWA Analytics &amp; FinRisk Hub | Monte Carlo &middot; Decimal.js &middot; TypeScript</div>
    <div class="job-period">162 Testes &bull; 60 FPS</div>
  </div>
  <ul>
    <li>Modelagem quantitativa de risco financeiro com <strong>simula&ccedil;&atilde;o estoc&aacute;stica de Monte Carlo</strong> em Web Worker a 60 FPS, aritm&eacute;tica exata (Decimal.js) e visualiza&ccedil;&atilde;o de s&eacute;ries temporais interativas.</li>
  </ul>
</div>

<div class="job">
  <div class="job-row">
    <div class="job-header">Novo Clube &ndash; Novo Shopping (PWA) | Analytics de Fidelidade &middot; ES6+ &middot; WebRTC &middot; Vercel</div>
    <div class="job-period">Co-desenvolvido em equipe</div>
  </div>
  <ul>
    <li>Desenvolvido em conjunto com <strong>Gabriel Selin (github.com/gselin)</strong> para TCC de Publicidade (em produ&ccedil;&atilde;o na Vercel): motor duplo de pontua&ccedil;&atilde;o, painel de KPIs de engajamento e hist&oacute;rico transacional de notas fiscais por perfil.</li>
  </ul>
</div>

<div class="section-title">FORMA&Ccedil;&Atilde;O ACAD&Ecirc;MICA &amp; CERTIFICA&Ccedil;&Otilde;ES EM DADOS (+400H)</div>
<div class="job">
  <div class="job-row">
    <div class="job-header">Bacharelado em Ci&ecirc;ncia de Dados | UNIVESP &ndash; Universidade Virtual do Estado de S&atilde;o Paulo</div>
    <div class="job-period">07/2024 &ndash; Prev. 06/2027</div>
  </div>
</div>
<div class="two-col">
  <div>
    <ul>
      <li><strong>Trilha Consultas Oracle Database</strong> (82h) &ndash; Alura, 2025</li>
      <li><strong>Admin Oracle DB: Seguran&ccedil;a e Otimiza&ccedil;&atilde;o</strong> (14h) &ndash; Alura, 2025</li>
      <li><strong>Power BI Avan&ccedil;ado (DAX &amp; Modelagem)</strong> (32h) &ndash; SENAI, 2025</li>
    </ul>
  </div>
  <div>
    <ul>
      <li><strong>White Belt Six Sigma</strong> &ndash; RL &amp; Associados / UNIVESP, 2026</li>
      <li><strong>QA, APIs (Swagger), Git &amp; CI/CD</strong> (32h) &ndash; Alura, 2025</li>
      <li><strong>IA &amp; Produtividade T&eacute;cnica (Copilot/GPT)</strong> (8h) &ndash; Alura, 2025</li>
    </ul>
  </div>
</div>

</body>
</html>"""


def generate_suporte_html():
    return f"""<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<title>CURRICULO - FELIPE GARDENGHI - SUPORTE TÉCNICO</title>
<style>{CSS_STYLES}</style>
</head>
<body>

<div class="header">
  <div class="name">FELIPE GARDENGHI</div>
  <div class="role">ANALISTA DE SUPORTE T&Eacute;CNICO &amp; SUSTENTA&Ccedil;&Atilde;O DE SISTEMAS (TI / N2) | TOTVS PROTHEUS &amp; ORACLE</div>
  <div class="contact-info">
    Sert&atilde;ozinho, SP | (16) 99373-3667 | <a href="mailto:felipegg.dev@gmail.com">felipegg.dev@gmail.com</a><br>
    <a href="https://linkedin.com/in/felipegardenghi">linkedin.com/in/felipegardenghi</a> | <a href="https://github.com/felipegardenghidev">github.com/felipegardenghidev</a> | <a href="https://felipegardenghi.com.br/tech">felipegardenghi.com.br/tech</a>
  </div>
</div>

<div class="section-title">RESUMO PROFISSIONAL</div>
<p>
Analista de suporte t&eacute;cnico com <strong>2 anos de experi&ecirc;ncia corporativa</strong> na multinacional <strong>Nova Smar S/A</strong> e graduando em <strong>Ci&ecirc;ncia de Dados (UNIVESP)</strong>. S&oacute;lida viv&ecirc;ncia em suporte N1/N2 (presencial e remoto), sustenta&ccedil;&atilde;o e integra&ccedil;&atilde;o do ERP <strong>TOTVS Protheus</strong>, administra&ccedil;&atilde;o e consultas em <strong>Oracle PL/SQL, MySQL e PostgreSQL</strong>, ambientes <strong>Windows e Linux</strong>, VPN (OpenVPN) e acesso remoto. Bagagem t&eacute;cnica em desenvolvimento (PHP, Python, JS, REST APIs, Git) que acelera a an&aacute;lise de logs, resolu&ccedil;&atilde;o proativa de incidentes e automa&ccedil;&atilde;o de rotinas operacionais.
</p>

<div class="section-title">HABILIDADES T&Eacute;CNICAS</div>
<div class="skills-list">
  <p><span class="skills-label">Service Desk &amp; Processos:</span> Zendesk, JIRA Service Management, Confluence, Gest&atilde;o de Incidentes e SLA, Elabora&ccedil;&atilde;o de POPs/Manuais, ITIL, Kanban/Scrum, White Belt Six Sigma.</p>
  <p><span class="skills-label">Sistemas, Redes &amp; Remoto:</span> Windows 10/11, Windows Server, Linux (Ubuntu, Debian, Kali), VPN (OpenVPN), AnyDesk, TeamViewer, VNC, RDP, TCP/IP, DNS, DHCP, Scripts Bash/PowerShell.</p>
  <p><span class="skills-label">ERP &amp; Bancos de Dados:</span> TOTVS Protheus, Bling, Oracle PL/SQL (Triggers, Procedures, Diagn&oacute;stico e Otimiza&ccedil;&atilde;o &ndash; 96h Alura), MySQL, PostgreSQL, Concilia&ccedil;&atilde;o Cont&aacute;bil e Estoque.</p>
  <p><span class="skills-label">Diagn&oacute;stico &amp; Automa&ccedil;&atilde;o:</span> Postman, Swagger/OpenAPI, REST APIs, Python, PHP, JavaScript/TypeScript, Git/GitHub, Docker (b&aacute;sico), Power BI Avan&ccedil;ado (DAX &ndash; 32h SENAI).</p>
  <p><span class="skills-label">Idiomas:</span> Portugu&ecirc;s (Nativo) &bull; Ingl&ecirc;s (B2 &ndash; Intermedi&aacute;rio Avan&ccedil;ado) &bull; Alem&atilde;o (A1 &ndash; B&aacute;sico).</p>
</div>

<div class="section-title">EXPERI&Ecirc;NCIA PROFISSIONAL</div>

<div class="job">
  <div class="job-row">
    <div class="job-header">Estagi&aacute;rio de T.I. / Suporte &amp; Sistemas | Nova Smar S/A &ndash; Sert&atilde;ozinho, SP</div>
    <div class="job-period">12/2024 &ndash; 12/2026 (2 anos)</div>
  </div>
  <ul>
    <li>Prestou suporte t&eacute;cnico presencial e remoto a colaboradores de m&uacute;ltiplos departamentos, conduzindo triagem, diagn&oacute;stico e resolu&ccedil;&atilde;o de incidentes de hardware, software, rede e acessos com alto &iacute;ndice de resolu&ccedil;&atilde;o no primeiro contato.</li>
    <li>Elaborou manuais t&eacute;cnicos, procedimentos operacionais padr&atilde;o (POP) e ministrou treinamentos pr&aacute;ticos de ferramentas corporativas para usu&aacute;rios finais.</li>
    <li>Sustentou e evoluiu dashboard financeiro em intranet (PHP, JS, Oracle PL/SQL) integrado ao ERP <strong>TOTVS Protheus</strong>, substituindo controles manuais por relat&oacute;rios audit&aacute;veis.</li>
    <li>Implementou triggers e procedures PL/SQL (Oracle DB e MySQL) para automatizar rotinas de valida&ccedil;&atilde;o, prevenindo inconsist&ecirc;ncias de base e reduzindo chamados recorrentes.</li>
    <li>Criou relat&oacute;rios de contabilidade e estoque que viabilizaram a conclus&atilde;o do <strong>invent&aacute;rio f&iacute;sico corporativo em tempo recorde em 2025</strong>.</li>
  </ul>
</div>

<div class="job">
  <div class="job-row">
    <div class="job-header">Assistente de E-commerce &amp; Opera&ccedil;&otilde;es | Limiar Games Store &ndash; Sert&atilde;ozinho, SP</div>
    <div class="job-period">09/2024 &ndash; 11/2024</div>
  </div>
  <ul>
    <li>Atendimento presencial e digital (d&uacute;vidas, trocas e p&oacute;s-venda), confer&ecirc;ncia de pedidos e integra&ccedil;&atilde;o de sistemas de expedi&ccedil;&atilde;o e estoque com marketplaces.</li>
  </ul>
</div>

<div class="job">
  <div class="job-row">
    <div class="job-header">Aut&ocirc;nomo em E-commerce &amp; Atendimento | Canivete da Ro&ccedil;a &ndash; Sert&atilde;ozinho, SP</div>
    <div class="job-period">09/2019 &ndash; 08/2024 (5 anos)</div>
  </div>
  <ul>
    <li>Liderou atendimento ao cliente, suporte p&oacute;s-venda e resolu&ccedil;&atilde;o de chamados em marketplaces por 5 anos, conquistando o selo <strong>Mercadol&iacute;der em menos de 1 ano</strong> com m&aacute;xima reputa&ccedil;&atilde;o.</li>
  </ul>
</div>

<div class="section-title">PROJETO EM PRODU&Ccedil;&Atilde;O (TRABALHO EM EQUIPE)</div>
<div class="job">
  <div class="job-row">
    <div class="job-header">Novo Clube &ndash; Novo Shopping (PWA) | ES6+ &middot; Service Worker &middot; WebRTC &middot; Vercel</div>
    <div class="job-period">Co-desenvolvido em equipe</div>
  </div>
  <ul>
    <li>PWA de fidelidade desenvolvido em conjunto com <strong>Gabriel Selin (github.com/gselin)</strong> para TCC de Publicidade (publicado na Vercel), projetado para alta estabilidade em celulares, tablets/totens e desktop com suporte offline.</li>
  </ul>
</div>

<div class="section-title">FORMA&Ccedil;&Atilde;O ACAD&Ecirc;MICA &amp; CERTIFICA&Ccedil;&Otilde;ES (+400H)</div>
<div class="job">
  <div class="job-row">
    <div class="job-header">Bacharelado em Ci&ecirc;ncia de Dados | UNIVESP &ndash; Universidade Virtual do Estado de S&atilde;o Paulo</div>
    <div class="job-period">07/2024 &ndash; Prev. 06/2027</div>
  </div>
</div>
<div class="two-col">
  <div>
    <ul>
      <li><strong>Consultas &amp; Admin Oracle Database</strong> (96h) &ndash; Alura, 2025</li>
      <li><strong>Power BI Avan&ccedil;ado</strong> (32h) &ndash; SENAI, 2025</li>
      <li><strong>QA: Plano de Testes e Gest&atilde;o de Bugs</strong> (8h) &ndash; Alura, 2025</li>
    </ul>
  </div>
  <div>
    <ul>
      <li><strong>White Belt Six Sigma</strong> &ndash; RL &amp; Associados / UNIVESP, 2026</li>
      <li><strong>Git, CI/CD, Swagger &amp; Equipes &Aacute;geis</strong> (32h) &ndash; Alura, 2025</li>
      <li><strong>PHP Web, Front-end &amp; IA Produtividade</strong> (120h) &ndash; Alura, 2025</li>
    </ul>
  </div>
</div>

</body>
</html>"""


def find_browser_cmd():
    import shutil
    for path in [
        r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe',
        r'C:\Program Files\Microsoft\Edge\Application\msedge.exe',
        r'C:\Program Files\Google\Chrome\Application\chrome.exe',
        r'C:\Program Files (x86)\Google\Chrome\Application\chrome.exe',
    ]:
        if os.path.exists(path):
            return [path]
    if shutil.which('flatpak'):
        if subprocess.run(['flatpak', 'info', 'com.brave.Browser'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL).returncode == 0:
            return ['flatpak', 'run', '--filesystem=host', 'com.brave.Browser']
    for b in ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge', 'brave-browser']:
        if shutil.which(b):
            return [b]
    raise RuntimeError('Nenhum navegador Chromium compatível para renderização PDF foi encontrado.')


def render_pdf(html_content, output_pdf):
    temp_html = output_pdf.replace('.pdf', '_temp.html')
    with open(temp_html, 'w', encoding='utf-8') as f:
        f.write(html_content)

    if os.path.exists(output_pdf):
        os.remove(output_pdf)

    browser_cmd = find_browser_cmd()
    file_url = 'file:///' + os.path.abspath(temp_html).replace('\\', '/')
    cmd = browser_cmd + [
        '--headless=new',
        '--disable-gpu',
        '--no-pdf-header-footer',
        f'--print-to-pdf={output_pdf}',
        file_url,
    ]
    subprocess.run(cmd, check=True)

    import time
    for _ in range(20):
        if os.path.exists(output_pdf) and os.path.getsize(output_pdf) > 1000:
            break
        time.sleep(0.3)

    if os.path.exists(temp_html):
        os.remove(temp_html)

    doc = fitz.open(output_pdf) if fitz else None
    pages = len(doc) if doc else 1
    print(f"Generated '{os.path.basename(output_pdf)}': {pages} page(s), {os.path.getsize(output_pdf)} bytes")
    if pages != 1:
        raise RuntimeError(f"Expected 1 page for {os.path.basename(output_pdf)}, got {pages} pages!")
    return doc


if __name__ == '__main__':
    from PIL import Image

    dev_pdf = os.path.join(BASE_DIR, 'CURRICULO - FELIPE GARDENGHI - DESENVOLVEDOR.pdf')
    dados_pdf = os.path.join(BASE_DIR, 'CURRICULO - FELIPE GARDENGHI - DADOS.pdf')
    suporte_pdf = os.path.join(BASE_DIR, 'CURRICULO - FELIPE GARDENGHI - SUPORTE TÉCNICO.pdf')

    doc_dev = render_pdf(generate_dev_html(), dev_pdf)
    doc_dados = render_pdf(generate_dados_html(), dados_pdf)
    doc_suporte = render_pdf(generate_suporte_html(), suporte_pdf)

    resume_pub = os.path.join(BASE_DIR, 'public', 'resume')
    os.makedirs(resume_pub, exist_ok=True)

    def export_preview_page(doc, root_prefix, pub_prefix):
        if not doc:
            return
        pix = doc[0].get_pixmap(dpi=160)
        png_root = os.path.join(BASE_DIR, f'{root_prefix}-1.png')
        png_pub = os.path.join(resume_pub, f'{pub_prefix}-1.png')
        webp_pub = os.path.join(resume_pub, f'{pub_prefix}-1.webp')
        pix.save(png_root)
        pix.save(png_pub)
        with Image.open(png_pub) as im:
            im.convert('RGB').save(webp_pub, format='WEBP', quality=90, method=6)

    export_preview_page(doc_dev, 'new_dev_page', 'page')
    export_preview_page(doc_dados, 'new_dados_page', 'dados-page')
    export_preview_page(doc_suporte, 'new_suporte_page', 'suporte-page')

    # Synchronize all developer CV copies in the repository
    dev_bytes = open(dev_pdf, 'rb').read()
    for dest in [
        os.path.join(BASE_DIR, 'felipe-gardenghi-cv.pdf'),
        os.path.join(BASE_DIR, 'public', 'felipe-gardenghi-cv.pdf'),
        os.path.join(resume_pub, 'felipe-gardenghi-cv.pdf'),
        os.path.join(BASE_DIR, 'resume', 'felipe-gardenghi-cv.pdf'),
    ]:
        os.makedirs(os.path.dirname(dest), exist_ok=True)
        with open(dest, 'wb') as f:
            f.write(dev_bytes)
        print(f"Synced -> {dest}")

    for src_pdf, target_name in [
        (dados_pdf, 'felipe-gardenghi-dados.pdf'),
        (suporte_pdf, 'felipe-gardenghi-suporte.pdf'),
    ]:
        dest = os.path.join(resume_pub, target_name)
        with open(dest, 'wb') as f:
            f.write(open(src_pdf, 'rb').read())
        print(f"Synced -> {dest}")
