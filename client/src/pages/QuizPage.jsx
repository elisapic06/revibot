import { useEffect, useState } from 'react';
import { api } from '../api.js';

export default function QuizPage() {
  const [chapitres, setChapitres] = useState([]);
  const [chapitre, setChapitre] = useState('');
  const [questions, setQuestions] = useState([]);
  const [reponses, setReponses] = useState({});
  const [resultat, setResultat] = useState(null);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    api.listerChapitres().then((l) => {
      setChapitres(l);
      if (l.length > 0) setChapitre((c) => c || l[0].chapitre);
    }).catch((e) => setMessage({ type: 'erreur', texte: e.message }));
  }, []);

  const generer = async () => {
    setMessage(null);
    setResultat(null);
    setReponses({});
    try {
      const q = await api.genererQuiz(chapitre);
      if (q.length === 0) {
        setMessage({ type: 'erreur', texte: 'Aucune fiche pour ce chapitre, importez-en d\'abord.' });
        setQuestions([]);
      } else {
        setQuestions(q);
      }
    } catch (e) {
      setMessage({ type: 'erreur', texte: e.message });
    }
  };

  const soumettre = async () => {
    const payload = questions.map((q) => ({
      question: q.question,
      reponseDonnee: reponses[q.id] || '',
      bonneReponse: q.bonneReponse,
    }));
    try {
      const r = await api.soumettreQuiz(chapitre, payload);
      setResultat(r);
    } catch (e) {
      setMessage({ type: 'erreur', texte: e.message });
    }
  };

  return (
    <div>
      <h2>Quiz QCM</h2>
      <div className="panneau">
        <label htmlFor="chapitre-quiz">Chapitre</label>
        <select id="chapitre-quiz" value={chapitre} onChange={(e) => setChapitre(e.target.value)}>
          {chapitres.length === 0 && <option value="">Aucun chapitre importé</option>}
          {chapitres.map((c) => (
            <option key={c.chapitre} value={c.chapitre}>{c.chapitre}</option>
          ))}
        </select>
        <button onClick={generer} disabled={!chapitre}>Générer un quiz</button>
        {message && <div className={`message ${message.type}`}>{message.texte}</div>}
      </div>

      {questions.length > 0 && (
        <div className="panneau">
          {questions.map((q, i) => (
            <div className="question-quiz" key={q.id}>
              <p>{i + 1}. {q.question}</p>
              {q.options.map((opt) => (
                <label key={opt}>
                  <input
                    type="radio"
                    name={`q-${q.id}`}
                    value={opt}
                    checked={reponses[q.id] === opt}
                    onChange={() => setReponses((r) => ({ ...r, [q.id]: opt }))}
                  />
                  {opt}
                </label>
              ))}
            </div>
          ))}
          <button onClick={soumettre} disabled={Object.keys(reponses).length < questions.length}>
            Valider mes réponses
          </button>
          {resultat && (
            <div className={`message ${resultat.correct === resultat.total ? 'ok' : ''}`}>
              Score : {resultat.correct} / {resultat.total} bonnes réponses.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
