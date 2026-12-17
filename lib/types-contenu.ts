import type { BandeauAnnonce, HoraireExceptionnel } from "@/lib/kit-autonomie";

/**
 * La forme du contenu lu dans Sanity (voir lib/contenu.ts pour la requête). Fichier sans
 * dépendance serveur : les composants « client » importent ces types.
 */

export type Image = {
  url: string;
  alt?: string | null;
  largeur?: number | null;
  hauteur?: number | null;
  hotspot?: { x: number; y: number } | null;
};

export type Lien = { libelle: string; lien: string };
export type Carte = { titre: string; texte: string };
export type Etape = { titre: string; libelle?: string | null; texte: string };

export type Seo = {
  seoTitre: string;
  seoDescription: string;
  partageTitre?: string | null;
  partageDescription?: string | null;
  partageImage?: Image | null;
};

/** Un document de page : ses champs Google, et sa date de dernière modification (sitemap). */
export type DocumentPage = Seo & { _updatedAt: string };

export type SectionListe = { afficher?: boolean; titre: string; phrases: string[] };
export type SectionCartes = { afficher?: boolean; titre: string; cartes: Carte[] };
export type SectionEtapes = { afficher?: boolean; titre: string; etapes: Etape[] };

/* ---------------------------------------------------------------- global */

export type Parametres = {
  nom: string;
  /** Affiché après le © du pied de page. */
  nomLegal: string;
  /**
   * Adresse postale de l'entreprise. Affichée seulement dans la demande de consentement du
   * vérificateur Loi 25 et le pied de son courriel ; vide, la case de consentement ne paraît pas.
   */
  adressePostale?: string | null;
  description: string;
  courriel: string;
  telephone: string;
  lienRendezVous: string;
  lienPortfolio: string;
  zonesDesservies: { type: string; nom: string }[];
  typesDeService: string[];
  fondateurs: string[];
  noteGoogle: string;
  nombreAvisGoogle: string;
  seoTitreDefaut: string;
  seoDescriptionDefaut: string;
  imagePartage: Image;
  logoEntete: Image;
  logoPied: Image;
  /** Heures habituelles (jours en anglais, valeurs Schema.org). Vide : la section Heures ne paraît pas. */
  heuresOuverture?: PlageHoraire[] | null;
  /** Kit d'autonomie : fermetures et heures spéciales datées. */
  horairesExceptionnels?: HoraireExceptionnel[] | null;
  /** Kit d'autonomie : la ligne en haut de toutes les pages. */
  annonce?: BandeauAnnonce | null;
};

export type PlageHoraire = { jours: string[]; ouverture: string; fermeture: string };

export type Navigation = {
  liensMenu: Lien[];
  boutonRendezVous: string;
  boutonQuiz: string;
  /** Premier lien du fil d'Ariane, et nom de l'accueil dans le plan du site. */
  filArianeAccueil: string;
  /** Nom du fil d'Ariane annoncé par les lecteurs d'écran. */
  filArianeLibelle: string;
  /** Lu avant le numéro de la barre du haut par les lecteurs d'écran (« Appeler Norvika au »). */
  enteteTelephone: string;
  /** Libellés lus par les lecteurs d'écran (invisibles à l'écran). */
  menuOuvrir: string;
  /** Le même bouton, menu ouvert (« Fermer le menu »). */
  menuFermer: string;
  /** Premier lien de chaque page, visible au clavier seulement (« Aller au contenu »). */
  lienEvitement: string;
  ongletsServices: string;
  basculeComparer: string;
  basculeImageAvant: string;
  basculeImageApres: string;
  videoLire: string;
  etapeLibelle: string;
  basculeAvant: string;
  basculeApres: string;
  piedTitreServices: string;
  piedTitreContact: string;
  piedLiensContact: Lien[];
  /** Après « © année nom légal », en bas du pied de page (facultatif). */
  piedMention?: string | null;
  piedPolitique: string;
  piedPlanDuSite: string;
  suiteTitre: string;
  suitePages: (Carte & { lien: string })[];
};

export type BlocContact = {
  titre: string;
  texte: string;
  lienTexte: string;
  apresLien: string;
  champNom: string;
  champCourriel: string;
  champMessage: string;
  bouton: string;
  boutonEnvoi: string;
  merciTitre: string;
  /** Le « Message affiché après l’envoi » du Formulaire de contact, sinon l'ancien texte. */
  merciTexte: string;
  /** Étiquette du menu « Type de demande », affiché seulement si `typesDemande` a des choix. */
  champType?: string | null;
  /** Les choix du Formulaire de contact (kit d'autonomie). Vide : pas de menu. */
  typesDemande?: string[] | null;
};

