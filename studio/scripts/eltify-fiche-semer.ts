/**
 * Crée la fiche de réalisation d'Eltify, en brouillon, et téléverse son logo.
 *
 * Pourquoi : le mandat (photos, vidéo verticale et visuels informatifs pour une fiche Amazon)
 * n'était ni sur norvika.ca ni sur le portfolio Adobe. Le logo n'existait en fichier nulle part,
 * il a été détourné de l'étiquette du produit sur la photo 266A2711-2.jpg.
 *
 *   cd studio && npx sanity exec scripts/eltify-fiche-semer.ts --with-user-token -- --essai
 *   cd studio && npx sanity exec scripts/eltify-fiche-semer.ts --with-user-token
 *
 * La fiche est posée en BROUILLON : elle n'apparaît pas sur le site tant que personne n'a cliqué
 * « Publier » dans le Studio. Le script refuse de travailler si une fiche Eltify existe déjà,
 * publiée ou en brouillon, pour qu'un deuxième lancement ne puisse rien écraser.
 *
 * La photo du mandat est une capture de la vraie fiche Amazon, détourée de sa fenêtre de
 * navigateur : c'est ce qui montre le plus vite que le mandat servait une boutique Amazon.
 */
import { createReadStream, existsSync } from 'node:fs'

import { getCliClient } from 'sanity/cli'

const PROJET = 'k99pdqd1'
const ID = 'realisation-eltify'
const IMAGES = {
  logo: {
    chemin: '/Users/lau/Desktop/logo-eltify.png',
    fichier: 'eltify-logo.png',
    titre: 'Eltify',
  },
  couverture: {
    chemin: '/Users/lau/Desktop/eltify-couverture-C-amazon.jpg',
    fichier: 'eltify-fiche-amazon.jpg',
    titre: 'La fiche Amazon d’Eltify',
    alt: 'La fiche Amazon du matelas à langer Eltify, avec nos photos et nos visuels dans le carrousel.',
  },
}

const FICHE = {
  _type: 'realisation',
  nom: 'Eltify',
  slug: { _type: 'slug', current: 'eltify' },
  // Le canal fait partie du mandat autant que le secteur : c'est le petit texte au-dessus du nom,
  // et c'est là que le visiteur doit comprendre tout de suite qu'on produit du contenu pour Amazon.
  secteur: 'Accessoires pour bébé vendus sur Amazon',
  categories: ['photo-video'],
  // Eltify n'a pas de site : sa fiche Amazon est la seule adresse où on peut voir le produit.
  // Le brief de production citait B0FJCYK713 comme fiche de référence ; la fiche vendue par
  // Eltify, celle qui porte nos images, est B0FJD7QLB2 (vérifiée à l'écran le 2026-12-10).
  siteWeb: 'https://www.amazon.ca/dp/B0FJD7QLB2',
  resume:
    "Tout le contenu visuel d'une fiche Amazon : les photos du produit, une vidéo verticale, et les " +
    'visuels qui expliquent chaque fonction.',
  besoin:
    "Sur Amazon, les images sont la page de vente. L'acheteur fait défiler quelques vignettes, ne touche " +
    "jamais le produit, et compare avec vingt fiches concurrentes dans le même onglet. Eltify vend un matelas " +
    "à langer qui se plie en format compact, s'accroche à une poussette et range lingettes et couches, mais " +
    "rien de tout ça ne se devine sur une photo prise à la hâte. Il fallait une série qui montre chaque " +
    'fonction, qui tienne debout en vignette comme en plein écran, et qui entre dans les formats de la fiche.',
  mandat:
    "Une demi-journée de tournage, en studio puis en situation : à la maison, dans l'auto, accroché à une " +
    'poussette. Pour chaque coloris, dix photos retouchées, une vidéo verticale en 4K et sept visuels ' +
    "informatifs qui mettent chacun une fonction de l'avant, texte court et pictos à l'appui. Le tout livré " +
    "en carré 4000 x 4000 px, largement de quoi alimenter le zoom d'Amazon, et en 9:16 pour les réseaux.",
  resultat: "Une fiche Amazon où chaque fonction du produit se comprend sans lire une ligne.",
  logoStyle: 'transparent',
  logoForme: 'wide',
  // Ordre à la création seulement : la fiche est née en 33, à la fin. L'ordre de la page est
  // reposé depuis par realisations-ordre-2026-12-10.ts, qui met Eltify en 11. C'est cette
  // liste-là qui fait foi, pas ce chiffre.
  ordre: 33,
  afficher: true,
}

async function main() {
  const essai = process.argv.includes('--essai')
  const client = getCliClient({ apiVersion: '2024-10-01' })

  if (client.config().projectId !== PROJET) {
    throw new Error(`Mauvais projet Sanity : ${client.config().projectId} au lieu de ${PROJET}.`)
  }

  const existantes: { _id: string }[] = await client.fetch(
    `*[_type == 'realisation' && (slug.current == 'eltify' || _id in [$id, $brouillon])]{_id}`,
    { id: ID, brouillon: `drafts.${ID}` },
  )
  if (existantes.length > 0) {
    console.log(`Une fiche Eltify existe déjà (${existantes.map((d) => d._id).join(', ')}). Rien à faire.`)
    return
  }

  for (const { chemin } of Object.values(IMAGES)) {
    if (!existsSync(chemin)) {
      throw new Error(`Image introuvable : ${chemin}`)
    }
  }

  if (essai) {
    console.log(`Essai : création du brouillon drafts.${ID}.`)
    console.log(JSON.stringify(FICHE, null, 2))
    console.log(Object.values(IMAGES).map((i) => `à téléverser : ${i.chemin}`).join('\n'))
    return
  }

  // Sanity reconnaît une image déjà téléversée à son empreinte : rejouer le script ne crée pas
  // de doublon dans la bibliothèque de médias.
  const televerser = async ({ chemin, fichier, titre }: { chemin: string; fichier: string; titre: string }) =>
    (await client.assets.upload('image', createReadStream(chemin), { filename: fichier, title: titre }))._id

  const logo = await televerser(IMAGES.logo)
  const couverture = await televerser(IMAGES.couverture)

  await client.create({
    ...FICHE,
    _id: `drafts.${ID}`,
    logo: { _type: 'image', asset: { _type: 'reference', _ref: logo } },
    couverture: { _type: 'image', asset: { _type: 'reference', _ref: couverture }, alt: IMAGES.couverture.alt },
  })

  console.log(`Brouillon créé : drafts.${ID} (logo ${logo}, couverture ${couverture}).`)
  console.log('Ouvrez le Studio, relisez la fiche, puis cliquez « Publier ».')
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
