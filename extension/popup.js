// MultiGmail — popup
const $ = (id) => document.getElementById(id);
const send = (msg) => chrome.runtime.sendMessage(msg);
let state = null;
let current = null;      // { email, msg, body }
let showImages = false;
let replyCtx = null;     // reply context for the composer
let settings = DEFAULTS;
let query = '';
const PALETTE = ['#8ab4f8', '#f28b82', '#81c995', '#fdd663', '#c58af9', '#78d9ec', '#fcad70', '#ff8bcb'];
const prefOf = (email, i) => ({ color: PALETTE[i % PALETTE.length], notify: true, collapsed: false, ...((state.prefs || {})[email] || {}) });
const matches = (m) => !query || (m.from.name + ' ' + m.from.address + ' ' + m.subject + ' ' + m.snippet).toLowerCase().includes(query);

const ERR = {
  NO_CLIENT_ID: 'Ajoute d\'abord ta clé Google dans les paramètres (⚙).',
  NEEDS_AUTH: 'Connexion expirée : clique sur « Reconnecter ».',
};
const errText = (e) => ERR[e] ? t(ERR[e]) : t('Erreur : {e}', { e });

function toast(text) {
  const t = $('toast'); t.textContent = text; t.classList.remove('hidden');
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.add('hidden'), 3500);
}

function fmtTime(ms) {
  const d = new Date(ms), now = new Date();
  return d.toDateString() === now.toDateString()
    ? d.toLocaleTimeString(LOCALE(), { hour: '2-digit', minute: '2-digit' })
    : d.toLocaleDateString(LOCALE(), { day: 'numeric', month: 'short' });
}

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

async function load() {
  settings = await loadSettings();
  applyTheme(settings);
  if (!load._tr) { translateDOM(); load._tr = true; }
  $('logo').src = `icons/${settings.iconStyle}-32.png`;
  state = await send({ type: 'GET_STATE' });
  render();
  renderDnd();
}

function render() {
  const list = $('list'); list.textContent = '';
  if (!state.hasClientId) {
    list.appendChild(el('div', 'empty', t('Bienvenue ! Ouvre les paramètres (⚙) pour coller ta clé Google, puis ajoute tes comptes avec « + Compte ».')));
    return;
  }
  if (!state.accounts.length) {
    list.appendChild(el('div', 'empty', t('Aucun compte. Clique sur « + Compte » pour en ajouter (autant que tu veux).')));
    return;
  }
  let shown = 0;
  state.accounts.forEach((acc, i) => {
    const c = state.cache[acc.email] || { unread: 0, messages: [] };
    const pr = prefOf(acc.email, i);
    const msgs = c.messages.filter(matches);
    if (query && !msgs.length) return;
    const box = el('div', 'account' + (pr.collapsed && !query ? ' collapsed' : ''));
    box.style.setProperty('--acc', pr.color);
    const head = el('div', 'acc-head');
    const chev = el('span', 'chev', '▾');
    chev.title = t('Replier / déplier');
    chev.onclick = () => {
      const col = !box.classList.contains('collapsed');
      box.classList.toggle('collapsed', col);
      send({ type: 'SET_PREF', email: acc.email, patch: { collapsed: col } });
      state.prefs = state.prefs || {}; state.prefs[acc.email] = { ...pr, collapsed: col };
    };
    head.appendChild(chev);
    const email = el('span', 'email', acc.email);
    email.title = t('Ouvrir la boîte dans un onglet');
    email.onclick = () => { send({ type: 'OPEN', email: acc.email }); window.close(); };
    head.appendChild(email);
    if (c.unread) head.appendChild(el('span', 'count', String(c.unread)));
    head.appendChild(el('span', 'spacer'));
    if (c.unread && !acc.needsAuth) {
      const all = el('button', '', t('Tout lu'));
      all.title = t('Marquer tous les mails non lus de ce compte comme lus');
      all.onclick = async () => {
        if (!confirmAll(acc.email, c.unread)) return;
        const r = await send({ type: 'MARK_ALL_READ', email: acc.email });
        if (r.error) toast(errText(r.error)); else { toast(t('Tout est marqué comme lu')); load(); }
      };
      head.appendChild(all);
    }
    if (acc.needsAuth || c.error === 'NEEDS_AUTH') {
      head.appendChild(el('span', 'warn', t('Déconnecté')));
      const b = el('button', '', t('Reconnecter'));
      b.onclick = async () => {
        const r = await send({ type: 'RECONNECT', email: acc.email });
        if (r.error) toast(errText(r.error)); else load();
      };
      head.appendChild(b);
    } else if (c.error) {
      head.appendChild(el('span', 'warn', errText(c.error)));
    }
    box.appendChild(head);

    for (const m of msgs) box.appendChild(renderMsg(acc.email, m));
    shown += msgs.length;
    if (!query && c.unread > c.messages.length) {
      box.appendChild(el('div', 'more', t('+ {n} autres non lus dans Gmail', { n: c.unread - c.messages.length })));
    }
    list.appendChild(box);
  });
  if (query && !shown) list.appendChild(el('div', 'empty', t('Aucun mail ne correspond à « {q} ».', { q: query })));
  if (!query) list.appendChild(el('div', 'hint-keys', t('Raccourcis : J/K naviguer · Entrée ouvrir · E archiver · # supprimer · L lu · P plus tard · / chercher')));
  focusIdx = -1;
}

