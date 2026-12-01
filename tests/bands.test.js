// Bands: owners group artists on the roster and name the groups; everyone sees them.
// Usage: node tests/bands.test.js OUTDIR   (fresh database, owner tester/0000)
const B = (process.env.BASE || 'http://localhost:3199'); const jars = {};
async function call(who, method, url, body) {
  const res = await fetch(B + url, { method, headers: { 'Content-Type': 'application/json', cookie: jars[who] || '' }, body: body ? JSON.stringify(body) : undefined });
  const sc = res.headers.get('set-cookie'); if (sc) jars[who] = sc.split(';')[0];
  let json = null; try { json = await res.json(); } catch {} return { status: res.status, json };
}
let pass = 0, failN = 0;
const check = (n, c, x = '') => { c ? pass++ : failN++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${x ? ' — ' + x : ''}`); };

(async () => {
  await call('o', 'POST', '/api/login', { username: 'tester', pin: '0000' });
  const g = (await call('o', 'POST', '/api/games', { name: 'Bands Test', durationDays: 60 })).json.id;
  const g2 = (await call('o', 'POST', '/api/games', { name: 'Other Season', durationDays: 60 })).json.id;
  const made = await call('o', 'POST', `/api/games/${g}/players/bulk`, { entries: ['Ada Lin', 'Bo Kim', 'Cal Ruiz', 'Dee Park'].map((n) => ({ displayName: n })) });
  const id = {}; for (const c of made.json.created) { const k = c.displayName.split(' ')[0].toLowerCase(); id[k] = c.id; await call(k, 'POST', '/api/claim', { username: c.username, code: c.claimCode, pin: '1234' }); }
  const outsider = (await call('o', 'POST', `/api/games/${g2}/players/bulk`, { entries: [{ displayName: 'Eve Hart' }] })).json.created[0].id;
  const S = async (who) => (await call(who, 'GET', `/api/games/${g}/state`)).json;
  const add = (b) => call('o', 'POST', `/api/games/${g}/bands`, b);

  // ---- validation and permissions
  check('students cannot make bands', (await call('ada', 'POST', `/api/games/${g}/bands`, { name: 'Mine', memberIds: [id.ada] })).status === 403);
  check('needs a name', (await add({ name: 'x', memberIds: [id.ada] })).status === 400);
  check('needs at least one artist', (await add({ name: 'Empty Band', memberIds: [] })).status === 400 && (await add({ name: 'Empty Band' })).status === 400);
  check('only artists on this roster', (await add({ name: 'Mixed', memberIds: [id.ada, outsider] })).status === 400);
  const cards = await add({ name: 'The Cardinals', note: 'Indie rock · 3rd period', memberIds: [id.ada, id.bo, id.bo] });
  check('owner makes a band (works before the season starts)', cards.status === 200);
  check('no two bands with the same name (any capitals)', (await add({ name: 'the CARDINALS', memberIds: [id.cal] })).status === 400);
  const beat = await add({ name: 'Beat Lab', memberIds: [id.bo, id.cal], announce: false });
  check('an artist can be in two bands', beat.status === 200);

  // ---- everyone sees them
  let st = await S('dee');
  const c1 = st.bands.find((b) => b.id === cards.json.id);
  check('students see bands with their members (no duplicates)', c1 && c1.name === 'The Cardinals' && c1.note === 'Indie rock · 3rd period' && c1.members.length === 2 && c1.members.includes(id.ada) && c1.members.includes(id.bo));
  check('sorted by name', st.bands.map((b) => b.name).join() === 'Beat Lab,The Cardinals');
  check('lobby announces a new band with who is in it', st.feed.some((f) => /New band: The Cardinals, with Ada Lin, Bo Kim\./.test(f.message)));
  check('"announce" off: no lobby post', !st.feed.some((f) => /Beat Lab/.test(f.message)));
  check('another season has no bands', (await call('o', 'GET', `/api/games/${g2}/state`)).json.bands.length === 0);

  // ---- edit
  check('students cannot edit', (await call('ada', 'PATCH', `/api/bands/${cards.json.id}`, { name: 'Ada Band' })).status === 403);
  check('rename only: members stay', (await call('o', 'PATCH', `/api/bands/${cards.json.id}`, { name: 'The Cardinals II' })).status === 200
    && (await S('o')).bands.find((b) => b.id === cards.json.id).members.length === 2);
  check('change members', (await call('o', 'PATCH', `/api/bands/${cards.json.id}`, { memberIds: [id.ada, id.dee] })).status === 200);
  st = await S('o'); const c2 = st.bands.find((b) => b.id === cards.json.id);
  check('members swapped, name and description kept', c2.members.sort().join() === [id.ada, id.dee].sort().join() && c2.name === 'The Cardinals II' && c2.note === 'Indie rock · 3rd period');
  check('rename to another band\'s name refused', (await call('o', 'PATCH', `/api/bands/${cards.json.id}`, { name: 'beat lab' })).status === 400);
  check('can\'t empty a band (delete it instead)', (await call('o', 'PATCH', `/api/bands/${cards.json.id}`, { memberIds: [] })).status === 400);

  // ---- moved and inactive artists
  const moved = await call('o', 'PATCH', `/api/players/${id.dee}`, { gameId: g2 });
  st = await S('o');
  check('an artist moved to another season drops off the band', moved.status === 200 && !st.roster.some((p) => p.id === id.dee) && !st.bands.find((b) => b.id === cards.json.id).members.includes(id.dee), JSON.stringify(moved.json));

  // ---- export, report, delete
  const ex = (await call('o', 'GET', `/api/games/${g}/export.json`)).json;
  check('bands in the data download, with names', ex.bands.length === 2 && ex.band_members.some((m) => m.band_name === 'Beat Lab' && m.display_name === 'Cal Ruiz'));
  const pdf = await fetch(`${B}/api/games/${g}/report.pdf`, { headers: { cookie: jars.o } });
  check('grading report still builds', pdf.status === 200 && (await pdf.arrayBuffer()).byteLength > 1000);
  check('students cannot delete', (await call('ada', 'DELETE', `/api/bands/${beat.json.id}`)).status === 403);
  check('owner deletes a band', (await call('o', 'DELETE', `/api/bands/${beat.json.id}`)).status === 200);
  st = await S('o');
  check('gone; the artists stay on the roster', !st.bands.some((b) => b.id === beat.json.id) && st.roster.some((p) => p.id === id.cal));
  check('deleting again: not found', (await call('o', 'DELETE', `/api/bands/${beat.json.id}`)).status === 404);
  console.log(`\n${pass} passed, ${failN} failed`);
})().catch((e) => { console.error(e); process.exit(1); });
