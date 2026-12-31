#!/usr/bin/env node
/**
 * Verificação automatizada — Operador de Viagens
 *  - Unidade: links de busca, alertas Erro Zero, datas salvas no passado, comparador, orçamento, pagamentos.
 *  - Estático: build sem emojis na interface, meta OG/Twitter, favicon, sem jargão em #planos, sem segredos.
 *  - Navegador (Playwright + Chrome): 5 abas em 390x844 e 1440x900, #planos (toggle, botões, modal),
 *    tema claro/escuro, limpar com confirmação, datas antigas, zero erros de console, zero falhas de rede,
 *    zero overflow horizontal.
 *
 * Uso:
 *   npm run build && node tests/verify.mjs
 *   node tests/verify.mjs --screenshots /workspace/odv-preview
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';
import runUnitTests from './unit.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const BASE = '/';
const args = process.argv.slice(2);
const ssIdx = args.indexOf('--screenshots');
const SCREENSHOT_DIR = ssIdx !== -1 && args[ssIdx + 1] ? path.resolve(args[ssIdx + 1]) : null;

let passed = 0;
const failed = [];
async function check(name, fn) {
  try {
    await fn();
    passed++;
    console.log('  ✓', name);
  } catch (err) {
    failed.push(name);
    console.error('  ✗', name, '\n   ', err && err.message);
  }
}

// ---------------------------------------------------------------- unidade
console.log('\n[1/3] Testes de unidade');
{
  const vite = await createViteServer({ root: ROOT, server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
  try {
    const r = await runUnitTests((p) => vite.ssrLoadModule(p));
    passed += r.passed;
    failed.push(...r.failures);
  } finally {
    await vite.close();
  }
}

// ---------------------------------------------------------------- estático
console.log('\n[2/3] Verificações estáticas');
const EMOJI = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{2712}\u{2714}-\u{2716}\u{2718}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{2194}-\u{21AA}\u{2B0C}\u{2B0D}]/u;

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

await check('dist/ gerado pelo build', () => {
  assert.ok(fs.existsSync(path.join(DIST, 'index.html')), 'rode npm run build antes');
  assert.ok(fs.existsSync(path.join(DIST, 'favicon.svg')));
});

await check('nenhum emoji na interface (componentes e App)', () => {
  const files = walk(path.join(ROOT, 'src')).filter((f) => /\.(tsx|css)$/.test(f));
  const hits = [];
  for (const f of files) {
    fs.readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
      // o texto exportado para o WhatsApp (buildSummary) pode manter marcadores
      if (EMOJI.test(line) && !/lines\.push|const tags/.test(line)) hits.push(path.relative(ROOT, f) + ':' + (i + 1) + ' ' + line.trim().slice(0, 80));
    });
  }
  assert.equal(hits.length, 0, hits.join('\n'));
});

await check('sem Google Fonts (tipografia nativa SF / sistema)', () => {
  const css = fs.readFileSync(path.join(ROOT, 'src/index.css'), 'utf8');
  assert.doesNotMatch(css, /fonts\.googleapis/);
  assert.match(css, /-apple-system/);
});

await check('index.html com Open Graph, Twitter card e viewport com zoom', () => {
  const html = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');
  for (const k of ['og:title', 'og:description', 'og:url', 'og:image', 'twitter:card', 'twitter:title']) assert.ok(html.includes(k), 'faltando ' + k);
  assert.match(html, /https:\/\/operadordeviagens\.com\//);
  assert.doesNotMatch(html, /lucasabdao\.github\.io/);
  assert.doesNotMatch(html, /user-scalable=no|maximum-scale=1/);
});

await check('#planos sem jargão (Prévia, Em breve, A definir, localStorage, Stripe) e sem preço antigo 497', () => {
  const src = fs.readFileSync(path.join(ROOT, 'src/components/PlansPanel.tsx'), 'utf8');
  const visible = src.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const bad of ['Prévia', 'Em breve', 'A definir', 'localStorage', 'Stripe', '497', '41,58', 'Moto Tag']) assert.ok(!visible.includes(bad), 'encontrado: ' + bad);
});

await check('compliance OAB: zero termos proibidos em src/ e dist/', () => {
  const files = [...walk(path.join(ROOT, 'src')), ...walk(DIST).filter((f) => /\.(html|js)$/.test(f))];
  const forbidden = [/assessoria jur[íi]dica/i, /consultoria jur[íi]dica gratuita/i, /advogado do Operador/i, /indeniza[çc][ãa]o garantida/i, /receba at[ée]\s*r\$/i, /comiss[ãa]o/i];
  const hits = [];
  for (const f of files) {
    const t = fs.readFileSync(f, 'utf8');
    for (const rx of forbidden) if (rx.test(t)) hits.push(path.relative(ROOT, f) + ' ~ ' + rx);
  }
  assert.equal(hits.length, 0, hits.join('\n'));
});

await check('README.md e ROADMAP.md documentam regra sem escrow, Asaas, Mercado Pago, Founder 100 vagas e AirTag', () => {
  for (const docName of ['README.md', 'ROADMAP.md']) {
    const t = fs.readFileSync(path.join(ROOT, docName), 'utf8');
    assert.match(t, /não há escrow nem retenção intermediária/i, docName + ' sem regra de escrow');
    assert.match(t, /Asaas/i, docName + ' sem Asaas');
    assert.match(t, /3,99% \+ R\$ 0,49/i, docName + ' sem taxa Asaas 7-12x');
    assert.match(t, /Mercado Pago/i, docName + ' sem Mercado Pago');
    assert.match(t, /239,00/, docName + ' sem R$ 239,00');
    assert.match(t, /100/, docName + ' sem lote de 100 vagas');
    assert.match(t, /149,50/, docName + ' sem AirTag Founder R$ 149,50');
    assert.match(t, /499,50/, docName + ' sem kit AirTag Founder R$ 499,50');
    assert.doesNotMatch(t, /497/, docName + ' ainda contém 497');
    assert.doesNotMatch(t, /41,58/, docName + ' ainda contém 41,58');
    assert.doesNotMatch(t, /R\$ 499,00/, docName + ' ainda contém o plano antigo de R$ 499,00');
  }
});

await check('varredura de segredos: nenhuma chave/token no repositório', () => {
  const files = [...walk(path.join(ROOT, 'src')), path.join(ROOT, 'index.html'), ...walk(DIST)];
  const patterns = [/sk_live_[0-9a-zA-Z]{8,}/, /sk_test_[0-9a-zA-Z]{8,}/, /rk_live_/, /whsec_[0-9a-zA-Z]{8,}/, /ghp_[0-9a-zA-Z]{20,}/, /github_pat_/, /AKIA[0-9A-Z]{16}/, /AIza[0-9A-Za-z\-_]{30,}/, /-----BEGIN (RSA |EC )?PRIVATE KEY-----/, /xox[baprs]-/];
  const hits = [];
  for (const f of files) {
    const t = fs.readFileSync(f, 'utf8');
    for (const p of patterns) if (p.test(t)) hits.push(path.relative(ROOT, f) + ' ~ ' + p);
  }
  assert.equal(hits.length, 0, hits.join('\n'));
});

// ---------------------------------------------------------------- servidor estático
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.webp': 'image/webp' };
const server = http.createServer((req, res) => {
  let url = decodeURIComponent((req.url || '/').split('?')[0]);
  if (url.startsWith('/api/flights')) {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ liveProviders: [], offers: [], providers: [] }));
    return;
  }
  if (!url.startsWith(BASE)) { res.writeHead(404); res.end('nf'); return; }
  let rel = url.slice(BASE.length) || 'index.html';
  const file = path.join(DIST, rel);
  if (!file.startsWith(DIST) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end('nf'); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const PORT = server.address().port;
const ORIGIN = 'http://127.0.0.1:' + PORT + BASE;

function loadPlaywright() {
  const require = createRequire(import.meta.url);
  for (const c of ['playwright', 'playwright-core', '/usr/local/lib/pnpm/5/.pnpm/playwright@1.63.0-alpha-2026-08-31/node_modules/playwright', '/usr/local/lib/pnpm/5/.pnpm/playwright-core@1.59.1/node_modules/playwright-core']) {
    try { return require(c); } catch { /* tenta o próximo */ }
  }
  throw new Error('Playwright não encontrado');
}
function chromePath() {
  for (const c of ['/usr/bin/google-chrome', '/workspace/travel-tools/playwright-browsers/chromium-1255/chrome-linux/chrome', '/workspace/travel-tools/playwright-browsers/chromium-1255/chrome-linux64/chrome']) if (fs.existsSync(c)) return c;
  return undefined;
}