function renderMsg(email, m) {
  const row = el('div', 'msg unread');
  row.dataset.email = email; row.dataset.id = m.id;
  row.appendChild(el('span', 'dot'));
  const body = el('div', 'body');
  const r1 = el('div', 'row1');
  r1.appendChild(el('span', 'from', m.from.name));
  r1.appendChild(el('span', 'time', fmtTime(m.time)));
  body.appendChild(r1);
  body.appendChild(el('div', 'subject', m.subject));
  body.appendChild(el('div', 'snippet', m.snippet));
  row.appendChild(body);

  const q = el('div', 'quick');
  const sz = el('button', '', t('Plus tard'));
  sz.onclick = (e) => { e.stopPropagation(); openSnooze(sz, email, m.id); };
  q.appendChild(sz);
  for (const [label, action] of [['Lu', 'read'], ['Archiver', 'archive'], ['Supprimer', 'trash']]) {
    const b = el('button', action === 'trash' ? 'danger' : '', t(label));
    b.onclick = (e) => { e.stopPropagation(); act(email, m.id, action); };
    q.appendChild(b);
  }
  row.appendChild(q);
  row.onclick = () => openPreview(email, m);
  return row;
}

async function act(email, id, action) {
  // optimistic: drop from the list for remove-type actions
  const c = state.cache[email];
  if (c && ['read', 'archive', 'trash', 'spam'].includes(action)) {
    c.messages = c.messages.filter(m => m.id !== id);
    c.unread = Math.max(0, c.unread - 1);
    render();
  }
  const r = await send({ type: 'ACTION', email, id, action });
  if (r.error) { toast(errText(r.error)); load(); return false; }
  toast({ read: t('Marqué comme lu'), archive: t('Archivé'), trash: t('Supprimé'), spam: t('Signalé comme spam'), star: t('Ajouté aux favoris'), unstar: t('Retiré des favoris') }[action]);
  return true;
}

