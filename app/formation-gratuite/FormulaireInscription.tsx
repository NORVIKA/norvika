"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { AntiRobot, MESSAGE_JETON_ABSENT, attendreJetonAntiRobot, reinitialiserAntiRobot } from "@/components/site/AntiRobot";
import { CHAMP_JETON } from "@/lib/anti-robot-commun";
import { LIMITES, OUTILS_IA, SEANCE, inscriptionsFermees } from "@/lib/formation-gratuite";

const ERREUR_ENVOI = "L’inscription n’a pas fonctionné. Réessaie, ou écris-nous à info@norvika.ca.";

const compact = (iso: string) => iso.replace(/[-:]/g, "");
const LIEN_GOOGLE_AGENDA = `https://calendar.google.com/calendar/render?${new URLSearchParams({
  action: "TEMPLATE",
  text: "Formation gratuite avec Norvika",
  dates: `${compact(SEANCE.debut)}/${compact(SEANCE.fin)}`,
  details: "En ligne. Le lien de connexion arrive par courriel avant la formation.",
}).toString()}`;

export function FormulaireInscription() {
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const [inscrit, setInscrit] = useState<string | null>(null);
  // La page est statique : la fermeture se décide dans le navigateur (et dans la route).
  const [ferme, setFerme] = useState(false);
  const merci = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- l'heure du visiteur n'existe pas au build
    setFerme(inscriptionsFermees());
  }, []);
  useEffect(() => {
    if (inscrit) merci.current?.focus();
  }, [inscrit]);

  async function envoyer(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (envoi) return;
    setErreur(null);
    const formulaire = e.currentTarget;
    const champs = new FormData(formulaire);
    const texte = (nom: string) => String(champs.get(nom) ?? "").trim();
    setEnvoi(true);
    const jeton = await attendreJetonAntiRobot(formulaire);
    if (!jeton) {
      setEnvoi(false);
      setErreur(MESSAGE_JETON_ABSENT);
      return;
    }
    let message: string | null = null;
    try {
      const reponse = await fetch("/api/formation-gratuite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nom: texte("nom"),
          courriel: texte("courriel"),
          entreprise: texte("entreprise"),
          outil: texte("outil"),
          tache: texte("tache"),
          nouvelles: champs.get("nouvelles") === "oui",
          source: new URLSearchParams(window.location.search).get("utm_content") ?? "",
          [CHAMP_JETON]: jeton,
        }),
      });
      if (!reponse.ok) {
        const corps = (await reponse.json().catch(() => null)) as { error?: string } | null;
        message = corps?.error ?? ERREUR_ENVOI;
      }
    } catch {
      message = ERREUR_ENVOI;
    }
    setEnvoi(false);
    reinitialiserAntiRobot(formulaire);
    if (message) setErreur(message);
    else setInscrit(texte("courriel"));
  }

  if (inscrit) {
    return (
      <div className="fg-carte">
        <h2 ref={merci} tabIndex={-1} className="fg-carte-titre">C’est fait, ta place est réservée.</h2>
        <p>
          {SEANCE.jour}, {SEANCE.heure}. On t’envoie le lien de connexion à <strong>{inscrit}</strong> avant la formation.
        </p>
        <p>Mets-la tout de suite à ton agenda :</p>
        <div className="fg-agendas">
          <a href={LIEN_GOOGLE_AGENDA} target="_blank" rel="noopener noreferrer" className="fg-bouton nv-btn-primary">Google Agenda</a>
          <a href="/formation-gratuite.ics" className="fg-bouton fg-bouton-contour">Apple ou Outlook</a>
        </div>
      </div>
    );
  }

  if (ferme) {
    return (
      <div className="fg-carte">
        <h2 className="fg-carte-titre">Les inscriptions sont fermées.</h2>
        <p>Écris-nous à <a href="mailto:info@norvika.ca" className="nv-lien-texte">info@norvika.ca</a> pour savoir quand aura lieu la prochaine.</p>
      </div>
    );
  }

  return (
    <form id="inscription" onSubmit={envoyer} className="fg-carte">
      <h2 className="fg-carte-titre">Réserve ta place</h2>
      <label className="fg-champ">
        <span>Ton nom</span>
        <input className="nv-champ" name="nom" autoComplete="name" required maxLength={LIMITES.nom} />
      </label>
      <label className="fg-champ">
        <span>Ton courriel</span>
        <input className="nv-champ" name="courriel" type="email" autoComplete="email" required maxLength={LIMITES.courriel} />
      </label>
      <label className="fg-champ">
        <span>Ton entreprise</span>
        <input className="nv-champ" name="entreprise" autoComplete="organization" required maxLength={LIMITES.entreprise} />
      </label>
      <label className="fg-champ">
        <span>L’IA que tu utilises le plus</span>
        <select className="nv-champ" name="outil" required defaultValue="">
          <option value="" disabled>Choisis dans la liste</option>
          {OUTILS_IA.map((o) => <option key={o}>{o}</option>)}
        </select>
      </label>
      <label className="fg-champ">
        <span>La tâche qui te gruge le plus de temps <em>(facultatif)</em></span>
        <textarea className="nv-champ" name="tache" rows={2} maxLength={LIMITES.tache} />
      </label>
      <label className="fg-case">
        <input type="checkbox" name="nouvelles" value="oui" />
        <span>Norvika inc. peut aussi m’écrire au sujet de ses autres formations et services. Je peux me désabonner n’importe quand.</span>
      </label>
      <AntiRobot />
      {erreur ? <p role="alert" className="fg-erreur">{erreur}</p> : null}
      <button type="submit" aria-disabled={envoi} className="fg-bouton fg-envoyer nv-btn-primary">
        {envoi ? "Un instant…" : "Je m’inscris"}
      </button>
      <details className="fg-mention">
        <summary>Tes renseignements servent à t’inscrire et à préparer la formation.</summary>
        <p>
          Norvika les recueille par ce formulaire. Ils sont conservés chez Supabase et passent par Cloudflare (site),
          Resend (envoi du courriel) et Google (notre messagerie), qui peuvent les traiter hors du Québec. Tu peux en tout
          temps les consulter, les faire corriger ou supprimer, ou retirer ton consentement, en écrivant à
          info@norvika.ca. Détails dans notre{" "}
          <Link href="/politique-de-confidentialite" className="nv-lien-texte">politique de confidentialité</Link>.
        </p>
      </details>
    </form>
  );
}