export type Page404 = {
  /** Titre de l'onglet du navigateur sur la page introuvable. */
  onglet: string;
  titre: string;
  texte: string;
  boutonAccueil: string;
  boutonRealisations: string;
  realisationTitre: string;
  realisationBouton: string;
  realisationOnglet: string;
};

/** Un service tel que listé sur l'accueil et dans les onglets des pages de services. */
export type ServiceResume = { nom: string; chemin: string; accroche: string; detail: string };

/** Ce que toutes les pages partagent : passé une fois par app/layout.tsx (ContenuGlobal). */
export type ContenuGlobal = {
  parametres: Parametres;
  navigation: Navigation;
  blocContact: BlocContact;
  page404: Page404;
  services: ServiceResume[];
  /** L'année du © au pied de page, calculée au moment de la construction (heure du Québec). */
  annee: number;
  /** Le lien du pied de page vers le vérificateur Loi 25 (son texte vit dans la page du vérificateur). */
  lienVerificateur: string;
  /** Le bandeau d'annonce À AFFICHER aujourd'hui (bandeauDuJour, au build), ou null. */
  annonce: BandeauAnnonce | null;
};

/* ---------------------------------------------------------------- réalisations */

export type CategorieId = "site-web" | "photo-video" | "automatisation" | "formation";

export type AvantApres = {
  afficher?: boolean;
  avant: string;
  avant2x?: string | null;
  apres: string;
  apres2x?: string | null;
  alt: string;
  adresse: string;
  legende?: string | null;
};

export type Realisation = {
  _updatedAt: string;
  slug: string;
  nom: string;
  secteur: string;
  categories: CategorieId[];
  siteWeb?: string | null;
  /** La page de ce mandat sur le portfolio. Vide : le bouton de la fiche ouvre l'accueil du portfolio. */
  lienPortfolio?: string | null;
  resume: string;
  besoin: string;
  mandat: string;
  resultat?: string | null;
  logo: Image;
  logoStyle: "transparent" | "brand" | "dark" | "round";
  logoForme: "wide" | "square";
  logoEchelle?: number | null;
  couverture?: Image | null;
  avantApres?: AvantApres | null;
  video?: { afficher?: boolean; youtubeId: string; titre: string; legende: string; format?: "vertical" | "horizontal" | null } | null;
};

/* ---------------------------------------------------------------- pages */

export type PageService = DocumentPage & {
  nom: string;
  schemaNom: string;
  schemaType: string;
  h1: string;
  heroTexte: string;
};

export type PageSitesWeb = PageService & { reconnaissez: SectionListe; parcours: SectionEtapes; differemment: SectionCartes };
export type PageAutomatisation = PageService & {
  reconnaissez: SectionListe;
  parcours: SectionEtapes;
  differemment: SectionCartes;
  exemple: { afficher?: boolean; titre: string; texte: string };
};
export type PagePhotoVideo = PageService & {
  heroLienTexte?: string | null;
  video?: { afficher?: boolean; titre: string; youtubeId: string; titreVideo: string; legende?: string | null; format?: "vertical" | "horizontal" | null } | null;
  reconnaissez: SectionListe;
  capte: SectionCartes;
  parcours: SectionEtapes;
  differemment: SectionCartes;
  tournage: { afficher?: boolean; photo: Image; titre: string; texte: string };
};
export type PageFormation = PageService & {
  reconnaissez: SectionListe;
  gains: SectionCartes;
  enseigne: { afficher?: boolean; titre: string; libelleApres: string; liste: { titre: string; texte: string; apres: string }[] };
  parcours: SectionEtapes;
  differemment: SectionCartes;
};

export type Avis = { _updatedAt: string; nom: string; contexte: string; signature: string; accroche: string; suite: string[] | null; extraitGoogle?: string | null };

/** La vidéo de fond du haut de l'accueil. Tout est facultatif : sans vidéo ni image, le fond reste uni. */
export type FondVideo = {
  afficher?: boolean;
  /** Adresses des fichiers MP4 (cdn.sanity.io). */
  ordinateur?: string | null;
  mobile?: string | null;
  affiche?: Image | null;
  boutonPause?: string | null;
  boutonLecture?: string | null;
};

