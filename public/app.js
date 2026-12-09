'use strict';
/* Cardinal Records client: a dependency-free single-page app. */

// ============================================================ helpers
const $ = (sel, el = document) => el.querySelector(sel);
const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (n) => (n < 0 ? '-' : '') + '$' + Math.abs(Number(n) || 0).toLocaleString('en-US');
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const cno = (id) => 'CR-' + String(id).padStart(4, '0');
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch {} },
};
function ago(ts) {
  const s = Math.max(0, (Date.now() - ts) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 86400 * 7) return `${Math.floor(s / 86400)}d ago`;
  return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}
const dateStr = (ts) => new Date(ts).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
function hash(str) { let h = 2166136261; for (const c of String(str)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }

const ICONS = {
  home: '<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',
  users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  bag: '<path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M16 13H8"/><path d="M16 17H8"/><path d="M10 9H8"/>',
  message: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  chart: '<path d="M12 20V10"/><path d="M18 20V4"/><path d="M6 20v-4"/>',
  music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
  external: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
  map: '<path d="M1 6v16l7-4 8 4 7-4V2l-7 4-8-4-7 4z"/><path d="M8 2v16"/><path d="M16 6v16"/>',
  user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5"/><path d="M12 15V3"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M17 8l-5-5-5 5"/><path d="M12 3v12"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  play: '<polygon points="6 3 20 12 6 21 6 3"/>',
  pause: '<rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>',
  next: '<polygon points="5 4 15 12 5 20 5 4"/><line x1="19" y1="5" x2="19" y2="19"/>',
  prev: '<polygon points="19 20 9 12 19 4 19 20"/><line x1="5" y1="19" x2="5" y2="5"/>',
  heart: '<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
  eyeOff: '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><path d="M1 1l22 22"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/>',
  dollar: '<path d="M12 1v22"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>',
  check: '<path d="M20 6L9 17l-5-5"/>',
  x: '<path d="M18 6L6 18M6 6l12 12"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  star: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
  award: '<circle cx="12" cy="8" r="7"/><path d="M8.21 13.89L7 23l5-3 5 3-1.21-9.12"/>',
  menu: '<path d="M3 12h18M3 6h18M3 18h18"/>',
  trash: '<path d="M3 6h18"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
  send: '<path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4 20-7z"/>',
  lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  vault: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>',
  bulb: '<path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z"/>',
  refresh: '<path d="M23 4v6h-6"/><path d="M1 20v-6h6"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>',
  flag: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><path d="M4 22v-7"/>',
  zap: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
  key: '<path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"/>',
};
const icon = (n, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ''}</svg>`;

// ============================================================ state
const S = {
  user: null,
  games: [],
  gameId: null,
  state: null,
  stateKey: '',
  login: freshLogin(),
  ui: { contractTab: 'action', reveal: new Set(), guideStep: null, chartTab: 'worth', adminOpen: false, studioWeek: 0 },
};
function freshLogin() { return { step: 'user', username: '', info: null, pin: '', firstPin: '', code: '', error: '' }; }
/** Sign-up codes are stored as ABCDEF and shown as ABC-DEF. */
const fmtCode = (c) => (c ? `${c.slice(0, 3)}-${c.slice(3)}` : '');

const isOwner = () => S.user?.role === 'owner';
const game = () => S.state?.game;
const me = () => S.state?.roster.find((p) => p.id === S.user.id);
const person = (id) => S.state?.roster.find((p) => p.id === id) || S.state?.owners.find((o) => o.id === id) || S.state?.former?.find((o) => o.id === id);
const nameOf = (id) => (id == null ? 'The Label' : person(id)?.displayName || 'Unknown');
const activeRoster = () => S.state.roster.filter((p) => p.active);
const online = (p) => p?.lastSeen && Date.now() - p.lastSeen < 5 * 60_000;
const live = () => game()?.status === 'active';
// Music lives on streaming sites; name the platform from the link's host.
const PLATFORMS = [
  [/(^|\.)spotify\.com$/, 'Spotify'], [/(^|\.)soundcloud\.com$/, 'SoundCloud'], [/(^|\.)(youtube\.com|youtu\.be)$/, 'YouTube'],
  [/(^|\.)music\.apple\.com$/, 'Apple Music'], [/(^|\.)bandcamp\.com$/, 'Bandcamp'], [/(^|\.)audiomack\.com$/, 'Audiomack'],
  [/(^|\.)tidal\.com$/, 'Tidal'], [/(^|\.)deezer\.com$/, 'Deezer'], [/(^|\.)music\.amazon\./, 'Amazon Music'],
];
function platformOf(url) {
  let host = '';
  try { host = new URL(url).hostname.replace(/^www\./, ''); } catch {}
  return PLATFORMS.find(([re]) => re.test(host))?.[1] || host || 'the web';
}
const listenAttrs = (t) => `href="${esc(t.url)}" target="_blank" rel="noopener noreferrer" data-listen="${t.id}"`;
const uploadsOpen = () => !!game()?.uploads_open && game().status !== 'archived';
/** Students only see the Release Guide once a Record Owner opens it (owners can always preview it). */
const guideOpen = () => isOwner() || !!game()?.guide_open;
const guideToggle = (cls = '') => (isOwner() && game()
  ? `<button class="btn ${cls}" data-act="guide-toggle" data-open="${game().guide_open ? 0 : 1}">${icon(game().guide_open ? 'lock' : 'map')}${game().guide_open ? 'Close the Release Guide' : 'Open the Release Guide'}</button>` : '');
const uploadToggle = (cls = '') => (isOwner() && game().status !== 'archived'
  ? `<button class="btn ${cls}" data-act="uploads" data-open="${uploadsOpen() ? 0 : 1}">${icon(uploadsOpen() ? 'lock' : 'music')}${uploadsOpen() ? 'Close music sharing' : 'Open music sharing'}</button>` : '');

// ============================================================ api
async function api(method, url, body) {
  const init = { method, headers: {}, credentials: 'same-origin' };
  if (body !== undefined) { init.body = JSON.stringify(body); init.headers['Content-Type'] = 'application/json'; }
  const res = await fetch(url, init);
  let data = null;
  try { data = await res.json(); } catch {}
  if (res.status === 401 && S.user && !url.startsWith('/api/login') && !url.startsWith('/api/me/pin')) {
    S.user = null; S.state = null; render();
    throw new Error('Your session ended. Please sign in again.');
  }
  if (!res.ok) throw new Error(data?.error || `Request failed (${res.status})`);
  return data;
}

async function loadMe() {
  const r = await api('GET', '/api/me');
  S.user = r.user;
  S.games = r.games;
  const saved = Number(store.get('cr.game'));
  const ids = liveGames().map((g) => g.id);
  S.gameId = isOwner() ? (ids.includes(saved) ? saved : ids[0] ?? null) : S.user.gameId;
}

async function loadState() {
  if (!S.gameId) { S.state = null; S.stateKey = ''; return; }
  const st = await api('GET', `/api/games/${S.gameId}/state`);
  delete st.serverTime;
  S.rev = st.rev;
  delete st.rev;
  S.loadedAt = Date.now();
  S.state = st;
  S.stateKey = JSON.stringify(st);
  checkLevelUp();
}

async function refresh() {
  try { await loadState(); } catch (e) { toast(e.message, 'err'); }
  render();
}

/** Run a mutation, toast its result, then refresh state. */
async function act(fn, okMsg) {
  try {
    const r = await fn();
    if (okMsg) toast(okMsg, 'ok');
    await refresh();
    return r ?? true;
  } catch (e) {
    toast(e.message, 'err');
    return false;
  }
}

function checkLevelUp() {
  const m = me();
  if (!m) return;
  const key = `cr.lvl.${S.gameId}.${m.id}`;
  const prev = Number(store.get(key) || 0);
  if (prev && m.progress.level > prev) {
    toast(`Level up! You're now Level ${m.progress.level}: ${m.progress.title}`, 'gold', 'zap');
    confetti();
  }
  store.set(key, m.progress.level);
}

// ============================================================ toasts, confetti, modal
function toast(msg, type = 'ok', ic) {
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.innerHTML = `${icon(ic || (type === 'err' ? 'x' : type === 'gold' ? 'star' : 'check'))}<span>${esc(msg)}</span>`;
  $('#toasts').append(el);
  setTimeout(() => el.remove(), type === 'err' ? 5000 : 3500);
}

function confetti() {
  const colors = ['#d62839', '#f5c04a', '#ffffff', '#ff4d5e', '#3ddc97', '#b18cff'];
  for (let i = 0; i < 70; i++) {
    const c = document.createElement('i');
    c.className = 'confetti';
    c.style.left = Math.random() * 100 + 'vw';
    c.style.background = colors[i % colors.length];
    c.style.animationDuration = 1.6 + Math.random() * 1.8 + 's';
    c.style.animationDelay = Math.random() * 0.4 + 's';
    c.style.transform = `rotate(${Math.random() * 360}deg)`;
    document.body.append(c);
    setTimeout(() => c.remove(), 4200);
  }
}

function modal(html, { wide = false } = {}) {
  $('#modal-root').innerHTML = `<div class="modal-bg" data-act="modal-bg"><div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true">${html}</div></div>`;
  const first = $('#modal-root input:not([type=hidden]):not([type=checkbox]):not([type=radio]), #modal-root textarea, #modal-root select');
  if (first) setTimeout(() => first.focus(), 30);
}
const closeModal = () => { $('#modal-root').innerHTML = ''; };
const modalOpen = () => !!$('#modal-root').firstChild;
const closeX = '<svg width="8" height="7" viewBox="0 0 8 7" aria-hidden="true"><path d="M0 0h2l2 2 2-2h2L5 3.5 8 7H6L4 5 2 7H0l3-3.5z" fill="#000"/></svg>';
const modalHead = (title, sub = '') => `
  <div class="tb modal-head"><span class="t">${title}</span><button type="button" class="tbtn" data-act="close-modal" aria-label="Close">${closeX}</button></div>
  ${sub ? `<p class="modal-sub">${sub}</p>` : ''}`;

// ============================================================ small components
function avatar(p, cls = '') {
  if (!p) return `<span class="av ${cls}" style="--c:#555">?</span>`;
  const initials = (p.displayName || '?').split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
  return `<span class="av ${cls} ${p.role === 'player' && online(p) ? 'on' : ''}" style="--c:${esc(p.color || '#D62839')}">${esc(initials)}</span>`;
}
const nameLine = (id, cls = 'sm') => {
  const p = person(id);
  if (!p) return `<span class="name-line"><b>The Label</b></span>`;
  return `<span class="name-line">${avatar(p, cls)}<b>${esc(p.displayName)}</b></span>`;
};
const artistLink = (id) => (person(id)?.role === 'player' ? `<a href="#/artist/${id}" style="text-decoration:none">${nameLine(id)}</a>` : nameLine(id));
const empty = (ic, title, text = '', extra = '') => `<div class="empty">${icon(ic)}<b>${title}</b>${text ? `<p>${text}</p>` : ''}${extra}</div>`;
const stat = (label, value, sub = '', cls = '', ic = '') => `<div class="stat ${cls}"><small>${ic ? icon(ic) : ''}${label}</small><b>${value}</b>${sub ? `<div class="sub">${sub}</div>` : ''}</div>`;
function cover(seed, color) {
  const h = hash(seed);
  const c1 = color || `hsl(${h % 360} 70% 45%)`;
  const c2 = `hsl(${(h >> 8) % 360} 65% 22%)`;
  return `--c1:${esc(c1)};--c2:${c2}`;
}
const badgesHtml = (badges) => (badges?.length ? `<div class="badges">${badges.map((b) => `<span class="badge" title="${esc(b.desc)}">${icon('award')}${esc(b.name)}</span>`).join('')}</div>` : '');
const phaseLabel = { setup: 'Pre-season', active: 'Season live', showcase: 'Showcase', archived: 'Archived', offloaded: 'Offloaded' };
const phaseClass = { setup: 'offered', active: 'active', showcase: 'review', archived: 'cancelled', offloaded: 'cancelled' };
/** Seasons that still have data (offloaded ones only keep a one-line record). */
const liveGames = () => S.games.filter((x) => x.status !== 'offloaded');
const ranking = () => [...activeRoster()].sort((a, b) => b.stats.netWorth - a.stats.netWorth || b.progress.xp - a.progress.xp);

// ============================================================ contracts logic (client mirror of the server rules)
const STATUS = {
  offered: 'Offer sent', countered: 'Countered', review: 'Label review', active: 'In progress',
  delivered: 'Delivered', completed: 'Paid', declined: 'Declined', rejected: 'Rejected', cancelled: 'Cancelled',
};
const OPEN = ['offered', 'countered', 'review', 'active', 'delivered'];
const STEPS = ['Offer', 'Agreed', 'Label review', 'In progress', 'Delivered', 'Paid'];
const stepIndex = { offered: 0, countered: 0, review: 2, active: 3, delivered: 4, completed: 6 };

function actionsFor(c) {
  const u = S.user;
  const out = [];
  const seller = u.id === c.sellerId;
  const buyer = u.id === c.buyerId;
  const isLive = live();
  if (seller && c.status === 'offered' && isLive) out.push(['accept', 'Sign contract', 'primary'], ['decline', 'Decline', 'danger']);
  if (seller && c.status === 'countered') out.push(['decline', 'Retract', 'danger']);
  if (buyer && ['offered', 'countered'].includes(c.status)) out.push(['withdraw', 'Withdraw', 'danger']);
  if (seller && c.status === 'active') out.push(['deliver', 'Mark delivered', 'primary']);
  if (buyer && c.status === 'delivered') out.push(['confirm', 'Confirm & pay', 'green'], ['revise', 'Request changes', '']);
  if (isOwner() && c.status === 'review') out.push(['approve', 'Approve', 'green'], ['reject', 'Reject', 'danger']);
  if (isOwner() && ['active', 'delivered'].includes(c.status)) out.push(['complete', 'Force pay out', '']);
  if (isOwner() && ['active', 'delivered', 'completed'].includes(c.status) && !c.events.some((e) => e.action === 'late_fee')) out.push(['late_fee', 'Late fee', 'danger']);
  if (isOwner() && ['active', 'delivered'].includes(c.status)) out.push(['undone', 'Work not done', 'danger']);
  if (isOwner() && OPEN.includes(c.status) && c.status !== 'review') out.push(['cancel', 'Void & refund', 'danger']);
  return out;
}
const needsMe = (c) => actionsFor(c).some(([a]) => ['accept', 'confirm', 'approve', 'deliver'].includes(a));

/** How a deal was priced from the rate sheet, e.g. "3 hours × $40" or "Project rate". */
function pricingText(c) {
  if (!c.jobId) return '';
  const job = S.state.rates.jobs.find((j) => j.id === c.jobId);
  if (c.pricing === 'project') return 'Project rate';
  const unit = job?.unit === 'item' ? 'item' : 'hour';
  return `${plural(c.quantity, unit)} × ${money(c.unitRate)}`;
}

function stepper(c, mini = false) {
  const dead = ['declined', 'rejected', 'cancelled'].includes(c.status);
  const idx = dead ? -1 : stepIndex[c.status];
  return `<div class="stepper ${mini ? 'mini' : ''} ${dead ? 'dead' : ''}">${STEPS.map((s, i) =>
    `<div class="st ${i < idx ? 'done' : ''} ${i === idx ? 'cur' : ''}"><span class="dot"></span>${s}</div>`).join('')}</div>`;
}

/** Deadline badge for a deal: due soon, overdue, or delivered on time / late. Due dates count school days (no weekends). */
function dueBadge(c, { long = false } = {}) {
  if (!c.dueAt) return '';
  const when = new Date(c.dueAt).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
  if (c.overdue) return `<span class="due due-over" title="Was due by the end of ${when}">Overdue (was due ${when})</span>`;
  if (c.status === 'active') {
    const today = new Date(); const tomorrow = new Date(Date.now() + 86_400_000); const due = new Date(c.dueAt);
    const label = due.toDateString() === today.toDateString() ? 'Due today' : due.toDateString() === tomorrow.toDateString() ? 'Due tomorrow' : `Due ${when}`;
    return `<span class="due ${label !== `Due ${when}` ? 'due-soon' : ''}" title="Due by the end of ${when}. Weekends don't count.">${label}</span>`;
  }
  if (c.deliveredAt && ['delivered', 'completed'].includes(c.status)) return c.late ? `<span class="due due-over" title="Was due ${when}">Delivered late</span>` : `<span class="due due-ok">On time</span>`;
  return long ? `<span class="due" title="Due ${when}">Due ${when}</span>` : '';
}
const overdueDeals = () => (S.state?.contracts || []).filter((c) => c.overdue);

function contractCard(c) {
  const acts = actionsFor(c);
  const needs = needsMe(c);
  return `<div class="it contract st-${c.status} ${needs ? 'sel' : ''}" data-act="nav" data-to="#/contract/${c.id}">
    <span class="chip s-${c.status}">${STATUS[c.status]}</span>
    <div class="it-main"><div><b>${esc(c.title)}</b> <span class="c-no mono">${cno(c.id)}</span>${needs ? ' <span class="needs-tag">Your move</span>' : ''}${commentChip(c)}</div>
      <div class="sub">${esc(nameOf(c.buyerId))} hired ${esc(nameOf(c.sellerId))}${c.jobId ? ` · ${esc(pricingText(c))}` : ''}${!c.dueAt && c.dueDays ? ` · due ${plural(c.dueDays, 'school day')} after approval` : ''} ${dueBadge(c)}</div></div>
    <div class="it-amt mono">${money(c.amount)}</div>
    ${acts.length ? `<div class="c-actions">${acts.slice(0, 3).map(([a, l, k]) => `<button class="btn sm ${k}" data-act="contract" data-id="${c.id}" data-a="${a}">${l}</button>`).join('')}</div>` : ''}
  </div>`;
}

// ============================================================ messages
// Private conversations. 'dm:<artistId>' is one artist and the Record Owners; 'deal:<id>'
// is the comments on a deal (its two artists and the owners). Artists can't DM each other.
const allMsgs = () => S.state?.messages || [];
const msgsIn = (thread) => allMsgs().filter((m) => m.thread === thread);
const readAt = (thread, uid = S.user.id) => (S.state?.messageReads || []).find((r) => r.thread === thread && r.userId === uid)?.at || 0;
const authorIsOwner = (m) => !!S.state?.owners.find((o) => o.id === m.authorId);
/**
 * Unread messages in a conversation, for me. Owners count only what artists wrote
 * (a message another teacher sent isn't something to answer); artists count everything not theirs.
 */
const unreadIn = (thread) => {
  const since = readAt(thread);
  return msgsIn(thread).filter((m) => m.at > since && m.authorId !== S.user.id && (!isOwner() || !authorIsOwner(m)));
};
const dmThreads = () => [...new Set(allMsgs().filter((m) => m.thread.startsWith('dm:')).map((m) => m.thread))];
const dealThreads = () => [...new Set(allMsgs().filter((m) => m.thread.startsWith('deal:')).map((m) => m.thread))];
const unreadDms = () => (isOwner() ? dmThreads() : [`dm:${S.user.id}`]).filter((t) => unreadIn(t).length).length;
const unreadDealComments = () => dealThreads().filter((t) => unreadIn(t).length).length;
const dealOf = (thread) => S.state.contracts.find((c) => `deal:${c.id}` === thread);
/** An artist's conversation is "waiting for a reply" when an artist wrote last. */
const waitingReply = (thread) => { const l = msgsIn(thread).at(-1); return !!l && !authorIsOwner(l); };
const canWrite = () => S.state && !['archived', 'offloaded'].includes(S.state.game.status);
S.ui.drafts = S.ui.drafts || {};

/** One conversation: the messages, then a box to write. */
function threadView(thread, { placeholder = 'Write a message…', emptyText = 'No messages yet.', compact = false } = {}) {
  const list = msgsIn(thread);
  const since = readAt(thread);
  // Owners: show when the artist last read the conversation, under the last owner message.
  const artistId = thread.startsWith('dm:') ? Number(thread.slice(3)) : null;
  const seenAt = isOwner() && artistId ? readAt(thread, artistId) : 0;
  const lastMine = [...list].reverse().find((m) => authorIsOwner(m));
  const bubble = (m) => {
    const mine = m.authorId === S.user.id;
    const fresh = !mine && m.at > since;
    return `<div class="msg ${mine ? 'mine' : ''} ${authorIsOwner(m) ? 'from-owner' : ''} ${fresh ? 'new' : ''}" data-msg="${m.id}">
      ${mine ? '' : avatar(person(m.authorId), 'sm')}
      <div class="msg-b"><div class="msg-meta"><b>${esc(nameOf(m.authorId))}</b>${authorIsOwner(m) ? ' <span class="tag">Record Owner</span>' : ''}<time title="${esc(new Date(m.at).toLocaleString())}">${ago(m.at)}</time>
        ${isOwner() ? `<button class="msg-del" data-act="msg-delete" data-id="${m.id}" aria-label="Delete this message" title="Delete">${icon('trash')}</button>` : ''}</div>
        <div class="msg-text">${esc(m.body)}</div>
        ${seenAt && lastMine && m.id === lastMine.id && seenAt >= m.at ? `<small class="seen">Seen ${ago(seenAt)}</small>` : ''}</div></div>`;
  };
  return `<div class="thread ${compact ? 'compact' : ''}" data-thread="${thread}">
    <div class="msgs" data-scroll-end="1">${list.length ? list.map(bubble).join('') : `<p class="muted msgs-empty">${emptyText}</p>`}</div>
    ${canWrite() ? `<form class="msg-compose" data-form="msg"><input type="hidden" name="thread" value="${thread}" />
      <textarea name="body" rows="2" maxlength="1000" required placeholder="${esc(placeholder)}" data-draft="${thread}" aria-label="Message">${esc(S.ui.drafts[thread] || '')}</textarea>
      <button class="btn primary">${icon('send')}Send</button></form>` : '<p class="muted">This season is archived. Messages are read-only.</p>'}</div>`;
}

/** Comments on a deal, on the contract page and in the review queue. */
function dealComments(c, { compact = false } = {}) {
  const t = `deal:${c.id}`;
  const ownerAsk = isOwner() && c.status === 'review';
  return `<div class="card deal-comments" id="comments"><div class="card-head"><h3>${icon('message')}Questions &amp; comments</h3><span class="more">${plural(msgsIn(t).length, 'comment')}</span></div>
    <p class="muted" style="margin-top:-6px">${isOwner() ? `Only ${esc(firstName(c.buyerId))}, ${esc(firstName(c.sellerId))} and the Record Owners see these.` : 'Only the two artists on this deal and the Record Owners see these.'}${ownerAsk ? ' Ask about anything that isn\'t clear before you approve.' : ''}</p>
    ${threadView(t, { compact, placeholder: ownerAsk ? `Ask ${firstName(c.buyerId)} and ${firstName(c.sellerId)} about this deal…` : 'Ask a question or add a detail…', emptyText: 'No comments yet.' })}</div>`;
}

/** Owners, from the review queue: the deal's comments in a pop-up, so they stay in the queue. */
function dealAskModal(id) {
  const c = S.state.contracts.find((x) => x.id === Number(id));
  if (!c) return;
  modal(`${modalHead(`Questions about ${esc(c.title)}`, `${esc(nameOf(c.buyerId))} hires ${esc(nameOf(c.sellerId))} for ${money(c.amount)}. They see your question on the deal, in their reminders, and can answer here.`)}
    ${c.terms ? `<div class="terms" style="margin-bottom:12px">${esc(c.terms)}</div>` : ''}
    <div id="deal-ask" data-modal-thread="deal:${c.id}">${threadView(`deal:${c.id}`, { compact: true, placeholder: `Ask ${firstName(c.buyerId)} and ${firstName(c.sellerId)} about this deal…`, emptyText: 'No questions yet. Ask about anything that isn\'t clear.' })}</div>
    <div class="modal-foot"><a class="btn ghost" href="#/contract/${c.id}" data-act="close-modal">Open the contract</a>${c.status === 'review' ? `<button class="btn green" data-act="contract" data-id="${c.id}" data-a="approve">${icon('check')}Approve</button>` : ''}<button type="button" class="btn" data-act="close-modal">Done</button></div>`);
  afterRender();
}

/** After sending from the review queue's pop-up, show the new comment in it. */
function refreshAskModal() {
  const box = $('#deal-ask'); if (!box) return;
  const c = S.state.contracts.find((x) => `deal:${x.id}` === box.dataset.modalThread); if (!c) return;
  box.innerHTML = threadView(box.dataset.modalThread, { compact: true, placeholder: `Ask ${firstName(c.buyerId)} and ${firstName(c.sellerId)} about this deal…` });
  box.querySelector('textarea')?.focus();
}

/** A chip saying how many comments a deal has, and whether any are new. */
function commentChip(c) {
  const t = `deal:${c.id}`; const n = msgsIn(t).length; const u = unreadIn(t).length;
  if (!n) return '';
  return `<span class="cm-chip ${u ? 'new' : ''}" title="${plural(n, 'comment')}">${icon('message')}${n}${u ? ` · ${u} new` : ''}</span>`;
}

/** Messages page. Artists: their conversation with the Record Owners, plus deal comments. Owners: every artist. */
function messagesView(id) {
  const st = S.state;
  if (!isOwner()) {
    const t = `dm:${S.user.id}`;
    const deals = dealThreads().map(dealOf).filter(Boolean).sort((a, b) => (msgsIn(`deal:${b.id}`).at(-1)?.at || 0) - (msgsIn(`deal:${a.id}`).at(-1)?.at || 0));
    return `${pageHead('You', 'Messages', 'A private conversation between you and the Record Owners (your teachers). Ask questions, get feedback. Other artists can\'t see it.')}
      <div class="grid-2" style="margin-top:0"><div class="card"><div class="card-head"><h3>${icon('shield')}Record Owners</h3></div>
        ${threadView(t, { placeholder: 'Write to the Record Owners…', emptyText: 'No messages yet. Write to your teachers here any time.' })}</div>
      <div class="card"><div class="card-head"><h3>${icon('file')}Comments on your deals</h3></div>
        ${deals.length ? `<div class="convos">${deals.map((c) => convoRow(`deal:${c.id}`, `#/contract/${c.id}`, esc(c.title), `${esc(nameOf(c.buyerId))} hired ${esc(nameOf(c.sellerId))}`)).join('')}</div>`
    : '<p class="muted">Questions and comments on your deals show up here. Open a contract to comment on it.</p>'}</div></div>`;
  }
  const people = st.roster.filter((p) => p.active || msgsIn(`dm:${p.id}`).length);
  const sel = Number(id) || null;
  const last = (t) => msgsIn(t).at(-1)?.at || 0;
  const filter = S.ui.msgFilter || 'all';
  let rows = people.map((p) => ({ p, t: `dm:${p.id}` }))
    .sort((a, b) => (unreadIn(b.t).length ? 1 : 0) - (unreadIn(a.t).length ? 1 : 0) || last(b.t) - last(a.t) || a.p.displayName.localeCompare(b.p.displayName));
  if (filter === 'unread') rows = rows.filter((r) => unreadIn(r.t).length);
  if (filter === 'reply') rows = rows.filter((r) => waitingReply(r.t));
  const deals = dealThreads().map(dealOf).filter(Boolean).sort((a, b) => last(`deal:${b.id}`) - last(`deal:${a.id}`));
  const selP = sel && st.roster.find((p) => p.id === sel);
  const tabs = [['all', 'Everyone'], ['unread', `Unread (${people.filter((p) => unreadIn(`dm:${p.id}`).length).length})`], ['reply', 'Waiting for a reply']];
  return `${pageHead('The Label', 'Messages', 'Private conversations with each artist. Every Record Owner can read and answer them; artists can\'t see each other\'s.', canWrite() ? `<button class="btn primary" data-act="msg-new">${icon('send')}Message artists</button>` : '')}
    <div class="msg-layout">
      <div class="card convo-list"><div class="tabs sm">${tabs.map(([k, l]) => `<button class="tab ${filter === k ? 'on' : ''}" data-act="msg-filter" data-f="${k}">${l}</button>`).join('')}</div>
        ${rows.length ? `<div class="convos">${rows.map(({ p, t }) => convoRow(t, `#/messages/${p.id}`, esc(p.displayName), '', p.id === sel, p)).join('')}</div>` : '<p class="muted">Nobody here.</p>'}</div>
      <div class="card convo-main">${selP ? `<div class="card-head"><h3>${avatar(selP, 'sm')}<a href="#/artist/${selP.id}">${esc(selP.displayName)}</a></h3>${bandChips(selP.id)}</div>
          ${threadView(`dm:${selP.id}`, { placeholder: `Write to ${firstName(selP.id)}…`, emptyText: `No messages with ${esc(firstName(selP.id))} yet.` })}`
    : empty('message', 'Pick an artist', 'Choose someone on the left to read or write to them, or use "Message artists" to send one message to several at once.')}</div>
    </div>
    <div class="card"><div class="card-head"><h3>${icon('file')}Deal comments</h3><span class="more">${plural(deals.length, 'deal')}</span></div>
      <p class="muted" style="margin-top:-6px">Questions and comments on deals. Ask about a deal from the Review queue or the contract page.</p>
      ${deals.length ? `<div class="convos">${deals.slice(0, 30).map((c) => convoRow(`deal:${c.id}`, `#/contract/${c.id}`, `${esc(c.title)} <span class="c-no mono">${cno(c.id)}</span>`, `${esc(nameOf(c.buyerId))} hired ${esc(nameOf(c.sellerId))} · ${STATUS[c.status]}`)).join('')}</div>` : '<p class="muted">No deal comments yet.</p>'}</div>`;
}

function convoRow(thread, href, title, sub, sel = false, p = null) {
  const l = msgsIn(thread).at(-1);
  const u = unreadIn(thread).length;
  const wait = isOwner() && thread.startsWith('dm:') && waitingReply(thread);
  return `<a class="convo ${sel ? 'sel' : ''} ${u ? 'unread' : ''}" href="${href}">${p ? avatar(p, 'sm') : `<span class="convo-ic">${icon('file')}</span>`}
    <div class="convo-main-t"><div class="convo-top"><b>${title}</b>${l ? `<time>${ago(l.at)}</time>` : ''}</div>
      <div class="convo-sub">${l ? `${l.authorId === S.user.id ? 'You: ' : `${esc(firstName(l.authorId))}: `}${esc(l.body.slice(0, 90))}` : `<span class="dim">${sub || 'No messages yet'}</span>`}</div>
      ${l && sub ? `<div class="convo-sub dim">${sub}</div>` : ''}</div>
    ${u ? `<span class="count">${u}</span>` : wait ? '<span class="tag">Reply</span>' : ''}</a>`;
}

/** Owners: one message to several artists (each gets it privately). */
function msgNewModal(preset = []) {
  const r = activeRoster().sort((a, b) => a.displayName.localeCompare(b.displayName));
  modal(`${modalHead('Message artists', 'Each artist gets it in their own private conversation with the Record Owners, so their replies stay private.')}
    <form data-form="msg-bulk" id="msg-bulk-form">
      ${bands().length ? `<div class="field"><span>Pick a band</span><div class="band-chips">${bands().map((b) => `<button type="button" class="band-chip" data-act="msg-pick-band" data-id="${b.id}">${icon('music')}${esc(b.name)}</button>`).join('')}</div></div>` : ''}
      <div class="field"><span>Artists</span><label class="check"><input type="checkbox" name="all" value="1" data-change="pick-all" data-target="msg-pick" /> Every active artist (${r.length})</label>
        <div class="pick-list" id="msg-pick">${r.map((p) => `<label class="check"><input type="checkbox" name="u" value="${p.id}" ${preset.includes(p.id) ? 'checked' : ''} /> ${esc(p.displayName)}</label>`).join('') || '<span class="muted">No artists yet.</span>'}</div></div>
      <label class="field"><span>Message</span><textarea name="body" rows="4" maxlength="1000" required placeholder="Check your deals before Friday…"></textarea></label>
      <div class="modal-foot"><button type="button" class="btn ghost" data-act="close-modal">Cancel</button><button class="btn primary">${icon('send')}Send</button></div></form>`);
}

// After each render: scroll conversations to the newest message, and mark what's on screen read.
const reading = new Set();
function afterRender() {
  for (const el of document.querySelectorAll('[data-scroll-end]')) el.scrollTop = el.scrollHeight;
  if (document.hidden || !S.state) return;
  for (const el of document.querySelectorAll('.thread[data-thread]')) {
    const t = el.dataset.thread;
    const u = unreadIn(t);
    if (!u.length || reading.has(t)) continue;
    const at = Math.max(...u.map((m) => m.at));
    reading.add(t);
    api('POST', `/api/games/${S.gameId}/messages/read`, { thread: t, at }).then(() => {
      // Only my own counts change, so update them here instead of reloading the season.
      const rows = S.state.messageReads || (S.state.messageReads = []);
      const r = rows.find((x) => x.thread === t && x.userId === S.user.id);
      if (r) r.at = Math.max(r.at, at); else rows.push({ userId: S.user.id, thread: t, at });
      S.stateKey = JSON.stringify(S.state);
      // Update the unread counts in the menu, unless that would interrupt typing.
      const a = document.activeElement;
      if (!modalOpen() && !(a && ['INPUT', 'TEXTAREA', 'SELECT'].includes(a.tagName))) render();
    }).catch(() => {}).finally(() => reading.delete(t));
  }
}


// ============================================================ reminders
const DAY_MS = 86_400_000;
const STUCK_DAYS = 2; // a delivered deal not confirmed, or an offer not signed, after this many days needs closing out
const firstName = (id) => nameOf(id).split(' ')[0];
const daysAgo = (ms) => Math.floor((Date.now() - ms) / DAY_MS);
const agoDays = (ms) => { const d = daysAgo(ms); return d <= 0 ? 'today' : d === 1 ? 'yesterday' : `${d} days ago`; };
/** When a deal got to its current step: the latest event, or its last update. */
const sinceOf = (c) => Math.max(c.updatedAt || 0, ...(c.events || []).map((e) => e.at || 0));
/** The last reminder sent about a deal (owners see them all). */
const lastReminder = (c) => (S.state?.reminders || []).filter((r) => r.contractId === c.id).sort((a, b) => b.at - a.at)[0];

/**
 * Owners: deals that need closing out, in groups. Each row says who it's waiting on.
 * Once the season has ended, every deal still open is listed.
 */
function closeOutGroups() {
  const st = S.state; if (!st) return [];
  const ended = ['showcase', 'archived'].includes(st.game.status);
  const now = Date.now();
  const used = new Set();
  const take = (list) => list.filter((c) => !used.has(c.id) && used.add(c.id));
  const open = st.contracts.filter((c) => ['offered', 'countered', 'active', 'delivered'].includes(c.status));
  const groups = [
    { key: 'overdue', title: 'Overdue: the work is late', icon: 'flag', who: 'seller',
      help: 'Past the due date and not delivered. Remind the artist, or open the deal to charge the late fee, mark the work not done, or void it.',
      list: take(open.filter((c) => c.status === 'active' && c.overdue)),
      why: (c) => `Was due ${new Date(c.dueAt).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}. Waiting on ${esc(firstName(c.sellerId))} to deliver.` },
    { key: 'confirm', title: 'Delivered, not confirmed', icon: 'check', who: 'buyer',
      help: `Delivered ${STUCK_DAYS}+ days ago and the client hasn't confirmed. Remind them, or <b>Pay out</b> if the work is done.`,
      list: take(open.filter((c) => c.status === 'delivered' && (ended || now - sinceOf(c) >= STUCK_DAYS * DAY_MS))),
      why: (c) => `${esc(firstName(c.sellerId))} delivered ${agoDays(sinceOf(c))}. Waiting on ${esc(firstName(c.buyerId))} to confirm & pay.` },
    { key: 'unsigned', title: 'Offers nobody signed', icon: 'file', who: 'seller',
      help: `Offered ${STUCK_DAYS}+ days ago and still not signed. Remind the artist, or <b>Void</b> it to refund the client.`,
      list: take(open.filter((c) => c.status === 'offered' && (ended || now - sinceOf(c) >= STUCK_DAYS * DAY_MS))),
      why: (c) => `${esc(firstName(c.buyerId))} offered it ${agoDays(sinceOf(c))}. Waiting on ${esc(firstName(c.sellerId))} to sign or decline.` },
  ];
  if (ended) {
    groups.push({ key: 'ended', title: 'Still open after the season ended', icon: 'lock', who: 'seller',
      help: 'The season is over, so finish these: pay out work that was done, or void the rest to refund the client.',
      list: take(open), why: (c) => `${STATUS[c.status]}.${c.status === 'active' ? ` Waiting on ${esc(firstName(c.sellerId))} to deliver.` : ''}` });
  }
  return groups.filter((g) => g.list.length);
}
const closeOutCount = () => closeOutGroups().reduce((a, g) => a + g.list.length, 0);
/** Who a reminder about this deal goes to (the server decides the same way). */
const remindWho = (c) => ({ offered: c.sellerId, active: c.sellerId, delivered: c.buyerId })[c.status] ?? null;

