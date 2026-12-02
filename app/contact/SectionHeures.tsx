import { horairesAVenir, phraseHoraire, sectionVisible } from "@/lib/kit-autonomie";
import { lignesHeures } from "@/lib/heures";
import type { Parametres, PageContact } from "@/lib/types-contenu";

/**
 * Section « Heures » de la page Contact (kit d'autonomie, 2026-12-02). Les heures viennent des
 * Infos de l'entreprise ; les textes, de la page Contact. Calculée au build, refaite chaque nuit :
 * une fermeture passée disparaît d'elle-même. Rien à montrer (section décochée, ni heures ni
 * fermeture à venir) : rien n'est rendu.
 */
export function SectionHeures({ t, parametres }: { t: PageContact["horaires"]; parametres: Parametres }) {
  if (!t || !sectionVisible(t)) return null;
  const lignes = lignesHeures(parametres.heuresOuverture);
  const exceptions = horairesAVenir(parametres.horairesExceptionnels);
  if (!lignes.length && !exceptions.length) return null;

  return (
    <section aria-labelledby="titre-heures" className="nv-heures">
      <h2 id="titre-heures" className="nv-heures-titre">
        {t.titre}
      </h2>
      {lignes.length ? (
        <dl className="nv-heures-liste">
          {lignes.map((l) => (
            <div key={l.jours} className="nv-heures-ligne">
              <dt>{l.jours}</dt>
              <dd data-ferme={l.heures ? undefined : ""}>{l.heures ?? t.ferme}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      {exceptions.length ? (
        <div className="nv-heures-exceptions">
          <h3>{t.titreExceptions}</h3>
          <ul>
            {exceptions.map((h) => (
              <li key={`${h.debut}-${h.fin ?? ""}`}>{phraseHoraire(h)}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
