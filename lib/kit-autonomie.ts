/**
 * KIT D'AUTONOMIE NORVIKA : ce que le site fait des champs du kit (sanity/kit-autonomie.ts).
 * Source unique : _ressources/sanity-kit-autonomie/. Copié tel quel dans chaque site
 * (lib/kit-autonomie.ts). Fonctions pures, sans dépendance : testées par tests/kit-autonomie.test.ts.
 *
 * Les pages sont figées à la publication. Ces fonctions décident donc au BUILD de ce qui s'affiche
 * aujourd'hui ; la reconstruction de nuit (custom-worker.ts) refait ce calcul chaque nuit.
 */

export const KIT_AUTONOMIE_VERSION = '1.0.0'

/** Fuseau de Montréal (America/Montreal est un alias de celui-ci). */
export const FUSEAU = 'America/Toronto'

/** Aujourd'hui à Montréal, en AAAA-MM-JJ, comparable aux dates de Sanity. */
export function aujourdhui(maintenant: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: FUSEAU, year: 'numeric', month: '2-digit', day: '2-digit' }).format(maintenant)
}

/** Ajoute des jours à une date AAAA-MM-JJ. */
export function ajouterJours(jour: string, n: number): string {
  const [a = 1970, m = 1, j = 1] = jour.split('-').map(Number)
  return new Date(Date.UTC(a, m - 1, j + n)).toISOString().slice(0, 10)
}

/* ------------------------------------------------------------------------------------------ */
/* Bandeau d'annonce                                                                           */
/* ------------------------------------------------------------------------------------------ */

export type LienAction = { texte?: string; url?: string }
export type BandeauAnnonce = { actif?: boolean; texte?: string; lien?: LienAction; debut?: string; fin?: string }

/** Le bandeau à afficher aujourd'hui, ou null. */
export function bandeauDuJour(bandeau: BandeauAnnonce | null | undefined, jour: string = aujourdhui()): BandeauAnnonce | null {
  if (!bandeau?.actif || !bandeau.texte?.trim()) return null
  if (bandeau.debut && jour < bandeau.debut) return null
  if (bandeau.fin && jour > bandeau.fin) return null
  return bandeau
}

/* ------------------------------------------------------------------------------------------ */
/* Horaires exceptionnels                                                                      */
/* ------------------------------------------------------------------------------------------ */

export type HoraireExceptionnel = {
  debut?: string
  fin?: string
  etat?: 'ferme' | 'heures'
  ouverture?: string
  fermeture?: string
  motif?: string
}

type HoraireValide = HoraireExceptionnel & { debut: string }

const dernierJour = (h: HoraireValide) => (h.fin && h.fin >= h.debut ? h.fin : h.debut)

function valides(liste: HoraireExceptionnel[] | null | undefined): HoraireValide[] {
  return (liste ?? []).filter((h): h is HoraireValide => typeof h?.debut === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(h.debut))
}

/** L'horaire exceptionnel qui couvre ce jour, ou null. Le premier saisi gagne s'ils se chevauchent. */
export function horaireDuJour(liste: HoraireExceptionnel[] | null | undefined, jour: string = aujourdhui()): HoraireValide | null {
  return valides(liste).find((h) => h.debut <= jour && jour <= dernierJour(h)) ?? null
}

/** Les horaires en cours ou à venir dans l'horizon (45 jours par défaut), du plus proche au plus loin. */
export function horairesAVenir(liste: HoraireExceptionnel[] | null | undefined, jour: string = aujourdhui(), horizonJours = 45): HoraireValide[] {
  const limite = ajouterJours(jour, horizonJours)
  return valides(liste)
    .filter((h) => dernierJour(h) >= jour && h.debut <= limite)
    .sort((a, b) => a.debut.localeCompare(b.debut))
}

/** « 15:30 » devient « 15 h 30 », « 10:00 » devient « 10 h ». */
export function heureLisible(hhmm?: string): string {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm ?? '')
  if (!m) return ''
  const h = String(Number(m[1]))
  return m[2] === '00' ? `${h} h` : `${h} h ${m[2]}`
}

const MOIS = new Intl.DateTimeFormat('fr-CA', { day: 'numeric', month: 'long', timeZone: 'UTC' })

function jourMois(iso: string): string {
  const [a = 1970, m = 1, j = 1] = iso.split('-').map(Number)
  return MOIS.format(new Date(Date.UTC(a, m - 1, j))).replace(/^1 /, '1er ')
}