export type PageAccueil = DocumentPage & {
  h1: string;
  heroTexte: string;
  heroBoutonSecondaire: string;
  heroVideo?: FondVideo | null;
  videos: { afficher?: boolean; titre: string; sousTitre: string; bouton: string; liste: { youtubeId: string; titre: string; fiche?: string | null }[] };
  avantApres: { afficher?: boolean; titre: string; sousTitre: string; texte: string; bouton: string; realisation: { slug: string; avantApres: AvantApres } };
  quiz: { afficher?: boolean; titre: string; texte: string };
  logos: { afficher?: boolean; titre: string; lien: string; liste: { nom: string; logoStyle: string; logo: Image }[] };
  services: { afficher?: boolean; titre: string; ouvrir: string; fermer: string; lienPage: string };
  parcours: { afficher?: boolean; titre: string; etapes: Etape[] };
  fondateurs: { afficher?: boolean; titre: string; texte: string; legende: string; photo: Image; citation: string };
  avis: { afficher?: boolean; titre: string; etoiles: string; note: string };
};

type Reponse = { libelle: string; miroir: string; points: number };
export type Profil = { titre: string; miroir: string; bonneNouvelle: string; suite: string; volet: string; lien: string };

export type PageDiagnostic = DocumentPage & {
  nom: string;
  h1: string;
  intro: string;
  boutonDebut: string;
  encouragement: string;
  boutonRetour: string;
  questions: { question: string; precision?: string | null; reponses: Reponse[] }[];
  barreSite: string;
  barreTemps: string;
  barreImage: string;
  noteHaute: string;
  noteMoyenne: string;
  noteBasse: string;
  carteMiroir: string;
  carteBonneNouvelle: string;
  carteSuite: string;
  profilSite: Profil;
  profilTemps: Profil;
  profilImage: Profil;
  profilAucun: Profil;
  formTitre: string;
  formTexte: string;
  formNom: string;
  formCourriel: string;
  formBouton: string;
  formNote: string;
  merciTitre: string;
  merciTexte: string;
  boutonApproche: string;
  boutonRefaire: string;
};

export type Membre = { _updatedAt: string; nom: string; role: string; photo?: Image | null; texte: string };

export type PageEquipe = DocumentPage & {
  nom: string;
  h1: string;
  intro: string;
  origine: { afficher?: boolean; titre: string; texte: string[] };
  quiFaitQuoi: { afficher?: boolean; titre: string; photoAVenir: string };
  ensemble: { afficher?: boolean; photo: Image; titre: string; texte: string };
  croyances: SectionCartes;
  conclusion: { afficher?: boolean; titre: string; texte: string };
};

export type PageRealisations = DocumentPage & {
  nom: string;
  h1: string;
  h1Accent: string;
  intro: string;
  filtreTout: string;
  categories: { siteWeb: string; photoVideo: string; automatisation: string; formation: string };
  aucun: string;
  portfolio: { afficher?: boolean; titre: string; bouton: string };
  ficheSite: string;
  ficheBesoinTitre: string;
  ficheApercu: string;
  ficheApercuBouton: string;
  ficheApercuBoutonMandat?: string | null;
  ficheMandatTitre: string;
  ficheResultat: string;
  ficheAppel: string;
  ficheOnglet: string;
};

export type PageContact = DocumentPage & {
  nom: string;
  h1: string;
  intro: string;
  libelleCourriel: string;
  libelleTelephone: string;
  libelleRendezVous: string;
  lienRendezVous: string;
  champNom: string;
  champCourriel: string;
  champTelephone: string;
  champMessage: string;
  bouton: string;
  boutonEnvoi: string;
  merciTitre: string;
  merciTexte: string;
  champType?: string | null;
  typesDemande?: string[] | null;
  /** Section Heures, sous les coordonnées. Les heures viennent des Infos de l'entreprise. */
  horaires?: { afficher?: boolean; titre: string; ferme: string; titreExceptions: string } | null;
};

export type PagePlanDuSite = DocumentPage & {
  h1: string;
  intro: string;
  titrePages: string;
  titreRealisations: string;
};

export type PageBienvenue = DocumentPage & {
  h1: string;
  intro: string;
  formTitre: string;
  champPrenom: string;
  champCourriel: string;
  champTelephone: string;
  bouton: string;
  boutonEnvoi: string;
  merciTitre: string;
  merciTexte: string;
  outils: { afficher?: boolean; titre: string; texte: string; liste: Carte[]; propriete: string };
  etapes: { afficher?: boolean; titre: string; liste: Carte[] };
  paiement: { afficher?: boolean; titre: string; texte: string };
  contact: { afficher?: boolean; titre: string; texte: string; libelleCourriel: string; libelleTelephone: string };
};

