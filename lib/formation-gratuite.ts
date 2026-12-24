/**
 * Formation gratuite en ligne : la date et les choix du formulaire, déclarés UNE fois pour la page,
 * le formulaire et la route. Fichier sans dépendance serveur (le navigateur l'importe).
 * Prochaine édition : changer ces valeurs et public/formation-gratuite.ics.
 */
export const CHEMIN_FORMATION_GRATUITE = "/formation-gratuite";

export const SEANCE = {
  jour: "Mercredi 13 janvier",
  heure: "11 h à midi, heure du Québec",
  /** 11 h et midi à Québec (UTC-5 en janvier). */
  debut: "2027-01-13T16:00:00Z",
  fin: "2027-01-13T17:00:00Z",
} as const;

export const OUTILS_IA = ["ChatGPT", "Claude", "Copilot", "Gemini", "Une autre", "Aucune pour l’instant"] as const;

export const LIMITES = { nom: 100, courriel: 255, entreprise: 150, tache: 600 } as const;

/** Les inscriptions ferment au début de la séance. */
export const inscriptionsFermees = (maintenant: number = Date.now()): boolean => maintenant >= Date.parse(SEANCE.debut);
