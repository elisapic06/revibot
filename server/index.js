import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import db from './db.js';
import { calculerSM2 } from './sm2.js';

const app = express();
const PORT = process.env.PORT || 3001;
const MISTRAL_API_KEY = process.env.MISTRAL_API_KEY;
const MISTRAL_MODEL = 'mistral-small-latest';
const MISTRAL_URL = 'https://api.mistral.ai/v1/chat/completions';

app.use(cors());
app.use(express.json({ limit: '2mb' }));

function parseMarkdown(markdown) {
  const lignes = markdown.split(/\r?\n/);
  const fiches = [];
  let courant = null;
  for (const ligne of lignes) {
    if (/^#{2,3}\s+/.test(ligne)) {
      if (courant) fiches.push(courant);
      courant = { titre: ligne.replace(/^#{2,3}\s+/, '').trim(), contenu: '' };
    } else if (courant) {
      courant.contenu += ligne + '\n';
    }
  }
  if (courant) fiches.push(courant);
  return fiches
    .map((f) => ({ titre: f.titre, contenu: f.contenu.trim() }))
    .filter((f) => f.titre && f.contenu);
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function genererQCM(chapitre, limite = 10) {
  const cartes = db
    .prepare('SELECT id, question, reponse FROM cartes WHERE chapitre = ? ORDER BY RANDOM()')
    .all(chapitre);
  if (cartes.length === 0) return [];
  const pool = cartes.map((c) => c.reponse);
  return cartes.slice(0, Math.min(limite, cartes.length)).map((c) => {
    const distracteurs = shuffle(pool.filter((r) => r !== c.reponse)).slice(0, 3);
    return {
      id: c.id,
      question: c.question,
      options: shuffle([c.reponse, ...distracteurs]),
      bonneReponse: c.reponse,
    };
  });
}

async function appelMistral(messages) {
  if (!MISTRAL_API_KEY) {
    const err = new Error("Clé MISTRAL_API_KEY manquante (variable d'environnement)");
    err.status = 503;
    throw err;
  }
  const res = await fetch(MISTRAL_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${MISTRAL_API_KEY}`,
    },
    body: JSON.stringify({
      model: MISTRAL_MODEL,
      messages,
      temperature: 0.4,
      response_format: { type: 'json_object' },
    }),
  });
  if (!res.ok) {
    const err = new Error(`Erreur API Mistral (${res.status})`);
    err.status = 502;
    throw err;
  }
  const data = await res.json();
  return JSON.parse(data.choices[0].message.content);
}

function contenuFiches(chapitre) {
  return db
    .prepare('SELECT titre, contenu FROM fiches WHERE chapitre = ? ORDER BY id')
    .all(chapitre)
    .map((f) => `### ${f.titre}\n${f.contenu}`)
    .join('\n\n');
}

app.post('/api/fiches', (req, res) => {
  const { chapitre, markdown } = req.body || {};
  if (!chapitre || !markdown) {
    return res.status(400).json({ erreur: 'chapitre et markdown requis' });
  }
  const fiches = parseMarkdown(markdown);
  if (fiches.length === 0) {
    return res.status(400).json({ erreur: 'Aucune fiche trouvée (utilisez des titres "## ...")' });
  }
  const insertFiche = db.prepare('INSERT INTO fiches (chapitre, titre, contenu) VALUES (?, ?, ?)');
  const insertCarte = db.prepare(
    'INSERT INTO cartes (fiche_id, chapitre, question, reponse) VALUES (?, ?, ?, ?)'
  );
  const info = db.transaction(() => {
    let n = 0;
    for (const f of fiches) {
      const r = insertFiche.run(chapitre.trim(), f.titre, f.contenu);
      insertCarte.run(r.lastInsertRowid, chapitre.trim(), f.titre, f.contenu);
      n++;
    }
    return n;
  })();
  res.json({ importes: info });
});

app.get('/api/fiches', (req, res) => {
  const lignes = db
    .prepare('SELECT chapitre, COUNT(*) AS nb, MIN(created_at) AS date_ajout FROM fiches GROUP BY chapitre ORDER BY chapitre')
    .all();
  res.json(lignes);
});

app.get('/api/fiches/:chapitre', (req, res) => {
  const fiches = db
    .prepare('SELECT id, titre, contenu, created_at FROM fiches WHERE chapitre = ? ORDER BY id')
    .all(req.params.chapitre);
  res.json(fiches);
});

app.delete('/api/fiches/:chapitre', (req, res) => {
  db.prepare('DELETE FROM cartes WHERE chapitre = ?').run(req.params.chapitre);
  db.prepare('DELETE FROM quiz_tentatives WHERE chapitre = ?').run(req.params.chapitre);
  const r = db.prepare('DELETE FROM fiches WHERE chapitre = ?').run(req.params.chapitre);
  res.json({ supprimées: r.changes });
});

app.get('/api/cartes/due', (req, res) => {
  const { chapitre } = req.query;
  const maintenant = new Date().toISOString().slice(0, 19).replace('T', ' ');
  const lignes = chapitre
    ? db.prepare('SELECT * FROM cartes WHERE chapitre = ? AND due_le <= ? ORDER BY due_le').all(chapitre, maintenant)
    : db.prepare('SELECT * FROM cartes WHERE due_le <= ? ORDER BY due_le').all(maintenant);
  res.json(lignes.map(({ fiche_id, ...c }) => c));
});

app.post('/api/cartes/:id/review', (req, res) => {
  const { qualite } = req.body || {};
  if (qualite === undefined || qualite < 0 || qualite > 5) {
    return res.status(400).json({ erreur: 'qualite entre 0 et 5 requise' });
  }
  const carte = db.prepare('SELECT * FROM cartes WHERE id = ?').get(req.params.id);
  if (!carte) return res.status(404).json({ erreur: 'carte introuvable' });
  const maj = calculerSM2(carte, Number(qualite));
  db.prepare(
    'UPDATE cartes SET ef = ?, intervalle = ?, repetitions = ?, due_le = ?, last_review = datetime(\'now\') WHERE id = ?'
  ).run(maj.ef, maj.intervalle, maj.repetitions, maj.dueLe, carte.id);
  res.json({ ...maj, id: carte.id });
});

app.get('/api/quiz/generer', (req, res) => {
  const { chapitre } = req.query;
  if (!chapitre) return res.status(400).json({ erreur: 'chapitre requis' });
  res.json(genererQCM(chapitre));
});

app.post('/api/quiz/repondre', (req, res) => {
  const { chapitre, reponses } = req.body || {};
  if (!chapitre || !Array.isArray(reponses)) {
    return res.status(400).json({ erreur: 'chapitre et reponses requis' });
  }
  const insert = db.prepare(
    'INSERT INTO quiz_tentatives (chapitre, question, reponse_donnee, bonne_reponse, correct) VALUES (?, ?, ?, ?, ?)'
  );
  let correct = 0;
  db.transaction(() => {
    for (const r of reponses) {
      const ok = r.reponseDonnee === r.bonneReponse ? 1 : 0;
      if (ok) correct++;
      insert.run(chapitre, r.question, r.reponseDonnee, r.bonneReponse, ok);
    }
  })();
  res.json({ total: reponses.length, correct });
});

app.post('/api/mistral/questions', async (req, res) => {
  const { chapitre } = req.body || {};
  if (!chapitre) return res.status(400).json({ erreur: 'chapitre requis' });
  try {
    const contenu = contenuFiches(chapitre);
    const resultat = await appelMistral([
      {
        role: 'system',
        content:
          "Tu es un professeur qui prépare des questions de révision. Réponds UNIQUEMENT en JSON valide, en français.",
      },
      {
        role: 'user',
        content: `À partir des fiches du chapitre « ${chapitre} » ci-dessous, génère 5 questions de rédaction ouvertes. Format JSON : {"questions": ["...", "..."]}.\n\n${contenu}`,
      },
    ]);
    res.json(resultat);
  } catch (e) {
    res.status(e.status || 500).json({ erreur: e.message });
  }
});

app.post('/api/mistral/corriger', async (req, res) => {
  const { chapitre, question, reponse } = req.body || {};
  if (!chapitre || !question || !reponse) {
    return res.status(400).json({ erreur: 'chapitre, question et reponse requis' });
  }
  try {
    const contenu = contenuFiches(chapitre);
    const resultat = await appelMistral([
      {
        role: 'system',
        content:
          "Tu es un correcteur bienveillant. Tu évalues une réponse rédigée par un élève. Réponds UNIQUEMENT en JSON valide, en français, avec les champs : verdict (\"correct\", \"partiel\" ou \"incorrect\"), correction (la bonne réponse complète) et explication (pourquoi).",
      },
      {
        role: 'user',
        content: `Chapitre « ${chapitre} ». Fiches de référence :\n\n${contenu}\n\nQuestion : ${question}\n\nRéponse de l'élève : ${reponse}`,
      },
    ]);
    db.prepare(
      'INSERT INTO redactions (chapitre, question, reponse, verdict, correction, explication) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(chapitre, question, reponse, resultat.verdict || 'partiel', resultat.correction || '', resultat.explication || '');
    res.json(resultat);
  } catch (e) {
    res.status(e.status || 500).json({ erreur: e.message });
  }
});

app.get('/api/progression', (req, res) => {
  const chapitres = db.prepare('SELECT DISTINCT chapitre FROM fiches ORDER BY chapitre').all().map((c) => c.chapitre);
  const stats = chapitres.map((chapitre) => {
    const quiz = db
      .prepare('SELECT COUNT(*) AS total, SUM(correct) AS correct FROM quiz_tentatives WHERE chapitre = ?')
      .get(chapitre);
    const cartes = db
      .prepare(
        "SELECT COUNT(*) AS total, SUM(CASE WHEN repetitions >= 2 THEN 1 ELSE 0 END) AS maitrisees, SUM(CASE WHEN due_le <= datetime('now') THEN 1 ELSE 0 END) AS dues FROM cartes WHERE chapitre = ?"
      )
      .get(chapitre);
    const redactions = db
      .prepare(
        "SELECT COUNT(*) AS total, SUM(CASE WHEN verdict = 'correct' THEN 1 ELSE 0 END) AS correctes FROM redactions WHERE chapitre = ?"
      )
      .get(chapitre);
    const tauxQuiz = quiz.total > 0 ? Math.round((quiz.correct / quiz.total) * 100) : null;
    return {
      chapitre,
      tauxReussiteQuiz: tauxQuiz,
      questionsQuiz: quiz.total || 0,
      reponsesCorrectesQuiz: quiz.correct || 0,
      cartesTotal: cartes.total,
      cartesMaitrisees: cartes.maitrisees || 0,
      cartesDues: cartes.dues || 0,
      redactionsTotal: redactions.total,
      redactionsCorrectes: redactions.correctes || 0,
    };
  });
  res.json(stats);
});

app.listen(PORT, () => {
  console.log(`RéviBot écoute sur http://localhost:${PORT}`);
});
