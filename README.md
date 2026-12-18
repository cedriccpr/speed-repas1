# Speed Repas

Site de commande en ligne du restaurant **Speed Repas** (Karpala, Ouagadougou) : carte complète, panier, commande par WhatsApp, vidéos « Découvrir », compte client et interface bilingue français / anglais.

## Démarrage

Prérequis : [Node.js](https://nodejs.org) 18 ou plus.

```bash
npm install
npm run dev       # serveur de développement (accessible depuis un téléphone sur le même réseau)
npm run build     # génère le site final dans le dossier dist/
npm run preview   # prévisualise le site généré
```

## Structure

```
├── index.html               Structure de la page
├── admin.html               Page d'administration (accès par connexion)
├── supabase/setup.sql       Tables et règles de sécurité de la base de données
├── public/                  Fichiers copiés tels quels (robots.txt)
├── design/                  Fichiers sources (logo d'origine)
├── src/
│   ├── main.js              Point d'entrée du site
│   ├── admin/               Espace administrateur (api.js, main.js, admin.css)
│   ├── config.js            Lecture des variables d'environnement
│   ├── assets/              Logo et icône du site
│   ├── data/site.js         Carte, prix, horaires, contacts, page « À propos »
│   ├── i18n/translations.js Traductions français → anglais
│   ├── utils/format.js      Fonctions utilitaires (prix, heures, recherche)
│   ├── js/
│   │   ├── app.js           Carte, panier, recherche, navigation, langue
│   │   └── intro.js         Animation d'ouverture
│   └── styles/              Feuilles de style par thème
└── .github/workflows/       Déploiement automatique sur GitHub Pages
```

## Variables d'environnement

Copiez `.env.example` en `.env` puis renseignez :

| Variable                 | Rôle                                   |
| ------------------------ | -------------------------------------- |
| `VITE_SUPABASE_URL`      | URL du projet Supabase                 |
| `VITE_SUPABASE_ANON_KEY` | Clé publique (anon) du projet Supabase |

Sans ces valeurs, le site fonctionne normalement avec les données du fichier `src/data/site.js`.
Le fichier `.env` n'est jamais envoyé sur GitHub (voir `.gitignore`).

## Modifier la carte

Les plats, prix et descriptions se trouvent dans `src/data/site.js`. Chaque plat est une ligne :

```js
["Margherita", 3000, "Sauce tomate, mozzarella", null, 0, 0, "i1"];
//  nom         prix  description                média épuisé suggestion identifiant
```

## Déploiement (GitHub Pages)

1. Envoyer le projet sur un dépôt GitHub (branche `main`).
2. Dépôt > **Settings > Pages** : choisir **GitHub Actions** comme source.
3. Si Supabase est utilisé : **Settings > Secrets and variables > Actions > Variables**, ajouter `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY`.
4. Chaque envoi sur `main` reconstruit et publie le site.

## Espace administrateur

La page `admin.html` permet au restaurant de modifier le texte de la bannière, la promo, les vidéos de l'onglet « Découvrir », les prix et les plats épuisés, sans toucher au code. Elle n'est liée depuis aucune page du site et demande une connexion.

Mise en place de la base de données (une seule fois) :

1. Dans Supabase, ouvrir **SQL Editor**, coller le contenu de `supabase/setup.sql` et exécuter.
2. **Authentication > Users** : créer le compte administrateur.
3. **Authentication > Sign In / Providers** : désactiver les inscriptions libres.
4. Renseigner `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY` dans `.env`.

L'adresse de l'espace admin est `/admin.html` (par exemple `http://localhost:5173/admin.html` en développement).
