// MultiGmail — service worker
importScripts('i18n.js', 'settings.js');
const SCOPE = 'https://www.googleapis.com/auth/gmail.modify';
const API = 'https://gmail.googleapis.com/gmail/v1/users/me';

// ---------- storage helpers ----------
const PALETTE = ['#8ab4f8', '#f28b82', '#81c995', '#fdd663', '#c58af9', '#78d9ec', '#fcad70', '#ff8bcb'];
async function getData() {
  const d = await chrome.storage.local.get(['settings', 'accounts', 'cache', 'seen', 'prefs', 'snoozed']);
  return {
    settings: { ...DEFAULTS, ...(d.settings || {}) },
    accounts: d.accounts || [],
    cache: d.cache || {},
    seen: d.seen || {},
    prefs: d.prefs || {},
    snoozed: d.snoozed || [],
  };
}
const save = (obj) => chrome.storage.local.set(obj);

// ---------- OAuth (implicit flow, works in Edge) ----------
async function authFlow(clientId, { hint, interactive, prompt }) {
  if (!clientId) throw new Error('NO_CLIENT_ID');
  const p = new URLSearchParams({
    client_id: clientId,
    response_type: 'token',
    redirect_uri: chrome.identity.getRedirectURL(),
    scope: SCOPE,
    include_granted_scopes: 'true',
  });
  if (hint) p.set('login_hint', hint);
  if (prompt) p.set('prompt', prompt);
  const resp = await chrome.identity.launchWebAuthFlow({
    url: 'https://accounts.google.com/o/oauth2/v2/auth?' + p, interactive,
  });
  const h = new URLSearchParams(new URL(resp).hash.slice(1));
  if (!h.get('access_token')) throw new Error(h.get('error') || 'AUTH_FAILED');
  return { token: h.get('access_token'), expiry: Date.now() + (Number(h.get('expires_in')) || 3600) * 1000 };
}

async function profileEmail(token) {
  const r = await fetch(API + '/profile', { headers: { Authorization: 'Bearer ' + token } });
  if (!r.ok) throw new Error('PROFILE_' + r.status);
  return (await r.json()).emailAddress.toLowerCase();
}

async function setAccount(acc) {
  const { accounts } = await getData();
  const i = accounts.findIndex(a => a.email === acc.email);
  if (i >= 0) accounts[i] = { ...accounts[i], ...acc }; else accounts.push(acc);
  await save({ accounts });
}

async function addAccount(hint) {
  const { settings } = await getData();
  const t = await authFlow(settings.clientId, { hint, interactive: true, prompt: hint ? undefined : 'select_account' });
  const email = await profileEmail(t.token);
  await setAccount({ email, ...t, needsAuth: false });
  const { prefs, accounts } = await getData();
  if (!prefs[email]) {
    prefs[email] = { color: PALETTE[(accounts.length - 1) % PALETTE.length], notify: true, collapsed: false };
    await save({ prefs });
  }
  await poll();
  return email;
}

async function removeAccount(email) {
  const d = await getData();
  delete d.cache[email]; delete d.seen[email]; delete d.prefs[email];
  await save({ accounts: d.accounts.filter(a => a.email !== email), cache: d.cache, seen: d.seen, prefs: d.prefs });
  await updateBadge();
}

async function tokenFor(email, force) {
  const { settings, accounts } = await getData();
  const acc = accounts.find(a => a.email === email);
  if (!acc) throw new Error('UNKNOWN_ACCOUNT');
  if (!force && acc.token && acc.expiry > Date.now() + 60000) return acc.token;
  try {
    const t = await authFlow(settings.clientId, { hint: email, interactive: false, prompt: 'none' });
    if (await profileEmail(t.token) !== email) throw new Error('WRONG_ACCOUNT');
    await setAccount({ email, ...t, needsAuth: false });
    return t.token;
  } catch (e) {
    await setAccount({ email, needsAuth: true });
    throw new Error('NEEDS_AUTH');
  }
}

async function api(email, path, opts = {}) {
  let token = await tokenFor(email);
  const call = (tk) => fetch(API + path, {
    ...opts,
    headers: { Authorization: 'Bearer ' + tk, 'Content-Type': 'application/json', ...(opts.headers || {}) },
  });
  let r = await call(token);
  if (r.status === 401) r = await call(await tokenFor(email, true));
  if (!r.ok) throw new Error('API_' + r.status);
  return r.status === 204 ? {} : r.json();
}