/** Position du point focal d'une image, pour object-position (repli : la valeur d'avant). */
export function positionFocale(image: Image | null | undefined, repli: string): string {
  const h = image?.hotspot;
  return h ? `${Math.round(h.x * 1000) / 10}% ${Math.round(h.y * 1000) / 10}%` : repli;
}

/** Les filtres des réalisations, dans l'ordre d'avant, avec les noms du Studio. */
export function categories(page: PageRealisations): { id: CategorieId; label: string }[] {
  return [
    { id: "site-web", label: page.categories.siteWeb },
    { id: "photo-video", label: page.categories.photoVideo },
    { id: "automatisation", label: page.categories.automatisation },
    { id: "formation", label: page.categories.formation },
  ];
}

/* ---------------------------------------------------------------- vérificateur Loi 25 */

/** Les textes d'une vérification : nom, pourquoi, article, puis un texte par cas (voir lib/verificateur/types.ts). */
export type TextesVerification = { nom: string; pourquoi: string; article: string } & Record<string, string | undefined>;

/**
 * Rapport par courriel (groupe « Rapport par courriel » du Studio, 2026-11-23, textes de Martin :
 * contenu/verificateur-courriel-textes.md). DEUX interrupteurs (fait C8) :
 *   afficher      : le champ de courriel et l'envoi du rapport ; absent ou décoché = formulaire V1 ;
 *   afficherCase  : la case de consentement, qui ne paraît JAMAIS sans l'adresse postale de
 *                   « Infos de l'entreprise » (Règlement DORS/2012-36, art. 4 d) : l'adresse doit
 *                   figurer dans la demande de consentement elle-même).
 */
export type RapportCourriel = {
  afficher?: boolean;
  afficherCase?: boolean | null;
  /**
   * La demande du courriel passe SOUS le résultat (2026-11-26) : le formulaire ne demande plus que
   * l'adresse du site, et le bloc de courriel reparaît une fois les signaux affichés. Sans
   * `apresTitre` ni `apresBouton`, l'interrupteur ne fait rien : on garde le formulaire d'avant.
   */
  apresResultat?: boolean | null;
  apresTitre?: string | null;
  apresBouton?: string | null;
  champLibelle: string;
  champExemple: string;
  champAide: string;
  /** Le libellé de la case, recopié tel quel dans la copie interne (preuve du consentement). */
  caseTexte: string;
  /** Sous la case : qui demande, {adresse_postale}, comment retirer le consentement. */
  caseIdentification: string;
  /** Mention de collecte du courriel quand la case est en ligne. */
  mention: string;
  /** La même, sans les phrases sur la case, tant que la case est éteinte. */
  mentionSansCase: string;
  /**
   * La phrase visible sous le bouton quand le courriel est offert : la même que
   * PageVerificateur.mentionResume, avec le segment sur le courriel. Absente : pas de repli.
   */
  mentionResume?: string | null;
  erreurCourriel: string;
  /** {courriel} est remplacé par l'adresse. */
  envoiReussi: string;
  envoiEchec: string;
  /** Ajouté à envoiEchec quand la case était cochée. */
  envoiEchecCase: string;
  /** Ajouté au message d'erreur d'une analyse sans résultat, si un courriel était entré. */
  sansResultat: string;
  /** {domaine} est remplacé par le site analysé. */
  objet: string;
  /** Texte d'aperçu : {corriger}, {verifier} et {enPlace}, déjà accordés. */
  preEntete: string;
  /**
   * Le schéma de la page d'accueil dans le courriel (maquette A, 2026-11-27) : un DESSIN générique,
   * jamais une capture ni un texte du site analysé. Vide : aucun schéma n'est dessiné.
   */
  schemaLibelle?: string | null;
  schemaBanniere?: string | null;
  schemaBanniereBouton?: string | null;
  /** Signature du courriel (2026-11-27, sortie du code) : le nom, puis la ligne en dessous. Vide : celle d'avant. */
  signatureNom?: string;
  signatureLigne?: string;
  invisibleCourriel: string;
  paragrapheSansCase: string;
  paragrapheAvecCase: string;
  /**
   * Au pied du courriel : de quelle loi viennent les numéros d'article des points à régler. Le
   * courriel les affichait (« Art. 8 et 17 ») sans jamais nommer la loi, alors que la page le dit
   * dans son avertissement complet. Vide : SOURCE_ARTICLES de lib/verificateur/courriel.ts, qui
   * reprend la phrase de la page.
   */
  sourceArticles?: string | null;
  libellePolitique: string;
};

