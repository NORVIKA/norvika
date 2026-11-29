-- norvika.ca : vérificateur Loi 25, COMPTEUR PAR CAMPAGNE (2026-11-29)
--
-- POURQUOI
-- Les annonces Meta du 23 au 27 novembre ont amené environ 115 visites sur /verificateur-loi-25
-- pour 37,91$, et zéro courriel laissé. Impossible de savoir pourquoi : on voit les VUES par
-- annonce (étiquettes utm_content dans Google Analytics) et les COURRIELS pour tout le site, mais
-- pas le chiffre du milieu. Personne n'a fini l'analyse, ou bien la demande de courriel ne
-- convertit pas ? Sans ce chiffre, la prochaine dépense achète le même brouillard.
-- Google Analytics ne peut pas y répondre : il ne voit que les visiteurs qui acceptent les témoins,
-- donc il sous-compte d'un facteur inconnu. Le compte se fait donc ICI, côté serveur, où on les voit
-- tous.
--
-- ⛔ AUCUNE DONNÉE PERSONNELLE, ET C'EST VOULU
-- On compte, on n'identifie pas. Une ligne par JOUR et par ÉTIQUETTE D'ANNONCE, deux entiers.
-- Jamais l'adresse courriel (la politique de confidentialité promet qu'« elle n'est enregistrée
-- dans aucune de nos bases de données »), jamais le site analysé, jamais l'IP, aucune ligne par
-- visiteur. L'étiquette désigne l'ANNONCE, pas la personne. Rien ici n'oblige à changer la
-- politique ni à repasser par Martin.
--
-- CE QUE ÇA CRÉE
-- - Table verificateur_campagne : (jour, etiquette) → analyses, courriels.
--   RLS activée sans politique : seule la service_role y touche, par la fonction ci-dessous.
-- - Fonction compter_campagne_verificateur(p_etiquette, p_courriel) : +1 sur un des deux compteurs.
--   Rend true si la ligne a bougé, false si l'étiquette est refusée.
--
-- POURQUOI PAS DE VERROU, contrairement à reserver_courriels_verificateur
-- Cette fonction ne lit rien avant d'écrire : elle fait un INSERT ... ON CONFLICT DO UPDATE SET
-- colonne = colonne + 1, qui est atomique sous concurrence dans Postgres. Le verrou de l'autre
-- fonction servait à un SELECT-puis-décision (le plafond), qui lui a une course. Pas ici.
--
-- DEUX GARDE-FOUS, parce que l'étiquette vient du NAVIGATEUR
-- N'importe qui peut mettre n'importe quoi dans ?utm_content= de l'adresse. Le code valide déjà la
-- forme avant d'appeler (lib/verificateur/campagne.ts), et la fonction la revalide (défense en
-- profondeur) : minuscules, chiffres et traits d'union, 32 caractères au plus. Et pas plus de
-- ETIQUETTES_MAX_JOUR étiquettes différentes par jour, pour qu'une adresse trafiquée en boucle ne
-- puisse pas remplir la table de lignes inventées.
--
-- TANT QUE CE FICHIER N'EST PAS PASSÉ : rien ne change pour les visiteurs. Le code reçoit
-- « fonction introuvable », l'écrit au journal et continue : l'analyse se fait, le rapport part.
-- Seul le comptage manque. Aucune table existante n'est modifiée, rien n'est supprimé.
-- Retour arrière :
--   DROP FUNCTION public.compter_campagne_verificateur(text, boolean);
--   DROP TABLE public.verificateur_campagne;
--
-- COMMENT LE PASSER : éditeur SQL du projet, en DEUX fois.
-- https://supabase.com/dashboard/project/uddxvrogkknypneghkkw/sql/new


-- ===== PARTIE 1 : lecture seule. Coller, Run, garder le résultat (preuve de l'état d'avant). =====
-- Attendu : aucune ligne pour la fonction, et table_campagne vide (null).

select p.proname, pg_get_function_identity_arguments(p.oid) as arguments
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname = 'compter_campagne_verificateur';

select to_regclass('public.verificateur_campagne') as table_campagne;


-- ===== PARTIE 2 : la création. Coller, Run. =====
-- Attendu à la fin : la fonction existe et la table aussi.

begin;

