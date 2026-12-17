/**
 * L'ordre d'affichage des fiches de la page Réalisations. C'est ici, et nulle part ailleurs.
 *
 * Pour changer l'ordre du site : déplacer un slug dans la liste ORDRE ci-dessous, puis relancer le
 * script. Il repose tous les rangs en une seule transaction. Ne pas dupliquer ce fichier en
 * versions datées : une fiche créée depuis ferait échouer la copie périmée, et plus personne ne
 * saurait laquelle fait foi.
 *
 *   cd studio && npx sanity exec scripts/realisations-ordre.ts --with-user-token -- --essai
 *   cd studio && npx sanity exec scripts/realisations-ordre.ts --with-user-token
 *
 * La liste est la vérité : la position d'une fiche, c'est son rang dans ORDRE. Le script refuse de
 * travailler si une fiche du dataset manque à la liste, ou l'inverse, pour qu'une fiche créée
 * entre-temps ne se retrouve pas sans numéro ou écrasée en silence.
 *
 * Les brouillons sont renumérotés comme les documents publiés : sans ça, publier un brouillon plus
 * tard ferait resurgir l'ancien numéro.
 */
import { getCliClient } from 'sanity/cli'

const PROJET = 'k99pdqd1'

const ORDRE = [
  'desjardins',
  'anytime-fitness',
  'acces-physio',
  'jean-coutu-embrun',
  'enfin-libre',
  'le-roi-des-cartes',
  'opelai',
  'titan-diamond-tools',
  'ekip-jeunesse',
  'taverne-du-collectionneur',
  'hackcell',
  'loud', // échangé avec Pataphil
  'eltify', // la nouvelle fiche
  'super-golf', // remonté
  'nelly-dufour', // remonté
  'bar-le-vox', // remonté
  'bistro-b',
  'promo-vacances-soleil',
  'zone-detente-urbaine',
  'crossfit-sainte-foy',
  'bistro-de-la-gare',
  'boulangerie-du-vieux-chambly',
  'pataphil', // échangé avec Loud
  'qg-du-vieux-beloeil',
  'secrets-jamais-dits',
  'agence-allies',
  'boutique-tpm',
  'lylou',
  'garage-la-touche-finale',
  'cpa-sainte-julie', // voulue bas, à côté de la Touche Finale
  'garno',
  'cracheur-de-feu',
  'piment-szechuan',
  'snack-en-masse',
  'du-pain-et-des-reves',
  'verger-francois-legault',
]

type Fiche = { _id: string; slug: string; ordre: number }

async function main() {
  const essai = process.argv.includes('--essai')
  const client = getCliClient({ apiVersion: '2024-10-01' })

  if (client.config().projectId !== PROJET) {
    throw new Error(`Mauvais projet Sanity : ${client.config().projectId} au lieu de ${PROJET}.`)
  }

  // perspective « raw » : les brouillons comptent, sinon Eltify serait invisible.
  const fiches: Fiche[] = await client
    .withConfig({ perspective: 'raw' })
    .fetch(`*[_type == 'realisation']{_id, 'slug': slug.current, ordre}`)

  const connus = new Set(fiches.map((f) => f.slug))
  const voulus = new Set(ORDRE)
  const manquantes = ORDRE.filter((s) => !connus.has(s))
  const oubliees = [...connus].filter((s) => !voulus.has(s))
  if (manquantes.length || oubliees.length) {
    throw new Error(
      [
        manquantes.length ? `Absentes du dataset : ${manquantes.join(', ')}` : '',
        oubliees.length ? `Absentes de la liste ORDRE : ${oubliees.join(', ')}` : '',
      ]
        .filter(Boolean)
        .join('\n'),
    )
  }

  const rang = new Map(ORDRE.map((slug, i) => [slug, i + 1]))
  const aChanger = fiches
    .map((f) => ({ ...f, neuf: rang.get(f.slug)! }))
    .filter((f) => f.ordre !== f.neuf)
    .sort((a, b) => a.neuf - b.neuf)

  if (aChanger.length === 0) {
    console.log('Tout est déjà au bon rang. Rien à faire.')
    return
  }

  for (const f of aChanger) {
    const brouillon = f._id.startsWith('drafts.') ? ' (brouillon)' : ''
    console.log(`${String(f.ordre).padStart(2)} -> ${String(f.neuf).padStart(2)}  ${f.slug}${brouillon}`)
  }

  if (essai) {
    console.log(`\nEssai : ${aChanger.length} fiche(s) seraient renumérotées. Rien n'a été écrit.`)
    return
  }

  const transaction = aChanger.reduce(
    (t, f) => t.patch(f._id, (p) => p.set({ ordre: f.neuf })),
    client.transaction(),
  )
  await transaction.commit()

  console.log(`\n${aChanger.length} fiche(s) renumérotées.`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
