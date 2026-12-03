// MultiGmail — options (auto-save)
const $ = (id) => document.getElementById(id);
let s;

const THEMES = [
  ['gmail-dark', 'Gmail sombre', ['#1f1f1f', '#2d2e30', '#8ab4f8']],
  ['gmail-light', 'Gmail clair', ['#ffffff', '#f1f3f4', '#1a73e8']],
  ['nuit', 'Nuit bleue', ['#0f172a', '#1e293b', '#38bdf8']],
  ['amoled', 'Noir AMOLED', ['#000000', '#121212', '#8ab4f8']],
  ['violet', 'Violet', ['#1a1530', '#262043', '#b39dff']],
  ['foret', 'Forêt', ['#102019', '#17302a', '#5eead4']],
];
const ICONS = [['bleu', 'Bleu'], ['rouge', 'Rouge'], ['vert', 'Vert'], ['violet', 'Violet'], ['orange', 'Orange'], ['noir', 'Noir'], ['blanc', 'Blanc']];

function buildChoices() {
  for (const [v, label, cols] of THEMES) {
    const c = document.createElement('div'); c.className = 'choice'; c.dataset.value = v;
    const sw = document.createElement('div'); sw.className = 'swatch';
    cols.forEach((col, i) => { const x = document.createElement('i'); x.style.background = col; if (i === 2) x.style.flex = '.3'; sw.appendChild(x); });
    c.append(sw, t(label)); $('themes').appendChild(c);
  }
  for (const [v, label] of ICONS) {
    const c = document.createElement('div'); c.className = 'choice'; c.dataset.value = v;
    const img = document.createElement('img'); img.src = `icons/${v}-48.png`; img.alt = '';
    c.append(img, t(label)); $('icons').appendChild(c);
  }
}

async function save(patch) {
  s = { ...s, ...patch };
  await chrome.storage.local.set({ settings: s });
  await chrome.runtime.sendMessage({ type: 'SETTINGS_CHANGED' }).catch(() => {});
  refresh();
  const b = $('savebar'); b.classList.add('show'); clearTimeout(save._t); save._t = setTimeout(() => b.classList.remove('show'), 1400);
}

function refresh() {
  applyTheme(s);
  $('logo').src = `icons/${s.iconStyle}-48.png`;
  document.querySelectorAll('[data-key]').forEach((e) => {
    const v = s[e.dataset.key];
    if (e.type === 'checkbox') e.checked = !!v; else if (document.activeElement !== e) e.value = String(v);
  });
  document.querySelectorAll('[data-choice]').forEach((g) => {
    g.querySelectorAll('.choice').forEach((c) => c.classList.toggle('sel', c.dataset.value === s[g.dataset.choice]));
  });
  $('accent-default').checked = !s.accent;
  $('accent').disabled = !s.accent;
  $('accent').value = s.accent || getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#8ab4f8';
  $('vol-label').textContent = s.volume + ' %';
  const dnd = s.dndUntil > Date.now();
  $('dnd-label').textContent = dnd
    ? t('En pause jusqu\'à {h}', { h: new Date(s.dndUntil).toLocaleTimeString(LOCALE(), { hour: '2-digit', minute: '2-digit' }) })
    : t('Notifications actives');
}

// ---------- custom sounds ----------
async function getMySounds() { return (await chrome.storage.local.get('customSounds')).customSounds || []; }

async function renderMySounds() {
  const list = await getMySounds();
  const grp = $('my-group'); grp.textContent = '';
  grp.hidden = !list.length;
  const box = $('my-sounds'); box.textContent = '';
  if (!list.length) box.textContent = t('Aucun son importé.');
  for (const snd of list) {
    const o = document.createElement('option'); o.value = 'custom:' + snd.id; o.textContent = snd.name; grp.appendChild(o);
    const row = document.createElement('div'); row.className = 'acc';
    const play = document.createElement('button'); play.className = 'ghost'; play.textContent = '▶';
    play.onclick = () => chrome.runtime.sendMessage({ type: 'TEST_SOUND', sound: 'custom:' + snd.id, volume: s.volume });
    const name = document.createElement('div'); name.className = 'name'; name.textContent = snd.name;
    const use = document.createElement('button'); use.className = 'ghost'; use.textContent = t('Utiliser');
    use.onclick = () => save({ sound: 'custom:' + snd.id, soundOn: true });
    const del = document.createElement('button'); del.className = 'ghost'; del.textContent = t('Supprimer');
    del.onclick = async () => {
      await chrome.storage.local.set({ customSounds: (await getMySounds()).filter(x => x.id !== snd.id) });
      if (s.sound === 'custom:' + snd.id) await save({ sound: 'ding' });
      renderMySounds();
    };
    row.append(play, name, use, del); box.appendChild(row);
  }
  $('sound').value = s.sound;
}

const readAsDataURL = (f) => new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = ko; r.readAsDataURL(f); });

$('import-sounds').onclick = () => $('sound-files').click();
$('sound-files').onchange = async (e) => {
  const list = await getMySounds();
  const skipped = [];
  for (const f of e.target.files) {
    if (f.size > 3 * 1024 * 1024) { skipped.push(f.name); continue; }
    const name = f.name.replace(/\.[^.]+$/, '').replace(/^[0-9a-f]{8}-/, '').replace(/[_-]+/g, ' ');
    list.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name, data: await readAsDataURL(f) });
  }
  await chrome.storage.local.set({ customSounds: list });
  e.target.value = '';
  renderMySounds();
  if (skipped.length) alert(t('Trop volumineux (plus de 3 Mo) : {f}', { f: skipped.join(', ') }));
};

