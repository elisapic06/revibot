import { useEffect, useState } from 'react';
import { api } from '../api.js';

const QUALITES = [
  { q: 0, label: 'Oublié' },
  { q: 1, label: '1' },
  { q: 2, label: 'Difficile' },
  { q: 3, label: 'Moyen' },
  { q: 4, label: 'Bien' },
  { q: 5, label: 'Parfait' },
];

export default function FlashcardsPage() {
  const [chapitres, setChapitres] = useState([]);
  const [chapitre, setChapitre] = useState('');
  const [file, setFile] = useState([]);
  const [index, setIndex] = useState(0);
  const [retournee, setRetournee] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    api.listerChapitres().then((l) => {
      setChapitres(l);
      if (l.length > 0) setChapitre((c) => c || l[0].chapitre);
    }).catch((e) => setMessage({ type: 'erreur', texte: e.message }));
  }, []);

  const charger = async () => {
    setMessage(null);
    setRetournee(false);
    setIndex(0);
    try {
      const dues = await api.cartesDues(chapitre);
      setFile(dues);
      if (dues.length === 0) setMessage({ type: 'ok', texte: 'Aucune carte due pour ce chapitre. Bravo !' });
    } catch (e) {
      setMessage({ type: 'erreur', texte: e.message });
    }
  };

  const noter = async (q) => {
    const carte = file[index];
    try {
      await api.reviewCarte(carte.id, q);
      const suivante = index + 1;
      if (suivante < file.length) {
        setIndex(suivante);
        setRetournee(false);
      } else {
        setMessage({ type: 'ok', texte: 'Session terminée, toutes les cartes dues ont été revues !' });
        setFile([]);
      }
    } catch (e) {
      setMessage({ type: 'erreur', texte: e.message });
    }
  };

  return (
    <div>
      <h2>Flashcards (répétition espacée SM-2)</h2>
      <div className="panneau">
        <label htmlFor="chapitre-flash">Chapitre</label>
        <select id="chapitre-flash" value={chapitre} onChange={(e) => setChapitre(e.target.value)}>
          {chapitres.length === 0 && <option value="">Aucun chapitre importé</option>}
          {chapitres.map((c) => (
            <option key={c.chapitre} value={c.chapitre}>{c.chapitre}</option>
          ))}
        </select>
        <button onClick={charger} disabled={!chapitre}>Charger les cartes dues</button>
        {message && <div className={`message ${message.type}`}>{message.texte}</div>}
      </div>

      {file.length > 0 && (
        <div className="panneau">
          <p className="aide">Carte {index + 1} / {file.length}</p>
          <div className="carte-flash" onClick={() => setRetournee((r) => !r)}>
            <div className="recto">{file[index].question}</div>
            {retournee && <div className="verso">{file[index].reponse}</div>}
            {!retournee && <div className="indice">Cliquez pour retourner la carte</div>}
          </div>
          {retournee && (
            <div className="notes">
              {QUALITES.map(({ q, label }) => (
                <button key={q} className={q >= 3 ? '' : 'secondaire'} onClick={() => noter(q)}>
                  {label} ({q})
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
