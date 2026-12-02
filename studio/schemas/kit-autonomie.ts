/**
 * KIT D'AUTONOMIE NORVIKA : les schémas Sanity communs à tous les nouveaux sites.
 * Source unique : _ressources/sanity-kit-autonomie/ (approuvé par William le 2026-11-21).
 * Copié tel quel dans chaque site (sanity/schemas/kit-autonomie.ts). Ne pas le modifier dans un
 * site : un correctif se fait ici, puis se recopie.
 *
 * Ce que le client gère seul grâce à ce fichier :
 *   1. les horaires exceptionnels datés (jours fériés, vacances, tempête) ;
 *   2. le bandeau d'annonce, avec dates de début et de fin ;
 *   3. l'adresse qui reçoit le formulaire, le message de confirmation, les choix « type de demande » ;
 *   4. le texte et la destination d'un bouton (réservation, commande, inscription) ;
 *   5. l'affichage de chaque section (interrupteur) ;
 *   6. le statut d'un produit ou d'un plat (nouveau, de saison, épuisé).
 *
 * Les dates sont des jours entiers (AAAA-MM-JJ), en heure de Montréal. Le site les applique à
 * chaque publication ET à la reconstruction de nuit (custom-worker.ts) : sans elle, un bandeau
 * dont la date de fin est passée reste affiché jusqu'à la prochaine publication.
 *
 * Volontairement autonome : aucun import du site. Le Studio n'a pas toujours les alias « @/ ».
 */
import { defineArrayMember, defineField, defineType, type DateRule } from 'sanity'

export const KIT_AUTONOMIE_VERSION = '1.0.0'

/** Identifiant fixe du document « Formulaire de contact » : la route API le lit par cet _id. */
export const ID_FORMULAIRE_CONTACT = 'formulaireContact'

const HEURE = /^([01]\d|2[0-3]):[0-5]\d$/
const COURRIEL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Aujourd'hui à Montréal, en AAAA-MM-JJ (même calcul que lib/kit-autonomie.ts). */
function aujourdhui(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())
}

/** « 2026-12-25 » devient « 25 décembre 2026 » (aperçus du Studio seulement). */
function dateLisible(iso?: string): string {
  if (!iso) return ''
  const [a = 1970, m = 1, j = 1] = iso.split('-').map(Number)
  const texte = new Intl.DateTimeFormat('fr-CA', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(a, m - 1, j)))
  return texte.replace(/^1 /, '1er ')
}

type AvecDates = { debut?: string; fin?: string }

/** La date de fin ne peut pas précéder la date de début. */
const finApresDebut = (rule: DateRule) =>
  rule.custom((fin: unknown, ctx) => {
    const debut = (ctx.parent as AvecDates | undefined)?.debut
    if (typeof fin !== 'string' || !debut) return true
    return fin >= debut ? true : 'La date de fin doit être le même jour que la date de début, ou après.'
  })

/* ------------------------------------------------------------------------------------------ */
/* 1. Horaires exceptionnels                                                                   */
/* ------------------------------------------------------------------------------------------ */

type Exception = AvecDates & { etat?: string }

