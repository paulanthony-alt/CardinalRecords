// Browser: an owner groups artists into bands on the Roster; a student sees the bands on a phone.
// Usage: node tests/bands.ui.js OUTDIR
const { chromium } = require('playwright');
const out = process.argv[2]; const B = (process.env.BASE || 'http://localhost:3199');
let pass = 0, failN = 0;
const check = (n, c, x = '') => { c ? pass++ : failN++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${x ? ' — ' + x : ''}`); };
(async () => {
  const browser = await chromium.launch(); const errors = [];
  const ctxO = await browser.newContext({ viewport: { width: 1366, height: 900 } }); const o = await ctxO.newPage();
  o.on('pageerror', (e) => errors.push('owner: ' + e.message));
  const r = ctxO.request;
  await r.post(`${B}/api/login`, { data: { username: 'tester', pin: '0000' } });
  const g = (await (await r.post(`${B}/api/games`, { data: { name: 'Period 12', durationDays: 60 } })).json()).id;
  const names = ['Ari Stone', 'Bea Cruz', 'Cy Nolan', 'Dot Reyes', 'Eli Shaw'];
  const made = await (await r.post(`${B}/api/games/${g}/players/bulk`, { data: { entries: names.map((n) => ({ displayName: n, roleTitle: 'Vocalist' })) } })).json();
  for (const c of made.created) await fetch(`${B}/api/claim`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: c.username, code: c.claimCode, pin: '2468' }) });
  await r.post(`${B}/api/games/${g}/phase`, { data: { phase: 'active' } });
  const [ari, bea, cy, dot] = made.created;

  await o.goto(B); await o.evaluate((id) => localStorage.setItem('cr.game', id), g); await o.goto(`${B}/#/roster`); await o.reload();
  await o.waitForSelector('.bands-card');
  check('owner sees an empty Bands card with a New band button', (await o.locator('.page-head button[data-act="band-new"]').count()) === 1 && /New band/.test(await o.locator('.bands-card').innerText()));
  await o.click('.page-head button[data-act="band-new"]');
  await o.fill('#band-form input[name="name"]', 'The Cardinals');
  await o.fill('#band-form input[name="note"]', 'Indie rock · 3rd period');
  await o.fill('#band-form input[data-band-search]', 'bea');
  check('search narrows the list', (await o.locator('#band-form .band-pick label:visible').count()) === 1);
  await o.check(`#band-form input[name="m"][value="${bea.id}"]`);
  await o.fill('#band-form input[data-band-search]', '');
  await o.check(`#band-form input[name="m"][value="${ari.id}"]`);
  check('count of picked artists updates', /2 picked/.test(await o.locator('#band-count').innerText()));
  await o.screenshot({ path: `${out}/band-form.png` });
  await o.click('#band-form button.primary'); await o.waitForTimeout(900);
  check('band card shows its name, description and members', (await o.locator('.band', { hasText: 'The Cardinals' }).count()) === 1
    && /Indie rock/.test(await o.locator('.band').innerText()) && (await o.locator('.band .bm').count()) === 2);
  // a second band; Bea is in both
  await o.click('.page-head button[data-act="band-new"]');
  await o.fill('#band-form input[name="name"]', 'Beat Lab');
  check('the form shows who is already in a band', /\(in The Cardinals\)/.test(await o.locator(`#band-form label:has(input[value="${bea.id}"])`).innerText()));
  await o.check(`#band-form input[name="m"][value="${bea.id}"]`); await o.check(`#band-form input[name="m"][value="${cy.id}"]`);
  await o.click('#band-form button.primary'); await o.waitForTimeout(900);
  check('two bands', (await o.locator('.band').count()) === 2);
  check('artist cards show their bands', (await o.locator(`.artist[href="#/artist/${bea.id}"] .band-chip`).count()) === 2);
  // filters
  await o.click('.band-tabs button:has-text("Beat Lab")'); await o.waitForTimeout(200);
  check('filter by band', (await o.locator('.grid-cards .artist').count()) === 2);
  await o.click('.band-tabs button:has-text("Not in a band")'); await o.waitForTimeout(200);
  check('"Not in a band" lists the rest', (await o.locator('.grid-cards .artist').count()) === 2 && (await o.locator(`.artist[href="#/artist/${dot.id}"]`).count()) === 1);
  await o.click('.band-tabs button:has-text("Everyone")');
  // edit: add Dot to The Cardinals, rename
  await o.click('.band:has-text("The Cardinals") button[data-act="band-edit"]');
  await o.fill('#band-form input[name="name"]', 'The Cardinals Band');
  await o.check(`#band-form input[name="m"][value="${dot.id}"]`);
  await o.click('#band-form button.primary'); await o.waitForTimeout(900);
  check('edited: renamed, 3 artists', (await o.locator('.band', { hasText: 'The Cardinals Band' }).locator('.bm').count()) === 3);
  await o.screenshot({ path: `${out}/bands-owner.png`, fullPage: true });
  // admin roster table shows the band
  await o.goto(`${B}/#/admin/roster`); await o.waitForSelector('.table-wrap');
  check('Admin → Roster & PINs shows each artist\'s band', /The Cardinals Band/.test(await o.locator('tr', { hasText: 'Dot Reyes' }).first().innerText()));
  // delete
  await o.goto(`${B}/#/roster`); await o.waitForSelector('.band');
  await o.click('.band:has-text("Beat Lab") button[data-act="band-delete"]'); await o.click('button[data-act="confirm-ok"]'); await o.waitForTimeout(900);
  check('deleted; the artists are still on the roster', (await o.locator('.band').count()) === 1 && (await o.locator(`.artist[href="#/artist/${cy.id}"]`).count()) === 1);

  // ---- student on a phone
  const s = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  s.on('pageerror', (e) => errors.push('student: ' + e.message));
  await s.goto(B); await s.fill('input[name="username"]', ari.username); await s.keyboard.press('Enter'); await s.waitForTimeout(300);
  for (const d of '2468') await s.keyboard.press(d); await s.keyboard.press('Enter'); await s.waitForSelector('.menu .mi');
  await s.goto(`${B}/#/roster`); await s.waitForSelector('.band');
  check('student sees the band, without Edit / Delete / New band', (await s.locator('.band', { hasText: 'The Cardinals Band' }).count()) === 1
    && !(await s.locator('[data-act="band-edit"], [data-act="band-delete"], [data-act="band-new"]').count()));
  const over = await s.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  check('phone: no sideways scroll', over <= 2, `${over}px`);
  await s.screenshot({ path: `${out}/bands-phone.png`, fullPage: true });
  await s.goto(`${B}/#/artist/${dot.id}`); await s.waitForSelector('.profile-hero');
  check('artist page shows the band', (await s.locator('.profile-hero .band-chip', { hasText: 'The Cardinals Band' }).count()) === 1);
  await s.click('.profile-hero .band-chip'); await s.waitForSelector('.band-tabs');
  check('tapping it opens the roster filtered to that band', s.url().endsWith('#/roster') && (await s.locator('.grid-cards .artist').count()) === 3);
  check('the lobby announced the band', /New band: The Cardinals, with Ari Stone, Bea Cruz/.test(await (await s.request.get(`${B}/api/games/${g}/state`)).text()));
  check('no JS errors', errors.length === 0, errors.join(' | '));
  console.log(`\n${pass} passed, ${failN} failed`);
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
