/**
 * 2026-12-02 : kit d'autonomie, semis des deux réglages qui ont changé d'endroit. MÊMES valeurs,
 * nouvel endroit : le site ne change pas d'apparence.
 *  - Document « Formulaire de contact » (formulaireContact) : l'adresse qui reçoit les demandes
 *    (celle que la route utilisait déjà) et le message de confirmation (celui des deux formulaires,
 *    identiques le 2026-12-02).
 *  - « Bouton de réservation » des Infos de l'entreprise : le lien des Infos et le texte du Menu.
 * Les anciens champs restent (cachés) et servent de secours dans les requêtes du site.
 *
 *   cd studio && npx sanity exec scripts/kit-autonomie-semer.ts --with-user-token -- --essai
 *   cd studio && npx sanity exec scripts/kit-autonomie-semer.ts --with-user-token
 *
 * N'écrase rien : createIfNotExists et setIfMissing. Relancé, il ne fait rien.
 * ⚠️ Chaque écriture dans « production » relance la publication du site (webhook) : une seule transaction.
 * ⚠️ Projet de NORVIKA. Le script s'arrête si la configuration vise un autre projet.
 */
import { getCliClient } from 'sanity/cli'

const ID_PROJET = 'k99pdqd1'
const DESTINATAIRE = 'info@norvika.ca'
const essai = process.argv.includes('--essai')

const client = getCliClient({ apiVersion: '2025-02-19' })
if (client.config().projectId !== ID_PROJET || client.config().dataset !== 'production') {
  console.error(`⛔ La configuration vise ${client.config().projectId}/${client.config().dataset}, pas ${ID_PROJET}/production. Rien n'est écrit.`)
  process.exit(1)
}

type Lu = {
  lien: string | null
  texte: string | null
  merciBloc: string | null
  merciPage: string | null
  formulaire: string[]
  brouillonParametres: string | null
}

const lu = await client.fetch<Lu>(
  `{
    "lien": *[_id == "parametres"][0].lienRendezVous,
    "texte": *[_id == "navigation"][0].boutonRendezVous,
    "merciBloc": *[_id == "blocContact"][0].merciTexte,
    "merciPage": *[_id == "pageContact"][0].merciTexte,
    "formulaire": *[_id in ["formulaireContact", "drafts.formulaireContact"]]._id,
    "brouillonParametres": *[_id == "drafts.parametres"][0]._id
  }`,
  {},
  { perspective: 'raw' },
)

if (!lu.lien || !lu.texte || !lu.merciPage) {
  console.error('⛔ Valeur actuelle introuvable (lien, texte du bouton ou message de confirmation). Rien n’est écrit.')
  process.exit(1)
}
if (lu.merciBloc && lu.merciBloc !== lu.merciPage) {
  console.error('⛔ Les deux messages de confirmation diffèrent : un seul document les remplacerait par le même texte. Rien n’est écrit.')
  process.exit(1)
}

const bouton = { _type: 'lienAction', texte: lu.texte, url: lu.lien }
const tx = client.transaction()
tx.createIfNotExists({ _id: 'formulaireContact', _type: 'formulaireContact', destinataire: DESTINATAIRE, messageConfirmation: lu.merciPage })
tx.patch('parametres', (p) => p.setIfMissing({ boutonReservation: bouton }))
if (lu.brouillonParametres) tx.patch('drafts.parametres', (p) => p.setIfMissing({ boutonReservation: bouton }))

console.log(`Formulaire de contact : ${lu.formulaire.length ? 'existe déjà, laissé tel quel' : `créé (destinataire ${DESTINATAIRE})`}`)
console.log(`Message de confirmation : « ${lu.merciPage} »`)
console.log(`Bouton de réservation : « ${bouton.texte} », ${bouton.url}${lu.brouillonParametres ? ' (publié et brouillon)' : ''}`)

if (essai) {
  console.log('Essai : rien n’est écrit.')
} else {
  const r = await tx.commit()
  console.log(`✅ Écrit (transaction ${r.transactionId}).`)
}