/** « le 25 décembre », « du 24 au 26 décembre », « du 30 décembre au 2 janvier ». L'année s'ajoute si elle n'est pas celle du jour. */
export function periodeLisible(h: HoraireValide, jour: string = aujourdhui()): string {
  const fin = dernierJour(h)
  const annee = (iso: string) => (iso.slice(0, 4) !== jour.slice(0, 4) ? ` ${iso.slice(0, 4)}` : '')
  if (fin === h.debut) return `le ${jourMois(h.debut)}${annee(h.debut)}`
  const memeAnnee = h.debut.slice(0, 4) === fin.slice(0, 4)
  const memeMois = h.debut.slice(0, 7) === fin.slice(0, 7)
  // À cheval sur deux années, les deux s'écrivent toujours : « du 30 décembre 2026 au 2 janvier 2027 ».
  const debutTexte = memeMois ? jourMois(h.debut).split(' ')[0] : `${jourMois(h.debut)}${memeAnnee ? '' : ` ${h.debut.slice(0, 4)}`}`
  return `du ${debutTexte} au ${jourMois(fin)}${memeAnnee ? annee(fin) : ` ${fin.slice(0, 4)}`}`
}

/** La phrase à afficher : « Fermé le 25 décembre (Noël) », « Ouvert de 10 h à 15 h le 24 décembre ». */
export function phraseHoraire(h: HoraireValide, jour: string = aujourdhui()): string {
  const quand = periodeLisible(h, jour)
  const motif = h.motif?.trim() ? ` (${h.motif.trim()})` : ''
  if (h.etat === 'heures' && h.ouverture && h.fermeture) return `Ouvert de ${heureLisible(h.ouverture)} à ${heureLisible(h.fermeture)} ${quand}${motif}`
  return `Fermé ${quand}${motif}`
}

/**
 * Pour le Schema.org LocalBusiness : specialOpeningHoursSpecification. Un jour fermé s'écrit
 * opens = closes = 00:00 (convention de schema.org). Seulement les horaires en cours ou à venir.
 */
export function heuresSpecialesSchema(liste: HoraireExceptionnel[] | null | undefined, jour: string = aujourdhui()) {
  return horairesAVenir(liste, jour, 366).map((h) => {
    const heures = h.etat === 'heures' && h.ouverture && h.fermeture
    return {
      '@type': 'OpeningHoursSpecification',
      validFrom: h.debut,
      validThrough: dernierJour(h),
      opens: heures ? h.ouverture : '00:00',
      closes: heures ? h.fermeture : '00:00',
    }
  })
}

/* ------------------------------------------------------------------------------------------ */
/* Interrupteurs, statuts, liens                                                               */
/* ------------------------------------------------------------------------------------------ */

/** Une section sans le champ (semée avant l'interrupteur) reste affichée. */
export function sectionVisible(section: { afficher?: boolean } | null | undefined): boolean {
  return !!section && section.afficher !== false
}

export type Statut = 'disponible' | 'nouveau' | 'saison' | 'epuise'

const LIBELLES: Record<Statut, string | null> = { disponible: null, nouveau: 'Nouveau', saison: 'De saison', epuise: 'Épuisé' }

/** La mention à afficher sur la fiche, ou null quand le produit est simplement disponible. */
export function libelleStatut(statut?: string | null): string | null {
  return statut && statut in LIBELLES ? LIBELLES[statut as Statut] : null
}

/** Pour le Schema.org Product / Offer. */
export function disponibiliteSchema(statut?: string | null): string {
  return statut === 'epuise' ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock'
}

/** Vrai pour une adresse http(s) d'un autre site : elle s'ouvre dans un nouvel onglet. */
export function estExterne(url: string | undefined, hoteDuSite?: string): boolean {
  if (!url || !/^https?:\/\//i.test(url)) return false
  if (!hoteDuSite) return true
  try {
    const hote = new URL(url).hostname.replace(/^www\./, '')
    return hote !== hoteDuSite.replace(/^www\./, '')
  } catch {
    return true
  }
}

/** Les attributs d'un lien du kit : nouvel onglet et rel="noopener" pour un autre site. */
export function attributsLien(lien: LienAction | null | undefined, hoteDuSite?: string): { href: string; target?: '_blank'; rel?: string } | null {
  if (!lien?.url || !lien.texte?.trim()) return null
  return estExterne(lien.url, hoteDuSite) ? { href: lien.url, target: '_blank', rel: 'noopener' } : { href: lien.url }
}
