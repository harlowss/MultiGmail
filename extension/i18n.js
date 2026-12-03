// MultiGmail — i18n (French is the source language; English dictionary keyed by the French text)
const I18N_EN = {
  // header / popup
  'Actualiser': 'Refresh', 'Nouveau': 'New', '+ Compte': '+ Account', 'Ajouter un compte': 'Add an account', 'Paramètres': 'Settings',
  'Ne pas déranger': 'Do not disturb', 'Rechercher (expéditeur, objet…)   /': 'Search (sender, subject…)   /',
  '← Retour': '← Back', 'Répondre': 'Reply', 'Gmail': 'Gmail', 'Favori': 'Star', 'Spam': 'Spam', 'Lu': 'Read',
  'Archiver': 'Archive', 'Supprimer': 'Delete', 'Plus tard': 'Snooze', 'Afficher les images': 'Show images',
  'Dans 1 heure': 'In 1 hour', 'Dans 3 heures': 'In 3 hours', 'Ce soir (18 h)': 'This evening (6 pm)',
  'Demain (8 h)': 'Tomorrow (8 am)', 'Lundi (8 h)': 'Monday (8 am)',
  'Nouveau message': 'New message', 'À (séparer par des virgules)': 'To (comma separated)', 'Cc': 'Cc', 'Objet': 'Subject',
  'Message': 'Message', 'Annuler': 'Cancel', 'Envoyer': 'Send',
  'Ajoute d\'abord ta clé Google dans les paramètres (⚙).': 'First add your Google key in the settings (⚙).',
  'Connexion expirée : clique sur « Reconnecter ».': 'Session expired: click “Reconnect”.',
  'Erreur : {e}': 'Error: {e}',
  'Bienvenue ! Ouvre les paramètres (⚙) pour coller ta clé Google, puis ajoute tes comptes avec « + Compte ».':
    'Welcome! Open the settings (⚙) to paste your Google key, then add your accounts with “+ Account”.',
  'Aucun compte. Clique sur « + Compte » pour en ajouter (autant que tu veux).': 'No accounts yet. Click “+ Account” to add as many as you like.',
  'Replier / déplier': 'Collapse / expand', 'Ouvrir la boîte dans un onglet': 'Open the inbox in a tab',
  'Tout lu': 'All read', 'Marquer tous les mails non lus de ce compte comme lus': 'Mark all unread emails of this account as read',
  'Tout est marqué comme lu': 'Everything marked as read', 'Déconnecté': 'Signed out', 'Reconnecter': 'Reconnect',
  '+ {n} autres non lus dans Gmail': '+ {n} more unread in Gmail',
  'Aucun mail ne correspond à « {q} ».': 'No email matches “{q}”.',
  'Raccourcis : J/K naviguer · Entrée ouvrir · E archiver · # supprimer · L lu · P plus tard · / chercher':
    'Shortcuts: J/K move · Enter open · E archive · # delete · L read · P snooze · / search',
  'Marqué comme lu': 'Marked as read', 'Archivé': 'Archived', 'Supprimé': 'Deleted', 'Signalé comme spam': 'Reported as spam',
  'Ajouté aux favoris': 'Starred', 'Retiré des favoris': 'Unstarred', 'Chargement…': 'Loading…',
  'À : {to}': 'To: {to}', 'Le {date}, {from} a écrit :': 'On {date}, {from} wrote:', '(message vide)': '(empty message)',
  'Indique au moins un destinataire.': 'Enter at least one recipient.', 'Message envoyé': 'Message sent',
  'Ajoute d\'abord un compte.': 'Add an account first.',
  'Marquer les {n} mails non lus de {email} comme lus ?': 'Mark the {n} unread emails of {email} as read?',
  'Ne pas déranger jusqu\'à {h} (clic pour réactiver)': 'Do not disturb until {h} (click to turn back on)',
  'Ne pas déranger pendant 1 heure': 'Do not disturb for 1 hour', 'Notifications réactivées': 'Notifications back on',
  'Ne pas déranger : 1 heure': 'Do not disturb: 1 hour', 'Reporté au {d}': 'Snoozed until {d}',
  'Compte ajouté : {e}': 'Account added: {e}',
  // notify window / background
  'Nouveau mail': 'New email', '{n} nouveaux mails': '{n} new emails', 'Fermer': 'Close', 'Nouveaux mails': 'New emails',
  'Marquer comme lu': 'Mark as read', 'Ceci est une notification de test': 'This is a test notification',
  'Voici à quoi ressembleront tes notifications.': 'This is what your notifications will look like.',
  // options — nav & headings
  'MultiGmail — Paramètres': 'MultiGmail — Settings', '🔑 Clé Google': '🔑 Google key', '👤 Comptes': '👤 Accounts',
  '🔔 Notifications': '🔔 Notifications', '🎵 Sons': '🎵 Sounds', '🎨 Apparence': '🎨 Appearance', '📖 Lecture': '📖 Reading',
  'Clé Google': 'Google key', 'Comptes': 'Accounts', 'Notifications': 'Notifications', 'Sons': 'Sounds', 'Apparence': 'Appearance', 'Lecture': 'Reading',
  'À faire une seule fois. Elle permet à l\'extension de lire tes boîtes Gmail, gratuitement.': 'Done once. It lets the extension read your Gmail inboxes, for free.',
  'Créer la clé (≈ 10 min)': 'Create the key (≈ 10 min)', 'Ouvre': 'Open', 'et crée un projet (ex. « MultiGmail »).': 'and create a project (e.g. “MultiGmail”).',
  '« API et services » → « Bibliothèque » →': '“APIs & Services” → “Library” →', 'Gmail API': 'Gmail API', '→ « Activer ».': '→ “Enable”.',
  '« Écran de consentement OAuth » (ou « Google Auth Platform ») → type': '“OAuth consent screen” (or “Google Auth Platform”) → type',
  'Externe': 'External', '→ nom + ton e-mail → dans « Audience / Utilisateurs test », ajoute': '→ name + your email → in “Audience / Test users”, add',
  'chacune de tes adresses Gmail': 'each of your Gmail addresses',
  '« Identifiants » → « Créer des identifiants » → « ID client OAuth » → type': '“Credentials” → “Create credentials” → “OAuth client ID” → type',
  'Application Web': 'Web application', '« URI de redirection autorisés » → colle :': '“Authorized redirect URIs” → paste:', 'Copier': 'Copy',
  'Crée, puis copie l\'': 'Create it, then copy the', 'ID client': 'client ID', 'et colle-le ci-dessous.': 'and paste it below.',
  'Se termine par .apps.googleusercontent.com': 'Ends with .apps.googleusercontent.com',
  'Aucune limite : ajoute toutes tes adresses Gmail.': 'No limit: add all your Gmail addresses.', 'Tes comptes': 'Your accounts',
  'Couleur de chaque compte (liste et notifications) et 🔔 pour activer ou couper ses notifications.': 'Color of each account (list and notifications) and 🔔 to turn its notifications on or off.',
  '+ Ajouter un compte': '+ Add an account', 'Vérification': 'Checking', 'Vérifier les nouveaux mails toutes les': 'Check for new emails every',
  '30 secondes': '30 seconds', '1 minute': '1 minute', '2 minutes': '2 minutes', '5 minutes': '5 minutes', '15 minutes': '15 minutes',
  'Comment être prévenu des nouveaux mails.': 'How to be alerted about new emails.', 'Général': 'General',
  'Afficher une notification pour chaque nouveau mail': 'Show a notification for each new email',
  'Afficher le début du message': 'Show the beginning of the message', 'Sinon seulement l\'expéditeur et l\'objet': 'Otherwise only the sender and subject',
  'Style': 'Style', '« Moderne » suit le thème et la couleur choisis dans Apparence.': '“Modern” follows the theme and color chosen in Appearance.',
  'Moderne': 'Modern', 'Windows': 'Windows', 'Durée d\'affichage': 'Display time', '5 secondes': '5 seconds', '10 secondes': '10 seconds',
  '20 secondes': '20 seconds', 'Jusqu\'à ce que je la ferme': 'Until I close it', 'Aperçu': 'Preview', 'Tester la notification': 'Test the notification',
  'Le son joué à l\'arrivée d\'un mail.': 'The sound played when an email arrives.', 'Son': 'Sound', 'Jouer un son': 'Play a sound',
  'Choix du son': 'Sound', '▶ Écouter': '▶ Listen', 'Volume': 'Volume', 'Doux': 'Soft', 'Ding': 'Ding', 'Ding-dong': 'Ding-dong',
  'Carillon': 'Chime', 'Bulle': 'Bubble', 'Goutte': 'Drop', 'Fantasy': 'Fantasy', 'Magie': 'Magic', 'Harpe': 'Harp', 'Fée': 'Fairy',
  'Orbe de cristal': 'Crystal orb', 'Cor elfique': 'Elven horn', 'Rune': 'Rune', 'Mes sons': 'My sounds', 'Sons importés': 'Imported sounds',
  'Importe tes propres fichiers (MP3, WAV, OGG, 3 Mo max chacun). Ils restent sur ton PC et apparaissent dans « Choix du son ».':
    'Import your own files (MP3, WAV, OGG, 3 MB max each). They stay on your PC and appear in “Sound”.',
  '+ Importer des sons': '+ Import sounds', 'Aucun son importé.': 'No imported sounds.', 'Utiliser': 'Use',
  'Trop volumineux (plus de 3 Mo) : {f}': 'Too large (over 3 MB): {f}',
  'Aussi disponible avec le bouton 🔔 de la fenêtre de l\'extension.': 'Also available with the 🔔 button in the extension window.',
  'Notifications actives': 'Notifications on', '1 h': '1 h', '3 h': '3 h', '8 h': '8 h', 'Réactiver': 'Turn back on',
  'En pause jusqu\'à {h}': 'Paused until {h}',
  'Thème de la fenêtre, des notifications et de cette page.': 'Theme of the window, notifications and this page.', 'Thème': 'Theme',
  'Couleur d\'accent': 'Accent color', 'Boutons, bordure des notifications, compteurs.': 'Buttons, notification border, counters.',
  'Utiliser la couleur du thème': 'Use the theme color', 'Couleur personnalisée': 'Custom color', 'Icône': 'Icon',
  'Couleur du compteur sur l\'icône': 'Counter color on the icon', 'Densité': 'Density', 'Affichage de la liste': 'List display',
  'Confortable (avec aperçu)': 'Comfortable (with preview)', 'Compact': 'Compact',
  'Comportement à l\'ouverture et après les actions.': 'Behavior when opening and after actions.',
  'À l\'ouverture d\'un mail': 'When opening an email', 'Désactivé : le mail reste dans la liste tant que tu ne le traites pas': 'Off: the email stays in the list until you deal with it',
  'Après avoir répondu': 'After replying', 'Affichage des mails': 'Email display', 'Toujours afficher les images': 'Always show images',
  'Désactivé : bouton « Afficher les images » (protège ta vie privée)': 'Off: “Show images” button (protects your privacy)',
  'Nombre de mails affichés par compte': 'Emails shown per account', 'Enregistré ✓': 'Saved ✓',
  'Gmail sombre': 'Gmail dark', 'Gmail clair': 'Gmail light', 'Nuit bleue': 'Midnight blue', 'Noir AMOLED': 'AMOLED black',
  'Violet': 'Violet', 'Forêt': 'Forest', 'Bleu': 'Blue', 'Rouge': 'Red', 'Vert': 'Green', 'Orange': 'Orange', 'Noir': 'Black', 'Blanc': 'White',
  'Aucun compte pour l\'instant.': 'No accounts yet.', 'Couleur du compte': 'Account color', 'Notifications pour ce compte': 'Notifications for this account',
  'Retirer': 'Remove', 'Retirer {e} ?': 'Remove {e}?', 'Copié ✓': 'Copied ✓', 'Colle d\'abord ton ID client Google.': 'Paste your Google client ID first.',
  'Ajout impossible : {e}': 'Could not add: {e}', 'Langue': 'Language', 'Langue de l\'extension': 'Extension language',
  'Automatique (langue d\'Edge)': 'Automatic (browser language)',
  '🔔 Notifications et sons': '🔔 Notifications & sounds', 'Notifications et sons': 'Notifications & sounds',
  'Comment être prévenu des nouveaux mails, et avec quel son.': 'How to be alerted about new emails, and with which sound.',
  'Tous tes comptes Gmail, tes notifications et tes réglages au même endroit.': 'All your Gmail accounts, notifications and settings in one place.',
};

