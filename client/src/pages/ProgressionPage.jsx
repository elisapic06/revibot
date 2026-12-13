import { useEffect, useState } from 'react';
import { api } from '../api.js';

export default function ProgressionPage() {
  const [stats, setStats] = useState([]);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    api.progression().then(setStats).catch((e) => setMessage({ type: 'erreur', texte: e.message }));
  }, []);

  return (
    <div>
      <h2>Progression</h2>
      <div className="panneau">
        {message && <div className={`message ${message.type}`}>{message.texte}</div>}
        {stats.length === 0 ? (
          <p className="aide">Aucune donnée pour le moment. Importez des fiches puis révisez !</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Chapitre</th>
                <th>Taux de réussite (quiz)</th>
                <th>Quiz</th>
                <th>Cartes maîtrisées</th>
                <th>Cartes dues</th>
                <th>Rédactions correctes</th>
              </tr>
            </thead>
            <tbody>
              {stats.map((s) => (
                <tr key={s.chapitre}>
                  <td><strong>{s.chapitre}</strong></td>
                  <td>
                    {s.tauxReussiteQuiz === null ? '—' : `${s.tauxReussiteQuiz} %`}
                    {s.tauxReussiteQuiz !== null && (
                      <div className="barre"><div style={{ width: `${s.tauxReussiteQuiz}%` }} /></div>
                    )}
                  </td>
                  <td>{s.reponsesCorrectesQuiz} / {s.questionsQuiz}</td>
                  <td>{s.cartesMaitrisees} / {s.cartesTotal}</td>
                  <td>{s.cartesDues}</td>
                  <td>{s.redactionsCorrectes} / {s.redactionsTotal}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
