async function requete(chemin, options = {}) {
  const res = await fetch(`/api${chemin}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.erreur || `Erreur ${res.status}`);
  return data;
}

export const api = {
  importerFiches: (chapitre, markdown) =>
    requete('/fiches', { method: 'POST', body: JSON.stringify({ chapitre, markdown }) }),
  listerChapitres: () => requete('/fiches'),
  voirFiches: (chapitre) => requete(`/fiches/${encodeURIComponent(chapitre)}`),
  supprimerChapitre: (chapitre) =>
    requete(`/fiches/${encodeURIComponent(chapitre)}`, { method: 'DELETE' }),
  cartesDues: (chapitre) => requete(`/cartes/due?chapitre=${encodeURIComponent(chapitre)}`),
  reviewCarte: (id, qualite) =>
    requete(`/cartes/${id}/review`, { method: 'POST', body: JSON.stringify({ qualite }) }),
  genererQuiz: (chapitre) => requete(`/quiz/generer?chapitre=${encodeURIComponent(chapitre)}`),
  soumettreQuiz: (chapitre, reponses) =>
    requete('/quiz/repondre', { method: 'POST', body: JSON.stringify({ chapitre, reponses }) }),
  questionsIA: (chapitre) =>
    requete('/mistral/questions', { method: 'POST', body: JSON.stringify({ chapitre }) }),
  corrigerIA: (chapitre, question, reponse) =>
    requete('/mistral/corriger', { method: 'POST', body: JSON.stringify({ chapitre, question, reponse }) }),
  progression: () => requete('/progression'),
};
