"""
Multi-Profile, 4-Language 1-Page ATS Resume Generator
Generates 12 verified 1-page A4 PDFs (dev, dados, suporte x pt, en, es, de)
plus crisp WebP/PNG preview images for the portfolio CV viewer modal.
"""
import html
import os
import shutil
import subprocess
import time

try:
    import pymupdf as fitz
except ImportError:
    try:
        import fitz
    except ImportError:
        fitz = None

from PIL import Image

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

CSS_STYLES = """
  @page {
    size: A4;
    margin: 10.5mm 12.5mm 10.5mm 12.5mm;
  }
  * {
    box-sizing: border-box;
  }
  body {
    font-family: Arial, Helvetica, sans-serif;
    color: #111111;
    font-size: 8.35pt;
    line-height: 1.26;
    margin: 0;
    padding: 0;
  }
  .header {
    text-align: center;
    margin-bottom: 5.5pt;
  }
  .name {
    font-size: 16.8pt;
    font-weight: bold;
    text-transform: uppercase;
    letter-spacing: 0.6pt;
    margin-bottom: 2pt;
    color: #000000;
  }
  .role {
    font-size: 8.8pt;
    font-weight: bold;
    text-transform: uppercase;
    letter-spacing: 0.15pt;
    margin-bottom: 2.5pt;
    color: #222222;
  }
  .contact-info {
    font-size: 8.1pt;
    color: #333333;
    line-height: 1.3;
  }
  .contact-info a {
    color: #1155cc;
    text-decoration: underline;
  }
  .section-title {
    font-size: 9.1pt;
    font-weight: bold;
    text-transform: uppercase;
    letter-spacing: 0.25pt;
    margin-top: 6.5pt;
    margin-bottom: 2.5pt;
    color: #000000;
    border-bottom: 1px solid #222222;
    padding-bottom: 1.2pt;
  }
  p {
    margin: 0 0 2.5pt 0;
    text-align: left;
  }
  .skills-list p {
    margin: 0 0 1.8pt 0;
    text-align: left;
  }
  .skills-label {
    font-weight: bold;
    color: #000000;
  }
  .job {
    margin-bottom: 4pt;
  }
  .job-row {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 8pt;
    margin-bottom: 1.2pt;
  }
  .job-header {
    font-weight: bold;
    font-size: 8.5pt;
    color: #000000;
  }
  .job-period {
    font-weight: bold;
    font-size: 7.95pt;
    color: #333333;
    white-space: nowrap;
  }
  ul {
    margin: 0 0 2.5pt 0;
    padding-left: 12pt;
  }
  li {
    margin-bottom: 1.5pt;
    text-align: left;
  }
  .two-col {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8pt;
    font-size: 7.95pt;
  }
"""

LANG_HTML_CODE = {
    'pt': 'pt-BR',
    'en': 'en-US',
    'es': 'es-ES',
    'de': 'de-DE',
}

LOCATION_BY_LANG = {
    'pt': 'Sertãozinho, SP — Brasil',
    'en': 'Sertãozinho, SP — Brazil',
    'es': 'Sertãozinho, SP — Brasil',
    'de': 'Sertãozinho, SP — Brasilien',
}

SECTION_LABELS = {
    'pt': {
        'summary': 'RESUMO PROFISSIONAL',
        'skills': 'HABILIDADES TÉCNICAS',
        'experience': 'EXPERIÊNCIA PROFISSIONAL',
        'projects_dev': 'PROJETOS EM DESTAQUE (PRODUÇÃO & GITHUB)',
        'projects_dados': 'PROJETOS DE DADOS, BI & MACHINE LEARNING (PRODUÇÃO & GITHUB)',
        'projects_suporte': 'PROJETO EM PRODUÇÃO (TRABALHO EM EQUIPE)',
        'edu_certs': 'FORMAÇÃO ACADÊMICA & CERTIFICAÇÕES (+400H)',
    },
    'en': {
        'summary': 'PROFESSIONAL SUMMARY',
        'skills': 'TECHNICAL SKILLS',
        'experience': 'PROFESSIONAL EXPERIENCE',
        'projects_dev': 'FEATURED PROJECTS (PRODUCTION & GITHUB)',
        'projects_dados': 'DATA, BI & MACHINE LEARNING PROJECTS (PRODUCTION & GITHUB)',
        'projects_suporte': 'PRODUCTION TEAM PROJECT',
        'edu_certs': 'EDUCATION & CERTIFICATIONS (400+ HOURS)',
    },
    'es': {
        'summary': 'RESUMEN PROFESIONAL',
        'skills': 'HABILIDADES TÉCNICAS',
        'experience': 'EXPERIENCIA PROFESIONAL',
        'projects_dev': 'PROYECTOS DESTACADOS (PRODUCCIÓN Y GITHUB)',
        'projects_dados': 'PROYECTOS DE DATOS, BI Y MACHINE LEARNING (PRODUCCIÓN Y GITHUB)',
        'projects_suporte': 'PROYECTO EN PRODUCCIÓN (TRABAJO EN EQUIPO)',
        'edu_certs': 'FORMACIÓN ACADÉMICA Y CERTIFICACIONES (+400H)',
    },
    'de': {
        'summary': 'KURZPROFIL',
        'skills': 'TECHNISCHE KOMPETENZEN',
        'experience': 'BERUFSERFAHRUNG',
        'projects_dev': 'AUSGEWÄHLTE PROJEKTE (PRODUKTION & GITHUB)',
        'projects_dados': 'DATEN-, BI- & MACHINE-LEARNING-PROJEKTE (PRODUKTION & GITHUB)',
        'projects_suporte': 'PRODUKTIVPROJEKT (TEAMARBEIT)',
        'edu_certs': 'STUDIUM & ZERTIFIZIERUNGEN (400+ STD.)',
    },
}

