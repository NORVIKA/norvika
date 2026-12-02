import type { Metadata } from "next";
import { Sora, DM_Sans } from "next/font/google";
import "./globals.css";
import { Consentement } from "@/components/site/Consentement";
import { FournisseurContenu } from "@/components/site/ContenuGlobal";
import { SCRIPT_CONSENTEMENT_DEFAUT, idGaValide } from "@/lib/consentement";
import { obtenirContenu, obtenirGlobal } from "@/lib/contenu";
import { heuresSpecialesSchema } from "@/lib/kit-autonomie";
import { imagePartage, partage } from "@/lib/meta";

// Le design n'utilise Sora qu'en 600 (titres) et DM Sans qu'en 400/500/600.
// Charger les autres graisses, c'est du poids de police pour rien.
const sora = Sora({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-sora",
  display: "swap",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-dm-sans",
  display: "swap",
});

// Les valeurs par défaut (titre, description, image de partage) viennent de « Infos de
// l'entreprise » dans le Studio. Chaque page remplace le titre et la description par les siens.
export async function generateMetadata(): Promise<Metadata> {
  const { parametres } = await obtenirContenu();
  return {
    title: {
      default: parametres.seoTitreDefaut,
      template: `%s | ${parametres.nom}`,
    },
    description: parametres.seoDescriptionDefaut,
    metadataBase: new URL("https://norvika.ca"),
    // Pages sans openGraph propre (politique, /bienvenue, page introuvable). Les autres passent par
    // lib/meta.ts, avec les mêmes balises : Next remplace l'openGraph du layout, il ne le fusionne pas.
    ...partage(parametres, {
      titre: parametres.seoTitreDefaut,
      description: parametres.seoDescriptionDefaut,
      chemin: "/",
      image: imagePartage(parametres.imagePartage),
    }),
    // Pas de `robots` ici : indexer est le comportement par defaut, et une balise
    // « index, follow » posee par le layout s'ajoutait au « noindex » de la page
    // introuvable (deux consignes contradictoires, constat 16 de Pixel).
    // Icônes : app/favicon.ico, app/icon.png et app/apple-icon.png, lus par Next.
    // Générées sur fond navy plein par scripts/generer-icones.mjs.
  };
}

// Identifiant GA4. Absent = aucun script de mesure n'est emis du tout, ce qui
// est le defaut sain : on n'installe un traceur que si quelqu'un l'a demande.
// ⚠️ Variable NEXT_PUBLIC_*, donc FIGEE AU MOMENT DE LA CONSTRUCTION : elle doit
// exister dans les variables du depot pour que l'action GitHub la voie.
const GA_ID = idGaValide(process.env.NEXT_PUBLIC_GA_ID);

