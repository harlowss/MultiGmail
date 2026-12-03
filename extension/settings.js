// Shared defaults + theme application (popup, notify window, options).
const DEFAULTS = {
  clientId: '', interval: 1,
  // notifications
  notify: true, notifStyle: 'modern', notifDuration: 10, notifPreview: true,
  soundOn: true, sound: 'ding', volume: 50, dndUntil: 0,
  // appearance
  theme: 'gmail-dark', accent: '', iconStyle: 'bleu', badgeColor: '#1a73e8', density: 'confort',
  // reading
  language: 'auto',
  maxPerAccount: 25, alwaysImages: false, markReadOnPreview: false, markReadOnReply: true,
};
async function loadSettings() {
  const { settings } = await chrome.storage.local.get('settings');
  return { ...DEFAULTS, ...(settings || {}) };
}
function applyTheme(s) {
  if (typeof setLang === 'function') setLang(s.language);
  document.documentElement.setAttribute('data-theme', s.theme);
  if (s.accent) document.documentElement.style.setProperty('--accent', s.accent);
  else document.documentElement.style.removeProperty('--accent');
  document.body && document.body.classList.toggle('compact', s.density === 'compact');
}
