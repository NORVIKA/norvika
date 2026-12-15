/**
 * Crée la fiche de réalisation du Club patinage artistique Ste-Julie, en brouillon, et téléverse
 * son logo.
 *
 * Pourquoi : le site est en ligne et porte « Conception par Norvika » au pied de page, mais le
 * club n'avait pas de fiche sur norvika.ca. Le logo fourni est un disque posé sur un fond noir :
 * le disque est découpé pour qu'il tienne sur le bleu pâle de la fiche comme sur un fond foncé.
 *
 *   cd studio && npx sanity exec scripts/cpa-sainte-julie-fiche-semer.ts --with-user-token -- --essai
 *   cd studio && npx sanity exec scripts/cpa-sainte-julie-fiche-semer.ts --with-user-token
 *
 * La fiche est posée en BROUILLON : elle n'apparaît pas sur le site tant que personne n'a cliqué
 * « Publier » dans le Studio. Le script refuse de travailler si une fiche existe déjà, publiée ou
 * en brouillon, pour qu'un deuxième lancement ne puisse rien écraser.
 *
 * Pas de photo du mandat : « Production/Accueil.png » dans le dossier client montre une version
 * antérieure du site (« La glace où tout commence », 45 ans) et ne correspond plus à ce qui est en
 * ligne (« L'endroit où tout commence », près de 50 ans). Une capture à jour reste à faire.
 */
import { createReadStream, existsSync } from 'node:fs'

import { getCliClient } from 'sanity/cli'

const PROJET = 'k99pdqd1'
const ID = 'realisation-cpa-sainte-julie'
const LOGO = {
  chemin: '/Users/lau/Desktop/logo-cpa-sainte-julie.png',
  fichier: 'cpa-sainte-julie-logo.png',
  titre: 'Club patinage artistique Ste-Julie',
}

const FICHE = {
  _type: 'realisation',
  nom: 'Club patinage artistique Ste-Julie',
  slug: { _type: 'slug', current: 'cpa-sainte-julie' },
  secteur: 'Sport amateur, sans but lucratif',
  categories: ['site-web'],
  siteWeb: 'https://cpasaintejulie.ca',
  resume:
    "Le site d'un club de patinage de près de 50 ans, bâti pour que les parents trouvent leur " +
    'réponse sans écrire au conseil.',
  besoin:
    "Le club roule depuis près de 50 ans grâce à des parents bénévoles, et c'est à eux " +
    "qu'aboutissent toutes les questions. L'âge pour commencer, le bon niveau, le casque " +
    "obligatoire, ce que comprend le tarif, quand ouvrent les inscriptions. Les mêmes questions " +
    "reviennent saison après saison dans la boîte courriel du conseil, posées par des parents qui " +
    "hésitent encore à inscrire leur enfant. Il fallait un site qui réponde à la place des " +
    "bénévoles, et qui mène droit à la plateforme d'inscription.",
  mandat:
    "Un site complet, du premier coup d'œil jusqu'à l'inscription. Une page par programme, du " +
    'Patinage Plus au programme STAR, avec les préalables écrits noir sur blanc. Une page ' +
    "d'inscription qui mène à Splex, l'horaire des glaces à l'aréna, la liste des entraîneurs " +
    'certifiés, les pages du club et des événements, et une foire aux questions bâtie à partir ' +
    'des vraies questions des parents.',
  resultat: "Un parent trouve le bon programme, l'horaire et le tarif sans avoir à écrire à personne.",
  logoStyle: 'transparent',
  logoForme: 'square',
  // Ordre à la création seulement : la fiche est née à la fin. La position se décide ensuite,
  // comme pour Eltify, en reposant la liste complète.
  ordre: 34,
  afficher: true,
}

async function main() {
  const essai = process.argv.includes('--essai')
  const client = getCliClient({ apiVersion: '2024-10-01' })

  if (client.config().projectId !== PROJET) {
    throw new Error(`Mauvais projet Sanity : ${client.config().projectId} au lieu de ${PROJET}.`)
  }

  const existantes: { _id: string }[] = await client
    .withConfig({ perspective: 'raw' })
    .fetch(`*[_type == 'realisation' && (slug.current == $slug || _id in [$id, $brouillon])]{_id}`, {
      slug: FICHE.slug.current,
      id: ID,
      brouillon: `drafts.${ID}`,
    })
  if (existantes.length > 0) {
    console.log(`Une fiche existe déjà (${existantes.map((d) => d._id).join(', ')}). Rien à faire.`)
    return
  }

  if (!existsSync(LOGO.chemin)) {
    throw new Error(`Logo introuvable : ${LOGO.chemin}`)
  }

  if (essai) {
    console.log(`Essai : création du brouillon drafts.${ID}, avec le logo ${LOGO.chemin}.`)
    console.log(JSON.stringify(FICHE, null, 2))
    return
  }

  const asset = await client.assets.upload('image', createReadStream(LOGO.chemin), {
    filename: LOGO.fichier,
    title: LOGO.titre,
  })

  await client.create({
    ...FICHE,
    _id: `drafts.${ID}`,
    logo: { _type: 'image', asset: { _type: 'reference', _ref: asset._id } },
  })

  console.log(`Brouillon créé : drafts.${ID} (logo ${asset._id}).`)
  console.log('Ouvrez le Studio, relisez la fiche, puis cliquez « Publier ».')
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
