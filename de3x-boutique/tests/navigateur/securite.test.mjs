import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { readFileSync, existsSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');

const racine = new globalThis.URL('../../site/', import.meta.url).pathname;
const lire = () => readFileSync(`${racine}_headers`, 'utf8');
function entetes() {
  const h = {};
  for (const l of lire().split('\n')) {
    const m = /^\s+([A-Za-z-]+):\s*(.+)$/.exec(l);
    if (m) h[m[1].toLowerCase()] = m[2].trim();
  }
  return h;
}

test('_headers : protections présentes pour toutes les pages', () => {
  assert.ok(existsSync(`${racine}_headers`));
  assert.match(lire(), /^\/\*$/m);
  const h = entetes();
  const csp = h['content-security-policy'];
  for (const d of ["default-src 'self'", "script-src 'self'", "frame-ancestors 'none'", "object-src 'none'",
    "base-uri 'self'", 'https://fonts.googleapis.com', 'https://fonts.gstatic.com', 'https://image.spreadshirtmedia.net']) {
    assert.ok(csp.includes(d), d);
  }
  assert.doesNotMatch(csp, /unsafe-inline|unsafe-eval/);
  assert.equal(h['x-content-type-options'], 'nosniff');
  assert.equal(h['x-frame-options'], 'DENY');
  assert.equal(h['referrer-policy'], 'strict-origin-when-cross-origin');
  assert.match(h['permissions-policy'], /camera=\(\)/);
  assert.match(h['strict-transport-security'], /max-age=\d{7,}/);
});

test('Cloudflare publie le dossier site/ (avec _headers), et seulement lui', () => {
  const conf = readFileSync(new globalThis.URL('../../wrangler.jsonc', import.meta.url), 'utf8');
  assert.match(conf, /"directory":\s*"\.\/site"/);
  assert.match(conf, /"main":\s*"worker\/index\.js"/);
  for (const prive of ['worker', 'scripts', 'tests', 'docs', 'README.md', 'package.json']) {
    assert.ok(!existsSync(`${racine}${prive}`), `${prive} ne doit pas être publié`);
  }
});

const PORT = 8767, URL = `http://localhost:${PORT}/`;
let server, browser;
before(async () => {
  server = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: racine, stdio: 'ignore' });
  for (let i = 0; i < 50; i++) { try { await fetch(URL); break; } catch { await new Promise(r => setTimeout(r, 100)); } }
  browser = await chromium.launch();
});
after(async () => { await browser?.close(); server?.kill(); });

for (const chemin of ['', 'histoire.html']) {
  test(`aucune violation de la politique de sécurité : /${chemin}`, async () => {
    const csp = entetes()['content-security-policy'];
    const page = await browser.newPage();
    const erreurs = [];
    page.on('console', m => { if (/Content Security Policy/i.test(m.text())) erreurs.push(m.text()); });
    page.on('pageerror', e => erreurs.push(String(e)));
    await page.route(`${URL}**`, async r => {
      const res = await r.fetch();
      const type = res.headers()['content-type'] || '';
      if (!type.includes('text/html')) return r.fulfill({ response: res });
      await r.fulfill({ response: res, headers: { ...res.headers(), 'content-security-policy': csp.replace(' upgrade-insecure-requests;', '').replace('; upgrade-insecure-requests', '') } });
    });
    await page.goto(URL + chemin);
    await page.waitForSelector(chemin ? '.bloc-histoire' : '#collection .card', { state: 'attached' });
    await page.click('.langues [data-lang="en"]');
    await page.waitForTimeout(300);
    assert.deepEqual(erreurs, []);
    await page.close();
  });
}