// ---------- polling ----------
const header = (m, n) => ((m.payload && m.payload.headers) || []).find(h => h.name.toLowerCase() === n)?.value || '';
function parseFrom(f) {
  const m = f.match(/^\s*"?([^"<]*?)"?\s*<([^>]+)>/);
  return m ? { name: m[1].trim() || m[2], address: m[2] } : { name: f, address: f };
}

async function fetchAccount(email, max) {
  const label = await api(email, '/labels/INBOX');
  const list = await api(email, `/messages?q=${encodeURIComponent('is:unread in:inbox')}&maxResults=${max || 25}`);
  const ids = (list.messages || []).map(m => m.id);
  const msgs = await Promise.all(ids.map(id =>
    api(email, `/messages/${id}?format=metadata&metadataHeaders=From&metadataHeaders=Subject`)));
  return {
    unread: label.messagesUnread || 0,
    messages: msgs.map(m => ({
      id: m.id, threadId: m.threadId, snippet: decodeEntities(m.snippet || ''),
      subject: header(m, 'subject') || '(sans objet)', from: parseFrom(header(m, 'from')),
      time: Number(m.internalDate),
    })),
    error: null,
  };
}

function decodeEntities(s) {
  return s.replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
}

let polling = null;
function poll() {
  if (!polling) polling = doPoll().finally(() => { polling = null; });
  return polling;
}

async function wakeSnoozed() {
  const { snoozed } = await getData();
  const due = snoozed.filter(s => s.until <= Date.now());
  if (!due.length) return;
  for (const s of due) {
    await api(s.email, `/messages/${s.id}/modify`, { method: 'POST', body: JSON.stringify({ addLabelIds: ['INBOX', 'UNREAD'] }) }).catch(() => {});
  }
  await save({ snoozed: snoozed.filter(s => s.until > Date.now()) });
}

async function doPoll() {
  await wakeSnoozed();
  const d = await getData();
  const fresh = [];
  for (const acc of d.accounts) {
    try {
      const res = await fetchAccount(acc.email, d.settings.maxPerAccount);
      const prevSeen = d.seen[acc.email];
      if (prevSeen && d.settings.notify && Date.now() > (d.settings.dndUntil || 0)) {
        const pr = d.prefs[acc.email] || {};
        if (pr.notify !== false) {
          for (const m of res.messages) if (!prevSeen.includes(m.id)) fresh.push({ ...m, email: acc.email, color: pr.color || '' });
        }
      }
      d.seen[acc.email] = res.messages.map(m => m.id);
      d.cache[acc.email] = res;
    } catch (e) {
      d.cache[acc.email] = { ...(d.cache[acc.email] || { unread: 0, messages: [] }), error: e.message };
    }
  }
  await save({ cache: d.cache, seen: d.seen });
  if (fresh.length) await announce(fresh, d.settings);
  await updateBadge();
  chrome.runtime.sendMessage({ type: 'STATE_CHANGED' }).catch(() => {});
}

async function markAllRead(email) {
  const list = await api(email, `/messages?q=${encodeURIComponent('is:unread in:inbox')}&maxResults=500`);
  const ids = (list.messages || []).map(m => m.id);
  if (ids.length) await api(email, '/messages/batchModify', { method: 'POST', body: JSON.stringify({ ids, removeLabelIds: ['UNREAD'] }) });
  await poll();
}

async function setDnd(hours) {
  const { settings } = await getData();
  settings.dndUntil = hours ? Date.now() + hours * 3600000 : 0;
  await save({ settings });
}

async function updateBadge() {
  const { cache, accounts } = await getData();
  const total = accounts.reduce((n, a) => n + ((cache[a.email] && cache[a.email].unread) || 0), 0);
  const needAuth = accounts.some(a => a.needsAuth);
  const { settings } = await getData();
  await chrome.action.setBadgeBackgroundColor({ color: needAuth ? '#d93025' : settings.badgeColor });
  await chrome.action.setBadgeText({ text: needAuth ? '!' : total ? String(total > 999 ? '999+' : total) : '' });
}

// ---------- notifications ----------
async function playSound(name, volume) {
  if (!name || name === 'aucun') return;
  if (!(await chrome.offscreen.hasDocument())) {
    await chrome.offscreen.createDocument({ url: 'offscreen.html', reasons: ['AUDIO_PLAYBACK'], justification: 'Son de notification' }).catch(() => {});
  }
  let src = null;
  if (name.startsWith('x:')) src = chrome.runtime.getURL('sounds/perso/' + name.slice(2) + '.mp3');
  else if (name.startsWith('custom:')) {
    const { customSounds = [] } = await chrome.storage.local.get('customSounds');
    const c = customSounds.find(x => 'custom:' + x.id === name);
    if (c) src = c.data; else name = 'ding';
  }
  chrome.runtime.sendMessage({ type: 'PLAY_SOUND', sound: name, src, volume }).catch(() => {});
}