// ---------- preview (opening does NOT mark as read) ----------
async function openPreview(email, m) {
  current = { email, msg: m, body: null };
  showImages = !!settings.alwaysImages;
  $('pv-subject').textContent = m.subject;
  $('pv-from').textContent = m.from.name + (m.from.address !== m.from.name ? ` <${m.from.address}>` : '');
  $('pv-meta').textContent = t('Chargement…');
  $('pv-attach').textContent = '';
  $('pv-images').classList.add('hidden');
  $('pv-star').textContent = '☆';
  $('pv-body').srcdoc = '';
  $('preview').classList.remove('hidden');

  const b = await send({ type: 'GET_BODY', email, id: m.id });
  if (!current || current.msg.id !== m.id) return;
  if (b.error) { $('pv-meta').textContent = errText(b.error); return; }
  current.body = b;
  $('pv-meta').textContent = t('À : {to}', { to: b.to }) + (b.cc ? '  ·  Cc : ' + b.cc : '') + '  ·  ' + b.date;
  $('pv-attach').textContent = b.attachments.length ? '📎 ' + b.attachments.join(', ') : '';
  $('pv-star').textContent = b.starred ? '★' : '☆';
  $('pv-images').classList.toggle('hidden', showImages || !b.html || !/<img/i.test(b.html));
  renderBody();
  if (settings.markReadOnPreview) send({ type: 'ACTION', email, id: m.id, action: 'read' });
}

