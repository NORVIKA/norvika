/**
 * KIT D'AUTONOMIE NORVIKA : où envoyer les demandes du formulaire de contact.
 * Source unique : _ressources/sanity-kit-autonomie/. Copié tel quel dans chaque site
 * (lib/reglages-formulaire.ts) et appelé par la route API du formulaire, APRÈS Turnstile et la
 * limite par IP, juste avant l'envoi Resend.
 *
 * Le client change l'adresse dans le Studio (document « Formulaire de contact ») et elle s'applique
 * quelques secondes après la publication, sans reconstruction : la route la relit à chaque envoi.
 *
 * Lecture au RUNTIME par l'API CDN publique de Sanity (une requête par envoi, réponse en cache) :
 * c'est le seul cas où le CDN est le bon choix (CLAUDE.md, règles Sanity, point 7).
 *
 * Jamais de demande perdue en silence : si Sanity ne répond pas, ou si l'adresse saisie est
 * invalide, on prend l'adresse de secours (variable FORMULAIRE_DESTINATAIRE du Worker). Sans
 * secours valide non plus, la fonction rend null et la route doit répondre 503 « indisponible ».
 */

export const KIT_AUTONOMIE_VERSION = '1.0.0'

const COURRIEL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const REQUETE = '*[_id == "formulaireContact"][0]{destinataire, typesDemande}'

export type ReglagesFormulaire = {
  destinataire: string
  /** Les choix permis pour « Type de demande » (vide : le menu n'est pas affiché). */
  typesDemande: string[]
  /** « sanity » : l'adresse du Studio ; « secours » : la variable du Worker. À journaliser. */
  source: 'sanity' | 'secours'
}

type Options = {
  projectId: string
  dataset: string
  /** FORMULAIRE_DESTINATAIRE, lu dans l'env du Worker par la route. */
  secours?: string
  delaiMs?: number
  /** Pour les tests. */
  fetchImpl?: typeof fetch
}

const courrielValide = (v: unknown): v is string => typeof v === 'string' && COURRIEL.test(v.trim())

export async function lireReglagesFormulaire({ projectId, dataset, secours, delaiMs = 2500, fetchImpl = fetch }: Options): Promise<ReglagesFormulaire | null> {
  const repli = courrielValide(secours) ? { destinataire: secours.trim(), typesDemande: [] as string[], source: 'secours' as const } : null
  try {
    const url = `https://${projectId}.apicdn.sanity.io/v2025-02-19/data/query/${dataset}?query=${encodeURIComponent(REQUETE)}`
    const reponse = await fetchImpl(url, { signal: AbortSignal.timeout(delaiMs) })
    if (!reponse.ok) return repli
    const { result } = (await reponse.json()) as { result?: { destinataire?: unknown; typesDemande?: unknown } | null }
    if (!courrielValide(result?.destinataire)) return repli
    const types = Array.isArray(result?.typesDemande)
      ? result.typesDemande.filter((t): t is string => typeof t === 'string' && t.trim().length > 0).map((t) => t.trim().slice(0, 60)).slice(0, 8)
      : []
    return { destinataire: result.destinataire.trim(), typesDemande: types, source: 'sanity' }
  } catch {
    return repli
  }
}

/**
 * Le type de demande envoyé par le visiteur, seulement s'il fait partie des choix du Studio.
 * Un formulaire trafiqué ne peut donc pas glisser n'importe quel texte dans l'objet du courriel.
 */
export function typeDemandeAccepte(valeur: unknown, reglages: ReglagesFormulaire): string | null {
  if (typeof valeur !== 'string' || reglages.typesDemande.length === 0) return null
  const v = valeur.trim()
  return reglages.typesDemande.includes(v) ? v : null
}