const { chromium } = loadPlaywright();
const browser = await chromium.launch({ executablePath: chromePath(), args: ['--no-sandbox'] });

function track(page) {
  const issues = { console: [], requests: [] };
  page.on('console', (m) => { if (m.type() === 'error') issues.console.push(m.text()); });
  page.on('pageerror', (e) => issues.console.push('pageerror: ' + e.message));
  page.on('requestfailed', (r) => {
    const err = r.failure() && r.failure().errorText;
    if (r.url().includes('favicon.svg') && err === 'net::ERR_ABORTED') return;
    issues.requests.push(r.url() + ' ' + err);
  });
  page.on('response', (r) => { if (r.status() >= 400) issues.requests.push(r.url() + ' ' + r.status()); });
  return issues;
}

async function overflow(page) {
  return page.evaluate(() => {
    const doc = document.documentElement;
    const wide = [...document.querySelectorAll('body *')].filter((el) => {
      const r = el.getBoundingClientRect();
      if (r.width === 0) return false;
      const cs = getComputedStyle(el);
      if (cs.position === 'fixed') return r.right > window.innerWidth + 1 || r.left < -1;
      return r.right > window.innerWidth + 1 && !el.closest('.compare-scroll, .suggestions');
    }).map((el) => el.tagName + '.' + el.className).slice(0, 5);
    return { scroll: doc.scrollWidth - window.innerWidth, wide };
  });
}

async function shot(page, name, fullPage = false) {
  if (!SCREENSHOT_DIR) return;
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(250);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, name), fullPage });
}

const TABS = [
  ['home', 'Seu Operador de Viagens'],
  ['ferramentas', 'Buscar voos'],
  ['comparar', 'Comparador de opções'],
  ['orcamento', 'Simulador de orçamento'],
  ['roteiro', 'Roteiro & Checklist Erro Zero'],
  ['premium', 'Premium'],
  ['airtag', 'Apple AirTag'],
  ['planos', 'Planos'],
  ['primeira-classe', 'Primeira Classe e Executiva'],
];

