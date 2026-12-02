import { estExterne } from "@/lib/kit-autonomie";

/**
 * Le bouton de réservation (kit d'autonomie) : un nouvel onglet seulement pour l'adresse d'un autre
 * site (le calendrier en ligne). Une page de norvika.ca, comme /contact, s'ouvre dans le même onglet.
 */
export function ongletRdv(url: string): { target?: "_blank"; rel?: string } {
  return estExterne(url, "norvika.ca") ? { target: "_blank", rel: "noopener noreferrer" } : {};
}
