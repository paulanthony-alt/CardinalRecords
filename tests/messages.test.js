// Messages: private artist <-> Record Owner conversations, and comments on deals.
// Usage: PGURL=postgres://... node tests/messages.test.js OUTDIR   (fresh database, owners tester/0000 and second/0000)
const path = require('node:path');
const pg = require(require.resolve('pg', { paths: [path.join(__dirname, '..')] }));
const B = (process.env.BASE || 'http://localhost:3199'); const jars = {};
async function call(who, method, url, body) {
  const res = await fetch(B + url, { method, headers: { 'Content-Type': 'application/json', cookie: jars[who] || '' }, body: body ? JSON.stringify(body) : undefined });
  const sc = res.headers.get('set-cookie'); if (sc) jars[who] = sc.split(';')[0];
  let json = null; try { json = await res.json(); } catch {} return { status: res.status, json };
}
let pass = 0, failN = 0;
const check = (n, c, x = '') => { c ? pass++ : failN++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${x ? ' — ' + x : ''}`); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const db = new pg.Client({ connectionString: process.env.PGURL }); await db.connect();
  await call('o', 'POST', '/api/login', { username: 'tester', pin: '0000' });
  await call('o2', 'POST', '/api/login', { username: 'second', pin: '0000' });
  const g = (await call('o', 'POST', '/api/games', { name: 'Messages Test', durationDays: 90 })).json.id;
  const made = await call('o', 'POST', `/api/games/${g}/players/bulk`, { entries: ['Ada Lin', 'Bo Kim', 'Cal Ruiz'].map((n) => ({ displayName: n })) });
  const id = {}; for (const c of made.json.created) { const k = c.displayName.split(' ')[0].toLowerCase(); id[k] = c.id; await call(k, 'POST', '/api/claim', { username: c.username, code: c.claimCode, pin: '1234' }); }
  const S = async (who) => (await call(who, 'GET', `/api/games/${g}/state`)).json;
  const send = (who, thread, body) => call(who, 'POST', `/api/games/${g}/messages`, { thread, body });
  await call('o', 'POST', `/api/games/${g}/phase`, { phase: 'active' });

  // ---- direct messages
  let r = await send('o', `dm:${id.ada}`, 'Hi Ada, your verse sounded great today.');
  check('owner messages an artist', r.status === 200 && r.json.thread === `dm:${id.ada}`);
  check('artist replies to the Record Owners', (await send('ada', `dm:${id.ada}`, 'Thanks! Can I book the studio Friday?')).status === 200);
  check('an artist cannot message another artist privately', (await send('ada', `dm:${id.bo}`, 'hey')).status === 403);
  check('empty message refused', (await send('ada', `dm:${id.ada}`, '   ')).status === 400);
  check('too long refused', (await send('ada', `dm:${id.ada}`, 'x'.repeat(1001))).status === 400);
  check('bad conversation refused', (await send('o', 'lobby:1', 'x')).status === 400);
  check('an artist not on this label refused', (await send('o', 'dm:999999', 'x')).status === 404);

  let st = await S('ada');
  check('Ada sees her conversation', st.messages.length === 2 && st.messages.every((m) => m.thread === `dm:${id.ada}`));
  check('messages are in order with authors', st.messages[0].authorId !== id.ada && st.messages[1].authorId === id.ada && st.messages[0].body.startsWith('Hi Ada'));
  check('Bo sees none of it', (await S('bo')).messages.length === 0);
  st = await S('o2');
  check('every owner sees it (the other teacher too)', st.messages.length === 2);
  check('nothing goes in the lobby', !st.feed.some((f) => /studio Friday|verse sounded/.test(f.message)));
  check('the other owner can answer', (await send('o2', `dm:${id.ada}`, 'Friday 2pm is open.')).status === 200);

  // ---- read tracking
  st = await S('ada');
  const myRead = (s, t, uid) => s.messageReads.find((x) => x.thread === t && x.userId === uid)?.at || 0;
  const last = st.messages.at(-1);
  check('Ada has an unread message (sent after she last wrote)', last.at > myRead(st, `dm:${id.ada}`, id.ada));
  const revBefore = (await call('ada', 'GET', '/api/rev')).json.rev;
  r = await call('ada', 'POST', `/api/games/${g}/messages/read`, { thread: `dm:${id.ada}`, at: last.at });
  check('mark read', r.status === 200);
  check('marking read does not make everyone reload', (await call('ada', 'GET', '/api/rev')).json.rev === revBefore);
  check('read time saved', myRead(await S('ada'), `dm:${id.ada}`, id.ada) >= last.at);
  check('owners see when the artist read it (Seen)', myRead(await S('o'), `dm:${id.ada}`, id.ada) >= last.at);
  check('artists only get their own read times', (await S('ada')).messageReads.every((x) => x.userId === id.ada));
  check('an artist cannot mark another artist\'s conversation read', (await call('bo', 'POST', `/api/games/${g}/messages/read`, { thread: `dm:${id.ada}` })).status === 403);

  // ---- bulk
  check('students cannot send to many', (await call('ada', 'POST', `/api/games/${g}/messages/bulk`, { userIds: [id.bo], body: 'x' })).status === 403);
  r = await call('o', 'POST', `/api/games/${g}/messages/bulk`, { userIds: [id.bo, id.cal], body: 'Contracts are due Friday.' });
  check('owner sends one message to several artists', r.status === 200 && r.json.sent === 2);
  st = await S('bo');
  check('each gets it in their own private conversation', st.messages.length === 1 && st.messages[0].thread === `dm:${id.bo}`);
  check('Cal cannot see Bo\'s copy', (await S('cal')).messages.every((m) => m.thread === `dm:${id.cal}`));
  check('bulk: someone not on this label refused', (await call('o', 'POST', `/api/games/${g}/messages/bulk`, { userIds: [id.bo, 999999], body: 'x' })).status === 400);
  check('bulk: nobody picked refused', (await call('o', 'POST', `/api/games/${g}/messages/bulk`, { userIds: [], body: 'x' })).status === 400);

  // ---- deal comments (questions before approving)
  const deal = (await call('ada', 'POST', `/api/games/${g}/contracts`, { sellerId: id.bo, jobId: 'lyricist', quantity: 1, terms: 'Two verses' })).json.id;
  await call('bo', 'POST', `/api/contracts/${deal}/action`, { action: 'accept' });
  const t = `deal:${deal}`;
  r = await send('o', t, 'How long should each verse be?');
  check('owner asks a question on a deal waiting for approval', r.status === 200);
  check('the artist on the deal answers', (await send('bo', t, '16 bars each.')).status === 200);
  check('the client on the deal answers', (await send('ada', t, 'Yes, 16 bars.')).status === 200);
  check('someone not on the deal cannot comment', (await send('cal', t, 'me too')).status === 403);
  check('both artists see the comments', (await S('ada')).messages.filter((m) => m.thread === t).length === 3 && (await S('bo')).messages.filter((m) => m.thread === t).length === 3);
  check('others cannot see them', !(await S('cal')).messages.some((m) => m.thread === t));
  check('owners see them', (await S('o2')).messages.filter((m) => m.thread === t).length === 3);
  check('deal not on this label refused', (await send('o', 'deal:999999', 'x')).status === 404);
  check('approval still works after questions', (await call('o', 'POST', `/api/contracts/${deal}/action`, { action: 'approve' })).status === 200);
  check('comments keep working on a live deal', (await send('bo', t, 'Draft is up.')).status === 200);

  // ---- delete (owners only)
  const mid = (await S('o')).messages.find((m) => m.body === 'me too' || m.body === '16 bars each.').id;
  check('artists cannot delete messages', (await call('bo', 'DELETE', `/api/messages/${mid}`)).status === 403);
  check('owner deletes a message', (await call('o', 'DELETE', `/api/messages/${mid}`)).status === 200);
  check('it is gone for everyone', !(await S('bo')).messages.some((m) => m.id === mid));

  // ---- burst limit for artists
  await db.query('UPDATE messages SET created_at = created_at - 3600000 WHERE game_id = $1', [g]);
  let last429 = 0;
  for (let i = 0; i < 21; i++) last429 = (await send('cal', `dm:${id.cal}`, `msg ${i}`)).status;
  check('an artist can\'t flood the teachers (20 per 10 minutes)', last429 === 429);
  check('owners have no limit', (await send('o', `dm:${id.cal}`, 'Slow down please')).status === 200);

  // ---- export
  const ex = (await call('ada', 'GET', `/api/games/${g}/export.json`)).json;
  check('export: an artist gets their conversation and their deal comments only', ex.messages.length > 0 && ex.messages.every((m) => m.thread === `dm:${id.ada}` || m.thread === t));
  check('export: owners get everything', (await call('o', 'GET', `/api/games/${g}/export.json`)).json.messages.length === (await db.query('SELECT COUNT(*)::int n FROM messages WHERE game_id = $1', [g])).rows[0].n);

  // ---- archived: read-only
  await db.query("UPDATE games SET status = 'archived' WHERE id = $1", [g]);
  await call('o', 'POST', `/api/games/${g}/calendar`, { title: 'bump', day: '2026-12-01' }).catch(() => {});
  await wait(50);
  check('archived: no new messages', (await send('ada', `dm:${id.ada}`, 'hello?')).status === 400);
  check('archived: still readable', (await S('ada')).messages.length > 0);
  await db.end();
  console.log(`\n${pass} passed, ${failN} failed`);
})().catch((e) => { console.error(e); process.exit(1); });