console.log('\n[3/3] Navegador (Playwright)');
for (const vp of [{ name: 'mobile', width: 390, height: 844 }, { name: 'desktop', width: 1440, height: 900 }]) {
  const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: 1, locale: 'pt-BR' });
  const page = await ctx.newPage();
  const issues = track(page);

  await check(vp.name + ': home abre em modo escuro por padrão', async () => {
    await page.goto(ORIGIN, { waitUntil: 'networkidle' });
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'dark');
    assert.equal(await page.evaluate(() => getComputedStyle(document.body).backgroundColor), 'rgb(0, 0, 0)');
  });

  for (const [tab, heading] of TABS) {
    await check(vp.name + ': aba #' + tab + ' renderiza sem overflow', async () => {
      await page.evaluate((t) => { window.location.hash = t; }, tab);
      await page.waitForTimeout(200);
      await page.getByRole('heading', { level: 1, name: new RegExp(heading) }).waitFor();
      const o = await overflow(page);
      assert.ok(o.scroll <= 0, 'scrollWidth excede em ' + o.scroll + 'px');
      assert.equal(o.wide.length, 0, 'elementos fora da tela: ' + o.wide.join(', '));
      const emoji = await page.evaluate(() => document.body.innerText);
      assert.doesNotMatch(emoji, EMOJI, 'emoji visível na aba ' + tab);
    });
  }

  await check(vp.name + ': Home abre com Assistente Buscador e gera links reais', async () => {
    await page.goto(ORIGIN, { waitUntil: 'networkidle' });
    await page.getByTestId('hero-search').waitFor();
    assert.equal(await page.getByRole('tab', { name: 'Voos' }).count(), 1);
    assert.equal(await page.getByRole('tab', { name: 'Hotéis' }).count(), 1);
    assert.equal(await page.getByRole('tab', { name: 'Roteiro' }).count(), 1);
    await page.getByTestId('hero-search').getByRole('button', { name: 'CNF → BOS' }).click();
    const google = page.getByTestId('hero-search-links').getByRole('link', { name: 'Google Flights' });
    await google.waitFor();
    const href = await google.getAttribute('href');
    assert.ok(href && href.startsWith('https://'), 'link real do Google Flights');
    assert.equal(await page.getByTestId('unified-offer').count(), 0, 'sem chave de API não pode aparecer preço');
    assert.equal(await page.getByTestId('hero-search-links').getByRole('link').count(), 4);
    await page.getByRole('tab', { name: 'Roteiro' }).click();
    await page.getByTestId('hero-roteiro').click();
    await page.getByRole('heading', { level: 1, name: /Roteiro/ }).waitFor();
  });

  await check(vp.name + ': ofertas ao vivo aparecem numa lista única, sem fonte e sem os 4 buscadores abertos', async () => {
    const providers = [
      ['google', 'Google Flights'], ['sky', 'Skyscanner'], ['kayak', 'Kayak'], ['kiwi', 'Kiwi.com'],
    ].map(([id, name]) => ({ id, name, sourceLabel: name, sourceColor: '#fff', url: 'https://example.com/' + id }));
    const offer = (id, source, sourceLabel, airline, price, extra = {}) => ({
      id, source, sourceLabel, sourceColor: '#fff', airline, departTime: '08:10', arriveTime: '20:40', durationMinutes: 800,
      stops: 1, price, currency: 'BRL', deepLink: 'https://example.com/offer/' + id, departureAt: '2027-02-10', returnAt: '2027-02-20', ...extra,
    });
    // Contexto próprio sem service worker, que interceptaria /api/flights e impediria o mock.
    const mockCtx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, locale: 'pt-BR', serviceWorkers: 'block' });
    const mockPage = await mockCtx.newPage();
    try {
      await mockPage.route('**/api/flights*', (route) => {
        const url = new URL(route.request().url());
        const depart = url.searchParams.get('departDate') || '2027-02-10';
        const back = url.searchParams.get('returnDate') || '2027-02-20';
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            liveProviders: ['google_flights', 'travelpayouts'],
            offers: [
              offer('a', 'travelpayouts', 'Aviasales / Travelpayouts', 'GOL', 3900, { isFlexibleDate: true, departureAt: '2027-03-06', returnAt: '2027-03-08' }),
              offer('b', 'google_flights', 'Google Flights', 'Copa Airlines', 4200, { isFlexibleDate: false, departureAt: depart, returnAt: back }),
            ],
            providers,
          }),
        });
      });
      await mockPage.goto(ORIGIN, { waitUntil: 'networkidle' });
      await mockPage.getByTestId('hero-search').getByRole('button', { name: 'CNF → BOS' }).click();
      await mockPage.getByTestId('unified-offer').first().waitFor({ timeout: 8000 });
      assert.equal(await mockPage.getByTestId('unified-offer').count(), 1);
      const text = await mockPage.getByTestId('unified-flight-results').innerText();
      assert.doesNotMatch(text, /Aviasales|Travelpayouts|Google Flights|Amadeus|Todas as fontes/);
      assert.equal(await mockPage.locator('.source-badge').count(), 0);
      assert.doesNotMatch(text, /GOL/);
      assert.match(text, /Copa Airlines/);
      assert.match(text, /Ver oferta/);
      assert.doesNotMatch(text, /Data próxima|Datas próximas/, 'não mostra datas próximas');
      assert.equal(await mockPage.getByTestId('hero-search-links').isVisible(), false, 'buscadores externos ficam recolhidos');
      await mockPage.getByText('Comparar também fora do site').click();
      assert.equal(await mockPage.getByTestId('hero-search-links').isVisible(), true);
      assert.equal(await mockPage.getByTestId('hero-search-links').getByRole('link').count(), 4);
      if (SCREENSHOT_DIR) {
        fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
        await mockPage.getByTestId('unified-flight-results').screenshot({ path: path.join(SCREENSHOT_DIR, 'unified-' + vp.name + '.png') });
      }
    } finally {
      await mockCtx.close();
    }
  });

  await check(vp.name + ': HeroSearch Só ida oculta a volta e gera links de ida', async () => {
    await page.goto(ORIGIN, { waitUntil: 'networkidle' });
    await page.getByTestId('hero-search').waitFor();
    await page.getByTestId('hero-trip-oneway').click();
    assert.equal(await page.locator('#hero-ret').count(), 0, 'campo Volta deve sumir em Só ida');
    assert.equal(await page.locator('#hero-dep').count(), 1);
    await page.getByTestId('hero-search').getByRole('button', { name: 'CNF → BOS' }).click();
    const links = page.getByTestId('hero-search-links');
    await links.getByRole('link', { name: 'Google Flights' }).waitFor();
    const sky = await links.getByRole('link', { name: 'Skyscanner' }).getAttribute('href');
    const kiwi = await links.getByRole('link', { name: 'Kiwi.com' }).getAttribute('href');
    const kayak = await links.getByRole('link', { name: 'Kayak' }).getAttribute('href');
    assert.ok(sky && /rtn=0/.test(sky) && !/\/\d{6}\/\d{6}\//.test(sky), 'Skyscanner só ida: ' + sky);
    assert.ok(kiwi && !/[?&]return=/.test(kiwi), 'Kiwi só ida: ' + kiwi);
    assert.ok(kayak && !/\/\d{4}-\d{2}-\d{2}\/\d{4}-\d{2}-\d{2}/.test(kayak), 'Kayak só ida: ' + kayak);
    await page.getByRole('radio', { name: 'Ida e volta' }).click();
    assert.equal(await page.locator('#hero-ret').count(), 1, 'campo Volta volta a aparecer');
  });

  await check(vp.name + ': seletor compacto de passageiros e hóspedes na Home', async () => {
    await page.goto(ORIGIN, { waitUntil: 'networkidle' });
    const hero = page.getByTestId('hero-search');
    await hero.waitFor();
    const trigger = page.getByTestId('hero-pax-trigger');
    assert.match(await trigger.innerText(), /1 passageiro/);
    assert.equal(await page.getByTestId('hero-pax-panel').count(), 0, 'painel fechado por padrão');
    await trigger.click();
    const panel = page.getByTestId('hero-pax-panel');
    await panel.waitFor();
    await panel.getByRole('button', { name: 'Aumentar Adultos' }).click();
    await panel.getByRole('button', { name: 'Aumentar Crianças' }).click();
    await panel.getByRole('button', { name: 'Aumentar Bebês de colo' }).click();
    assert.match(await trigger.innerText(), /2 adultos · 1 criança · 1 bebê/);
    const box = await panel.boundingBox();
    assert.ok(box && box.x >= 0 && box.x + box.width <= vp.width + 1, 'painel cabe na largura da tela');
    if (SCREENSHOT_DIR) {
      fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
      await hero.screenshot({ path: path.join(SCREENSHOT_DIR, 'pax-' + vp.name + '.png') });
    }
    await panel.getByRole('button', { name: 'Concluir' }).click();
    assert.equal(await page.getByTestId('hero-pax-panel').count(), 0);
    const seen = [];
    const onReq = (req) => { if (req.url().includes('/api/flights')) seen.push(req.url()); };
    page.on('request', onReq);
    await hero.getByRole('button', { name: 'CNF → BOS' }).click();
    await page.waitForTimeout(500);
    page.off('request', onReq);
    assert.ok(seen.some((u) => /[?&]adults=2(&|$)/.test(u) && /[?&]children=1(&|$)/.test(u) && /[?&]infants=1(&|$)/.test(u)), 'busca envia adultos, crianças e bebês: ' + seen.join(' '));
    await hero.getByRole('tab', { name: 'Hotéis' }).click();
    const guests = page.getByTestId('hero-guests-trigger');
    assert.match(await guests.innerText(), /2 hóspedes · 1 quarto/);
    await guests.click();
    const gp = page.getByTestId('hero-guests-panel');
    await gp.waitFor();
    await gp.getByRole('button', { name: 'Aumentar Quartos' }).click();
    await gp.getByRole('button', { name: 'Aumentar Crianças' }).click();
    assert.match(await guests.innerText(), /3 hóspedes · 2 quartos/);
    await gp.getByRole('button', { name: 'Concluir' }).click();
    await hero.getByRole('tab', { name: 'Voos' }).click();
  });

  await check(vp.name + ': datas Ida/Volta da Home não se sobrepõem e Volta nunca fica antes da Ida', async () => {
    await page.goto(ORIGIN, { waitUntil: 'networkidle' });
    const hero = page.getByTestId('hero-search');
    await hero.waitFor();
    const card = await hero.boundingBox();
    const ida = page.locator('#hero-dep');
    const volta = page.locator('#hero-ret');
    assert.equal(await page.locator('#hero-dep[type="date"], #hero-ret[type="date"]').count(), 0, 'sem input date nativo na Home');
    const idaBox = await ida.boundingBox();
    const voltaBox = await volta.boundingBox();
    assert.ok(idaBox && voltaBox && card, 'campos de data visíveis');
    assert.ok(idaBox.x + idaBox.width <= voltaBox.x + 0.5, 'Ida e Volta não podem se sobrepor: ' + JSON.stringify({ idaBox, voltaBox }));
    assert.ok(voltaBox.x + voltaBox.width <= card.x + card.width + 0.5, 'Volta não pode vazar do card: ' + JSON.stringify({ voltaBox, card }));
    const o = await overflow(page);
    assert.ok(o.scroll <= 0, 'overflow horizontal ' + o.scroll);
    assert.match(await ida.innerText(), /^\d{1,2} [a-z]{3} \d{4}$/, 'data em português: ' + await ida.innerText());

    const goToMonth = async (iso) => {
      const sheet = page.getByTestId('date-picker');
      for (let i = 0; i < 24; i++) {
        if (await sheet.locator('td[data-day="' + iso + '"]').count()) return;
        await sheet.locator('.rdp-button_next').click();
      }
      throw new Error('mês de ' + iso + ' não encontrado');
    };
    const clickDay = async (iso) => { await goToMonth(iso); await page.getByTestId('date-picker').locator('td[data-day="' + iso + '"] button').click(); };

    await ida.click();
    const sheet = page.getByTestId('date-picker');
    await sheet.waitFor();
    const sheetBox = await sheet.boundingBox();
    assert.ok(sheetBox && sheetBox.x >= -0.5 && sheetBox.x + sheetBox.width <= vp.width + 0.5, 'calendário cabe na tela');
    const ov = await overflow(page);
    assert.ok(ov.scroll <= 0, 'calendário sem overflow horizontal ' + ov.scroll);
    if (SCREENSHOT_DIR) {
      fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'calendar-' + vp.name + '.png') });
    }
    await clickDay('2027-03-27');
    await clickDay('2027-03-11');
    assert.match(await page.getByTestId('date-picker-summary').innerText(), /11 mar 2027/);
    await clickDay('2027-03-31');
    await page.getByTestId('date-picker-apply').click();
    await sheet.waitFor({ state: 'detached' });
    const dep = await ida.getAttribute('data-value');
    const ret = await volta.getAttribute('data-value');
    assert.equal(dep, '2027-03-11');
    assert.equal(ret, '2027-03-31');
    assert.ok(ret >= dep, 'Volta (' + ret + ') não pode ficar antes da Ida (' + dep + ')');

    await volta.click();
    await sheet.waitFor();
    await clickDay('2027-04-10');
    await clickDay('2027-04-02');
    await clickDay('2027-04-17');
    await page.getByTestId('date-picker-apply').click();
    await sheet.waitFor({ state: 'detached' });
    assert.equal(await ida.getAttribute('data-value'), '2027-04-02');
    assert.equal(await volta.getAttribute('data-value'), '2027-04-17');

    await hero.getByTestId('hero-trip-oneway').click();
    assert.equal(await page.locator('#hero-ret').count(), 0);
    await ida.click();
    await sheet.waitFor();
    await clickDay('2027-05-05');
    await page.getByTestId('date-picker-apply').click();
    await sheet.waitFor({ state: 'detached' });
    assert.equal(await ida.getAttribute('data-value'), '2027-05-05');
    await page.getByRole('radio', { name: 'Ida e volta' }).click();

    await hero.getByRole('tab', { name: 'Hotéis' }).click();
    const cin = page.locator('#hero-cin');
    const cout = page.locator('#hero-cout');
    await cin.click();
    await sheet.waitFor();
    await clickDay('2027-06-15');
    await clickDay('2027-06-15');
    assert.equal(await page.getByTestId('date-picker-apply').isDisabled(), true, 'check-out no mesmo dia não pode ser aplicado');
    await clickDay('2027-06-18');
    await page.getByTestId('date-picker-apply').click();
    await sheet.waitFor({ state: 'detached' });
    assert.equal(await cin.getAttribute('data-value'), '2027-06-15');
    assert.equal(await cout.getAttribute('data-value'), '2027-06-18');
    const cinBox = await cin.boundingBox();
    const coutBox = await cout.boundingBox();
    const card2 = await hero.boundingBox();
    assert.ok(cinBox.x + cinBox.width <= coutBox.x + 0.5, 'Check-in e Check-out não podem se sobrepor');
    assert.ok(coutBox.x + coutBox.width <= card2.x + card2.width + 0.5, 'Check-out não pode vazar do card');
    await page.keyboard.press('Escape');
    await hero.getByRole('tab', { name: 'Voos' }).click();
  });

  await check(vp.name + ': busca de aeroportos tolera acento, erro de digitação e aeroportos do mundo', async () => {
    await page.goto(ORIGIN, { waitUntil: 'networkidle' });
    const hero = page.getByTestId('hero-search');
    await hero.waitFor();
    const origin = hero.getByRole('combobox', { name: 'Origem' });
    for (const [q, iata] of [['sao paulo', 'GRU'], ['flloripa', 'FLN'], ['belem', 'BEL'], ['bostn', 'BOS'], ['KEF', 'KEF'], ['zurique', 'ZRH']]) {
      await origin.fill(q);
      const first = hero.locator('.suggestions [role="option"]').first();
      await first.waitFor();
      assert.match(await first.innerText(), new RegExp('\\b' + iata + '\\b'), q + ' deveria sugerir ' + iata + ' primeiro: ' + await first.innerText());
    }
    await origin.fill('KEF');
    await hero.locator('.suggestions [role="option"]').first().click();
    assert.match(await origin.inputValue(), /KEF/);
  });

  await check(vp.name + ': Home limpa: simulador ANAC abre, troca cenários e leva ao Lote Fundador', async () => {
    await page.goto(ORIGIN, { waitUntil: 'networkidle' });
    await page.getByTestId('home-showcase').waitFor();
    const o = await overflow(page);
    assert.ok(o.scroll <= 0, 'Home com overflow horizontal ' + o.scroll);
    const value = await page.getByTestId('home-founder-value').innerText();
    assert.match(value, /R\$ 89,50/);
    assert.match(value, /7 dias de garantia/);
    assert.match(await page.getByTestId('landing-founder-anchor').innerText(), /12x de R\$ 19,92/);
    assert.match(await page.getByTestId('home-bento').innerText(), /Atendimento direto com advogado parceiro dedicado aos membros/);
    assert.equal(await page.getByTestId('anac-modal').count(), 0);
    await page.getByTestId('home-anac-trigger').click();
    const modal = page.getByTestId('anac-modal');
    await modal.waitFor();
    const box = await modal.boundingBox();
    assert.ok(box && box.x >= -0.5 && box.x + box.width <= vp.width + 0.5, 'modal cabe na tela');
    const rights = page.getByTestId('anac-rights');
    assert.match(await rights.innerText(), /Alimentação adequada/);
    await page.getByTestId('anac-scenario-delay-4').click();
    assert.match(await rights.innerText(), /hospedagem com transporte/);
    await page.getByTestId('anac-scenario-cancel').click();
    assert.match(await rights.innerText(), /Reacomodação imediata/);
    await page.getByTestId('anac-scenario-baggage').click();
    assert.match(await rights.innerText(), /RIB/);
    assert.doesNotMatch(await modal.innerText(), /Assessoria Jurídica|Consultoria jurídica gratuita|advogado do Operador/i);
    const ov = await overflow(page);
    assert.ok(ov.scroll <= 0, 'modal com overflow horizontal ' + ov.scroll);
    if (SCREENSHOT_DIR) {
      fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'anac-' + vp.name + '.png') });
    }
    await page.keyboard.press('Escape');
    await modal.waitFor({ state: 'detached' });
    await page.getByTestId('home-anac-trigger').click();
    await modal.waitFor();
    await page.getByTestId('anac-close').click();
    await modal.waitFor({ state: 'detached' });
    await page.getByTestId('home-anac-trigger').click();
    await modal.waitFor();
    await page.getByTestId('anac-backdrop').click({ position: { x: 5, y: 5 } });
    await modal.waitFor({ state: 'detached' });
    await page.getByTestId('home-anac-trigger').click();
    await modal.waitFor();
    assert.match(await page.getByTestId('anac-founder-cta').innerText(), /Garantir Lote Fundador \(R\$ 239\/ano\)/);
    await page.getByTestId('anac-founder-cta').click();
    await modal.waitFor({ state: 'detached' });
    await page.getByRole('heading', { level: 1, name: /Planos/ }).waitFor();
  });

  await check(vp.name + ': Planos mostra Quanto custaria contratar separado, garantia de 7 dias e simulador ANAC', async () => {
    await page.goto(ORIGIN + '#planos', { waitUntil: 'networkidle' });
    const block = page.getByTestId('separate-cost');
    await block.waitFor();
    const txt = await block.innerText();
    assert.match(txt, /Quanto custaria contratar separado/);
    assert.match(txt, /R\$ 192 a R\$ 550\/ano/);
    assert.match(txt, /R\$ 229 a R\$ 469\/ano/);
    assert.match(txt, /R\$ 149,50/);
    assert.match(txt, /Mais de R\$ 570\/ano separado/);
    assert.match(txt, /R\$ 239\/ano no Lote Fundador \(12x R\$ 19,92\)/);
    assert.match(await page.getByTestId('founder-guarantee').innerText(), /Lote Fundador · 100 vagas com preço congelado · 7 dias de garantia incondicional/);
    const o = await overflow(page);
    assert.ok(o.scroll <= 0, 'Planos com overflow horizontal ' + o.scroll);
    assert.equal(o.wide.length, 0, 'elementos fora da tela: ' + o.wide.join(', '));
    if (SCREENSHOT_DIR) await block.screenshot({ path: path.join(SCREENSHOT_DIR, 'separate-cost-' + vp.name + '.png') });
    await page.getByTestId('plans-anac-trigger').click();
    const modal = page.getByTestId('anac-modal');
    await modal.waitFor();
    await page.getByTestId('anac-founder-cta').click();
    await modal.waitFor({ state: 'detached' });
    assert.match(page.url(), /#planos/);
  });

  await check(vp.name + ': navegação ' + (vp.name === 'mobile' ? 'superior com menu' : 'superior') + ' visível', async () => {
    assert.ok(await page.locator('.topbar').isVisible());
    const blur = await page.evaluate(() => getComputedStyle(document.querySelector('.topbar')).backdropFilter || getComputedStyle(document.querySelector('.topbar')).webkitBackdropFilter);
    assert.match(blur, /blur\(20px\)/);
    if (vp.name === 'mobile') {
      assert.equal(await page.locator('.bottomnav').count(), 0);
      await page.getByTestId('nav-menu').click();
      await page.getByTestId('menu-drawer').waitFor();
      await page.getByTestId('nav-menu').click();
    } else {
      assert.ok(await page.locator('.topnav').isVisible());
    }
  });

  await check(vp.name + ': #planos alterna mensal/anual e atualiza preço', async () => {
    await page.evaluate(() => { window.location.hash = 'planos'; });
    await page.getByTestId('plan-pro').waitFor();
    const annual = await page.getByTestId('pro-price').innerText();
    await page.getByTestId('cycle-monthly').click();
    const monthly = await page.getByTestId('pro-price').innerText();
    assert.notEqual(annual.replace(/\s/g, ''), monthly.replace(/\s/g, ''));
    assert.equal(await page.getByTestId('cycle-monthly').getAttribute('aria-checked'), 'true');
    await page.getByTestId('cycle-annual').click();
    assert.equal((await page.getByTestId('pro-price').innerText()).replace(/\s/g, ''), annual.replace(/\s/g, ''));
    assert.match(await page.getByTestId('save-badge').innerText(), /−\d+%/);
  });

  await check(vp.name + ': #planos exibe Gratuito, Pro R$ 239 à vista e Founder 100 vagas com AirTag 50% OFF, OAB-safe e travas de segurança', async () => {
    await page.evaluate(() => { window.location.hash = 'planos'; });
    await page.getByTestId('plan-free').waitFor();
    await page.getByTestId('plan-pro').waitFor();
    await page.getByTestId('plan-founder').waitFor();

    const bodyTxt = await page.locator('.plans-page').innerText();
    assert.match(bodyTxt, /239,00/);
    assert.match(bodyTxt, /358,80/);
    assert.match(bodyTxt, /119,80/);
    assert.match(bodyTxt, /33% OFF/);
    assert.match(bodyTxt, /100/);
    assert.match(bodyTxt, /Apple AirTag/);
    assert.match(bodyTxt, /149,50/);
    assert.match(bodyTxt, /499,50/);
    assert.match(bodyTxt, /50% OFF/);
    assert.match(bodyTxt, /mais de 2x/);
    assert.match(bodyTxt, /Resolução ANAC 400/);
    assert.doesNotMatch(bodyTxt, /R\$\s*499,00/);
    assert.doesNotMatch(bodyTxt, /41,58/);
    assert.doesNotMatch(bodyTxt, /Moto Tag 2/);

    const cardInputs = await page.locator('input[autocomplete*="cc-"], input[name*="card" i], input[name*="cvv" i], input[placeholder*="cartão" i]').count();
    assert.equal(cardInputs, 0, 'nenhum input de cartão permitido');
    for (const m of ['asaas', 'mercadopago', 'crypto', 'xmoney']) {
      assert.equal(await page.getByTestId('pay-' + m).isDisabled(), true, 'pay-' + m + ' deve estar desabilitado');
      assert.equal(await page.getByTestId('founder-pay-' + m).isDisabled(), true, 'founder-pay-' + m + ' deve estar desabilitado');
    }
    assert.match(await page.getByTestId('online-payment-inactive').innerText(), /Pagamento online ainda não está ativo/i);
    assert.match(await page.getByTestId('checkout-confirmation-notice').innerText(), /Nenhuma cobrança ocorre sem confirmação explícita do valor no checkout/i);

    assert.match(bodyTxt, /Apoio em problemas com o voo/);
    assert.match(await page.getByTestId('pro-annual-apoio').innerText(), /Apoio em problemas com o voo/);
    const anchor = await page.getByTestId('founder-anchor').innerText();
    assert.match(anchor, /358,80/);
    assert.match(anchor, /239,00/);
    assert.match(await page.getByTestId('founder-anchor-save').innerText(), /119,80/);
    assert.match(await page.getByTestId('founder-anchor-save').innerText(), /33% OFF/);
    const impact = await page.getByTestId('founder-airtag-benefit').innerText();
    assert.match(impact, /Apoio em problemas com o voo/);
    assert.match(impact, /100 primeiros Founder/);
    assert.match(impact, /149,50/);
    assert.match(impact, /499,50/);
    assert.match(impact, /mais de 2x/);
    assert.match(await page.getByTestId('oab-disclaimer').innerText(), /Não é escritório de advocacia/);
    assert.match(await page.getByTestId('oab-disclaimer').innerText(), /ANAC 400/);
    assert.doesNotMatch(bodyTxt, /Assessoria Jurídica|Consultoria jurídica gratuita|advogado do Operador|comissão|497/i);

    await page.getByTestId('pro-cta').click();
    const modal = page.getByTestId('concierge-modal');
    await modal.waitFor();
    const txt = await modal.innerText();
    assert.match(txt, /Acesso antecipado/i);
    assert.match(txt, /100 primeiros Founder/);
    assert.doesNotMatch(txt, /localStorage|Stripe|Prévia/);
    await page.getByTestId('lead-email').click();
    await page.getByRole('alert').filter({ hasText: 'Informe seu nome' }).waitFor();
    await page.locator('#wn').fill('Lucas');
    await page.locator('#we').fill('lucas@exemplo.com');
    await page.keyboard.press('Escape');
    await modal.waitFor({ state: 'detached' });

    await page.getByTestId('founder-cta').click();
    await modal.waitFor();
    const founderModal = await modal.innerText();
    assert.match(founderModal, /239,00/);
    assert.match(founderModal, /100 vagas/);
    assert.match(founderModal, /149,50/);
    await page.keyboard.press('Escape');
    await modal.waitFor({ state: 'detached' });
  });

  await check(vp.name + ': #luxo apresenta Primeira Classe/Executiva, CTA VIP sem WhatsApp e e-mail oficial', async () => {
    await page.goto(ORIGIN + '#primeira-classe', { waitUntil: 'networkidle' });
    await page.getByTestId('luxury-page').waitFor();
    const txt = await page.getByTestId('luxury-page').innerText();
    assert.match(txt, /Primeira Classe e Executiva/);
    assert.match(txt, /até 70%/i);
    assert.match(txt, /Estados Unidos/i);
    assert.match(txt, /Europa/i);
    assert.match(txt, /Oriente Médio/i);
    assert.match(txt, /Ásia/i);
    assert.match(txt, /Erro Zero/i);
    assert.doesNotMatch(txt, /Prévia|Em breve|A definir|localStorage|Stripe/);
    const cta = page.getByTestId('luxury-whatsapp');
    assert.equal(await cta.getAttribute('href'), 'mailto:direto@operadordeviagens.com?subject=Cota%C3%A7%C3%A3o%20de%20Primeira%20Classe%20%2F%20Executiva&body=' + encodeURIComponent('Olá! Quero cotar passagem de Primeira Classe ou Executiva em rota internacional, com até 70% de desconto. Pode me enviar as opções com conferência Erro Zero?'));
    await cta.click();
    const vip = page.getByTestId('luxury-vip-modal');
    await vip.waitFor();
    const vipMail = await page.getByTestId('luxury-vip-email').getAttribute('href');
    assert.match(vipMail, /^mailto:direto@operadordeviagens\.com\?/);
    assert.match(decodeURIComponent(vipMail), /Primeira Classe/);
    await page.keyboard.press('Escape');
    await vip.waitFor({ state: 'detached' });
    assert.match(await page.getByTestId('footer-contact').innerText(), /direto@operadordeviagens\.com/);
    await page.goto(ORIGIN, { waitUntil: 'networkidle' });
    await page.getByTestId('home-luxury-teaser').click();
    await page.getByTestId('luxury-page').waitFor();
    assert.equal(await page.evaluate(() => location.hash), '#primeira-classe');
  });

  await check(vp.name + ': #planos reconhece UTM e cupom (?utm_source=embalagem&cupom=VIAJANTE)', async () => {
    await page.goto(ORIGIN + '?utm_source=embalagem&cupom=VIAJANTE#planos', { waitUntil: 'networkidle' });
    const pill = page.getByTestId('promo-pill');
    await pill.waitFor();
    const pTxt = await pill.innerText();
    assert.match(pTxt, /VIAJANTE/);
    assert.match(pTxt, /embalagem/);
    await page.goto(ORIGIN + '#planos', { waitUntil: 'networkidle' });
  });

  await check(vp.name + ': #loja exibe SKUs com preços exatos, AirTag Founder 50% OFF e abre Concierge', async () => {
    await page.evaluate(() => { window.location.hash = 'loja'; });
    await page.getByTestId('store-grid').waitFor();
    const sTxt = await page.getByTestId('store-grid').innerText();
    for (const expected of ['Tech Pouch organizador de cabos', '59,90', 'Kit organizador de mala (6 peças)', '69,90', 'Kit necessaire impermeável (3 peças)', '64,90', 'Porta-passaporte PU minimalista', '89,90', 'Apple AirTag (1 unidade)', '299,00', '149,50', 'Apple AirTag (kit com 4 unidades)', '999,00', '499,50']) {
      assert.ok(sTxt.includes(expected), 'faltando em #loja: ' + expected);
    }
    const note = await page.getByTestId('store-founder-note').innerText();
    assert.match(note, /100 primeiros/);
    assert.match(note, /239,00/);
    assert.match(note, /149,50/);
    assert.match(note, /499,50/);
    const onePrice = await page.getByTestId('store-price-airtag-1').innerText();
    const kitPrice = await page.getByTestId('store-price-airtag-4').innerText();
    assert.match(onePrice, /299,00/);
    assert.match(onePrice, /149,50/);
    assert.match(onePrice, /Pro Anual Founder/);
    assert.match(kitPrice, /999,00/);
    assert.match(kitPrice, /499,50/);
    assert.match(kitPrice, /Pro Anual Founder/);
    assert.match(await page.getByTestId('store-founder-price-airtag-1').innerText(), /Exclusivo para os 100 primeiros Founder/);
    assert.match(await page.getByTestId('store-founder-price-airtag-4').innerText(), /Exclusivo para os 100 primeiros Founder/);
    await page.getByTestId('store-founder-cta-airtag-1').click();
    await page.getByTestId('plan-founder').waitFor();
    await page.evaluate(() => { window.location.hash = 'loja'; });
    await page.getByTestId('store-grid').waitFor();
    assert.doesNotMatch(await page.locator('.store-page').innerText(), /R\$\s*499,00|Fundador \+ Rastreador|10 vagas/);
    const cardInputs = await page.locator('input[autocomplete*="cc-"], input[name*="card" i], input[name*="cvv" i]').count();
    assert.equal(cardInputs, 0);
    await page.getByTestId('store-cta-tech-pouch').click();
    const sModal = page.getByTestId('store-modal');
    await sModal.waitFor();
    assert.match(await sModal.innerText(), /Tech Pouch/);
    await page.keyboard.press('Escape');
    await sModal.waitFor({ state: 'detached' });
  });

  await check(vp.name + ': Premium Lifestyle em um único card com cupom OPERADOR, Instagram e transparência Erro Zero', async () => {
    await page.evaluate(() => { window.location.hash = 'premium'; });
    const section = page.getByTestId('partner-section');
    await section.waitFor();
    const card = page.getByTestId('partner-premium-lifestyle');
    await card.scrollIntoViewIfNeeded();
    assert.ok(await card.isVisible());
    const txt = await section.innerText();
    for (const expected of ['Premium Lifestyle', 'Carros e iates de luxo em Miami e Orlando.', 'OPERADOR', 'Ver no Instagram']) {
      assert.ok(txt.includes(expected), 'faltando no parceiro: ' + expected);
    }
    assert.equal(await section.locator('article').count(), 1);
    assert.equal(await section.locator('img').count(), 1);
    assert.equal(await page.getByTestId('premium-hero-image').evaluate(async (img) => { await img.decode(); return img.naturalWidth > 0; }), true);
    assert.equal((txt.match(/Miami/g) || []).length, 1, 'texto duplicado no Premium');
    assert.equal(await page.getByTestId('partner-badge').count(), 0);
    assert.equal(await page.locator('[data-testid^="premium-brand-"]').count(), 0);
    assert.equal(await section.locator('ul').count(), 0);
    assert.doesNotMatch(txt, /Audi Q8|Porsche 911|Mercedes AMG SL55|Mustang V8|Lamborghini Urus|Iates em Miami|Villa Playita/);
    assert.equal((await page.getByTestId('partner-coupon-code').innerText()).trim(), 'OPERADOR');
    assert.match(await page.getByTestId('partner-coupon-copy').innerText(), /Copiar/);
    assert.doesNotMatch(await page.getByTestId('partner-coupon').innerText(), /%|desconto/i);

    const instagram = page.getByTestId('partner-instagram');
    assert.equal(await section.locator('a').count(), 1);
    assert.ok(await instagram.isVisible());
    assert.match(await instagram.innerText(), /Ver no Instagram/);
    assert.equal(await instagram.getAttribute('href'), 'https://www.instagram.com/premiumlifestyle.us/');
    assert.equal(await instagram.getAttribute('target'), '_blank');
    assert.match(await instagram.getAttribute('rel'), /noopener/);

    const disc = page.getByTestId('partner-disclaimer');
    assert.ok(await disc.isVisible());
    assert.match(await disc.innerText(), /Parceiro independente/i);

    // botão copiar cupom
    await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(ORIGIN).origin }).catch(() => {});
    await page.getByTestId('partner-coupon-copy').click();
    await page.getByTestId('partner-coupon-copy').filter({ hasText: 'Copiado!' }).waitFor({ timeout: 3000 });
    const clip = await page.evaluate(() => navigator.clipboard.readText()).catch(() => null);
    if (clip !== null) assert.equal(clip, 'OPERADOR');

    if (vp.name === 'mobile') {
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(100);
      assert.ok(await page.getByTestId('operador-chat-open').isVisible());
      const spacing = await page.evaluate(() => {
        const fabRect = document.querySelector('[data-testid="operador-chat-open"]').getBoundingClientRect();
        const cardRect = document.querySelector('.premium-hero').getBoundingClientRect();
        const dock = getComputedStyle(document.body, '::after');
        return { fabTop: fabRect.top, cardBottom: cardRect.bottom, dockHeight: parseFloat(dock.height), dockPosition: dock.position, viewport: window.innerHeight };
      });
      assert.equal(spacing.dockPosition, 'fixed');
      assert.ok(spacing.viewport - spacing.dockHeight <= spacing.fabTop, 'área do Robô não cobre a altura do botão');
      assert.ok(spacing.cardBottom <= spacing.fabTop, 'Robô cobre o card Premium');
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      await page.waitForTimeout(150);
      const endSpacing = await page.evaluate(() => {
        const fabRect = document.querySelector('[data-testid="operador-chat-open"]').getBoundingClientRect();
        const last = [...document.querySelectorAll('.footer a, .footer button')].pop().getBoundingClientRect();
        return { fabTop: fabRect.top, lastBottom: last.bottom };
      });
      assert.ok(endSpacing.lastBottom <= endSpacing.fabTop, 'Robô cobre o fim da página');
      await page.evaluate(() => window.scrollTo(0, 0));
    }

    // aba Premium própria; some da busca e não entra na navegação principal
    assert.equal(await page.getByTestId('tool-premium').getAttribute('aria-selected'), 'true');
    await page.evaluate(() => { window.location.hash = 'ferramentas'; });
    await page.waitForTimeout(150);
    assert.equal(await page.getByTestId('partner-section').count(), 0, 'Premium não deve ficar empilhado na busca');
    await page.evaluate(() => { window.location.hash = 'premium'; });
    await page.getByTestId('partner-section').waitFor();
    assert.equal(await page.locator('.topnav button, .menu-drawer button').filter({ hasText: /Parceiro/ }).count(), 0);
    const o = await overflow(page);
    assert.ok(o.scroll <= 0, 'overflow ' + o.scroll);
    if (SCREENSHOT_DIR) {
      await card.scrollIntoViewIfNeeded();
      await shot(page, 'parceiro-' + vp.name + '-dark.png');
      await page.getByTestId('theme-toggle').click();
      await page.waitForTimeout(250);
      await card.scrollIntoViewIfNeeded();
      await shot(page, 'parceiro-' + vp.name + '-light.png');
      await page.getByTestId('theme-toggle').click();
      await page.waitForTimeout(200);
    }
  });

  await check(vp.name + ': #loja continua limpa (sem card de parceiro) com 6 SKUs', async () => {
    await page.evaluate(() => { window.location.hash = 'airtag'; });
    await page.getByTestId('store-grid').waitFor();
    assert.equal(await page.locator('.store-card').count(), 6);
    assert.equal(await page.getByTestId('partner-section').count(), 0);
    await page.evaluate(() => { window.location.hash = 'ferramentas'; });
  });

  await check(vp.name + ': FAQ expande', async () => {
    await page.evaluate(() => { window.location.hash = 'planos'; });
    const d = page.locator('.faq-item').first();
    await d.locator('summary').click();
    assert.ok(await d.evaluate((el) => el.open));
  });

  if (vp.name === 'mobile') {
    await page.evaluate(() => { window.location.hash = 'planos'; });
    await page.waitForTimeout(250);
    await shot(page, 'planos-mobile-dark.png', true);
    await page.evaluate(() => { window.location.hash = 'loja'; });
    await page.waitForTimeout(250);
    await shot(page, 'loja-mobile-dark.png', true);
    await page.getByTestId('theme-toggle').click();
    await page.waitForTimeout(250);
    await shot(page, 'loja-mobile-light.png', true);
    await page.getByTestId('theme-toggle').click();
    await page.waitForTimeout(200);
  } else {
    await page.evaluate(() => { window.location.hash = 'planos'; });
    await page.waitForTimeout(250);
    await shot(page, 'planos-desktop-dark.png', true);
    await page.evaluate(() => { window.location.hash = 'loja'; });
    await page.waitForTimeout(250);
    await shot(page, 'loja-desktop-dark.png', true);
    await page.getByTestId('theme-toggle').click();
    await page.waitForTimeout(250);
    await shot(page, 'loja-desktop-light.png', true);
    await page.getByTestId('theme-toggle').click();
    await page.waitForTimeout(200);
  }

  await check(vp.name + ': comparador mostra selos e busca gera links', async () => {
    await page.evaluate(() => { window.location.hash = 'ferramentas'; });
    await page.getByRole('button', { name: 'CNF → BOS' }).click();
    await page.getByText('Google Flights').first().waitFor();
    await page.evaluate(() => { window.location.hash = 'comparar'; });
    await page.locator('#qn').fill('Companhia A');
    await page.locator('#qp').fill('4.850,00');
    await page.getByRole('button', { name: /Adicionar ao comparador/ }).click();
    await page.locator('#qn').fill('Companhia B');
    await page.locator('#qp').fill('5.100,00');
    await page.locator('.check-inline input').check();
    await page.getByRole('button', { name: /Adicionar ao comparador/ }).click();
    await page.getByText('Mais barato').first().waitFor();
    await page.getByText('Melhor custo-benefício').first().waitFor();
    const o = await overflow(page);
    assert.ok(o.scroll <= 0, 'overflow ' + o.scroll);
    if (vp.name === 'mobile') {
      await page.locator('.compare-grid').scrollIntoViewIfNeeded();
      await page.evaluate(() => { const el = document.querySelector('.compare-grid'); const y = el.getBoundingClientRect().top + window.scrollY - 150; window.scrollTo(0, y); });
      await page.waitForTimeout(250);
      if (SCREENSHOT_DIR) await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'comparar-mobile.png') });
    }
  });

  await check(vp.name + ': alternância claro/escuro', async () => {
    await page.evaluate(() => { window.location.hash = 'home'; });
    await page.getByTestId('theme-toggle').click();
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'light');
    await page.waitForTimeout(300);
    if (vp.name === 'mobile') await shot(page, 'home-light-mobile.png');
    await page.reload({ waitUntil: 'networkidle' });
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'light', 'tema claro persiste');
    await page.getByTestId('theme-toggle').click();
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'dark');
  });

  await check(vp.name + ': "Limpar" saiu do topo e pede confirmação no rodapé', async () => {
    assert.equal(await page.locator('.topbar').getByText('Limpar').count(), 0);
    await page.getByTestId('reset-open').click();
    await page.getByTestId('reset-confirm').waitFor();
    await page.getByRole('button', { name: 'Cancelar' }).click();
    await page.evaluate(() => { window.location.hash = 'comparar'; });
    assert.equal(await page.locator('.quote').count(), 2, 'cancelar mantém os dados');
    await page.evaluate(() => { window.location.hash = 'buscar'; });
    await page.getByTestId('reset-open').click();
    await page.getByTestId('reset-confirm').click();
    await page.evaluate(() => { window.location.hash = 'comparar'; });
    assert.equal(await page.locator('.quote').count(), 0, 'confirmar apaga');
  });

  await check(vp.name + ': zero erros de console e zero falhas de rede', () => {
    assert.deepEqual(issues.console, []);
    assert.deepEqual(issues.requests, []);
  });
  await ctx.close();
}