function closeOutRow(c, g) {
  const who = remindWho(c);
  const last = lastReminder(c);
  const canRemind = who != null && ['active', 'showcase'].includes(S.state.game.status);
  const fix = c.status === 'delivered' ? ['complete', 'Pay out', 'green'] : c.status === 'active' ? null : ['cancel', 'Void & refund', 'danger'];
  return `<div class="co-row">
    <div class="co-main"><a href="#/contract/${c.id}"><b>${esc(c.title)}</b></a> <span class="c-no mono">${cno(c.id)}</span> <span class="chip s-${c.status}">${STATUS[c.status]}</span>
      <div class="sub">${esc(nameOf(c.buyerId))} hired ${esc(nameOf(c.sellerId))} · ${money(c.amount)}</div>
      <div class="co-why">${g.why(c)}</div>
      ${last ? `<div class="co-last">${icon('clock')}Reminded ${esc(firstName(last.userId))} ${ago(last.at)}${last.seenAt ? ' · seen' : ''}</div>` : ''}</div>
    <div class="c-actions">${canRemind ? `<button class="btn sm primary" data-act="remind" data-ids="${c.id}">${icon('bell')}Remind ${esc(firstName(who))}</button>` : ''}
      ${fix ? `<button class="btn sm ${fix[2]}" data-act="contract" data-id="${c.id}" data-a="${fix[0]}">${fix[1]}</button>` : ''}
      <a class="btn sm" href="#/contract/${c.id}">Open</a></div></div>`;
}

function closeOutView() {
  const groups = closeOutGroups();
  const live = ['active', 'showcase'].includes(S.state.game.status);
  const all = groups.flatMap((g) => g.list).filter((c) => remindWho(c) != null);
  const review = S.state.contracts.filter((c) => c.status === 'review').length;
  return `<div class="card"><div class="card-head"><h3>${icon('check')}Close out deals</h3><span class="more">${plural(closeOutCount(), 'deal')}</span></div>
      <p class="muted" style="margin-top:-4px">Deals that are stuck: late work, deliveries nobody confirmed, and offers nobody signed. <b>Remind</b> sends the artist a note they see on every page until they tap <i>Got it</i>. Artists also get automatic reminders when their work is due today, tomorrow or overdue.</p>
      ${review ? `<div class="note">${icon('shield')}${plural(review, 'deal')} waiting for your approval in the <a href="#/admin/review">Review queue</a>.</div>` : ''}
      ${all.length && live ? `<div><button class="btn primary" data-act="remind-all" data-ids="${all.map((c) => c.id).join(',')}">${icon('bell')}Remind everyone (${all.length})</button></div>` : ''}
      ${groups.length ? '' : empty('check', 'Nothing to close out', 'Every open deal is on track.')}</div>
    ${groups.map((g) => `<div class="card co-group co-${g.key}"><div class="card-head"><h3>${icon(g.icon)}${g.title}</h3><span class="more">${g.list.length}</span></div>
      <p class="muted" style="margin-top:-4px">${g.help}</p>
      ${live && g.list.some((c) => remindWho(c) != null) && g.list.length > 1 ? `<div><button class="btn sm" data-act="remind-all" data-ids="${g.list.filter((c) => remindWho(c) != null).map((c) => c.id).join(',')}" style="margin-bottom:8px">${icon('bell')}Remind all ${g.list.length}</button></div>` : ''}
      <div class="co-list">${g.list.map((c) => closeOutRow(c, g)).join('')}</div></div>`).join('')}`;
}

/**
 * Artists: what they need to do on their deals, worked out live (due today/tomorrow/overdue,
 * offers to sign, deliveries to confirm), plus reminders a teacher sent that they haven't dismissed.
 */
function artistReminders() {
  const st = S.state; const m = me(); if (!st || !m) return { sent: [], auto: [] };
  const sent = (st.reminders || []).filter((r) => r.userId === m.id && !r.seenAt).sort((a, b) => b.at - a.at);
  const auto = [];
  const today = new Date().toDateString(); const tomorrow = new Date(Date.now() + DAY_MS).toDateString();
  for (const c of st.contracts) {
    if (c.sellerId === m.id && c.status === 'active' && c.dueAt) {
      const due = new Date(c.dueAt).toDateString();
      if (c.overdue) auto.push({ level: 'over', c, text: `<b>Overdue:</b> finish "${esc(c.title)}" for ${esc(nameOf(c.buyerId))} and mark it delivered. Late work can be charged the late fee.` });
      else if (due === today) auto.push({ level: 'over', c, text: `<b>Due today:</b> finish "${esc(c.title)}" for ${esc(nameOf(c.buyerId))} and mark it delivered.` });
      else if (due === tomorrow) auto.push({ level: 'soon', c, text: `<b>Due tomorrow:</b> "${esc(c.title)}" for ${esc(nameOf(c.buyerId))}.` });
    }
    if (c.buyerId === m.id && c.status === 'delivered') auto.push({ level: 'soon', c, text: `<b>${esc(nameOf(c.sellerId))} delivered</b> "${esc(c.title)}". Check it, then confirm & pay.` });
    if (c.sellerId === m.id && c.status === 'offered' && live()) auto.push({ level: 'soon', c, text: `<b>${esc(nameOf(c.buyerId))} wants to hire you</b> for "${esc(c.title)}". Sign or decline.` });
  }
  auto.sort((a, b) => (a.level === 'over' ? 0 : 1) - (b.level === 'over' ? 0 : 1));
  // Teacher reminders about a deal already listed above replace the automatic line for it.
  const sentFor = new Set(sent.map((r) => r.contractId));
  return { sent, auto: auto.filter((x) => !sentFor.has(x.c.id)) };
}
const hideKey = () => `cr.remind.hide.${S.gameId}`;
const todayKey = () => new Date().toDateString();

/** The reminder box at the top of every page for artists. */
function remindersStrip(route) {
  if (isOwner() || !me()) return '';
  const { sent, auto } = artistReminders();
  const hidden = store.get(hideKey()) === todayKey();
  const urgent = auto.filter((x) => x.level === 'over');
  // Hidden for today: teacher reminders and overdue/due-today work still show.
  const autoShown = hidden ? urgent : auto;
  // New messages: from the Record Owners, and comments on my deals (not shown on the page where they're open).
  const [r0, r1] = currentRoute();
  const news = [`dm:${S.user.id}`, ...dealThreads()].map((t) => ({ t, u: unreadIn(t) })).filter((x) => x.u.length)
    .filter((x) => !(r0 === 'messages' && x.t.startsWith('dm:')) && !(r0 === 'contract' && x.t === `deal:${r1}`));
  if (!sent.length && !autoShown.length && !news.length) return '';
  const newsRow = ({ t, u }) => {
    const l = u.at(-1); const c = dealOf(t);
    const who = `${esc(nameOf(l.authorId))}${authorIsOwner(l) ? ' (Record Owner)' : ''}`;
    const head = c ? `${who} commented on "${esc(c.title)}":` : `New message from ${who}:`;
    return `<li class="rm-teacher rm-msg">${icon('inbox')}<span><b>${head}</b> ${esc(l.body.length > 140 ? `${l.body.slice(0, 140)}…` : l.body)}${u.length > 1 ? ` <small class="dim">+${u.length - 1} more</small>` : ''}</span><a class="btn sm primary" href="${c ? `#/contract/${c.id}` : '#/messages'}">${c ? 'Open' : 'Reply'}</a></li>`;
  };
  const row = (x) => `<li class="rm-${x.level}">${icon(x.level === 'over' ? 'flag' : 'clock')}<span>${x.text}</span>${route === 'contract' && currentRoute()[1] === String(x.c.id) ? '' : `<a class="btn sm" href="#/contract/${x.c.id}">Open</a>`}</li>`;
  return `<div class="reminders win" role="status" aria-label="Reminders">
    <div class="rm-head">${icon('bell')}<b>Reminders</b>${auto.length && !hidden ? `<button class="btn sm ghost" data-act="remind-hide">Hide for today</button>` : ''}</div>
    <ul>${news.map(newsRow).join('')}${sent.map((r) => `<li class="rm-teacher">${icon('shield')}<span><b>From ${esc(nameOf(r.by))}:</b> ${esc(r.message)} <small class="dim">${ago(r.at)}</small></span>
        ${r.contractId ? `<a class="btn sm" href="#/contract/${r.contractId}">Open</a>` : ''}<button class="btn sm primary" data-act="remind-seen" data-id="${r.id}">Got it</button></li>`).join('')}
      ${autoShown.slice(0, 5).map(row).join('')}
      ${autoShown.length > 5 ? `<li class="rm-more"><a href="#/contracts">+ ${autoShown.length - 5} more in Contracts</a></li>` : ''}</ul></div>`;
}

// ============================================================ login
// ============================================================ privacy
// Keep this in step with what the server actually stores (see README: Privacy).
function privacyModal() {
  modal(`${modalHead('Privacy: only what the game needs', 'Cardinal Records collects the minimum it needs to run the class game, and nothing else.')}
    <div class="privacy">
      <h4>What we keep</h4>
      <ul>
        <li>Your <b>username</b> (set by your Record Owner) and the <b>artist name, role, bio and color</b> you choose.</li>
        <li>Your <b>PIN</b>, so you can sign in. Record Owners can look it up if you forget it, so don't reuse a PIN from anywhere else.</li>
        <li>Your <b>artist profile link</b>, if you add one (a Google Slides or Doc you share).</li>
        <li><b>What you do in the game:</b> your label money, deals and ratings, lobby messages, your messages with the Record Owners and comments on your deals, Release Guide progress and the music links you share.</li>
        <li>When you were <b>last online</b>, for the online dot.</li>
        <li>One <b>sign-in cookie</b> that keeps you signed in on this device for up to 30 days. No other cookies.</li>
      </ul>
      <h4>What we don't collect</h4>
      <ul>
        <li>No email, phone number, address, birthday, photo or location.</li>
        <li>No ads, analytics or tracking, and nothing is sold or shared. The site loads nothing from other companies.</li>
        <li>Music and artist profile links open on the site they're on (Spotify, SoundCloud, Google…), which has its own privacy policy.</li>
      </ul>
      <h4>Who can see it</h4>
      <ul>
        <li><b>Record Owners</b> (your teachers) can see everything, including PINs.</li>
        <li><b>Other artists</b> on your label see your public profile, balance and chart rank, approved deals, the lobby and the Showcase.</li>
        <li>Your <b>fines, transactions and private deal details</b> stay between you, the other artist on that deal, and the Record Owners.</li>
      </ul>
      <h4>How long we keep it</h4>
      <ul>
        <li>You can download your data any time from Data.</li>
        <li>At the end of the season, Record Owners save a backup of the class records and then <b>offload</b> the season, which deletes it from the server.</li>
        <li>The site runs on Render (website) and Neon (database) in the US. Like any web host, they keep short-term technical logs, such as IP addresses, to run their services.</li>
      </ul>
    </div>
    <div class="modal-foot"><button class="btn primary" data-act="close-modal">Got it</button></div>`);
}
const privacyLink = (cls = 'hint', style = '') => `<p class="${cls}"${style ? ` style="${style}"` : ''}><button type="button" class="linkbtn" data-act="privacy">${icon('lock')}Privacy: we only collect what the game needs</button></p>`;

function loginView() {
  const L = S.login;
  let card;
  if (L.step === 'user') {
    card = `
      <h2>Sign in</h2><p class="sub">Enter the username your Record Owner gave you.</p>
      <form data-form="lookup" autocomplete="off">
        <label class="field"><span>Username</span><input name="username" value="${esc(L.username)}" autocapitalize="off" spellcheck="false" placeholder="e.g. lil.cardinal" required /></label>
        <button class="btn primary lg block">Continue</button>
      </form>
      <p class="hint">No account? Ask a Record Owner to sign you to the label.</p>
      ${privacyLink()}`;
  } else if (L.step === 'code') {
    card = `
      <div class="who">${avatar({ displayName: L.info.displayName, color: L.info.color })}<div><b>${esc(L.info.displayName)}</b><small>@${esc(L.info.username)}</small></div>
        <button class="btn ghost sm" data-act="login-back">Not you?</button></div>
      <h2>Enter your sign-up code</h2><p class="sub">First time here! Type the sign-up code your Record Owner gave you. Then you'll pick your own PIN.</p>
      <form data-form="claim-code" autocomplete="off">
        <label class="field"><span>Sign-up code</span><input name="code" class="mono code-in" required maxlength="12" autocapitalize="characters" spellcheck="false" placeholder="ABC-DEF" value="${esc(L.code)}" /></label>
        <div class="pin-err">${esc(L.error)}</div>
        <button class="btn primary lg block">Continue</button>
      </form>
      <p class="hint">No code? Ask your Record Owner. It's on your sign-up slip.</p>
      ${privacyLink()}`;
  } else {
    const titles = { pin: ['Enter your PIN', 'Welcome back to the label.'], claim1: ['Create your PIN', 'Code accepted! Now pick a 4 to 6 digit PIN. Your Record Owner can look it up if you forget.'], claim2: ['Confirm your PIN', 'Type the same PIN one more time.'] };
    const [t, sub] = titles[L.step];
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0', 'ok'];
    card = `
      <div class="who">${avatar({ displayName: L.info.displayName, color: L.info.color })}<div><b>${esc(L.info.displayName)}</b><small>@${esc(L.info.username)}${L.info.role === 'owner' ? ' · Record Owner' : ''}</small></div>
        <button class="btn ghost sm" data-act="login-back">Not you?</button></div>
      <h2>${t}</h2><p class="sub">${sub}</p>
      <div class="pin-dots" id="pin-dots">${[0, 1, 2, 3, 4, 5].map((i) => `<span class="${i < L.pin.length ? 'on' : ''} ${i >= 4 ? 'opt' : ''}"></span>`).join('')}</div>
      <div class="pin-err">${esc(L.error)}</div>
      <div class="keypad">${keys.map((k) => `<button type="button" class="${k === 'ok' ? 'ok' : k === 'del' ? 'del' : ''}" data-act="pin-key" data-k="${k}" aria-label="${k === 'ok' ? 'Submit' : k === 'del' ? 'Delete' : k}">${k === 'ok' ? icon('check') : k === 'del' ? 'Delete' : k}</button>`).join('')}</div>
      <p class="hint">You can also type on your keyboard.</p>
      ${privacyLink()}`;
  }
  const today = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  return `<div class="login">
    <div class="welcome-banner">${bird(30)}<span>WELCOME TO <span class="nb">CARDINAL RECORDS</span></span>${bird(30, 'flip')}</div>
    <div class="win login-win" role="dialog" aria-labelledby="login-t">
      <div class="tb"><span class="t" id="login-t">Log On to Cardinal Records</span></div>
      <div class="login-body">
        <div class="login-art">${bird(56)}<h1>Cardinal<br/>Records</h1>
          <p>Run your corner of the label. Sell your skills, hire your labelmates, stack your cash, and drop your music.</p>
          <div class="login-steps"><span class="chip">Sign</span><span class="chip">Collaborate</span><span class="chip">Get paid</span><span class="chip">Release</span></div></div>
        <div class="login-card">${card}</div>
      </div>
    </div>
    <footer class="taskbar raised"><span class="btn start">${bird(16)}Cardinal</span><span style="flex:1"></span><span class="well tw">${today}</span><span class="well tw" id="clock">${clockText()}</span></footer>
  </div>`;
}

async function pinKey(k) {
  const L = S.login;
  if (k === 'del') L.pin = L.pin.slice(0, -1);
  else if (k === 'ok') return submitPin();
  else if (L.pin.length < 6) L.pin += k;
  L.error = '';
  render();
  if (L.pin.length === 6) submitPin();
}

async function submitPin() {
  const L = S.login;
  if (L.pin.length < 4) { L.error = 'PINs are 4 to 6 digits'; render(); return; }
  try {
    if (L.step === 'claim1') { L.firstPin = L.pin; L.pin = ''; L.step = 'claim2'; render(); return; }
    if (L.step === 'claim2') {
      if (L.pin !== L.firstPin) { Object.assign(L, { step: 'claim1', pin: '', firstPin: '', error: "Those PINs didn't match. Try again." }); render(); shakePin(); return; }
      await api('POST', '/api/claim', { username: L.info.username, code: L.code, pin: L.pin });
    } else {
      await api('POST', '/api/login', { username: L.info.username, pin: L.pin });
    }
    S.login = freshLogin();
    await start();
  } catch (e) {
    L.pin = ''; L.error = e.message; render(); shakePin();
  }
}
const shakePin = () => { const d = $('#pin-dots'); if (d) { d.classList.remove('shake'); void d.offsetWidth; d.classList.add('shake'); } };

// ============================================================ shell
function navItems() {
  const st = S.state;
  const contractsNeeding = st ? st.contracts.filter(needsMe).length : 0;
  const items = [];
  items.push(
    { group: 'The Label' },
    { to: 'hq', label: 'HQ', ic: 'home' },
    ...(lobbyVisible() ? [{ to: 'lobby', label: 'Lobby', ic: 'message' }] : []),
    { to: 'messages', label: 'Messages', ic: 'inbox', count: unreadDms() + unreadDealComments() },
    { to: 'rates', label: 'Rate Sheet', ic: 'dollar' },
    { to: 'contracts', label: 'Contracts', ic: 'file', count: isOwner() ? 0 : contractsNeeding },
    { to: 'jobs', label: 'Job Board', ic: 'bag', count: isOwner() ? labelJobsToPay().length : myRequestsWithHands() },
    { to: 'challenges', label: 'Challenges', ic: 'award', count: challengesToEnter() },
    { to: 'calendar', label: 'Calendar', ic: 'calendar' },
    { to: 'studio', label: 'Studio', ic: 'clock', count: isOwner() ? studioPending().length : 0 },
    { to: 'roster', label: 'Roster', ic: 'users' },
    { to: 'charts', label: 'Charts', ic: 'chart' },
    { group: 'Season Finale' },
    { to: 'showcase', label: 'Showcase', ic: 'music' },
    ...(guideOpen() ? [{ to: 'guide', label: 'Release Guide', ic: 'map' }] : []),
    { group: 'You' },
    { to: 'data', label: 'Data', ic: 'download' },
    { to: 'profile', label: 'Profile', ic: 'user' },
  );
  return items;
}

const BIRD = '<path d="M1 31 L9 24 C5 19 8 13 13 12 L11 3 L18 9 C21 6 26 8 27 12 L32 14 L27 16 C28 24 20 29 11 28 Z"/>';
const bird = (size = 16, cls = '') => `<svg class="bird ${cls}" width="${size}" height="${size}" viewBox="0 0 32 32" aria-hidden="true">${BIRD}</svg>`;

/** The taskbar's red button does the most useful next thing for this person. */
function taskAction() {
  const st = S.state;
  if (!st) return isOwner() ? ['Create a season', '#/admin/new'] : null;
  if (isOwner()) {
    const n = st.contracts.filter((c) => c.status === 'review').length;
    return [n ? `Review queue (${n})` : 'Admin', n ? '#/admin/review' : '#/admin/season'];
  }
  const n = st.contracts.filter(needsMe).length;
  if (n) return [`Your move (${n})`, '#/contracts'];
  if (uploadsOpen() && !me()?.stats.tracks) return ['Share your music', null, 'upload'];
  if (live()) return ['Hire someone', '#/rates'];
  if (['showcase', 'archived'].includes(st.game.status) && guideOpen()) return ['Release Guide', '#/guide'];
  return ['Rate Sheet', '#/rates'];
}

const clockText = () => new Date().toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });

const ADMIN_TABS = [
  ['review', 'Review queue', 'shield'], ['closeout', 'Close out deals', 'check'], ['class', 'Class mode', 'zap'], ['lobby', 'Lobby controls', 'message'], ['roster', 'Roster & PINs', 'users'], ['treasury', 'Treasury & fines', 'dollar'],
  ['rates', 'Rate sheet', 'file'], ['season', 'Season settings', 'clock'], ['seasons', 'All seasons', 'flag'],
  ['backups', 'Backups & offload', 'download'], ['new', 'New season', 'plus'],
];
/** Admin tabs that work without a season open. */
const NO_SEASON_TABS = ['seasons', 'backups', 'new'];

/** The Record Owners' pull-down menu. It sits outside the scrolling menu so it never gets clipped. */
function adminMenu(route) {
  if (!isOwner()) return '';
  const review = S.state ? S.state.contracts.filter((c) => c.status === 'review').length : 0;
  const open = S.ui.adminOpen;
  const items = ADMIN_TABS.filter(([k]) => S.state || NO_SEASON_TABS.includes(k));
  return `<div class="admin-menu">
    <button class="mi admin-btn ${route === 'admin' ? 'on' : ''} ${open ? 'open' : ''}" data-act="admin-menu" aria-haspopup="menu" aria-expanded="${open}">${icon('shield')}Admin${review ? `<span class="count">${review}</span>` : ''}<span class="caret" aria-hidden="true">▾</span></button>
    ${open ? `<div class="admin-drop win" role="menu"><div class="tb"><span class="t">Record Owner</span></div>
      ${items.map(([k, l, ic]) => `<a role="menuitem" href="#/admin/${k}" data-act="admin-go">${icon(ic)}${l}${k === 'review' && review ? `<span class="count">${review}</span>` : ''}</a>`).join('')}</div>` : ''}
  </div>`;
}

