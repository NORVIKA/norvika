import { heureLisible } from "@/lib/kit-autonomie";
import type { PlageHoraire } from "@/lib/types-contenu";

/**
 * Les heures habituelles, regroupées pour l'affichage de la section Heures (page Contact).
 * Les jours sont stockés en anglais : c'est la valeur que lit Google (Schema.org, app/layout.tsx).
 * Même liste, dans le même ordre, que JOURS dans studio/schemas/globaux.ts (le Studio n'importe
 * rien du site).
 */
const JOURS = [
  ["Monday", "Lundi"],
  ["Tuesday", "Mardi"],
  ["Wednesday", "Mercredi"],
  ["Thursday", "Jeudi"],
  ["Friday", "Vendredi"],
  ["Saturday", "Samedi"],
  ["Sunday", "Dimanche"],
] as const;

export type LigneHeures = { jours: string; heures: string | null };

/** « Lundi au vendredi », « Samedi et dimanche », « Mardi », « Lundi, mercredi et vendredi ». */
function nommer(indices: number[]): string {
  const noms = indices.map((i) => JOURS[i]![1]);
  const suite = indices.every((v, k) => k === 0 || v === indices[k - 1]! + 1);
  if (indices.length >= 3 && suite) return `${noms[0]} au ${noms[noms.length - 1]!.toLowerCase()}`;
  if (noms.length === 1) return noms[0]!;
  const minuscules = noms.map((n, k) => (k === 0 ? n : n.toLowerCase()));
  return `${minuscules.slice(0, -1).join(", ")} et ${minuscules[minuscules.length - 1]}`;
}

/**
 * Une ligne par groupe de jours qui ont exactement les mêmes heures, du lundi au dimanche. Un jour
 * absent de toutes les plages est fermé (`heures: null`). Rien saisi : liste vide, la section ne
 * paraît pas.
 */
export function lignesHeures(plages: PlageHoraire[] | null | undefined): LigneHeures[] {
  const valides = (plages ?? []).filter((p) => p?.jours?.length && heureLisible(p.ouverture) && heureLisible(p.fermeture));
  if (!valides.length) return [];
  const parJour = JOURS.map(([en]) =>
    valides
      .filter((p) => p.jours.includes(en))
      .map((p) => `${heureLisible(p.ouverture)} à ${heureLisible(p.fermeture)}`)
      .join(", ") || null,
  );
  const groupes = new Map<string, number[]>();
  parJour.forEach((h, i) => {
    const cle = h ?? "";
    groupes.set(cle, [...(groupes.get(cle) ?? []), i]);
  });
  return [...groupes.entries()]
    .sort(([, a], [, b]) => a[0]! - b[0]!)
    .map(([cle, indices]) => ({ jours: nommer(indices), heures: cle || null }));
}
