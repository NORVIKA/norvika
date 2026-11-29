import "server-only";

import { supabaseService } from "@/lib/rate-limit";

/**
 * COMPTEUR PAR CAMPAGNE du vérificateur Loi 25 (2026-11-29).
 *
 * Pourquoi : les annonces envoient vers /verificateur-loi-25 avec une étiquette `utm_content`
 * (a-score, b-outil, d-chiffre). On voyait les VUES par annonce et les COURRIELS pour tout le site,
 * jamais le chiffre du milieu : combien de ces visiteurs ont fini une analyse. Sans lui, un zéro
 * courriel ne dit pas si la page n'est pas allée au bout ou si la demande de courriel ne convertit
 * pas.
 *
 * Pourquoi ici et pas dans Google Analytics : GA ne voit que les visiteurs qui acceptent les
 * témoins, donc il sous-compte d'un facteur inconnu et variable. Ce compteur-ci les voit tous.
 *
 * ⛔ ON COMPTE, ON N'IDENTIFIE PAS. La seule chose écrite est (jour, étiquette) → deux entiers.
 *    Jamais l'adresse courriel : la politique de confidentialité promet qu'« elle n'est enregistrée
 *    dans aucune de nos bases de données », et cette promesse tient. Jamais le site analysé, jamais
 *    l'IP, aucune ligne par visiteur. L'étiquette désigne l'ANNONCE, pas la personne. Pour passer un
 *    jour de « combien » à « qui », il faudrait changer la politique et repasser par Martin.
 *
 * ⛔ NE DOIT JAMAIS FAIRE ÉCHOUER UNE ANALYSE NI UN ENVOI. Toutes les fonctions d'ici avalent leurs
 *    erreurs : un compteur manquant est un chiffre perdu, pas un visiteur perdu. Tant que la
 *    migration supabase/migration-2026-11-29-campagne-verificateur.sql n'est pas passée, l'appel
 *    échoue proprement et le site se comporte exactement comme avant.
 */

/** Forme acceptée d'une étiquette : minuscules, chiffres, traits d'union, 32 caractères au plus. */
const FORME_ETIQUETTE = /^[a-z0-9-]{1,32}$/;

/** Nom de la fonction Postgres (supabase/migration-2026-11-29-campagne-verificateur.sql). */
const FONCTION = "compter_campagne_verificateur";

/**
 * L'étiquette d'annonce reçue du navigateur, nettoyée, ou "" si elle n'est pas utilisable.
 * ⚠️ Cette valeur vient de l'adresse de la page : n'importe qui peut y mettre n'importe quoi. Elle
 * est donc validée ICI avant tout usage, et revalidée par la fonction Postgres.
 */
export function etiquetteCampagne(valeur: unknown): string {
  if (typeof valeur !== "string") return "";
  const propre = valeur.trim().toLowerCase();
  return FORME_ETIQUETTE.test(propre) ? propre : "";
}

/**
 * +1 sur un des deux compteurs du jour, pour cette étiquette. Ne lève jamais, ne bloque jamais :
 * à appeler sans `await` sur le chemin d'une réponse que la personne attend.
 * `courriel` : false pour une analyse terminée, true pour un rapport parti par courriel.
 * Étiquette vide (visiteur venu sans annonce) : on ne compte rien, il n'y a pas de campagne.
 */
export async function compterCampagne(etiquette: string, courriel = false): Promise<void> {
  if (!etiquette) return;
  try {
    // 2 s au plus : la réponse de la personne ne doit pas attendre après un compteur.
    const { error } = await supabaseService()
      .rpc(FONCTION, { p_etiquette: etiquette, p_courriel: courriel })
      .abortSignal(AbortSignal.timeout(2000));
    // Au journal : le code de l'erreur et l'étiquette (qui ne désigne personne), jamais autre chose.
    if (error) console.warn("[verificateur] compteur de campagne indisponible :", error.code ?? "", etiquette);
  } catch (e) {
    console.warn("[verificateur] compteur de campagne indisponible :", e instanceof Error ? e.name : "erreur");
  }
}
