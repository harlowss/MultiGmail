<p align="center"><img src="docs/banner.png" alt="MultiGmail" width="100%"></p>

# MultiGmail

🇫🇷 Français · [🇺🇸 English](README.md)

**Tous tes comptes Gmail dans une seule extension pour Edge et Chrome.** Gratuite, open source, sans publicité et **sans limite de comptes**.

Tu jongles entre plusieurs adresses Gmail ? MultiGmail les surveille toutes en même temps, te prévient à chaque nouveau mail avec une notification moderne et un son au choix, et te permet de lire, répondre, archiver ou supprimer sans ouvrir Gmail.

## ✨ Fonctionnalités

| | |
|---|---|
| 👥 **Comptes illimités** | Ajoute autant d'adresses Gmail que tu veux, chacune avec sa couleur |
| 🔔 **Notifications modernes** | Cartes aux couleurs du compte, avec Lu / Archiver / Supprimer, ou notifications Windows classiques |
| 🎵 **12 sons + les tiens** | 6 sons doux, 6 sons fantasy, et import de tes propres fichiers MP3/WAV |
| 📖 **Aperçu sans marquer comme lu** | Le mail reste dans la liste tant que tu ne l'as pas traité, images bloquées par défaut |
| ✉️ **Répondre et écrire** | Réponse dans le fil, nouveau message avec choix du compte d'envoi |
| ⏰ **Plus tard** | Reporte un mail à dans 1 h, ce soir, demain ou lundi : il revient non lu |
| 🔍 **Recherche** | Filtre instantané par expéditeur, objet ou contenu sur tous les comptes |
| 🎨 **6 thèmes, 7 icônes** | Gmail sombre / clair, Nuit bleue, Noir AMOLED, Violet, Forêt, couleur d'accent libre |
| ⌨️ **Raccourcis clavier** | J/K, Entrée, E, #, L, P, R, / et Échap |
| 🌍 **Français / English** | Langue de l'interface : automatique ou au choix dans les paramètres |
| 🌙 **Ne pas déranger** | Coupe les notifications 1 h, 3 h ou 8 h, ou par compte |

<p align="center">
  <img src="docs/popup.png" width="49%" alt="Fenêtre de l'extension">
  <img src="docs/notification.png" width="40%" alt="Notification moderne">
</p>
<p align="center">
  <img src="docs/options-apparence.png" width="49%" alt="Paramètres - Apparence">
  <img src="docs/options-sons.png" width="49%" alt="Paramètres - Notifications et sons">
</p>

## 🚀 Installation

1. Télécharge ce dépôt (**Code → Download ZIP**) et décompresse-le dans un dossier que tu garderas, par exemple `Documents\MultiGmail`.
2. Ouvre `edge://extensions` (ou `chrome://extensions`) et active le **Mode développeur**.
3. Clique sur **Charger l'extension décompressée** et choisis le dossier `extension`.

## 🔑 Créer ta clé Google (une seule fois, ~10 min)

Pour lire Gmail gratuitement et sans serveur, chaque utilisateur utilise sa propre clé Google. L'extension te guide pas à pas dans **⚙ Paramètres → Clé Google** :

1. Sur [console.cloud.google.com](https://console.cloud.google.com), crée un projet.
2. Active **Gmail API** (API et services → Bibliothèque).
3. Configure l'**écran de consentement OAuth** en type **Externe**, puis ajoute chacune de tes adresses Gmail dans **Utilisateurs test**.
4. Crée un **ID client OAuth** de type **Application Web** avec comme URI de redirection :
   ```
   https://gngppkpffbppgjppgekglddfegmbmjph.chromiumapp.org/
   ```
5. Colle l'**ID client** dans les paramètres de l'extension, puis clique sur **+ Compte**.

> À la connexion, Google affiche « Google n'a pas validé cette application » : c'est normal, c'est ta propre application. Clique sur **Continuer**.

## 🔒 Vie privée

- Aucun serveur : l'extension parle directement à l'API Gmail de Google depuis ton navigateur.
- Tes mails, tes jetons de connexion et tes réglages restent dans ton navigateur.
- Seule permission demandée à Google : `gmail.modify` (lire, marquer comme lu, archiver, supprimer, envoyer).

## 🛠️ Technique

Extension Manifest V3 en JavaScript pur, sans dépendance ni étape de build. Connexion OAuth via `chrome.identity.launchWebAuthFlow`, sons joués par un document offscreen, notifications modernes dans une petite fenêtre positionnée en bas à droite.

## 📄 Licence

[MIT](LICENSE). Les sons inclus ont été créés pour ce projet et sont sous la même licence.