// The notification window is closed by the extension itself: an unfocused popup window can be
// treated as hidden by Windows, which freezes its own timer and animations.
async function getNotifWin() { return (await chrome.storage.session.get('notifWinId')).notifWinId ?? null; }
async function setNotifWin(id) { await chrome.storage.session.set({ notifWinId: id }); }

async function scheduleNotifClose(sec) {
  await chrome.alarms.clear('notifClose');
  if (!sec) return;
  const when = Date.now() + sec * 1000;
  await chrome.storage.session.set({ notifCloseAt: when });
  setTimeout(closeNotifIfDue, sec * 1000 + 200);
  chrome.alarms.create('notifClose', { when: when + 1500 });
}

async function closeNotifIfDue() {
  const { notifCloseAt = 0, notifHover = false } = await chrome.storage.session.get(['notifCloseAt', 'notifHover']);
  if (notifHover) { setTimeout(closeNotifIfDue, 1500); return; }
  if (Date.now() + 100 < notifCloseAt) { setTimeout(closeNotifIfDue, notifCloseAt - Date.now()); return; }
  await closeNotifWin();
}

async function closeNotifWin() {
  const id = await getNotifWin();
  await chrome.storage.session.set({ notifQueue: [], notifWinId: null, notifHover: false });
  await chrome.alarms.clear('notifClose');
  if (id !== null) await chrome.windows.remove(id).catch(() => {});
}

async function showNotifWindow(queue, s) {
  const h = Math.min(4, queue.length) * 92 + 62, w = 380;
  const existing = await getNotifWin();
  if (existing !== null) {
    try {
      await chrome.windows.update(existing, { height: h });
      chrome.runtime.sendMessage({ type: 'NOTIF_UPDATE' }).catch(() => {});
      await scheduleNotifClose(Number(s.notifDuration) || 0);
      return;
    } catch (_) { await setNotifWin(null); }
  }
  let left = 0, top = 0;
  try {
    const ds = await chrome.system.display.getInfo();
    const disp = ds.find(x => x.isPrimary) || ds[0];
    left = disp.workArea.left + disp.workArea.width - w - 12;
    top = disp.workArea.top + disp.workArea.height - h - 12;
  } catch (_) {}
  const win = await chrome.windows.create({ url: 'notify.html', type: 'popup', width: w, height: h, left, top, focused: false });
  await setNotifWin(win.id);
  await scheduleNotifClose(Number(s.notifDuration) || 0);
}
chrome.windows.onRemoved.addListener(async (id) => {
  if (id === await getNotifWin()) await chrome.storage.session.set({ notifQueue: [], notifWinId: null, notifHover: false });
});

async function announce(list, s) {
  setLang(s.language);
  if (s.soundOn) playSound(s.sound, s.volume);
  if (s.notifStyle === 'windows') {
    for (const m of list.slice(0, 5)) {
      chrome.notifications.create(`${m.email}|${m.id}|${m.threadId}`, {
        type: 'basic', iconUrl: `icons/${s.iconStyle}-128.png`,
        title: `${m.from.name} — ${m.email}`,
        message: m.subject + (s.notifPreview && m.snippet ? '\n' + m.snippet : ''),
        buttons: [{ title: t('Marquer comme lu') }, { title: t('Archiver') }],
        requireInteraction: !s.notifDuration, silent: true,
      });
    }
    return;
  }
  // modern: our own small window in the bottom-right corner
  const { notifQueue = [] } = await chrome.storage.session.get('notifQueue');
  const queue = [...list, ...notifQueue.filter(q => !list.some(m => m.id === q.id))].slice(0, 6);
  await chrome.storage.session.set({ notifQueue: queue });
  await showNotifWindow(queue, s);
}

async function applyIcon() {
  const { settings } = await getData();
  const p = (n) => `icons/${settings.iconStyle}-${n}.png`;
  await chrome.action.setIcon({ path: { 16: p(16), 32: p(32) } }).catch(() => {});
}

const gmailUrl = (email, threadId) =>
  `https://mail.google.com/mail/u/?authuser=${encodeURIComponent(email)}` + (threadId ? `#inbox/${threadId}` : '#inbox');

