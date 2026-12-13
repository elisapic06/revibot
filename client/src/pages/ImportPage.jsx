import { useEffect, useState } from 'react';
import { api } from '../api.js';

const EXEMPLE = `# Chapitre exemple

## Quelle est la capitale de la France ?
Paris. Située sur la Seine, c'est la plus grande ville de France.

## En quelle année a eu lieu la Révolution française ?
1789. Elle marque le début de la fin de la monarchie absolue en France.

## Citez les trois couleurs du drapeau français.
Bleu, blanc, rouge.`;

export default function ImportPage() {
  const [chapitre, setChapitre] = useState('');
  const [markdown, setMarkdown] = useState('');
  const [chapitres, setChapitres] = useState([]);
  const [message, setMessage] = useState(null);

  const charger = () =>
    api.listerChapitres().then(setChapitres).catch((e) => setMessage({ type: 'erreur', texte: e.message }));

  useEffect(charger, []);

  const soumettre = async (e) => {
    e.preventDefault();
    setMessage(null);
    try {
      const r = await api.importerFiches(chapitre.trim(), markdown);
      setMessage({ type: 'ok', texte: `${r.importes} fiche(s) importée(s) pour « ${chapitre.trim()} ».` });
      setMarkdown('');
      charger();
    } catch (err) {
      setMessage({ type: 'erreur', texte: err.message });
    }
  };

  const supprimer = async (c) => {
    try {
      await api.supprimerChapitre(c);
      charger();
    } catch (err) {
      setMessage({ type: 'erreur', texte: err.message });
    }
  };

  return (
    <div>
      <h2>Importer des fiches</h2>
      <div className="panneau">
        <form onSubmit={soumettre}>
          <label htmlFor="chapitre">Nom du chapitre</label>
          <input
            id="chapitre"
            type="text"
            value={chapitre}
            onChange={(e) => setChapitre(e.target.value)}
            placeholder="ex. Chapitre 1 — La Révolution française"
            required
          />
          <label htmlFor="markdown">Contenu Markdown</label>
          <textarea
            id="markdown"
            value={markdown}
            onChange={(e) => setMarkdown(e.target.value)}
            placeholder={'## Titre de la fiche\nRéponse / contenu de la fiche...\n\n## Autre fiche\n...'}
            required
          />
          <button type="submit">Importer</button>
          <button type="button" className="secondaire" onClick={() => setMarkdown(EXEMPLE)}>
            Charger un exemple
          </button>
        </form>
        {message && <div className={`message ${message.type}`}>{message.texte}</div>}
        <p className="aide">
          Chaque titre <code>## ...</code> devient une flashcard : le titre est la question, le texte qui suit est la réponse.
        </p>
      </div>

      <div className="panneau">
        <h2>Chapitres importés</h2>
        {chapitres.length === 0 ? (
          <p className="aide">Aucun chapitre pour le moment.</p>
        ) : (
          <ul className="liste-fiches">
            {chapitres.map((c) => (
              <li key={c.chapitre}>
                <strong>{c.chapitre}</strong> — {c.nb} fiche(s)
                <button className="danger" onClick={() => supprimer(c.chapitre)}>Supprimer</button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