export const horaireExceptionnel = defineType({
  name: 'horaireExceptionnel',
  title: 'Horaire exceptionnel',
  type: 'object',
  fields: [
    defineField({
      name: 'debut',
      title: 'Premier jour',
      type: 'date',
      options: { dateFormat: 'D MMMM YYYY' },
      validation: (rule) => rule.required().error('Choisissez le jour.'),
    }),
    defineField({
      name: 'fin',
      title: 'Dernier jour',
      type: 'date',
      options: { dateFormat: 'D MMMM YYYY' },
      description: 'Laissez vide pour une seule journée.',
      validation: finApresDebut,
    }),
    defineField({
      name: 'etat',
      title: 'Ce jour-là',
      type: 'string',
      initialValue: 'ferme',
      options: { list: [{ title: 'Fermé', value: 'ferme' }, { title: 'Heures modifiées', value: 'heures' }], layout: 'radio', direction: 'horizontal' },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'ouverture',
      title: 'Ouverture',
      type: 'string',
      description: 'Format 24 h, ex. : 10:00',
      hidden: ({ parent }) => (parent as Exception | undefined)?.etat !== 'heures',
      validation: (rule) =>
        rule.custom((v: unknown, ctx) => {
          if ((ctx.parent as Exception | undefined)?.etat !== 'heures') return true
          if (typeof v !== 'string' || !v) return 'Indiquez l’heure d’ouverture.'
          return HEURE.test(v) ? true : 'Écrivez l’heure en format 24 h, ex. : 09:30'
        }),
    }),
    defineField({
      name: 'fermeture',
      title: 'Fermeture',
      type: 'string',
      description: 'Format 24 h, ex. : 15:00',
      hidden: ({ parent }) => (parent as Exception | undefined)?.etat !== 'heures',
      validation: (rule) =>
        rule.custom((v: unknown, ctx) => {
          const parent = ctx.parent as (Exception & { ouverture?: string }) | undefined
          if (parent?.etat !== 'heures') return true
          if (typeof v !== 'string' || !v) return 'Indiquez l’heure de fermeture.'
          if (!HEURE.test(v)) return 'Écrivez l’heure en format 24 h, ex. : 17:00'
          return !parent.ouverture || v > parent.ouverture ? true : 'La fermeture doit venir après l’ouverture.'
        }),
    }),
    defineField({
      name: 'motif',
      title: 'Raison (facultatif)',
      type: 'string',
      description: 'Affichée à côté de la date, ex. : Noël, vacances annuelles, tempête.',
      validation: (rule) => rule.max(60),
    }),
  ],
  validation: (rule) =>
    rule
      .custom((v: unknown) => {
        const e = v as Exception | undefined
        const dernier = e?.fin || e?.debut
        return dernier && dernier < aujourdhui() ? 'Cette date est passée : elle ne s’affiche plus sur le site. Vous pouvez la retirer.' : true
      })
      .warning(),
  preview: {
    select: { debut: 'debut', fin: 'fin', etat: 'etat', motif: 'motif', ouverture: 'ouverture', fermeture: 'fermeture' },
    prepare: ({ debut, fin, etat, motif, ouverture, fermeture }) => ({
      title: [motif, etat === 'heures' ? `${ouverture ?? '?'} à ${fermeture ?? '?'}` : 'Fermé'].filter(Boolean).join(' : '),
      subtitle: fin && fin !== debut ? `Du ${dateLisible(debut)} au ${dateLisible(fin)}` : dateLisible(debut),
    }),
  },
})

/** Le champ à poser dans le document des infos du commerce. */
export const champHorairesExceptionnels = (options: { group?: string } = {}) =>
  defineField({
    name: 'horairesExceptionnels',
    title: 'Horaires exceptionnels',
    description:
      'Jours fériés, vacances, fermeture imprévue. Le site les annonce d’avance et les retire tout seul une fois passés (la nuit suivante). Vos heures habituelles ne changent pas.',
    type: 'array',
    of: [defineArrayMember({ type: 'horaireExceptionnel' })],
    ...options,
  })

/* ------------------------------------------------------------------------------------------ */
/* 2. Lien d'action (bouton de réservation, commande, inscription)                             */
/* ------------------------------------------------------------------------------------------ */

export const lienAction = defineType({
  name: 'lienAction',
  title: 'Bouton',
  type: 'object',
  fields: [
    defineField({
      name: 'texte',
      title: 'Texte du bouton',
      type: 'string',
      description: 'Court et clair, ex. : Réserver une table',
      validation: (rule) => rule.required().max(40),
    }),
    defineField({
      name: 'url',
      title: 'Où il mène',
      type: 'url',
      description:
        'Une adresse complète (https://...) pour un autre site, comme votre outil de réservation ; /contact pour une page de votre site ; tel:4505551234 pour appeler.',
      validation: (rule) => rule.required().uri({ allowRelative: true, scheme: ['http', 'https', 'mailto', 'tel'] }),
    }),
  ],
  preview: { select: { title: 'texte', subtitle: 'url' } },
})

/* ------------------------------------------------------------------------------------------ */
/* 3. Bandeau d'annonce                                                                         */
/* ------------------------------------------------------------------------------------------ */

type Bandeau = AvecDates & { actif?: boolean; texte?: string }

export const bandeauAnnonce = defineType({
  name: 'bandeauAnnonce',
  title: 'Bandeau d’annonce',
  type: 'object',
  description: 'Une ligne en haut de toutes les pages : fermeture, nouveauté, événement.',
  fields: [
    defineField({ name: 'actif', title: 'Afficher le bandeau', type: 'boolean', initialValue: false }),
    defineField({
      name: 'texte',
      title: 'Texte',
      type: 'string',
      description: 'Une phrase. Au-delà de 90 caractères, elle passe sur deux lignes au téléphone.',
      validation: (rule) => [
        rule.max(140),
        rule.custom((v: unknown, ctx) => ((ctx.parent as Bandeau | undefined)?.actif && !v ? 'Écrivez le texte du bandeau, ou décochez « Afficher le bandeau ».' : true)),
        rule.custom((v: unknown) => (typeof v === 'string' && v.length > 90 ? 'Ce texte passera sur deux lignes au téléphone.' : true)).warning(),
      ],
    }),
    defineField({ name: 'lien', title: 'Lien (facultatif)', type: 'lienAction' }),
    defineField({
      name: 'debut',
      title: 'Afficher à partir du',
      type: 'date',
      options: { dateFormat: 'D MMMM YYYY' },
      description: 'Facultatif. Vide : affiché dès la publication.',
    }),
    defineField({
      name: 'fin',
      title: 'Retirer après le',
      type: 'date',
      options: { dateFormat: 'D MMMM YYYY' },
      description: 'Facultatif. Le bandeau disparaît la nuit suivant ce jour-là. Vide : il reste tant que la case est cochée.',
      validation: finApresDebut,
    }),
  ],
})