chrome.notifications.onClicked.addListener((nid) => {
  const [email, , threadId] = nid.split('|');
  chrome.tabs.create({ url: gmailUrl(email, threadId) });
  chrome.notifications.clear(nid);
});
chrome.notifications.onButtonClicked.addListener(async (nid, idx) => {
  const [email, id] = nid.split('|');
  chrome.notifications.clear(nid);
  await doAction(email, id, idx === 0 ? 'read' : 'archive').catch(() => {});
});

// ---------- message actions ----------
async function snooze(email, id, until) {
  await api(email, `/messages/${id}/modify`, { method: 'POST', body: JSON.stringify({ removeLabelIds: ['INBOX'] }) });
  const { snoozed, cache } = await getData();
  snoozed.push({ email, id, until });
  const c = cache[email];
  if (c) { c.messages = c.messages.filter(m => m.id !== id); c.unread = Math.max(0, c.unread - 1); }
  await save({ snoozed, cache });
  await updateBadge();
}

async function doAction(email, id, action) {
  if (action === 'trash') await api(email, `/messages/${id}/trash`, { method: 'POST' });
  else {
    const body = action === 'read' ? { removeLabelIds: ['UNREAD'] }
      : action === 'unread' ? { addLabelIds: ['UNREAD'] }
      : action === 'archive' ? { removeLabelIds: ['INBOX'] }
      : action === 'spam' ? { addLabelIds: ['SPAM'], removeLabelIds: ['INBOX'] }
      : action === 'star' ? { addLabelIds: ['STARRED'] }
      : action === 'unstar' ? { removeLabelIds: ['STARRED'] } : null;
    if (!body) throw new Error('BAD_ACTION');
    await api(email, `/messages/${id}/modify`, { method: 'POST', body: JSON.stringify(body) });
  }
  // update cache right away
  const { cache, seen } = await getData();
  const c = cache[email];
  if (c && ['read', 'archive', 'trash', 'spam'].includes(action)) {
    const before = c.messages.length;
    c.messages = c.messages.filter(m => m.id !== id);
    if (c.messages.length < before) c.unread = Math.max(0, c.unread - 1);
    await save({ cache, seen });
    await updateBadge();
  }
  return true;
}

function b64url(s) {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
  return new TextDecoder('utf-8').decode(Uint8Array.from(bin, c => c.charCodeAt(0)));
}