CV_DATA = {
    'dev': {
        'pt': {
            'title': 'CURRICULO - FELIPE GARDENGHI - DESENVOLVEDOR',
            'role': 'DESENVOLVEDOR BACKEND / FULL-STACK | C# .NET 8, JAVA 21, ORACLE PL/SQL, REACT & ANGULAR',
            'summary': (
                'Desenvolvedor com <strong>3+ anos de experiência e atuação corporativa</strong> (incluindo 2 anos na multinacional '
                '<strong>Nova Smar S/A</strong>) e graduando em <strong>Ciência de Dados (UNIVESP)</strong>. Atua na engenharia de '
                'microsserviços em <strong>C# / .NET 8</strong> (Clean Architecture, CQRS, EF Core, Dapper) e <strong>Java 21 / Spring Boot 3</strong> '
                '(Arquitetura Hexagonal, Virtual Threads, Outbox ACID, RabbitMQ, Redis Lua), bancos corporativos (<strong>Oracle PL/SQL, TOTVS Protheus</strong>) '
                'e frontends modernos (<strong>React 19, Next.js 16, Angular 19, TypeScript</strong>) com <strong>230+ testes automatizados</strong> e CI/CD.'
            ),
            'skills': [
                ('Backend & Arquitetura:', 'C# 12 / .NET 8 (ASP.NET Core, EF Core, Dapper), Java 21 / Spring Boot 3, Python 3.11 (FastAPI), PHP (OCI8), Clean/Hexagonal Architecture, DDD, CQRS, REST APIs, RabbitMQ, Redis Lua.'),
                ('Frontend & Web:', 'TypeScript, React 19, Next.js 16, Angular 19 (Signals & Web Workers), JavaScript ES6+, HTML5, CSS3, Tailwind CSS v4, PWA (Service Workers & WebRTC).'),
                ('Dados, Cloud & Qualidade:', 'Oracle Database (PL/SQL, Triggers, Procedures), TOTVS Protheus, PostgreSQL, MySQL, Docker, Terraform (AWS), GitHub Actions (CI/CD), xUnit, JUnit 5, Vitest, Playwright E2E, Testcontainers.'),
                ('Idiomas:', 'Português (Nativo) • Inglês (B2 – Intermediário Avançado) • Alemão (A1 – Básico).'),
            ],
            'jobs': [
                (
                    'Desenvolvedor de Software (Estágio) | Nova Smar S/A – Sertãozinho, SP',
                    '12/2024 – 12/2026 (2 anos)',
                    [
                        'Desenvolveu e implantou em produção dashboard financeiro em intranet (PHP OCI8 parametrizado, JS, Oracle PL/SQL) integrado ao ERP <strong>TOTVS Protheus</strong>, eliminando planilhas manuais e reduzindo em <strong>~70% o tempo de consolidação gerencial</strong> da controladoria.',
                        'Implementou triggers, procedures e consultas otimizadas em Oracle 12c e MySQL, automatizando rotinas transacionais e economizando <strong>~6h/semana</strong> de retrabalho operacional com integridade garantida.',
                        'Criou relatórios contábeis e de conciliação de estoque decisivos para concluir o <strong>inventário corporativo de 2025 em tempo recorde</strong>, além de atuar em sustentação N2 e documentação técnica.',
                    ],
                ),
                (
                    'Operação Digital & E-commerce | Canivete da Roça (Próprio) & Limiar Games Store',
                    '09/2019 – 11/2024 (5 anos)',
                    [
                        'Gerenciou operação própria de e-commerce em múltiplos marketplaces por 5 anos, conquistando selo <strong>MercadoLíder em &lt;12 meses</strong> com <strong>&gt;98% de reputação positiva</strong> e foco em conversão, estoque e integrações.',
                    ],
                ),
            ],
            'projects': [
                (
                    'Ecossistema FinRisk: Fraud API (Java 21), Order API (.NET 8) & Cockpit (Angular 19)',
                    '19 ADRs • 98+ Testes',
                    [
                        '<strong>Fraud Detection API (Java 21):</strong> Arquitetura Hexagonal, Virtual Threads, 7 regras antifraude em tempo real (<strong>&lt;10ms p99</strong>, Haversine, Z-Score), Redis Lua + Resilience4j, Outbox ACID, RabbitMQ e 46+ testes (Testcontainers/JaCoCo).',
                        '<strong>Order Processing API (.NET 8) &amp; FinRisk Hub (Angular 19):</strong> Clean Architecture, CQRS híbrido (EF Core + Dapper), Channels assíncronos (28 testes xUnit) e cockpit com Signals, Monte Carlo Web Worker (60 FPS), 24 testes Vitest e Docker Nginx (~28MB).',
                    ],
                ),
                (
                    'AgroFinance RWA Dashboard | Next.js 16 · React 19 · TypeScript · TradingView',
                    '9 ADRs • 138 Testes',
                    [
                        'Plataforma de custódia de ativos (RWA/CPR) com aritmética exata (Decimal.js), simulação Monte Carlo em Web Worker a <strong>60 FPS</strong> e cobertura de <strong>130 testes Vitest + 8 suítes E2E Playwright (100% passing)</strong>.',
                    ],
                ),
                (
                    'Novo Clube – Novo Shopping (PWA) | ES6+ Vanilla JS · Service Worker · WebRTC · Vercel',
                    'Co-desenvolvido em equipe',
                    [
                        'PWA de fidelidade gamificado desenvolvido em conjunto com <strong>Gabriel Selin (github.com/GSelin7)</strong> para TCC de Publicidade e Propaganda da UNAERP (estudo de caso: Novo Shopping Ribeirão Preto), em produção na Vercel: arquitetura zero-dependency, 5 fluxos multi-tela, câmera WebRTC e modo offline.',
                    ],
                ),
                (
                    'Imóveis Pricing ML | Python 3.11 · LightGBM · SHAP · Streamlit',
                    'R² = 0,835 • +1.100 registros',
                    [
                        'Pipeline end-to-end de ML com web scraping de <strong>+1.100 anúncios reais</strong>, engenharia de atributos espaciais, modelo LightGBM (R² = 0,835) e explicabilidade em Reais via SHAP.',
                    ],
                ),
            ],
            'edu': ('Bacharelado em Ciência de Dados | UNIVESP – Universidade Virtual do Estado de São Paulo', '07/2024 – Prev. 06/2027'),
            'certs_left': [
                '<strong>Oracle Database &amp; Admin SQL</strong> (96h) – Alura, 2025',
                '<strong>React, Front-end &amp; UI Design</strong> (141h) – Alura, 2025',
                '<strong>PHP Web &amp; Laravel APIs</strong> (60h) – Alura, 2025',
            ],
            'certs_right': [
                '<strong>Power BI Avançado</strong> (32h) – SENAI, 2025',
                '<strong>Git, CI/CD, Microsserviços &amp; QA</strong> (30h) – Alura, 2025',
                '<strong>White Belt Six Sigma</strong> – RL / UNIVESP, 2026',
            ],
        },
        'en': {
            'title': 'RESUME - FELIPE GARDENGHI - SOFTWARE DEVELOPER',
            'role': 'BACKEND / FULL-STACK DEVELOPER | C# .NET 8, JAVA 21, ORACLE PL/SQL, REACT & ANGULAR',
            'summary': (
                'Software Developer with <strong>3+ years of hands-on and corporate experience</strong> (including 2 years at multinational '
                '<strong>Nova Smar S/A</strong>) and B.Sc. candidate in <strong>Data Science (UNIVESP)</strong>. Specialized in '
                'distributed microservices with <strong>C# / .NET 8</strong> (Clean Architecture, CQRS, EF Core, Dapper) and <strong>Java 21 / Spring Boot 3</strong> '
                '(Hexagonal Architecture, Virtual Threads, ACID Outbox, RabbitMQ, Redis Lua), enterprise databases (<strong>Oracle PL/SQL, TOTVS Protheus</strong>), '
                'and reactive frontends (<strong>React 19, Next.js 16, Angular 19, TypeScript</strong>) backed by <strong>230+ automated tests</strong> and CI/CD.'
            ),
            'skills': [
                ('Backend & Architecture:', 'C# 12 / .NET 8 (ASP.NET Core, EF Core, Dapper), Java 21 / Spring Boot 3, Python 3.11 (FastAPI), PHP (OCI8), Clean/Hexagonal Architecture, DDD, CQRS, REST APIs, RabbitMQ, Redis Lua.'),
                ('Frontend & Web:', 'TypeScript, React 19, Next.js 16, Angular 19 (Signals & Web Workers), ES6+ JavaScript, HTML5, CSS3, Tailwind CSS v4, PWA (Service Workers & WebRTC).'),
                ('Data, Cloud & Quality:', 'Oracle Database (PL/SQL, Triggers, Procedures), TOTVS Protheus ERP, PostgreSQL, MySQL, Docker, Terraform (AWS), GitHub Actions (CI/CD), xUnit, JUnit 5, Vitest, Playwright E2E, Testcontainers.'),
                ('Languages:', 'Portuguese (Native) • English (B2 – Upper Intermediate) • German (A1 – Basic).'),
            ],
            'jobs': [
                (
                    'Software Developer (Intern) | Nova Smar S/A – Sertãozinho, SP, Brazil',
                    '12/2024 – 12/2026 (2 years)',
                    [
                        'Built and shipped a production intranet financial dashboard (parameterized PHP OCI8, JS, Oracle PL/SQL) integrated with <strong>TOTVS Protheus ERP</strong>, replacing manual spreadsheets and cutting executive reporting consolidation time by <strong>~70%</strong>.',
                        'Authored PL/SQL triggers, stored procedures, and tuned Oracle 12c/MySQL queries, automating transactional routines and saving <strong>~6 hours/week</strong> in manual operational rework.',
                        'Engineered accounting and inventory reconciliation reports pivotal to completing the <strong>2025 annual corporate inventory in record time</strong>, alongside L2 troubleshooting and technical documentation.',
                    ],
                ),
                (
                    'Digital Operations & E-commerce | Canivete da Roça (Founder) & Limiar Games Store',
                    '09/2019 – 11/2024 (5 years)',
                    [
                        'Operated a multi-marketplace e-commerce business for 5 years, achieving <strong>MercadoLíder status in &lt;12 months</strong> with <strong>&gt;98% positive reputation</strong> and strong product, inventory, and conversion intuition.',
                    ],
                ),
            ],
            'projects': [
                (
                    'FinRisk Ecosystem: Fraud API (Java 21), Order API (.NET 8) & Hub (Angular 19)',
                    '19 ADRs • 98+ Tests',
                    [
                        '<strong>Fraud Detection API (Java 21):</strong> Hexagonal Architecture, Virtual Threads, 7 real-time fraud rules (<strong>&lt;10ms p99</strong>, Haversine, Z-Score), atomic Redis Lua + Resilience4j, ACID Outbox, RabbitMQ, and 46+ tests (Testcontainers/JaCoCo).',
                        '<strong>Order Processing API (.NET 8) &amp; FinRisk Hub (Angular 19):</strong> Clean Architecture, hybrid CQRS (EF Core + Dapper), async Channels (28 xUnit tests), Angular Signals cockpit with 60 FPS Monte Carlo Web Worker, 24 Vitest tests, and ~28MB Docker Nginx image.',
                    ],
                ),
                (
                    'AgroFinance RWA Dashboard | Next.js 16 · React 19 · TypeScript · TradingView',
                    '9 ADRs • 138 Tests',
                    [
                        'Real World Assets (RWA) custody platform using exact financial arithmetic (Decimal.js), <strong>60 FPS</strong> Web Worker Monte Carlo simulation, and <strong>130 Vitest unit + 8 Playwright E2E suites (100% passing)</strong>.',
                    ],
                ),
                (
                    'Novo Clube – Novo Shopping (PWA) | ES6+ Vanilla JS · Service Worker · WebRTC · Vercel',
                    'Team co-development',
                    [
                        'Gamified loyalty PWA co-developed with <strong>Gabriel Selin (github.com/GSelin7)</strong> for a UNAERP Advertising capstone project (case study: Novo Shopping Ribeirão Preto), live on Vercel: zero-dependency ES6+, 5 responsive flows, WebRTC receipt camera, and offline caching.',
                    ],
                ),
                (
                    'Imóveis Pricing ML | Python 3.11 · LightGBM · SHAP · Streamlit',
                    'R² = 0.835 • 1,100+ listings',
                    [
                        'End-to-end ML pipeline scraping <strong>1,100+ real estate listings</strong>, spatial feature engineering, LightGBM modeling (R² = 0.835), and SHAP monetary explainability.',
                    ],
                ),
            ],
            'edu': ('B.Sc. in Data Science | UNIVESP – São Paulo State Virtual University', '07/2024 – Exp. 06/2027'),
            'certs_left': [
                '<strong>Oracle Database &amp; SQL Admin</strong> (96h) – Alura, 2025',
                '<strong>React, Front-end &amp; UI Design</strong> (141h) – Alura, 2025',
                '<strong>PHP Web &amp; Laravel APIs</strong> (60h) – Alura, 2025',
            ],
            'certs_right': [
                '<strong>Advanced Power BI</strong> (32h) – SENAI, 2025',
                '<strong>Git, CI/CD, Microservices &amp; QA</strong> (30h) – Alura, 2025',
                '<strong>White Belt Six Sigma</strong> – RL / UNIVESP, 2026',
            ],
        },
        'es': {
            'title': 'CV - FELIPE GARDENGHI - DESARROLLADOR',
            'role': 'DESARROLLADOR BACKEND / FULL-STACK | C# .NET 8, JAVA 21, ORACLE PL/SQL, REACT Y ANGULAR',
            'summary': (
                'Desarrollador con <strong>3+ años de experiencia y trayectoria corporativa</strong> (incluyendo 2 años en la multinacional '
                '<strong>Nova Smar S/A</strong>) y estudiante de <strong>Ciencia de Datos (UNIVESP)</strong>. Experiencia en microservicios '
                'con <strong>C# / .NET 8</strong> (Clean Architecture, CQRS, EF Core, Dapper) y <strong>Java 21 / Spring Boot 3</strong> '
                '(Arquitectura Hexagonal, Virtual Threads, Outbox ACID, RabbitMQ, Redis Lua), bases corporativas (<strong>Oracle PL/SQL, TOTVS Protheus</strong>) '
                'y frontends modernos (<strong>React 19, Next.js 16, Angular 19, TypeScript</strong>) con <strong>230+ pruebas automatizadas</strong> y CI/CD.'
            ),
            'skills': [
                ('Backend y Arquitectura:', 'C# 12 / .NET 8 (ASP.NET Core, EF Core, Dapper), Java 21 / Spring Boot 3, Python 3.11 (FastAPI), PHP (OCI8), Clean/Hexagonal Architecture, DDD, CQRS, APIs REST, RabbitMQ, Redis Lua.'),
                ('Frontend y Web:', 'TypeScript, React 19, Next.js 16, Angular 19 (Signals y Web Workers), JavaScript ES6+, HTML5, CSS3, Tailwind CSS v4, PWA (Service Workers y WebRTC).'),
                ('Datos, Cloud y Calidad:', 'Oracle Database (PL/SQL, Triggers, Procedures), TOTVS Protheus, PostgreSQL, MySQL, Docker, Terraform (AWS), GitHub Actions (CI/CD), xUnit, JUnit 5, Vitest, Playwright E2E, Testcontainers.'),
                ('Idiomas:', 'Portugués (Nativo) • Inglés (B2 – Intermedio Alto) • Alemán (A1 – Básico).'),
            ],
            'jobs': [
                (
                    'Desarrollador de Software (Prácticas) | Nova Smar S/A – Sertãozinho, SP, Brasil',
                    '12/2024 – 12/2026 (2 años)',
                    [
                        'Desarrolló e implantó en producción dashboard financiero en intranet (PHP OCI8 parametrizado, JS, Oracle PL/SQL) integrado al ERP <strong>TOTVS Protheus</strong>, eliminando hojas manuales y reduciendo en <strong>~70% el tiempo de consolidación gerencial</strong>.',
                        'Implementó triggers, procedures y consultas optimizadas en Oracle 12c y MySQL, automatizando rutinas transaccionales y ahorrando <strong>~6h/semana</strong> de retrabajo operativo.',
                        'Creó reportes contables y de conciliación de inventario clave para completar el <strong>inventario corporativo de 2025 en tiempo récord</strong>, además de soporte N2 y documentación técnica.',
                    ],
                ),
                (
                    'Operación Digital y E-commerce | Canivete da Roça (Propio) y Limiar Games Store',
                    '09/2019 – 11/2024 (5 años)',
                    [
                        'Gestionó operación propia de e-commerce en múltiples marketplaces durante 5 años, logrando estatus <strong>MercadoLíder en &lt;12 meses</strong> con <strong>&gt;98% de reputación positiva</strong> y fuerte visión de negocio.',
                    ],
                ),
            ],
            'projects': [
                (
                    'Ecosistema FinRisk: Fraud API (Java 21), Order API (.NET 8) y Hub (Angular 19)',
                    '19 ADRs • 98+ Pruebas',
                    [
                        '<strong>Fraud Detection API (Java 21):</strong> Arquitectura Hexagonal, Virtual Threads, 7 reglas antifraude en tiempo real (<strong>&lt;10ms p99</strong>, Haversine, Z-Score), Redis Lua + Resilience4j, Outbox ACID, RabbitMQ y 46+ pruebas (Testcontainers).',
                        '<strong>Order Processing API (.NET 8) y FinRisk Hub (Angular 19):</strong> Clean Architecture, CQRS híbrido (EF Core + Dapper), Channels asíncronos (28 pruebas xUnit), cockpit con Signals, Monte Carlo Web Worker (60 FPS), 24 pruebas Vitest y Docker Nginx (~28MB).',
                    ],
                ),
                (
                    'AgroFinance RWA Dashboard | Next.js 16 · React 19 · TypeScript · TradingView',
                    '9 ADRs • 138 Pruebas',
                    [
                        'Plataforma de custodia de activos (RWA) con aritmética exacta (Decimal.js), simulación Monte Carlo a <strong>60 FPS</strong> y cobertura de <strong>130 pruebas Vitest + 8 suites E2E Playwright (100% passing)</strong>.',
                    ],
                ),
                (
                    'Novo Clube – Novo Shopping (PWA) | ES6+ Vanilla JS · Service Worker · WebRTC · Vercel',
                    'Co-desarrollado en equipo',
                    [
                        'PWA de fidelización gamificado desarrollado en conjunto con <strong>Gabriel Selin (github.com/GSelin7)</strong> para proyecto de grado de Publicidad y Propaganda de la UNAERP (caso de estudio: Novo Shopping Ribeirão Preto), en producción en Vercel: 5 flujos, cámara WebRTC y soporte offline.',
                    ],
                ),
                (
                    'Imóveis Pricing ML | Python 3.11 · LightGBM · SHAP · Streamlit',
                    'R² = 0,835 • +1.100 registros',
                    [
                        'Pipeline end-to-end de ML con scraping de <strong>+1.100 anuncios reales</strong>, ingeniería de atributos espaciales, LightGBM (R² = 0,835) y explicabilidad monetaria con SHAP.',
                    ],
                ),
            ],
            'edu': ('Grado en Ciencia de Datos | UNIVESP – Universidad Virtual del Estado de São Paulo', '07/2024 – Prev. 06/2027'),
            'certs_left': [
                '<strong>Oracle Database y Admin SQL</strong> (96h) – Alura, 2025',
                '<strong>React, Front-end y UI Design</strong> (141h) – Alura, 2025',
                '<strong>PHP Web y Laravel APIs</strong> (60h) – Alura, 2025',
            ],
            'certs_right': [
                '<strong>Power BI Avanzado</strong> (32h) – SENAI, 2025',
                '<strong>Git, CI/CD, Microservicios y QA</strong> (30h) – Alura, 2025',
                '<strong>White Belt Six Sigma</strong> – RL / UNIVESP, 2026',
            ],
        },
        'de': {
            'title': 'LEBENSLAUF - FELIPE GARDENGHI - SOFTWAREENTWICKLER',
            'role': 'BACKEND / FULL-STACK-ENTWICKLER | C# .NET 8, JAVA 21, ORACLE PL/SQL, REACT & ANGULAR',
            'summary': (
                'Softwareentwickler mit <strong>3+ Jahren Praxis- und Unternehmenserfahrung</strong> (davon 2 Jahre bei <strong>Nova Smar S/A</strong>) '
                'und B.Sc.-Student in <strong>Data Science (UNIVESP)</strong>. Fokus auf verteilte Microservices in <strong>C# / .NET 8</strong> '
                '(Clean Architecture, CQRS, EF Core, Dapper) und <strong>Java 21 / Spring Boot 3</strong> (Hexagonale Architektur, Virtual Threads, '
                'ACID Outbox, RabbitMQ, Redis Lua), Unternehmensdatenbanken (<strong>Oracle PL/SQL, TOTVS Protheus</strong>) sowie moderne Frontends '
                '(<strong>React 19, Next.js 16, Angular 19, TypeScript</strong>) mit <strong>230+ automatisierten Tests</strong> und CI/CD.'
            ),
            'skills': [
                ('Backend & Architektur:', 'C# 12 / .NET 8 (ASP.NET Core, EF Core, Dapper), Java 21 / Spring Boot 3, Python 3.11 (FastAPI), PHP (OCI8), Clean/Hexagonal Architecture, DDD, CQRS, REST-APIs, RabbitMQ, Redis Lua.'),
                ('Frontend & Web:', 'TypeScript, React 19, Next.js 16, Angular 19 (Signals & Web Workers), ES6+ JavaScript, HTML5, CSS3, Tailwind CSS v4, PWA (Service Workers & WebRTC).'),
                ('Daten, Cloud & Qualität:', 'Oracle Database (PL/SQL, Trigger, Prozeduren), TOTVS Protheus ERP, PostgreSQL, MySQL, Docker, Terraform (AWS), GitHub Actions (CI/CD), xUnit, JUnit 5, Vitest, Playwright E2E, Testcontainers.'),
                ('Sprachen:', 'Portugiesisch (Muttersprache) • Englisch (B2 – Gehobene Mittelstufe) • Deutsch (A1 – Grundkenntnisse).'),
            ],
            'jobs': [
                (
                    'Softwareentwickler (Werkstudent/Praktikum) | Nova Smar S/A – Brasilien',
                    '12/2024 – 12/2026 (2 Jahre)',
                    [
                        'Entwickelte und produktiv setzte ein internes Finanz-Dashboard (parametrisiertes PHP OCI8, JS, Oracle PL/SQL) mit <strong>TOTVS Protheus ERP</strong>, löste manuelle Tabellen ab und verkürzte die Controlling-Konsolidierung um <strong>~70%</strong>.',
                        'Erstellte PL/SQL-Trigger, Prozeduren und optimierte Oracle-12c/MySQL-Abfragen zur Automatisierung transaktionaler Abläufe mit einer Einsparung von <strong>~6 Std./Woche</strong> manueller Nacharbeit.',
                        'Entwickelte Buchhaltungs- und Bestandsabgleich-Reports für den <strong>Rekordabschluss der Jahresinventur 2025</strong> sowie L2-Support und Dokumentation.',
                    ],
                ),
                (
                    'Digital Operations & E-Commerce | Canivete da Roça (Gründer) & Limiar Games Store',
                    '09/2019 – 11/2024 (5 Jahre)',
                    [
                        'Führte 5 Jahre ein eigenes Multi-Marketplace-E-Commerce-Geschäft, erreichte <strong>MercadoLíder-Status in &lt;12 Monaten</strong> bei <strong>&gt;98% positiver Bewertung</strong> und starkem Produkt- &amp; Prozessverständnis.',
                    ],
                ),
            ],
            'projects': [
                (
                    'FinRisk-Ökosystem: Fraud API (Java 21), Order API (.NET 8) & Hub (Angular 19)',
                    '19 ADRs • 98+ Tests',
                    [
                        '<strong>Fraud Detection API (Java 21):</strong> Hexagonale Architektur, Virtual Threads, 7 Echtzeit-Betrugsregeln (<strong>&lt;10ms p99</strong>, Haversine, Z-Score), Redis Lua + Resilience4j, ACID Outbox, RabbitMQ und 46+ Tests (Testcontainers).',
                        '<strong>Order Processing API (.NET 8) &amp; FinRisk Hub (Angular 19):</strong> Clean Architecture, hybrides CQRS (EF Core + Dapper), asynchrone Channels (28 xUnit-Tests), Signals-Cockpit mit 60-FPS-Monte-Carlo-Web-Worker, 24 Vitest-Tests und ~28MB Nginx-Docker-Image.',
                    ],
                ),
                (
                    'AgroFinance RWA Dashboard | Next.js 16 · React 19 · TypeScript · TradingView',
                    '9 ADRs • 138 Tests',
                    [
                        'RWA-Finanzplattform mit exakter Arithmetik (Decimal.js), <strong>60-FPS</strong>-Web-Worker-Simulation und <strong>130 Vitest-Unit- + 8 Playwright-E2E-Suites (100% grün)</strong>.',
                    ],
                ),
                (
                    'Novo Clube – Novo Shopping (PWA) | ES6+ Vanilla JS · Service Worker · WebRTC · Vercel',
                    'Team-Koentwicklung',
                    [
                        'Gamifizierte Loyalty-PWA gemeinsam entwickelt mit <strong>Gabriel Selin (github.com/GSelin7)</strong> für eine Werbe-Abschlussarbeit an der UNAERP (Fallstudie: Novo Shopping Ribeirão Preto), live auf Vercel: 5 Ansichten, WebRTC-Belegscan und Offline-Modus.',
                    ],
                ),
                (
                    'Imóveis Pricing ML | Python 3.11 · LightGBM · SHAP · Streamlit',
                    'R² = 0,835 • 1.100+ Datensätze',
                    [
                        'End-to-End-ML-Pipeline mit Web-Scraping von <strong>1.100+ Inseraten</strong>, räumlichem Feature Engineering, LightGBM (R² = 0,835) und SHAP-Erklärbarkeit.',
                    ],
                ),
            ],
            'edu': ('B.Sc. Data Science | UNIVESP – Staatliche Virtuelle Universität São Paulo', '07/2024 – vorauss. 06/2027'),
            'certs_left': [
                '<strong>Oracle Database &amp; SQL-Admin</strong> (96 Std.) – Alura, 2025',
                '<strong>React, Front-end &amp; UI Design</strong> (141 Std.) – Alura, 2025',
                '<strong>PHP Web &amp; Laravel APIs</strong> (60 Std.) – Alura, 2025',
            ],
            'certs_right': [
                '<strong>Power BI Fortgeschritten</strong> (32 Std.) – SENAI, 2025',
                '<strong>Git, CI/CD, Microservices &amp; QA</strong> (30 Std.) – Alura, 2025',
                '<strong>White Belt Six Sigma</strong> – RL / UNIVESP, 2026',
            ],
        },
    },
    'dados': {
        'pt': {
            'title': 'CURRICULO - FELIPE GARDENGHI - ANALISTA E CIENTISTA DE DADOS',
            'role': 'ANALISTA DE DADOS / CIENTISTA DE DADOS | PYTHON, SQL (ORACLE), POWER BI & MACHINE LEARNING',
            'summary': (
                'Graduando em <strong>Bacharelado em Ciência de Dados (UNIVESP)</strong> com <strong>2 anos de atuação corporativa</strong> '
                'em dados, SQL e sistemas analíticos na multinacional <strong>Nova Smar S/A</strong>. Experiência em modelagem e otimização '
                '<strong>Oracle PL/SQL</strong> integrada ao ERP <strong>TOTVS Protheus</strong>, dashboards executivos, pipelines de '
                '<strong>Machine Learning em Python</strong> (LightGBM R²=0,835, Scikit-Learn, SHAP / XAI), estatística aplicada (Z-Score, Monte Carlo) '
                'e <strong>Power BI Avançado (DAX)</strong>. Bagagem de 5 anos em gestão orientada a KPIs no e-commerce (MercadoLíder).'
            ),
            'skills': [
                ('Ciência de Dados & ML:', 'Python 3.11, Pandas, NumPy, Scikit-Learn, LightGBM, XGBoost, SHAP (Explainable AI), Feature Engineering, Validação Cruzada, Estatística (Z-Score, Simulação Monte Carlo), Web Scraping.'),
                ('SQL, Bancos & ETL:', 'Oracle Database 12c (PL/SQL, Triggers, Procedures, Views, Tuning – 96h Alura), PostgreSQL, MySQL, SQL Server, Redis, Integração ERP TOTVS Protheus, Saneamento e Conciliação de Dados.'),
                ('BI, Visualização & Engenharia:', 'Power BI Avançado (DAX, Power Query, Star Schema – 32h SENAI), Streamlit, Dashboards Web (TypeScript, React, PHP/JS), Git, Docker, CI/CD, APIs REST (FastAPI, .NET 8, Java 21), White Belt Six Sigma.'),
                ('Idiomas:', 'Português (Nativo) • Inglês (B2 – Intermediário Avançado) • Alemão (A1 – Básico).'),
            ],
            'jobs': [
                (
                    'Desenvolvedor de Software & Dados (Estágio) | Nova Smar S/A – Sertãozinho, SP',
                    '12/2024 – 12/2026 (2 anos)',
                    [
                        'Desenvolveu em produção dashboard analítico financeiro (Oracle PL/SQL, PHP OCI8, JS) integrado ao <strong>TOTVS Protheus</strong>, eliminando planilhas manuais e reduzindo em <strong>~70% o tempo de consolidação</strong> de indicadores de fluxo de caixa.',
                        'Construiu consultas SQL complexas, triggers e procedures PL/SQL (Oracle DB e MySQL) para saneamento de base e validações automáticas, reduzindo <strong>~6h/semana</strong> de retrabalho e inconsistências.',
                        'Criou relatórios analíticos de contabilidade e conciliação de estoque decisivos para concluir o <strong>inventário corporativo de 2025 em tempo recorde</strong>.',
                    ],
                ),
                (
                    'Análise Comercial & E-commerce | Canivete da Roça (Próprio) & Limiar Games Store',
                    '09/2019 – 11/2024 (5 anos)',
                    [
                        'Conduziu análise de margem, precificação, giro de estoque e ROAS em campanhas pagas por 5 anos, alcançando selo <strong>MercadoLíder em &lt;12 meses</strong> com <strong>&gt;98% de reputação positiva</strong>.',
                    ],
                ),
            ],
            'projects': [
                (
                    'Imóveis Pricing ML – Inteligência Imobiliária | Python 3.11 · LightGBM · SHAP · Streamlit',
                    'R² = 0,835 • +1.100 registros',
                    [
                        'Pipeline end-to-end: web scraping de <strong>+1.100 anúncios reais</strong>, limpeza, EDA, engenharia de atributos espaciais, validação cruzada com <strong>LightGBM (R² = 0,835)</strong> e explicabilidade em Reais via <strong>SHAP (XAI)</strong> em app Streamlit.',
                    ],
                ),
                (
                    'Fraud Detection & Risk Engine | Estatística (Z-Score) · Haversine · Redis Lua · Java 21',
                    '<10ms • 46+ Testes • 9 ADRs',
                    [
                        'Motor analítico de anomalias em tempo real com 7 regras: desvio comportamental via <strong>Z-Score (&ge; 3.0&sigma;)</strong>, <em>Impossible Travel</em> (Haversine &gt;800 km/h), detecção de <em>Smurfing</em> e janela deslizante atômica em Redis Lua.',
                    ],
                ),
                (
                    'AgroFinance RWA Analytics & FinRisk Hub | Monte Carlo · Decimal.js · TypeScript',
                    '162 Testes • 60 FPS',
                    [
                        'Modelagem quantitativa de risco financeiro com <strong>simulação estocástica de Monte Carlo</strong> em Web Worker a <strong>60 FPS</strong>, aritmética exata (Decimal.js) e visualização interativa de séries temporais.',
                    ],
                ),
                (
                    'Novo Clube – Novo Shopping (PWA) | Analytics de Fidelidade · ES6+ · WebRTC · Vercel',
                    'Co-desenvolvido em equipe',
                    [
                        'Desenvolvido em conjunto com <strong>Gabriel Selin (github.com/GSelin7)</strong> para TCC de Publicidade e Propaganda da UNAERP (estudo de caso: Novo Shopping Ribeirão Preto), em produção na Vercel: motor duplo de pontuação e KPIs de engajamento por perfil.',
                    ],
                ),
            ],
            'edu': ('Bacharelado em Ciência de Dados | UNIVESP – Universidade Virtual do Estado de São Paulo', '07/2024 – Prev. 06/2027'),
            'certs_left': [
                '<strong>Trilha Consultas Oracle Database</strong> (82h) – Alura, 2025',
                '<strong>Admin Oracle DB: Segurança e Otimização</strong> (14h) – Alura, 2025',
                '<strong>Power BI Avançado (DAX &amp; Modelagem)</strong> (32h) – SENAI, 2025',
            ],
            'certs_right': [
                '<strong>White Belt Six Sigma</strong> – RL / UNIVESP, 2026',
                '<strong>QA, APIs (Swagger), Git &amp; CI/CD</strong> (32h) – Alura, 2025',
                '<strong>IA &amp; Produtividade Técnica (Copilot/GPT)</strong> (8h) – Alura, 2025',
            ],
        },
        'en': {
            'title': 'RESUME - FELIPE GARDENGHI - DATA ANALYST AND SCIENTIST',
            'role': 'DATA ANALYST / DATA SCIENTIST | PYTHON, SQL (ORACLE), POWER BI & MACHINE LEARNING',
            'summary': (
                'B.Sc. candidate in <strong>Data Science (UNIVESP)</strong> with <strong>2 years of corporate experience</strong> in '
                'data, SQL, and analytical systems at multinational <strong>Nova Smar S/A</strong>. Proven track record in '
                '<strong>Oracle PL/SQL</strong> modeling and optimization integrated with <strong>TOTVS Protheus ERP</strong>, executive '
                'dashboards, <strong>Python Machine Learning pipelines</strong> (LightGBM R²=0.835, Scikit-Learn, SHAP / XAI), applied statistics '
                '(Z-Score, Monte Carlo), and <strong>Advanced Power BI (DAX)</strong>. Backed by 5 years of KPI-driven e-commerce management (MercadoLíder).'
            ),
            'skills': [
                ('Data Science & ML:', 'Python 3.11, Pandas, NumPy, Scikit-Learn, LightGBM, XGBoost, SHAP (Explainable AI), Feature Engineering, Cross-Validation, Applied Statistics (Z-Score, Monte Carlo Simulation), Web Scraping.'),
                ('SQL, Databases & ETL:', 'Oracle Database 12c (PL/SQL, Triggers, Procedures, Views, Tuning – 96h Alura), PostgreSQL, MySQL, SQL Server, Redis, TOTVS Protheus ERP Integration, Data Cleansing & Reconciliation.'),
                ('BI, Viz & Engineering:', 'Advanced Power BI (DAX, Power Query, Star Schema – 32h SENAI), Streamlit, Web Analytics Dashboards (TypeScript, React, PHP/JS), Git, Docker, CI/CD, REST APIs (FastAPI, .NET 8, Java 21), Six Sigma White Belt.'),
                ('Languages:', 'Portuguese (Native) • English (B2 – Upper Intermediate) • German (A1 – Basic).'),
            ],
            'jobs': [
                (
                    'Software & Data Developer (Intern) | Nova Smar S/A – Sertãozinho, SP, Brazil',
                    '12/2024 – 12/2026 (2 years)',
                    [
                        'Built a production financial analytics dashboard (Oracle PL/SQL, PHP OCI8, JS) integrated with <strong>TOTVS Protheus ERP</strong>, eliminating manual spreadsheets and cutting KPI consolidation time by <strong>~70%</strong>.',
                        'Authored complex SQL queries, PL/SQL triggers, and stored procedures (Oracle DB &amp; MySQL) for automated data validation and cleansing, saving <strong>~6 hours/week</strong> in manual rework.',
                        'Delivered accounting and inventory reconciliation reports pivotal to completing the <strong>2025 corporate inventory in record time</strong>.',
                    ],
                ),
                (
                    'Commercial Analytics & E-commerce | Canivete da Roça (Founder) & Limiar Games Store',
                    '09/2019 – 11/2024 (5 years)',
                    [
                        'Led margin analysis, pricing, inventory turnover, and paid-media ROAS tracking across marketplaces for 5 years, earning <strong>MercadoLíder status in &lt;12 months</strong> with <strong>&gt;98% positive rating</strong>.',
                    ],
                ),
            ],
            'projects': [
                (
                    'Imóveis Pricing ML – Real Estate Intelligence | Python 3.11 · LightGBM · SHAP · Streamlit',
                    'R² = 0.835 • 1,100+ listings',
                    [
                        'End-to-end pipeline: web scraping <strong>1,100+ real listings</strong>, cleansing, EDA, spatial feature engineering, cross-validated <strong>LightGBM (R² = 0.835)</strong>, and monetary <strong>SHAP (XAI)</strong> explanations in Streamlit.',
                    ],
                ),
                (
                    'Fraud Detection & Risk Engine | Statistics (Z-Score) · Haversine · Redis Lua · Java 21',
                    '<10ms • 46+ Tests • 9 ADRs',
                    [
                        'Real-time anomaly scoring engine with 7 analytical rules: behavioral deviation via <strong>Z-Score (&ge; 3.0&sigma;)</strong>, <em>Impossible Travel</em> (Haversine &gt;800 km/h), <em>Smurfing</em> detection, and atomic Redis Lua sliding windows.',
                    ],
                ),
                (
                    'AgroFinance RWA Analytics & FinRisk Hub | Monte Carlo · Decimal.js · TypeScript',
                    '162 Tests • 60 FPS',
                    [
                        'Quantitative financial risk modeling using <strong>Monte Carlo stochastic simulation</strong> inside <strong>60 FPS</strong> Web Workers, arbitrary-precision arithmetic (Decimal.js), and interactive time-series visuals.',
                    ],
                ),
                (
                    'Novo Clube – Novo Shopping (PWA) | Loyalty Analytics · ES6+ · WebRTC · Vercel',
                    'Team co-development',
                    [
                        'Co-developed with <strong>Gabriel Selin (github.com/GSelin7)</strong> for a UNAERP Advertising capstone project (case study: Novo Shopping Ribeirão Preto), live on Vercel: dual point engine and per-profile engagement KPIs.',
                    ],
                ),
            ],
            'edu': ('B.Sc. in Data Science | UNIVESP – São Paulo State Virtual University', '07/2024 – Exp. 06/2027'),
            'certs_left': [
                '<strong>Oracle Database Querying Track</strong> (82h) – Alura, 2025',
                '<strong>Oracle DB Admin: Security &amp; Tuning</strong> (14h) – Alura, 2025',
                '<strong>Advanced Power BI (DAX &amp; Modeling)</strong> (32h) – SENAI, 2025',
            ],
            'certs_right': [
                '<strong>White Belt Six Sigma</strong> – RL / UNIVESP, 2026',
                '<strong>QA, APIs (Swagger), Git &amp; CI/CD</strong> (32h) – Alura, 2025',
                '<strong>AI &amp; Technical Productivity (Copilot/GPT)</strong> (8h) – Alura, 2025',
            ],
        },
        'es': {
            'title': 'CV - FELIPE GARDENGHI - ANALISTA Y CIENTIFICO DE DATOS',
            'role': 'ANALISTA DE DATOS / CIENTÍFICO DE DATOS | PYTHON, SQL (ORACLE), POWER BI Y MACHINE LEARNING',
            'summary': (
                'Estudiante de <strong>Grado en Ciencia de Datos (UNIVESP)</strong> con <strong>2 años de experiencia corporativa</strong> '
                'en datos, SQL y sistemas analíticos en la multinacional <strong>Nova Smar S/A</strong>. Experiencia en modelado y optimización '
                '<strong>Oracle PL/SQL</strong> integrada al ERP <strong>TOTVS Protheus</strong>, dashboards ejecutivos, pipelines de '
                '<strong>Machine Learning en Python</strong> (LightGBM R²=0,835, Scikit-Learn, SHAP / XAI), estadística aplicada (Z-Score, Monte Carlo) '
                'y <strong>Power BI Avanzado (DAX)</strong>. Experiencia de 5 años gestionando KPIs en e-commerce (MercadoLíder).'
            ),
            'skills': [
                ('Ciencia de Datos y ML:', 'Python 3.11, Pandas, NumPy, Scikit-Learn, LightGBM, XGBoost, SHAP (Explainable AI), Feature Engineering, Validación Cruzada, Estadística (Z-Score, Simulación Monte Carlo), Web Scraping.'),
                ('SQL, Bases y ETL:', 'Oracle Database 12c (PL/SQL, Triggers, Procedures, Views, Tuning – 96h Alura), PostgreSQL, MySQL, SQL Server, Redis, Integración ERP TOTVS Protheus, Limpieza y Conciliación de Datos.'),
                ('BI, Visualización e Ing.:', 'Power BI Avanzado (DAX, Power Query, Star Schema – 32h SENAI), Streamlit, Dashboards Web (TypeScript, React, PHP/JS), Git, Docker, CI/CD, APIs REST (FastAPI, .NET 8, Java 21), White Belt Six Sigma.'),
                ('Idiomas:', 'Portugués (Nativo) • Inglés (B2 – Intermedio Alto) • Alemán (A1 – Básico).'),
            ],
            'jobs': [
                (
                    'Desarrollador de Software y Datos (Prácticas) | Nova Smar S/A – Brasil',
                    '12/2024 – 12/2026 (2 años)',
                    [
                        'Desarrolló en producción dashboard analítico financiero (Oracle PL/SQL, PHP OCI8, JS) integrado a <strong>TOTVS Protheus</strong>, eliminando hojas manuales y reduciendo en <strong>~70% el tiempo de consolidación</strong> de indicadores.',
                        'Escribió consultas SQL complejas, triggers y procedures PL/SQL (Oracle DB y MySQL) para validación y saneamiento automático, ahorrando <strong>~6h/semana</strong> de retrabajo operativo.',
                        'Creó reportes analíticos contables y de inventario clave para concluir el <strong>inventario corporativo de 2025 en tiempo récord</strong>.',
                    ],
                ),
                (
                    'Análisis Comercial y E-commerce | Canivete da Roça (Propio) y Limiar Games Store',
                    '09/2019 – 11/2024 (5 años)',
                    [
                        'Lideró análisis de márgenes, precios, rotación de stock y ROAS en campañas pagas por 5 años, logrando estatus <strong>MercadoLíder en &lt;12 meses</strong> con <strong>&gt;98% de reputación positiva</strong>.',
                    ],
                ),
            ],
            'projects': [
                (
                    'Imóveis Pricing ML – Inteligencia Inmobiliaria | Python 3.11 · LightGBM · SHAP · Streamlit',
                    'R² = 0,835 • +1.100 registros',
                    [
                        'Pipeline end-to-end: web scraping de <strong>+1.100 anuncios reales</strong>, limpieza, EDA, atributos espaciales, validación cruzada con <strong>LightGBM (R² = 0,835)</strong> y explicabilidad con <strong>SHAP (XAI)</strong> en Streamlit.',
                    ],
                ),
                (
                    'Fraud Detection & Risk Engine | Estadística (Z-Score) · Haversine · Redis Lua · Java 21',
                    '<10ms • 46+ Pruebas • 9 ADRs',
                    [
                        'Motor analítico de anomalías en tiempo real con 7 reglas: desviación conductual vía <strong>Z-Score (&ge; 3.0&sigma;)</strong>, <em>Impossible Travel</em> (Haversine &gt;800 km/h), detección de <em>Smurfing</em> y ventanas atómicas Redis Lua.',
                    ],
                ),
                (
                    'AgroFinance RWA Analytics y FinRisk Hub | Monte Carlo · Decimal.js · TypeScript',
                    '162 Pruebas • 60 FPS',
                    [
                        'Modelado cuantitativo de riesgo con <strong>simulación estocástica de Monte Carlo</strong> en Web Worker a <strong>60 FPS</strong>, aritmética exacta (Decimal.js) y series temporales interactivas.',
                    ],
                ),
                (
                    'Novo Clube – Novo Shopping (PWA) | Analytics de Fidelidad · ES6+ · WebRTC · Vercel',
                    'Co-desarrollado en equipo',
                    [
                        'Desarrollado junto a <strong>Gabriel Selin (github.com/GSelin7)</strong> para proyecto de grado de Publicidad y Propaganda de la UNAERP (caso de estudio: Novo Shopping Ribeirão Preto), en producción en Vercel: motor doble de puntos y KPIs por perfil.',
                    ],
                ),
            ],
            'edu': ('Grado en Ciencia de Datos | UNIVESP – Universidad Virtual del Estado de São Paulo', '07/2024 – Prev. 06/2027'),
            'certs_left': [
                '<strong>Ruta Consultas Oracle Database</strong> (82h) – Alura, 2025',
                '<strong>Admin Oracle DB: Seguridad y Tuning</strong> (14h) – Alura, 2025',
                '<strong>Power BI Avanzado (DAX y Modelado)</strong> (32h) – SENAI, 2025',
            ],
            'certs_right': [
                '<strong>White Belt Six Sigma</strong> – RL / UNIVESP, 2026',
                '<strong>QA, APIs (Swagger), Git y CI/CD</strong> (32h) – Alura, 2025',
                '<strong>IA y Productividad Técnica (Copilot/GPT)</strong> (8h) – Alura, 2025',
            ],
        },
        'de': {
            'title': 'LEBENSLAUF - FELIPE GARDENGHI - DATA ANALYST UND DATA SCIENTIST',
            'role': 'DATA ANALYST / DATA SCIENTIST | PYTHON, SQL (ORACLE), POWER BI & MACHINE LEARNING',
            'summary': (
                'B.Sc.-Student in <strong>Data Science (UNIVESP)</strong> mit <strong>2 Jahren Unternehmenserfahrung</strong> in '
                'Datenbanken, SQL und Analysesystemen bei <strong>Nova Smar S/A</strong>. Praxiserfahrung in <strong>Oracle PL/SQL</strong> '
                'mit <strong>TOTVS Protheus ERP</strong>, Management-Dashboards, <strong>Python-Machine-Learning-Pipelines</strong> '
                '(LightGBM R²=0,835, Scikit-Learn, SHAP / XAI), angewandter Statistik (Z-Score, Monte Carlo) sowie <strong>Power BI (DAX)</strong>. '
                '5 Jahre KPI-gesteuerte E-Commerce-Erfahrung (MercadoLíder).'
            ),
            'skills': [
                ('Data Science & ML:', 'Python 3.11, Pandas, NumPy, Scikit-Learn, LightGBM, XGBoost, SHAP (Explainable AI), Feature Engineering, Kreuzvalidierung, Statistik (Z-Score, Monte-Carlo-Simulation), Web Scraping.'),
                ('SQL, Datenbanken & ETL:', 'Oracle Database 12c (PL/SQL, Trigger, Prozeduren, Views, Tuning – 96 Std. Alura), PostgreSQL, MySQL, SQL Server, Redis, TOTVS Protheus ERP, Datenbereinigung & Abgleich.'),
                ('BI, Viz & Engineering:', 'Power BI Fortgeschritten (DAX, Power Query, Star Schema – 32 Std. SENAI), Streamlit, Web-Dashboards (TypeScript, React, PHP/JS), Git, Docker, CI/CD, REST-APIs (FastAPI, .NET 8, Java 21), Six Sigma White Belt.'),
                ('Sprachen:', 'Portugiesisch (Muttersprache) • Englisch (B2 – Gehobene Mittelstufe) • Deutsch (A1 – Grundkenntnisse).'),
            ],
            'jobs': [
                (
                    'Software- & Datenentwickler (Praktikum) | Nova Smar S/A – Brasilien',
                    '12/2024 – 12/2026 (2 Jahre)',
                    [
                        'Entwickelte ein produktives Finanz-Analytics-Dashboard (Oracle PL/SQL, PHP OCI8, JS) mit <strong>TOTVS Protheus ERP</strong>, löste manuelle Tabellen ab und reduzierte die KPI-Konsolidierungszeit um <strong>~70%</strong>.',
                        'Erstellte komplexe SQL-Abfragen, PL/SQL-Trigger und Prozeduren (Oracle DB &amp; MySQL) zur Datenvalidierung und sparte <strong>~6 Std./Woche</strong> an manueller Nacharbeit.',
                        'Erstellte Buchhaltungs- und Bestandsabgleich-Berichte, die die <strong>Jahresinventur 2025 in Rekordzeit</strong> ermöglichten.',
                    ],
                ),
                (
                    'Business Analytics & E-Commerce | Canivete da Roça (Gründer) & Limiar Games Store',
                    '09/2019 – 11/2024 (5 Jahre)',
                    [
                        'Steuerte 5 Jahre Margen-, Preis-, Bestands- und ROAS-Analysen über Marktplätze, erreichte <strong>MercadoLíder-Status in &lt;12 Monaten</strong> mit <strong>&gt;98% positiver Bewertung</strong>.',
                    ],
                ),
            ],
            'projects': [
                (
                    'Imóveis Pricing ML – Immobilien-Intelligenz | Python 3.11 · LightGBM · SHAP · Streamlit',
                    'R² = 0,835 • 1.100+ Datensätze',
                    [
                        'End-to-End-Pipeline: Scraping von <strong>1.100+ Inseraten</strong>, Datenbereinigung, EDA, räumliches Feature Engineering, <strong>LightGBM (R² = 0,835)</strong> und <strong>SHAP (XAI)</strong> in einer Streamlit-App.',
                    ],
                ),
                (
                    'Fraud Detection & Risk Engine | Statistik (Z-Score) · Haversine · Redis Lua · Java 21',
                    '<10ms • 46+ Tests • 9 ADRs',
                    [
                        'Echtzeit-Anomalie-Engine mit 7 Regeln: Verhaltensabweichung via <strong>Z-Score (&ge; 3.0&sigma;)</strong>, <em>Impossible Travel</em> (Haversine &gt;800 km/h), <em>Smurfing</em>-Erkennung und atomare Redis-Lua-Fenster.',
                    ],
                ),
                (
                    'AgroFinance RWA Analytics & FinRisk Hub | Monte Carlo · Decimal.js · TypeScript',
                    '162 Tests • 60 FPS',
                    [
                        'Quantitative Risikomodellierung mittels <strong>Monte-Carlo-Simulation</strong> in <strong>60-FPS</strong>-Web-Workern, exakter Arithmetik (Decimal.js) und interaktiven Zeitreihen.',
                    ],
                ),
                (
                    'Novo Clube – Novo Shopping (PWA) | Loyalty Analytics · ES6+ · WebRTC · Vercel',
                    'Team-Koentwicklung',
                    [
                        'Gemeinsam mit <strong>Gabriel Selin (github.com/GSelin7)</strong> für eine Werbe-Abschlussarbeit an der UNAERP entwickelt (Fallstudie: Novo Shopping Ribeirão Preto), live auf Vercel: duale Punkte-Engine &amp; Profil-KPIs.',
                    ],
                ),
            ],
            'edu': ('B.Sc. Data Science | UNIVESP – Staatliche Virtuelle Universität São Paulo', '07/2024 – vorauss. 06/2027'),
            'certs_left': [
                '<strong>Oracle Database Abfragen</strong> (82 Std.) – Alura, 2025',
                '<strong>Oracle DB Admin: Sicherheit &amp; Tuning</strong> (14 Std.) – Alura, 2025',
                '<strong>Power BI Fortgeschritten (DAX)</strong> (32 Std.) – SENAI, 2025',
            ],
            'certs_right': [
                '<strong>White Belt Six Sigma</strong> – RL / UNIVESP, 2026',
                '<strong>QA, APIs (Swagger), Git &amp; CI/CD</strong> (32 Std.) – Alura, 2025',
                '<strong>KI &amp; Produktivität (Copilot/GPT)</strong> (8 Std.) – Alura, 2025',
            ],
        },
    },
    'suporte': {
        'pt': {
            'title': 'CURRICULO - FELIPE GARDENGHI - SUPORTE TECNICO',
            'role': 'ANALISTA DE SUPORTE TÉCNICO & SUSTENTAÇÃO DE SISTEMAS (TI / N2) | TOTVS PROTHEUS & ORACLE',
            'summary': (
                'Analista de suporte técnico com <strong>2 anos de experiência corporativa</strong> na multinacional '
                '<strong>Nova Smar S/A</strong> e graduando em <strong>Ciência de Dados (UNIVESP)</strong>. Sólida vivência em suporte '
                'N1/N2 (presencial e remoto), sustentação e integração do ERP <strong>TOTVS Protheus</strong>, administração e consultas em '
                '<strong>Oracle PL/SQL, MySQL e PostgreSQL</strong>, ambientes <strong>Windows e Linux</strong>, VPN (OpenVPN) e acesso remoto. '
                'Bagagem técnica em desenvolvimento (PHP, Python, JS, REST APIs, Git) para diagnóstico rápido de logs e automação de rotinas.'
            ),
            'skills': [
                ('Service Desk & Processos:', 'Zendesk, JIRA Service Management, Confluence, Gestão de Incidentes e SLA, Elaboração de POPs/Manuais, ITIL, Kanban/Scrum, White Belt Six Sigma.'),
                ('Sistemas, Redes & Remoto:', 'Windows 10/11, Windows Server, Linux (Ubuntu, Debian, Kali), VPN (OpenVPN), AnyDesk, TeamViewer, VNC, RDP, TCP/IP, DNS, DHCP, Scripts Bash/PowerShell.'),
                ('ERP & Bancos de Dados:', 'TOTVS Protheus, Bling, Oracle PL/SQL (Triggers, Procedures, Diagnóstico e Tuning – 96h Alura), MySQL, PostgreSQL, Conciliação Contábil e Estoque.'),
                ('Diagnóstico & Automação:', 'Postman, Swagger/OpenAPI, REST APIs, Python, PHP, JavaScript/TypeScript, Git/GitHub, Docker (básico), Power BI Avançado (DAX – 32h SENAI).'),
                ('Idiomas:', 'Português (Nativo) • Inglês (B2 – Intermediário Avançado) • Alemão (A1 – Básico).'),
            ],
            'jobs': [
                (
                    'Estagiário de T.I. / Suporte & Sistemas | Nova Smar S/A – Sertãozinho, SP',
                    '12/2024 – 12/2026 (2 anos)',
                    [
                        'Prestou suporte técnico presencial e remoto N1/N2 a múltiplos departamentos (hardware, software, rede e acessos), alcançando <strong>&gt;85% de resolução no 1º contato</strong> dentro do SLA.',
                        'Elaborou manuais técnicos, POPs e ministrou treinamentos práticos de ferramentas corporativas, reduzindo chamados recorrentes de operação.',
                        'Sustentou e evoluiu dashboard financeiro em intranet (PHP, JS, Oracle PL/SQL) integrado ao <strong>TOTVS Protheus</strong>, reduzindo em <strong>~70% o tempo de consolidação manual</strong> de relatórios.',
                        'Implementou triggers e procedures PL/SQL (Oracle DB e MySQL) automatizando validações (~6h/semana poupadas) e apoiando o <strong>inventário físico corporativo recorde de 2025</strong>.',
                    ],
                ),
                (
                    'Assistente de E-commerce & Operações | Limiar Games Store – Sertãozinho, SP',
                    '09/2024 – 11/2024',
                    [
                        'Atendimento presencial e digital (dúvidas, trocas e pós-venda), conferência de pedidos e integração de sistemas de expedição e estoque com marketplaces.',
                    ],
                ),
                (
                    'Autônomo em E-commerce & Atendimento | Canivete da Roça – Sertãozinho, SP',
                    '09/2019 – 08/2024 (5 anos)',
                    [
                        'Liderou suporte pós-venda e resolução de chamados em marketplaces por 5 anos, conquistando o selo <strong>MercadoLíder em &lt;12 meses</strong> com <strong>&gt;98% de reputação positiva</strong>.',
                    ],
                ),
            ],
            'projects': [
                (
                    'Novo Clube – Novo Shopping (PWA) | ES6+ · Service Worker · WebRTC · Vercel',
                    'Co-desenvolvido em equipe',
                    [
                        'PWA de fidelidade desenvolvido em conjunto com <strong>Gabriel Selin (github.com/GSelin7)</strong> para TCC de Publicidade e Propaganda da UNAERP (estudo de caso: Novo Shopping Ribeirão Preto), publicado na Vercel com alta estabilidade em celulares, tablets/totens e modo offline.',
                    ],
                ),
            ],
            'edu': ('Bacharelado em Ciência de Dados | UNIVESP – Universidade Virtual do Estado de São Paulo', '07/2024 – Prev. 06/2027'),
            'certs_left': [
                '<strong>Consultas &amp; Admin Oracle Database</strong> (96h) – Alura, 2025',
                '<strong>Power BI Avançado</strong> (32h) – SENAI, 2025',
                '<strong>QA: Plano de Testes e Gestão de Bugs</strong> (8h) – Alura, 2025',
            ],
            'certs_right': [
                '<strong>White Belt Six Sigma</strong> – RL / UNIVESP, 2026',
                '<strong>Git, CI/CD, Swagger &amp; Equipes Ágeis</strong> (32h) – Alura, 2025',
                '<strong>PHP Web, Front-end &amp; IA Produtividade</strong> (120h) – Alura, 2025',
            ],
        },
        'en': {
            'title': 'RESUME - FELIPE GARDENGHI - IT TECHNICAL SUPPORT',
            'role': 'IT TECHNICAL SUPPORT ANALYST & SYSTEMS OPERATIONS (L2) | TOTVS PROTHEUS & ORACLE',
            'summary': (
                'IT Support Analyst with <strong>2 years of corporate experience</strong> at multinational <strong>Nova Smar S/A</strong> '
                'and B.Sc. candidate in <strong>Data Science (UNIVESP)</strong>. Hands-on experience in L1/L2 on-site and remote support, '
                '<strong>TOTVS Protheus ERP</strong> operations, relational database troubleshooting (<strong>Oracle PL/SQL, MySQL, PostgreSQL</strong>), '
                '<strong>Windows &amp; Linux</strong> environments, OpenVPN, and remote access tools. Software background (PHP, Python, JS, REST APIs, Git) '
                'accelerating log root-cause analysis and operational automation.'
            ),
            'skills': [
                ('Service Desk & Processes:', 'Zendesk, JIRA Service Management, Confluence, Incident & SLA Management, SOPs/Runbooks, ITIL, Kanban/Scrum, White Belt Six Sigma.'),
                ('Systems, Networks & Remote:', 'Windows 10/11, Windows Server, Linux (Ubuntu, Debian, Kali), VPN (OpenVPN), AnyDesk, TeamViewer, VNC, RDP, TCP/IP, DNS, DHCP, Bash/PowerShell scripts.'),
                ('ERP & Databases:', 'TOTVS Protheus, Bling, Oracle PL/SQL (Triggers, Procedures, Diagnostics & Tuning – 96h Alura), MySQL, PostgreSQL, Accounting & Inventory Reconciliation.'),
                ('Diagnostics & Automation:', 'Postman, Swagger/OpenAPI, REST APIs, Python, PHP, JavaScript/TypeScript, Git/GitHub, Docker (basics), Advanced Power BI (DAX – 32h SENAI).'),
                ('Languages:', 'Portuguese (Native) • English (B2 – Upper Intermediate) • German (A1 – Basic).'),
            ],
            'jobs': [
                (
                    'IT Support & Systems Intern | Nova Smar S/A – Sertãozinho, SP, Brazil',
                    '12/2024 – 12/2026 (2 years)',
                    [
                        'Delivered on-site and remote L1/L2 technical support across corporate departments (hardware, software, networking, access), maintaining <strong>&gt;85% first-contact resolution</strong> within SLA.',
                        'Authored technical manuals, Standard Operating Procedures (SOPs), and led end-user training sessions, reducing recurring support tickets.',
                        'Maintained and evolved an intranet financial dashboard (PHP, JS, Oracle PL/SQL) integrated with <strong>TOTVS Protheus ERP</strong>, cutting manual reporting time by <strong>~70%</strong>.',
                        'Implemented Oracle/MySQL PL/SQL triggers and procedures automating data checks (~6h/week saved) and supporting the <strong>record-time 2025 physical corporate inventory</strong>.',
                    ],
                ),
                (
                    'E-commerce & Operations Assistant | Limiar Games Store – Sertãozinho, SP, Brazil',
                    '09/2024 – 11/2024',
                    [
                        'Handled in-person and digital customer support, order verification, and shipping/inventory synchronization across marketplace platforms.',
                    ],
                ),
                (
                    'E-commerce Operations & Customer Support | Canivete da Roça – Sertãozinho, SP, Brazil',
                    '09/2019 – 08/2024 (5 years)',
                    [
                        'Led post-sales support and issue resolution across marketplaces for 5 years, earning <strong>MercadoLíder status in &lt;12 months</strong> with <strong>&gt;98% positive rating</strong>.',
                    ],
                ),
            ],
            'projects': [
                (
                    'Novo Clube – Novo Shopping (PWA) | ES6+ · Service Worker · WebRTC · Vercel',
                    'Team co-development',
                    [
                        'Loyalty PWA co-developed with <strong>Gabriel Selin (github.com/GSelin7)</strong> for a UNAERP Advertising capstone project (case study: Novo Shopping Ribeirão Preto), deployed on Vercel with high reliability across mobile, kiosk tablets, and offline mode.',
                    ],
                ),
            ],
            'edu': ('B.Sc. in Data Science | UNIVESP – São Paulo State Virtual University', '07/2024 – Exp. 06/2027'),
            'certs_left': [
                '<strong>Oracle Database Querying &amp; Admin</strong> (96h) – Alura, 2025',
                '<strong>Advanced Power BI</strong> (32h) – SENAI, 2025',
                '<strong>QA: Test Plans &amp; Bug Management</strong> (8h) – Alura, 2025',
            ],
            'certs_right': [
                '<strong>White Belt Six Sigma</strong> – RL / UNIVESP, 2026',
                '<strong>Git, CI/CD, Swagger &amp; Agile Teams</strong> (32h) – Alura, 2025',
                '<strong>PHP Web, Front-end &amp; AI Productivity</strong> (120h) – Alura, 2025',
            ],
        },
        'es': {
            'title': 'CV - FELIPE GARDENGHI - SOPORTE TECNICO TI',
            'role': 'ANALISTA DE SOPORTE TÉCNICO Y OPERACIONES TI (N2) | TOTVS PROTHEUS Y ORACLE',
            'summary': (
                'Analista de soporte técnico con <strong>2 años de experiencia corporativa</strong> en la multinacional '
                '<strong>Nova Smar S/A</strong> y estudiante de <strong>Ciencia de Datos (UNIVESP)</strong>. Experiencia en soporte '
                'N1/N2 (presencial y remoto), sustentación e integración del ERP <strong>TOTVS Protheus</strong>, administración y consultas '
                '<strong>Oracle PL/SQL, MySQL y PostgreSQL</strong>, entornos <strong>Windows y Linux</strong>, OpenVPN y acceso remoto. '
                'Base en desarrollo (PHP, Python, JS, APIs REST, Git) para análisis ágil de logs y automatización.'
            ),
            'skills': [
                ('Service Desk y Procesos:', 'Zendesk, JIRA Service Management, Confluence, Gestión de Incidentes y SLA, Manuales/POEs, ITIL, Kanban/Scrum, White Belt Six Sigma.'),
                ('Sistemas, Redes y Remoto:', 'Windows 10/11, Windows Server, Linux (Ubuntu, Debian, Kali), VPN (OpenVPN), AnyDesk, TeamViewer, VNC, RDP, TCP/IP, DNS, DHCP, Scripts Bash/PowerShell.'),
                ('ERP y Bases de Datos:', 'TOTVS Protheus, Bling, Oracle PL/SQL (Triggers, Procedures, Diagnóstico y Tuning – 96h Alura), MySQL, PostgreSQL, Conciliación Contable e Inventario.'),
                ('Diagnóstico y Automatización:', 'Postman, Swagger/OpenAPI, APIs REST, Python, PHP, JavaScript/TypeScript, Git/GitHub, Docker (básico), Power BI Avanzado (DAX – 32h SENAI).'),
                ('Idiomas:', 'Portugués (Nativo) • Inglés (B2 – Intermedio Alto) • Alemán (A1 – Básico).'),
            ],
            'jobs': [
                (
                    'Practicante de TI / Soporte y Sistemas | Nova Smar S/A – Brasil',
                    '12/2024 – 12/2026 (2 años)',
                    [
                        'Brindó soporte técnico presencial y remoto N1/N2 a múltiples áreas (hardware, software, red y accesos), logrando <strong>&gt;85% de resolución en primer contacto</strong> dentro del SLA.',
                        'Redactó manuales técnicos, procedimientos estándar (POE) e impartió capacitaciones, reduciendo incidentes recurrentes.',
                        'Mantuvo y evolucionó dashboard financiero en intranet (PHP, JS, Oracle PL/SQL) integrado a <strong>TOTVS Protheus</strong>, reduciendo en <strong>~70% el tiempo de consolidación manual</strong>.',
                        'Implementó triggers y procedures PL/SQL (Oracle DB y MySQL) ahorrando ~6h/semana de validaciones y apoyando el <strong>inventario físico corporativo récord de 2025</strong>.',
                    ],
                ),
                (
                    'Asistente de E-commerce y Operaciones | Limiar Games Store – Brasil',
                    '09/2024 – 11/2024',
                    [
                        'Atención al cliente presencial y digital, verificación de pedidos e integración de despacho e inventario con marketplaces.',
                    ],
                ),
                (
                    'Operación E-commerce y Atención | Canivete da Roça – Brasil',
                    '09/2019 – 08/2024 (5 años)',
                    [
                        'Lideró soporte postventa y resolución de incidencias en marketplaces por 5 años, obteniendo sello <strong>MercadoLíder en &lt;12 meses</strong> con <strong>&gt;98% de reputación positiva</strong>.',
                    ],
                ),
            ],
            'projects': [
                (
                    'Novo Clube – Novo Shopping (PWA) | ES6+ · Service Worker · WebRTC · Vercel',
                    'Co-desarrollado en equipo',
                    [
                        'PWA de fidelización desarrollado en conjunto con <strong>Gabriel Selin (github.com/GSelin7)</strong> para proyecto de grado de Publicidad y Propaganda de la UNAERP (caso de estudio: Novo Shopping Ribeirão Preto), publicado en Vercel con alta estabilidad móvil/totem y modo offline.',
                    ],
                ),
            ],
            'edu': ('Grado en Ciencia de Datos | UNIVESP – Universidad Virtual del Estado de São Paulo', '07/2024 – Prev. 06/2027'),
            'certs_left': [
                '<strong>Consultas y Admin Oracle Database</strong> (96h) – Alura, 2025',
                '<strong>Power BI Avanzado</strong> (32h) – SENAI, 2025',
                '<strong>QA: Plan de Pruebas y Gestión de Bugs</strong> (8h) – Alura, 2025',
            ],
            'certs_right': [
                '<strong>White Belt Six Sigma</strong> – RL / UNIVESP, 2026',
                '<strong>Git, CI/CD, Swagger y Equipos Ágiles</strong> (32h) – Alura, 2025',
                '<strong>PHP Web, Front-end e IA Productividad</strong> (120h) – Alura, 2025',
            ],
        },
        'de': {
            'title': 'LEBENSLAUF - FELIPE GARDENGHI - IT-SUPPORT',
            'role': 'IT-SUPPORT-ANALYST & SYSTEMBETRIEB (L2) | TOTVS PROTHEUS & ORACLE DB',
            'summary': (
                'IT-Support-Analyst mit <strong>2 Jahren Unternehmenserfahrung</strong> bei <strong>Nova Smar S/A</strong> und '
                'B.Sc.-Student in <strong>Data Science (UNIVESP)</strong>. Fundierte Praxis im L1/L2-Support (Vor-Ort &amp; Remote), '
                'Betrieb und Integration von <strong>TOTVS Protheus ERP</strong>, relationalen Datenbanken (<strong>Oracle PL/SQL, MySQL, PostgreSQL</strong>), '
                '<strong>Windows &amp; Linux</strong>, OpenVPN und Fernwartung. Entwicklungs-Know-how (PHP, Python, JS, REST-APIs, Git) für schnelle Log-Analyse und Automatisierung.'
            ),
            'skills': [
                ('Service Desk & Prozesse:', 'Zendesk, JIRA Service Management, Confluence, Incident- & SLA-Management, Dokumentation/SOPs, ITIL, Kanban/Scrum, White Belt Six Sigma.'),
                ('Systeme, Netzwerk & Remote:', 'Windows 10/11, Windows Server, Linux (Ubuntu, Debian, Kali), VPN (OpenVPN), AnyDesk, TeamViewer, VNC, RDP, TCP/IP, DNS, DHCP, Bash/PowerShell-Skripte.'),
                ('ERP & Datenbanken:', 'TOTVS Protheus, Bling, Oracle PL/SQL (Trigger, Prozeduren, Diagnose & Tuning – 96 Std. Alura), MySQL, PostgreSQL, Buchhaltungs- & Bestandsabgleich.'),
                ('Diagnose & Automatisierung:', 'Postman, Swagger/OpenAPI, REST-APIs, Python, PHP, JavaScript/TypeScript, Git/GitHub, Docker (Grundlagen), Power BI Fortgeschritten (32 Std. SENAI).'),
                ('Sprachen:', 'Portugiesisch (Muttersprache) • Englisch (B2 – Gehobene Mittelstufe) • Deutsch (A1 – Grundkenntnisse).'),
            ],
            'jobs': [
                (
                    'IT-Support & Systembetrieb (Praktikum) | Nova Smar S/A – Brasilien',
                    '12/2024 – 12/2026 (2 Jahre)',
                    [
                        'Leistete Vor-Ort- und Remote-Support (L1/L2) für mehrere Abteilungen (Hardware, Software, Netzwerk, Zugriffe) mit <strong>&gt;85% Erstlösungsquote</strong> im SLA.',
                        'Erstellte Handbücher, Standardarbeitsanweisungen (SOPs) und schulte Endanwender, wodurch wiederkehrende Störungen reduziert wurden.',
                        'Betreute und erweiterte ein internes Finanz-Dashboard (PHP, JS, Oracle PL/SQL) mit <strong>TOTVS Protheus ERP</strong> und senkte den manuellen Konsolidierungsaufwand um <strong>~70%</strong>.',
                        'Implementierte Oracle/MySQL-PL/SQL-Trigger zur automatisierten Datenprüfung (~6 Std./Woche gespart) und unterstützte die <strong>Rekordinventur 2025</strong>.',
                    ],
                ),
                (
                    'E-Commerce & Operations Assistent | Limiar Games Store – Brasilien',
                    '09/2024 – 11/2024',
                    [
                        'Kundenbetreuung vor Ort und digital, Auftragsprüfung sowie Versand- und Bestandsintegration mit Online-Marktplätzen.',
                    ],
                ),
                (
                    'E-Commerce & Kundenservice | Canivete da Roça – Brasilien',
                    '09/2019 – 08/2024 (5 Jahre)',
                    [
                        'Verantwortete 5 Jahre Kundenservice und Ticketlösung auf Marktplätzen, erreichte <strong>MercadoLíder-Status in &lt;12 Monaten</strong> bei <strong>&gt;98% positiver Bewertung</strong>.',
                    ],
                ),
            ],
            'projects': [
                (
                    'Novo Clube – Novo Shopping (PWA) | ES6+ · Service Worker · WebRTC · Vercel',
                    'Team-Koentwicklung',
                    [
                        'Loyalty-PWA gemeinsam mit <strong>Gabriel Selin (github.com/GSelin7)</strong> für eine Werbe-Abschlussarbeit an der UNAERP entwickelt (Fallstudie: Novo Shopping Ribeirão Preto), stabil auf Mobilgeräten, Kiosk-Tablets und offline auf Vercel.',
                    ],
                ),
            ],
            'edu': ('B.Sc. Data Science | UNIVESP – Staatliche Virtuelle Universität São Paulo', '07/2024 – vorauss. 06/2027'),
            'certs_left': [
                '<strong>Oracle Database Abfragen &amp; Admin</strong> (96 Std.) – Alura, 2025',
                '<strong>Power BI Fortgeschritten</strong> (32 Std.) – SENAI, 2025',
                '<strong>QA: Testpläne &amp; Bug-Management</strong> (8 Std.) – Alura, 2025',
            ],
            'certs_right': [
                '<strong>White Belt Six Sigma</strong> – RL / UNIVESP, 2026',
                '<strong>Git, CI/CD, Swagger &amp; Agile Teams</strong> (32 Std.) – Alura, 2025',
                '<strong>PHP Web, Front-end &amp; KI-Produktivität</strong> (120 Std.) – Alura, 2025',
            ],
        },
    },
}