/* ------------------------------------------------------------------------------------------ */
/* 4. Formulaire de contact (document unique, _id fixe « formulaireContact »)                  */
/* ------------------------------------------------------------------------------------------ */

export const formulaireContact = defineType({
  name: 'formulaireContact',
  title: 'Formulaire de contact',
  type: 'document',
  fields: [
    defineField({
      name: 'destinataire',
      title: 'Adresse qui reçoit les demandes',
      type: 'string',
      description:
        'Toutes les demandes du formulaire arrivent ici, quelques secondes après la publication. Après un changement, envoyez-vous un message test. Utilisez une adresse d’entreprise : elle n’est jamais affichée sur le site, mais elle reste lisible par l’accès public de Sanity.',
      validation: (rule) => [
        rule.required().error('Sans adresse, les demandes partent vers l’adresse de secours prévue par Norvika.'),
        rule.custom((v: unknown) => (typeof v !== 'string' || COURRIEL.test(v.trim()) ? true : 'Cette adresse courriel n’est pas valide.')),
      ],
    }),
    defineField({
      name: 'messageConfirmation',
      title: 'Message affiché après l’envoi',
      type: 'text',
      rows: 3,
      initialValue: 'Merci, votre message est bien parti. Nous vous répondrons sous peu.',
      description: 'Ce que la personne lit une fois sa demande envoyée. Si vous promettez un délai, tenez-le.',
      validation: (rule) => rule.required().max(300),
    }),
    defineField({
      name: 'typesDemande',
      title: 'Choix du menu « Type de demande »',
      type: 'array',
      of: [defineArrayMember({ type: 'string', validation: (rule) => rule.required().max(60) })],
      options: { layout: 'tags' },
      description: 'Ex. : Réservation de groupe, Traiteur, Autre. Laissez vide pour ne pas afficher ce menu. Huit choix au maximum.',
      validation: (rule) => rule.max(8).unique(),
    }),
  ],
  preview: { prepare: () => ({ title: 'Formulaire de contact' }) },
})

/* ------------------------------------------------------------------------------------------ */
/* 5. Interrupteur de section et 6. statut d'un produit ou d'un plat                           */
/* ------------------------------------------------------------------------------------------ */

/**
 * À poser dans chaque section qu'on peut retirer sans perdre son contenu. Un document semé avant
 * l'interrupteur n'a pas le champ : le site traite « absent » comme « affiché » (sectionVisible).
 */
export const champAfficher = (options: { group?: string; title?: string } = {}) =>
  defineField({
    name: 'afficher',
    title: options.title ?? 'Afficher cette section',
    type: 'boolean',
    initialValue: true,
    description: 'Décochez pour retirer la section du site sans perdre son contenu. Recochez pour la remettre.',
    ...(options.group ? { group: options.group } : {}),
  })

export const STATUTS_OFFRE = [
  { title: 'Disponible', value: 'disponible' },
  { title: 'Nouveau', value: 'nouveau' },
  { title: 'De saison', value: 'saison' },
  { title: 'Épuisé', value: 'epuise' },
] as const

/** À poser dans les types produit, plat, forfait. */
export const champStatut = (options: { group?: string } = {}) =>
  defineField({
    name: 'statut',
    title: 'Statut',
    type: 'string',
    initialValue: 'disponible',
    options: { list: STATUTS_OFFRE.map((s) => ({ ...s })), layout: 'radio', direction: 'horizontal' },
    description: '« Épuisé » garde la fiche visible avec la mention, pour qu’on sache que ça revient. Pour la retirer, décochez son affichage.',
    ...(options.group ? { group: options.group } : {}),
  })

/** Les types à ajouter au schéma du site, AVANT appliquerGardes (regles.ts). */
export const typesKitAutonomie = [horaireExceptionnel, lienAction, bandeauAnnonce, formulaireContact]