function escapeHtml(s) {
  return s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

function renderBody() {
  const b = current.body;
  const csp = showImages
    ? "default-src 'none'; img-src https: data:; style-src 'unsafe-inline' https:; font-src https:"
    : "default-src 'none'; img-src data:; style-src 'unsafe-inline'";
  const content = b.html || `<pre style="white-space:pre-wrap;font-family:inherit">${escapeHtml(b.text || t('(message vide)'))}</pre>`;
  $('pv-body').srcdoc =
    `<!DOCTYPE html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${csp}">` +
    `<base target="_blank"><style>body{font:14px Roboto,Arial,sans-serif;margin:12px;word-wrap:break-word}img{max-width:100%;height:auto}</style>` +
    `</head><body>${content}</body></html>`;
}

function closePreview() { current = null; $('preview').classList.add('hidden'); $('pv-body').srcdoc = ''; }

async function previewAction(action) {
  if (!current) return;
  const { email, msg } = current;
  if (await act(email, msg.id, action)) closePreview();
}

$('pv-back').onclick = closePreview;
$('pv-open').onclick = () => { if (current) { send({ type: 'OPEN', email: current.email, threadId: current.msg.threadId }); window.close(); } };
$('pv-read').onclick = () => previewAction('read');
$('pv-archive').onclick = () => previewAction('archive');
$('pv-trash').onclick = () => previewAction('trash');
$('pv-spam').onclick = () => previewAction('spam');
$('pv-star').onclick = async () => {
  if (!current || !current.body) return;
  const on = !current.body.starred;
  if (await act(current.email, current.msg.id, on ? 'star' : 'unstar')) {
    current.body.starred = on; $('pv-star').textContent = on ? '★' : '☆';
  }
};
$('pv-images').onclick = () => { showImages = true; $('pv-images').classList.add('hidden'); renderBody(); };

// ---------- compose / reply ----------
function openCompose(ctx) {
  replyCtx = ctx || null;
  const from = $('c-from'); from.textContent = '';
  for (const a of state.accounts) {
    const o = el('option', '', a.email); o.value = a.email; from.appendChild(o);
  }
  if (ctx) {
    from.value = ctx.email; from.disabled = true;
    $('c-title').textContent = t('Répondre');
    $('c-to').value = ctx.to; $('c-cc').value = '';
    $('c-subject').value = /^re:/i.test(ctx.subject) ? ctx.subject : 'Re: ' + ctx.subject;
    $('c-body').value = '\n\n' + ctx.quote;
  } else {
    from.disabled = false;
    $('c-title').textContent = t('Nouveau message');
    for (const id of ['c-to', 'c-cc', 'c-subject', 'c-body']) $(id).value = '';
  }
  $('compose').classList.remove('hidden');
  (ctx ? $('c-body') : $('c-to')).focus();
  if (ctx) $('c-body').setSelectionRange(0, 0);
}

$('btn-compose').onclick = () => {
  if (!state.accounts.length) { toast(t('Ajoute d\'abord un compte.')); return; }
  openCompose();
};
$('pv-reply').onclick = () => {
  if (!current || !current.body) return;
  const b = current.body;
  const text = b.text || (b.html ? new DOMParser().parseFromString(b.html, 'text/html').body.innerText : '');
  openCompose({
    email: current.email, msgId: current.msg.id, to: b.replyTo || b.from, subject: b.subject || current.msg.subject,
    threadId: b.threadId, inReplyTo: b.messageId, references: b.references,
    quote: t('Le {date}, {from} a écrit :', { date: b.date, from: b.from }) + '\n' + text.split('\n').map(l => '> ' + l).join('\n'),
  });
};
$('c-cancel').onclick = () => $('compose').classList.add('hidden');
$('c-send').onclick = async () => {
  const to = $('c-to').value.trim();
  if (!to) { toast(t('Indique au moins un destinataire.')); return; }
  $('c-send').disabled = true;
  const r = await send({
    type: 'SEND', email: $('c-from').value, to, cc: $('c-cc').value.trim(),
    subject: $('c-subject').value, body: $('c-body').value,
    threadId: replyCtx && replyCtx.threadId, inReplyTo: replyCtx && replyCtx.inReplyTo,
    references: replyCtx && replyCtx.references,
  });
  $('c-send').disabled = false;
  if (r.error) { toast(errText(r.error)); return; }
  $('compose').classList.add('hidden');
  toast(t('Message envoyé'));
  if (replyCtx && replyCtx.msgId && settings.markReadOnReply) {
    await act(replyCtx.email, replyCtx.msgId, 'read');
    closePreview();
  }
};

function confirmAll(email, n) {
  return window.confirm(t('Marquer les {n} mails non lus de {email} comme lus ?', { n, email }));
}

function renderDnd() {
  const on = state && state.dndUntil > Date.now();
  $('btn-dnd').textContent = on ? '🔕' : '🔔';
  $('btn-dnd').title = on
    ? t('Ne pas déranger jusqu\'à {h} (clic pour réactiver)', { h: new Date(state.dndUntil).toLocaleTimeString(LOCALE(), { hour: '2-digit', minute: '2-digit' }) })
    : t('Ne pas déranger pendant 1 heure');
}
$('btn-dnd').onclick = async () => {
  const on = state.dndUntil > Date.now();
  await send({ type: 'SET_DND', hours: on ? 0 : 1 });
  toast(on ? t('Notifications réactivées') : t('Ne pas déranger : 1 heure'));
  load();
};

// ---------- snooze ----------
let snoozeTarget = null;
function snoozeTime(k) {
  const d = new Date();
  if (k === '1h') return Date.now() + 3600e3;
  if (k === '3h') return Date.now() + 3 * 3600e3;
  if (k === 'soir') { d.setHours(18, 0, 0, 0); if (d <= new Date()) d.setDate(d.getDate() + 1); return +d; }
  if (k === 'demain') { d.setDate(d.getDate() + 1); d.setHours(8, 0, 0, 0); return +d; }
  if (k === 'lundi') { d.setDate(d.getDate() + ((8 - d.getDay()) % 7 || 7)); d.setHours(8, 0, 0, 0); return +d; }
}
function openSnooze(anchor, email, id) {
  snoozeTarget = { email, id };
  const menu = $('snooze-menu'); menu.classList.remove('hidden');
  const r = anchor.getBoundingClientRect();
  menu.style.top = Math.min(r.bottom + 4, document.body.clientHeight - menu.offsetHeight - 6) + 'px';
  menu.style.left = Math.max(6, Math.min(r.right - menu.offsetWidth, document.body.clientWidth - menu.offsetWidth - 6)) + 'px';
}
document.querySelectorAll('[data-snz]').forEach((b) => {
  b.onclick = async () => {
    $('snooze-menu').classList.add('hidden');
    if (!snoozeTarget) return;
    const { email, id } = snoozeTarget; snoozeTarget = null;
    const until = snoozeTime(b.dataset.snz);
    const c = state.cache[email];
    if (c) { c.messages = c.messages.filter(m => m.id !== id); c.unread = Math.max(0, c.unread - 1); }
    if (current && current.msg.id === id) closePreview();
    render();
    const r = await send({ type: 'SNOOZE', email, id, until });
    if (r.error) { toast(errText(r.error)); load(); return; }
    toast(t('Reporté au {d}', { d: new Date(until).toLocaleString(LOCALE(), { weekday: 'short', hour: '2-digit', minute: '2-digit' }) }));
  };
});
document.addEventListener('click', (e) => {
  if (!e.target.closest('#snooze-menu') && !e.target.closest('.quick') && e.target.id !== 'pv-snooze') $('snooze-menu').classList.add('hidden');
});
$('pv-snooze').onclick = () => { if (current) openSnooze($('pv-snooze'), current.email, current.msg.id); };

// ---------- search ----------
$('search').addEventListener('input', (e) => { query = e.target.value.trim().toLowerCase(); render(); });

// ---------- keyboard ----------
let focusIdx = -1;
function rows() { return [...document.querySelectorAll('#list .account:not(.collapsed) .msg')]; }
function setFocus(i) {
  const r = rows(); if (!r.length) return;
  focusIdx = Math.max(0, Math.min(r.length - 1, i));
  r.forEach((x, j) => x.classList.toggle('focus', j === focusIdx));
  r[focusIdx].scrollIntoView({ block: 'nearest' });
}
function focused() {
  const r = rows()[focusIdx]; if (!r) return null;
  const c = state.cache[r.dataset.email]; const m = c && c.messages.find(x => x.id === r.dataset.id);
  return m ? { email: r.dataset.email, m, row: r } : null;
}
document.addEventListener('keydown', (e) => {
  const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
  if (e.key === 'Escape') {
    if (!$('snooze-menu').classList.contains('hidden')) { $('snooze-menu').classList.add('hidden'); return; }
    if (!$('compose').classList.contains('hidden')) return;
    if (current) { closePreview(); return; }
    if (typing) { document.activeElement.blur(); return; }
  }
  if (typing || !$('compose').classList.contains('hidden')) return;
  if (current) {
    const map = { e: 'archive', '#': 'trash', l: 'read' };
    if (map[e.key]) { e.preventDefault(); previewAction(map[e.key]); }
    else if (e.key === 'p') { e.preventDefault(); openSnooze($('pv-snooze'), current.email, current.msg.id); }
    else if (e.key === 'r') { e.preventDefault(); $('pv-reply').click(); }
    return;
  }
  if (e.key === '/') { e.preventDefault(); $('search').focus(); return; }
  if (e.key === 'j' || e.key === 'ArrowDown') { e.preventDefault(); setFocus(focusIdx + 1); return; }
  if (e.key === 'k' || e.key === 'ArrowUp') { e.preventDefault(); setFocus(focusIdx - 1); return; }
  const f = focused(); if (!f) return;
  const keep = focusIdx;
  if (e.key === 'Enter') { e.preventDefault(); openPreview(f.email, f.m); }
  else if (e.key === 'e') { act(f.email, f.m.id, 'archive').then(() => setFocus(keep)); }
  else if (e.key === '#') { act(f.email, f.m.id, 'trash').then(() => setFocus(keep)); }
  else if (e.key === 'l') { act(f.email, f.m.id, 'read').then(() => setFocus(keep)); }
  else if (e.key === 'p') { openSnooze(f.row, f.email, f.m.id); }
});

// ---------- header ----------
$('btn-refresh').onclick = async () => {
  $('btn-refresh').textContent = '…';
  await send({ type: 'REFRESH' });
  $('btn-refresh').textContent = t('Actualiser');
  load();
};
$('btn-add').onclick = async () => {
  if (!state.hasClientId) { chrome.runtime.openOptionsPage(); return; }
  const r = await send({ type: 'ADD_ACCOUNT' });
  if (r.error) toast(errText(r.error)); else { toast(t('Compte ajouté : {e}', { e: r.email })); load(); }
};
$('btn-options').onclick = () => chrome.runtime.openOptionsPage();

chrome.runtime.onMessage.addListener((m) => {
  if (m.type === 'STATE_CHANGED' && !current) load();
});

load();