def render_cv_html(profile, lang):
    data = CV_DATA[profile][lang]
    labels = SECTION_LABELS[lang]
    proj_heading = labels[f'projects_{profile}']

    skills_html = '\n'.join(
        f'  <p><span class="skills-label">{html.escape(k)}</span> {html.escape(v)}</p>'
        for k, v in data['skills']
    )

    jobs_html = []
    for header, period, bullets in data['jobs']:
        li_html = '\n'.join(f'    <li>{b}</li>' for b in bullets)
        jobs_html.append(
            f'<div class="job">\n'
            f'  <div class="job-row">\n'
            f'    <div class="job-header">{html.escape(header)}</div>\n'
            f'    <div class="job-period">{html.escape(period)}</div>\n'
            f'  </div>\n'
            f'  <ul>\n{li_html}\n  </ul>\n'
            f'</div>'
        )

    projects_html = []
    for header, period, bullets in data['projects']:
        li_html = '\n'.join(f'    <li>{b}</li>' for b in bullets)
        projects_html.append(
            f'<div class="job">\n'
            f'  <div class="job-row">\n'
            f'    <div class="job-header">{html.escape(header)}</div>\n'
            f'    <div class="job-period">{html.escape(period)}</div>\n'
            f'  </div>\n'
            f'  <ul>\n{li_html}\n  </ul>\n'
            f'</div>'
        )

    certs_left = '\n'.join(f'      <li>{c}</li>' for c in data['certs_left'])
    certs_right = '\n'.join(f'      <li>{c}</li>' for c in data['certs_right'])
    edu_title, edu_period = data['edu']

    return f"""<!DOCTYPE html>
<html lang="{LANG_HTML_CODE[lang]}">
<head>
<meta charset="UTF-8">
<title>{html.escape(data['title'])}</title>
<style>{CSS_STYLES}</style>
</head>
<body>

<div class="header">
  <div class="name">FELIPE GARDENGHI</div>
  <div class="role">{html.escape(data['role'])}</div>
  <div class="contact-info">
    {html.escape(LOCATION_BY_LANG[lang])} | +55 (16) 99373-3667 | <a href="mailto:felipegg.dev@gmail.com">felipegg.dev@gmail.com</a><br>
    <a href="https://linkedin.com/in/felipegardenghi">linkedin.com/in/felipegardenghi</a> | <a href="https://github.com/felipegardenghidev">github.com/felipegardenghidev</a> | <a href="https://felipegardenghi.com.br/tech">felipegardenghi.com.br/tech</a>
  </div>
</div>

<div class="section-title">{html.escape(labels['summary'])}</div>
<p>{data['summary']}</p>

<div class="section-title">{html.escape(labels['skills'])}</div>
<div class="skills-list">
{skills_html}
</div>

<div class="section-title">{html.escape(labels['experience'])}</div>
{chr(10).join(jobs_html)}

<div class="section-title">{html.escape(proj_heading)}</div>
{chr(10).join(projects_html)}

<div class="section-title">{html.escape(labels['edu_certs'])}</div>
<div class="job">
  <div class="job-row">
    <div class="job-header">{html.escape(edu_title)}</div>
    <div class="job-period">{html.escape(edu_period)}</div>
  </div>
</div>
<div class="two-col">
  <div>
    <ul>
{certs_left}
    </ul>
  </div>
  <div>
    <ul>
{certs_right}
    </ul>
  </div>
</div>

</body>
</html>"""