// datas antigas salvas
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'pt-BR' });
  const page = await ctx.newPage();
  const issues = track(page);
  await check('datas salvas no passado são atualizadas para hoje+30 / hoje+40', async () => {
    await page.goto(ORIGIN + '#ferramentas', { waitUntil: 'networkidle' });
    await page.evaluate(() => {
      const s = JSON.parse(localStorage.getItem('odv:state:v1'));
      s.flight.departDate = '2025-01-10'; s.flight.returnDate = '2025-01-20';
      s.hotel.checkin = '2025-01-10'; s.hotel.checkout = '2025-01-20';
      localStorage.setItem('odv:state:v1', JSON.stringify(s));
    });
    await page.reload({ waitUntil: 'networkidle' });
    const dep = await page.locator('#dep').getAttribute('data-value');
    const ret = await page.locator('#ret').getAttribute('data-value');
    const expected = await page.evaluate(() => {
      const iso = (n) => { const d = new Date(); d.setDate(d.getDate() + n); const p = (x) => String(x).padStart(2, '0'); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); };
      return [iso(30), iso(40)];
    });
    assert.equal(dep, expected[0]);
    assert.equal(ret, expected[1]);
  });
  await check('datas antigas: zero erros de console', () => { assert.deepEqual(issues.console, []); });
  await ctx.close();
}