/** Owner-only control strip under the menu bar: the season at a glance and the controls used most. */
function adminBar(route) {
  if (!isOwner() || !S.state) return '';
  const st = S.state; const g = st.game; const L = lobby();
  const review = st.contracts.filter((c) => c.status === 'review').length;
  const hidden = st.feed.filter((f) => f.hidden).length;
  const muted = st.roster.filter((p) => p.muted && p.active).length;
  const unclaimed = st.roster.filter((p) => !p.claimed && p.active).length;
  const item = (href, label, n, warn) => `<a class="ab-item ${warn ? 'warn' : ''} ${route === 'admin' && location.hash === href ? 'on' : ''}" href="${href}">${label}${n != null ? `<b>${n}</b>` : ''}</a>`;
  return `<div class="admin-bar" role="toolbar" aria-label="Record Owner controls">
    <span class="ab-title">${icon('shield')}Admin</span>
    <span class="ab-season"><b>${esc(g.name)}</b> <span class="ab-phase">${phaseLabel[g.status]}</span></span>
    <label class="ab-ctl">Lobby <select data-change="lobby-chat" aria-label="Lobby chat setting">${Object.entries(CHAT_LABEL).map(([k, v]) => `<option value="${k}" ${L.chat === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
    ${g.status !== 'archived' ? `<button class="ab-ctl ab-toggle ${uploadsOpen() ? 'on' : ''}" data-act="uploads" data-open="${uploadsOpen() ? 0 : 1}" title="Music sharing">${icon('music')}Music ${uploadsOpen() ? 'open' : 'closed'}</button>` : ''}
    <button class="ab-ctl ab-toggle ${g.guide_open ? 'on' : ''}" data-act="guide-toggle" data-open="${g.guide_open ? 0 : 1}" title="Release Guide for students">${icon('map')}Guide ${g.guide_open ? 'open' : 'hidden'}</button>
    ${item('#/admin/review', 'Review', review, review > 0)}
    ${closeOutCount() ? item('#/admin/closeout', 'Close out', closeOutCount(), true) : ''}
    ${challengesToJudge().length ? item('#/challenges', 'To judge', challengesToJudge().length, true) : ''}
    ${studioPending().length ? item('#/studio', 'Studio requests', studioPending().length, true) : ''}
    ${labelJobsToPay().length ? item('#/jobs', 'Label jobs to pay', labelJobsToPay().length, true) : ''}
    ${item('#/admin/lobby', 'Hidden posts', hidden)}
    ${item('#/admin/lobby', 'Muted', muted)}
    ${unclaimed ? item('#/admin/roster', 'Not signed in', unclaimed, true) : ''}
    <span class="ab-links">${item('#/admin/class', 'Class mode')}${item('#/admin/lobby', 'Lobby controls')}${item('#/admin/roster', 'Roster')}${item('#/admin/treasury', 'Treasury')}${item('#/admin/season', 'Season')}${item('#/admin/backups', 'Backups')}</span>
  </div>`;
}

function shellView(view) {
  const g = game();
  const route = currentRoute()[0];
  const navRoute = { contract: 'contracts', artist: 'roster' }[route] || route;
  const nav = navItems().filter((it) => !it.group).map((it) =>
    `<a href="#/${it.to}" class="mi ${navRoute === it.to ? 'on' : ''}">${it.label}${it.count ? `<span class="count">${it.count}</span>` : ''}</a>`).join('');
  const switcher = isOwner() && S.games.length
    ? `<select class="season-pick" data-change="switch-game" aria-label="Label season">${liveGames().map((x) => `<option value="${x.id}" ${x.id === S.gameId ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select>`
    : g ? `<span class="season-name">${esc(g.name)}</span>` : '';
  const m = me();
  const u = S.user;
  const wells = [];
  if (g) {
    const c = g.clock;
    wells.push(`<span class="well tw phase-${g.status}" title="Season phase">${phaseLabel[g.status]}</span>`);
    wells.push(m ? `<span class="well tw cash" title="Cash on hand">Cash ${money(m.stats.balance)}</span>` : `<span class="well tw cash" title="Label vault">Vault ${money(S.state.vault)}</span>`);
    wells.push(`<span class="well tw" title="${g.status === 'active' ? `${plural(c.daysLeft, 'day')} left` : ''}">Day ${g.status === 'setup' ? 0 : c.day} of ${c.totalDays}</span>`);
    if (m) wells.push(`<a class="well tw lvl" href="#/profile" title="${m.progress.levelXp} / ${m.progress.levelSpan} XP to the next level">Lv ${m.progress.level} ${esc(m.progress.title)}</a>`);
  }
  const ta = taskAction();
  const taBtn = ta ? (ta[2] ? `<button class="btn go task-go" data-act="${ta[2]}">${ta[0]}</button>` : `<a class="btn go task-go" href="${ta[1]}">${ta[0]}</a>`) : '';
  return `<div class="shell">
    <header class="menubar raised">
      <a class="brand" href="#/hq">${bird(18)}Cardinal Records</a>
      ${adminMenu(route)}
      <nav class="menu" aria-label="Main">${nav}</nav>
      <div class="menu-right">${switcher}
        <span class="who-name">${esc(m?.displayName || u.displayName)}</span>
        <button class="mi" data-act="logout">Sign out</button></div>
    </header>
    ${adminBar(route)}
    <section class="view" id="view">${remindersStrip(route)}${u.startingPin && route !== 'profile' ? `<div class="banner red">${icon('key')}<div><b>You're still using your starting PIN</b><p>Pick a new one so nobody else can sign in as you.</p></div><div class="actions"><a class="btn" href="#/profile">Change PIN</a></div></div>` : ''}${view}</section>
    <footer class="taskbar raised">
      <a class="btn start" href="#/hq">${bird(16)}Cardinal</a>
      <div class="tasks">${wells.join('')}</div>
      <span class="well tw clock" id="clock">${clockText()}</span>
      ${taBtn}
    </footer>
  </div>`;
}

const pageHead = (kicker, title, sub = '', actions = '') => `
  <div class="page-head"><div><div class="kicker">${kicker}</div><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ''}</div>${actions ? `<div class="actions">${actions}</div>` : ''}</div>`;

function phaseBanner() {
  const g = game();
  const m = me();
  if (!g) return '';
  if (g.status === 'setup') return `<div class="banner amber">${icon('clock')}<div><b>Pre-season</b><p>The Record Owner hasn't started the clock yet. ${m ? 'Read the rate sheet now so you know what every job pays on Day 1.' : 'Sign your artists, then start the season from Admin → Season settings.'}</p></div>
    <div class="actions">${m ? '<a class="btn" href="#/rates">Rate sheet</a>' : '<a class="btn primary" href="#/admin/season">Season settings</a>'}</div></div>`;
  if (!m && g.status === 'showcase' && closeOutCount()) return `<div class="banner red">${icon('check')}<div><b>Close out the season's deals</b><p>${plural(closeOutCount(), 'deal')} still open. Pay out finished work and void the rest.</p></div><div class="actions"><a class="btn primary" href="#/admin/closeout">Close out deals</a></div></div>`;
  if (g.status === 'active' && uploadsOpen()) return `<div class="banner purple">${icon('upload')}<div><b>Music sharing is open</b><p>${m ? 'A Record Owner opened music sharing early. Share a link to your tracks in the Showcase whenever they are ready.' : 'Artists can share links to their music in the Showcase now.'}</p></div>
    <div class="actions">${m ? '<button class="btn primary" data-act="upload">Share your music</button>' : uploadToggle()}<a class="btn" href="#/showcase">Showcase</a></div></div>`;
  if (g.status === 'active' && g.clock.daysLeft <= 7) return `<div class="banner red">${icon('flag')}<div><b>Final stretch: ${plural(g.clock.daysLeft, 'day')} left</b><p>Wrap up your deals and finish your music. The Showcase opens when the season ends.</p></div></div>`;
  if (g.status === 'showcase' && !uploadsOpen()) return `<div class="banner purple">${icon('music')}<div><b>The season has wrapped</b><p>${m ? 'Get your final mix ready. Music sharing opens once a Record Owner turns it on.' : "Artists can't share their music until you open music sharing."}</p></div>
    <div class="actions">${uploadToggle('primary')}<a class="btn" href="#/showcase">Showcase</a></div></div>`;
  if (g.status === 'showcase') {
    const tracks = m ? m.stats.tracks : 0;
    return `<div class="banner purple">${icon('music')}<div><b>Music sharing is open</b><p>${m ? (tracks ? `You've shared ${plural(tracks, 'track')}. Next: get it on streaming services.` : 'Share a link to the music you made this season so your labelmates can listen.') : 'Artists are sharing their music now.'}</p></div>
      <div class="actions">${uploadToggle()}${m && !tracks ? '<button class="btn primary" data-act="upload">Share your music</button>' : ''}${m && tracks && guideOpen() ? `<button class="btn primary" data-act="guide-modal">${m.stats.released ? 'Review' : 'Open'} Release Guide</button>` : ''}<a class="btn" href="#/showcase">Listen</a></div></div>`;
  }
  if (g.status === 'archived') return `<div class="banner grey">${icon('lock')}<div><b>This season is archived</b><p>Everything is read-only now. You can still listen to the Showcase and download all the data.</p></div><div class="actions"><a class="btn" href="#/data">Download data</a></div></div>`;
  return '';
}

// ============================================================ views
/** HQ card: what's open on the Job Board right now (label jobs first), with the right button for each role. */
function hqJobBoard() {
  const st = S.state; const m = me();
  // Open label jobs, plus ones still needing something: you're picked (artist) or someone is waiting to be paid (owner).
  const labelOpen = st.requests.filter((q) => q.kind === 'label' && (q.status === 'open' || q.myStatus === 'picked' || (q.applicants || []).some((a) => a.status === 'picked')));
  const artistOpen = st.requests.filter((q) => q.kind !== 'label' && q.status === 'open');
  const list = [...labelOpen, ...artistOpen].slice(0, 5);
  const more = labelOpen.length + artistOpen.length - list.length;
  const postable = ['active', 'showcase'].includes(st.game.status);
  const btn = isOwner() ? (postable ? `<button class="btn sm primary" data-act="label-job-new">${icon('plus')}Post a label job</button>` : '')
    : m && live() ? `<button class="btn sm primary" data-act="request-new">${icon('plus')}Post a request</button>` : '';
  const row = (q) => {
    const label = q.kind === 'label';
    const who = label ? '<b>The label</b>' : `<b>${esc(nameOf(q.userId))}</b>`;
    const what = label ? esc(payoutName(q)) : requestWhat(q);
    const tag = label ? (q.myStatus === 'picked' ? "You're picked!" : q.myStatus === 'paid' ? 'Paid' : (q.applicants || []).some((a) => a.status === 'picked') ? 'Waiting to be paid' : q.applied ? 'Hand raised' : q.spots == null ? 'As many as possible' : `${q.picked.length} of ${q.spots} picked`)
      : q.userId === S.user.id ? plural(q.applicantCount, 'hand') : q.applied ? 'Hand raised' : plural(q.applicantCount, 'hand');
    return `<tr class="clickable" data-act="nav" data-to="#/jobs"><td>${who} needs <b>${what}</b><div class="dim" style="font-size:12.5px">${label && q.whenText ? `${esc(q.whenText)} · ` : ''}${tag}</div></td>
      <td class="r num gold">${q.amount != null ? money(q.amount) : ''}${label && (q.spots == null || q.spots > 1) ? '<div class="dim" style="font-size:11px;font-weight:400">each</div>' : ''}</td></tr>`;
  };
  return `<div class="card hq-jobs"><div class="card-head"><h3>${icon('bag')}Job Board</h3><a class="more" href="#/jobs">Open Job Board →</a></div>
    ${list.length ? `<table class="t">${list.map(row).join('')}</table>${more > 0 ? `<p class="dim" style="font-size:12.5px;margin:6px 0 0">+ ${more} more on the Job Board</p>` : ''}`
      : `<p class="muted">${isOwner() ? 'Nothing open. Need a volunteer or a studio assistant? Post a label job.' : 'Nothing open right now.'}</p>`}
    ${btn ? `<div style="margin-top:10px">${btn}</div>` : ''}</div>`;
}

function hqView() {
  if (isOwner()) return ownerHqView();
  const m = me();
  const s = m.stats;
  const p = m.progress;
  const rank = ranking().findIndex((x) => x.id === m.id) + 1;
  const mine = S.state.contracts.filter((c) => c.buyerId === m.id || c.sellerId === m.id);
  const todo = mine.filter(needsMe);
  const openDeals = mine.filter((c) => OPEN.includes(c.status) && !needsMe(c));
  return `${phaseBanner()}
    <div class="card"><div class="card-head"><h3>Artist File: ${esc(m.displayName)}</h3><span class="more mono">@${esc(m.username)}</span></div><div class="hero">
      ${avatar(m, 'xl')}
      <div style="min-width:0;flex:1">
        <div class="kicker" style="font-size:11.5px;font-weight:700;letter-spacing:.16em;color:var(--red);text-transform:uppercase">Level ${p.level} · ${esc(p.title)}</div>
        <h1>${esc(m.displayName)}</h1>
        <div class="meta">${esc(m.roleTitle || 'Artist')} · @${esc(m.username)}</div>
        <div class="xp"><div class="lbls"><span>${p.levelXp} / ${p.levelSpan} XP</span><span>Level ${p.level + 1}</span></div><div class="bar"><i style="width:${(p.levelXp / p.levelSpan) * 100}%"></i></div></div>
        ${badgesHtml(m.badges)}
      </div>
      <div class="side"><small class="dim" style="letter-spacing:.12em;text-transform:uppercase;font-size:11px">Chart position</small><div class="num" style="font-size:54px;font-weight:700;line-height:1">#${rank || '-'}</div><small class="muted">of ${activeRoster().length} artists</small></div>
    </div></div>
    <div class="stats">
      ${stat('Cash on hand', money(s.balance), 'Ready to spend', 'gold', 'dollar')}
      ${stat('In escrow', money(s.escrow), 'Locked in your open offers', '', 'lock')}
      ${stat('Net worth', money(s.netWorth), `Cash + escrow`, 'red', 'chart')}
      ${stat('Earned', money(s.earned), `From ${plural(s.dealsSold, 'deal')} delivered`, '', 'award')}
      ${stat('Rating', s.rating ? `${s.rating} ★` : '—', s.rating ? 'Average from clients' : 'No reviews yet', '', 'star')}
    </div>
    <div class="grid-2">
      <div class="card">
        <div class="card-head"><h3>${icon('zap')}Your move</h3><a class="more" href="#/contracts">All contracts →</a></div>
        ${todo.length ? `<div class="contracts">${todo.slice(0, 4).map(contractCard).join('')}</div>`
          : empty('check', 'Nothing waiting on you', live() ? 'Open the rate sheet to hire a labelmate for a job.' : '', live() ? '<a class="btn primary" href="#/rates" style="margin-top:8px">Open the rate sheet</a>' : '')}
        ${openDeals.length ? `<h3 style="margin:20px 0 12px">In motion</h3><div class="contracts">${openDeals.slice(0, 4).map(contractCard).join('')}</div>` : ''}
      </div>
      <div class="stack">
        <div class="card"><div class="card-head"><h3>${icon('chart')}The Cardinal Chart</h3><a class="more" href="#/charts">Full chart →</a></div>${miniChart()}</div>
        ${hqComingUp()}
        ${hqJobBoard()}
        ${lobbyVisible() ? `<div class="card"><div class="card-head"><h3>${icon('message')}Lobby</h3><a class="more" href="#/lobby">Open lobby →</a></div>${pinnedPost()}${feedList(S.state.feed.filter((f) => f.id !== lobby().pinned?.id).slice(0, 7))}</div>` : ''}
      </div>
    </div>`;
}

function ownerHqView() {
  const st = S.state;
  if (!st) return pageHead('Record Owner', 'Welcome to Cardinal Records', 'Create your first label season to start signing artists.', '<a class="btn primary" href="#/admin/new">Create a season</a>');
  const r = activeRoster();
  const cash = r.reduce((a, p) => a + p.stats.balance, 0);
  const escrow = r.reduce((a, p) => a + p.stats.escrow, 0);
  const review = st.contracts.filter((c) => c.status === 'review');
  const done = st.contracts.filter((c) => c.status === 'completed');
  return `${phaseBanner()}
    ${pageHead('Record Owner', esc(st.game.name), 'Your label at a glance.', '<a class="btn primary" href="#/admin/review">Admin</a>')}
    <div class="stats" style="margin-top:0">
      ${stat('Artists signed', `${r.length}<span class="dim" style="font-size:15px"> / ${st.game.max_players}</span>`, '', '', 'users')}
      ${stat('Cash in circulation', money(cash), 'Across all artists', 'gold', 'dollar')}
      ${stat('Held in escrow', money(escrow), 'Open offers and deals', '', 'lock')}
      ${stat('Label vault', money(st.vault), st.game.label_cut_pct ? `${st.game.label_cut_pct}% cut on completed deals` : 'No label cut this season', 'red', 'vault')}
      ${stat('Deals closed', done.length, money(done.reduce((a, c) => a + c.amount, 0)) + ' total', '', 'check')}
    </div>
    <div class="grid-2">
      <div class="card"><div class="card-head"><h3>${icon('shield')}Awaiting your review</h3><a class="more" href="#/admin/review">Review queue →</a></div>
        ${review.length ? review.slice(0, 5).map(reviewItem).join('') : empty('check', 'Queue is clear', 'New contracts land here once both artists agree.')}</div>
      <div class="stack">
        <div class="card"><div class="card-head"><h3>${icon('chart')}The Cardinal Chart</h3><a class="more" href="#/charts">Full chart →</a></div>${miniChart()}</div>
        ${hqComingUp()}
        ${hqJobBoard()}
        <div class="card"><div class="card-head"><h3>${icon('message')}Lobby</h3><a class="more" href="#/lobby">Open lobby →</a></div>${pinnedPost()}${feedList(st.feed.filter((f) => f.id !== lobby().pinned?.id).slice(0, 6))}</div>
      </div>
    </div>`;
}

function miniChart() {
  const r = ranking().slice(0, 5);
  if (!r.length) return empty('users', 'No artists yet');
  return `<table class="t">${r.map((p, i) => `<tr class="clickable top${i + 1} ${p.id === S.user.id ? 'me' : ''}" data-act="nav" data-to="#/artist/${p.id}">
    <td class="pos">${i + 1}</td><td>${nameLine(p.id)}</td><td class="r num gold">${money(p.stats.netWorth)}</td></tr>`).join('')}</table>`;
}

/** Lobby settings from the server (chat mode, what students see, pinned post). */
const lobby = () => S.state?.lobby || { chat: 'open', show: {}, pinned: null, mutedMe: false, categories: [] };
/** Students only see the lobby when the Record Owners haven't hidden it. */
const lobbyVisible = () => isOwner() || lobby().chat !== 'off';
const CHAT_LABEL = { open: 'Chat open', announce: 'Announcements only', off: 'Lobby hidden' };

/** What kind of Google page an artist profile link is, for its button label. */
function profileKind(url) {
  try {
    const u = new URL(url);
    if (u.hostname === 'sites.google.com') return 'Google Site';
    if (u.hostname === 'drive.google.com') return 'Google Drive';
    if (u.pathname.startsWith('/presentation')) return 'Google Slides';
    if (u.pathname.startsWith('/document')) return 'Google Doc';
  } catch {}
  return 'Google';
}
const profileLink = (p, cls = 'btn sm') => `<a class="${cls}" href="${esc(p.profileUrl)}" target="_blank" rel="noopener noreferrer">${icon('external')}View ${profileKind(p.profileUrl)}</a>`;

/** Showcase: every artist's profile link (Google Slides/Docs), shown all season so labelmates can see who to hire. */
function profilesSection() {
  const all = activeRoster();
  const withLink = all.filter((p) => p.profileUrl);
  const m = me();
  return `<div class="card profiles"><div class="card-head"><h3>${icon('user')}Artist profiles</h3><span class="more">${withLink.length} of ${plural(all.length, 'artist')}</span></div>
    <p class="muted" style="margin-top:-4px">Each artist's Google Slides or Doc shows what they're great at. Use it to pick who to hire.${m ? ` ${m.profileUrl ? `<a href="#/profile">Change your link</a>` : `<a href="#/profile"><b>Add yours</b></a> in your Profile.`}` : ''}</p>
    ${withLink.length ? `<div class="profile-grid">${withLink.map((p) => `<div class="profile-card">
      <a class="pc-head" href="#/artist/${p.id}">${avatar(p, 'lg')}<div><b>${esc(p.displayName)}</b><small>${esc(p.roleTitle || 'Artist')}</small></div></a>
      ${p.bio ? `<p class="pc-bio">${esc(p.bio.length > 110 ? `${p.bio.slice(0, 110)}…` : p.bio)}</p>` : ''}
      <div class="pc-actions">${profileLink(p, 'btn sm primary')}${isOwner() ? `<button class="btn sm ghost" data-act="clear-profile" data-id="${p.id}">Remove</button>` : ''}</div></div>`).join('')}</div>`
      : empty('user', 'No artist profiles yet', m ? 'Make a Google Slides or Doc about what you do best, share it so anyone with the link can view, then paste the link in your Profile.' : 'Artists add theirs from their Profile page.')}
  </div>`;
}

const FEED_ICON = { deal: 'file', paid: 'dollar', grant: 'dollar', fine: 'dollar', join: 'user', service: 'bag', track: 'music', phase: 'clock', chat: 'message', announcement: 'shield', release: 'award', profile: 'user', request: 'bag', challenge: 'award', calendar: 'calendar' };
/** Owner-only buttons on a lobby post: hide/show, pin, delete, and mute the student who wrote it. */
function modTools(f) {
  if (!isOwner()) return '';
  const p = f.kind === 'chat' ? person(f.actorId) : null;
  const pinned = lobby().pinned?.id === f.id;
  const b = (a, label, cls = '') => `<button class="btn xs ${cls}" data-act="mod" data-id="${f.id}" data-a="${a}">${label}</button>`;
  return `<div class="mod">${f.hidden ? b('show', `${icon('eye')}Show`) : b('hide', `${icon('eyeOff')}Hide`)}${b(pinned ? 'unpin' : 'pin', pinned ? 'Unpin' : 'Pin')}
    ${p && p.role === 'player' ? `<button class="btn xs" data-act="mute" data-id="${p.id}" data-on="${p.muted ? 0 : 1}">${p.muted ? 'Unmute' : 'Mute'} ${esc(p.displayName.split(' ')[0])}</button>` : ''}${b('delete', `${icon('trash')}Delete`, 'danger')}</div>`;
}

function feedItem(f, { mod = false } = {}) {
  const p = person(f.actorId);
  const tools = mod ? modTools(f) : '';
  const flag = f.hidden ? ' <span class="tag hidden-tag" title="Students can\'t see this">Hidden</span>' : '';
  if (f.kind === 'chat' || f.kind === 'announcement') {
    return `<li class="k-${f.kind} ${f.hidden ? 'is-hidden' : ''}">${f.kind === 'chat' ? avatar(p) : `<span class="ico">${icon('shield')}</span>`}<div class="body">
      <div><b>${esc(p?.displayName || 'Record Owner')}</b> <time>· ${ago(f.at)}</time>${f.kind === 'announcement' ? ' <span class="tag">Label</span>' : ''}${flag}</div>
      <div class="chat-msg">${esc(f.message)}</div>${tools}</div></li>`;
  }
  return `<li class="k-${f.kind} ${f.hidden ? 'is-hidden' : ''}"><span class="ico">${icon(FEED_ICON[f.kind] || 'zap')}</span><div class="body"><div class="msg">${esc(f.message)}${flag}</div><time>${ago(f.at)}</time>${tools}</div></li>`;
}

function feedList(items, opts = {}) {
  if (!items.length) return empty('message', 'Quiet in here', 'Activity across the label will show up here.');
  return `<ul class="feed">${items.map((f) => feedItem(f, opts)).join('')}</ul>`;
}

/** The pinned post, shown at the top of the lobby. */
const pinnedPost = (opts = {}) => (lobby().pinned ? `<div class="pinned">${icon('flag')}<span class="lbl">Pinned</span><ul class="feed">${feedItem(lobby().pinned, opts)}</ul></div>` : '');

function lobbyView() {
  const st = S.state;
  const L = lobby();
  if (!lobbyVisible()) return `${pageHead('The Label', 'Lobby', '')}${empty('lock', 'The lobby is closed right now', 'The Record Owners have closed the lobby for now.')}`;
  const board = st.contracts.filter((c) => ['active', 'delivered'].includes(c.status));
  const around = activeRoster().filter(online);
  const composer = `<form class="composer" data-form="chat"><input name="message" maxlength="280" placeholder="${isOwner() ? 'Post an announcement to the whole label…' : 'Say something to the label…'}" autocomplete="off" required /><button class="btn primary">${icon('send')}Post</button></form>`;
  let top = '';
  if (st.game.status === 'archived') top = '';
  else if (isOwner()) top = `${composer}<p class="dim lobby-mode">${icon('shield')}${CHAT_LABEL[L.chat]} for students. <a href="#/admin/lobby">Lobby controls</a></p>`;
  else if (L.chat === 'announce') top = `<div class="note">${icon('lock')}Only Record Owners can post in the lobby right now.</div>`;
  else if (L.mutedMe) top = `<div class="note">${icon('lock')}A Record Owner has paused your chat. You can still read the lobby.</div>`;
  else top = composer;
  return `${pageHead('The Label', 'Lobby', 'Everything happening at Cardinal Records: approved deals, payouts, new signings and labelmate chatter.')}
    <div class="grid-2" style="margin-top:0">
      <div class="card">
        ${top}
        ${pinnedPost({ mod: isOwner() })}
        ${feedList(st.feed.filter((f) => f.id !== L.pinned?.id), { mod: isOwner() })}
      </div>
      <div class="stack">
        <div class="card"><div class="card-head"><h3>${icon('file')}Deal board</h3><span class="more">${plural(board.length, 'active deal')}</span></div>
          ${board.length ? `<table class="t">${board.slice(0, 10).map((c) => `<tr class="clickable" data-act="nav" data-to="#/contract/${c.id}"><td><b>${esc(c.title)}</b><div class="dim" style="font-size:12.5px">${esc(nameOf(c.buyerId))} → ${esc(nameOf(c.sellerId))}</div></td><td class="r num gold">${money(c.amount)}</td></tr>`).join('')}</table>`
            : empty('file', 'No live deals', 'Deals appear here once the label approves them.')}</div>
        <div class="card"><div class="card-head"><h3>${icon('users')}In the building</h3><span class="more">${around.length} online</span></div>
          ${around.length ? around.map((p) => `<div style="padding:5px 0">${artistLink(p.id)}</div>`).join('') : '<p class="muted">Nobody else is online right now.</p>'}</div>
      </div>
    </div>`;
}

// ---------- rate sheet ----------
const unitLabel = (j) => (j.unit === 'item' ? 'per item' : 'per hour / class');
const fineAmount = (f) => (f.type === 'percent' ? `${f.min}% to ${f.max}% of account` : f.type === 'min' ? `${money(f.amount)} minimum` : f.type === 'per' ? `${money(f.amount)} per ${f.per}` : money(f.amount));

/** Owners: Edit / Remove buttons on items they added to the rate sheet. */
const rateItemTools = (x, section) => (isOwner() && x.custom && S.state.game.status !== 'archived'
  ? `<span class="ri-tools"><span class="chip s-offered">Added</span><button class="btn sm ghost" data-act="rate-item-edit" data-section="${section}" data-id="${esc(x.id)}">${icon('edit')}Edit</button><button class="btn sm ghost" data-act="rate-item-remove" data-section="${section}" data-id="${esc(x.id)}" aria-label="Remove ${esc(x.name)}">${icon('trash')}</button></span>`
  : x.custom ? '<span class="chip s-offered">New</span>' : '');
const RATE_SECTIONS = {
  jobs: ['A job artists hire each other for', 'Shows under Income: jobs. Artists hire a labelmate for it at this rate, like any other job.'],
  payouts: ['Paid work from the label', 'Shows under Income from the label. Post it on the Job Board as a label job, or pay it from Treasury.'],
  fines: ['A fee or fine', 'Shows under Expenses, fees & fines. Charge it from Treasury or Class mode.'],
};

/** Owners: add an item to the season's rate sheet, or change one they added. `then: 'label-job'` returns to posting a label job. */
function rateItemModal(section = 'payouts', x = null, then = '') {
  const t = x?.type || 'fixed';
  modal(`${modalHead(x ? `Edit: ${esc(x.name)}` : 'Add to the rate sheet', x ? 'Changes apply to new deals, label jobs and charges. Ones already made keep their amount.' : 'Make your own item with a name and an amount. It goes on this season\'s rate sheet for everyone to see.')}
    <form data-form="rate-item" id="rate-item-form">${x ? `<input type="hidden" name="id" value="${esc(x.id)}" />` : ''}<input type="hidden" name="then" value="${esc(then)}" />
      ${x ? `<input type="hidden" name="section" value="${section}" />` : `<div class="field"><span>What is it?</span>${Object.entries(RATE_SECTIONS).map(([k, [l, d]]) => `<label class="check ri-section"><input type="radio" name="section" value="${k}" ${k === section ? 'checked' : ''} data-change="rate-item-section" /> <span><b>${l}</b><small class="dim">${d}</small></span></label>`).join('')}</div>`}
      <label class="field"><span>Name</span><input name="name" required minlength="2" maxlength="60" value="${esc(x?.name || '')}" placeholder="${section === 'jobs' ? 'Video editor' : section === 'fines' ? 'Lost studio equipment' : 'Concert stage crew'}" /></label>
      <div class="row ri-job" ${section === 'jobs' ? '' : 'hidden'}>
        <label class="field"><span>Charged by</span><select name="unit"><option value="hour" ${x?.unit !== 'item' ? 'selected' : ''}>Hour / class block</option><option value="item" ${x?.unit === 'item' ? 'selected' : ''}>Item</option></select></label>
        <label class="field"><span>Rate ($)</span><input name="unitRate" type="number" min="0" max="1000000" step="1" value="${x?.unitRate ?? 40}" /></label>
        <label class="field"><span>Project rate ($, 0 = none)</span><input name="projectRate" type="number" min="0" max="1000000" step="1" value="${x?.projectRate ?? 0}" /></label>
      </div>
      <div class="row ri-money" ${section === 'jobs' ? 'hidden' : ''}>
        <label class="field"><span>How it's priced</span><select name="type" data-change="rate-item-type">
          <option value="fixed" ${t === 'fixed' ? 'selected' : ''}>A set amount</option>
          <option value="per" ${t === 'per' ? 'selected' : ''}>An amount per something (per song, per class block…)</option>
          <option value="min" ${t === 'min' ? 'selected' : ''}>A minimum (you pick the amount each time)</option></select></label>
        <label class="field"><span id="ri-amt-label">${t === 'min' ? 'Minimum ($)' : 'Amount ($)'}</span><input name="amount" type="number" min="0" max="1000000" step="1" value="${x?.amount ?? 25}" /></label>
        <label class="field" id="ri-per" ${t === 'per' ? '' : 'hidden'}><span>Per</span><input name="per" maxlength="30" value="${esc(x?.per || '')}" placeholder="class block" /></label>
      </div>
      <label class="field"><span>Description (optional)</span><textarea name="note" maxlength="300" placeholder="What the work is, and anything artists should know.">${esc(x?.note || '')}</textarea></label>
      ${x ? '' : `<label class="check ri-announce" ${section === 'fines' ? 'hidden' : ''}><input type="checkbox" name="announce" value="1" checked /> Announce it in the lobby</label>`}
      <div class="modal-foot"><button type="button" class="btn ghost" data-act="${then === 'label-job' ? 'label-job-new' : 'close-modal'}">${then === 'label-job' ? 'Back' : 'Cancel'}</button><button class="btn primary">${icon(x ? 'check' : 'plus')}${x ? 'Save' : then === 'label-job' ? 'Add, then post the job' : 'Add to rate sheet'}</button></div></form>`, { wide: true });
}

function ratesView() {
  const r = S.state.rates;
  const canHire = me() && live();
  const canAdd = isOwner() && S.state.game.status !== 'archived';
  const jobs = r.jobs.filter((j) => j.active);
  const jobRow = (j) => `<tr><td><b>${esc(j.name)}</b>${j.note ? `<div class="dim" style="font-size:12px">${esc(j.note)}</div>` : ''}${rateItemTools(j, 'jobs')}</td><td class="r num">${money(j.unitRate)}<div class="dim" style="font-size:11px">${unitLabel(j)}</div></td>
    <td class="r num">${j.projectRate ? money(j.projectRate) : '—'}</td>${canHire ? `<td class="r"><button class="btn sm primary" data-act="hire" data-job="${esc(j.id)}">Hire</button></td>` : ''}</tr>`;
  return `${pageHead('The Label', 'Rate Sheet', 'Every job pays the rate on this sheet. Pick a job, pick who does it, and pay by the hour, by the item or the project rate.', canHire ? `<button class="btn primary" data-act="hire">${icon('plus')}Hire someone</button>` : canAdd ? `<button class="btn primary" data-act="rate-item-new">${icon('plus')}Add to rate sheet</button>` : '')}
    <div class="banner amber">${icon('shield')}<div>${r.rules.map((t) => `<p style="margin:0 0 6px">${esc(t)}</p>`).join('')}</div></div>
    ${!live() && me() ? `<div class="banner grey">${icon('lock')}<div><b>Hiring is closed</b><p>${game().status === 'setup' ? 'Deals open on Day 1, when the season starts.' : 'The season has wrapped, so no new deals can be made.'}</p></div></div>` : ''}
    <div class="grid-2" style="margin-top:0">
      <div class="card"><div class="card-head"><h3>${icon('dollar')}Income: jobs</h3><span class="more">${jobs.length} jobs</span></div>
        <div class="table-wrap"><table class="t"><thead><tr><th>Job</th><th class="r">Rate</th><th class="r">Project rate</th>${canHire ? '<th></th>' : ''}</tr></thead>
        <tbody>${jobs.map(jobRow).join('')}</tbody></table></div></div>
      <div class="stack">
        <div class="card"><div class="card-head"><h3>${icon('award')}Income from the label</h3></div>
          <table class="t"><tbody>
            <tr><td><b>Advance</b><div class="dim" style="font-size:12px">All students receive an advance at the beginning of the game.</div></td><td class="r num">${money(r.advance)}</td></tr>
            ${r.payouts.map((p) => `<tr><td><b>${esc(p.name)}</b>${p.note ? `<div class="dim" style="font-size:12px">${esc(p.note)}</div>` : ''}${rateItemTools(p, 'payouts')}</td><td class="r num nowrap">${p.type === 'min' ? `${money(p.amount)}+` : p.type === 'per' ? `${money(p.amount)} / ${esc(p.per)}` : money(p.amount)}</td></tr>`).join('')}
          </tbody></table></div>
        <div class="card"><div class="card-head" style="background:var(--redd)"><h3>${icon('flag')}Expenses, fees & fines</h3></div>
          <table class="t"><tbody>${r.fines.map((f) => `<tr><td><b>${esc(f.name)}</b>${f.note ? `<div class="dim" style="font-size:12px">${esc(f.note)}</div>` : ''}${rateItemTools(f, 'fines')}</td><td class="r num nowrap">${fineAmount(f)}</td></tr>`).join('')}</tbody></table></div>
      </div>
    </div>`;
}

function contractsView() {
  const st = S.state;
  const uid = S.user.id;
  const mine = isOwner() ? st.contracts : st.contracts.filter((c) => c.buyerId === uid || c.sellerId === uid);
  const tabs = [
    ['action', isOwner() ? 'Needs review' : 'Your move', mine.filter(needsMe)],
    ['open', 'Open', mine.filter((c) => OPEN.includes(c.status) && !needsMe(c))],
    ['history', 'History', mine.filter((c) => !OPEN.includes(c.status))],
    ['board', 'Deal board', st.contracts.filter((c) => ['active', 'delivered', 'completed'].includes(c.status))],
  ];
  if (!tabs.find((t) => t[0] === S.ui.contractTab)) S.ui.contractTab = 'action';
  const cur = tabs.find((t) => t[0] === S.ui.contractTab);
  const blurb = {
    action: isOwner() ? 'Contracts both artists agreed to, waiting for a teacher to approve before work starts.' : 'Offers to sign, work to deliver, and deliveries to confirm.',
    open: 'Deals in progress. Money stays in escrow until the work is delivered and confirmed.',
    history: 'Paid, declined, rejected and cancelled contracts.',
    board: 'Every approved deal at the label. This is what the whole lobby sees.',
  }[cur[0]];
  return `${pageHead('The Label', 'Contracts', 'Pick a job from the rate sheet → artist signs → a teacher approves → work → delivery → payment. The buyer’s money sits in escrow the whole time.', me() && live() ? `<a class="btn primary" href="#/rates">${icon('plus')}Hire someone</a>` : '')}
    <div class="tabs">${tabs.map(([k, l, arr]) => `<button class="${k === cur[0] ? 'on' : ''}" data-act="contract-tab" data-tab="${k}">${l}<span class="count">${arr.length}</span></button>`).join('')}</div>
    <p class="muted" style="margin-top:-6px">${blurb}</p>
    ${cur[2].length ? `<div class="contracts">${cur[2].map(contractCard).join('')}</div>` : empty('file', 'Nothing here', cur[0] === 'action' ? "You're all caught up." : '')}`;
}

function contractDetailView(id) {
  const c = S.state.contracts.find((x) => x.id === Number(id));
  if (!c) return empty('file', 'Contract not found', "It may be private to the artists involved.", '<a class="btn" href="#/contracts">Back to contracts</a>');
  const g = game();
  const fee = Math.round((c.amount * g.label_cut_pct) / 100);
  const acts = actionsFor(c);
  const party = isOwner() || c.buyerId === S.user.id || c.sellerId === S.user.id;
  // Signatures: the buyer signs by offering, the artist by accepting (or by countering
  // and having it accepted), the owner by approving. Non-parties only see public deals.
  const publicDeal = ['active', 'delivered', 'completed'].includes(c.status);
  const has = (...actions) => c.events.some((e) => actions.includes(e.action));
  const approver = c.events.find((e) => e.action === 'approve')?.actorId;
  const sig = (ok, name) => (ok ? `<div class="s">${esc(name)}</div>` : '<div class="s none">awaiting signature</div>');
  const signed = {
    buyer: sig(true, nameOf(c.buyerId)),
    seller: sig(publicDeal || c.status === 'review' || has('accept', 'accept_counter'), nameOf(c.sellerId)),
    owner: sig(publicDeal || !!approver, approver ? nameOf(approver) : 'Cardinal Records'),
  };
  const stamp = { completed: ['paid', 'Paid in full'], active: ['ok', 'Approved'], delivered: ['ok', 'Approved'], review: ['wait', 'Under review'], rejected: ['no', 'Rejected'], declined: ['no', 'Declined'], cancelled: ['no', 'Void'] }[c.status];
  const evLabel = { offered: 'made an offer', accept: 'signed the contract', counter: 'countered', accept_counter: 'accepted the counter offer', decline: 'declined', withdraw: 'withdrew the offer', approve: 'approved the deal', reject: 'rejected the deal', deliver: 'marked the work delivered', revise: 'requested changes', confirm: 'confirmed delivery and paid', complete: 'paid out the deal', cancel: 'voided the contract', late_fee: 'charged the artist a late fee', undone: 'marked the work not done, fined the artist and refunded the client' };
  return `
    <div class="page-head"><div><div class="kicker"><a href="#/contracts" style="text-decoration:none">← Contracts</a></div><h1>${esc(c.title)}</h1></div>
      <div class="actions"><span class="status s-${c.status}" style="font-size:12px;padding:6px 12px">${STATUS[c.status]}</span></div></div>
    <div class="card" style="margin-bottom:16px">${stepper(c)}</div>
    <div class="grid-2" style="margin-top:0">
      <div class="doc">
        ${stamp ? `<div class="stamp ${stamp[0]}">${stamp[1]}</div>` : ''}
        <div class="lh"><img src="/logo.svg" alt="" /><div><b>Cardinal Records</b><small>Service agreement</small></div><div class="no"><small>${cno(c.id)}</small><br/><small>${new Date(c.createdAt).toLocaleDateString()}</small></div></div>
        <h2>${esc(c.title)}</h2>
        <p class="clause"><b>Parties</b><strong>${esc(nameOf(c.buyerId))}</strong> (the "Client") engages <strong>${esc(nameOf(c.sellerId))}</strong> (the "Artist") under the label ${esc(g.name)}.</p>
        <div class="clause"><b>Scope of work</b>${party ? `<div class="terms">${esc(c.terms) || '<i>No additional terms. Standard service as listed.</i>'}</div>` : '<i>Terms are private to the parties.</i>'}</div>
        <div class="clause"><b>Compensation</b>
          <table class="money-table">${c.jobId ? `<tr><td>Rate sheet: ${esc(S.state.rates.jobs.find((j) => j.id === c.jobId)?.name || c.jobId)}</td><td>${esc(pricingText(c))}</td></tr>` : ''}<tr><td>Deal value</td><td>${money(c.amount)}</td></tr>${g.label_cut_pct ? `<tr><td>Label cut (${g.label_cut_pct}%)</td><td>-${money(fee)}</td></tr>` : ''}<tr><td>Paid to the Artist on completion</td><td>${money(c.amount - fee)}</td></tr></table>
          <small class="mono muted">Currently held in escrow: ${money(c.escrow)}</small></div>
        ${c.dueDays ? `<p class="clause"><b>Delivery</b>Within ${plural(c.dueDays, 'school day')} of label approval (weekends don't count)${c.dueAt ? `: due ${new Date(c.dueAt).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}` : ''}. ${dueBadge(c, { long: true })}${isOwner() && (c.overdue || c.late) && !c.events.some((e) => e.action === 'late_fee') ? ` <button class="btn sm danger" data-act="contract" data-id="${c.id}" data-a="late_fee">Charge the late fee</button>` : ''}</p>` : ''}
        ${c.rating ? `<p class="clause"><b>Client rating</b>${'★'.repeat(c.rating)}${'☆'.repeat(5 - c.rating)}</p>` : ''}
        <div class="sigs"><div class="sig">${signed.buyer}Client</div><div class="sig">${signed.seller}Artist</div><div class="sig">${signed.owner}Record Owner</div></div>
      </div>
      <div class="stack">
        ${acts.length ? `<div class="card"><div class="card-head"><h3>${icon('zap')}Actions</h3></div><div class="c-actions">${acts.map(([a, l, k]) => `<button class="btn ${k}" data-act="contract" data-id="${c.id}" data-a="${a}">${l}</button>`).join('')}</div></div>` : ''}
        ${party ? dealComments(c) : ''}
        <div class="card"><div class="card-head"><h3>${icon('clock')}History</h3></div>
          ${c.events.length ? `<ul class="timeline">${c.events.map((e) => `<li>${avatar(person(e.actorId), 'sm')}<div style="flex:1;min-width:0"><b>${esc(nameOf(e.actorId))}</b> ${evLabel[e.action] || esc(e.action)}${e.amount != null && ['offered', 'counter'].includes(e.action) ? ` at <b class="gold">${money(e.amount)}</b>` : ''}${e.amount != null && ['late_fee', 'undone'].includes(e.action) ? ` (<b class="red">${money(e.amount)}</b>)` : ''}
            <div><time>${dateStr(e.at)}</time></div>${e.note && e.action !== 'offered' ? `<div class="note">${esc(e.note)}</div>` : ''}</div></li>`).join('')}</ul>`
            : '<p class="muted">The full history is visible to the artists on this contract.</p>'}
        </div>
      </div>
    </div>`;
}

// ---------- bands ----------
const bands = () => S.state?.bands || [];
const bandsOf = (uid) => bands().filter((b) => b.members.includes(uid));
const bandChips = (uid, { link = false } = {}) => bandsOf(uid).map((b) => (link
  ? `<button type="button" class="band-chip" data-act="band-filter" data-id="${b.id}">${icon('music')}${esc(b.name)}</button>`
  : `<span class="band-chip">${icon('music')}${esc(b.name)}</span>`)).join('');

function bandCard(b) {
  const can = isOwner() && S.state.game.status !== 'archived';
  return `<div class="band ${Number(S.ui.bandFilter) === b.id ? 'sel' : ''}"><div class="band-head"><span class="band-ic">${icon('music')}</span><div style="min-width:0;flex:1"><b>${esc(b.name)}</b>${b.note ? `<small>${esc(b.note)}</small>` : ''}</div>
      <span class="more">${plural(b.members.length, 'artist')}</span></div>
    <div class="band-members">${b.members.map((u) => `<a href="#/artist/${u}" class="bm">${nameLine(u)}</a>`).join('') || '<span class="dim">No artists</span>'}</div>
    <div class="band-acts"><button class="btn sm" data-act="band-filter" data-toggle="1" data-id="${b.id}">${Number(S.ui.bandFilter) === b.id ? 'Show everyone' : 'Show on roster'}</button>
      ${can ? `<button class="btn sm" data-act="band-edit" data-id="${b.id}">${icon('edit')}Edit</button><button class="btn sm ghost" data-act="band-delete" data-id="${b.id}" aria-label="Delete ${esc(b.name)}">${icon('trash')}</button>` : ''}</div></div>`;
}

/** Owners: make a band or change one: its name, a short description, and who's in it. */
function bandModal(b = null) {
  const people = S.state.roster.filter((p) => p.active || b?.members.includes(p.id)).sort((x, y) => x.displayName.localeCompare(y.displayName));
  modal(`${modalHead(b ? `Edit band: ${esc(b.name)}` : 'New band', 'Group artists who work together. Everyone sees the band on the Roster and on each artist\'s page. An artist can be in more than one band.')}
    <form data-form="band" id="band-form">${b ? `<input type="hidden" name="id" value="${b.id}" />` : ''}
      <div class="row">
        <label class="field"><span>Band name</span><input name="name" required minlength="2" maxlength="40" value="${esc(b?.name || '')}" placeholder="The Cardinals" /></label>
        <label class="field"><span>Description (optional)</span><input name="note" maxlength="140" value="${esc(b?.note || '')}" placeholder="Indie rock · 3rd period" /></label>
      </div>
      <div class="field"><span>Artists in the band <b id="band-count" class="dim">(${b?.members.length || 0} picked)</b></span>
        <input type="search" class="band-search" data-band-search="1" placeholder="Find an artist…" aria-label="Find an artist" />
        <div class="pick-list band-pick">${people.map((p) => { const other = bandsOf(p.id).filter((x) => x.id !== b?.id); return `<label class="check" data-name="${esc(p.displayName.toLowerCase())}"><input type="checkbox" name="m" value="${p.id}" ${b?.members.includes(p.id) ? 'checked' : ''} data-change="band-count" /> ${esc(p.displayName)}${p.roleTitle ? ` <span class="dim">· ${esc(p.roleTitle)}</span>` : ''}${other.length ? ` <span class="dim">(in ${other.map((x) => esc(x.name)).join(', ')})</span>` : ''}${p.active ? '' : ' <span class="dim">(inactive)</span>'}</label>`; }).join('') || '<span class="muted">No artists on the roster yet.</span>'}</div></div>
      ${b ? '' : '<label class="check"><input type="checkbox" name="announce" value="1" checked /> Announce the band in the lobby</label>'}
      <div class="modal-foot"><button type="button" class="btn ghost" data-act="close-modal">Cancel</button><button class="btn primary">${icon(b ? 'check' : 'plus')}${b ? 'Save band' : 'Create band'}</button></div></form>`, { wide: true });
}

function rosterView() {
  const all = S.state.roster.filter((p) => p.active || isOwner());
  const bl = bands();
  const f = S.ui.bandFilter;
  const sel = bl.find((b) => b.id === Number(f));
  const r = f === 'none' ? all.filter((p) => !bandsOf(p.id).length) : sel ? all.filter((p) => sel.members.includes(p.id)) : all;
  const canBand = isOwner() && S.state.game.status !== 'archived';
  const noBand = all.filter((p) => p.active && !bandsOf(p.id).length).length;
  return `${pageHead('The Label', 'Roster', `${plural(activeRoster().length, 'artist')} signed to ${esc(game().name)}${bl.length ? ` · ${plural(bl.length, 'band')}` : ''}.`,
    isOwner() ? `${canBand ? `<button class="btn" data-act="band-new">${icon('music')}New band</button>` : ''}<button class="btn primary" data-act="console-tab" data-tab="roster">${icon('plus')}Sign an artist</button>` : '')}
    ${bl.length || canBand ? `<div class="card bands-card"><div class="card-head"><h3>${icon('music')}Bands</h3><span class="more">${plural(bl.length, 'band')}${isOwner() && noBand && bl.length ? ` · ${noBand} not in a band` : ''}</span></div>
      ${bl.length ? `<div class="bands">${bl.map(bandCard).join('')}</div>` : `<p class="muted">Artists working together in a group? Click <b>New band</b>, name it, and pick who's in it.</p>`}</div>` : ''}
    ${bl.length ? `<div class="tabs band-tabs"><button class="${!f ? 'on' : ''}" data-act="band-filter" data-id="">Everyone<span class="count">${all.length}</span></button>${bl.map((b) => `<button class="${sel?.id === b.id ? 'on' : ''}" data-act="band-filter" data-id="${b.id}">${esc(b.name)}<span class="count">${b.members.length}</span></button>`).join('')}<button class="${f === 'none' ? 'on' : ''}" data-act="band-filter" data-id="none">Not in a band<span class="count">${all.filter((p) => !bandsOf(p.id).length).length}</span></button></div>` : ''}
    ${r.length ? `<div class="grid-cards">${r.map((p) => `<a class="artist ${p.active ? '' : 'off'}" href="#/artist/${p.id}">
      <div class="top">${avatar(p, 'lg')}<div style="min-width:0"><b>${esc(p.displayName)}</b><small>${esc(p.roleTitle || 'Artist')}</small></div><span class="lvl-pill">LVL ${p.progress.level}</span></div>
      ${bandsOf(p.id).length ? `<div class="band-chips">${bandChips(p.id)}</div>` : ''}
      ${badgesHtml(p.badges.slice(0, 3))}
      <div class="mini-stats"><div><small>Net worth</small><b class="gold">${money(p.stats.netWorth)}</b></div><div><small>Deals</small><b>${p.stats.dealsSold + p.stats.dealsBought}</b></div><div><small>Rating</small><b>${p.stats.rating ? p.stats.rating + '★' : '—'}</b></div></div>
    </a>`).join('')}</div>` : f ? '<p class="muted">Nobody here.</p>' : empty('users', 'No artists yet', isOwner() ? 'Sign artists from Admin → Roster & PINs.' : '')}`;
}

function artistView(id) {
  const p = S.state.roster.find((x) => x.id === Number(id));
  if (!p) return empty('user', 'Artist not found');
  const jobsDone = [...new Set(S.state.contracts.filter((c) => c.sellerId === p.id && c.status === 'completed' && c.jobId)
    .map((c) => S.state.rates.jobs.find((j) => j.id === c.jobId)?.name).filter(Boolean))];
  const deals = S.state.contracts.filter((c) => (c.buyerId === p.id || c.sellerId === p.id) && ['active', 'delivered', 'completed'].includes(c.status));
  const tracks = S.state.tracks.filter((t) => t.userId === p.id);
  const rank = ranking().findIndex((x) => x.id === p.id) + 1;
  const canHire = me() && live() && p.id !== S.user.id && p.active;
  return `<div class="page-head"><div class="kicker"><a href="#/roster" style="text-decoration:none">← Roster</a></div></div>
    <div class="card"><div class="profile-hero">${avatar(p, 'xl')}<div style="flex:1;min-width:0">
      <div class="kicker" style="font-size:11.5px;font-weight:700;letter-spacing:.16em;color:var(--red);text-transform:uppercase">Level ${p.progress.level} · ${esc(p.progress.title)}</div>
      <h1>${esc(p.displayName)}</h1><div class="muted">${esc(p.roleTitle || 'Artist')} · @${esc(p.username)}${online(p) ? ' · <span class="green">Online</span>' : ''}</div>
      ${bandsOf(p.id).length ? `<div class="band-chips">${bandsOf(p.id).map((b) => `<button type="button" class="band-chip" data-act="band-filter" data-id="${b.id}" title="${esc(b.members.map((u) => nameOf(u)).join(', '))}">${icon('music')}${esc(b.name)}</button>`).join('')}</div>` : ''}
      ${p.bio ? `<div class="bio">${esc(p.bio)}</div>` : ''}${badgesHtml(p.badges)}</div>
      <div class="hero-actions">${p.profileUrl ? profileLink(p, 'btn') : ''}${isOwner() ? `<a class="btn" href="#/messages/${p.id}">${icon('inbox')}Message</a><button class="btn" data-act="report" data-id="${p.id}">${icon('download')}Grading report</button>` : ''}${canHire ? `<button class="btn primary" data-act="hire" data-seller="${p.id}">${icon('dollar')}Hire ${esc(p.displayName)}</button>` : ''}</div></div></div>
    <div class="stats">
      ${stat('Chart', rank ? `#${rank}` : '—', '', 'red', 'chart')}
      ${stat('Net worth', money(p.stats.netWorth), '', 'gold', 'dollar')}
      ${stat('Earned', money(p.stats.earned), '', '', 'award')}
      ${stat('Deals', p.stats.dealsSold + p.stats.dealsBought, `${p.stats.dealsSold} delivered · ${p.stats.dealsBought} hired`, '', 'file')}
      ${stat('Rating', p.stats.rating ? `${p.stats.rating} ★` : '—', '', '', 'star')}
    </div>
    <div class="grid-2">
      <div class="card"><div class="card-head"><h3>${icon('award')}Jobs delivered</h3></div>${jobsDone.length ? `<div class="chips">${jobsDone.map((n) => `<span class="chip">${esc(n)}</span>`).join('')}</div>` : '<p class="muted">No completed jobs yet.</p>'}</div>
      <div class="stack">
        <div class="card"><div class="card-head"><h3>${icon('file')}Deal history</h3></div>${deals.length ? `<table class="t">${deals.map((c) => `<tr class="clickable" data-act="nav" data-to="#/contract/${c.id}"><td><b>${esc(c.title)}</b><div class="dim" style="font-size:12.5px">${c.sellerId === p.id ? `for ${esc(nameOf(c.buyerId))}` : `hired ${esc(nameOf(c.sellerId))}`}</div></td><td><span class="status s-${c.status}">${STATUS[c.status]}</span></td><td class="r num gold">${money(c.amount)}</td></tr>`).join('')}</table>` : '<p class="muted">No public deals yet.</p>'}</div>
        ${tracks.length ? `<div class="card"><div class="card-head"><h3>${icon('music')}Music</h3></div><div class="tracks" style="grid-template-columns:repeat(auto-fill,minmax(160px,1fr))">${tracks.map(trackCard).join('')}</div></div>` : ''}
      </div>
    </div>`;
}

function chartsView() {
  const r = activeRoster();
  const tabs = {
    worth: ['Net worth', (p) => p.stats.netWorth, money],
    earned: ['Top earners', (p) => p.stats.earned, money],
    deals: ['Most deals', (p) => p.stats.dealsSold + p.stats.dealsBought, (v) => v],
    xp: ['XP', (p) => p.progress.xp, (v) => `${v.toLocaleString()} XP`],
    fans: ['Fan favorites', (p) => p.stats.likes, (v) => `${v} ♥`],
  };
  const [, key, fmt] = tabs[S.ui.chartTab] || tabs.worth;
  const sorted = [...r].sort((a, b) => key(b) - key(a) || b.progress.xp - a.progress.xp);
  return `${pageHead('The Label', 'The Cardinal Chart', 'Who is running the label this season. Money talks, but so do deals and fans.')}
    <div class="tabs">${Object.entries(tabs).map(([k, [l]]) => `<button class="${S.ui.chartTab === k ? 'on' : ''}" data-act="chart-tab" data-tab="${k}">${l}</button>`).join('')}</div>
    <div class="card">${sorted.length ? `<div class="table-wrap"><table class="t"><thead><tr><th>#</th><th>Artist</th><th>Level</th><th class="r">Cash</th><th class="r">Deals</th><th class="r">Rating</th><th class="r">${tabs[S.ui.chartTab]?.[0] || 'Net worth'}</th></tr></thead><tbody>
      ${sorted.map((p, i) => `<tr class="clickable top${i + 1} ${p.id === S.user.id ? 'me' : ''}" data-act="nav" data-to="#/artist/${p.id}">
        <td class="pos">${i + 1}</td><td>${nameLine(p.id)}<div class="dim" style="font-size:12px;margin-left:32px">${esc(p.roleTitle || '')}</div></td>
        <td><span class="lvl-pill" style="margin:0">LVL ${p.progress.level}</span> <span class="muted" style="font-size:12.5px">${esc(p.progress.title)}</span></td>
        <td class="r num">${money(p.stats.balance)}</td><td class="r">${p.stats.dealsSold + p.stats.dealsBought}</td><td class="r">${p.stats.rating ? p.stats.rating + '★' : '—'}</td>
        <td class="r num gold" style="font-size:16px;font-weight:700">${fmt(key(p))}</td></tr>`).join('')}
    </tbody></table></div>` : empty('chart', 'No artists yet')}</div>`;
}

function trackCard(t) {
  const p = person(t.userId);
  const where = platformOf(t.url);
  return `<div class="track" data-track="${t.id}">
    <a class="cover" style="${cover(t.id + t.title, p?.color)}" ${listenAttrs(t)} aria-label="Listen to ${esc(t.title)} on ${esc(where)}"><div class="vinyl"></div>
      <span class="play ext">${icon('external')}</span></a>
    <div><h4 title="${esc(t.title)}">${esc(t.title)}</h4><div class="by">${esc(p?.displayName)}${t.genre ? ` · ${esc(t.genre)}` : ''}</div></div>
    <a class="btn primary sm listen" ${listenAttrs(t)}>${icon('external')}Listen on ${esc(where)}</a>
    <div class="meta"><span title="Times the link was opened">${icon('play')} ${t.plays}</span>
      <button class="like ${t.liked ? 'on' : ''}" data-act="like" data-id="${t.id}" ${t.userId === S.user.id || isOwner() ? 'disabled' : ''} aria-label="Like">${icon('heart')} ${t.likes}</button>
      ${t.userId === S.user.id || isOwner() ? `<button class="btn ghost icon sm" style="margin-left:auto" data-act="track-info" data-id="${t.id}" aria-label="Details">${icon('edit')}</button>` : `<button class="btn ghost sm" style="margin-left:auto" data-act="track-info" data-id="${t.id}">Credits</button>`}</div>
  </div>`;
}

function showcaseView() {
  const g = game();
  const m = me();
  if (['setup', 'active'].includes(g.status) && !uploadsOpen()) {
    const left = g.status === 'setup' ? g.duration_days : g.clock.daysLeft;
    return `${pageHead('Season Finale', 'Showcase', 'Artist profiles are open all season. Music sharing opens when the season wraps.')}
      ${profilesSection()}
      <div class="card lock" style="margin-top:16px"><div class="big">${icon('lock')}</div>
        <h2>The Showcase opens when the season wraps</h2>
        <p>At the end of the season, once a Record Owner opens music sharing, every artist shares a link to the music they made here (Spotify, SoundCloud, YouTube…) and the whole label listens. Then you'll get a step-by-step guide to releasing it on streaming services.</p>
        <div class="countdown"><div><b>${left}</b><small>Days to go</small></div><div><b>${g.status === 'setup' ? 0 : g.clock.day}</b><small>Current day</small></div><div><b>${g.duration_days}</b><small>Season length</small></div></div>
        <p class="dim">Use the season to build your track: hire producers, writers, singers and engineers from the Marketplace.</p>
        <div style="display:flex;gap:8px;justify-content:center;margin-top:10px">${uploadToggle()}${guideOpen() ? '<a class="btn" href="#/guide">Preview the Release Guide</a>' : ''}</div></div>`;
  }
  const tracks = S.state.tracks;
  const canUpload = m && uploadsOpen();
  const profiles = profilesSection();
  return `${phaseBanner()}
    ${pageHead('Season Finale', 'Showcase', `${plural(tracks.length, 'track')} from ${plural(new Set(tracks.map((t) => t.userId)).size, 'artist')}. Tap a track to listen, show some love.`,
      `${uploadToggle()}${canUpload ? `<button class="btn primary" data-act="upload">${icon('upload')}Share your music</button>` : ''}`)}
    ${tracks.length ? `<div class="tracks">${tracks.map(trackCard).join('')}</div>` : empty('music', 'No music yet', canUpload ? 'Be the first to share a track.' : uploadsOpen() ? 'Artists are getting their links ready.' : "Music sharing isn't open yet. A Record Owner will open it.", canUpload ? '<button class="btn primary" data-act="upload" style="margin-top:10px">Share your music</button>' : '')}
    ${profiles}`;
}

// ---------- release guide ----------
const GUIDE = window.RELEASE_GUIDE;
function guideState() {
  const t = me()?.tutorial || {};
  return { done: t.done || {}, completedAt: t.completedAt };
}
function guideHtml(inModal) {
  const gs = guideState();
  const doneCount = GUIDE.filter((s) => gs.done[s.id]).length;
  if (S.ui.guideStep == null) {
    const firstOpen = GUIDE.findIndex((s) => !gs.done[s.id]);
    S.ui.guideStep = firstOpen === -1 ? 0 : firstOpen;
  }
  if (S.ui.guideStep === 'done') {
    return `<div class="guide" style="display:block"><div class="guide-done"><div class="trophy">${icon('award', '')}</div>
      <h2 style="font-size:30px;margin:10px 0">You're ready to release!</h2>
      <p class="muted" style="max-width:480px;margin:0 auto 20px">You went from signing your first contract to having a real plan to get your music on Spotify, Apple Music and everywhere else. Go make it official.</p>
      <div style="display:flex;gap:8px;justify-content:center"><button class="btn" data-act="guide-go" data-i="0">Review the steps</button>${inModal ? '<button class="btn primary" data-act="close-modal">Back to the Showcase</button>' : '<a class="btn primary" href="#/showcase">Back to the Showcase</a>'}</div></div></div>`;
  }
  const i = S.ui.guideStep;
  const step = GUIDE[i];
  const tracking = !!me();
  let dynamic = '';
  if (step.dynamic === 'credits' && me()) {
    const done = S.state.contracts.filter((c) => c.status === 'completed' && (c.buyerId === S.user.id || c.sellerId === S.user.id));
    const hired = done.filter((c) => c.buyerId === S.user.id);
    const worked = done.filter((c) => c.sellerId === S.user.id);
    dynamic = `<div class="credits-box"><h4>From your Cardinal Records contracts</h4>
      ${hired.length ? hired.map((c) => `<div>${nameLine(c.sellerId)}<span class="muted">for "${esc(c.title)}" · ${cno(c.id)}</span></div>`).join('') : '<div class="muted">You did not hire anyone this season.</div>'}
      ${worked.length ? `<h4 style="margin-top:10px">You worked on</h4>${worked.map((c) => `<div>${nameLine(c.buyerId)}<span class="muted">"${esc(c.title)}"</span></div>`).join('')}` : ''}</div>`;
  }
  return `<div class="guide">
    <div class="guide-steps"><div class="gp"><b>Release Guide</b><br/><small>${tracking ? `${doneCount} of ${GUIDE.length} done` : 'Preview'}</small><div class="bar gold"><i style="width:${(doneCount / GUIDE.length) * 100}%"></i></div></div>
      ${GUIDE.map((s, j) => `<button class="${j === i ? 'on' : ''} ${gs.done[s.id] ? 'done' : ''}" data-act="guide-go" data-i="${j}"><span class="n">${gs.done[s.id] ? '✓' : j + 1}</span><span class="lbl-t">${s.title}</span></button>`).join('')}</div>
    <div class="guide-main">
      <span class="kicker">Step ${i + 1} of ${GUIDE.length} · ${step.kicker}</span>
      <h2>${step.title}</h2>
      <div class="gbody">${step.body}</div>
      <ul class="checklist">${step.checklist.map((c) => `<li><span>${c}</span></li>`).join('')}</ul>
      ${dynamic}
      <div class="tip">${icon('bulb')}<span>${step.tip}</span></div>
      <div class="guide-nav">
        ${tracking ? `<label class="check"><input type="checkbox" data-change="guide-done" data-step="${step.id}" ${gs.done[step.id] ? 'checked' : ''} /> I've done this</label>` : '<span style="margin-right:auto" class="dim">Artists can track their progress here.</span>'}
        <button class="btn" data-act="guide-go" data-i="${i - 1}" ${i === 0 ? 'disabled' : ''}>Back</button>
        ${i < GUIDE.length - 1 ? `<button class="btn primary" data-act="guide-next">${tracking ? 'Done, next step' : 'Next'}</button>` : `<button class="btn gold" data-act="guide-finish">${tracking ? 'Finish guide' : 'Finish'}</button>`}
      </div>
    </div></div>`;
}
function guideView() {
  if (!guideOpen()) {
    return `${pageHead('Season Finale', 'Release Guide')}
      <div class="card lock"><div class="big">${icon('lock')}</div><h2>The Release Guide isn't open yet</h2>
        <p>It's a step-by-step path from your finished song to Spotify, Apple Music and every other streaming service. A Record Owner will open it when it's time.</p></div>`;
  }
  const ownerNote = isOwner() ? `<div class="banner ${game().guide_open ? '' : 'grey'}">${icon(game().guide_open ? 'map' : 'lock')}<div><b>${game().guide_open ? 'Students can see the Release Guide' : "Students can't see the Release Guide yet"}</b>
    <p>${game().guide_open ? "It's in their menu, and they can check off steps." : 'You are previewing it. Open it when you want students to start releasing their music.'}</p></div><div class="actions">${guideToggle(game().guide_open ? '' : 'primary')}</div></div>` : '';
  return `${ownerNote}${pageHead('Season Finale', 'Release Guide', 'Your step-by-step path from finished song to Spotify, Apple Music and every other streaming service.')}${guideHtml(false)}`;
}
function openGuideModal() {
  modal(`${modalHead('Release Guide')}<div id="guide-wrap">${guideHtml(true)}</div>`, { wide: true });
}
function rerenderGuide() {
  const inModal = $('#modal-root #guide-wrap');
  if (inModal) inModal.innerHTML = guideHtml(true);
  else render();
}
async function setGuideDone(stepId, done) {
  const m = me();
  if (!m) return;
  try {
    const r = await api('PUT', '/api/me/tutorial', { step: stepId, done });
    m.tutorial = r.tutorial;
  } catch (e) { toast(e.message, 'err'); }
}

function profileView() {
  const u = S.user;
  const m = me();
  const p = m || u;
  return `${pageHead('You', 'Profile', 'Your username is set by your Record Owner. Everything else is yours to change.')}
    <div class="grid-2" style="margin-top:0">
      <div class="card"><div class="card-head"><h3>${icon('user')}Artist profile</h3></div>
        <form data-form="profile">
          <label class="field"><span>Artist name</span><input name="displayName" maxlength="40" value="${esc(p.displayName)}" required /></label>
          <label class="field"><span>Role</span><input name="roleTitle" maxlength="40" value="${esc(p.roleTitle)}" placeholder="Producer, vocalist, engineer…" /></label>
          <label class="field"><span>Bio</span><textarea name="bio" maxlength="500" placeholder="What do you bring to the label?">${esc(p.bio)}</textarea></label>
          <label class="field"><span>Color</span><input type="color" name="color" value="${esc(p.color || '#D62839')}" /></label>
          ${m ? `<label class="field"><span>Artist profile link</span><input name="profileUrl" type="url" inputmode="url" maxlength="500" value="${esc(m.profileUrl || '')}" placeholder="https://docs.google.com/presentation/…" />
            <small>A Google Slides or Google Doc showing what you're great at. In Google, click <b>Share</b> and set it so anyone with the link (or anyone at your school) can view. It shows in the Showcase and on your artist page. Leave it empty to remove it.</small></label>` : ''}
          <button class="btn primary">Save profile</button>
        </form></div>
      <div class="stack">
        <div class="card"><div class="card-head"><h3>${icon('key')}Change PIN</h3></div>
          <form data-form="pin">
            <label class="field"><span>Current PIN</span><input name="currentPin" inputmode="numeric" pattern="\\d{4,6}" maxlength="6" type="password" autocomplete="current-password" required /></label>
            <label class="field"><span>New PIN (4 to 6 digits)</span><input name="newPin" inputmode="numeric" pattern="\\d{4,6}" maxlength="6" type="password" autocomplete="new-password" required /></label>
            <p class="dim" style="font-size:12.5px">Record Owners can see your PIN so they can help if you forget it. Don't reuse a PIN you use anywhere else.</p>
            <button class="btn">Update PIN</button>
          </form></div>
        ${m ? `<div class="card"><div class="card-head"><h3>${icon('award')}Progress</h3></div>
          <p><b>Level ${m.progress.level}: ${esc(m.progress.title)}</b> <span class="muted">· ${m.progress.xp.toLocaleString()} XP total</span></p>
          <div class="bar"><i style="width:${(m.progress.levelXp / m.progress.levelSpan) * 100}%"></i></div>
          <p class="dim" style="font-size:12.5px;margin-top:10px">Earn XP by delivering contracts (+120), hiring labelmates (+60), sharing music (+150), getting likes (+10), finishing the Release Guide (+200), and +1 XP for every $50 you earn. The rate sheet's Game Bonus pays $40 for every two different people you hire.</p>
          ${badgesHtml(m.badges) || '<p class="muted">No badges yet. Close your first deal to earn one.</p>'}</div>` : ''}
      </div>
    </div>`;
}

function dataView() {
  const g = game();
  const ledger = S.state.ledger;
  const KIND = { advance: 'Signing advance', grant: 'Label payment', bonus: 'Game bonus', fine: 'Fee / fine', escrow_hold: 'Escrow hold', escrow_refund: 'Escrow refund', payment: 'Payment', label_fee: 'Label cut' };
  return `${pageHead('You', 'Data & Export', `Download everything from ${esc(g.name)} at any time: players, money, contracts, the lobby feed and the music.`)}
    <div class="export-grid">
      <div class="export-card">${icon('download')}<b>Full archive (.zip)</b><p>All data as JSON and spreadsheet-ready CSVs, including every Showcase track and its link.</p><a class="btn primary" href="/api/games/${g.id}/export.zip" download>Download ZIP</a></div>
      <div class="export-card">${icon('chart')}<b>Raw JSON</b><p>One file with the complete season data, for developers or backups.</p><a class="btn" href="/api/games/${g.id}/export.json" download>Download JSON</a></div>
    </div>
    ${privacyLink('dim', 'margin-top:12px;font-size:12.5px')}
    <p class="dim" style="margin-top:12px;font-size:12.5px">${isOwner() ? 'Owner exports include player PINs. Store them securely. For a printable PDF of the class records, use <a href="#/admin/backups">Admin → Backups &amp; offload</a>.' : "Your download has the label's public records plus your own transactions and deals. Other artists' fees and private deal details aren't included."}</p>
    <div class="card" style="margin-top:16px"><div class="card-head"><h3>${icon('dollar')}${isOwner() ? 'Label ledger' : 'Your transactions'}</h3><span class="more">${ledger.length} ${ledger.length === 1 ? 'entry' : 'entries'}</span></div>
      ${ledger.length ? `<div class="table-wrap"><table class="t"><thead><tr><th>When</th>${isOwner() ? '<th>Account</th>' : ''}<th>Type</th><th>Memo</th><th class="r">Amount</th>${isOwner() ? '<th></th>' : ''}</tr></thead><tbody>
        ${ledger.map((l) => `<tr><td class="nowrap dim">${dateStr(l.at)}</td>${isOwner() ? `<td>${l.userId ? esc(nameOf(l.userId)) : '<b>Label vault</b>'}</td>` : ''}<td><span class="tag">${KIND[l.kind] || esc(l.kind)}</span></td><td>${esc(l.memo)}${l.contractId ? ` <a href="#/contract/${l.contractId}" class="dim">${cno(l.contractId)}</a>` : ''}</td><td class="r num ${l.amount >= 0 ? 'amt-pos' : 'amt-neg'} ${l.undone ? 'struck' : ''}">${l.amount >= 0 ? '+' : ''}${money(l.amount)}</td>${isOwner() ? `<td class="r">${undoCell(l)}</td>` : ''}</tr>`).join('')}
      </tbody></table></div>` : empty('dollar', 'No transactions yet')}</div>`;
}

// ---------- owner console ----------
function reviewItem(c) {
  const fee = Math.round((c.amount * game().label_cut_pct) / 100);
  const detail = [pricingText(c), fee ? `label cut ${money(fee)}` : ''].filter(Boolean).join(' · ');
  return `<div class="review-item"><div style="min-width:0">
    <div style="display:flex;gap:8px;align-items:center"><span class="c-no">${cno(c.id)}</span><a href="#/contract/${c.id}"><b>${esc(c.title)}</b></a>${commentChip(c)}</div>
    <div class="parties" style="margin-top:6px">${nameLine(c.buyerId)}<span>hires</span>${nameLine(c.sellerId)}<span class="gold num" style="font-weight:700;font-size:15px">${money(c.amount)}</span>${detail ? `<span class="dim">(${esc(detail)})</span>` : ''}</div>
    ${c.terms ? `<div class="terms">${esc(c.terms)}</div>` : ''}</div>
    <div class="c-actions"><button class="btn green" data-act="contract" data-id="${c.id}" data-a="approve">${icon('check')}Approve</button><button class="btn" data-act="deal-ask" data-id="${c.id}">${icon('message')}${msgsIn(`deal:${c.id}`).length ? 'Comments' : 'Ask a question'}</button><button class="btn danger" data-act="contract" data-id="${c.id}" data-a="reject">Reject</button></div></div>`;
}

/** Checkboxes for picking artists, with an "every active artist" switch. */
function pickArtists(id) {
  const r = activeRoster();
  return `<div class="field"><span>Artists</span><label class="check"><input type="checkbox" name="all" value="1" data-change="pick-all" data-target="${id}" /> Every active artist (${r.length})</label>
    <div class="pick-list" id="${id}">${r.map((p) => `<label class="check"><input type="checkbox" name="u" value="${p.id}" /> ${esc(p.displayName)} <span class="dim">· ${money(p.stats.balance)}</span></label>`).join('') || '<span class="muted">No artists yet.</span>'}</div></div>`;
}

/** A rate-sheet item picker whose extra fields (how many, amount, percent) follow the chosen item. */
function itemForm(form, label, items, button) {
  const first = items[0];
  const opt = (i) => `<option value="${esc(i.id)}" data-type="${i.type}" data-per="${esc(i.per || '')}" data-amount="${i.amount}" data-min="${i.min ?? ''}" data-max="${i.max ?? ''}">${esc(i.name)} · ${fineAmount(i)}</option>`;
  const show = (t) => (first?.type === t ? '' : 'hidden');
  return `<form data-form="${form}">
    <label class="field"><span>${label}</span><select name="itemId" data-change="item-pick">${items.map(opt).join('')}</select></label>
    <div class="row">
      <label class="field" data-show="per" ${show('per')}><span>How many <span data-per-label>${esc(first?.per || '')}</span>s</span><input name="quantity" type="number" min="1" max="100" step="1" value="1" /></label>
      <label class="field" data-show="min" ${show('min')}><span>Amount ($)</span><input name="amount" type="number" step="1" min="${first?.type === 'min' ? first.amount : 0}" value="${first?.type === 'min' ? first.amount : ''}" /><small>At least the sheet's minimum.</small></label>
      <label class="field" data-show="percent" ${show('percent')}><span>Percent of account</span><input name="percent" type="number" step="1" min="50" max="100" value="50" /><small>Of the cash each artist has now.</small></label>
      <label class="field"><span>Note (optional)</span><input name="memo" maxlength="140" placeholder="What it's for" /></label>
    </div>
    ${pickArtists(`${form}-picks`)}
    <button class="btn primary">${button}</button></form>`;
}

function adminView(tab) {
  const st = S.state;
  const t = st ? (ADMIN_TABS.some(([k]) => k === tab) ? tab : 'review') : (NO_SEASON_TABS.includes(tab) ? tab : 'new');
  const archived = st?.game.status === 'archived';
  let body = '';
  if (t === 'new') body = newSeasonForm();
  else if (t === 'seasons') {
    body = `<div class="card"><div class="card-head"><h3>${icon('flag')}All seasons</h3><span class="more">${plural(S.games.length, 'season')}</span></div>
      <p class="muted" style="margin-top:-4px">Every Record Owner can run and change every season, whoever created it.</p>
      ${S.games.length ? `<div class="table-wrap"><table class="t"><thead><tr><th>Season</th><th>Phase</th><th>Day</th><th class="r">Artists</th><th>Created by</th><th></th></tr></thead><tbody>
      ${S.games.map((x) => `<tr class="${x.id === S.gameId ? 'me' : ''}"><td><b>${esc(x.name)}</b><div class="dim" style="font-size:12px">${new Date(x.created_at).toLocaleDateString()}</div></td>
        <td><span class="status s-${phaseClass[x.status]}">${phaseLabel[x.status]}</span></td>
        ${x.status === 'offloaded'
    ? `<td class="nowrap dim">${new Date(x.offloaded_at).toLocaleDateString()}</td><td class="r">${x.summary?.artists ?? 0}</td><td>${esc(x.createdByName || '—')}</td><td class="r nowrap"><a class="btn sm" href="#/admin/backups">Details</a></td></tr>`
    : `<td class="nowrap">${x.status === 'setup' ? 'Not started' : `Day ${x.clock.day} of ${x.clock.totalDays}`}</td><td class="r">${x.players ?? 0} / ${x.max_players}</td>
        <td>${esc(x.createdByName || '—')}</td>
        <td class="r nowrap">${x.id === S.gameId ? '<span class="tag">Open now</span>' : `<button class="btn sm" data-act="open-season" data-id="${x.id}">Open</button>`} <button class="btn sm" data-act="open-season" data-id="${x.id}" data-tab="season">Settings</button>${x.status === 'setup' ? ` <button class="btn sm danger" data-act="delete-season" data-id="${x.id}">Delete…</button>` : ''}</td></tr>`}`).join('')}
      </tbody></table></div>` : empty('flag', 'No seasons yet')}
      <a class="btn primary" href="#/admin/new" style="margin-top:12px">${icon('plus')}New season</a></div>`;
  } else if (t === 'backups') {
    body = backupsView();
  } else if (t === 'closeout') {
    body = closeOutView();
  } else if (t === 'class') {
    body = classModeView();
  } else if (t === 'lobby') {
    body = lobbyControlsView();
  } else if (t === 'review') {
    const review = st.contracts.filter((c) => c.status === 'review');
    const openDeals = st.contracts.filter((c) => ['offered', 'countered', 'active', 'delivered'].includes(c.status));
    body = `<div class="card"><div class="card-head"><h3>${icon('shield')}Awaiting approval</h3><span class="more">${review.length} pending</span></div>
      <p class="muted" style="margin-top:-6px">Both artists have agreed. Every service must be approved by a teacher before the work is done. Approving starts the work and announces the deal to the lobby. Rejecting refunds the buyer's escrow.</p>
      ${review.length ? review.map(reviewItem).join('') : empty('check', 'Queue is clear')}</div>
      <div class="card"><div class="card-head"><h3>${icon('file')}All open contracts</h3></div>
        <p class="muted" style="margin-top:-4px">Open a contract to charge the late fee, mark the work not done, pay it out or void it.</p>
        ${openDeals.length ? `<div class="contracts">${openDeals.map(contractCard).join('')}</div>` : '<p class="muted">No open contracts.</p>'}</div>`;
  } else if (t === 'roster') {
    const r = st.roster;
    const full = activeRoster().length >= st.game.max_players;
    body = `${archived ? '' : signupGuide(st)}<div class="card"><div class="card-head"><h3>${icon('plus')}Sign an artist</h3><span class="more">${activeRoster().length} / ${st.game.max_players} spots used</span></div>
      ${archived ? '<p class="muted">This season is archived.</p>' : `<form data-form="add-player"><div class="row">
        <label class="field"><span>Username</span><input name="username" required minlength="3" maxlength="24" pattern="[A-Za-z0-9_.\\-]{3,24}" autocapitalize="off" placeholder="lil.cardinal" ${full ? 'disabled' : ''} /><small>They sign in with this. Letters, numbers, . _ -</small></label>
        <label class="field"><span>Artist name</span><input name="displayName" maxlength="40" placeholder="Lil Cardinal" ${full ? 'disabled' : ''} /></label>
        <label class="field"><span>Role</span><input name="roleTitle" maxlength="40" placeholder="Producer" ${full ? 'disabled' : ''} /></label>
      </div><button class="btn primary" ${full ? 'disabled' : ''}>${full ? 'Roster full' : 'Sign artist'}</button>
      <button type="button" class="btn" data-act="paste-roster" ${full ? 'disabled' : ''}>${icon('users')}Paste a class list…</button>
      <span class="dim" style="font-size:12.5px;margin-left:10px">Give them their sign-up code (it shows in the roster below, or print slips). They use it once to pick their own PIN.${st.game.status === 'active' && st.game.starting_balance ? ` They'll get the ${money(st.game.starting_balance)} advance right away.` : ''}</span></form>`}</div>
      <div class="card"><div class="card-head"><h3>${icon('users')}Roster & PINs</h3>
        <span class="more" style="display:inline-flex;gap:6px">${r.some((p) => !p.claimed && p.active) ? `<button class="btn sm" data-act="print-slips">${icon('file')}Print sign-up slips</button>` : ''}
        ${r.length ? `<button class="btn sm" data-act="report">${icon('download')}Grading report (PDF)</button>` : ''}</span>
        <button class="btn sm ${r.some((p) => !p.claimed && p.active) ? '' : 'ghost more'}" data-act="reveal-all" style="margin-left:6px">${icon(S.ui.reveal.size ? 'eyeOff' : 'eye')}${S.ui.reveal.size ? 'Hide' : 'Show'} all PINs</button></div>
        ${r.length ? `<div class="table-wrap"><table class="t"><thead><tr><th>Artist</th><th>Username</th><th>PIN</th><th>Last seen</th><th class="r">Cash</th><th class="r">Actions</th></tr></thead><tbody>
        ${r.map((p) => `<tr class="${p.active ? '' : 'off'}"><td>${nameLine(p.id)}<div class="dim" style="font-size:12px;margin-left:32px">${esc(p.roleTitle)}${bandsOf(p.id).length ? ` · ${bandsOf(p.id).map((b) => esc(b.name)).join(', ')}` : ''}</div></td>
          <td class="mono">@${esc(p.username)}</td>
          <td>${p.claimed ? `<span class="pin-cell">${S.ui.reveal.has(p.id) ? esc(p.pin) : '••••'}<button class="btn ghost icon sm" data-act="reveal" data-id="${p.id}" aria-label="Toggle PIN">${icon(S.ui.reveal.has(p.id) ? 'eyeOff' : 'eye')}</button></span>` : `<span class="tag" style="background:var(--brass)">Unclaimed</span>${p.claimCode ? ` <span class="code-chip mono" title="Sign-up code">${esc(fmtCode(p.claimCode))}</span>` : ''}`}</td>
          <td class="dim nowrap">${p.lastSeen ? ago(p.lastSeen) : 'Never'}</td><td class="r num ${p.stats.balance < 0 ? 'red' : 'gold'}">${money(p.stats.balance)}</td>
          <td class="r nowrap"><button class="btn sm" data-act="report" data-id="${p.id}" title="Grading report PDF">Report</button> <button class="btn sm" data-act="edit-player" data-id="${p.id}">Edit</button> ${p.claimed ? `<button class="btn sm" data-act="reset-pin" data-id="${p.id}">Reset PIN</button>` : ''}
            <button class="btn sm ${p.active ? 'danger' : ''}" data-act="toggle-player" data-id="${p.id}">${p.active ? 'Remove' : 'Restore'}</button></td></tr>`).join('')}
        </tbody></table></div>` : empty('users', 'No artists yet', 'Sign your first artist above.')}</div>`;
  } else if (t === 'treasury') {
    const r = activeRoster();
    const fines = st.rates.fines;
    const payouts = st.rates.payouts.filter((x) => x.type !== 'auto');
    body = `<div class="stats" style="margin-top:0">${stat('Cash in circulation', money(r.reduce((a, p) => a + p.stats.balance, 0)), 'Across all artists', 'gold', 'dollar')}${stat('In escrow', money(r.reduce((a, p) => a + p.stats.escrow, 0)), 'Open offers and deals', '', 'lock')}${stat('Label vault', money(st.vault), st.game.label_cut_pct ? `${st.game.label_cut_pct}% cut on completed deals` : 'No label cut this season', 'red', 'vault')}</div>
      ${archived ? '<div class="card" style="margin-top:16px"><p class="muted">This season is archived.</p></div>' : `
      <div class="grid-2">
        <div class="card"><div class="card-head" style="background:var(--redd)"><h3>${icon('flag')}Charge a fee or fine</h3></div>
          <p class="muted" style="margin-top:-4px">Amounts come from the rate sheet. Fines can take an artist below $0. They aren't announced in the lobby; each artist sees their own in Data.</p>
          ${itemForm('charge', 'Fee or fine', fines, `${icon('flag')}Charge`)}</div>
        <div class="stack">
          <div class="card"><div class="card-head"><h3>${icon('award')}Pay from the rate sheet</h3></div>
            <p class="muted" style="margin-top:-4px">The advance and the Game Bonus are paid automatically.</p>
            ${itemForm('payout', 'Income item', payouts, `${icon('dollar')}Pay`)}</div>
          <div class="card"><div class="card-head"><h3>${icon('dollar')}Custom amount</h3></div>
            <form data-form="grant">
              <div class="row"><label class="field"><span>Amount ($)</span><input name="amount" type="number" step="1" required placeholder="100" /><small>Negative to take money away.</small></label>
              <label class="field"><span>Memo</span><input name="memo" maxlength="140" placeholder="Best mixdown of the week" /></label></div>
              ${pickArtists('grant-picks')}
              <button class="btn">${icon('dollar')}Send</button></form></div>
        </div>
      </div>`}
      <div class="card"><div class="card-head"><h3>Recent label transactions</h3><a class="more" href="#/data">Full ledger →</a></div>
        <p class="dim" style="font-size:12.5px;margin:-4px 0 6px">Made a mistake? <b>Undo</b> adds the opposite entry, so the record shows both.</p>
        ${st.ledger.filter((l) => ['grant', 'fine', 'bonus', 'advance', 'label_fee'].includes(l.kind)).slice(0, 15).map((l) => `<div class="tx-row"><span>${l.userId ? esc(nameOf(l.userId)) : '<b>Label vault</b>'}</span><span class="dim">${esc(l.memo)}</span><span class="num ${l.amount >= 0 ? 'amt-pos' : 'amt-neg'} ${l.undone ? 'struck' : ''}" style="margin-left:auto">${l.amount >= 0 ? '+' : ''}${money(l.amount)}</span>${undoCell(l)}</div>`).join('') || '<p class="muted">None yet.</p>'}</div>`;
  } else if (t === 'rates') {
    const r = st.rates;
    const num = (name, v) => `<input class="rate-in" name="${name}" type="number" min="0" max="1000000" step="1" value="${v ?? 0}" aria-label="${name}" />`;
    body = `${st.game.status !== 'archived' ? `<div class="callout" style="margin-bottom:12px">${icon('plus')}<span>Need something that isn't here? <b>Add your own item</b>: a job, paid work from the label, or a fee, with your own name and amount.</span><button type="button" class="btn sm primary" data-act="rate-item-new">${icon('plus')}Add to rate sheet</button></div>` : ''}
    <form data-form="rates-edit">
      <div class="card"><div class="card-head"><h3>${icon('dollar')}Jobs</h3><span class="more">for ${esc(st.game.name)}</span></div>
        <p class="muted" style="margin-top:-4px">Players hire at these prices; they can't set their own. Deals already made keep the price they were made at. Untick a job to stop new hires for it.</p>
        <div class="table-wrap"><table class="t"><thead><tr><th>Job</th><th>Rate</th><th>Project rate</th><th class="r">Hireable</th></tr></thead><tbody>
        ${r.jobs.map((j) => `<tr><td><b>${esc(j.name)}</b></td><td class="nowrap">$ ${num(`job.${j.id}.unitRate`, j.unitRate)} <span class="dim">${unitLabel(j)}</span></td><td class="nowrap">$ ${num(`job.${j.id}.projectRate`, j.projectRate)}</td>
          <td class="r"><input type="checkbox" name="job.${esc(j.id)}.active" ${j.active ? 'checked' : ''} aria-label="${esc(j.name)} can be hired" /></td></tr>`).join('')}
        </tbody></table></div></div>
      <div class="grid-2">
        <div class="card"><div class="card-head" style="background:var(--redd)"><h3>${icon('flag')}Fees & fines</h3></div>
          <table class="t"><tbody>${r.fines.map((f) => `<tr><td><b>${esc(f.name)}</b></td><td class="r nowrap">${f.type === 'percent' ? `<span class="dim">${f.min}% to ${f.max}% of account</span>` : `$ ${num(`fine.${f.id}.amount`, f.amount)} <span class="dim">${f.type === 'per' ? `per ${esc(f.per)}` : f.type === 'min' ? 'minimum' : ''}</span>`}</td></tr>`).join('')}</tbody></table></div>
        <div class="card"><div class="card-head"><h3>${icon('award')}Income from the label</h3></div>
          <table class="t"><tbody><tr><td><b>Advance</b><div class="dim" style="font-size:12px">Change it in Season settings.</div></td><td class="r num">${money(st.game.starting_balance)}</td></tr>
          ${r.payouts.map((x) => `<tr><td><b>${esc(x.name)}</b></td><td class="r nowrap">$ ${num(`payout.${x.id}.amount`, x.amount)} <span class="dim">${x.type === 'per' ? `per ${esc(x.per)}` : x.type === 'min' ? 'minimum' : ''}</span></td></tr>`).join('')}</tbody></table></div>
      </div>
      <div style="margin-top:16px;display:flex;gap:8px"><button class="btn primary lg">${icon('check')}Save rate sheet</button></div></form>`;
  } else if (t === 'season') {
    const g = st.game;
    const order = ['setup', 'active', 'showcase', 'archived'];
    const at = order.indexOf(g.status);
    const desc = { setup: 'Sign artists, set the rules', active: 'Clock running, deals open', showcase: 'Listen; music sharing when you open it', archived: 'Read-only, data export' };
    const controls = {
      setup: `<button class="btn primary lg" data-act="phase" data-phase="active">${icon('zap')}Start the season</button> <button class="btn danger" data-act="delete-season" data-id="${g.id}">${icon('trash')}Delete season</button><p class="dim" style="margin-top:8px">Starts Day 1 of ${g.duration_days}${g.starting_balance ? ` and pays every artist a ${money(g.starting_balance)} advance` : ''}. A season that was never started (a test, or a mistake) can be deleted.</p>`,
      active: `<button class="btn primary" data-act="phase" data-phase="showcase">${icon('flag')}End season & open Showcase</button><p class="dim" style="margin-top:8px">The season also ends automatically after Day ${g.duration_days}. Open deals stay open for you to settle.</p>`,
      showcase: `<button class="btn" data-act="phase" data-phase="archived">${icon('lock')}Archive season</button> <button class="btn ghost" data-act="phase" data-phase="active">Reopen deals</button><p class="dim" style="margin-top:8px">Archiving makes everything read-only. To reopen deals, make the season longer first.</p>`,
      archived: `<button class="btn" data-act="phase" data-phase="showcase">Reopen Showcase</button>`,
    }[g.status];
    body = `<div class="card"><div class="card-head"><h3>${icon('clock')}Season phase</h3></div>
      <div class="phase-track">${order.map((p, i) => `<div class="${i === at ? 'on' : i < at ? 'past' : ''}"><b>${phaseLabel[p]}</b><small>${desc[p]}</small></div>`).join('')}</div>${controls}</div>
      <div class="card"><div class="card-head"><h3>${icon('music')}Music sharing</h3><span class="status ${uploadsOpen() ? 's-completed' : 's-cancelled'}" style="margin-left:auto">${uploadsOpen() ? 'Open' : 'Closed'}</span></div>
        <p class="muted">${uploadsOpen() ? 'Artists can share links (Spotify, SoundCloud, YouTube…) to their tracks in the Showcase right now.' : "Artists can't share music until you open music sharing. Ending the season does not open it automatically."}</p>
        ${g.status === 'archived' ? '<p class="dim">Reopen the Showcase to change this.</p>' : uploadToggle(uploadsOpen() ? '' : 'primary')}</div>
      <div class="card"><div class="card-head"><h3>${icon('map')}Release Guide</h3><span class="status ${g.guide_open ? 's-completed' : 's-cancelled'}" style="margin-left:auto">${g.guide_open ? 'Open' : 'Hidden'}</span></div>
        <p class="muted">${g.guide_open ? 'Students can see the Release Guide and check off the steps to release their music.' : "Students can't see the Release Guide until you open it. You can <a href=\"#/guide\">preview it</a>."}</p>
        ${guideToggle(g.guide_open ? '' : 'primary')}</div>
      <div class="card"><div class="card-head"><h3>${icon('edit')}Season settings</h3></div>${seasonForm(g, 'settings')}</div>`;
  }
  const label = ADMIN_TABS.find(([k]) => k === t)?.[1];
  return `${pageHead('Record Owner · Admin', label, st && !NO_SEASON_TABS.includes(t) ? `Working on ${esc(st.game.name)}. Switch seasons with the picker at the top right or in All seasons.` : 'Every Record Owner can run every season.')}
    <div class="tabs">${ADMIN_TABS.filter(([k]) => st || NO_SEASON_TABS.includes(k)).map(([k, l]) => `<a class="tab-link ${t === k ? 'on' : ''}" href="#/admin/${k}">${l}${k === 'review' && st ? `<span class="count">${st.contracts.filter((c) => c.status === 'review').length}</span>` : ''}</a>`).join('')}</div>
    ${body}`;
}

/** "Maria Garcia, Vocalist" per line (or tab-separated from a spreadsheet) -> entries. */
function parseClassList(text) {
  return String(text || '').split(/\r?\n/).map((line) => line.trim()).filter(Boolean).map((line) => {
    const [name, role = ''] = line.split(/\t|,/).map((x) => x.trim());
    return { displayName: name.slice(0, 40), roleTitle: role.slice(0, 40) };
  }).filter((e) => e.displayName);
}

/** Owners: paste a class list, check the suggested usernames, sign everyone at once. */
function pasteRosterModal(text = '', preview = null) {
  const bad = preview ? preview.entries.filter((e) => e.problems.length).length : 0;
  const over = preview && preview.entries.length > preview.room;
  modal(`${modalHead('Paste a class list', 'One student per line. Add a role after a comma if you like: <span class="mono">Maria Garcia, Vocalist</span>. You can paste straight from a spreadsheet.')}
    <form data-form="paste-preview"><label class="field"><span>Class list</span><textarea name="list" rows="7" placeholder="Maria Garcia, Vocalist&#10;Devon Reed, Producer&#10;Sam Lee">${esc(text)}</textarea></label>
      <button class="btn">${icon('refresh')}${preview ? 'Check again' : 'Suggest usernames'}</button></form>
    ${preview ? `<form data-form="paste-create" style="margin-top:12px">
      <p class="muted" style="margin:0 0 6px">Usernames are first name + last initial + a number, so they aren't full names. Change any you like.</p>
      <div class="table-wrap"><table class="t"><thead><tr><th>Name</th><th>Role</th><th>Username</th><th></th></tr></thead><tbody>
      ${preview.entries.map((e) => `<tr data-row data-name="${esc(e.displayName)}" data-role="${esc(e.roleTitle)}"><td>${esc(e.displayName)}</td><td class="dim">${esc(e.roleTitle)}</td>
        <td><input value="${esc(e.username)}" maxlength="24" class="mono" style="max-width:170px" aria-label="Username for ${esc(e.displayName)}" /></td><td class="red" style="font-size:12px">${esc(e.problems.join('; '))}</td></tr>`).join('')}</tbody></table></div>
      ${over ? `<p class="red">Only ${preview.room} ${preview.room === 1 ? 'spot is' : 'spots are'} left on this roster.</p>` : ''}${bad ? `<p class="red">Fix the ${plural(bad, 'highlighted name')} first (or use Check again).</p>` : ''}
      <div class="modal-foot"><button type="button" class="btn ghost" data-act="close-modal">Cancel</button><button class="btn primary" ${over ? 'disabled' : ''}>${icon('plus')}Sign ${plural(preview.entries.length, 'artist')}</button></div></form>` : ''}`, { wide: true });
}

/** Undo button (owners) for a label payment or fine, or its state. */
function undoCell(l) {
  if (!isOwner()) return '';
  if (l.undone) return '<span class="tag hidden-tag">Undone</span>';
  if (l.reverses) return '<span class="tag">Undo</span>';
  if (!['grant', 'fine'].includes(l.kind) || !l.userId || game()?.status === 'archived') return '';
  return `<button class="btn xs" data-act="undo" data-id="${l.id}">Undo</button>`;
}

/** Owners: one screen to run the start of class. One tap charges or pays from the rate sheet; today's taps can be undone. */
function classModeView() {
  const st = S.state; const r = activeRoster();
  const fine = (id) => st.rates.fines.find((f) => f.id === id);
  const pay = (id) => st.rates.payouts.find((p) => p.id === id);
  const BTN = [
    ['tardy', fine('tardy'), 'Tardy', 'danger'],
    ['unexcused-absence', fine('unexcused-absence'), 'Absent', 'danger'],
    ['volunteer', pay('volunteer'), 'Volunteer', 'pay'],
    ['studio-assistant', pay('studio-assistant'), 'Studio asst.', 'pay'],
  ].filter(([, it]) => it);
  const today = new Date().toDateString();
  const todays = (pid) => st.ledger.filter((l) => l.userId === pid && ['grant', 'fine'].includes(l.kind) && !l.reverses && new Date(l.at).toDateString() === today);
  const archived = st.game.status === 'archived';
  return `<div class="card"><div class="card-head"><h3>${icon('zap')}Class mode</h3><span class="more">${new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}</span></div>
    <p class="muted" style="margin-top:-4px">One tap per student, using the rate sheet amounts. Tapped the wrong one? Each of today's entries has an <b>Undo</b>. Payouts are announced in the lobby; fines aren't.</p>
    ${archived ? '<p class="muted">This season is archived.</p>' : r.length ? `<div class="class-grid">${r.map((p) => {
      const t = todays(p.id);
      return `<div class="class-row"><div class="cr-who">${avatar(p)}<div><b>${esc(p.displayName)}</b><small class="${p.stats.balance < 0 ? 'red' : 'dim'}">${money(p.stats.balance)}</small></div></div>
        <div class="cr-btns">${BTN.map(([id, it, label, cls]) => `<button class="btn sm ${cls}" data-act="class-tap" data-id="${p.id}" data-item="${id}" title="${esc(it.name)}">${label} <span class="mono">${it.type === 'percent' ? '' : `${cls === 'danger' ? '−' : '+'}${money(it.amount)}`}</span></button>`).join('')}</div>
        <div class="cr-today">${t.map((l) => `<span class="today-chip ${l.undone ? 'undone' : ''}">${esc(l.memo.split(':')[0])} <b class="${l.amount < 0 ? 'amt-neg' : 'amt-pos'}">${l.amount < 0 ? '−' : '+'}${money(Math.abs(l.amount))}</b>${l.undone ? ' · undone' : ` <button class="link-x" data-act="undo" data-id="${l.id}" data-quick="1" aria-label="Undo">Undo</button>`}</span>`).join('')}</div></div>`;
    }).join('')}</div>` : empty('users', 'No artists yet')}
    <p class="dim" style="font-size:12.5px;margin-top:10px">Other fees, custom amounts and charging several students at once are in <a href="#/admin/treasury">Treasury &amp; fines</a>. Overdue deals: ${overdueDeals().length ? `<a href="#/admin/closeout">${plural(overdueDeals().length, 'deal')}</a>` : 'none'}.</p></div>`;
}

// ---------- studio time ----------
const studioPending = () => (S.state?.bookings || []).filter((b) => b.status === 'pending');
const STUDIO_LEN = [[30, '30 minutes'], [45, '45 minutes'], [60, '1 hour'], [90, '1½ hours'], [120, '2 hours'], [150, '2½ hours'], [180, '3 hours'], [240, '4 hours']];
const lenText = (m) => STUDIO_LEN.find(([v]) => v === m)?.[1] || `${m} minutes`;
const timeText = (ms) => new Date(ms).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
const sessionText = (b) => `${new Date(b.startsAt).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}, ${timeText(b.startsAt)}–${timeText(b.startsAt + b.minutes * 60_000)}`;
/** Approved sessions that overlap this one (so owners don't double-book the studio). */
const overlaps = (b) => (S.state.bookings || []).filter((x) => x.id !== b.id && x.status === 'approved'
  && x.startsAt < b.startsAt + b.minutes * 60_000 && b.startsAt < x.startsAt + x.minutes * 60_000);
const BOOK_CHIP = { pending: ['s-review', 'Waiting for a teacher'], approved: ['s-completed', 'Approved'], declined: ['s-cancelled', 'Declined'], cancelled: ['s-cancelled', 'Cancelled'], noshow: ['s-cancelled', 'No-show'] };

function bookingRow(b, { owner = false } = {}) {
  const [cls, label] = BOOK_CHIP[b.status];
  const past = Date.now() >= b.startsAt;
  const clash = owner && ['pending', 'approved'].includes(b.status) ? overlaps(b) : [];
  const acts = [];
  if (owner && b.status === 'pending') acts.push(`<button class="btn sm primary" data-act="studio-decide" data-id="${b.id}" data-a="approve">${icon('check')}Approve</button>`, `<button class="btn sm danger" data-act="studio-decide" data-id="${b.id}" data-a="decline">Decline</button>`);
  if (owner && b.status === 'approved' && past) acts.push(`<button class="btn sm danger" data-act="studio-noshow" data-id="${b.id}">No-show</button>`);
  if (owner && b.status === 'approved' && !past) acts.push(`<button class="btn sm ghost" data-act="studio-decide" data-id="${b.id}" data-a="cancel">Cancel session</button>`);
  if (!owner && b.userId === S.user.id && (b.status === 'pending' || (b.status === 'approved' && !past))) acts.push(`<button class="btn sm ghost" data-act="studio-cancel" data-id="${b.id}">Cancel</button>`);
  return `<div class="booking st-${b.status}"><div class="bk-when"><b>${sessionText(b)}</b><small>${lenText(b.minutes)}</small></div>
    <div class="bk-main">${owner || b.userId !== S.user.id ? `<div>${nameLine(b.userId)}</div>` : ''}
      ${b.purpose ? `<div class="bk-purpose">${esc(b.purpose)}</div>` : ''}${b.guests ? `<div class="dim" style="font-size:12.5px">With: ${esc(b.guests)}</div>` : ''}
      ${b.note ? `<div class="bk-note">${icon('message')}${esc(b.note)}</div>` : ''}
      ${clash.length ? `<div class="bk-clash">${icon('flag')}Overlaps ${clash.map((x) => `${esc(nameOf(x.userId))} (${timeText(x.startsAt)}–${timeText(x.startsAt + x.minutes * 60_000)})`).join(', ')}</div>` : ''}</div>
    <div class="bk-side"><span class="chip ${cls}">${label}</span>${acts.length ? `<div class="c-actions">${acts.join('')}</div>` : ''}</div></div>`;
}

/** Monday 00:00 (local time) of the week `offset` weeks from this one. */
function weekStart(offset = 0) {
  const d = new Date(); d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + offset * 7);
  return d;
}
const CAL_HOUR_PX = 44;
const CAL_MIN_WEEK = -4; const CAL_MAX_WEEK = 17;

/**
 * Week calendar of the studio: approved sessions for everyone, plus requests still waiting
 * (owners see all of them, students their own). Students tap an open time to start a request;
 * tapping a session shows its details.
 */
function studioCalendar({ canAsk = false } = {}) {
  const off = Math.max(CAL_MIN_WEEK, Math.min(CAL_MAX_WEEK, S.ui.studioWeek || 0));
  const start = weekStart(off);
  const dayMs = 86_400_000;
  const shown = (S.state.bookings || []).filter((b) => ['approved', 'pending'].includes(b.status));
  const inDay = (d) => { const a = new Date(start); a.setDate(a.getDate() + d); const z = new Date(a); z.setDate(z.getDate() + 1); return shown.filter((b) => b.startsAt >= a.getTime() && b.startsAt < z.getTime()); };
  // Weekdays always; Saturday and Sunday only when something is booked on them.
  const days = [0, 1, 2, 3, 4, 5, 6].filter((d) => d < 5 || inDay(d).length);
  const week = days.flatMap(inDay);
  const hourOf = (ms) => { const d = new Date(ms); return d.getHours() + d.getMinutes() / 60; };
  const h0 = Math.min(7, ...week.map((b) => Math.floor(hourOf(b.startsAt))));
  const h1 = Math.max(17, ...week.map((b) => Math.min(24, Math.ceil(hourOf(b.startsAt) + b.minutes / 60))));
  const hours = Array.from({ length: h1 - h0 }, (_, i) => h0 + i);
  const hourLabel = (h) => new Date(2000, 0, 1, h).toLocaleTimeString(undefined, { hour: 'numeric' });
  const now = Date.now(); const today = new Date(); today.setHours(0, 0, 0, 0);
  const end = new Date(start); end.setDate(end.getDate() + (days.includes(6) ? 6 : days.includes(5) ? 5 : 4));
  const range = `${start.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} – ${end.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`;
  const col = (d) => {
    const date = new Date(start); date.setDate(date.getDate() + d);
    const isToday = date.getTime() === today.getTime();
    const list = inDay(d).sort((a, b) => a.startsAt - b.startsAt);
    // Sessions that overlap share the column side by side.
    const lanes = [];
    const placed = list.map((b) => { let lane = lanes.findIndex((endAt) => endAt <= b.startsAt); if (lane === -1) lane = lanes.length; lanes[lane] = b.startsAt + b.minutes * 60_000; return { b, lane }; });
    const n = Math.max(1, lanes.length);
    const blocks = placed.map(({ b, lane }) => {
      const top = (hourOf(b.startsAt) - h0) * CAL_HOUR_PX;
      const height = Math.max(20, (b.minutes / 60) * CAL_HOUR_PX - 2);
      const mine = b.userId === S.user.id;
      return `<button type="button" class="cal-block st-${b.status} ${mine ? 'mine' : ''}" data-act="cal-open" data-id="${b.id}" style="top:${top}px;height:${height}px;left:calc(${(lane / n) * 100}% + 2px);width:calc(${100 / n}% - 4px)"
        title="${esc(nameOf(b.userId))} · ${sessionText(b)}"><b>${esc(nameOf(b.userId))}</b><small>${timeText(b.startsAt)}–${timeText(b.startsAt + b.minutes * 60_000)}${b.status === 'pending' ? ' · waiting' : ''}</small></button>`;
    }).join('');
    const nowLine = isToday && hourOf(now) >= h0 && hourOf(now) < h1 ? `<div class="cal-now" style="top:${(hourOf(now) - h0) * CAL_HOUR_PX}px"></div>` : '';
    return `<div class="cal-col ${isToday ? 'today' : ''} ${canAsk ? 'askable' : ''}" ${canAsk ? `data-act="cal-slot" data-day="${date.getTime()}" data-h0="${h0}"` : ''} style="height:${hours.length * CAL_HOUR_PX}px">${blocks}${nowLine}</div>`;
  };
  return `<div class="card studio-cal"><div class="card-head"><h3>${icon('clock')}Studio calendar</h3><span class="more">${range}</span></div>
    <div class="cal-bar"><button class="btn sm" data-act="cal-week" data-d="-1" ${off <= CAL_MIN_WEEK ? 'disabled' : ''} aria-label="Previous week">‹ Previous</button>
      <button class="btn sm" data-act="cal-week" data-d="0" ${off === 0 ? 'disabled' : ''}>This week</button>
      <button class="btn sm" data-act="cal-week" data-d="1" ${off >= CAL_MAX_WEEK ? 'disabled' : ''} aria-label="Next week">Next ›</button>
      <span class="cal-legend"><i class="lg approved"></i>Booked<i class="lg pending"></i>Waiting for a teacher${canAsk ? '<span class="dim"> · Tap an open time to request it</span>' : ''}</span></div>
    <div class="cal-scroll"><div class="cal-grid" style="grid-template-columns:52px repeat(${days.length}, minmax(96px, 1fr))">
      <div class="cal-corner"></div>${days.map((d) => { const date = new Date(start); date.setDate(date.getDate() + d); return `<div class="cal-day ${date.getTime() === today.getTime() ? 'today' : ''}">${date.toLocaleDateString(undefined, { weekday: 'short' })} <b>${date.getDate()}</b></div>`; }).join('')}
      <div class="cal-hours" style="height:${hours.length * CAL_HOUR_PX}px">${hours.map((h) => `<div style="height:${CAL_HOUR_PX}px">${hourLabel(h)}</div>`).join('')}</div>
      ${days.map(col).join('')}
    </div></div>
    ${week.length ? '' : '<p class="dim" style="margin:8px 0 0;font-size:12.5px">Nothing booked this week.</p>'}</div>`;
}

function studioView() {
  const st = S.state; const m = me(); const all = st.bookings || [];
  const now = Date.now();
  const schedule = all.filter((b) => b.status === 'approved' && b.startsAt + b.minutes * 60_000 > now).sort((a, b) => a.startsAt - b.startsAt);
  const canAsk = m && ['active', 'showcase'].includes(st.game.status);
  const tomorrow = new Date(now + 86_400_000);
  const ymdLocal = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const scheduleCard = `<div class="card"><div class="card-head"><h3>${icon('clock')}Studio schedule</h3><span class="more">${plural(schedule.length, 'session')} coming up</span></div>
    ${schedule.length ? `<div class="bookings">${schedule.map((b) => bookingRow(b, { owner: isOwner() })).join('')}</div>` : '<p class="muted">No approved sessions coming up.</p>'}</div>`;
  if (isOwner()) {
    const pending = all.filter((b) => b.status === 'pending').sort((a, b) => a.startsAt - b.startsAt);
    const toCheck = all.filter((b) => b.status === 'approved' && b.startsAt <= now && b.startsAt > now - 7 * 86_400_000);
    const past = all.filter((b) => ['declined', 'cancelled', 'noshow'].includes(b.status) || (b.status === 'approved' && b.startsAt + b.minutes * 60_000 <= now)).sort((a, b) => b.startsAt - a.startsAt).slice(0, 25);
    return `${pageHead('The Label', 'Studio', 'Students ask for studio time here. Approve or decline each request; approved sessions go on the schedule everyone sees.')}
      <div class="card"><div class="card-head"><h3>${icon('shield')}Requests to review</h3><span class="more">${pending.length}</span></div>
        ${pending.length ? `<div class="bookings">${pending.map((b) => bookingRow(b, { owner: true })).join('')}</div>` : '<p class="muted">No requests waiting.</p>'}</div>
      ${studioCalendar()}
      ${scheduleCard}
      ${toCheck.length ? `<div class="card"><div class="card-head"><h3>${icon('flag')}Did they show up?</h3></div><p class="muted" style="margin-top:-4px">Sessions from the last week. <b>No-show</b> charges the rate sheet's studio no-show fee (you can undo it).</p>
        <div class="bookings">${toCheck.map((b) => bookingRow(b, { owner: true })).join('')}</div></div>` : ''}
      ${past.length ? `<div class="card"><div class="card-head"><h3>${icon('clock')}Past and closed</h3></div><div class="bookings">${past.map((b) => bookingRow(b, { owner: true })).join('')}</div></div>` : ''}`;
  }
  const mine = all.filter((b) => b.userId === S.user.id).sort((a, b) => b.startsAt - a.startsAt);
  return `${pageHead('The Label', 'Studio', 'Ask for time in the recording studio. A teacher approves or declines each request.')}
    ${studioCalendar({ canAsk })}
    ${canAsk ? `<form class="card" data-form="studio-request" id="studio-form"><div class="card-head"><h3>${icon('plus')}Request studio time</h3></div>
      <div class="row">
        <label class="field"><span>Day</span><input name="day" type="date" required min="${ymdLocal(new Date())}" value="${ymdLocal(tomorrow)}" /></label>
        <label class="field"><span>Start time</span><input name="time" type="time" required value="09:00" step="900" /></label>
        <label class="field"><span>How long</span><select name="minutes">${STUDIO_LEN.map(([v, l]) => `<option value="${v}" ${v === 60 ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      </div>
      <label class="field"><span>What are you recording?</span><input name="purpose" required minlength="3" maxlength="300" placeholder="Lead vocals for my single" /></label>
      <label class="field"><span>Who's coming? (optional)</span><input name="guests" maxlength="200" placeholder="Jordan (engineer), Maya (background vocals)" /></label>
      <p class="dim" style="font-size:12.5px">Check the calendar above for open times. Can't make it? Cancel before your session; a no-show is charged the rate sheet's studio fee.</p>
      <button class="btn primary">${icon('send')}Send request</button></form>` : `<div class="note">${icon('lock')}Studio requests open once the season starts.</div>`}
    <div class="card"><div class="card-head"><h3>${icon('file')}My requests</h3><span class="more">${mine.length}</span></div>
      ${mine.length ? `<div class="bookings">${mine.map((b) => bookingRow(b)).join('')}</div>` : '<p class="muted">No requests yet.</p>'}</div>
    ${scheduleCard}`;
}

// ---------- label calendar ----------
// Every date in one place: deal due dates, studio sessions, challenges, the season's start
// and end, plus dates the Record Owners add (showcases, deadlines, events, no-school days).
const CAL_KIND = { event: 'Event', deadline: 'Deadline', showcase: 'Showcase', noschool: 'No school' };
const CAL_FILTERS = [['events', 'Label events'], ['deals', 'Deal due dates'], ['studio', 'Studio'], ['challenges', 'Challenges'], ['season', 'Season']];
const calKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const calDate = (key) => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d); };
const calDayLabel = (key, opts = { weekday: 'long', month: 'long', day: 'numeric' }) => calDate(key).toLocaleDateString(undefined, opts);
const hmText = (t) => (t ? new Date(2000, 0, 1, ...t.split(':').map(Number)).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }) : '');
const calHidden = () => (S.ui.calHide ||= new Set());

/** Everything with a date, as { type, day, endDay, time, sort, title, sub, attrs }. Days are local yyyy-mm-dd. */
function calItems() {
  const st = S.state; const out = [];
  if (!st) return out;
  for (const x of st.calendar || []) {
    out.push({ type: x.kind === 'noschool' ? 'noschool' : 'events', kind: x.kind, day: x.day, endDay: x.endDay, time: hmText(x.time), sort: x.time || '',
      title: x.title, sub: CAL_KIND[x.kind], attrs: `data-act="cal-event" data-id="${x.id}"` });
  }
  for (const c of st.contracts) {
    if (!c.dueAt || c.status !== 'active') continue;
    if (!isOwner() && c.buyerId !== S.user.id && c.sellerId !== S.user.id) continue;
    const mine = c.sellerId === S.user.id;
    out.push({ type: 'deals', day: calKey(new Date(c.dueAt)), time: '', sort: '', late: c.overdue,
      title: `${mine ? 'You deliver' : 'Due'}: ${c.title}`, sub: `${esc(nameOf(c.sellerId))} for ${esc(nameOf(c.buyerId))}${c.overdue ? ' · overdue' : ''}`, attrs: `data-act="nav" data-to="#/contract/${c.id}"` });
  }
  for (const b of st.bookings || []) {
    if (!['approved', 'pending'].includes(b.status)) continue;
    out.push({ type: 'studio', pending: b.status === 'pending', day: calKey(new Date(b.startsAt)), time: `${timeText(b.startsAt)}–${timeText(b.startsAt + b.minutes * 60_000)}`,
      sort: new Date(b.startsAt).toTimeString().slice(0, 5), title: `Studio: ${nameOf(b.userId)}`, sub: b.status === 'pending' ? 'Waiting for a teacher' : (b.purpose ? esc(b.purpose) : 'Studio session'), attrs: `data-act="cal-open" data-id="${b.id}"` });
  }
  for (const c of st.challenges || []) {
    if (c.status === 'cancelled') continue;
    out.push({ type: 'challenges', day: calKey(new Date(c.startsAt)), time: '', sort: '', title: `Challenge opens: ${c.title}`, sub: 'Studio challenge', attrs: 'data-act="nav" data-to="#/challenges"' });
    out.push({ type: 'challenges', day: calKey(new Date(c.endsAt - 1)), time: '', sort: '', title: `Challenge closes: ${c.title}`, sub: 'Last day to enter', attrs: 'data-act="nav" data-to="#/challenges"' });
  }
  const g = st.game;
  if (g.started_at) {
    out.push({ type: 'season', day: calKey(new Date(g.started_at)), time: '', sort: '', title: 'Season starts (Day 1)', sub: esc(g.name), attrs: 'data-act="nav" data-to="#/hq"' });
    const end = g.ended_at && g.status !== 'active' ? g.ended_at : g.clock?.endsAt;
    if (end) out.push({ type: 'season', day: calKey(new Date(end)), time: '', sort: '', title: g.ended_at && g.status !== 'active' ? 'Season ended' : 'Last day of the season', sub: esc(g.name), attrs: 'data-act="nav" data-to="#/hq"' });
  }
  return out;
}
/** The items on one day (multi-day dates show on each of their days), filtered by the chips. */
function calOn(items, key) {
  const hide = calHidden();
  return items.filter((i) => i.day <= key && key <= (i.endDay || i.day) && (i.type === 'noschool' ? !hide.has('events') : !hide.has(i.type)))
    .sort((a, b) => (a.type === 'noschool' ? -1 : 0) - (b.type === 'noschool' ? -1 : 0) || (a.sort || '').localeCompare(b.sort || '') || a.title.localeCompare(b.title));
}
const calRow = (i) => `<button type="button" class="cal-item t-${i.type} ${i.pending ? 'pending' : ''} ${i.late ? 'late' : ''}" ${i.attrs}>
  <i class="dot"></i><span class="ci-main"><b>${esc(i.title)}</b><small>${i.time ? `${i.time} · ` : ''}${i.sub || ''}</small></span></button>`;

function calendarView() {
  const st = S.state; const items = calItems();
  const view = S.ui.calView || 'month';
  const today = calKey(new Date());
  const hide = calHidden();
  const owner = isOwner() && st.game.status !== 'archived';
  let title; let body; let sel = S.ui.calDay;
  if (view === 'month') {
    const first = new Date(); first.setHours(0, 0, 0, 0); first.setDate(1); first.setMonth(first.getMonth() + (S.ui.calMonth || 0));
    const start = new Date(first); start.setDate(1 - ((first.getDay() + 6) % 7));
    const inMonth = (d) => d.getMonth() === first.getMonth();
    const last = new Date(first.getFullYear(), first.getMonth() + 1, 0);
    const weeks = Math.ceil((((first.getDay() + 6) % 7) + last.getDate()) / 7);
    title = first.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
    if (!sel || calDate(sel).getMonth() !== first.getMonth() || calDate(sel).getFullYear() !== first.getFullYear()) sel = inMonth(new Date()) && !(S.ui.calMonth) ? today : calKey(first);
    const cells = [];
    for (let i = 0; i < weeks * 7; i++) {
      const d = new Date(start); d.setDate(start.getDate() + i);
      const key = calKey(d); const list = calOn(items, key);
      const off = list.some((x) => x.type === 'noschool');
      const chips = list.filter((x) => x.type !== 'noschool');
      cells.push(`<button type="button" class="mc-cell ${inMonth(d) ? '' : 'out'} ${key === today ? 'today' : ''} ${key === sel ? 'sel' : ''} ${off ? 'noschool' : ''} ${d.getDay() % 6 === 0 ? 'wkend' : ''}" data-act="cal-day" data-day="${key}" aria-label="${calDayLabel(key)}: ${plural(list.length, 'date')}">
        <span class="mc-num">${d.getDate()}</span>${off ? '<span class="mc-off">No school</span>' : ''}
        <span class="mc-items">${chips.slice(0, 3).map((x) => `<span class="mc-chip t-${x.type} ${x.pending ? 'pending' : ''} ${x.late ? 'late' : ''}">${esc(x.title)}</span>`).join('')}${chips.length > 3 ? `<span class="mc-more">+${chips.length - 3} more</span>` : ''}</span></button>`);
    }
    const dayList = calOn(items, sel);
    body = `<div class="month-grid">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((w) => `<div class="mc-head">${w}</div>`).join('')}${cells.join('')}</div>
      <div class="cal-agenda"><div class="card-head"><h3>${esc(calDayLabel(sel))}</h3>${owner ? `<button class="btn sm" data-act="cal-new" data-day="${sel}">${icon('plus')}Add a date</button>` : ''}</div>
        ${dayList.length ? `<div class="cal-items">${dayList.map(calRow).join('')}</div>` : '<p class="muted">Nothing on this day.</p>'}</div>`;
  } else {
    const start = weekStart(S.ui.calWeek || 0);
    const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); return d; });
    title = `${days[0].toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} – ${days[6].toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}`;
    body = `<div class="week-list">${days.map((d) => {
      const key = calKey(d); const list = calOn(items, key);
      return `<div class="wk-day ${key === today ? 'today' : ''} ${list.some((x) => x.type === 'noschool') ? 'noschool' : ''} ${d.getDay() % 6 === 0 ? 'wkend' : ''}">
        <div class="wk-head"><span>${d.toLocaleDateString(undefined, { weekday: 'short' })}</span><b>${d.getDate()}</b>${owner ? `<button class="btn sm ghost" data-act="cal-new" data-day="${key}" aria-label="Add a date on ${calDayLabel(key)}">${icon('plus')}</button>` : ''}</div>
        ${list.length ? `<div class="cal-items">${list.map(calRow).join('')}</div>` : '<p class="dim wk-empty">Nothing</p>'}</div>`;
    }).join('')}</div>`;
  }
  const step = view === 'month' ? 'calMonth' : 'calWeek';
  return `${pageHead('The Label', 'Calendar', 'Every date in one place: deals due, studio sessions, challenges, the season, and dates your teachers add, like showcases and no-school days.',
      owner ? `<button class="btn primary" data-act="cal-new">${icon('plus')}Add a date</button>` : '')}
    <div class="card label-cal">
      <div class="cal-bar">
        <div class="tabs cal-tabs" role="tablist">${[['month', 'Month'], ['week', 'Week']].map(([v, l]) => `<button class="${view === v ? 'on' : ''}" data-act="cal-view" data-v="${v}" role="tab" aria-selected="${view === v}">${l}</button>`).join('')}</div>
        <button class="btn sm" data-act="cal-step" data-k="${step}" data-d="-1" aria-label="Previous">‹</button>
        <button class="btn sm" data-act="cal-step" data-k="${step}" data-d="0" ${S.ui[step] ? '' : 'disabled'}>Today</button>
        <button class="btn sm" data-act="cal-step" data-k="${step}" data-d="1" aria-label="Next">›</button>
        <h3 class="cal-title">${title}</h3>
      </div>
      <div class="cal-filters">${CAL_FILTERS.map(([k, l]) => `<button type="button" class="cal-filter t-${k} ${hide.has(k) ? 'off' : ''}" data-act="cal-filter" data-k="${k}" aria-pressed="${!hide.has(k)}"><i class="dot"></i>${l}</button>`).join('')}</div>
      ${body}
      <p class="dim cal-foot">Deal due dates count school days only: weekends and no-school days on this calendar are skipped.${isOwner() ? ' Students see their own deals; you see every deal in progress.' : ' You see the deals you\'re part of.'}</p>
    </div>`;
}

/** HQ: what's coming up in the next week. */
function hqComingUp() {
  const items = calItems(); const out = [];
  const d = new Date(); d.setHours(0, 0, 0, 0);
  for (let i = 0; i < 8 && out.length < 6; i++) {
    const key = calKey(d);
    for (const x of calOn(items, key)) if (out.length < 6 && !(x.endDay && x.day < key)) out.push({ ...x, on: key });
    d.setDate(d.getDate() + 1);
  }
  const label = (key) => (key === calKey(new Date()) ? 'Today' : key === calKey(new Date(Date.now() + 86_400_000)) ? 'Tomorrow' : calDayLabel(key, { weekday: 'short', month: 'short', day: 'numeric' }));
  return `<div class="card hq-cal"><div class="card-head"><h3>${icon('calendar')}Coming up</h3><a class="more" href="#/calendar">Open calendar →</a></div>
    ${out.length ? `<table class="t">${out.map((x) => `<tr class="clickable" ${x.attrs}><td class="hc-when">${label(x.on)}</td><td><i class="cal-dot t-${x.type}"></i>${esc(x.title)}${x.time ? `<div class="dim" style="font-size:12px">${x.time}</div>` : ''}</td></tr>`).join('')}</table>`
      : '<p class="muted">Nothing on the calendar this week.</p>'}</div>`;
}

/** Owners: add or edit a date on the calendar. */
function calEventModal(x = null, day = null) {
  const kind = x?.kind || 'event';
  modal(`${modalHead(x ? 'Edit date' : 'Add a date to the calendar', 'Everyone on the label sees it on the Calendar page. No-school days push deal due dates back, like a weekend.')}
    <form data-form="cal-event" id="cal-form">${x ? `<input type="hidden" name="id" value="${x.id}" />` : ''}
      <label class="field"><span>Title</span><input name="title" required minlength="2" maxlength="80" value="${esc(x?.title || '')}" placeholder="Winter Showcase" /></label>
      <div class="row">
        <label class="field"><span>Type</span><select name="kind" data-change="cal-kind">${Object.entries(CAL_KIND).map(([k, l]) => `<option value="${k}" ${k === kind ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
        <label class="field"><span>Day</span><input name="day" type="date" required value="${x?.day || day || calKey(new Date())}" /></label>
        <label class="field"><span>Last day (if longer)</span><input name="endDay" type="date" value="${x && x.endDay !== x.day ? x.endDay : ''}" /></label>
        <label class="field" id="cal-time" ${kind === 'noschool' ? 'hidden' : ''}><span>Time (blank = all day)</span><input name="time" type="time" value="${x?.time || ''}" /></label>
      </div>
      <label class="field"><span>Details (optional)</span><textarea name="details" maxlength="500" placeholder="In the auditorium. Each artist plays one track.">${esc(x?.details || '')}</textarea></label>
      ${x ? '' : '<label class="check"><input type="checkbox" name="announce" value="1" checked /> Announce it in the lobby</label>'}
      <div class="modal-foot"><button type="button" class="btn ghost" data-act="close-modal">Cancel</button><button class="btn primary">${icon(x ? 'check' : 'plus')}${x ? 'Save' : 'Add to calendar'}</button></div></form>`, { wide: true });
}

// ---------- studio challenges ----------
/** Where a challenge is right now, worked out from its dates (they pass without anyone clicking). */
function challengePhase(c, now = Date.now()) {
  if (c.status === 'cancelled') return 'cancelled';
  if (c.status === 'judged') return 'judged';
  if (now < c.startsAt) return 'upcoming';
  if (now < c.endsAt) return 'open';
  return 'judging';
}
const challengesToEnter = () => (me() ? (S.state?.challenges || []).filter((c) => challengePhase(c) === 'open' && !c.entries.some((x) => x.userId === S.user.id)).length : 0);
const challengesToJudge = () => (S.state?.challenges || []).filter((c) => challengePhase(c) === 'judging');
const PLACE = ['1st', '2nd', '3rd'];
const entriesText = (n) => `${n} ${n === 1 ? 'entry' : 'entries'}`;
const MEDAL = ['🥇', '🥈', '🥉'];
const dayStr = (ms) => new Date(ms).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
/** yyyy-mm-dd in the viewer's own time zone, for date inputs. */
const ymd = (ms) => { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

function challengeCard(c) {
  const ph = challengePhase(c);
  const m = me();
  const mine = c.entries.find((x) => x.userId === S.user.id);
  const left = Math.ceil((c.endsAt - Date.now()) / 86_400_000);
  const chip = {
    upcoming: `<span class="chip s-offered">Starts ${dayStr(c.startsAt)}</span>`,
    open: `<span class="chip s-active">Open · ${left <= 1 ? 'ends today' : `${left} days left`}</span>`,
    judging: '<span class="chip s-review">Ended · picking winners</span>',
    judged: '<span class="chip s-completed">Winners announced</span>',
    cancelled: '<span class="chip s-cancelled">Cancelled</span>',
  }[ph];
  const prizes = c.prizes.map((p, i) => `<span class="prize">${MEDAL[i]} ${PLACE[i]} <b class="mono">${money(p)}</b></span>`).join('');
  const entries = [...c.entries].sort((a, b) => (a.place || 9) - (b.place || 9) || a.at - b.at);
  const entryList = entries.length ? `<div class="entries">${entries.map((x) => `<div class="entry ${x.place ? 'won' : ''}">
      ${x.place ? `<span class="medal" title="${PLACE[x.place - 1]} place">${MEDAL[x.place - 1]}</span>` : ''}${nameLine(x.userId)}
      ${x.note ? `<span class="dim entry-note">“${esc(x.note)}”</span>` : ''}
      <a class="btn xs" href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${icon('external')}Open entry</a></div>`).join('')}</div>` : '';
  let body = '';
  if (isOwner()) {
    body = c.entries.length ? entryList : `<p class="dim">${ph === 'upcoming' ? 'Entries open on the start date.' : 'No entries yet.'}</p>`;
  } else if (ph === 'open' && m) {
    body = `<form class="entry-form" data-form="challenge-entry"><input type="hidden" name="id" value="${c.id}" />
      <div class="row"><label class="field"><span>Your entry (a link)</span><input name="url" type="url" inputmode="url" maxlength="500" required value="${esc(mine?.url || '')}" placeholder="https://soundcloud.com/… or a Google Drive link" /></label>
      <label class="field"><span>Note (optional)</span><input name="note" maxlength="500" value="${esc(mine?.note || '')}" placeholder="What you made" /></label></div>
      <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap"><button class="btn primary">${icon(mine ? 'check' : 'upload')}${mine ? 'Update my entry' : 'Submit my entry'}</button>
      ${mine ? `<button type="button" class="btn ghost" data-act="entry-withdraw" data-id="${c.id}">Withdraw</button><span class="dim" style="font-size:12.5px">Entered. You can change it until ${dayStr(c.endsAt)}.</span>` : `<span class="dim" style="font-size:12.5px">Other entries stay hidden until it ends.</span>`}</div></form>`;
  } else if (ph === 'upcoming') {
    body = `<p class="dim">Entries open ${dayStr(c.startsAt)}.</p>`;
  } else if (['judging', 'judged'].includes(ph)) {
    body = `${ph === 'judging' ? `<p class="dim">${entriesText(c.entryCount)}. The Record Owners are picking the winners.</p>` : ''}${entryList}`;
  }
  const own = isOwner() ? [
    ph === 'judging' && c.entries.length ? `<button class="btn sm primary" data-act="challenge-winners" data-id="${c.id}">${icon('award')}Pick winners</button>` : '',
    ['upcoming', 'open', 'judging'].includes(ph) ? `<button class="btn sm" data-act="challenge-edit" data-id="${c.id}">${icon('edit')}Edit</button>` : '',
    ph === 'open' ? `<button class="btn sm" data-act="challenge-end" data-id="${c.id}">End now</button>` : '',
    ['upcoming', 'open', 'judging'].includes(ph) ? `<button class="btn sm ghost" data-act="challenge-cancel" data-id="${c.id}">Cancel</button>` : '',
  ].join('') : '';
  return `<div class="challenge ph-${ph}"><div class="ch-head"><div style="flex:1;min-width:0"><h3>${esc(c.title)}</h3>
      <div class="ch-dates">${icon('clock')}${dayStr(c.startsAt)} – ${dayStr(c.endsAt)} · ${entriesText(c.entryCount)}</div></div>${chip}</div>
    ${prizes ? `<div class="prizes">${prizes}</div>` : ''}
    ${c.description ? `<p class="ch-desc">${esc(c.description)}</p>` : ''}
    ${body}${own ? `<div class="c-actions">${own}</div>` : ''}</div>`;
}

function challengesView() {
  const all = S.state.challenges;
  const group = (phs) => all.filter((c) => phs.includes(challengePhase(c)));
  const open = group(['open']); const soon = group(['upcoming']); const judging = group(['judging']); const past = group(['judged', 'cancelled']);
  const sec = (title, ic, list, emptyText) => (list.length || emptyText ? `<div class="card"><div class="card-head"><h3>${icon(ic)}${title}</h3><span class="more">${list.length}</span></div>
    ${list.length ? `<div class="challenges">${list.map(challengeCard).join('')}</div>` : `<p class="muted">${emptyText}</p>`}</div>` : '');
  return `${pageHead('The Label', 'Studio Challenges', 'Challenges set by the Record Owners, with prizes. Submit a link to your entry while a challenge is open; winners are paid when it ends.',
    isOwner() && game().status !== 'archived' ? `<button class="btn primary" data-act="challenge-new">${icon('plus')}New challenge</button>` : '')}
    ${isOwner() && judging.length ? sec('Ended: pick the winners', 'award', judging) : ''}
    ${sec('Open now', 'zap', open, isOwner() ? 'No challenge is open right now. Start one with New challenge.' : 'No challenge is open right now. Check back soon!')}
    ${sec('Coming up', 'clock', soon)}
    ${!isOwner() && judging.length ? sec('Ended', 'award', judging) : ''}
    ${sec('Past challenges', 'flag', past.slice(0, 20))}`;
}

/** Owners: create or edit a challenge, with the date range they choose. */
function challengeModal(c = null) {
  const today = ymd(Date.now());
  const inAWeek = ymd(Date.now() + 6 * 86_400_000);
  const p = c?.prizes || [100, null, null];
  modal(`${modalHead(c ? 'Edit challenge' : 'New studio challenge', 'Pick any dates: it opens at the start of the first day and closes at the end of the last day (your time).')}
    <form data-form="challenge">${c ? `<input type="hidden" name="id" value="${c.id}" />` : ''}
      <label class="field"><span>Title</span><input name="title" required minlength="3" maxlength="80" value="${esc(c?.title || '')}" placeholder="Best 8-bar hook" /></label>
      <label class="field"><span>What to make</span><textarea name="description" maxlength="1000" placeholder="Write and record an 8-bar hook over any beat. Share a SoundCloud or Google Drive link.">${esc(c?.description || '')}</textarea></label>
      <div class="row">
        <label class="field"><span>From</span><input name="from" type="date" required value="${c ? ymd(c.startsAt) : today}" /></label>
        <label class="field"><span>To</span><input name="to" type="date" required value="${c ? ymd(c.endsAt) : inAWeek}" /></label>
      </div>
      <div class="row">
        <label class="field"><span>1st prize ($)</span><input name="p1" type="number" min="0" max="100000" step="1" required value="${p[0] ?? ''}" /></label>
        <label class="field"><span>2nd prize ($, optional)</span><input name="p2" type="number" min="0" max="100000" step="1" value="${p[1] ?? ''}" /></label>
        <label class="field"><span>3rd prize ($, optional)</span><input name="p3" type="number" min="0" max="100000" step="1" value="${p[2] ?? ''}" /></label>
      </div>
      <p class="dim" style="font-size:12.5px">Students submit a link (SoundCloud, YouTube, Google Drive…). Other students only see the entries once it ends. Prizes are paid from the label when you pick the winners.</p>
      <div class="modal-foot"><button type="button" class="btn ghost" data-act="close-modal">Cancel</button><button class="btn primary">${icon('check')}${c ? 'Save' : 'Create challenge'}</button></div></form>`, { wide: true });
}

// ---------- job board ----------
/** My open requests that have hands raised (shown as a count on the Job Board menu item). */
const myRequestsWithHands = () => (S.state?.requests || []).filter((q) => q.userId === S.user?.id && q.status === 'open' && q.applicantCount).length;
const requestWhat = (q) => {
  const j = S.state.rates.jobs.find((x) => x.id === q.jobId);
  if (!j) return esc(q.jobId);
  return `${esc(j.name)} · ${q.pricing === 'project' ? 'project rate' : `${plural(q.quantity, j.unit === 'item' ? 'item' : 'hour')}`}`;
};

/** Label jobs (posted by Record Owners) that still need something from an owner: picking or paying. */
const labelJobsToPay = () => (S.state?.requests || []).filter((q) => q.kind === 'label' && (q.applicants || []).some((a) => a.status === 'picked'));
const payoutName = (q) => S.state.rates.payouts.find((p) => p.id === q.payoutId)?.name || (S.state.rates.retired || []).find((p) => p.id === q.payoutId)?.name || 'Label job';

/** A job posted by the label: artists raise a hand; owners pick up to `spots` (or any number: "as many as possible") and pay each when the work is done. */
function labelJobCard(q) {
  const m = me();
  const pickedCount = q.picked.length;
  const any = q.spots == null; // as many as possible
  const full = !any && pickedCount >= q.spots;
  const chipMine = { picked: '<span class="chip s-active">You\'re picked!</span>', paid: '<span class="chip s-completed">Paid ✓</span>' }[q.myStatus] || '';
  let actions = '';
  if (q.status === 'open' && m && ['active', 'showcase'].includes(game().status)) {
    if (!q.applied) actions = `<button class="btn sm primary" data-act="request-apply" data-id="${q.id}">${icon('check')}Raise my hand</button>`;
    else if (q.myStatus === 'applied') actions = `<button class="btn sm" data-act="request-unapply" data-id="${q.id}">Lower my hand</button>`;
  }
  if (isOwner() && q.status !== 'closed') actions += ` <button class="btn sm ghost" data-act="request-close" data-id="${q.id}">Close job</button>`;
  const hands = q.applicants
    ? (q.applicants.length ? `<div class="hands"><b>${plural(q.applicants.length, 'hand')} raised</b>${q.applicants.map((a) => `<div class="hand">${nameLine(a.userId)}${a.note ? `<span class="dim">“${esc(a.note)}”</span>` : ''}
        <span class="hand-acts">${a.status === 'paid' ? '<span class="chip s-completed">Paid</span>'
          : a.status === 'picked' ? `<span class="chip s-active">Picked</span><button class="btn sm primary" data-act="label-pay" data-id="${q.id}" data-user="${a.userId}">${icon('dollar')}Pay ${money(q.amount)}</button><button class="btn sm ghost" data-act="label-unpick" data-id="${q.id}" data-user="${a.userId}">Remove</button>`
          : !full && q.status === 'open' ? `<button class="btn sm" data-act="label-pick" data-id="${q.id}" data-user="${a.userId}">Pick</button>` : ''}</span></div>`).join('')}</div>`
      : '<p class="dim" style="margin:6px 0 0">No hands raised yet.</p>')
    : `<p class="dim" style="margin:6px 0 0">${plural(q.applicantCount, 'hand')} raised${q.applied ? ' (including yours)' : ''}${pickedCount ? ` · picked: ${q.picked.map((u) => esc(nameOf(u))).join(', ')}` : ''}</p>`;
  const status = q.status === 'closed' ? '<span class="chip s-cancelled">Closed</span>' : full ? '<span class="chip s-completed">All spots filled</span>' : '<span class="chip s-active">Open</span>';
  return `<div class="request label-job"><div class="rq-head"><span class="av label-av">${bird(18)}</span><div><b>The label</b> is looking for ${any ? '<b>as many artists as possible</b>' : q.spots === 1 ? 'an artist' : `<b>${q.spots} artists</b>`}: <b>${esc(payoutName(q))}</b>
      <div class="dim" style="font-size:12.5px">${q.whenText ? `${icon('clock')}${esc(q.whenText)} · ` : ''}${any ? `${pickedCount} picked so far` : `${pickedCount} of ${q.spots} picked`} · ${ago(q.createdAt)} · ${status} ${chipMine}</div></div>
    <div class="rq-amt mono">${money(q.amount)}${any || q.spots > 1 ? '<small> each</small>' : ''}</div></div>
    ${q.details ? `<div class="terms">${esc(q.details)}</div>` : ''}${hands}${actions ? `<div class="c-actions">${actions}</div>` : ''}</div>`;
}

/** Owners: post paid work from the rate sheet (volunteering, studio assistant...). */
function labelJobModal(selectId = null) {
  const items = S.state.rates.payouts.filter((p) => p.type !== 'auto');
  const first = items.find((p) => p.id === selectId) || items[0];
  modal(`${modalHead('Post a label job', 'Paid work for the label. Artists raise a hand; you pick who does it and pay them when it\'s done.')}
    <form data-form="label-job" id="label-job-form">
      <label class="field"><span>Job</span><select name="payoutId" data-change="label-job-calc">${items.map((p) => `<option value="${esc(p.id)}" ${p.id === first?.id ? 'selected' : ''} data-type="${p.type}" data-amount="${p.amount}" data-per="${esc(p.per || '')}">${esc(p.name)} · ${p.type === 'per' ? `${money(p.amount)} per ${esc(p.per)}` : p.type === 'min' ? `${money(p.amount)} minimum` : money(p.amount)}</option>`).join('')}</select>
        <small>Not on the list? <button type="button" class="linkish" data-act="rate-item-new" data-section="payouts" data-then="label-job">${icon('plus')}Add a new paid job to the rate sheet</button></small></label>
      <div class="row">
        <label class="field" id="lj-qty" ${first?.type === 'per' ? '' : 'hidden'}><span id="lj-qty-label">${first?.type === 'per' ? esc(first.per[0].toUpperCase() + first.per.slice(1)) + 's' : 'Class blocks'}</span><input name="quantity" type="number" min="1" max="20" value="1" data-input-calc="1" /></label>
        <label class="field" id="lj-amt" ${first?.type === 'min' ? '' : 'hidden'}><span>Pay ($, at least the minimum)</span><input name="amount" type="number" min="0" max="100000" step="1" value="${first?.amount || 0}" data-input-calc="1" /></label>
        <div class="field"><span>Artists needed</span>
          <label class="check"><input type="radio" name="spotsMode" value="set" checked data-change="label-job-spots" /> A set number:
            <input name="spots" type="number" min="1" max="30" value="1" style="width:70px;margin-left:4px" aria-label="Number of artists" /></label>
          <label class="check"><input type="radio" name="spotsMode" value="any" data-change="label-job-spots" /> As many as possible</label>
          <small>"As many as possible" has no limit: pick everyone who can help. It stays open until you close it.</small></div>
      </div>
      <label class="field"><span>When (optional)</span><input name="whenText" maxlength="100" placeholder="Tuesday, 3rd period · Intro to EMusic" /></label>
      <label class="field"><span>Details (optional)</span><textarea name="details" maxlength="500" placeholder="Help set up mics and run the session for EMusic 1."></textarea></label>
      <div class="callout">${icon('dollar')}<span>Each artist you pick is paid <b id="lj-total" class="mono">${money(first?.amount || 0)}</b> when you click Pay. Payments are announced in the lobby and can be undone.</span></div>
      <div class="modal-foot"><button type="button" class="btn ghost" data-act="close-modal">Cancel</button><button class="btn primary">${icon('send')}Post job</button></div></form>`, { wide: true });
}
function labelJobCalc(jobChanged = false) {
  const f = $('#label-job-form'); if (!f) return;
  const o = f.payoutId.selectedOptions[0];
  const type = o.dataset.type; const amt = Number(o.dataset.amount);
  $('#lj-qty').hidden = type !== 'per'; $('#lj-amt').hidden = type !== 'min';
  if (type === 'per') $('#lj-qty-label').textContent = `${o.dataset.per[0].toUpperCase()}${o.dataset.per.slice(1)}s`;
  // A new job type starts at its rate-sheet amount; after that the owner can raise it.
  if (type === 'min' && (jobChanged || Number(f.amount.value) < amt)) f.amount.value = amt;
  const total = type === 'per' ? amt * Math.max(1, Number(f.quantity.value) || 1) : type === 'min' ? Math.max(amt, Number(f.amount.value) || 0) : amt;
  $('#lj-total').textContent = money(total);
}

function jobsView() {
  const st = S.state; const m = me();
  const artistReqs = st.requests.filter((q) => q.kind !== 'label');
  const labelJobs = st.requests.filter((q) => q.kind === 'label' && (q.status !== 'closed' || (q.applicants || []).some((a) => a.status === 'picked')));
  const open = artistReqs.filter((q) => q.status === 'open');
  const past = artistReqs.filter((q) => q.status !== 'open').slice(0, 10);
  const canPost = m && live();
  const card = (q) => {
    const mine = q.userId === S.user.id;
    const poster = person(q.userId);
    let actions = '';
    if (q.status === 'open') {
      if (mine) actions = `<button class="btn sm ghost" data-act="request-close" data-id="${q.id}">Close request</button>`;
      else if (m && live()) actions = q.applied ? `<button class="btn sm" data-act="request-unapply" data-id="${q.id}">Lower my hand</button>` : `<button class="btn sm primary" data-act="request-apply" data-id="${q.id}">${icon('check')}Raise my hand</button>`;
      if (isOwner()) actions += ` <button class="btn sm ghost" data-act="request-close" data-id="${q.id}">Close</button>`;
    }
    const hands = q.applicants ? (q.applicants.length ? `<div class="hands"><b>${plural(q.applicants.length, 'hand')} raised</b>${q.applicants.map((a) => `<div class="hand">${nameLine(a.userId)}${a.note ? `<span class="dim">“${esc(a.note)}”</span>` : ''}${mine && q.status === 'open' ? `<button class="btn sm primary" data-act="request-hire" data-id="${q.id}" data-user="${a.userId}">Pick ${esc(nameOf(a.userId).split(' ')[0])}</button>` : ''}</div>`).join('')}</div>` : '<p class="dim" style="margin:6px 0 0">No hands raised yet.</p>')
      : `<p class="dim" style="margin:6px 0 0">${plural(q.applicantCount, 'hand')} raised${q.applied ? ' (including yours)' : ''}</p>`;
    const status = q.status === 'filled' ? `<span class="chip s-completed">Filled</span>${q.contractId ? ` <a href="#/contract/${q.contractId}">${cno(q.contractId)}</a>` : ''}` : q.status === 'closed' ? '<span class="chip s-cancelled">Closed</span>' : '<span class="chip s-active">Open</span>';
    return `<div class="request ${mine ? 'mine' : ''}"><div class="rq-head">${avatar(poster)}<div><b>${esc(poster?.displayName || 'Artist')}</b> is looking for a <b>${requestWhat(q)}</b><div class="dim" style="font-size:12.5px">${ago(q.createdAt)}${q.dueDays ? ` · due ${plural(q.dueDays, 'school day')} after approval` : ''} · ${status}</div></div>
      <div class="rq-amt mono">${q.amount != null ? money(q.amount) : ''}</div></div>
      ${q.details ? `<div class="terms">${esc(q.details)}</div>` : ''}${hands}${actions ? `<div class="c-actions">${actions}</div>` : ''}</div>`;
  };
  return `${pageHead('The Label', 'Job Board', 'Need help with a track? Post what you need. Labelmates raise a hand, you pick one, and it becomes a rate-sheet deal for the Record Owners to approve. The label posts paid jobs here too.',
    canPost ? `<button class="btn primary" data-act="request-new">${icon('plus')}Post a request</button>`
      : isOwner() && ['active', 'showcase'].includes(st.game.status) ? `<button class="btn primary" data-act="label-job-new">${icon('plus')}Post a label job</button>` : '')}
    ${labelJobs.length || isOwner() ? `<div class="card label-jobs"><div class="card-head"><h3>${bird(14)}From the label: paid jobs</h3><span class="more">${labelJobs.filter((q) => q.status === 'open').length} open</span></div>
      ${labelJobs.length ? `<div class="requests">${labelJobs.map(labelJobCard).join('')}</div>` : `<p class="muted">${isOwner() ? 'Need help in another class or in the studio? <b>Post a label job</b> and pay the artists who do it.' : 'No label jobs right now.'}</p>`}</div>` : ''}
    ${!live() ? '<div class="note">' + icon('lock') + 'Artist requests are open while the season is live.</div>' : ''}
    <div class="card"><div class="card-head"><h3>${icon('bag')}Open requests</h3><span class="more">${open.length}</span></div>
      ${open.length ? `<div class="requests">${open.map(card).join('')}</div>` : empty('bag', 'No open requests', canPost ? 'Post the first one: what do you need for your track?' : '')}</div>
    ${past.length ? `<div class="card"><div class="card-head"><h3>${icon('clock')}Recently filled or closed</h3></div><div class="requests">${past.map(card).join('')}</div></div>` : ''}`;
}

/** Owners only: how the lobby works for students, what they see, who can chat, and every post. */
function lobbyControlsView() {
  const st = S.state; const L = lobby();
  const modes = [
    ['open', 'Chat open', 'Students can read the lobby and post messages.'],
    ['announce', 'Announcements only', 'Students can read the lobby, but only Record Owners can post.'],
    ['off', 'Lobby hidden', "Students can't see the lobby at all. It disappears from their menu and home page."],
  ];
  const players = st.roster.filter((p) => p.active);
  const posts = st.feed;
  return `<div class="grid-2" style="margin-top:0">
    <div class="card"><div class="card-head"><h3>${icon('message')}Chat</h3><span class="more">${CHAT_LABEL[L.chat]}</span></div>
      <div class="radio-cards">${modes.map(([k, label, desc]) => `<label class="radio-card ${L.chat === k ? 'on' : ''}"><input type="radio" name="chatmode" value="${k}" data-change="lobby-chat" ${L.chat === k ? 'checked' : ''} /><b>${label}</b><span>${desc}</span></label>`).join('')}</div>
      <p class="dim" style="font-size:12.5px;margin-top:8px">Record Owners can always post announcements and always see everything, including hidden posts.</p></div>
    <form class="card" data-form="lobby-show"><div class="card-head"><h3>${icon('eye')}What students see</h3></div>
      <p class="muted" style="margin-top:-4px">Untick anything students shouldn't see in the lobby or on their home page. It's hidden right away; nothing is deleted.</p>
      ${L.categories.map((c) => `<label class="check"><input type="checkbox" name="${c.id}" ${L.show[c.id] !== false ? 'checked' : ''} /> ${esc(c.label)}</label>`).join('')}
      <button class="btn primary" style="margin-top:10px">${icon('check')}Save</button></form>
  </div>
  <div class="card"><div class="card-head"><h3>${icon('users')}Who can chat</h3><span class="more">${players.filter((p) => p.muted).length} muted</span></div>
    <p class="muted" style="margin-top:-4px">A muted student can still read the lobby and play the game; they just can't post.</p>
    ${players.length ? `<div class="mute-list">${players.map((p) => `<div class="mute-row">${nameLine(p.id)}${p.muted ? '<span class="tag hidden-tag">Muted</span>' : ''}<button class="btn sm ${p.muted ? '' : 'ghost'}" data-act="mute" data-id="${p.id}" data-on="${p.muted ? 0 : 1}">${p.muted ? 'Unmute' : 'Mute'}</button></div>`).join('')}</div>` : '<p class="muted">No artists yet.</p>'}</div>
  <div class="card"><div class="card-head"><h3>${icon('shield')}Every post</h3><span class="more">${plural(posts.length, 'post')}${posts.some((f) => f.hidden) ? ` · ${posts.filter((f) => f.hidden).length} hidden` : ''}</span></div>
    <p class="muted" style="margin-top:-4px"><b>Hide</b> keeps a post but takes it away from students. <b>Delete</b> removes it for good. <b>Pin</b> keeps one post at the top of the lobby.</p>
    <div style="margin:6px 0 10px"><button class="btn sm danger" data-act="clear-chat">${icon('trash')}Delete all student chat…</button></div>
    ${pinnedPost({ mod: true })}
    ${feedList(posts.filter((f) => f.id !== L.pinned?.id), { mod: true })}</div>`;
}

/** Owners only: the sign-up day checklist, with live progress for this season. */
function signupGuide(st) {
  const r = activeRoster();
  const claimed = r.filter((p) => p.claimed).length;
  const waiting = r.length - claimed;
  const g = st.game;
  const closed = store.get('cr.signupGuide') === 'closed' && waiting === 0 && r.length > 0;
  const done = (ok) => `<span class="step-mark ${ok ? 'ok' : ''}" aria-hidden="true">${ok ? icon('check') : ''}</span>`;
  const startingPin = !!S.user?.startingPin;
  return `<details class="card signup-guide" data-guide="signup" ${closed ? '' : 'open'}>
    <summary class="card-head"><h3>${icon('bulb')}Sign-up day steps</h3><span class="more">${r.length ? `${claimed} of ${plural(r.length, 'artist')} signed in` : 'No artists yet'}</span></summary>
    <p class="muted" style="margin-top:-4px">Only Record Owners see this. Follow it top to bottom the first time a class joins.</p>
    ${r.length ? `<div class="meter" role="progressbar" aria-valuemin="0" aria-valuemax="${r.length}" aria-valuenow="${claimed}"><span style="width:${(claimed / r.length) * 100}%"></span></div>` : ''}
    <ol class="steps">
      <li>${done(!startingPin)}<div><b>Before class</b>
        <p>Open the site 2–3 minutes early: the free server sleeps and takes up to a minute to wake. ${startingPin ? '<b class="red">You are still using your starting PIN:</b> <a href="#/profile">change it</a> (6 digits is best).' : 'Your owner PIN has been changed.'} Delete any test seasons that never started in <a href="#/admin/seasons">All seasons</a>.</p></div></li>
      <li>${done(r.length > 0)}<div><b>Sign each student</b>
        <p>Use the <b>Sign an artist</b> form below. Pick usernames that aren't full names, like <span class="mono">jsmith27</span> or a stage name. Artist name and role are optional; students can change them later.</p></div></li>
      <li>${done(waiting === 0 && r.length > 0)}<div><b>Hand out sign-up codes</b>
        <p>Click <b>Print sign-up slips</b> on the roster below. There's one cut-out slip per student, with the site, their username and their one-time code. Or read each code from the PIN column.</p></div></li>
      <li>${done(waiting === 0 && r.length > 0)}<div><b>Students sign in</b>
        <p>They go to <b class="mono">${esc(location.host)}</b>, type their <b>username</b>, then their <b>sign-up code</b>, then pick a <b>4–6 digit PIN</b> and type it again. "Unclaimed" disappears from the roster once they're in.${waiting && r.length ? ` <b>${plural(waiting, 'student')} still to go.</b>` : ''}</p></div></li>
      <li>${done(g.status !== 'setup')}<div><b>Start the season</b>
        <p>When everyone's in, go to <a href="#/admin/season">Season settings</a> and click <b>Start the season</b>. That pays each artist the ${money(g.starting_balance)} advance. Students signed later get it straight away.</p></div></li>
      <li>${done(false)}<div><b>Before they leave</b>
        <p>On shared computers, students should click <b>Sign out</b>, because sign-ins last 30 days. After sign-up, download a first backup in <a href="#/admin/backups">Backups &amp; offload</a>.</p></div></li>
    </ol>
    <div class="trouble"><b>${icon('shield')}If something goes wrong</b>
      <ul>
        <li><b>"That sign-up code isn't right":</b> compare it with the code on the roster. Codes never use 0, O, 1, I or L, so there's nothing to mix up. Case, spaces and dashes don't matter.</li>
        <li><b>"Too many wrong tries":</b> 5 wrong PINs or codes lock that username for 5 minutes. Wait, then try again.</li>
        <li><b>Lost slip:</b> the code is in the PIN column below.</li>
        <li><b>Forgot their PIN, or someone else got into their account:</b> click <b>Reset PIN</b>. It signs them out everywhere and gives a new code.</li>
        <li><b>Wrong season:</b> click <b>Edit</b> and change the Season (only before they have open deals).</li>
      </ul></div>
  </details>`;
}

/** Owners: printable PDF backups of every season, and offloading a finished season. */
function backupsView() {
  const live = liveGames();
  const gone = S.games.filter((x) => x.status === 'offloaded');
  const when = (ts) => (ts ? dateStr(ts) : '<span class="dim">Never</span>');
  const fresh = (x) => x.backed_up_at && x.backed_up_at >= (x.archived_at || 0);
  return `<div class="card"><div class="card-head"><h3>${icon('download')}Back up class data</h3><span class="more">${plural(live.length, 'season')}</span></div>
      <p class="muted" style="margin-top:-4px">Download a PDF of the class records: every artist's balance and full statement, every contract, the Showcase links and the rate sheet in effect. It opens and prints on any computer, so you still have the records if the website is ever down. Keep a copy after every grading period.</p>
      <label class="check" style="margin:8px 0 12px"><input type="checkbox" id="backup-pins" /> Include student PINs <span class="dim">(store that copy securely)</span></label>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px"><button class="btn primary" data-act="backup" data-fmt="pdf" ${live.length ? '' : 'disabled'}>${icon('download')}All seasons (PDF)</button></div>
      ${live.length ? `<div class="table-wrap"><table class="t"><thead><tr><th>Season</th><th>Phase</th><th class="r">Artists</th><th>Last backup</th><th class="r">Download</th></tr></thead><tbody>
      ${live.map((x) => `<tr><td><b>${esc(x.name)}</b></td><td><span class="status s-${phaseClass[x.status]}">${phaseLabel[x.status]}</span></td><td class="r">${x.players ?? 0}</td><td class="nowrap">${when(x.backed_up_at)}</td>
        <td class="r nowrap"><button class="btn sm" data-act="backup" data-fmt="pdf" data-id="${x.id}">PDF</button> <button class="btn sm" data-act="backup" data-fmt="zip" data-id="${x.id}">ZIP</button></td></tr>`).join('')}
      </tbody></table></div>` : empty('download', 'No seasons to back up')}
      <p class="dim" style="font-size:12.5px;margin-top:10px">The ZIP has the same records as spreadsheet-ready CSV files plus raw JSON, and always includes PINs.</p></div>
    <div class="card"><div class="card-head" style="background:var(--redd)"><h3>${icon('trash')}Offload a finished season</h3></div>
      <p class="muted" style="margin-top:-4px">Clears a finished season off the server so next year starts fresh: its artists, money, contracts, lobby and Showcase are deleted, and their usernames free up. The season stays in All seasons as a one-line record.</p>
      <ol class="muted" style="margin:6px 0 12px 18px;line-height:1.7"><li>Archive the season (Season settings).</li><li>Download its backup above (PDF, and the ZIP if you want spreadsheets).</li><li>Offload it here. This can't be undone.</li></ol>
      ${live.length ? `<div class="table-wrap"><table class="t"><thead><tr><th>Season</th><th>Phase</th><th>Ready?</th><th class="r"></th></tr></thead><tbody>
      ${live.map((x) => {
    const ready = x.status === 'archived' && fresh(x);
    const why = x.status !== 'archived' ? 'Archive it first' : fresh(x) ? `Backed up ${dateStr(x.backed_up_at)}` : 'Download a backup first';
    return `<tr><td><b>${esc(x.name)}</b></td><td><span class="status s-${phaseClass[x.status]}">${phaseLabel[x.status]}</span></td><td class="${ready ? '' : 'dim'}">${why}</td>
        <td class="r"><button class="btn sm danger" data-act="offload" data-id="${x.id}" ${ready ? '' : 'disabled'}>Offload…</button></td></tr>`;
  }).join('')}</tbody></table></div>` : '<p class="muted">No seasons yet.</p>'}</div>
    ${gone.length ? `<div class="card"><div class="card-head"><h3>${icon('lock')}Offloaded seasons</h3><span class="more">${plural(gone.length, 'season')}</span></div>
      <p class="muted" style="margin-top:-4px">Their records live in the backup files you downloaded.</p>
      <div class="table-wrap"><table class="t"><thead><tr><th>Season</th><th>Ran</th><th class="r">Artists</th><th class="r">Deals</th><th class="r">Tracks</th><th>Offloaded</th><th class="r"></th></tr></thead><tbody>
      ${gone.map((x) => `<tr><td><b>${esc(x.name)}</b></td><td class="nowrap dim">${x.summary?.startedAt ? `${new Date(x.summary.startedAt).toLocaleDateString()} – ${x.summary.endedAt ? new Date(x.summary.endedAt).toLocaleDateString() : ''}` : '—'}</td>
        <td class="r">${x.summary?.artists ?? 0}</td><td class="r">${x.summary?.deals ?? 0}${x.summary?.dealValue ? ` <span class="dim">(${money(x.summary.dealValue)})</span>` : ''}</td><td class="r">${x.summary?.tracks ?? 0}</td>
        <td class="nowrap">${new Date(x.offloaded_at).toLocaleDateString()}${x.summary?.offloadedBy ? ` <span class="dim">by ${esc(x.summary.offloadedBy)}</span>` : ''}</td>
        <td class="r"><button class="btn sm" data-act="remove-season" data-id="${x.id}">Remove from list</button></td></tr>`).join('')}
      </tbody></table></div></div>` : ''}`;
}

function seasonForm(g, form) {
  return `<form data-form="${form}">
    <label class="field"><span>Season name</span><input name="name" maxlength="60" required value="${esc(g?.name || '')}" placeholder="Cardinal Records: Season 1" /></label>
    <div class="row">
      <label class="field"><span>Length (days)</span><input name="durationDays" type="number" min="1" max="365" required value="${g?.duration_days ?? 90}" /><small>Up to 365 days.</small></label>
      <label class="field"><span>Signing advance ($)</span><input name="startingBalance" type="number" min="0" step="1" required value="${g?.starting_balance ?? 1000}" /><small>The rate sheet's advance. Each artist gets it on Day 1.</small></label>
    </div>
    <div class="row">
      <label class="field"><span>Label cut (%)</span><input name="labelCutPct" type="number" min="0" max="50" required value="${g?.label_cut_pct ?? 0}" /><small>Optional. The rate sheet has none.</small></label>
      <label class="field"><span>Max artists</span><input name="maxPlayers" type="number" min="1" max="30" required value="${g?.max_players ?? 30}" /><small>Up to 30.</small></label>
    </div>
    <button class="btn primary">${form === 'settings' ? 'Save settings' : 'Create season'}</button></form>`;
}
const newSeasonForm = () => `<div class="card"><div class="card-head"><h3>${icon('plus')}Found a new label season</h3></div>
  <p class="muted" style="margin-top:-6px">Each season is its own game with its own roster (up to 30 artists), money, rate sheet and Showcase. You can run as many seasons as you like, side by side.</p>${seasonForm(null, 'new-season')}</div>`;

// ============================================================ modals
function hireModal({ jobId, sellerId, request = false }) {
  const m = me();
  const sellers = activeRoster().filter((p) => p.id !== m.id);
  if (!sellers.length) { toast('There are no other artists to hire yet', 'err'); return; }
  const jobs = S.state.rates.jobs.filter((j) => j.active);
  const job = jobs.find((j) => j.id === jobId) || jobs[0];
  modal(`${request ? modalHead('Post a job request', "Say what you need. Labelmates raise a hand; you pick one. Nothing is paid until you pick someone and the Record Owners approve.") : modalHead('Hire a labelmate', 'Prices come from the rate sheet. A teacher approves the deal before any work starts.')}
    <form data-form="${request ? 'request' : 'hire'}" id="hire-form">
      <label class="field"><span>Job</span><select name="jobId" required data-change="hire-calc">${jobs.map((j) => `<option value="${esc(j.id)}" ${j.id === job.id ? 'selected' : ''}>${esc(j.name)} · ${money(j.unitRate)} ${unitLabel(j)}${j.projectRate ? ` · ${money(j.projectRate)} project` : ''}</option>`).join('')}</select></label>
      ${request ? '' : `<label class="field"><span>Artist</span><select name="sellerId" required>${sellers.map((p) => `<option value="${p.id}" ${p.id === sellerId ? 'selected' : ''}>${esc(p.displayName)}${p.roleTitle ? ` (${esc(p.roleTitle)})` : ''}</option>`).join('')}</select></label>`}
      <div class="field"><span>Pay by</span><div class="row pricing">
        <label class="check"><input type="radio" name="pricing" value="unit" checked data-change="hire-calc" /> <span id="hire-unit-label">The ${job.unit === 'item' ? 'item' : 'hour / class'}</span></label>
        <label class="check"><input type="radio" name="pricing" value="project" data-change="hire-calc" /> The project rate</label></div></div>
      <div class="row">
        <label class="field" id="hire-qty"><span id="hire-qty-label">${job.unit === 'item' ? 'Items' : 'Hours / class blocks'}</span><input name="quantity" type="number" min="1" max="100" step="1" value="1" required data-input-calc="1" /></label>
        <label class="field"><span>Due in (school days)</span><input name="dueDays" type="number" min="1" max="100" value="5" /><small>Counted from approval. Weekends don't count.</small></label>
      </div>
      ${request ? '' : `<label class="field"><span>What it's for (optional)</span><input name="title" maxlength="100" placeholder="${esc(job.name)} for my single" /></label>`}
      <label class="field"><span>Details</span><textarea name="${request ? 'details' : 'terms'}" maxlength="${request ? 500 : 2000}" placeholder="What exactly needs doing? Files to deliver, credit you'll give…"></textarea></label>
      <div class="callout">${icon('lock')}<span>Total: <b id="hire-total" class="mono">${money(job.unitRate)}</b>. You have <b>${money(m.stats.balance)}</b>. ${request ? "Nothing is held yet. When you pick someone, the total goes into <b>escrow</b> (so you'll need the cash then) and the deal goes to the Record Owners." : 'The total is held in <b>escrow</b> right away and paid out when you confirm delivery. If the deal falls through, you get it all back.'}</span></div>
      <div class="modal-foot"><button type="button" class="btn ghost" data-act="close-modal">Cancel</button><button class="btn primary">${icon('send')}${request ? 'Post request' : 'Send offer'}</button></div>
    </form>`);
}

/** Recompute the hire total as the job, pricing or quantity changes. */
function hireCalc() {
  const f = $('#hire-form');
  if (!f) return;
  const job = S.state.rates.jobs.find((j) => j.id === f.jobId.value);
  const project = f.querySelector('input[name=pricing]:checked')?.value === 'project';
  const projectRadio = f.querySelector('input[name=pricing][value=project]');
  projectRadio.disabled = !job.projectRate;
  if (!job.projectRate && project) f.querySelector('input[name=pricing][value=unit]').checked = true;
  const useProject = project && !!job.projectRate;
  $('#hire-unit-label').textContent = `The ${job.unit === 'item' ? 'item' : 'hour / class'} (${money(job.unitRate)} each)`;
  $('#hire-qty-label').textContent = job.unit === 'item' ? 'Items' : 'Hours / class blocks';
  $('#hire-qty').hidden = useProject;
  f.quantity.required = !useProject;
  const qty = Math.max(1, Math.floor(Number(f.quantity.value) || 1));
  $('#hire-total').textContent = money(useProject ? job.projectRate : job.unitRate * qty);
}

function contractActionModal(c, a) {
  const cfg = {
    accept: ['Sign this contract?', `You agree to deliver "${esc(c.title)}" for ${money(c.amount)}. It goes to the label for approval next.`, 'Sign contract', 'primary'],
    decline: ['Decline this offer?', `${esc(nameOf(c.buyerId))} gets their ${money(c.escrow)} back.`, 'Decline', 'danger'],
    withdraw: ['Withdraw your offer?', `Your ${money(c.escrow)} comes back to you.`, 'Withdraw', 'danger'],
    approve: ['Approve this deal?', `${esc(nameOf(c.buyerId))} hires ${esc(nameOf(c.sellerId))} for ${money(c.amount)}. It will be announced in the lobby.`, 'Approve deal', 'green'],
    reject: ['Reject this deal?', `The ${money(c.escrow)} in escrow goes back to ${esc(nameOf(c.buyerId))}.`, 'Reject', 'danger'],
    deliver: ['Mark as delivered?', `Let ${esc(nameOf(c.buyerId))} know the work is done. Add a note with links or details.`, 'Mark delivered', 'primary'],
    revise: ['Request changes', `Send the work back to ${esc(nameOf(c.sellerId))} with notes.`, 'Send back', 'primary'],
    confirm: ['Confirm delivery & pay', `This releases ${money(c.escrow)} from escrow to ${esc(nameOf(c.sellerId))} (minus the ${game().label_cut_pct}% label cut). This can't be undone.`, 'Confirm & pay', 'green'],
    complete: ['Force pay out?', `Release ${money(c.escrow)} to ${esc(nameOf(c.sellerId))} now, as if the client confirmed.`, 'Pay out', 'primary'],
    cancel: ['Void this contract?', `Any escrow (${money(c.escrow)}) is returned to ${esc(nameOf(c.buyerId))}.`, 'Void contract', 'danger'],
    late_fee: ['Charge the late fee?', `${esc(nameOf(c.sellerId))} is charged the rate sheet's ${money(S.state.rates.fines.find((f) => f.id === 'late-incomplete')?.amount)} late / incomplete fee. ${esc(nameOf(c.buyerId))} is not charged, and the deal carries on.`, 'Charge late fee', 'danger'],
    undone: ['Mark the work not done?', `${esc(nameOf(c.sellerId))} is charged the ${money(S.state.rates.fines.find((f) => f.id === 'undone')?.amount)} undone fine, ${esc(nameOf(c.buyerId))} gets their ${money(c.escrow)} back, and the contract is cancelled.`, 'Fine & refund', 'danger'],
  }[a];
  const [title, sub, btn, kind] = cfg;
  modal(`${modalHead(title, sub)}
    <form data-form="contract-action"><input type="hidden" name="id" value="${c.id}" /><input type="hidden" name="action" value="${a}" />
      ${a === 'confirm' ? `<div class="field"><span>Rate the work</span><div class="stars" id="stars">${[1, 2, 3, 4, 5].map((n) => `<label class="${n <= 5 ? 'on' : ''}"><input type="radio" name="rating" value="${n}" ${n === 5 ? 'checked' : ''} data-change="stars" />${icon('star')}</label>`).join('')}</div></div>` : ''}
      <label class="field"><span>Note ${['revise', 'reject'].includes(a) ? '' : '(optional)'}</span><textarea name="note" maxlength="1000" ${['revise'].includes(a) ? 'required' : ''} placeholder="${a === 'deliver' ? 'Link to the files, what you delivered…' : a === 'reject' ? 'Why is the label rejecting this?' : 'Anything to add?'}"></textarea></label>
      <div class="modal-foot"><button type="button" class="btn ghost" data-act="close-modal">Cancel</button><button class="btn ${kind}">${btn}</button></div>
    </form>`);
}

function uploadModal() {
  const done = S.state.contracts.filter((c) => c.status === 'completed' && c.buyerId === S.user.id);
  const credits = done.map((c) => `${nameOf(c.sellerId)}: ${c.title}`).join('\n');
  modal(`${modalHead('Share to the Showcase', 'Link the music you made this season so the whole label can listen.')}
    <form data-form="upload">
      <label class="field"><span>Link to your track</span><input type="url" name="url" maxlength="500" required placeholder="https://open.spotify.com/track/…" inputmode="url" autocomplete="off" /><small>Spotify, SoundCloud, YouTube, Apple Music, Bandcamp or any other public link.</small></label>
      <label class="field"><span>Track title</span><input name="title" maxlength="100" required /></label>
      <label class="field"><span>Genre</span><input name="genre" maxlength="40" placeholder="Hip-hop, R&B, Pop…" /></label>
      <label class="field"><span>Credits</span><textarea name="credits" maxlength="1000" placeholder="Who worked on it?">${esc(credits)}</textarea><small>Pre-filled from the contracts you paid for this season.</small></label>
      <label class="field"><span>About the track</span><textarea name="description" maxlength="1000"></textarea></label>
      <div class="modal-foot"><button type="button" class="btn ghost" data-act="close-modal">Cancel</button><button class="btn primary">${icon('upload')}Share</button></div>
    </form>`);
}

function trackInfoModal(t) {
  const p = person(t.userId);
  const mine = t.userId === S.user.id || isOwner();
  modal(`${modalHead(esc(t.title), `${esc(p?.displayName)}${t.genre ? ` · ${esc(t.genre)}` : ''}`)}
    ${t.description ? `<p style="white-space:pre-line">${esc(t.description)}</p>` : ''}
    <div class="field"><span>Credits</span><p style="white-space:pre-line" class="${t.credits ? '' : 'muted'}">${esc(t.credits) || 'No credits listed.'}</p></div>
    <p class="dim" style="font-size:12.5px">${plural(t.plays, 'listen')} · ${plural(t.likes, 'like')} · shared ${ago(t.createdAt)}</p>
    <div class="modal-foot">${mine ? `<button class="btn danger" data-act="delete-track" data-id="${t.id}">${icon('trash')}Delete</button>` : ''}<a class="btn primary" ${listenAttrs(t)}>${icon('external')}Listen on ${esc(platformOf(t.url))}</a></div>`);
}

function editPlayerModal(p) {
  modal(`${modalHead(`Edit ${esc(p.displayName)}`, 'Record Owners set usernames. Changing it changes how they sign in.')}
    <form data-form="edit-player"><input type="hidden" name="id" value="${p.id}" />
      <label class="field"><span>Username</span><input name="username" required minlength="3" maxlength="24" pattern="[A-Za-z0-9_.\\-]{3,24}" value="${esc(p.username)}" /></label>
      <label class="field"><span>Artist name</span><input name="displayName" maxlength="40" required value="${esc(p.displayName)}" /></label>
      <label class="field"><span>Role</span><input name="roleTitle" maxlength="40" value="${esc(p.roleTitle)}" /></label>
      <label class="field"><span>Season</span><select name="gameId">${liveGames().filter((x) => x.status !== 'archived' || x.id === p.gameId).map((x) => `<option value="${x.id}" ${x.id === p.gameId ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select>
        <small>Moving an artist keeps their money and deals in this season's records. In the new season they start fresh. Finish or void their open deals first.</small></label>
      <div class="modal-foot"><button type="button" class="btn ghost" data-act="close-modal">Cancel</button><button class="btn primary">Save</button></div>
    </form>`);
}

function confirmModal(title, text, btn, kind, onOk) {
  modal(`${modalHead(title, text)}<div class="modal-foot"><button class="btn ghost" data-act="close-modal">Cancel</button><button class="btn ${kind}" data-act="confirm-ok">${btn}</button></div>`);
  S._confirm = onOk;
}

// ============================================================ music links
async function shareTrack(d) {
  const ok = await act(() => api('POST', `/api/games/${S.gameId}/tracks`, d));
  if (!ok) return;
  closeModal();
  toast('Your track is live in the Showcase!', 'gold', 'music');
  confetti();
  if (!guideOpen()) return;
  S.ui.guideStep = null;
  openGuideModal();
}

// Count a listen when someone opens a track's link (the link itself opens in a new tab).
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[data-listen]');
  if (!a) return;
  const t = S.state?.tracks.find((x) => x.id === Number(a.dataset.listen));
  if (!t || t.userId === S.user?.id) return;
  api('POST', `/api/tracks/${t.id}/play`).then(() => { t.plays += 1; if (!modalOpen()) render(); }).catch(() => {});
});

// ============================================================ routing & render
function currentRoute() {
  const parts = (location.hash.replace(/^#\/?/, '') || 'hq').split('/');
  return [parts[0], parts[1]];
}

function viewFor() {
  const [r, id] = currentRoute();
  if (!S.state) return isOwner() ? adminView(r === 'admin' ? id : 'new') : empty('lock', "You're not on a label yet", 'Ask your Record Owner to sign you.');
  if (!isOwner() && !me()) return empty('lock', 'Account not found on this roster');
  switch (r) {
    case 'hq': return hqView();
    case 'lobby': return lobbyView();
    case 'rates':
    case 'market': return ratesView();
    case 'contracts': return contractsView();
    case 'jobs': return jobsView();
    case 'challenges': return challengesView();
    case 'studio': return studioView();
    case 'calendar': return calendarView();
    case 'messages': return messagesView(id);
    case 'contract': return contractDetailView(id);
    case 'roster': return rosterView();
    case 'artist': return artistView(id);
    case 'charts': return chartsView();
    case 'showcase': return showcaseView();
    case 'guide': return guideView();
    case 'profile': return profileView();
    case 'data': return dataView();
    case 'admin':
    case 'console': return isOwner() ? adminView(id) : hqView();
    default: return hqView();
  }
}

function render() {
  const app = $('#app');
  if (!S.user) {
    app.innerHTML = loginView();
    const u = $('input[name=username]');
    if (u) u.focus();
    return;
  }
  const focusedKey = document.activeElement?.dataset?.input;
  const caret = document.activeElement?.selectionStart;
  app.innerHTML = shellView(viewFor());
  if (focusedKey) {
    const el = $(`[data-input="${focusedKey}"]`);
    if (el) { el.focus(); try { el.setSelectionRange(caret, caret); } catch {} }
  }
  afterRender();
}

async function start() {
  try { await loadMe(); } catch { S.user = null; render(); return; }
  await refresh();
}

// ============================================================ events
const ACTIONS = {
  nav: (el) => { location.hash = el.dataset.to; },
  'modal-bg': (el, e) => { if (e.target === el) closeModal(); },
  'close-modal': closeModal,
  privacy: privacyModal,
  'confirm-ok': async () => { const fn = S._confirm; closeModal(); if (fn) await fn(); },
  'login-back': () => { S.login = freshLogin(); render(); },
  'pin-key': (el) => pinKey(el.dataset.k),
  logout: async () => { await api('POST', '/api/logout').catch(() => {}); S.user = null; S.state = null; S.login = freshLogin(); render(); },
  'contract-tab': (el) => { S.ui.contractTab = el.dataset.tab; render(); },
  'chart-tab': (el) => { S.ui.chartTab = el.dataset.tab; render(); },
  'console-tab': (el) => { location.hash = `#/admin/${el.dataset.tab}`; },
  'admin-menu': () => { S.ui.adminOpen = !S.ui.adminOpen; render(); },
  'admin-go': () => { S.ui.adminOpen = false; },
  'open-season': async (el) => {
    S.gameId = Number(el.dataset.id);
    store.set('cr.game', S.gameId);
    await refresh();
    if (el.dataset.tab) location.hash = `#/admin/${el.dataset.tab}`;
  },
  backup: (el) => {
    const pins = $('#backup-pins')?.checked ? 1 : 0;
    const tz = encodeURIComponent(Intl.DateTimeFormat().resolvedOptions().timeZone || '');
    const url = el.dataset.fmt === 'zip' ? `/api/games/${el.dataset.id}/export.zip`
      : el.dataset.id ? `/api/games/${el.dataset.id}/backup.pdf?pins=${pins}&tz=${tz}` : `/api/backup.pdf?pins=${pins}&tz=${tz}`;
    const a = document.createElement('a');
    a.href = url;
    a.download = '';
    document.body.appendChild(a);
    a.click();
    a.remove();
    toast('Preparing your backup. It will download in a moment.', 'ok', 'download');
    // Pick up the new "last backup" time once the server has built the file.
    setTimeout(async () => { try { await loadMe(); if (!modalOpen()) render(); } catch {} }, 4000);
  },
  offload: (el) => {
    const x = S.games.find((g) => g.id === Number(el.dataset.id));
    if (!x) return;
    modal(`${modalHead(`Offload ${esc(x.name)}?`, `This permanently deletes the season's ${plural(x.players ?? 0, 'artist')}, their money, contracts, lobby and Showcase from the server. Their usernames free up for next season. Make sure you've saved the backup file somewhere safe. This can't be undone.`)}
      <form data-form="offload"><input type="hidden" name="id" value="${x.id}" />
        <label class="field"><span>Type the season's name to confirm</span><input name="confirm" required autocomplete="off" placeholder="${esc(x.name)}" /></label>
        <div class="modal-foot"><button type="button" class="btn ghost" data-act="close-modal">Cancel</button><button class="btn danger">${icon('trash')}Offload season</button></div></form>`);
  },
  // 9. grading report: whole class, or one student
  report: (el) => {
    const tz = encodeURIComponent(Intl.DateTimeFormat().resolvedOptions().timeZone || '');
    const a = document.createElement('a');
    a.href = `/api/games/${S.gameId}/report.pdf?tz=${tz}${el.dataset.id ? `&player=${el.dataset.id}` : ''}`;
    a.download = ''; document.body.appendChild(a); a.click(); a.remove();
    toast('Building the grading report. It will download in a moment.', 'ok', 'download');
  },
  // 12. undo a payment or fine
  undo: (el) => {
    const l = S.state.ledger.find((x) => x.id === Number(el.dataset.id));
    if (!l) return;
    const go = () => act(() => api('POST', `/api/ledger/${l.id}/reverse`), `Undone: ${l.amount < 0 ? 'fine' : 'payment'} of ${money(Math.abs(l.amount))} for ${nameOf(l.userId)}`);
    if (el.dataset.quick) return go();
    confirmModal('Undo this?', `${esc(nameOf(l.userId))}: ${esc(l.memo)} (${l.amount < 0 ? '−' : '+'}${money(Math.abs(l.amount))}). An opposite entry is added so the record shows both.`, 'Undo', 'primary', go);
  },
  // 10. class mode: one tap charges or pays from the rate sheet
  'class-tap': (el) => {
    const r = S.state.rates;
    const it = r.fines.find((f) => f.id === el.dataset.item) || r.payouts.find((p) => p.id === el.dataset.item);
    const body = { itemId: it.id, userIds: [Number(el.dataset.id)], quantity: 1 };
    if (it.type === 'min') body.amount = it.amount;
    el.disabled = true;
    return act(() => api('POST', `/api/games/${S.gameId}/charges`, body), `${nameOf(Number(el.dataset.id))}: ${it.name}`);
  },
  // 13. paste a class list
  'paste-roster': () => pasteRosterModal(),
  // 2. job board
  'request-new': () => hireModal({ request: true }),
  'label-job-new': () => labelJobModal(),
  'band-new': () => bandModal(),
  'msg-new': () => msgNewModal(),
  'msg-filter': (el) => { S.ui.msgFilter = el.dataset.f; render(); },
  'deal-ask': (el) => dealAskModal(el.dataset.id),
  'msg-pick-band': (el) => {
    const b = bands().find((x) => x.id === Number(el.dataset.id)); if (!b) return;
    const on = !el.classList.contains('on'); el.classList.toggle('on', on);
    for (const x of document.querySelectorAll('#msg-pick input[name=u]')) if (b.members.includes(Number(x.value))) x.checked = on;
  },
  'msg-delete': (el) => confirmModal('Delete this message?', 'It disappears for everyone in the conversation. This can\'t be undone.', 'Delete', 'danger', async () => {
    await act(() => api('DELETE', `/api/messages/${el.dataset.id}`), 'Message deleted');
    refreshAskModal();
  }),
  'band-edit': (el) => bandModal(bands().find((b) => b.id === Number(el.dataset.id))),
  'band-delete': (el) => {
    const b = bands().find((x) => x.id === Number(el.dataset.id));
    confirmModal(`Delete the band "${esc(b.name)}"?`, 'Only the group goes. The artists, their deals and their music stay.', 'Delete band', 'danger',
      () => act(() => api('DELETE', `/api/bands/${b.id}`), 'Band deleted').then(() => { if (Number(S.ui.bandFilter) === b.id) { S.ui.bandFilter = ''; render(); } }));
  },
  'band-filter': (el, e) => {
    e?.preventDefault?.();
    const id = el.dataset.id;
    S.ui.bandFilter = el.dataset.toggle && String(S.ui.bandFilter) === id ? '' : id;
    if (!location.hash.startsWith('#/roster')) location.hash = '#/roster'; else render();
  },
  remind: (el) => act(async () => {
    const r = await api('POST', `/api/games/${S.gameId}/reminders`, { contractIds: el.dataset.ids.split(',').map(Number) });
    if (!r.sent.length) throw new Error(r.skipped[0]?.why || 'Nothing to send');
    return r;
  }, 'Reminder sent'),
  'remind-all': (el) => {
    const ids = el.dataset.ids.split(',').map(Number);
    modal(`${modalHead(`Remind ${plural(ids.length, 'artist')}?`, 'Each artist gets a reminder about their deal: finish the work, sign the offer, or confirm & pay. They see it on every page until they tap Got it. Deals reminded in the last hour are skipped.')}
      <form data-form="remind-all"><input type="hidden" name="ids" value="${ids.join(',')}" />
        <label class="field"><span>Add a note (optional)</span><input name="note" maxlength="300" placeholder="Please finish by Friday so we can close out the season." /></label>
        <div class="modal-foot"><button type="button" class="btn ghost" data-act="close-modal">Cancel</button><button class="btn primary">${icon('bell')}Send reminders</button></div></form>`);
  },
  'remind-seen': (el) => act(() => api('POST', `/api/reminders/${el.dataset.id}/seen`)),
  'remind-hide': () => { store.set(hideKey(), todayKey()); render(); },
  'rate-item-new': (el) => rateItemModal(el.dataset.section || 'payouts', null, el.dataset.then || ''),
  'rate-item-edit': (el) => rateItemModal(el.dataset.section, S.state.rates[el.dataset.section].find((x) => x.id === el.dataset.id)),
  'rate-item-remove': (el) => {
    const x = S.state.rates[el.dataset.section].find((y) => y.id === el.dataset.id);
    confirmModal(`Remove "${esc(x.name)}" from the rate sheet?`, 'It can\'t be used for new deals, label jobs or charges. Ones already made keep their name and amount.', 'Remove', 'danger',
      () => act(() => api('DELETE', `/api/games/${S.gameId}/rates/items/${encodeURIComponent(x.id)}?section=${el.dataset.section}`), 'Removed from the rate sheet'));
  },
  'label-pick': (el) => act(() => api('POST', `/api/requests/${el.dataset.id}/pick`, { userId: Number(el.dataset.user) }), `${nameOf(Number(el.dataset.user))} picked`),
  'label-unpick': (el) => act(() => api('POST', `/api/requests/${el.dataset.id}/unpick`, { userId: Number(el.dataset.user) }), 'Removed. The spot is open again.'),
  'label-pay': (el) => {
    const q = S.state.requests.find((x) => x.id === Number(el.dataset.id));
    confirmModal(`Pay ${esc(nameOf(Number(el.dataset.user)))} ${money(q.amount)}?`, `For ${esc(payoutName(q))}${q.whenText ? ` (${esc(q.whenText)})` : ''}. It's announced in the lobby and can be undone in Treasury.`, `Pay ${money(q.amount)}`, 'primary',
      () => act(() => api('POST', `/api/requests/${q.id}/pay`, { userId: Number(el.dataset.user) }), 'Paid'));
  },
  'studio-decide': (el) => {
    const b = S.state.bookings.find((x) => x.id === Number(el.dataset.id));
    const a = el.dataset.a;
    const clash = a === 'approve' ? overlaps(b) : [];
    const title = { approve: 'Approve this session?', decline: 'Decline this request?', cancel: 'Cancel this session?' }[a];
    modal(`${modalHead(title, `${esc(nameOf(b.userId))} · ${sessionText(b)} · ${esc(b.purpose)}`)}
      ${clash.length ? `<div class="note">${icon('flag')}Overlaps ${clash.map((x) => esc(nameOf(x.userId))).join(', ')}, already approved for that time.</div>` : ''}
      <form data-form="studio-decide"><input type="hidden" name="id" value="${b.id}" /><input type="hidden" name="action" value="${a}" />
        <label class="field"><span>Note to ${esc(nameOf(b.userId).split(' ')[0])} (optional)</span><input name="note" maxlength="300" placeholder="${a === 'approve' ? 'Bring your session files' : 'The studio is booked then. Try Thursday?'}" /></label>
        <div class="modal-foot"><button type="button" class="btn ghost" data-act="close-modal">Back</button><button class="btn ${a === 'approve' ? 'primary' : 'danger'}">${{ approve: 'Approve', decline: 'Decline', cancel: 'Cancel session' }[a]}</button></div></form>`);
  },
  'cal-view': (el) => { S.ui.calView = el.dataset.v; render(); },
  'cal-step': (el) => { const d = Number(el.dataset.d); S.ui[el.dataset.k] = d === 0 ? 0 : (S.ui[el.dataset.k] || 0) + d; if (d === 0) S.ui.calDay = null; render(); },
  'cal-day': (el) => { S.ui.calDay = el.dataset.day; render(); },
  'cal-filter': (el) => { const h = calHidden(); h.has(el.dataset.k) ? h.delete(el.dataset.k) : h.add(el.dataset.k); render(); },
  'cal-new': (el) => calEventModal(null, el.dataset.day || S.ui.calDay),
  'cal-edit': (el) => calEventModal(S.state.calendar.find((x) => x.id === Number(el.dataset.id))),
  'cal-delete': (el) => {
    const x = S.state.calendar.find((y) => y.id === Number(el.dataset.id));
    confirmModal(`Delete "${esc(x.title)}"?`, x.kind === 'noschool' ? 'It comes off the calendar, and deal due dates count that day again.' : 'It comes off the calendar for everyone.', 'Delete', 'danger',
      () => act(() => api('DELETE', `/api/calendar/${x.id}`), 'Removed from the calendar'));
  },
  // A date the Record Owners added: details, plus Edit / Delete for owners.
  'cal-event': (el) => {
    const x = S.state.calendar.find((y) => y.id === Number(el.dataset.id)); if (!x) return;
    const when = `${calDayLabel(x.day)}${x.endDay !== x.day ? ` to ${calDayLabel(x.endDay)}` : ''}${x.time ? ` at ${hmText(x.time)}` : x.kind === 'noschool' ? '' : ' · all day'}`;
    modal(`${modalHead(esc(x.title))}<p><span class="chip cal-kind t-${x.kind === 'noschool' ? 'noschool' : 'events'}">${CAL_KIND[x.kind]}</span> <b>${when}</b></p>
      ${x.details ? `<div class="terms">${esc(x.details)}</div>` : ''}
      ${x.kind === 'noschool' ? `<div class="note">${icon('clock')}No school: deal due dates skip this day, like a weekend.</div>` : ''}
      <div class="modal-foot">${isOwner() && S.state.game.status !== 'archived' ? `<button class="btn ghost" data-act="cal-delete" data-id="${x.id}">${icon('trash')}Delete</button><button class="btn" data-act="cal-edit" data-id="${x.id}">${icon('edit')}Edit</button>` : ''}<button class="btn primary" data-act="close-modal">Close</button></div>`);
  },
  'cal-week': (el) => { const d = Number(el.dataset.d); S.ui.studioWeek = d === 0 ? 0 : Math.max(CAL_MIN_WEEK, Math.min(CAL_MAX_WEEK, (S.ui.studioWeek || 0) + d)); render(); },
  // Tap a session on the calendar: its details, with the same buttons as the lists.
  'cal-open': (el) => {
    const b = S.state.bookings.find((x) => x.id === Number(el.dataset.id));
    if (b) modal(`${modalHead('Studio session')}<div class="bookings">${bookingRow(b, { owner: isOwner() })}</div><div class="modal-foot"><button class="btn ghost" data-act="close-modal">Close</button></div>`, { wide: true });
  },
  // Tap an open time: fill in the request form with that day and time (to the half hour).
  'cal-slot': (el, e) => {
    const f = $('#studio-form'); if (!f) return;
    const hour = Number(el.dataset.h0) + Math.floor(((e.clientY - el.getBoundingClientRect().top) / CAL_HOUR_PX) * 2) / 2;
    const when = new Date(Number(el.dataset.day)); when.setHours(Math.floor(hour), hour % 1 ? 30 : 0, 0, 0);
    if (when.getTime() < Date.now()) return toast('That time has already passed', 'err');
    const pad = (n) => String(n).padStart(2, '0');
    f.day.value = `${when.getFullYear()}-${pad(when.getMonth() + 1)}-${pad(when.getDate())}`;
    f.time.value = `${pad(when.getHours())}:${pad(when.getMinutes())}`;
    f.scrollIntoView({ behavior: 'smooth', block: 'center' });
    f.purpose.focus({ preventScroll: true });
    toast(`${when.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })} at ${timeText(when.getTime())}: now say what you're recording`, 'ok', 'clock');
  },
  'studio-cancel': (el) => confirmModal('Cancel this request?', 'The time goes back to everyone else.', 'Cancel request', 'danger',
    () => act(() => api('POST', `/api/studio/${el.dataset.id}/cancel`), 'Request cancelled')),
  'studio-noshow': (el) => {
    const b = S.state.bookings.find((x) => x.id === Number(el.dataset.id));
    const fee = S.state.rates.fines.find((f) => f.id === 'studio-no-show');
    confirmModal('Mark as a no-show?', `${esc(nameOf(b.userId))} is charged the ${money(fee?.amount || 0)} studio no-show fee from the rate sheet. You can undo it in Treasury.`, 'No-show', 'danger',
      () => act(() => api('POST', `/api/studio/${b.id}/noshow`), 'Marked as a no-show'));
  },
  'challenge-new': () => challengeModal(),
  'challenge-edit': (el) => challengeModal(S.state.challenges.find((c) => c.id === Number(el.dataset.id))),
  'challenge-end': (el) => confirmModal('End this challenge now?', 'Entries close right away, and you can pick the winners.', 'End now', 'primary',
    () => act(() => api('POST', `/api/challenges/${el.dataset.id}/end`), 'Challenge ended. Pick the winners.')),
  'challenge-cancel': (el) => confirmModal('Cancel this challenge?', 'No prizes are paid. Entries are kept in the records.', 'Cancel challenge', 'danger',
    () => act(() => api('POST', `/api/challenges/${el.dataset.id}/cancel`), 'Challenge cancelled')),
  'entry-withdraw': (el) => confirmModal('Withdraw your entry?', 'You can enter again while the challenge is open.', 'Withdraw', 'danger',
    () => act(() => api('DELETE', `/api/challenges/${el.dataset.id}/entry`), 'Entry withdrawn')),
  'challenge-winners': (el) => {
    const c = S.state.challenges.find((x) => x.id === Number(el.dataset.id));
    const opts = c.entries.map((x) => `<option value="${x.userId}">${esc(nameOf(x.userId))}</option>`).join('');
    const places = Math.min(Math.max(1, c.prizes.length), c.entries.length);
    modal(`${modalHead(`Winners: ${esc(c.title)}`, 'Prizes are paid as soon as you confirm, and the lobby hears about it.')}
      <form data-form="challenge-winners"><input type="hidden" name="id" value="${c.id}" />
        ${Array.from({ length: places }, (_, i) => `<label class="field"><span>${MEDAL[i]} ${PLACE[i]} place · ${money(c.prizes[i] || 0)}</span><select name="w${i}" ${i === 0 ? 'required' : ''}>${i === 0 ? '' : '<option value="">(nobody)</option>'}${opts}</select></label>`).join('')}
        <div class="modal-foot"><button type="button" class="btn ghost" data-act="close-modal">Cancel</button><button class="btn primary">${icon('award')}Announce winners</button></div></form>`);
  },
  'request-apply': (el) => modal(`${modalHead('Raise your hand', 'The artist who posted this sees your name and note, and picks who to work with.')}
    <form data-form="request-apply"><input type="hidden" name="id" value="${el.dataset.id}" />
      <label class="field"><span>Note (optional)</span><input name="note" maxlength="280" placeholder="I've done 3 hooks this season, free after school" /></label>
      <div class="modal-foot"><button type="button" class="btn ghost" data-act="close-modal">Cancel</button><button class="btn primary">${icon('check')}Raise my hand</button></div></form>`),
  'request-unapply': (el) => act(() => api('DELETE', `/api/requests/${el.dataset.id}/apply`), 'Hand lowered'),
  'request-hire': (el) => {
    const q = S.state.requests.find((x) => x.id === Number(el.dataset.id));
    const who = nameOf(Number(el.dataset.user));
    confirmModal(`Pick ${esc(who)}?`, `This becomes a deal: ${requestWhat(q)} for ${money(q.amount)}. The money goes into escrow now and the deal goes to the Record Owners for approval.`, `Pick ${esc(who.split(' ')[0])}`, 'primary', async () => {
      const r = await act(() => api('POST', `/api/requests/${q.id}/hire`, { userId: Number(el.dataset.user) }), `Deal sent to the label for approval`);
      if (r?.contractId) location.hash = `#/contract/${r.contractId}`;
    });
  },
  'request-close': (el) => confirmModal('Close this request?', 'Nobody else can raise a hand. You can post a new one any time.', 'Close request', 'danger',
    () => act(() => api('POST', `/api/requests/${el.dataset.id}/close`), 'Request closed')),
  mod: (el) => {
    const a = el.dataset.a; const id = el.dataset.id;
    const msgs = { hide: 'Hidden from students', show: 'Students can see it again', pin: 'Pinned to the top of the lobby', unpin: 'Unpinned' };
    if (a === 'delete') return confirmModal('Delete this post?', 'It disappears from the lobby for everyone, for good. To keep a copy, hide it instead.', 'Delete', 'danger', () => act(() => api('DELETE', `/api/feed/${id}`), 'Post deleted'));
    return act(() => api('POST', `/api/feed/${id}/moderate`, { action: a }), msgs[a]);
  },
  'clear-profile': (el) => {
    const p = S.state.roster.find((x) => x.id === Number(el.dataset.id));
    confirmModal(`Remove ${esc(p.displayName)}'s profile link?`, "It's taken off the Showcase and their artist page. They can add a new one from their Profile.", 'Remove link', 'danger',
      () => act(() => api('PATCH', `/api/players/${p.id}`, { profileUrl: '' }), 'Profile link removed'));
  },
  mute: (el) => {
    const p = S.state.roster.find((x) => x.id === Number(el.dataset.id));
    const on = el.dataset.on === '1';
    return act(() => api('PATCH', `/api/players/${p.id}`, { muted: on }), on ? `${p.displayName} can't post in the lobby now` : `${p.displayName} can post again`);
  },
  'clear-chat': () => confirmModal('Delete all student chat?', `Every chat message students posted in ${esc(game().name)} is deleted for good. Announcements and label activity stay.`, 'Delete all chat', 'danger',
    () => act(() => api('POST', `/api/games/${S.gameId}/lobby/clear-chat`), 'Student chat cleared')),
  'print-slips': () => {
    const list = S.state.roster.filter((p) => !p.claimed && p.active && p.claimCode);
    const w = window.open('', '_blank');
    if (!w) return toast('Allow pop-ups for this site to print the slips', 'err');
    const site = location.origin.replace(/^https?:\/\//, '');
    w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Sign-up slips: ${esc(game().name)}</title>
      <style>body{font:14px/1.4 Arial,sans-serif;margin:24px}.slips{display:grid;grid-template-columns:1fr 1fr;gap:12px}
      .slip{border:1.5px dashed #888;padding:14px 16px;break-inside:avoid}.slip h3{margin:0 0 6px;color:#a8132b;font-size:15px}
      .row{margin:4px 0}.big{font:700 20px/1.2 'Courier New',monospace;letter-spacing:.06em}.dim{color:#555;font-size:12px}
      @media print{.noprint{display:none}body{margin:10mm}}</style></head><body>
      <p class="noprint"><button onclick="print()">Print</button> ${list.length} slips. Cut along the dashed lines.</p>
      <div class="slips">${list.map((p) => `<div class="slip"><h3>Cardinal Records · ${esc(game().name)}</h3>
        <div class="row">Go to <b>${esc(site)}</b></div>
        <div class="row">Username: <span class="big">${esc(p.username)}</span></div>
        <div class="row">Sign-up code: <span class="big">${esc(fmtCode(p.claimCode))}</span></div>
        <div class="dim">${esc(p.displayName)} · Use the code once to pick your own 4 to 6 digit PIN. Don't share it.</div></div>`).join('')}</div>
      </body></html>`);
    w.document.close();
  },
  'delete-season': (el) => {
    const x = S.games.find((g) => g.id === Number(el.dataset.id));
    if (!x) return;
    modal(`${modalHead(`Delete ${esc(x.name)}?`, `This season was never started. Deleting it removes the season and its ${plural(x.players ?? 0, 'signed artist')} for good, and frees their usernames. This can't be undone.`)}
      <form data-form="delete-season"><input type="hidden" name="id" value="${x.id}" />
        <label class="field"><span>Type the season's name to confirm</span><input name="confirm" required autocomplete="off" placeholder="${esc(x.name)}" /></label>
        <div class="modal-foot"><button type="button" class="btn ghost" data-act="close-modal">Cancel</button><button class="btn danger">${icon('trash')}Delete season</button></div></form>`);
  },
  'remove-season': (el) => confirmModal('Remove from the list?', 'The one-line record of this offloaded season goes away. Your backup files are not affected.', 'Remove', 'danger',
    () => act(async () => { await api('DELETE', `/api/games/${el.dataset.id}`); await loadMe(); }, 'Season removed from the list')),
  hire: (el) => hireModal({ jobId: el.dataset.job, sellerId: Number(el.dataset.seller) || null }),
  contract: (el) => contractActionModal(S.state.contracts.find((c) => c.id === Number(el.dataset.id)), el.dataset.a),
  upload: uploadModal,
  like: async (el) => {
    try {
      await api('POST', `/api/tracks/${el.dataset.id}/like`);
      await loadState();
      if (!modalOpen()) render();
    } catch (e) { toast(e.message, 'err'); }
  },
  'track-info': (el) => trackInfoModal(S.state.tracks.find((t) => t.id === Number(el.dataset.id))),
  'delete-track': (el) => confirmModal('Delete this track?', 'It will be removed from the Showcase for everyone.', 'Delete', 'danger', () => {
    return act(() => api('DELETE', `/api/tracks/${el.dataset.id}`), 'Track deleted');
  }),
  'guide-modal': () => { if (!guideOpen()) return toast("The Release Guide isn't open yet", 'err'); S.ui.guideStep = null; openGuideModal(); },
  'guide-toggle': (el) => {
    const open = el.dataset.open === '1';
    confirmModal(open ? 'Open the Release Guide?' : 'Close the Release Guide?',
      open ? 'Students will see it in their menu and can check off the steps. The lobby will announce it.' : 'Students will no longer see it. Their progress is kept.',
      open ? 'Open it' : 'Close it', open ? 'primary' : 'danger', () => act(() => api('POST', `/api/games/${S.gameId}/guide`, { open }), open ? 'Release Guide opened' : 'Release Guide closed'));
  },
  'guide-go': (el) => { S.ui.guideStep = Math.max(0, Number(el.dataset.i)); rerenderGuide(); },
  'guide-next': async () => {
    const step = GUIDE[S.ui.guideStep];
    if (me() && !guideState().done[step.id]) await setGuideDone(step.id, true);
    S.ui.guideStep += 1;
    rerenderGuide();
    $('.guide-main')?.scrollIntoView({ block: 'nearest' });
  },
  'guide-finish': async () => {
    const m = me();
    if (!m) { S.ui.guideStep = 'done'; return rerenderGuide(); }
    const last = GUIDE[GUIDE.length - 1];
    if (!guideState().done[last.id]) await setGuideDone(last.id, true);
    const left = GUIDE.filter((s) => !guideState().done[s.id]);
    if (left.length) {
      toast(`${plural(left.length, 'step')} left. Check them off to finish.`, 'err');
      S.ui.guideStep = GUIDE.indexOf(left[0]);
      return rerenderGuide();
    }
    try {
      const r = await api('PUT', '/api/me/tutorial', { step: last.id, done: true, completed: true });
      m.tutorial = r.tutorial;
    } catch (e) { return toast(e.message, 'err'); }
    S.ui.guideStep = 'done';
    confetti();
    toast('Release Guide complete! +200 XP', 'gold', 'award');
    rerenderGuide();
    loadState().then(() => { if (!modalOpen()) render(); });
  },
  reveal: (el) => { const id = Number(el.dataset.id); S.ui.reveal.has(id) ? S.ui.reveal.delete(id) : S.ui.reveal.add(id); render(); },
  'reveal-all': () => { S.ui.reveal = S.ui.reveal.size ? new Set() : new Set(S.state.roster.map((p) => p.id)); render(); },
  'edit-player': (el) => editPlayerModal(S.state.roster.find((p) => p.id === Number(el.dataset.id))),
  'reset-pin': (el) => {
    const p = S.state.roster.find((x) => x.id === Number(el.dataset.id));
    confirmModal(`Reset ${esc(p.displayName)}'s PIN?`, "Their PIN is cleared and they're signed out. They get a new sign-up code to pick a new PIN.", 'Reset PIN', 'danger', async () => {
      const r = await act(() => api('POST', `/api/players/${p.id}/reset-pin`), 'PIN reset');
      if (r?.claimCode) modal(`${modalHead(`New sign-up code for ${esc(p.displayName)}`, `They sign in as @${esc(p.username)}, type this code, then pick a new PIN.`)}
        <div class="code-big mono">${esc(fmtCode(r.claimCode))}</div>
        <div class="modal-foot"><button class="btn primary" data-act="close-modal">Done</button></div>`);
    });
  },
  'toggle-player': (el) => {
    const p = S.state.roster.find((x) => x.id === Number(el.dataset.id));
    if (!p.active) return act(() => api('PATCH', `/api/players/${p.id}`, { active: true }), `${p.displayName} is back on the roster`);
    confirmModal(`Remove ${esc(p.displayName)}?`, "They are signed out and can't sign in. Their money, deals and history stay in the records, and you can restore them later.", 'Remove', 'danger',
      () => act(() => api('PATCH', `/api/players/${p.id}`, { active: false }), 'Artist removed'));
  },
  uploads: (el) => {
    const open = el.dataset.open === '1';
    confirmModal(open ? 'Open music sharing?' : 'Close music sharing?',
      open ? 'Every artist on this season can share links to their tracks in the Showcase, and the lobby is told.' : 'Artists won\'t be able to share new tracks. Tracks already shared stay up.',
      open ? 'Open music sharing' : 'Close music sharing', open ? 'primary' : 'danger',
      () => act(() => api('POST', `/api/games/${S.gameId}/uploads`, { open }), open ? 'Music sharing is open' : 'Music sharing closed'));
  },
  phase: (el) => {
    const ph = el.dataset.phase;
    const text = {
      active: game().status === 'setup' ? 'The clock starts now and signing advances are paid out.' : 'Deals reopen for the remaining days.',
      showcase: game().status === 'archived' ? 'Artists can listen again. Open music sharing separately if you want it.' : "No new deals can be made. Music sharing stays closed until you open it.",
      archived: 'The season becomes read-only. Data stays downloadable, and you can then back it up and offload it in Admin → Backups & offload.',
    }[ph];
    confirmModal(`Move to ${phaseLabel[ph]}?`, text, 'Confirm', 'primary', () => act(() => api('POST', `/api/games/${S.gameId}/phase`, { phase: ph }), 'Season updated'));
  },
};

/** Charge a fee/fine or pay an income item from the rate sheet. */
async function chargeItem(d, f, verb) {
  const opt = f.itemId.selectedOptions[0];
  const body = { itemId: d.itemId, memo: d.memo, userIds: d.all ? 'all' : new FormData(f).getAll('u').map(Number) };
  if (opt.dataset.type === 'per') body.quantity = Number(d.quantity);
  if (opt.dataset.type === 'min') body.amount = Number(d.amount);
  if (opt.dataset.type === 'percent') body.percent = Number(d.percent);
  const r = await act(() => api('POST', `/api/games/${S.gameId}/charges`, body));
  if (!r) return;
  const total = r.charged.reduce((a, x) => a + x.amount, 0);
  toast(r.charged.length ? `${verb} ${plural(r.charged.length, 'artist')} · ${money(total)} total` : 'Nothing to charge: those artists have no cash', r.charged.length ? 'ok' : 'err');
}

/** Show the extra fields (how many / amount / percent) that the chosen rate-sheet item needs. */
function itemFields(select) {
  const f = select.form;
  const o = select.selectedOptions[0].dataset;
  for (const el of f.querySelectorAll('[data-show]')) el.hidden = el.dataset.show !== o.type;
  const per = f.querySelector('[data-per-label]');
  if (per) per.textContent = o.per;
  if (o.type === 'min') { f.amount.min = o.amount; f.amount.value = o.amount; }
  if (o.type === 'percent') { f.percent.min = o.min; f.percent.max = o.max; f.percent.value = o.min; }
}

const FORMS = {
  lookup: async (d) => {
    try {
      const info = await api('POST', '/api/login/lookup', { username: d.username });
      Object.assign(S.login, { username: d.username, info, step: info.claimed ? 'pin' : 'code', pin: '', code: '', error: '' });
    } catch (e) { S.login.username = d.username; toast(e.message, 'err'); }
    render();
  },
  'claim-code': async (d) => {
    try {
      await api('POST', '/api/claim/check', { username: S.login.info.username, code: d.code });
      Object.assign(S.login, { code: d.code, step: 'claim1', pin: '', error: '' });
    } catch (e) { S.login.error = e.message; }
    render();
  },
  'delete-season': async (d) => {
    const ok = await act(async () => {
      await api('DELETE', `/api/games/${d.id}`, { confirm: d.confirm });
      if (Number(d.id) === S.gameId) S.gameId = null;
      await loadMe();
    }, 'Season deleted');
    if (ok) { closeModal(); location.hash = '#/admin/seasons'; }
  },
  chat: async (d, f) => { if (await act(() => api('POST', `/api/games/${S.gameId}/feed`, { message: d.message }))) f.reset(); },
  hire: async (d) => {
    const body = { ...d, sellerId: Number(d.sellerId), quantity: d.pricing === 'project' ? null : Number(d.quantity), dueDays: d.dueDays ? Number(d.dueDays) : null };
    const ok = await act(() => api('POST', `/api/games/${S.gameId}/contracts`, body), 'Offer sent. Your money is in escrow.');
    if (ok) { closeModal(); S.ui.contractTab = 'open'; location.hash = `#/contract/${ok.id}`; }
  },
  'contract-action': async (d) => {
    const body = { action: d.action, note: d.note || '' };
    if (d.amount) body.amount = Number(d.amount);
    if (d.rating) body.rating = Number(d.rating);
    const msgs = { accept: 'Signed! Sent to the label for approval.', approve: 'Deal approved and announced', confirm: 'Paid! Deal complete.', complete: 'Paid out', deliver: 'Marked delivered' };
    const ok = await act(() => api('POST', `/api/contracts/${d.id}/action`, body), msgs[d.action] || 'Contract updated');
    if (ok) { closeModal(); if (['confirm', 'complete', 'approve'].includes(d.action)) confetti(); }
  },
  upload: (d) => shareTrack(d),
  profile: (d) => act(async () => { await api('PUT', '/api/me', d); await loadMe(); }, 'Profile saved'),
  pin: async (d, f) => { if (await act(async () => { await api('PUT', '/api/me/pin', d); await loadMe(); }, 'PIN updated')) f.reset(); },
  'add-player': async (d, f) => { if (await act(() => api('POST', `/api/games/${S.gameId}/players`, d), `${d.displayName || d.username} signed to the label`)) f.reset(); },
  'edit-player': async (d) => {
    const ok = await act(async () => { await api('PATCH', `/api/players/${d.id}`, { ...d, gameId: Number(d.gameId) }); await loadMe(); }, 'Artist updated');
    if (ok) closeModal();
  },
  grant: async (d, f) => {
    const amount = Number(d.amount);
    const body = { amount, memo: d.memo, userIds: d.all ? 'all' : new FormData(f).getAll('u').map(Number) };
    if (await act(() => api('POST', `/api/games/${S.gameId}/grants`, body), amount > 0 ? `Sent ${money(amount)}` : `Took ${money(-amount)}`)) f.reset();
  },
  charge: (d, f) => chargeItem(d, f, 'Charged'),
  payout: (d, f) => chargeItem(d, f, 'Paid'),
  band: async (d, f) => {
    const body = { name: d.name, note: d.note || '', memberIds: [...f.querySelectorAll('input[name=m]:checked')].map((x) => Number(x.value)) };
    if (!d.id) body.announce = !!d.announce;
    if (await act(() => (d.id ? api('PATCH', `/api/bands/${d.id}`, body) : api('POST', `/api/games/${S.gameId}/bands`, body)), d.id ? 'Band saved' : 'Band created')) closeModal();
  },
  msg: async (d, f) => {
    // Clear the draft first: sending reloads the page, which would put it back in the box.
    const draft = S.ui.drafts[d.thread]; delete S.ui.drafts[d.thread];
    const r = await act(() => api('POST', `/api/games/${S.gameId}/messages`, { thread: d.thread, body: d.body }));
    if (r) { f.reset(); refreshAskModal(); } else if (draft != null) S.ui.drafts[d.thread] = draft;
  },
  'msg-bulk': async (d, f) => {
    const userIds = d.all ? activeRoster().map((p) => p.id) : new FormData(f).getAll('u').map(Number);
    if (!userIds.length) return toast('Pick at least one artist', 'err');
    const r = await act(() => api('POST', `/api/games/${S.gameId}/messages/bulk`, { userIds, body: d.body }));
    if (r) { closeModal(); toast(`Sent to ${plural(r.sent, 'artist')}`, 'ok'); }
  },
  'remind-all': async (d) => {
    const r = await act(() => api('POST', `/api/games/${S.gameId}/reminders`, { contractIds: d.ids.split(',').map(Number), note: d.note || '' }));
    if (r) { closeModal(); toast(`${plural(r.sent.length, 'reminder')} sent${r.skipped.length ? ` · ${r.skipped.length} skipped (reminded in the last hour)` : ''}`, 'ok'); }
  },
  'rate-item': async (d) => {
    const body = { section: d.section, name: d.name, note: d.note || '' };
    if (d.section === 'jobs') Object.assign(body, { unit: d.unit, unitRate: Number(d.unitRate), projectRate: Number(d.projectRate || 0) });
    else Object.assign(body, { type: d.type, amount: Number(d.amount), per: d.type === 'per' ? d.per : '' });
    if (!d.id) body.announce = d.section !== 'fines' && !!d.announce;
    const res = await act(() => (d.id ? api('PATCH', `/api/games/${S.gameId}/rates/items/${encodeURIComponent(d.id)}`, body) : api('POST', `/api/games/${S.gameId}/rates/items`, body)),
      d.id ? 'Saved' : 'Added to the rate sheet');
    if (!res) return;
    if (d.then === 'label-job' && d.section === 'payouts') labelJobModal(res.id);
    else closeModal();
  },
  'rates-edit': (d, f) => {
    const body = { jobs: {}, payouts: {}, fines: {} };
    for (const el of f.querySelectorAll('input[name]')) {
      const [kind, id, field] = el.name.split('.');
      const group = { job: 'jobs', payout: 'payouts', fine: 'fines' }[kind];
      if (!group) continue;
      body[group][id] = body[group][id] || {};
      body[group][id][field] = el.type === 'checkbox' ? el.checked : Number(el.value);
    }
    return act(() => api('PUT', `/api/games/${S.gameId}/rates`, body), 'Rate sheet saved');
  },
  settings: (d) => act(() => api('PATCH', `/api/games/${S.gameId}`, d), 'Settings saved'),
  'studio-request': async (d, f) => {
    const startsAt = new Date(`${d.day}T${d.time}:00`).getTime();
    if (await act(() => api('POST', `/api/games/${S.gameId}/studio`, { startsAt, minutes: Number(d.minutes), purpose: d.purpose, guests: d.guests }), 'Request sent. A teacher will approve or decline it.')) f.reset();
  },
  'studio-decide': async (d) => {
    const msg = { approve: 'Session approved', decline: 'Request declined', cancel: 'Session cancelled' }[d.action];
    if (await act(() => api('POST', `/api/studio/${d.id}/decide`, { action: d.action, note: d.note }), msg)) closeModal();
  },
  'cal-event': async (d) => {
    const body = { title: d.title, kind: d.kind, day: d.day, endDay: d.endDay || '', time: d.kind === 'noschool' ? '' : d.time || '', details: d.details || '' };
    if (!d.id) body.announce = !!d.announce;
    if (await act(() => (d.id ? api('PATCH', `/api/calendar/${d.id}`, body) : api('POST', `/api/games/${S.gameId}/calendar`, body)), d.id ? 'Saved' : 'Added to the calendar')) {
      closeModal(); S.ui.calDay = d.day; location.hash = '#/calendar';
    }
  },
  challenge: async (d) => {
    const startsAt = new Date(`${d.from}T00:00:00`).getTime();
    const endsAt = new Date(`${d.to}T23:59:59`).getTime();
    const body = { title: d.title, description: d.description, startsAt, endsAt, prizes: [d.p1, d.p2, d.p3].map((v) => (v === '' ? null : Number(v))) };
    const ok = await act(() => (d.id ? api('PATCH', `/api/challenges/${d.id}`, body) : api('POST', `/api/games/${S.gameId}/challenges`, body)), d.id ? 'Challenge saved' : 'Challenge created and announced');
    if (ok) { closeModal(); location.hash = '#/challenges'; }
  },
  'challenge-entry': (d) => act(() => api('PUT', `/api/challenges/${d.id}/entry`, { url: d.url, note: d.note }), 'Entry saved. Good luck!'),
  'challenge-winners': async (d) => {
    const places = [d.w0, d.w1, d.w2].filter((v) => v);
    if (await act(() => api('POST', `/api/challenges/${d.id}/winners`, { places: places.map(Number) }), 'Winners announced and prizes paid!')) { closeModal(); confetti(); }
  },
  'label-job': async (d) => {
    const o = $('#label-job-form').payoutId.selectedOptions[0];
    const body = { payoutId: d.payoutId, spots: d.spotsMode === 'any' ? 'any' : Number(d.spots), whenText: d.whenText, details: d.details };
    if (o.dataset.type === 'per') body.quantity = Number(d.quantity);
    if (o.dataset.type === 'min') body.amount = Number(d.amount);
    if (await act(() => api('POST', `/api/games/${S.gameId}/label-jobs`, body), 'Label job posted and announced')) { closeModal(); location.hash = '#/jobs'; }
  },
  request: async (d) => {
    const body = { jobId: d.jobId, pricing: d.pricing, quantity: d.pricing === 'project' ? null : Number(d.quantity), dueDays: d.dueDays ? Number(d.dueDays) : null, details: d.details };
    if (await act(() => api('POST', `/api/games/${S.gameId}/requests`, body), 'Request posted. Labelmates can raise a hand now.')) { closeModal(); location.hash = '#/jobs'; }
  },
  'request-apply': async (d) => {
    if (await act(() => api('POST', `/api/requests/${d.id}/apply`, { note: d.note }), 'Hand raised')) closeModal();
  },
  'paste-preview': async (d) => {
    const entries = parseClassList(d.list);
    if (!entries.length) return toast('Paste at least one name', 'err');
    try {
      const r = await api('POST', `/api/games/${S.gameId}/players/bulk`, { entries, dryRun: true });
      pasteRosterModal(d.list, r);
    } catch (e) { toast(e.message, 'err'); }
  },
  'paste-create': async (d, f) => {
    const rows = [...f.querySelectorAll('tr[data-row]')].map((tr) => ({
      displayName: tr.dataset.name, roleTitle: tr.dataset.role, username: tr.querySelector('input').value.trim(),
    }));
    try {
      const r = await api('POST', `/api/games/${S.gameId}/players/bulk`, { entries: rows });
      await refresh();
      modal(`${modalHead(`${plural(r.created.length, 'artist')} signed`, 'Each student signs in with their username and sign-up code, then picks their own PIN.')}
        <div class="table-wrap"><table class="t"><thead><tr><th>Name</th><th>Username</th><th>Sign-up code</th></tr></thead><tbody>
        ${r.created.map((c) => `<tr><td>${esc(c.displayName)}</td><td class="mono">${esc(c.username)}</td><td class="mono"><b>${esc(fmtCode(c.claimCode))}</b></td></tr>`).join('')}</tbody></table></div>
        <div class="modal-foot"><button class="btn ghost" data-act="close-modal">Done</button><button class="btn primary" data-act="print-slips">${icon('file')}Print sign-up slips</button></div>`, { wide: true });
    } catch (e) { toast(e.message, 'err'); }
  },
  'lobby-show': (d, f) => {
    const show = {};
    for (const el of f.querySelectorAll('input[type=checkbox]')) show[el.name] = el.checked;
    return act(() => api('PUT', `/api/games/${S.gameId}/lobby`, { show }), 'Saved: students see the lobby your way');
  },
  offload: async (d) => {
    const ok = await act(async () => {
      await api('POST', `/api/games/${d.id}/offload`, { confirm: d.confirm });
      await loadMe();
    }, 'Season offloaded. Fresh start!');
    if (ok) { closeModal(); location.hash = '#/admin/backups'; }
  },
  'new-season': async (d) => {
    try {
      const r = await api('POST', '/api/games', d);
      toast('Season created. Now sign your artists.', 'ok');
      store.set('cr.game', r.id);
      await loadMe();
      S.ui.consoleTab = 'roster';
      await refresh();
    } catch (e) { toast(e.message, 'err'); }
  },
};

document.addEventListener('click', (e) => {
  if (S.ui.adminOpen && !e.target.closest('.admin-menu')) { S.ui.adminOpen = false; render(); }
  const el = e.target.closest('[data-act]');
  if (!el) return;
  if (el.tagName === 'A' && el.getAttribute('href')) return;
  const fn = ACTIONS[el.dataset.act];
  if (!fn) return;
  // The modal backdrop wraps the whole dialog: only a click on the backdrop itself is
  // ours, so radios, checkboxes and links inside the dialog keep working.
  if (el.dataset.act === 'modal-bg' && e.target !== el) return;
  e.preventDefault();
  fn(el, e);
});

document.addEventListener('submit', (e) => {
  const f = e.target.closest('[data-form]');
  if (!f) return;
  e.preventDefault();
  const fn = FORMS[f.dataset.form];
  if (fn) fn(Object.fromEntries(new FormData(f)), f);
});

document.addEventListener('change', async (e) => {
  const el = e.target;
  const k = el.dataset.change;
  if (k === 'switch-game') {
    S.gameId = Number(el.value);
    store.set('cr.game', S.gameId);
    await refresh();
  } else if (k === 'label-job-spots') {
    const f = $('#label-job-form'); if (f) f.spots.disabled = f.querySelector('input[name=spotsMode]:checked').value === 'any';
  } else if (k === 'rate-item-section' || k === 'rate-item-type') {
    const f = $('#rate-item-form'); if (!f) return;
    const sec = f.querySelector('input[name=section]:checked')?.value || f.section.value;
    f.querySelector('.ri-job').hidden = sec !== 'jobs';
    f.querySelector('.ri-money').hidden = sec === 'jobs';
    const ann = f.querySelector('.ri-announce'); if (ann) ann.hidden = sec === 'fines';
    $('#ri-per').hidden = f.type.value !== 'per';
    $('#ri-amt-label').textContent = f.type.value === 'min' ? 'Minimum ($)' : 'Amount ($)';
    f.querySelector('input[name=name]').placeholder = sec === 'jobs' ? 'Video editor' : sec === 'fines' ? 'Lost studio equipment' : 'Concert stage crew';
  } else if (k === 'band-count') {
    const c = $('#band-count'); if (c) c.textContent = `(${document.querySelectorAll('#band-form input[name=m]:checked').length} picked)`;
  } else if (k === 'cal-kind') {
    const t = $('#cal-time'); if (t) t.hidden = el.value === 'noschool';
  } else if (k === 'label-job-calc') {
    labelJobCalc(true);
  } else if (k === 'lobby-chat') {
    await act(() => api('PUT', `/api/games/${S.gameId}/lobby`, { chat: el.value }), `Lobby: ${CHAT_LABEL[el.value]}`);
  } else if (k === 'guide-done') {
    await setGuideDone(el.dataset.step, el.checked);
    rerenderGuide();
  } else if (k === 'pick-all') {
    $$(`#${el.dataset.target} input`).forEach((i) => { i.disabled = el.checked; });
  } else if (k === 'item-pick') {
    itemFields(el);
  } else if (k === 'hire-calc') {
    hireCalc();
  } else if (k === 'stars') {
    const v = Number(el.value);
    $$('#stars label').forEach((l, i) => l.classList.toggle('on', i < v));
  }
});

// Remember whether an owner folded away the sign-up steps (they reopen while students are still unclaimed).
document.addEventListener('toggle', (e) => {
  if (e.target.dataset?.guide === 'signup') store.set('cr.signupGuide', e.target.open ? 'open' : 'closed');
}, true);

document.addEventListener('input', (e) => {
  if (e.target.dataset.draft) { S.ui.drafts[e.target.dataset.draft] = e.target.value; return; }
  if (e.target.dataset.bandSearch) {
    const q = e.target.value.trim().toLowerCase();
    for (const l of document.querySelectorAll('#band-form .band-pick label')) l.hidden = q && !l.dataset.name.includes(q);
    return;
  }
  if (e.target.dataset.inputCalc && e.target.closest('#label-job-form')) return labelJobCalc();
  if (e.target.dataset.inputCalc) hireCalc();
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && modalOpen()) return closeModal();
  if (e.key === 'Escape' && S.ui.adminOpen) { S.ui.adminOpen = false; render(); return $('.admin-btn')?.focus(); }
  // Typing goes to the PIN pad, except on the steps that have their own text box.
  if (!S.user && !['user', 'code'].includes(S.login.step)) {
    if (/^\d$/.test(e.key)) pinKey(e.key);
    else if (e.key === 'Backspace') pinKey('del');
    else if (e.key === 'Enter') pinKey('ok');
  }
});

window.addEventListener('hashchange', () => { S.ui.adminOpen = false; closeModal(); render(); window.scrollTo(0, 0); });

// Keep everyone in sync without wearing out the free database plan: every 10s ask
// the server whether anything changed (a tiny request) and only then reload the
// label. Pause when the tab is hidden or nobody has touched it for 10 minutes.
const IDLE_MS = 10 * 60_000;
let lastActivity = Date.now();
let wasIdle = false;
const markActive = () => {
  lastActivity = Date.now();
  if (wasIdle) { wasIdle = false; syncState(); }
};
for (const ev of ['pointerdown', 'keydown', 'wheel', 'touchstart', 'scroll']) window.addEventListener(ev, markActive, { passive: true, capture: true });
document.addEventListener('visibilitychange', () => { if (!document.hidden) syncState(); });

async function syncState() {
  if (!S.user || document.hidden) return;
  if (!S.gameId && !isOwner()) return;
  if (Date.now() - lastActivity > IDLE_MS) { wasIdle = true; return; }
  let rev;
  try {
    ({ rev } = await api('GET', '/api/rev'));
    // Reload when something changed, and every 5 minutes anyway (clock, online dots).
    if (rev === S.rev && Date.now() - (S.loadedAt || 0) < 5 * 60_000) return;
  } catch { return; }
  const before = S.stateKey;
  const beforeGames = JSON.stringify(S.games.map((g) => [g.id, g.status, g.name]));
  try {
    // Owners: another owner may have created, deleted or offloaded a season.
    if (isOwner()) await loadMe();
    await loadState();
  } catch {
    // The open season is gone (deleted or offloaded elsewhere): switch to another.
    try { await loadMe(); await loadState(); } catch { return; }
  }
  if (!S.gameId) S.rev = rev; // with a season open, loadState already stored the newer revision
  const gamesChanged = JSON.stringify(S.games.map((g) => [g.id, g.status, g.name])) !== beforeGames;
  const typing = document.activeElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName) && !document.activeElement.dataset.input;
  if ((S.stateKey !== before || gamesChanged) && !modalOpen() && !typing) render();
}
setInterval(syncState, 10_000);

setInterval(() => { const c = $('#clock'); if (c) c.textContent = clockText(); }, 20_000);

start();