let LANG = 'fr';
function setLang(pref) {
  LANG = pref === 'en' || pref === 'fr' ? pref
    : ((typeof navigator !== 'undefined' && navigator.language) || 'fr').toLowerCase().startsWith('fr') ? 'fr' : 'en';
}
const LOCALE = () => (LANG === 'en' ? 'en-US' : 'fr-FR');
function t(fr, vars) {
  let s = LANG === 'en' && I18N_EN[fr] !== undefined ? I18N_EN[fr] : fr;
  if (vars) for (const k in vars) s = s.split('{' + k + '}').join(vars[k]);
  return s;
}
function translateDOM(root) {
  if (LANG === 'fr' || typeof document === 'undefined') return;
  root = root || document;
  const walker = document.createTreeWalker(root.body || root, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  for (const n of nodes) {
    if (n.parentElement && /SCRIPT|STYLE/.test(n.parentElement.tagName)) continue;
    const key = n.nodeValue.replace(/\s+/g, ' ').trim();
    if (key && I18N_EN[key] !== undefined) {
      const lead = n.nodeValue.match(/^\s*/)[0], trail = n.nodeValue.match(/\s*$/)[0];
      n.nodeValue = lead + I18N_EN[key] + trail;
    }
  }
  (root.querySelectorAll ? root : document).querySelectorAll('[title],[placeholder],[alt],optgroup[label]').forEach((e) => {
    for (const a of ['title', 'placeholder', 'alt', 'label']) {
      const v = e.getAttribute(a);
      if (v && I18N_EN[v.trim()] !== undefined) e.setAttribute(a, I18N_EN[v.trim()]);
    }
  });
  if (document.title && I18N_EN[document.title]) document.title = I18N_EN[document.title];
  document.documentElement.lang = LANG;
}
