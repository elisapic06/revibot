# RéviBot

Application web de révision en français : React + Vite (client) et Node/Express + SQLite (backend).

## Fonctionnalités

1. **Import de fiches Markdown** structurées par chapitre (chaque titre `## ...` devient une fiche question/réponse).
2. **Flashcards** avec répétition espacée (algorithme SM-2) stockée en SQLite.
3. **Quiz QCM** généré automatiquement depuis les fiches d'un chapitre.
4. **Intégration de l'API Mistral** (`mistral-small-latest`) via le backend : génération de questions de rédaction sur un chapitre, correction et explication d'une réponse rédigée. La clé se configure dans la variable d'environnement `MISTRAL_API_KEY` (voir `server/.env.example`).
5. **Page de progression** : taux de réussite par chapitre (quiz, cartes maîtrisées, rédactions).

## Installation

```bash
npm run install:all
cp server/.env.example server/.env   # puis renseigner MISTRAL_API_KEY
```

## Lancement

```bash
npm run dev    # lance le serveur (port 3001) et le client Vite (port 5173)
```

### Sur Windows, sans ligne de commande

1. Double-cliquez sur **`install.bat`** (une seule fois) — vérifie Node.js et installe les dépendances.
2. Copiez `server/.env.example` en `server/.env` et renseignez `MISTRAL_API_KEY`.
3. Double-cliquez sur **`start.bat`**, puis ouvrez **http://localhost:5173**.

Le client proxifie les appels `/api` vers le serveur. Des fiches d'exemple se trouvent dans `fiches-exemples/`.
