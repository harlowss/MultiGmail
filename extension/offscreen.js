// Plays notification sounds (service workers cannot play audio).
chrome.runtime.onMessage.addListener((m) => {
  if (m.type !== 'PLAY_SOUND') return;
  const a = new Audio(m.src || chrome.runtime.getURL('sounds/' + m.sound + '.wav'));
  a.volume = Math.max(0, Math.min(1, (m.volume ?? 70) / 100));
  a.onerror = () => { const d = new Audio(chrome.runtime.getURL('sounds/ding.wav')); d.volume = a.volume; d.play().catch(() => {}); };
  a.play().catch(() => {});
});