const PALETTE = ['#8ab4f8', '#f28b82', '#81c995', '#fdd663', '#c58af9', '#78d9ec', '#fcad70', '#ff8bcb'];
async function renderAccounts() {
  const { accounts = [], prefs = {} } = await chrome.storage.local.get(['accounts', 'prefs']);
  const box = $('accounts'); box.textContent = '';
  if (!accounts.length) { box.textContent = t('Aucun compte pour l\'instant.'); return; }
  accounts.forEach((a, i) => {
    const pr = { color: PALETTE[i % PALETTE.length], notify: true, ...(prefs[a.email] || {}) };
    const setPref = (patch) => chrome.runtime.sendMessage({ type: 'SET_PREF', email: a.email, patch });
    const row = document.createElement('div'); row.className = 'acc';
    const av = document.createElement('div'); av.className = 'av'; av.textContent = a.email.charAt(0).toUpperCase();
    av.style.background = pr.color; av.style.color = '#202124';
    const name = document.createElement('div'); name.className = 'name'; name.textContent = a.email;
    if (a.needsAuth) { const b = document.createElement('div'); b.className = 'bad'; b.textContent = t('Déconnecté'); name.appendChild(b); }
    const col = document.createElement('input'); col.type = 'color'; col.value = pr.color; col.title = t('Couleur du compte');
    col.onchange = () => { av.style.background = col.value; setPref({ color: col.value }); };
    const nt = document.createElement('label'); nt.className = 'switch'; nt.title = t('Notifications pour ce compte');
    const cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = pr.notify !== false;
    cb.onchange = () => setPref({ notify: cb.checked });
    nt.append(cb, document.createElement('span'));
    const ntl = document.createElement('small'); ntl.textContent = '🔔'; ntl.style.color = 'var(--muted)';
    row.append(av, name, col, ntl, nt);
    if (a.needsAuth) {
      const rc = document.createElement('button'); rc.className = 'ghost'; rc.textContent = t('Reconnecter');
      rc.onclick = () => chrome.runtime.sendMessage({ type: 'RECONNECT', email: a.email });
      row.appendChild(rc);
    }
    const rm = document.createElement('button'); rm.className = 'ghost'; rm.textContent = t('Retirer');
    rm.onclick = async () => { if (confirm(t('Retirer {e} ?', { e: a.email }))) await chrome.runtime.sendMessage({ type: 'REMOVE_ACCOUNT', email: a.email }); };
    row.appendChild(rm);
    box.appendChild(row);
  });
}

function showTab(name) {
  document.querySelectorAll('nav button').forEach((b) => b.classList.toggle('active', b.dataset.tab === name));
  document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('active', t.id === 'tab-' + name));
  location.hash = name;
}

// ---------- wiring ----------
document.querySelectorAll('nav button').forEach((b) => { b.onclick = () => showTab(b.dataset.tab); });
document.querySelectorAll('[data-key]').forEach((e) => {
  const ev = e.type === 'checkbox' || e.tagName === 'SELECT' || e.type === 'color' ? 'change' : e.type === 'range' ? 'input' : 'change';
  e.addEventListener(ev, () => {
    let v = e.type === 'checkbox' ? e.checked : e.value;
    if (e.hasAttribute('data-num')) v = Number(v);
    if (typeof v === 'string') v = v.trim();
    save({ [e.dataset.key]: v }).then(() => { if (e.dataset.key === 'language') location.reload(); });
  });
});
document.addEventListener('click', (e) => {
  const c = e.target.closest('.choice'); if (!c) return;
  save({ [c.parentElement.dataset.choice]: c.dataset.value });
});
$('accent-default').onchange = (e) => save({ accent: e.target.checked ? '' : $('accent').value });
$('accent').onchange = (e) => save({ accent: e.target.value });
$('copy-redirect').onclick = () => { navigator.clipboard.writeText($('redirect').textContent); $('copy-redirect').textContent = t('Copié ✓'); };
$('test-sound').onclick = () => chrome.runtime.sendMessage({ type: 'TEST_SOUND', sound: s.sound, volume: s.volume });
$('test-notif').onclick = () => chrome.runtime.sendMessage({ type: 'TEST_NOTIF', withSound: s.soundOn });
$('add-account').onclick = async () => {
  if (!s.clientId) { showTab('cle'); alert(t('Colle d\'abord ton ID client Google.')); return; }
  const r = await chrome.runtime.sendMessage({ type: 'ADD_ACCOUNT' });
  if (r && r.error) alert(t('Ajout impossible : {e}', { e: r.error }));
};
document.querySelectorAll('[data-dnd]').forEach((b) => {
  b.onclick = async () => { await chrome.runtime.sendMessage({ type: 'SET_DND', hours: Number(b.dataset.dnd) }); s = await loadSettings(); refresh(); };
});
chrome.storage.onChanged.addListener((c) => { if (c.accounts) renderAccounts(); });

(async () => {
  $('redirect').textContent = chrome.identity.getRedirectURL();
  s = await loadSettings();
  applyTheme(s);
  buildChoices();
  translateDOM();
  refresh();
  renderAccounts();
  renderMySounds();
  const h = location.hash.slice(1) === 'sons' ? 'notifs' : location.hash.slice(1);
  showTab(h || (s.clientId ? 'comptes' : 'cle'));
})();