create table if not exists public.verificateur_campagne (
  jour      date    not null,
  etiquette text    not null,
  analyses  integer not null default 0 check (analyses  >= 0),
  courriels integer not null default 0 check (courriels >= 0),
  primary key (jour, etiquette)
);

alter table public.verificateur_campagne enable row level security;
-- La RLS bloque déjà ces rôles par l'API ; le retrait des droits en plus (défense en profondeur).
revoke all on table public.verificateur_campagne from anon, authenticated;

comment on table public.verificateur_campagne is
  'Vérificateur Loi 25 (norvika.ca) : par jour (heure du Québec) et par étiquette d''annonce, le nombre d''analyses terminées et de rapports envoyés par courriel. Aucune donnée personnelle : ni adresse courriel, ni IP, ni site analysé, aucune ligne par visiteur.';

create or replace function public.compter_campagne_verificateur(
  p_etiquette text,
  p_courriel  boolean default false
)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  -- Même fuseau que les autres compteurs : une journée Norvika, pas une journée UTC.
  aujourd_hui date := (now() at time zone 'America/Toronto')::date;
  -- Au-delà, on cesse d'ouvrir des étiquettes : une adresse trafiquée ne remplit pas la table.
  etiquettes_max_jour constant integer := 50;
  deja integer;
begin
  if p_etiquette is null or p_courriel is null then
    return false;
  end if;
  -- Même forme que lib/verificateur/campagne.ts : minuscules, chiffres, traits d'union, 1 à 32.
  if p_etiquette !~ '^[a-z0-9-]{1,32}$' then
    return false;
  end if;

  -- Une étiquette inconnue n'est acceptée que s'il reste de la place dans la journée. Une étiquette
  -- déjà ouverte aujourd'hui passe toujours : le plafond ne doit jamais faire perdre un vrai compte.
  if not exists (select 1 from public.verificateur_campagne
                  where jour = aujourd_hui and etiquette = p_etiquette) then
    select count(*) into deja from public.verificateur_campagne where jour = aujourd_hui;
    if deja >= etiquettes_max_jour then
      return false;
    end if;
  end if;

  -- Incréments purs : atomiques sous concurrence, aucun verrou nécessaire (voir l'en-tête).
  insert into public.verificateur_campagne (jour, etiquette, analyses, courriels)
  values (
    aujourd_hui,
    p_etiquette,
    case when p_courriel then 0 else 1 end,
    case when p_courriel then 1 else 0 end
  )
  on conflict (jour, etiquette) do update
    set analyses  = public.verificateur_campagne.analyses  + case when p_courriel then 0 else 1 end,
        courriels = public.verificateur_campagne.courriels + case when p_courriel then 1 else 0 end;

  return true;
end;
$$;

revoke all on function public.compter_campagne_verificateur(text, boolean)
  from public, anon, authenticated;
grant execute on function public.compter_campagne_verificateur(text, boolean)
  to service_role;

comment on function public.compter_campagne_verificateur(text, boolean) is
  'Vérificateur Loi 25 : +1 analyse terminée (p_courriel false) ou +1 rapport envoyé (p_courriel true), pour une étiquette d''annonce et la journée en cours. Appelée côté serveur uniquement (service_role).';

commit;


-- ===== Vérification (lecture seule). Coller, Run. =====
-- Attendu : la fonction existe, la table existe, et les trois essais rendent true, false, false.

select p.proname, pg_get_function_identity_arguments(p.oid) as arguments
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname = 'compter_campagne_verificateur';

select to_regclass('public.verificateur_campagne') as table_campagne;

select public.compter_campagne_verificateur('essai-migration')      as doit_etre_vrai,
       public.compter_campagne_verificateur('ÉTIQUETTE INVALIDE')   as doit_etre_faux,
       public.compter_campagne_verificateur(repeat('x', 33))        as doit_etre_faux_aussi;

-- La ligne d'essai, puis on l'efface pour ne pas fausser les chiffres.
select * from public.verificateur_campagne where etiquette = 'essai-migration';
delete from public.verificateur_campagne where etiquette = 'essai-migration';


-- ===== LIRE LES CHIFFRES, plus tard (lecture seule) =====
-- Le tableau que Lau veut : par annonce, les analyses terminées et les courriels laissés.
--
-- select etiquette,
--        sum(analyses)  as analyses,
--        sum(courriels) as courriels
--   from public.verificateur_campagne
--  where jour >= current_date - 14
--  group by etiquette
--  order by analyses desc;
