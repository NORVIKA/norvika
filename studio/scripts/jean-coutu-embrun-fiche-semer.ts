/**
 * Crée la fiche de réalisation du Jean Coutu Embrun, en brouillon, et téléverse son logo.
 *
 * Le mandat : la captation vidéo de l'ouverture d'une pharmacie Jean Coutu, trois vidéos montées
 * en deux formats. Le logo est détouré de son fond blanc. Pas de photo du mandat ni de vidéo sur la
 * fiche : on y voit des clients et des employés identifiables. Pas de bouton de portfolio non plus,
 * la page du mandat n'existe pas encore sur Adobe Portfolio (ajouter le lien dans le Studio après).
 *
 *   cd studio && npx sanity exec scripts/jean-coutu-embrun-fiche-semer.ts --with-user-token -- --essai
 *   cd studio && npx sanity exec scripts/jean-coutu-embrun-fiche-semer.ts --with-user-token
 *
 * La fiche est posée en BROUILLON. Le script refuse de travailler si elle existe déjà.
 */
import { createReadStream, existsSync } from 'node:fs'

import { getCliClient } from 'sanity/cli'

const PROJET = 'k99pdqd1'
const ID = 'realisation-jean-coutu-embrun'
const LOGO = {
  chemin: '/Users/lau/Desktop/logo-jean-coutu.png',
  fichier: 'jean-coutu-logo.png',
  titre: 'Jean Coutu',
}

const FICHE = {
  _type: 'realisation',
  nom: 'Jean Coutu Embrun',
  slug: { _type: 'slug', current: 'jean-coutu-embrun' },
  secteur: 'Pharmacie',
  categories: ['photo-video'],
  resume: "Une matinée d'ouverture, une pharmacie encore vide, et des vidéos qui la montrent à son meilleur.",
  besoin:
    "Le Jean Coutu d'Embrun ouvrait ses portes, et la pharmacie voulait des vidéos pour son site web " +
    "et ses réseaux sociaux : un format vertical pour les Reels, un format horizontal pour le site et " +
    "Facebook. La vedette devait être le magasin, avec la cérémonie en fin de parcours. Les règles " +
    "étaient strictes. Aucun client filmé en train de magasiner, aucune information de patient à " +
    "l'image, donc une captation terminée avant 9h30.",
  mandat:
    "On est arrivés à 6h15 pour filmer le magasin vide : la section des cosmétiques, le nouveau " +
    "laboratoire, la machine de distribution automatisée, les casiers de ramassage libre-service et " +
    "la livraison gratuite. Le tournage s'est poursuivi avec la cérémonie et la coupure du ruban. " +
    "Au montage, de la musique et des textes à l'écran en français et en anglais, sans narration. " +
    "Deux vidéos sont nées de ce tournage, « Grande ouverture » et « Visite du magasin », livrées en " +
    "4K et en 1080p, en versions horizontale et verticale, avec une version sans aucun client à " +
    "l'image. Après les premiers montages, on a repris les textes avec la typographie de la marque " +
    "et recréé le logo « Jean Coutu Embrun » selon leur modèle. Une sélection d'images inutilisées, " +
    "classées par thème, est restée à la pharmacie en souvenir de la journée.",
  resultat:
    "Des vidéos aux couleurs de la marque, prêtes pour le site, Facebook et les Reels, et les plus " +
    "belles images de la journée entre les mains de la pharmacie.",
  logoStyle: 'transparent',
  logoForme: 'wide',
  // La place sur la page se décide dans realisations-ordre.ts.
  ordre: 36,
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