def find_browser_cmd():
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
    raise RuntimeError('Nenhum navegador Chromium compatível foi encontrado.')


def render_pdf(browser_cmd, html_content, output_pdf):
    temp_html = output_pdf.replace('.pdf', '_temp.html')
    with open(temp_html, 'w', encoding='utf-8') as f:
        f.write(html_content)

    if os.path.exists(output_pdf):
        os.remove(output_pdf)

    file_url = 'file:///' + os.path.abspath(temp_html).replace('\\', '/')
    cmd = browser_cmd + [
        '--headless=new',
        '--disable-gpu',
        '--no-pdf-header-footer',
        f'--print-to-pdf={output_pdf}',
        file_url,
    ]
    subprocess.run(cmd, check=True)

    for _ in range(20):
        if os.path.exists(output_pdf) and os.path.getsize(output_pdf) > 1000:
            break
        time.sleep(0.2)

    if os.path.exists(temp_html):
        os.remove(temp_html)

    doc = fitz.open(output_pdf) if fitz else None
    pages = len(doc) if doc else 1
    print(f"✓ {os.path.basename(output_pdf)}: {pages} page(s), {os.path.getsize(output_pdf)} bytes")
    if pages != 1:
        raise RuntimeError(f"Expected 1 page for {os.path.basename(output_pdf)}, got {pages} pages!")
    return doc


