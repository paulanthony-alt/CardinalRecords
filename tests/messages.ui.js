// Browser: owners message artists and ask about a deal from the review queue; an artist
// sees the message on a phone, replies, and answers the question on the contract page.
// Usage: PGURL=postgres://... node tests/messages.ui.js OUTDIR   (owner tester/0000)
const path = require('node:path');
const pg = require(require.resolve('pg', { paths: [path.join(__dirname, '..')] }));
const { chromium } = require('playwright');
const out = process.argv[2]; const B = (process.env.BASE || 'http://localhost:3199');
let pass = 0, failN = 0;
const check = (n, c, x = '') => { c ? pass++ : failN++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${x ? ' — ' + x : ''}`); };
(async () => {
  const db = new pg.Client({ connectionString: process.env.PGURL }); await db.connect();
  const browser = await chromium.launch(); const errors = [];
  const ctxO = await browser.newContext({ viewport: { width: 1366, height: 900 } }); const o = await ctxO.newPage();
  o.on('pageerror', (e) => errors.push('owner: ' + e.message));
  const r = ctxO.request;
  await r.post(`${B}/api/login`, { data: { username: 'tester', pin: '0000' } });
  const g = (await (await r.post(`${B}/api/games`, { data: { name: 'Period 12', durationDays: 60 } })).json()).id;
  const made = await (await r.post(`${B}/api/games/${g}/players/bulk`, { data: { entries: [{ displayName: 'Rae Fox' }, { displayName: 'Sol Diaz' }, { displayName: 'Tia Wu' }] } })).json();
  for (const c of made.created) await fetch(`${B}/api/claim`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: c.username, code: c.claimCode, pin: '2468' }) });
  await r.post(`${B}/api/games/${g}/phase`, { data: { phase: 'active' } });
  const [rae, sol, tia] = made.created;
  await r.post(`${B}/api/games/${g}/bands`, { data: { name: 'Night Shift', memberIds: [rae.id, sol.id] } });
  const jar = async (u) => { const c = await browser.newContext(); await c.request.post(`${B}/api/login`, { data: { username: u.username, pin: '2468' } }); return c.request; };
  const sr = await jar(sol); const rr = await jar(rae);
  // A deal waiting for approval: Sol hires Rae, Rae signs.
  const deal = (await (await sr.post(`${B}/api/games/${g}/contracts`, { data: { sellerId: rae.id, jobId: 'lyricist', quantity: 1, dueDays: 3, terms: 'Hook for the closer' } })).json()).id;
  await rr.post(`${B}/api/contracts/${deal}/action`, { data: { action: 'accept' } });
  // Tia already wrote to the teachers.
  await (await jar(tia)).post(`${B}/api/games/${g}/messages`, { data: { thread: `dm:${tia.id}`, body: 'Can I switch my role to producer?' } });

  await o.goto(B); await o.evaluate((id) => localStorage.setItem('cr.game', id), g); await o.goto(`${B}/#/hq`); await o.reload();
  await o.waitForSelector('.menu .mi');
  check('owner menu: Messages with 1 unread', /Messages\s*1/.test(await o.locator('.menu .mi', { hasText: 'Messages' }).innerText()));

  // ---- review queue: ask a question
  await o.goto(`${B}/#/admin/review`); await o.waitForSelector('.review-item');
  check('review queue: Ask a question button', (await o.locator('.review-item button[data-act="deal-ask"]', { hasText: 'Ask a question' }).count()) === 1);
  await o.click('.review-item button[data-act="deal-ask"]'); await o.waitForSelector('#deal-ask textarea');
  check('pop-up shows the deal terms', /Hook for the closer/.test(await o.locator('.modal').innerText()));
  await o.fill('#deal-ask textarea', 'How long should the hook be?');
  await o.click('#deal-ask button.primary');
  await o.waitForSelector('#deal-ask .msg.mine');
  check('the question shows in the pop-up right away', /How long should the hook be\?/.test(await o.locator('#deal-ask .msgs').innerText()));
  await o.screenshot({ path: `${out}/deal-ask-owner.png` });
  await o.click('.modal-foot button:has-text("Done")'); await o.waitForTimeout(300);
  check('review item shows the comment count and button says Comments', (await o.locator('.review-item .cm-chip').count()) === 1 && (await o.locator('.review-item button[data-act="deal-ask"]', { hasText: 'Comments' }).count()) === 1);

  // ---- Messages page: reply to Tia, message a band
  await o.click('.menu .mi:has-text("Messages")'); await o.waitForSelector('.convo-list');
  check('conversation list: Tia first, with an unread count', /Tia Wu/.test(await o.locator('.convo').first().innerText()) && (await o.locator('.convo').first().locator('.count').count()) === 1);
  await o.click('.convo:has-text("Tia Wu")'); await o.waitForSelector('.convo-main .thread');
  check('Tia\'s message is shown', /switch my role to producer/.test(await o.locator('.convo-main .msgs').innerText()));
  await o.waitForTimeout(800);
  check('opening it marks it read (menu count gone)', !/Messages\s*\d/.test(await o.locator('.menu .mi', { hasText: 'Messages' }).innerText()));
  await o.fill('.convo-main textarea', 'Yes, I\'ll change it today.');
  await o.click('.convo-main .msg-compose button'); await o.waitForSelector('.convo-main .msg.mine');
  check('reply sent', /change it today/.test(await o.locator('.convo-main .msgs').innerText()));
  check('deal comments listed on the Messages page', (await o.locator(`.convo[href="#/contract/${deal}"]`).count()) === 1);
  await o.click('button[data-act="msg-new"]'); await o.waitForSelector('#msg-bulk-form');
  await o.click('#msg-bulk-form button[data-act="msg-pick-band"]');
  const picked = await o.$$eval('#msg-pick input[name=u]:checked', (xs) => xs.map((x) => Number(x.value)).sort());
  check('picking a band ticks its artists', JSON.stringify(picked) === JSON.stringify([rae.id, sol.id].sort()), JSON.stringify(picked));
  await o.fill('#msg-bulk-form textarea', 'Night Shift: studio is yours Thursday.');
  await o.click('#msg-bulk-form button.primary'); await o.waitForTimeout(800);
  check('sent to 2 artists', /Sent to 2 artists/.test(await o.locator('.toast').last().innerText()));
  await o.screenshot({ path: `${out}/messages-owner.png`, fullPage: true });

  // ---- Rae on a phone
  const s = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  s.on('pageerror', (e) => errors.push('student: ' + e.message));
  await s.goto(B); await s.fill('input[name="username"]', rae.username); await s.keyboard.press('Enter'); await s.waitForTimeout(300);
  for (const d of '2468') await s.keyboard.press(d); await s.keyboard.press('Enter'); await s.waitForSelector('.menu .mi');
  await s.waitForSelector('.reminders .rm-msg');
  check('reminder box: new message from the teacher', (await s.locator('.reminders .rm-msg', { hasText: 'New message from Tester' }).count()) === 1);
  check('reminder box: the teacher asked about the deal', (await s.locator('.reminders .rm-msg', { hasText: 'commented on' }).count()) === 1);
  check('Messages menu count 2', /Messages\s*2/.test(await s.locator('.menu .mi', { hasText: 'Messages' }).innerText({ timeout: 2000 }).catch(() => '')) || /Messages\s*2/.test(await s.locator('.menu').innerText()));
  await s.click('.reminders .rm-msg:has-text("commented on") a'); await s.waitForSelector('.deal-comments');
  check('contract page shows the question', /How long should the hook be\?/.test(await s.locator('.deal-comments').innerText()));
  await s.fill('.deal-comments textarea', 'About 8 bars.');
  await s.click('.deal-comments .msg-compose button'); await s.waitForSelector('.deal-comments .msg.mine');
  check('Rae answers on the deal', /About 8 bars/.test(await s.locator('.deal-comments').innerText()));
  await s.goto(`${B}/#/messages`); await s.waitForSelector('.thread');
  check('Rae\'s Messages page: the band message from the teacher', /studio is yours Thursday/.test(await s.locator('.thread').first().innerText()));
  check('Rae does not see Tia\'s conversation', !/producer/.test(await s.locator('#app').innerText()));
  await s.fill('.thread textarea', 'Thank you!');
  await s.click('.thread .msg-compose button'); await s.waitForSelector('.thread .msg.mine');
  check('the box is empty after sending', (await s.locator('.thread textarea').inputValue()) === '');
  const over = await s.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  check('phone: no sideways scroll', over <= 2, `${over}px`);
  await s.screenshot({ path: `${out}/messages-phone.png`, fullPage: true });
  await s.waitForTimeout(800);
  check('reminder box clears once read', (await s.locator('.reminders .rm-msg').count()) === 0);

  // ---- owner sees the answers
  await o.goto(`${B}/#/admin/review`); await o.reload(); await o.waitForSelector('.review-item');
  check('review queue: the reply shows as new', (await o.locator('.review-item .cm-chip.new').count()) === 1);
  await o.click('.review-item button[data-act="deal-ask"]'); await o.waitForSelector('#deal-ask .msgs');
  check('the answer is in the pop-up', /About 8 bars/.test(await o.locator('#deal-ask').innerText()));
  await o.click('#deal-ask ~ .modal-foot button[data-a="approve"], .modal-foot button[data-a="approve"]'); await o.waitForTimeout(400);
  if (await o.locator('.modal form button.green, .modal form button.primary').count()) await o.click('.modal form button.green, .modal form button.primary');
  await o.waitForTimeout(900);
  check('approve straight from the pop-up', (await db.query('SELECT status FROM contracts WHERE id = $1', [deal])).rows[0].status === 'active');
  await o.goto(`${B}/#/messages/${rae.id}`); await o.reload(); await o.waitForSelector('.convo-main .thread');
  check('owner sees Rae\'s reply', /Thank you!/.test(await o.locator('.convo-main .msgs').innerText()));
  check('artist page has a Message button', await o.goto(`${B}/#/artist/${sol.id}`).then(() => o.waitForSelector(`a.btn[href="#/messages/${sol.id}"]`, { timeout: 4000 })).then(() => true).catch(() => false));
  check('no JS errors', errors.length === 0, errors.join(' | '));
  await db.end();
  console.log(`\n${pass} passed, ${failN} failed`);
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
