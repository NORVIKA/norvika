import { attributsLien, type BandeauAnnonce as Bandeau } from "@/lib/kit-autonomie";

/**
 * Le bandeau d'annonce du kit d'autonomie : une ligne crème au-dessus de la barre du haut, sur
 * toutes les pages. Texte, lien et dates se règlent dans « Infos de l'entreprise », onglet Heures
 * et annonce. `annonce` arrive déjà filtré par la date du jour (bandeauDuJour, calculé au build
 * dans lib/contenu.ts et refait chaque nuit par la reconstruction de nuit) : jamais recalculé
 * dans le navigateur, une date différente du serveur casserait l'hydratation.
 *
 * Dans la barre FIXE plutôt qu'au-dessus d'elle : un seul élément fixe, qui se cache et revient
 * d'un bloc au défilement. La cale (SiteHeader) en garde une copie invisible pour que rien ne
 * passe dessous.
 */
/**
 * Copie invisible du bandeau, qui réserve sa hauteur dans le flux. Deux usages, une seule
 * déclaration : la cale des pages intérieures (SiteHeader) et le haut de page de l'accueil, où la
 * barre est posée par-dessus la vidéo (app/Content.tsx). Le bandeau accepte 140 caractères : à
 * 320 px de large, il peut prendre cinq lignes. Une marge fixe le laisserait recouvrir le titre ;
 * la copie prend exactement la hauteur du vrai, parce qu'elle a la même largeur et le même style.
 */
export function CopieBandeau({ annonce }: { annonce: Bandeau | null }) {
  if (!annonce) return null;
  return (
    <div className="nv-bandeau-copie" aria-hidden="true">
      <BandeauAnnonce annonce={annonce} copie />
    </div>
  );
}

export function BandeauAnnonce({ annonce, copie = false }: { annonce: Bandeau; copie?: boolean }) {
  const lien = copie ? null : attributsLien(annonce.lien, "norvika.ca");
  return (
    <p className="nv-bandeau">
      <span>{annonce.texte}</span>
      {lien ? (
        <>
          {" "}
          <a {...lien} className="nv-bandeau-lien">
            {annonce.lien?.texte}
          </a>
        </>
      ) : copie && annonce.lien?.texte ? (
        // Même classe que le vrai lien : sa graisse (600) change la largeur du texte, donc l'endroit
        // où il passe à la ligne. Sans elle, la copie était plus basse que le vrai bandeau à
        // certaines largeurs (471 px : 36 px contre 57), et le haut de la page passait dessous.
        <>
          {" "}
          <span className="nv-bandeau-lien">{annonce.lien.texte}</span>
        </>
      ) : null}
    </p>
  );
}