function pngSize(file) {
  const buf = fs.readFileSync(file);
  assert.equal(buf.toString('ascii', 1, 4), 'PNG', file + ' não é PNG');
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

await check('PWA: manifesto instalável, ícones 192/512 e service worker sem cache de API', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(DIST, 'manifest.webmanifest'), 'utf8'));
  assert.equal(manifest.name, 'Operador de Viagens');
  assert.equal(manifest.short_name, 'Operador');
  assert.equal(manifest.start_url, '/');
  assert.equal(manifest.display, 'standalone');
  assert.ok(manifest.theme_color);
  assert.ok(manifest.background_color);
  const sizes = (manifest.icons || []).map((icon) => icon.sizes);
  assert.ok(sizes.includes('192x192'), 'faltando ícone 192');
  assert.ok(sizes.includes('512x512'), 'faltando ícone 512');
  for (const [rel, size] of [['icons/icon-192.png', 192], ['icons/icon-512.png', 512], ['icons/icon-180.png', 180], ['icons/icon-maskable-512.png', 512]]) {
    const file = path.join(DIST, rel);
    assert.ok(fs.existsSync(file), 'faltando ' + rel);
    const dim = pngSize(file);
    assert.equal(dim.width, size, rel + ' largura');
    assert.equal(dim.height, size, rel + ' altura');
  }
  const html = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');
  assert.match(html, /rel="manifest"/);
  assert.match(html, /apple-touch-icon/);
  assert.match(html, /apple-mobile-web-app-capable/);
  assert.ok(html.includes('<meta name="apple-mobile-web-app-title" content="Operador" />'));
  assert.ok(html.includes('<meta name="application-name" content="Operador" />'));
  const sw = fs.readFileSync(path.join(DIST, 'sw.js'), 'utf8');
  assert.match(sw, /isApi/);
  assert.match(sw, /isLiveFlightData/);
  assert.match(sw, /\/api\//);
  assert.doesNotMatch(sw, /cache\.put\([^)]*api/);
});