/**
 * « Ce que ça peut coûter » (demande de William, 2026-11-24 ; textes et sources de Martin) : affiché
 * sous les huit lignes et dans le courriel, SEULEMENT si au moins un point est à corriger.
 * Éteint ou incomplet : rien ne s'affiche (voir blocSanctions, lib/verificateur/textes.ts).
 */
export type SanctionsVerificateur = {
  afficher?: boolean;
  titre?: string | null;
  /** Une ligne par montant ; les montants (15 000$, 2%) sont mis en gras à l'affichage. */
  montants?: string[] | null;
  /** Sous la liste : ce que ces montants veulent dire (seuils de la loi), et quoi faire. */
  notes?: string[] | null;
  /** Les articles de loi, en petit. */
  source?: string | null;
  /**
   * Par couches, sur la PAGE seulement (le courriel garde tout déplié) : la phrase visible sous la
   * liste, puis `notes` et `source` dans un repli fermé portant `repliLibelle`. L'un des deux
   * absent : pas de repli, tout reste affiché (règle 6 : 954 px sur téléphone sans repli).
   */
  resume?: string | null;
  repliLibelle?: string | null;
};

export type PageVerificateur = DocumentPage & {
  nom: string;
  h1: string;
  intro: string;
  introRisque?: string | null;
  champLibelle: string;
  champExemple: string;
  bouton: string;
  mentionCollecte: string;
  mentionLien: string;
  /**
   * Mention par couches (2026-11-23, avis de Martin) : la phrase toujours visible sous le bouton
   * (premier niveau) et le libellé du repli qui contient les mentions complètes (deuxième niveau).
   * L'un des deux absent : pas de repli, les mentions complètes restent affichées en entier.
   */
  mentionResume?: string | null;
  mentionRepliLibelle?: string | null;
  listeTitre: string;
  invisibleTitre: string;
  invisibleTexte: string;
  invisibleListe: string[];
  avertissement: string[];
  appelTitre: string;
  appelTexte: string;
  appelTexteSansCorrection: string;
  appelBouton: string;
  analyseTitre: string;
  analyseTexte: string;
  analyseEtapes: string[];
  analyseAnnonce: string;
  erreurVide: string;
  erreurAdresse: string;
  erreurPrivee: string;
  erreurInjoignable: string;
  erreurRefusee: string;
  erreurDelai: string;
  erreurLimite: string;
  /** Le SERVEUR a refusé le jeton anti-robot (codes anti-robot-400 et anti-robot-403). */
  erreurAntiRobot: string;
  /** Le NAVIGATEUR n'a pas eu de jeton (15 s d'attente, ou script de Cloudflare bloqué). Vide : erreurAntiRobot. */
  erreurAntiRobotAbsent?: string;
  erreurIndisponible: string;
  erreurIncompatible: string;
  erreurSansHttps: string;
  etatACorriger: string;
  etatAVerifier: string;
  etatEnPlace: string;
  synthese: string;
  corrigerAucun: string;
  corrigerUn: string;
  corrigerPlusieurs: string;
  verifierAucun: string;
  verifierPlusieurs: string;
  enPlaceAucun: string;
  enPlacePlusieurs: string;
  avertissementCourt: string;
  phraseCorriger: string;
  phraseVerifier: string;
  phraseTout: string;
  phrasePartielle: string;
  phraseRedirection: string;
  politiqueIllisible: string;
  libellePourquoi: string;
  libelleTemoins: string;
  libelleDomaines: string;
  droitAcces: string;
  droitRectification: string;
  droitRetrait: string;
  piedResultat: string;
  boutonRefaire: string;
  temoins: TextesVerification;
  banniere: TextesVerification;
  politique: TextesVerification;
  responsable: TextesVerification;
  transfert: TextesVerification;
  droits: TextesVerification;
  tiers: TextesVerification;
  https: TextesVerification;
  /** Annonce de l'outil : page Sites web (`afficher`) et accueil (`afficherAccueil`, absent = affiché). */
  blocSitesWeb: { afficher?: boolean; afficherAccueil?: boolean | null; titre: string; texte: string; bouton: string };
  lienPied: string;
  rapportCourriel?: RapportCourriel | null;
  sanctions?: SanctionsVerificateur | null;
};
