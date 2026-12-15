/**
 * Crée la fiche de réalisation d'Accès Physio, en brouillon, et téléverse son logo.
 *
 * Le mandat : la captation d'un congrès de médecins et deux vidéos montées. Le logo est détouré
 * de son fond blanc. Pas de photo du mandat ni de vidéo sur la fiche : la soirée montre des
 * personnes identifiables, et le champ vidéo n'accepte que YouTube. Le bouton de la fiche mène à
 * la page du mandat sur le portfolio.
 *
 *   cd studio && npx sanity exec scripts/acces-physio-fiche-semer.ts --with-user-token -- --essai
 *   cd studio && npx sanity exec scripts/acces-physio-fiche-semer.ts --with-user-token
 *
 * La fiche est posée en BROUILLON. Le script refuse de travailler si elle existe déjà.
 */
import { createReadStream, existsSync } from 'node:fs'

import { getCliClient } from 'sanity/cli'

const PROJET = 'k99pdqd1'
const ID = 'realisation-acces-physio'
const LOGO = {
  chemin: '/Users/lau/Desktop/logo-acces-physio.png',
  fichier: 'acces-physio-logo.png',
  titre: 'Accès Physio',
}

const FICHE = {
  _type: 'realisation',
  nom: 'Accès Physio',
  slug: { _type: 'slug', current: 'acces-physio' },
  secteur: 'Clinique de physiothérapie',
  categories: ['photo-video'],
  siteWeb: 'https://www.accesphysio.com',
  lienPortfolio: 'https://norvika.myportfolio.com/acces-physio',
  resume: "Un congrès d'un soir, et deux vidéos qui doivent tout raconter sans une seule parole.",
  besoin:
    "Accès Physio réunissait des médecins pour un congrès d'un soir à La Prairie. Trois heures, des " +
    "conférenciers, une salle pleine. L'équipe voulait en tirer des vidéos pour ses événements de " +
    "recrutement et ses réseaux sociaux. La contrainte venait de là. Dans un kiosque de recrutement " +
    "comme dans un fil d'actualité, personne n'entend le son. Les vidéos devaient donc se comprendre " +
    "entièrement à l'image. Il fallait aussi deux formats, parce qu'un écran de kiosque est " +
    "horizontal et qu'un téléphone ne l'est pas. Et une seule chance de filmer, un congrès ne se " +
    'reprend pas.',
  mandat:
    "On a couvert la soirée au complet, de l'installation à la fin des conférences, en travaillant de " +
    'façon discrète pour capter ce qui se passait sans le mettre en scène. Deux vidéos sont nées de ' +
    'cette captation, livrées chacune en vertical et en horizontal. Les coupes tombent sur le tempo ' +
    "de la musique, pour que le rythme porte le propos à la place du son. L'ensemble du matériel " +
    "filmé, les bonnes prises avant le montage, a été remis à la clinique avec les vidéos, pour " +
    "qu'elle puisse s'en resservir quand elle le voudra.",
  resultat:
    'Deux vidéos prêtes autant pour un kiosque que pour un téléphone, et toutes les images de la ' +
    'soirée qui restent entre les mains de la clinique.',
  logoStyle: 'transparent',
  logoForme: 'wide',
  // La place sur la page se décide dans realisations-ordre.ts.
  ordre: 35,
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