await check('fotos editoriais da vitrine publicadas com largura acima de 1200px', () => {
  for (const f of ['hero-asa-nuvens.webp', 'primeira-classe-cabine.webp', 'alerta-ceu.webp', 'conversa-asa.webp', 'founder-kit-mala-rastreador.webp']) {
    const file = path.join(DIST, 'images', f);
    assert.ok(fs.existsSync(file), 'faltando ' + f);
    assert.ok(fs.statSync(file).size > 20 * 1024, f + ' pequeno demais');
  }
  assert.ok(fs.existsSync(path.join(DIST, 'manifest.webmanifest')));
  assert.ok(fs.existsSync(path.join(DIST, 'sw.js')));
});

await check('imagens da Loja publicadas em dist/images', () => {
  for (const f of ['loja-hero.webp', 'sku-tech-pouch.webp', 'sku-kit-organizador-6p.webp', 'sku-kit-necessaire-3p.webp', 'sku-porta-passaporte.webp', 'hero-viagem-premium.webp', 'cartao-qr-frente-verso.webp']) {
    const file = path.join(DIST, 'images', f);
    assert.ok(fs.existsSync(file), 'faltando ' + f);
    assert.ok(fs.statSync(file).size < 150 * 1024, f + ' acima de 150 KB');
  }
});

