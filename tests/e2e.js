// End-to-end check of every page, button, filter, CSV export, token scan and the MCP try-it box.
// Usage: BASE=https://www.qeyhole.xyz node tests/e2e.js   (needs Playwright with Chromium)
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:3000';
const results = [];
const ok = (name, cond, extra = '') => results.push(`${cond ? 'PASS' : 'FAIL'}  ${name}${extra ? '  — ' + extra : ''}`);
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ acceptDownloads: true, viewport: { width: 1440, height: 900 } });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: BASE });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error' && !/dexscreener|ERR_|Failed to load resource/.test(m.text())) errs.push(m.text()); });

  // 1. Crawl internal links + assets on every page
  const pages = ['/', '/index.html', '/chains.html', '/scan.html'];
  const seen = new Set();
  for (const pg of pages) {
    await p.goto(BASE + pg);
    const hrefs = await p.evaluate(() => [...document.querySelectorAll('a[href], img[src], link[href], script[src]')].map(e => e.getAttribute('href') || e.getAttribute('src')));
    for (const h of hrefs) {
      if (!h || /^(https?:|mailto:|data:|#)/.test(h)) continue;
      const u = new URL(h, BASE + pg); const key = u.pathname;
      if (seen.has(key)) continue; seen.add(key);
      const st = await p.evaluate((u) => fetch(u).then((r) => r.status), BASE + key);
      if (st !== 200) ok('link ' + key + ' (from ' + pg + ')', false, 'HTTP ' + st);
    }
  }
  ok(`internal links & assets (${seen.size} checked)`, !results.some(r => r.startsWith('FAIL  link')));

  // 2. Home
  await p.goto(BASE + '/');
  ok('home: live count', /Tracking \d+ networks/.test(await p.textContent('#live-count')));
  ok('home: marquee items', (await p.locator('.mq-item').count()) >= 25);
  ok('home: top list', (await p.locator('#top-list li').count()) === 6);
  ok('home: score parts', (await p.locator('.sp').count()) === 4);
  await p.click('.faq details:nth-child(2) summary');
  ok('home: FAQ toggles', await p.evaluate(() => document.querySelectorAll('.faq details')[1].open));
  for (const [sel, expect] of [['nav a[data-page=chains]', '/chains.html'], ['nav a[data-page=scan]', '/scan.html'], ['nav a[data-page=about]', '/chains.html'], ['.header-cta .btn-primary', '/scan.html'], ['.header-cta .qey-chip', '/index.html'], ['.bento-card.big', '/scan.html'], ['.cta-band .btn-ghost', '/chains.html']]) {
    await p.goto(BASE + '/'); await p.click(sel); await p.waitForLoadState();
    ok(`home: click ${sel}`, new URL(p.url()).pathname.replace(/\.html$/, '') === expect.replace(/\.html$/, ''), p.url());
  }

  // 3. Chains page
  await p.goto(BASE + '/chains.html');
  ok('chains: exposure card', /34%/.test(await p.textContent('#exposure-card')));
  ok('chains: chart svg', (await p.locator('#chart svg path.line').count()) === 1);
  const box = await p.locator('#chart .hit').boundingBox();
  await p.mouse.move(box.x + box.width / 2, box.y + 40); await p.waitForTimeout(300);
  ok('chains: chart tooltip', (await p.evaluate(() => getComputedStyle(document.querySelector('.tooltip')).opacity)) === '1');
  const rows0 = await p.locator('#table tbody tr').count();
  ok('chains: table rows', rows0 >= 25, rows0 + ' rows');
  await p.fill('#search', 'sol');
  ok('chains: search', (await p.locator('#table tbody tr').count()) >= 1 && (await p.locator('#table tbody tr').count()) < rows0);
  await p.fill('#search', '');
  await p.click('th[data-sort=name]');
  const first = await p.textContent('#table tbody tr:first-child .chain');
  ok('chains: sort by name', /Abelian/.test(first), first.trim());
  await p.click('th[data-sort=usable]');
  ok('chains: sort usable desc', /QRL|Abelian/.test(await p.textContent('#table tbody tr:first-child .chain')));
  await p.click('#table tbody tr:first-child');
  ok('chains: drawer opens', await p.evaluate(() => document.querySelector('#drawer').classList.contains('open')));
  await p.keyboard.press('Escape');
  ok('chains: drawer closes (Esc)', !(await p.evaluate(() => document.querySelector('#drawer').classList.contains('open'))));
  for (const id of ['#table-csv', '#chart-csv', '#exp-csv']) {
    const [dl] = await Promise.all([p.waitForEvent('download'), p.click(id)]);
    const path = await dl.path(); const txt = require('fs').readFileSync(path, 'utf8');
    ok(`chains: CSV ${id}`, txt.split('\n').length > 2, dl.suggestedFilename());
  }

  // 4. Scan page: network scan
  await p.goto(BASE + '/scan.html');
  await p.waitForFunction(() => /Scan complete/.test(document.querySelector('#scan-status').textContent), null, { timeout: 15000 });
  ok('scan: network scan completes', (await p.locator('.scan-card:not(.pending)').count()) >= 25);
  await p.click('.chip[data-grade=Ready]');
  ok('scan: grade filter', (await p.locator('.scan-card').count()) === 2);
  await p.click('.chip[data-grade=""]');
  await p.fill('#scan-search', 'base');
  ok('scan: search', (await p.locator('.scan-card').count()) === 1);
  await p.fill('#scan-search', '');
  await p.click('#scan-btn');
  ok('scan: scan again starts', /Scanning/.test(await p.textContent('#scan-btn')));
  await p.waitForFunction(() => /Scan complete/.test(document.querySelector('#scan-status').textContent), null, { timeout: 15000 });
  await p.click('.copy[data-copy=mcp-cli]');
  ok('scan: copy MCP command', /qeyhole/.test(await p.evaluate(() => navigator.clipboard.readText())));
  await p.click('#try-btn');
  await p.waitForFunction(() => !/Calling/.test(document.querySelector('#try-out').textContent), null, { timeout: 15000 });
  ok('scan: MCP try-it', /averageScore/.test(await p.textContent('#try-out')));

  // 5. Token scan on each network
  const tokens = [
    ['robinhood', '0x008Df4b3E857D06c4603Aeb11F267ccD32ce2005'],
    ['elysium', '0x49c08C6Bb912f512A467a2973FB93Cb2c91436dE'],
    ['base', '0x532f27101965dd16442E59d40670FaF5eBB142E4'],
    ['bsc', '0x55d398326f99059fF775485246999027B3197955'],
    ['solana', 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263'],
  ];
  for (const [net, ca] of tokens) {
    await p.goto(BASE + '/scan.html');
    await p.fill('#ca', ca);
    await p.click('#ca-btn');
    await p.waitForSelector('.tk-head, .tk-error', { timeout: 25000 });
    const name = await p.locator('.tk-name').textContent().catch(() => null);
    const badge = await p.locator('.net-badge').textContent().catch(() => '');
    const checks = await p.locator('.ck').count();
    ok(`token: auto-detect ${net}`, !!name && badge.toLowerCase().includes(net === 'bsc' ? 'bsc' : net.slice(0, 4)), `${badge} · ${name && name.trim()} · ${checks} checks`);
  }
  await p.click('[data-copy-addr]');
  ok('token: copy address', (await p.evaluate(() => navigator.clipboard.readText())).startsWith('Dez'));
  await p.goto(BASE + '/scan.html?ca=0x532f27101965dd16442E59d40670FaF5eBB142E4&network=base');
  await p.waitForSelector('.tk-head', { timeout: 25000 });
  ok('token: deep link ?ca=&network=', /Brett/.test(await p.textContent('.tk-name')));
  await p.goto(BASE + '/');
  await p.fill('.hero-search input', '0x49c08C6Bb912f512A467a2973FB93Cb2c91436dE');
  await p.click('.hero-search button');
  await p.waitForSelector('.tk-head', { timeout: 25000 });
  ok('token: home hero search', /Iceberg/.test(await p.textContent('.tk-name')));
  for (const [bad, net, re] of [['hello', 'auto', /does not look/], ['0xdeadbeef00000000000000000000000000000000', 'auto', /No contract/], ['DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263', 'base', /does not match/]]) {
    await p.goto(BASE + '/scan.html');
    await p.fill('#ca', bad); await p.selectOption('#ca-network', net); await p.click('#ca-btn');
    await p.waitForSelector('.tk-error', { timeout: 25000 });
    ok(`token: error "${bad.slice(0, 10)}…" on ${net}`, re.test(await p.textContent('.tk-error')));
  }

  // 6. Mobile layout: no horizontal scroll
  for (const pg of ['/', '/chains.html', '/scan.html']) {
    const m = await b.newPage({ viewport: { width: 375, height: 800 } });
    await m.goto(BASE + pg);
    const over = await m.evaluate(() => { window.scrollTo(500, 0); return window.scrollX; });
    ok(`mobile: no sideways scroll ${pg}`, over === 0);
    await m.close();
  }

  ok('no JavaScript errors', errs.length === 0, errs.slice(0, 3).join(' | '));
  console.log(results.join('\n'));
  console.log(`\n${results.filter(r => r.startsWith('PASS')).length}/${results.length} passed`);
  await b.close();
  process.exitCode = results.some((r) => r.startsWith('FAIL')) ? 1 : 0;
})().catch(e => { console.log(results.join('\n')); console.error('CRASH', e.message); process.exit(1); });
