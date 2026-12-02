/**
 * KIT D'AUTONOMIE NORVIKA (version 1.0.0) : la reconstruction de nuit.
 * Source unique : _ressources/sanity-kit-autonomie/. Copié tel quel À LA RACINE de chaque site
 * (custom-worker.ts), avec dans wrangler.jsonc :
 *     "main": "custom-worker.ts",
 *     "triggers": { "crons": ["10 5 * * *"] }
 * Fiche du registre : _admin/automatisations/reconstruction-de-nuit.md
 *
 * Pourquoi : les pages sont figées à la publication. Un bandeau dont la date de fin est passée, un
 * horaire de Noël, une fermeture annoncée ne changent que si le site se reconstruit. Chaque nuit à
 * 5 h 10 UTC (0 h 10 l'hiver, 1 h 10 l'été à Montréal), le Worker appelle le Deploy Hook de
 * Workers Builds : le site se reconstruit avec la date du jour. Gratuit (environ 4 min de build
 * par nuit, sur 3 000 incluses par mois au forfait gratuit de Workers Builds).
 *
 * Le site lui-même ne change pas : toutes les requêtes passent au Worker d'OpenNext comme avant.
 *
 * Secret du Worker (jamais dans le code ni dans GitHub) :
 *     DEPLOY_HOOK_URL : l'URL du Deploy Hook « reconstruction-de-nuit » (Settings, Builds,
 *                       Deploy Hooks), posée par `wrangler secret put DEPLOY_HOOK_URL`.
 *
 * ⚠️ Aucun autre export nommé que les classes d'OpenNext : le runtime lit les exports du module
 *    principal comme des points d'entrée.
 */

// @ts-ignore : généré au build par OpenNext
import { default as openNext } from './.open-next/worker.js'
import { reconstruire, type EnvReconstruction } from './lib/reconstruction-de-nuit'

const worker = {
  fetch: openNext.fetch,
  async scheduled(_controller: unknown, env: EnvReconstruction, ctx: { waitUntil(p: Promise<unknown>): void }) {
    ctx.waitUntil(reconstruire(env))
  },
}

export default worker

// Les classes Durable Object d'OpenNext, réexportées telles quelles : à garder même si le site ne
// s'en sert pas aujourd'hui (file de revalidation, cache de balises).
// @ts-ignore : généré au build par OpenNext
export { DOQueueHandler, DOShardedTagCache, BucketCachePurge } from './.open-next/worker.js'