{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const imgOk = async () => { await page.evaluate(() => { for (const i of document.images) i.loading = 'eager'; }); await page.waitForTimeout(500); return page.evaluate(() => Array.from(document.images).map((i) => ({ src: i.getAttribute('src'), ok: i.complete && i.naturalWidth > 0 }))); };
  await check('#loja e #planos: todas as <img> carregam (complete && naturalWidth > 0) com BASE_URL', async () => {
    await page.goto(ORIGIN + '#loja', { waitUntil: 'networkidle' });
    await page.getByTestId('store-grid').waitFor();
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(400);
    let imgs = await imgOk();
    assert.ok(imgs.length >= 6, 'esperava hero + 4 SKUs + cartão QR, veio ' + imgs.length);
    assert.ok(imgs.every((i) => i.ok), JSON.stringify(imgs));
    assert.ok(imgs.every((i) => i.src.startsWith('/images/')), JSON.stringify(imgs));
    await page.goto(ORIGIN + '#planos', { waitUntil: 'networkidle' });
    await page.getByTestId('plan-founder').waitFor();
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(400);
    imgs = await imgOk();
    assert.ok(imgs.every((i) => i.ok), JSON.stringify(imgs));
  });

  await check('home, #loja e #planos: pack visual v2 publicado e todas as <img> carregam', async () => {
    await page.goto(ORIGIN, { waitUntil: 'networkidle' });
    await page.getByTestId('home-hero-visual').waitFor();
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(400);
    let imgs = await imgOk();
    assert.ok(imgs.some((i) => i.src.endsWith('hero-asa-nuvens.webp')), 'hero da home ausente');
    assert.ok(imgs.every((i) => i.ok), JSON.stringify(imgs));
    await page.goto(ORIGIN + '#loja', { waitUntil: 'networkidle' });
    await page.getByTestId('store-qr-note').waitFor();
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(400);
    imgs = await imgOk();
    for (const f of ['loja-hero.webp', 'cartao-qr-frente-verso.webp', 'sku-tech-pouch.webp']) assert.ok(imgs.some((i) => i.src.endsWith(f)), f + ' ausente em #loja');
    assert.ok(imgs.every((i) => i.ok), JSON.stringify(imgs));
    await page.goto(ORIGIN + '#planos', { waitUntil: 'networkidle' });
    await page.getByTestId('plan-founder').waitFor();
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(400);
    imgs = await imgOk();
    assert.ok(imgs.every((i) => i.ok), JSON.stringify(imgs));
  });
  await check('cupom VANESSA via #planos?ref=vanessaabdao&cupom=VANESSA: aba, selo, R$ 215,10, Founder 100 vagas e persistência em #loja', async () => {
    await page.goto(ORIGIN, { waitUntil: 'networkidle' });
    await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
    await page.goto(ORIGIN + '#planos?ref=vanessaabdao&cupom=VANESSA', { waitUntil: 'networkidle' });
    await page.getByTestId('plan-pro').waitFor();
    const badge = page.getByTestId('coupon-badge');
    await badge.waitFor();
    assert.match(await badge.innerText(), /Cupom VANESSA aplicado · Indicação @vanessaabdao/);
    assert.match(await page.getByTestId('pro-annual-coupon-price').innerText(), /R\$\s*215,10/);
    const founder = await page.getByTestId('founder-price').innerText();
    assert.match(founder, /R\$\s*239,00/);
    assert.match(await page.getByTestId('founder-coupon-price').innerText(), /R\$\s*215,10/);
    assert.match(await page.getByTestId('founder-spots').innerText(), /100 vagas/);
    await page.evaluate(() => { window.location.hash = 'loja'; });
    await page.getByTestId('store-grid').waitFor();
    await badge.waitFor();
    assert.match(await page.getByTestId('store-price-tech-pouch').innerText(), /53,91/);
    assert.match(await page.getByTestId('store-price-airtag-1').innerText(), /149,50/);
    assert.match(await page.getByTestId('store-price-airtag-1').innerText(), /299,00/);
    assert.match(await page.getByTestId('store-founder-price-airtag-1').innerText(), /100 primeiros Founder/);
    await page.reload({ waitUntil: 'networkidle' });
    await page.getByTestId('coupon-badge').waitFor();
    await page.getByTestId('coupon-clear').click();
    assert.equal(await page.getByTestId('coupon-badge').count(), 0);
  });
  await check('PWA: service worker registra, manifesto responde e /api/flights não entra no cache', async () => {
    const swCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'pt-BR' });
    const swPage = await swCtx.newPage();
    try {
      await swPage.goto(ORIGIN, { waitUntil: 'networkidle' });
      const swReady = await swPage.evaluate(async () => {
        if (!('serviceWorker' in navigator)) return { ok: false, reason: 'sem suporte' };
        const reg = await navigator.serviceWorker.ready;
        return { ok: !!reg.active, script: reg.active && reg.active.scriptURL };
      });
      assert.ok(swReady.ok, 'service worker não ativou: ' + JSON.stringify(swReady));
      await swPage.reload({ waitUntil: 'networkidle' });
      const manifestRes = await swPage.evaluate(async () => {
        const res = await fetch('/manifest.webmanifest');
        return { ok: res.ok, type: res.headers.get('content-type'), body: await res.json() };
      });
      assert.equal(manifestRes.body.name, 'Operador de Viagens');
      assert.ok(manifestRes.body.icons.some((icon) => icon.sizes === '192x192'));
      assert.ok(manifestRes.body.icons.some((icon) => icon.sizes === '512x512'));
      await swPage.evaluate(async () => { await fetch('/api/flights?origin=CNF&destination=BOS&departDate=2027-03-10'); });
      const cachedApi = await swPage.evaluate(async () => {
        const keys = await caches.keys();
        for (const key of keys) {
          const cache = await caches.open(key);
          const reqs = await cache.keys();
          if (reqs.some((req) => req.url.includes('/api/'))) return true;
        }
        return false;
      });
      assert.equal(cachedApi, false, 'API de voos não pode ser cacheada');
      const iconOk = await swPage.evaluate(async () => {
        const res = await fetch('/icons/icon-192.png');
        return res.ok && (res.headers.get('content-type') || '').includes('png');
      });
      assert.ok(iconOk, 'ícone 192 precisa responder como PNG');
    } finally {
      await swCtx.close();
    }
  });

  await check('cupom desconhecido ou XSS na URL é ignorado', async () => {
    await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
    await page.goto(ORIGIN + '#planos?cupom=%3Cimg%20src%3Dx%20onerror%3Dalert(1)%3E&ref=ninguem', { waitUntil: 'networkidle' });
    await page.getByTestId('plan-pro').waitFor();
    assert.equal(await page.getByTestId('coupon-badge').count(), 0);
  });
  await ctx.close();
}

await browser.close();
server.close();

console.log('\nResultado: ' + passed + ' verificações OK, ' + failed.length + ' falha(s).');
if (failed.length) {
  console.log('Falhas:\n - ' + failed.join('\n - '));
  process.exit(1);
}
