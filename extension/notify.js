// MultiGmail — modern notification window
const $ = (id) => document.getElementById(id);
let settings, timer = null, remaining = 0, paused = false;

function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }

async function render() {
  const { notifQueue = [] } = await chrome.storage.session.get('notifQueue');
  if (!notifQueue.length) return done();
  $('title').textContent = notifQueue.length > 1 ? t('{n} nouveaux mails', { n: notifQueue.length }) : t('Nouveau mail');
  const box = $('items'); box.textContent = '';
  for (const m of notifQueue.slice(0, 4)) {
    const it = el('div', 'item');
    if (m.color) it.style.setProperty('--accent', m.color);
    const av = el('div', 'av', (m.from.name || '?').trim().charAt(0).toUpperCase());
    if (m.color) av.style.color = '#202124';
    it.appendChild(av);
    const t = el('div', 'txt');
    const l1 = el('div', 'l1');
    l1.append(el('span', 'from', m.from.name), el('span', 'chip', m.email));
    t.append(l1, el('div', 'subj', m.subject));
    if (settings.notifPreview && m.snippet) t.appendChild(el('div', 'snip', m.snippet));
    if (!m.id.startsWith('test')) {
      const b = el('div', 'btns');
      for (const [label, action] of [['Lu', 'read'], ['Archiver', 'archive'], ['Supprimer', 'trash']]) {
        const btn = el('button', '', t(label));
        btn.onclick = async (e) => { e.stopPropagation(); await chrome.runtime.sendMessage({ type: 'ACTION', email: m.email, id: m.id, action }); remove(m.id); };
        b.appendChild(btn);
      }
      t.appendChild(b);
      it.onclick = () => { chrome.runtime.sendMessage({ type: 'OPEN', email: m.email, threadId: m.threadId }); remove(m.id); };
    }
    it.appendChild(t);
    box.appendChild(it);
  }
  startTimer();
}

async function remove(id) {
  const { notifQueue = [] } = await chrome.storage.session.get('notifQueue');
  await chrome.storage.session.set({ notifQueue: notifQueue.filter(m => m.id !== id) });
  render();
}

function startTimer() {
  clearInterval(timer);
  const total = Number(settings.notifDuration) || 0;
  if (!total) { $('bar').style.display = 'none'; return; }
  const draw = async () => {
    const { notifCloseAt = Date.now() + total * 1000 } = await chrome.storage.session.get('notifCloseAt');
    const left = Math.max(0, notifCloseAt - Date.now());
    $('bar').style.transform = `scaleX(${Math.min(1, left / (total * 1000))})`;
  };
  draw();
  timer = setInterval(draw, 200);
}

function done() { clearInterval(timer); chrome.runtime.sendMessage({ type: 'NOTIF_DONE' }).catch(() => window.close()); }

document.body.onmouseenter = () => { chrome.runtime.sendMessage({ type: 'NOTIF_HOVER', on: true }).catch(() => {}); };
document.body.onmouseleave = () => { chrome.runtime.sendMessage({ type: 'NOTIF_HOVER', on: false }).catch(() => {}); };
$('close').onclick = done;
chrome.runtime.onMessage.addListener((m) => { if (m.type === 'NOTIF_UPDATE') render(); });

(async () => {
  settings = await loadSettings();
  applyTheme(settings);
  translateDOM();
  $('logo').src = `icons/${settings.iconStyle}-32.png`;
  render();
})();
