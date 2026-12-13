import Database from 'better-sqlite3';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const db = new Database(path.join(__dirname, 'revibot.db'));

db.pragma('journal_mode = WAL');

db.exec(`
CREATE TABLE IF NOT EXISTS fiches (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  chapitre TEXT NOT NULL,
  titre TEXT NOT NULL,
  contenu TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS cartes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  fiche_id INTEGER NOT NULL REFERENCES fiches(id) ON DELETE CASCADE,
  chapitre TEXT NOT NULL,
  question TEXT NOT NULL,
  reponse TEXT NOT NULL,
  ef REAL NOT NULL DEFAULT 2.5,
  intervalle INTEGER NOT NULL DEFAULT 0,
  repetitions INTEGER NOT NULL DEFAULT 0,
  due_le TEXT NOT NULL DEFAULT (datetime('now')),
  last_review TEXT
);

CREATE TABLE IF NOT EXISTS quiz_tentatives (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  chapitre TEXT NOT NULL,
  question TEXT NOT NULL,
  reponse_donnee TEXT NOT NULL,
  bonne_reponse TEXT NOT NULL,
  correct INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS redactions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  chapitre TEXT NOT NULL,
  question TEXT NOT NULL,
  reponse TEXT NOT NULL,
  verdict TEXT NOT NULL,
  correction TEXT NOT NULL,
  explication TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
`);

export default db;
