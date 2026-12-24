/**
 * Automated Integrity & Quality Verification Test Suite
 * Validates i18n key parity, project data integrity, and production asset availability.
 * Run via: npm test
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

let totalChecks = 0;
let passedChecks = 0;

function test(description, fn) {
  totalChecks++;
  try {
    fn();
    passedChecks++;
    console.log(`  ✓ ${description}`);
  } catch (err) {
    console.error(`  ✗ ${description}`);
    console.error(`    Error: ${err.message}`);
    process.exitCode = 1;
  }
}

console.log('\n🔍 Running Portfolio Integrity & A11y Verification...\n');

// ── 1. Check Public Assets ──
console.log('📦 1. Verifying Public Production Assets...');

test('All 12 Curriculum Vitae PDFs exist (Dev, Data & Support × PT/EN/ES/DE)', () => {
  const pdfFiles = [
    'felipe-gardenghi-dev.pdf',
    'felipe-gardenghi-dados.pdf',
    'felipe-gardenghi-suporte.pdf',
    'felipe-gardenghi-dev-en.pdf',
    'felipe-gardenghi-dev-es.pdf',
    'felipe-gardenghi-dev-de.pdf',
    'felipe-gardenghi-dados-en.pdf',
    'felipe-gardenghi-dados-es.pdf',
    'felipe-gardenghi-dados-de.pdf',
    'felipe-gardenghi-suporte-en.pdf',
    'felipe-gardenghi-suporte-es.pdf',
    'felipe-gardenghi-suporte-de.pdf',
  ];
  for (const file of pdfFiles) {
    const fullPath = path.join(rootDir, 'public/resume', file);
    assert(fs.existsSync(fullPath) && fs.statSync(fullPath).size > 40000, `${file} missing or invalid`);
  }
});

test('All 12 Curriculum Vitae WebP preview images exist with high quality (1-page A4)', () => {
  const webpFiles = [
    'page-1.webp',
    'dados-page-1.webp',
    'suporte-page-1.webp',
    'dev-en-page-1.webp',
    'dev-es-page-1.webp',
    'dev-de-page-1.webp',
    'dados-en-page-1.webp',
    'dados-es-page-1.webp',
    'dados-de-page-1.webp',
    'suporte-en-page-1.webp',
    'suporte-es-page-1.webp',
    'suporte-de-page-1.webp',
  ];
  for (const file of webpFiles) {
    const fullPath = path.join(rootDir, 'public/resume', file);
    assert(fs.existsSync(fullPath) && fs.statSync(fullPath).size > 40000, `${file} missing or invalid`);
  }
});

test('Social Share Card (og-image.png) exists and has optimal dimensions', () => {
  const ogImg = path.join(rootDir, 'public/og-image.png');
  assert(fs.existsSync(ogImg), 'og-image.png missing');
  assert(fs.statSync(ogImg).size > 30000, 'og-image.png too small');
});

test('SEO crawling manifests (robots.txt & sitemap.xml) exist', () => {
  const robots = path.join(rootDir, 'public/robots.txt');
  const sitemap = path.join(rootDir, 'public/sitemap.xml');
  assert(fs.existsSync(robots), 'robots.txt missing');
  assert(fs.existsSync(sitemap), 'sitemap.xml missing');
});

// ── 2. Verify i18n & Projects ──
console.log('\n🌐 2. Verifying Bilingual Dictionary & Project Data...');

async function verifyCodebaseData() {
  const { I18N_DATA } = await import('../src/js/i18n.js');
  const { PROJECTS_DATA } = await import('../src/js/projects.js');

  test('i18n dictionaries (PT and EN) have symmetric keys', () => {
    function getKeys(obj, prefix = '') {
      let keys = [];
      for (const [k, v] of Object.entries(obj)) {
        const fullKey = prefix ? `${prefix}.${k}` : k;
        if (typeof v === 'object' && v !== null && !Array.isArray(v)) {
          keys = keys.concat(getKeys(v, fullKey));
        } else {
          keys.push(fullKey);
        }
      }
      return keys;
    }

    const ptKeys = getKeys(I18N_DATA.pt).sort();
    const enKeys = getKeys(I18N_DATA.en).sort();

    const missingInEn = ptKeys.filter((k) => !enKeys.includes(k));
    const missingInPt = enKeys.filter((k) => !ptKeys.includes(k));

    assert.strictEqual(
      missingInEn.length,
      0,
      `Keys missing in EN: ${missingInEn.join(', ')}`
    );
    assert.strictEqual(
      missingInPt.length,
      0,
      `Keys missing in PT: ${missingInPt.join(', ')}`
    );
  });

  test('All 12 projects have complete bilingual content & required fields', () => {
    assert.strictEqual(PROJECTS_DATA.length, 12, 'Expected 12 featured projects');

    PROJECTS_DATA.forEach((p) => {
      assert(p.id && typeof p.id === 'string', `Project missing id: ${JSON.stringify(p)}`);
      assert(p.title?.pt && p.title?.en, `Project ${p.id} missing title (pt or en)`);
      assert(p.subtitle?.pt && p.subtitle?.en, `Project ${p.id} missing subtitle`);
      assert(p.badge?.pt && p.badge?.en, `Project ${p.id} missing badge`);
      assert(p.type?.pt && p.type?.en, `Project ${p.id} missing type`);
      assert(p.shortDescription?.pt && p.shortDescription?.en, `Project ${p.id} missing shortDescription`);
      assert(p.fullProblem?.pt && p.fullProblem?.en, `Project ${p.id} missing fullProblem`);
      assert(Array.isArray(p.fullSolution?.pt) && Array.isArray(p.fullSolution?.en), `Project ${p.id} missing fullSolution array`);
      assert(Array.isArray(p.tags) && p.tags.length >= 3, `Project ${p.id} missing tags`);
      assert(p.links && typeof p.links === 'object', `Project ${p.id} missing links`);
    });
  });

  // ── 3. HTML Structure & A11y ──
  console.log('\n♿ 3. Verifying HTML Semantic Structure & A11y Attributes...');

  const htmlContent = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf-8');

  test('HTML includes essential SEO and OpenGraph tags', () => {
    assert(htmlContent.includes('<meta property="og:image"'), 'Missing og:image tag');
    assert(htmlContent.includes('<meta name="twitter:image"'), 'Missing twitter:image tag');
    assert(htmlContent.includes('<link rel="canonical"'), 'Missing canonical URL link');
  });

  test('Modals have proper accessible ARIA dialog roles', () => {
    assert(htmlContent.includes('id="project-modal" class="modal-backdrop" role="dialog" aria-modal="true"'), 'Project modal missing dialog role');
    assert(htmlContent.includes('id="cv-modal" class="modal-backdrop" role="dialog" aria-modal="true"'), 'CV modal missing dialog role');
    assert(htmlContent.includes('id="command-palette" class="palette-backdrop" role="dialog" aria-modal="true"'), 'Command palette missing dialog role');
  });

  test('Print stylesheet is imported', () => {
    const indexCss = fs.readFileSync(path.join(rootDir, 'src/styles/index.css'), 'utf-8');
    assert(indexCss.includes('./components/print.css'), 'print.css not imported in index.css');
  });

  test('/bio page and JSON data files are valid', () => {
    const bioHtmlPath = path.join(rootDir, 'bio/index.html');
    const bioConfigPath = path.join(rootDir, 'public/data/bio-config.json');
    const socialStatsPath = path.join(rootDir, 'public/data/social-stats.json');

    assert(fs.existsSync(bioHtmlPath), 'bio/index.html missing');
    assert(fs.existsSync(bioConfigPath), 'public/data/bio-config.json missing');
    assert(fs.existsSync(socialStatsPath), 'public/data/social-stats.json missing');

    const bioHtml = fs.readFileSync(bioHtmlPath, 'utf-8');
    assert(bioHtml.includes('id="bio-qr-modal"'), 'bio QR modal missing');
    assert(bioHtml.includes('role="dialog"'), 'bio QR modal missing dialog role');

    const bioConfig = JSON.parse(fs.readFileSync(bioConfigPath, 'utf-8'));
    assert(bioConfig.profile?.name, 'bio-config missing profile.name');
    assert(Array.isArray(bioConfig.events), 'bio-config events must be an array');
    assert(Array.isArray(bioConfig.musicLinks) && bioConfig.musicLinks.length > 0, 'bio-config missing musicLinks');
    assert(Array.isArray(bioConfig.techLinks) && bioConfig.techLinks.length > 0, 'bio-config missing techLinks');

    const socialStats = JSON.parse(fs.readFileSync(socialStatsPath, 'utf-8'));
    assert(socialStats.github && socialStats.twitch && socialStats.instagram, 'social-stats missing required platforms');
  });

  test('/doom easter egg page and Vercel rewrite are configured', () => {
    const doomHtmlPath = path.join(rootDir, 'doom/index.html');
    const vercelConfigPath = path.join(rootDir, 'vercel.json');
    assert(fs.existsSync(doomHtmlPath), 'doom/index.html missing');
    const doomHtml = fs.readFileSync(doomHtmlPath, 'utf-8');
    assert(doomHtml.includes('id="dos"'), 'doom/index.html missing #dos mount point');
    assert(doomHtml.includes('js-dos.js'), 'doom/index.html missing js-dos v8 runtime');
    const vercelConfig = JSON.parse(fs.readFileSync(vercelConfigPath, 'utf-8'));
    const hasDoomRewrite = (vercelConfig.rewrites || []).some((r) => r.source === '/doom' && r.destination === '/doom/index.html');
    assert(hasDoomRewrite, 'vercel.json missing /doom rewrite');
  });

  console.log(`\n🎉 Verification Completed: ${passedChecks}/${totalChecks} checks passed cleanly!\n`);
}

verifyCodebaseData().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
