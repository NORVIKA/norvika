import { NextResponse } from "next/server";
import { CHAMP_JETON, verifierAntiRobot } from "@/lib/anti-robot";
import { envoyerCourrielInterne, esc, gabarit, ligne, lienCourriel } from "@/lib/courriel";
import { LIMITES, OUTILS_IA, SEANCE, inscriptionsFermees } from "@/lib/formation-gratuite";
import { champTexte, formeCourrielValide, ligneSimpleValide, lireCorpsJson, texteLongValide } from "@/lib/garde-formulaire";
import { supabaseService, verifierDebit } from "@/lib/rate-limit";

/**
 * Inscription à la formation gratuite. Même ordre que /api/contact : corps, champs, Turnstile,
 * limite de débit, écriture, courriel interne. L'inscription va dans contact_messages (aucune table
 * à créer, purge de 24 mois déjà en place). Aucun accusé automatique au visiteur : Lau envoie le
 * lien de connexion elle-même.
 */
export const dynamic = "force-dynamic";

/** `utm_content` de la pub, pour savoir laquelle amène des inscriptions. Tout autre format est ignoré. */
const FORME_SOURCE = /^[\w.-]{1,60}$/;

const refus = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function POST(req: Request) {
  if (inscriptionsFermees()) return refus("Les inscriptions sont fermées.", 410);

  const corps = await lireCorpsJson(req);
  if (!corps.ok) return refus(corps.erreur, corps.statut);
  const d = corps.donnees;

  const nom = champTexte(d, "nom");
  const courriel = champTexte(d, "courriel");
  const entreprise = champTexte(d, "entreprise");
  const outil = champTexte(d, "outil");
  const tache = champTexte(d, "tache");
  const nouvelles = d.nouvelles === true;
  const sourceBrute = champTexte(d, "source");
  const source = FORME_SOURCE.test(sourceBrute) ? sourceBrute : "";

  if (!nom || !courriel || !entreprise || !outil) return refus("Il manque un champ obligatoire.", 400);
  if (!formeCourrielValide(courriel)) return refus("Ce courriel ne semble pas valide.", 400);
  if (!(OUTILS_IA as readonly string[]).includes(outil)) return refus("Choisis une IA dans la liste.", 400);
  if (
    nom.length > LIMITES.nom ||
    courriel.length > LIMITES.courriel ||
    entreprise.length > LIMITES.entreprise ||
    tache.length > LIMITES.tache
  ) {
    return refus("Un des champs est trop long.", 400);
  }
  if (![nom, courriel, entreprise].every(ligneSimpleValide) || !texteLongValide(tache)) {
    return refus("Un des champs contient des caractères non permis.", 400);
  }

  const antiRobot = await verifierAntiRobot(req, champTexte(d, CHAMP_JETON));
  if (!antiRobot.ok) return refus(antiRobot.erreur, antiRobot.statut);

  const debit = await verifierDebit(req, "formation");
  if (!debit.permis) return refus("Trop d’envois. Réessaie dans une heure, ou écris-nous à info@norvika.ca.", 429);

  const reponses: [string, string][] = [
    ["Entreprise", entreprise],
    ["IA utilisée", outil],
    ["Tâche", tache || "(sans réponse)"],
    ["Nouvelles", nouvelles ? "Oui, a coché la case pour recevoir nos courriels" : "Non, seulement cette formation"],
    ["Source", source || "(directe)"],
  ];

  const { error } = await supabaseService().from("contact_messages").insert({
    name: nom,
    email: courriel,
    phone: "",
    message: [`Inscription : formation gratuite, ${SEANCE.jour}`, ...reponses.map(([q, r]) => `${q} : ${r}`)].join("\n"),
  });
  if (error) {
    console.error("Insertion inscription formation:", error.message);
    return refus("L’inscription n’a pas été enregistrée. Réessaie, ou écris-nous à info@norvika.ca.", 500);
  }

  await envoyerCourrielInterne({
    objet: `Inscription formation gratuite : ${nom}, ${entreprise}`,
    repondreA: courriel,
    html: gabarit({
      titre: `Inscription, formation gratuite du ${SEANCE.jour.toLowerCase()}`,
      lignes: [
        ligne("Nom", esc(nom)),
        ligne("Courriel", lienCourriel(courriel)),
        ...reponses.map(([q, r]) => ligne(q, esc(r).replace(/\n/g, "<br>"))),
      ],
      note: "Envoyé depuis norvika.ca/formation-gratuite. La personne attend le lien de connexion : aucun courriel automatique ne lui a été envoyé.",
    }),
  });

  return NextResponse.json({ ok: true });
}
