/**
 * KIT D'AUTONOMIE NORVIKA : l'appel du Deploy Hook, utilisé par custom-worker.ts chaque nuit.
 * Source unique : _ressources/sanity-kit-autonomie/. Copié tel quel dans chaque site
 * (lib/reconstruction-de-nuit.ts). Séparé du Worker pour être testé sans build.
 * Fiche du registre : _admin/automatisations/reconstruction-de-nuit.md
 */

export const KIT_AUTONOMIE_VERSION = '1.0.0'

export type EnvReconstruction = { DEPLOY_HOOK_URL?: string }

/**
 * Demande un build à Workers Builds. Lance une erreur en cas d'échec : l'exécution du cron est
 * alors marquée en erreur dans Cloudflare, et le site reste sur la version de la veille.
 */
export async function reconstruire(env: EnvReconstruction, fetchImpl: typeof fetch = fetch): Promise<void> {
  const url = env.DEPLOY_HOOK_URL
  if (!url) throw new Error('Reconstruction de nuit : secret DEPLOY_HOOK_URL absent, rien n’a été lancé.')
  if (!url.startsWith('https://api.cloudflare.com/')) {
    throw new Error('Reconstruction de nuit : DEPLOY_HOOK_URL ne pointe pas vers api.cloudflare.com, rien n’a été lancé.')
  }
  const reponse = await fetchImpl(url, { method: 'POST', signal: AbortSignal.timeout(15000) })
  if (!reponse.ok) throw new Error(`Reconstruction de nuit : le Deploy Hook a répondu ${reponse.status}.`)
  console.log('Reconstruction de nuit : build demandé.')
}
