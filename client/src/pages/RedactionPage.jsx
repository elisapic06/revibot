import { useEffect, useState } from 'react';
import { api } from '../api.js';

export default function RedactionPage() {
  const [chapitres, setChapitres] = useState([]);
  const [chapitre, setChapitre] = useState('');
  const [questions, setQuestions] = useState([]);
  const [index, setIndex] = useState(0);
  const [reponse, setReponse] = useState('');
  const [correction, setCorrection] = useState(null);
  const [chargement, setChargement] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    api.listerChapitres().then((l) => {
      setChapitres(l);
      if (l.length > 0) setChapitre((c) => c || l[0].chapitre);
    }).catch((e) => setMessage({ type: 'erreur', texte: e.message }));
  }, []);

  const generer = async () => {
    setMessage(null);
    setCorrection(null);
    setReponse('');
    setIndex(0);
    setChargement(true);
    try {
      const r = await api.questionsIA(chapitre);
      setQuestions(r.questions || []);
      if (!r.questions || r.questions.length === 0) setMessage({ type: 'erreur', texte: 'Aucune question générée.' });
    } catch (e) {
      setMessage({ type: 'erreur', texte: e.message });
    } finally {
      setChargement(false);
    }
  };

  const corriger = async () => {
    setMessage(null);
    setChargement(true);
    try {
      const r = await api.corrigerIA(chapitre, questions[index], reponse);
      setCorrection(r);
    } catch (e) {
      setMessage({ type: 'erreur', texte: e.message });
    } finally {
      setChargement(false);
    }
  };

  const suivante = () => {
    setIndex((i) => i + 1);
    setReponse('');
    setCorrection(null);
  };

  return (
    <div>
      <h2>Rédaction corrigée par l'IA (Mistral)</h2>
      <div className="panneau">
        <label htmlFor="chapitre-ia">Chapitre</label>
        <select id="chapitre-ia" value={chapitre} onChange={(e) => setChapitre(e.target.value)}>
          {chapitres.length === 0 && <option value="">Aucun chapitre importé</option>}
          {chapitres.map((c) => (
            <option key={c.chapitre} value={c.chapitre}>{c.chapitre}</option>
          ))}
        </select>
        <button onClick={generer} disabled={!chapitre || chargement}>
          {chargement ? 'Génération…' : 'Générer des questions (Mistral)'}
        </button>
        {message && <div className={`message ${message.type}`}>{message.texte}</div>}
      </div>

      {questions.length > 0 && (
        <div className="panneau">
          <p className="aide">Question {index + 1} / {questions.length}</p>
          <p><strong>{questions[index]}</strong></p>
          <label htmlFor="reponse">Votre réponse</label>
          <textarea
            id="reponse"
            value={reponse}
            onChange={(e) => setReponse(e.target.value)}
            placeholder="Rédigez votre réponse ici…"
            style={{ minHeight: '120px' }}
          />
          <button onClick={corriger} disabled={!reponse.trim() || chargement}>
            {chargement ? 'Correction…' : 'Envoyer pour correction'}
          </button>
          {correction && (
            <div className={`message ${correction.verdict === 'correct' ? 'ok' : 'erreur'}`}>
              <p><strong>Verdict :</strong> {
                correction.verdict === 'correct' ? 'Correct' :
                correction.verdict === 'partiel' ? 'Partiellement correct' : 'Incorrect'
              }</p>
              <p><strong>Correction :</strong> {correction.correction}</p>
              <p><strong>Explication :</strong> {correction.explication}</p>
            </div>
          )}
          {correction && index + 1 < questions.length && (
            <button className="secondaire" onClick={suivante}>Question suivante</button>
          )}
        </div>
      )}
    </div>
  );
}