def export_preview(doc, png_pub, webp_pub, root_png=None):
    if not doc:
        return
    pix = doc[0].get_pixmap(dpi=155)
    pix.save(png_pub)
    if root_png:
        pix.save(root_png)
    with Image.open(png_pub) as im:
        im.convert('RGB').save(webp_pub, format='WEBP', quality=88, method=6)


if __name__ == '__main__':
    browser_cmd = find_browser_cmd()
    resume_pub = os.path.join(BASE_DIR, 'public', 'resume')
    os.makedirs(resume_pub, exist_ok=True)

    # Naming map: PT keeps legacy canonical paths; EN/ES/DE use clean {profile}-{lang} paths
    TARGETS = {
        ('dev', 'pt'): ('felipe-gardenghi-cv.pdf', 'page-1', 'new_dev_page-1.png'),
        ('dados', 'pt'): ('felipe-gardenghi-dados.pdf', 'dados-page-1', 'new_dados_page-1.png'),
        ('suporte', 'pt'): ('felipe-gardenghi-suporte.pdf', 'suporte-page-1', 'new_suporte_page-1.png'),
    }
    for prof in ['dev', 'dados', 'suporte']:
        for lg in ['en', 'es', 'de']:
            TARGETS[(prof, lg)] = (f'felipe-gardenghi-{prof}-{lg}.pdf', f'{prof}-{lg}-page-1', None)

    for (prof, lg), (pdf_name, img_stem, root_png_name) in TARGETS.items():
        pdf_path = os.path.join(resume_pub, pdf_name)
        doc = render_pdf(browser_cmd, render_cv_html(prof, lg), pdf_path)
        png_pub = os.path.join(resume_pub, f'{img_stem}.png')
        webp_pub = os.path.join(resume_pub, f'{img_stem}.webp')
        root_png = os.path.join(BASE_DIR, root_png_name) if root_png_name else None
        export_preview(doc, png_pub, webp_pub, root_png)

    # Sync PT root copies for convenience & /cv route compatibility
    pt_copies = [
        (os.path.join(resume_pub, 'felipe-gardenghi-cv.pdf'), [
            os.path.join(BASE_DIR, 'CURRICULO - FELIPE GARDENGHI - DESENVOLVEDOR.pdf'),
            os.path.join(BASE_DIR, 'felipe-gardenghi-cv.pdf'),
            os.path.join(BASE_DIR, 'public', 'felipe-gardenghi-cv.pdf'),
            os.path.join(BASE_DIR, 'resume', 'felipe-gardenghi-cv.pdf'),
        ]),
        (os.path.join(resume_pub, 'felipe-gardenghi-dados.pdf'), [
            os.path.join(BASE_DIR, 'CURRICULO - FELIPE GARDENGHI - DADOS.pdf'),
        ]),
        (os.path.join(resume_pub, 'felipe-gardenghi-suporte.pdf'), [
            os.path.join(BASE_DIR, 'CURRICULO - FELIPE GARDENGHI - SUPORTE TÉCNICO.pdf'),
        ]),
    ]
    for src, dests in pt_copies:
        data = open(src, 'rb').read()
        for d in dests:
            os.makedirs(os.path.dirname(d), exist_ok=True)
            with open(d, 'wb') as f:
                f.write(data)
    print("\n🎉 All 12 one-page CVs (3 profiles × 4 languages) generated & verified!")