// Pages entierement statiques, batties une fois au deploiement.
//
// ⚠️ C'ETAIT « export const revalidate = 3600 », et ce reglage mentait.
// Il met les pages en mode ISR : Next les considere perimees apres une heure et
// tente de les rebatir. Sauf que notre cache incrementiel
// (staticAssetsIncrementalCache, voir open-next.config.ts) est en LECTURE SEULE :
// il ne peut RIEN reecrire. La page restait donc « perimee » a perpetuite.
//
// Deux degats, tous les deux invisibles en test :
// 1. Next annoncait « s-maxage=2, stale-while-revalidate=2592000 », ce qui
//    autorise un navigateur a afficher une page vieille de 30 JOURS avant
//    d'aller verifier. Cette vieille page pointe vers des fichiers CSS qui
//    n'existent plus depuis le dernier deploiement : le site s'affichait sans
//    ses couleurs jusqu'a ce qu'on rafraichisse.
// 2. Chaque visite declenchait une reconstruction de la page dans le Worker,
//    pour un resultat jamais conserve. C'est la charge par rendu qui mene a
//    l'erreur 1102.
//
// « force-static » dit la verite : le contenu vient de Sanity au moment de la
// construction et ne change que lorsqu'on redeploie (publication dans le Studio).
// Resultat mesurable : x-nextjs-cache passe de STALE a HIT.
export const dynamic = "force-static";

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const contenu = await obtenirContenu();
  const { parametres } = contenu;
  const global = await obtenirGlobal();

  return (
    <html lang="fr" className={`${sora.variable} ${dmSans.variable}`}>
      <head>
        {/* COOKIEYES INSERT HERE */}
        {/* Banniere de consentement. Doit venir EN PREMIER dans le <head> :
            c'est elle qui debloque les traceurs, donc elle doit exister avant
            qu'un traceur puisse se declencher. */}
        {/* eslint-disable-next-line @next/next/no-sync-scripts --
            Le chargement synchrone est VOULU et ne doit pas etre « corrige ».
            La banniere doit exister avant qu'un traceur puisse se declencher ;
            en `async`, GA4 pourrait partir avant elle et deposer un temoin sans
            consentement, ce qui est exactement ce que la Loi 25 interdit.
            Depuis le 2026-11-16, GA4 attend l'evenement d'acceptation de CookieYes
            (components/site/Consentement.tsx) : la conformite ne depend plus de cet
            ordre. Garde synchrone sur decision (bloc F). Risque connu a surveiller en
            production : erreur d'hydratation 418 qui efface la banniere (memoire
            globale cookieyes-et-ga4-le-montage-conforme, vecu sur crossfit). */}
        <script
          id="cookieyes"
          type="text/javascript"
          src="https://cdn-cookieyes.com/client_data/6581bcd9cee3517fb2a568c0bccd08d2/script.js"
        />

        {/* GA4 INSERT HERE */}
        {/* ⛔ LOI 25, art. 8.1 : RIEN ne part vers Google avant un consentement explicite.
            Ici, seulement l'etat « refuse » par defaut (aucun identifiant, aucun chargement).
            La balise gtag.js n'est chargee QUE quand la categorie « Analytique » est acceptee
            dans CookieYes : components/site/Consentement.tsx, patron d'agence (lib/consentement.ts).
            Avant le 2026-11-16, gtag.js se chargeait ici d'office (mode « avance ») et envoyait
            un page_view sans temoin a google-analytics.com des l'arrivee, et apres un refus. */}
        {GA_ID ? <script dangerouslySetInnerHTML={{ __html: SCRIPT_CONSENTEMENT_DEFAUT }} /> : null}

        {/* GSC VERIFICATION INSERT HERE */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "ProfessionalService",
              name: parametres.nom,
              url: "https://norvika.ca",
              email: parametres.courriel,
              telephone: parametres.telephone,
              description: parametres.description,
              // Zone desservie PRECISE, invisible a l'ecran mais lue par Google : une
              // seule entree « Québec, Canada » ne dit rien pour une recherche locale
              // (veille SEO du 2026-09-14). Ville de Québec en premier : c'est la cible
              // de developpement (William, 2026-09-14). Pas d'adresse postale tant que
              // le siege n'est pas confirme. Liste tenue dans « Infos de l'entreprise ».
              areaServed: parametres.zonesDesservies.map((z) => ({ "@type": z.type, name: z.nom })),
              serviceType: parametres.typesDeService,
              founder: parametres.fondateurs.map((nom) => ({ "@type": "Person", name: nom })),
              // Heures habituelles et exceptionnelles (kit d'autonomie) : seulement si elles existent.
              // Une liste vide ferait dire à Google « jamais ouvert ».
              ...(parametres.heuresOuverture?.length
                ? {
                    openingHoursSpecification: parametres.heuresOuverture.map((p) => ({
                      "@type": "OpeningHoursSpecification",
                      dayOfWeek: p.jours.map((j) => `https://schema.org/${j}`),
                      opens: p.ouverture,
                      closes: p.fermeture,
                    })),
                  }
                : {}),
              ...(heuresSpecialesSchema(parametres.horairesExceptionnels).length
                ? { specialOpeningHoursSpecification: heuresSpecialesSchema(parametres.horairesExceptionnels) }
                : {}),
              // Note Google, affichee sur l'accueil (section « Avis Google »).
              // Sert les extraits enrichis et les reponses des moteurs IA (GEO).
              aggregateRating: {
                "@type": "AggregateRating",
                ratingValue: parametres.noteGoogle,
                reviewCount: parametres.nombreAvisGoogle,
                bestRating: "5",
              },
              // Les avis qui ont un « Extrait lu par Google » dans le Studio.
              review: contenu.avis
                .filter((a) => a.extraitGoogle)
                .map((a) => ({
                  "@type": "Review",
                  reviewRating: { "@type": "Rating", ratingValue: "5", bestRating: "5" },
                  author: { "@type": "Person", name: a.nom },
                  reviewBody: a.extraitGoogle,
                })),
            }),
          }}
        />
      </head>
      <body>
        <FournisseurContenu valeur={global}>{children}</FournisseurContenu>
        <Consentement idGa={GA_ID} />
      </body>
    </html>
  );
}
