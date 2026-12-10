/**
 * Remplit « Page du mandat sur notre portfolio » (lienPortfolio) sur les 16 réalisations photo et
 * vidéo, publiées et brouillons, et pose le libellé du bouton qui va avec sur la page Réalisations.
 *
 * Pourquoi : le bouton de chaque fiche ouvrait l'accueil de norvika.myportfolio.com, jamais la page
 * du mandat, et le visiteur devait y retrouver le client lui-même. Trois adresses ne portent pas le
 * nom de la fiche (secrets-jamais-dits, agence-allies, cracheur-de-feu), d'où un champ plutôt qu'une
 * adresse devinée dans le code. Les 17 pages ont été vérifiées en 200 le 2026-12-10.
 *
 *   cd studio && npx sanity exec scripts/portfolio-liens-semer.ts --with-user-token -- --essai
 *   cd studio && npx sanity exec scripts/portfolio-liens-semer.ts --with-user-token
 *
 * Une fiche dont le champ est déjà rempli n'est jamais touchée : une adresse corrigée à la main dans
 * le Studio ne peut pas être écrasée en rejouant le script.
 */
import { getCliClient } from 'sanity/cli'

const PROJET = 'k99pdqd1'
const BASE = 'https://norvika.myportfolio.com/'
// Le bouton disait « Voir le portfolio complet » : faux dès que le lien mène à un seul mandat.
const LIBELLE = 'Voir ce mandat sur notre portfolio'

// fiche (slug Sanity) -> page du portfolio. Identiques sauf les trois marquées.
const PAGES: Record<string, string> = {
  'desjardins': 'desjardins',
  'anytime-fitness': 'anytime-fitness',
  'enfin-libre': 'enfin-libre',
  'opelai': 'opelai',
  'titan-diamond-tools': 'titan-diamond-tools',
  'hackcell': 'hackcell',
  'lylou': 'lylou',
  'bar-le-vox': 'bar-le-vox',
  'secrets-jamais-dits': 'secret-jamais-dit', // au singulier sur le portfolio
  'agence-allies': 'agence-allie', // au singulier sur le portfolio
  'loud': 'loud',
  'super-golf': 'super-golf',
  'qg-du-vieux-beloeil': 'qg-du-vieux-beloeil',
  'cracheur-de-feu': 'le-cracheur-de-feu', // avec l'article sur le portfolio
  'garno': 'garno',
  'snack-en-masse': 'snack-en-masse',
}

const essai = process.argv.includes('--essai')
const client = getCliClient({ apiVersion: '2024-01-01' })

if (client.config().projectId !== PROJET) {
  console.error(`⛔ Projet ${client.config().projectId} : ce script ne vise que ${PROJET}. Rien n'est écrit.`)
  process.exit(1)
}

type Fiche = { _id: string; slug: string; lienPortfolio?: string }
const docs = await client.fetch<Fiche[]>(
  '*[_type == "realisation" && slug.current in $slugs]{ _id, "slug": slug.current, lienPortfolio }',
  { slugs: Object.keys(PAGES) },
)

const manquantes = Object.keys(PAGES).filter((s) => !docs.some((d) => d.slug === s))
if (manquantes.length > 0) console.warn(`⚠️  Aucune fiche pour : ${manquantes.join(', ')}.`)

const aEcrire = docs
  .filter((d) => (d.lienPortfolio ?? '').trim() === '')
  .map((d) => ({ _id: d._id, lien: BASE + PAGES[d.slug] }))

for (const d of docs.filter((x) => (x.lienPortfolio ?? '').trim() !== '')) {
  console.log(`Gardé tel quel : ${d._id} -> ${d.lienPortfolio}`)
}
for (const d of aEcrire) console.log(`${essai ? 'Essai : ' : ''}${d._id} -> ${d.lien}`)

type Page = { _id: string; ficheApercuBoutonMandat?: string }
const pages = await client.fetch<Page[]>(
  '*[_id in $ids]{ _id, ficheApercuBoutonMandat }',
  { ids: ['pageRealisations', 'drafts.pageRealisations'] },
)
const libelleAPoser = pages.filter((p) => (p.ficheApercuBoutonMandat ?? '').trim() === '').map((p) => p._id)
for (const id of libelleAPoser) console.log(`${essai ? 'Essai : ' : ''}${id} -> libellé « ${LIBELLE} »`)

if (aEcrire.length === 0 && libelleAPoser.length === 0) {
  console.log('Rien à écrire : chaque fiche porte déjà son adresse et le libellé est posé.')
  process.exit(0)
}
if (essai) {
  console.log(`Essai : ${aEcrire.length} fiche(s) et ${libelleAPoser.length} libellé(s) seraient écrits, rien n'est touché.`)
  process.exit(0)
}

const tx = client.transaction()
for (const d of aEcrire) tx.patch(d._id, (p) => p.set({ lienPortfolio: d.lien }))
for (const id of libelleAPoser) tx.patch(id, (p) => p.set({ ficheApercuBoutonMandat: LIBELLE }))
await tx.commit()
console.log(`✅ Écrit (une transaction) : ${aEcrire.length} fiche(s), ${libelleAPoser.length} libellé(s).`)
