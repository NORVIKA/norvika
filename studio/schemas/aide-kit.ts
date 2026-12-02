/**
 * Aide sous les champs du kit d'autonomie qui n'en ont pas (2026-12-02). Le Studio de norvika exige
 * une aide sous CHAQUE champ (scripts/verifier-aide.ts, bloquant au déploiement), et le kit 1.0.0 en
 * laisse quatre sans. Le fichier du kit reste identique à sa source (le garde-fou compare les
 * empreintes) : l'aide s'ajoute ici, à l'enregistrement des types. À retirer quand le kit les portera
 * lui-même (version 1.0.1, noté dans _admin/PROGRESSION-norvika-kit-autonomie.md).
 */
const AIDE: Record<string, Record<string, string>> = {
  horaireExceptionnel: {
    debut: 'Le jour où l’horaire spécial commence. Il disparaît du site le lendemain du dernier jour.',
    etat: 'Fermé toute la journée, ou ouvert avec d’autres heures que d’habitude.',
  },
  bandeauAnnonce: {
    actif: 'Cochez pour afficher le bandeau. Décochez pour le retirer sans perdre le texte.',
    lien: 'Un bouton à la fin du texte, ex. : Écrivez-nous, vers /contact. Laissez vide si le texte se suffit.',
  },
}

type Champ = { name: string; description?: unknown }
type Type = { name: string; fields?: Champ[] }

export function avecAideDuKit<T extends Type>(types: readonly T[]): T[] {
  return types.map((type) => {
    const aide = AIDE[type.name]
    if (!aide || !type.fields) return type
    return { ...type, fields: type.fields.map((c) => (c.description || !aide[c.name] ? c : { ...c, description: aide[c.name] })) }
  })
}