async function getBody(email, id) {
  const m = await api(email, `/messages/${id}?format=full`);
  let html = '', text = '';
  const attachments = [], inline = [];
  const partHeader = (p, n) => ((p.headers || []).find(h => h.name.toLowerCase() === n) || {}).value || '';
  (function walk(p) {
    if (!p) return;
    const cid = partHeader(p, 'content-id').replace(/^<|>$/g, '');
    if (cid && /^image\//.test(p.mimeType || '') && p.body) inline.push({ cid, mime: p.mimeType, attId: p.body.attachmentId, data: p.body.data });
    else if (p.filename && p.body && p.body.attachmentId) attachments.push(p.filename);
    else if (p.mimeType === 'text/html' && p.body && p.body.data && !html) html = b64url(p.body.data);
    else if (p.mimeType === 'text/plain' && p.body && p.body.data && !text) text = b64url(p.body.data);
    (p.parts || []).forEach(walk);
  })(m.payload);
  // Inline images (src="cid:…") are parts of the message: fetch them and embed them as data: URIs.
  if (html && inline.length) {
    for (const im of inline.slice(0, 20)) {
      try {
        let data = im.data;
        if (!data && im.attId) data = (await api(email, `/messages/${id}/attachments/${im.attId}`)).data;
        if (!data) continue;
        const b64 = data.replace(/-/g, '+').replace(/_/g, '/');
        const esc = im.cid.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        html = html.replace(new RegExp('cid:' + esc, 'gi'), `data:${im.mime};base64,${b64}`);
      } catch (_) { /* skip this image */ }
    }
  }
  return {
    html, text, attachments,
    to: header(m, 'to'), cc: header(m, 'cc'), date: header(m, 'date'),
    from: header(m, 'from'), replyTo: header(m, 'reply-to'), subject: header(m, 'subject'),
    messageId: header(m, 'message-id'), references: header(m, 'references'),
    threadId: m.threadId, starred: (m.labelIds || []).includes('STARRED'),
  };
}

// ---------- sending ----------
function b64utf8(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = ''; bytes.forEach(b => { bin += String.fromCharCode(b); });
  return btoa(bin);
}
const encWord = (s) => /^[\x20-\x7e]*$/.test(s) ? s : `=?UTF-8?B?${b64utf8(s)}?=`;

async function sendMail({ email, to, cc, subject, body, threadId, inReplyTo, references }) {
  const lines = [
    `From: ${email}`, `To: ${to}`, cc ? `Cc: ${cc}` : null,
    `Subject: ${encWord(subject || '')}`, 'MIME-Version: 1.0',
    inReplyTo ? `In-Reply-To: ${inReplyTo}` : null,
    inReplyTo ? `References: ${(references ? references + ' ' : '') + inReplyTo}` : null,
    'Content-Type: text/plain; charset="UTF-8"', 'Content-Transfer-Encoding: base64', '',
    b64utf8(body || '').replace(/.{76}/g, '$&\r\n'),
  ].filter(l => l !== null).join('\r\n');
  const raw = b64utf8(lines).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  await api(email, '/messages/send', { method: 'POST', body: JSON.stringify(threadId ? { raw, threadId } : { raw }) });
  return true;
}

// ---------- wiring ----------
chrome.runtime.onMessage.addListener((msg, _s, reply) => {
  (async () => {
    switch (msg.type) {
      case 'GET_STATE': { const d = await getData(); return { accounts: d.accounts.map(a => ({ email: a.email, needsAuth: !!a.needsAuth })), cache: d.cache, prefs: d.prefs, snoozedCount: d.snoozed.length, hasClientId: !!d.settings.clientId, dndUntil: d.settings.dndUntil || 0 }; }
      case 'REFRESH': await poll(); return { ok: true };
      case 'ADD_ACCOUNT': return { email: await addAccount() };
      case 'RECONNECT': return { email: await addAccount(msg.email) };
      case 'REMOVE_ACCOUNT': await removeAccount(msg.email); return { ok: true };
      case 'ACTION': await doAction(msg.email, msg.id, msg.action); return { ok: true };
      case 'SNOOZE': await snooze(msg.email, msg.id, msg.until); return { ok: true };
      case 'SET_PREF': {
        const { prefs } = await getData();
        prefs[msg.email] = { ...(prefs[msg.email] || {}), ...msg.patch };
        await save({ prefs }); return { ok: true };
      }
      case 'GET_BODY': return await getBody(msg.email, msg.id);
      case 'SEND': await sendMail(msg); return { ok: true };
      case 'MARK_ALL_READ': await markAllRead(msg.email); return { ok: true };
      case 'SET_DND': await setDnd(msg.hours); return { ok: true };
      case 'OPEN': await chrome.tabs.create({ url: gmailUrl(msg.email, msg.threadId) }); return { ok: true };
      case 'SETTINGS_CHANGED': await schedule(); await applyIcon(); await updateBadge(); return { ok: true };
      case 'TEST_SOUND': await playSound(msg.sound, msg.volume); return { ok: true };
      case 'TEST_NOTIF': {
        const s = { ...(await getData()).settings, soundOn: msg.withSound };
        setLang(s.language);
        await announce([{ id: 'test' + Date.now(), threadId: '', email: 'test@gmail.com', subject: t('Ceci est une notification de test'),
          snippet: t('Voici à quoi ressembleront tes notifications.'), from: { name: 'MultiGmail', address: '' }, time: Date.now() }], s);
        return { ok: true };
      }
      case 'NOTIF_DONE': await closeNotifWin(); return { ok: true };
      case 'NOTIF_HOVER': {
        const patch = { notifHover: !!msg.on };
        if (!msg.on) {
          const { notifCloseAt = 0 } = await chrome.storage.session.get('notifCloseAt');
          if (notifCloseAt) patch.notifCloseAt = Math.max(notifCloseAt, Date.now() + 3000);
          setTimeout(closeNotifIfDue, 3100);
        }
        await chrome.storage.session.set(patch); return { ok: true };
      }
    }
  })().then(reply, (e) => reply({ error: e.message }));
  return true;
});

async function schedule() {
  const { settings } = await getData();
  await chrome.alarms.clear('poll');
  chrome.alarms.create('poll', { periodInMinutes: Math.max(0.5, Number(settings.interval) || 1) });
}
chrome.alarms.onAlarm.addListener(a => { if (a.name === 'poll') poll(); else if (a.name === 'notifClose') closeNotifIfDue(); });
chrome.runtime.onInstalled.addListener(() => { schedule(); applyIcon(); poll(); });
chrome.runtime.onStartup.addListener(() => { schedule(); applyIcon(); poll(); });
