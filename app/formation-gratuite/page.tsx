import type { Metadata } from "next";
import { SiteShell } from "@/components/site/SiteShell";
import { obtenirContenu } from "@/lib/contenu";
import { CHEMIN_FORMATION_GRATUITE, SEANCE } from "@/lib/formation-gratuite";
import { imagePartage, partage } from "@/lib/meta";
import { FormulaireInscription } from "./FormulaireInscription";
import "./formation-gratuite.css";

/**
 * Page d'arrivée des pubs de la formation gratuite. Au « tu », comme les pubs. Hors du menu et de
 * Google : elle vit quelques semaines. Titre identique au carton de fin des pubs.
 */
const TITRE = "T’as un génie dans ton ordi.";
const DESCRIPTION = `Formation gratuite en ligne, ${SEANCE.jour.toLowerCase()} à 11 h. Une heure pour confier un vrai travail à ton IA.`;

export const dynamic = "force-static";

export async function generateMetadata(): Promise<Metadata> {
  const { parametres } = await obtenirContenu();
  return {
    title: { absolute: "Classe gratuite sur l’IA, en ligne | Norvika" },
    description: DESCRIPTION,
    alternates: { canonical: CHEMIN_FORMATION_GRATUITE },
    robots: { index: false, follow: true },
    ...partage(parametres, {
      titre: TITRE,
      description: DESCRIPTION,
      chemin: CHEMIN_FORMATION_GRATUITE,
      image: imagePartage(parametres.imagePartage),
    }),
  };
}

const APPRENTISSAGES = [
  ["Lui expliquer ton entreprise", "Pour qu’elle réponde selon tes clients, tes prix et ta façon de faire, pas comme pour n’importe qui."],
  ["Lui confier un vrai travail", "Une tâche au complet, avec un résultat que tu peux utiliser, au lieu d’une question à la fois."],
  ["L’écrire une seule fois", "Pour que la prochaine fois, tu repartes de là au lieu de tout recommencer."],
] as const;

/** Mots exacts des participantes, réécoutés dans les vidéos témoignages de la formation. */
const PAROLES = [
  ["Mon Claude m’a fait mes fiches en 4 secondes, 13 fiches, pouf !", "Karine, Douceur Corps & Âme"],
  ["Ce que j’ai aimé, c’est que j’ai été guidée.", "Martine, Agence Alliés"],
] as const;

export default async function PageFormationGratuite() {
  const { membres } = await obtenirContenu();
  const will = membres.find((m) => m.nom.startsWith("Will"));
  return (
    <SiteShell sansContact>
      <section className="fg-haut">
        <div className="fg-large fg-deux">
          <div className="fg-intro">
            <h1>{TITRE}</h1>
            <p className="fg-accroche">Tu t’en sers pour trier tes courriels.</p>
            <p className="fg-chapeau">T’as l’IA&nbsp;? Rends-la enfin utile. Viens passer une heure en ligne avec Will, de Norvika, pour lui donner une vraie job.</p>
            <dl className="fg-details">
              <div><dt>Quand</dt><dd>{SEANCE.jour}<br />{SEANCE.heure}</dd></div>
              <div><dt>Où</dt><dd>En ligne, de ton bureau</dd></div>
              <div><dt>Combien</dt><dd>Gratuit</dd></div>
            </dl>
            <a href="#inscription" className="fg-bouton nv-btn-cream fg-vers-formulaire">Réserver ma place</a>
          </div>
          <FormulaireInscription />
        </div>
      </section>

      <section className="fg-large fg-section fg-deux">
        <h2>Ce que tu vas savoir faire en sortant</h2>
        <ol className="fg-liste">
          {APPRENTISSAGES.map(([titre, texte]) => (
            <li key={titre}><h3>{titre}</h3><p>{texte}</p></li>
          ))}
        </ol>
      </section>

      <section className="fg-paroles">
        <div className="fg-large fg-section">
          <h2>Elles ont commencé avec nous cet automne</h2>
          <div className="fg-deux">
            {PAROLES.map(([texte, auteur]) => (
              <figure key={auteur}><blockquote>«&nbsp;{texte}&nbsp;»</blockquote><figcaption>{auteur}</figcaption></figure>
            ))}
          </div>
        </div>
      </section>

      <section className="fg-final">
        <div className="fg-large fg-section fg-will">
          {will?.photo ? (
            <img
              src={will.photo.url}
              alt={will.nom}
              width={240}
              height={320}
              loading="lazy"
            />
          ) : null}
          <div>
            <h2>Will te montre, tu essaies</h2>
            <p>Il part d’un exemple du quotidien d’une entreprise, puis tu refais les mêmes gestes avec ta propre tâche. Pas besoin de t’y connaître.</p>
            <a href="#inscription" className="fg-bouton nv-btn-cream">Réserver ma place</a>
          </div>
        </div>
      </section>
    </SiteShell>
  );
}
