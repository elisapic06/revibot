export function calculerSM2(carte, qualite) {
  let { ef, intervalle, repetitions } = carte;
  const q = Math.max(0, Math.min(5, qualite));

  if (q < 3) {
    repetitions = 0;
    intervalle = 1;
  } else {
    if (repetitions === 0) intervalle = 1;
    else if (repetitions === 1) intervalle = 6;
    else intervalle = Math.round(intervalle * ef);
    repetitions += 1;
  }

  ef = ef + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
  if (ef < 1.3) ef = 1.3;

  const dueLe = new Date(Date.now() + intervalle * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 19)
    .replace('T', ' ');

  return { ef: Math.round(ef * 100) / 100, intervalle, repetitions, dueLe };
}
