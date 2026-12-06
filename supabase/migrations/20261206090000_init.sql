-- Schéma complet du site bar-restaurant. Migration unique.
-- À exécuter UNE seule fois dans le SQL Editor Supabase (rôle postgres), sur un projet neuf.
-- En cas d'erreur, ne pas relancer sans vérifier ce qui a déjà été créé.
-- Aucune clé, aucun email, aucun contenu d'exemple dans ce fichier.
-- Les dates sont en timestamptz (UTC). Lomé est à UTC+0 sans heure d'été : l'affichage
-- se fait en Africa/Lome côté site.

-- ===========================================================================
-- 1. Fonctions utilitaires
-- ===========================================================================

create or replace function public.slugify(source text)
returns text
language sql
immutable
set search_path = ''
as $$
  select nullif(
    btrim(
      regexp_replace(
        regexp_replace(
          translate(
            replace(replace(lower(coalesce(source, '')), 'œ', 'oe'), 'æ', 'ae'),
            'àáâäãåèéêëìíîïòóôöõùúûüýÿñç',
            'aaaaaaeeeeiiiiooooouuuuyync'
          ),
          '[^a-z0-9]+',
          '-',
          'g'
        ),
        '(^-+|-+$)',
        '',
        'g'
      ),
      '-'
    ),
    ''
  );
$$;

-- Slug automatique : à partir du nom, du titre, de l'auteur ou de la légende.
create or replace function public.fill_slug()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  row_data jsonb := to_jsonb(new);
  base text;
  candidate text;
  n integer := 2;
  exists_row boolean;
begin
  if new.slug is not null and btrim(new.slug) <> '' then
    base := coalesce(public.slugify(new.slug), 'item');
  else
    base := coalesce(
      public.slugify(row_data ->> 'name'),
      public.slugify(row_data ->> 'title'),
      public.slugify(row_data ->> 'author'),
      public.slugify(row_data ->> 'caption'),
      'item'
    );
  end if;

  candidate := base;
  loop
    execute format(
      'select exists(select 1 from public.%I where slug = $1 and id is distinct from $2)',
      tg_table_name
    )
    into exists_row
    using candidate, new.id;

    exit when not exists_row;
    if n > 50 then
      candidate := base || '-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 8);
      exit;
    end if;
    candidate := base || '-' || n;
    n := n + 1;
  end loop;

  new.slug := candidate;
  return new;
end;
$$;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := pg_catalog.now();
  return new;
end;
$$;

-- Image stockée en jsonb : {"path", "sm_path", "width", "height", "sm_width", "sm_height",
-- "alt", "focus_x", "focus_y"}. Le texte alternatif est obligatoire.
create or replace function public.valid_image(img jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select img is null or (
    jsonb_typeof(img) = 'object'
    and coalesce(btrim(img ->> 'path'), '') <> ''
    and coalesce(btrim(img ->> 'alt'), '') <> ''
  );
$$;

-- Liste d'images (jsonb array) : chaque élément doit être une image valide.
create or replace function public.valid_images(imgs jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select imgs is not null
    and jsonb_typeof(imgs) = 'array'
    and not exists (
      select 1
      from jsonb_array_elements(imgs) as element
      where not public.valid_image(element)
    );
$$;

-- Vidéo stockée en jsonb : {"url"} (YouTube / Vimeo) OU {"path"} (fichier Storage),
-- toujours avec {"poster": <image valide>}.
create or replace function public.valid_video(v jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select v is null or (
    jsonb_typeof(v) = 'object'
    and (v -> 'poster') is not null
    and public.valid_image(v -> 'poster')
    and (
      (
        coalesce(btrim(v ->> 'url'), '') <> ''
        and coalesce(btrim(v ->> 'path'), '') = ''
        and (v ->> 'url') ~* '^https://(www\.|m\.)?(youtube\.com|youtu\.be|vimeo\.com|player\.vimeo\.com)/'
      )
      or (
        coalesce(btrim(v ->> 'path'), '') <> ''
        and coalesce(btrim(v ->> 'url'), '') = ''
      )
    )
  );
$$;

-- ===========================================================================
-- 2. Admins : RLS activée, aucune policy (refus par défaut)
-- ===========================================================================

create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);

alter table public.admins enable row level security;

revoke all on table public.admins from public, anon, authenticated;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.admins
    where user_id = (select auth.uid())
  );
$$;

-- Le propriétaire doit contourner la RLS de admins, sinon la fonction ne voit aucune ligne.
alter function public.is_admin() owner to postgres;

-- ===========================================================================
-- 3. Tables de contenu
-- Colonnes communes : id, slug (unique, trigger fill_slug), position, is_published,
-- created_at, updated_at (trigger).
-- ===========================================================================

-- Horaires (jsonb) :
-- {
--   "week": { "mon": [{"open": "11:00", "close": "23:00"}], ..., "sun": [] },
--   "exceptions": [{ "date": "2026-12-25", "closed": true, "ranges": [], "label": "" }]
-- }
-- Une plage dont "close" est inférieur à "open" se termine le lendemain (ex. 18:00 → 02:00).

create table public.settings (
  id uuid primary key default gen_random_uuid(),
  slug text not null default 'etablissement',
  position integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  singleton boolean not null default true,
  name text not null default '',
  tagline text not null default '',
  short_description text not null default '',
  phone text not null default '',
  whatsapp text not null default '',
  email text not null default '',
  address text not null default '',
  neighborhood text not null default '',
  maps_url text not null default '',
  latitude numeric(9, 6),
  longitude numeric(9, 6),
  opening_hours jsonb not null default '{"week": {"mon": [], "tue": [], "wed": [], "thu": [], "fri": [], "sat": [], "sun": []}, "exceptions": []}'::jsonb,
  social_links jsonb not null default '[]'::jsonb,
  announcement_text text not null default '',
  announcement_starts_at timestamptz,
  announcement_ends_at timestamptz,
  price_range text not null default '',
  logo jsonb,
  hero_image jsonb,
  hero_video jsonb,
  legal_notice text not null default '',
  privacy_policy text not null default '',
  constraint settings_singleton unique (singleton),
  constraint settings_singleton_true check (singleton),
  constraint settings_slug_unique unique (slug),
  constraint settings_whatsapp_format check (whatsapp = '' or whatsapp ~ '^\+[1-9][0-9]{7,14}$'),
  constraint settings_latitude_range check (latitude is null or latitude between -90 and 90),
  constraint settings_longitude_range check (longitude is null or longitude between -180 and 180),
  constraint settings_hours_object check (jsonb_typeof(opening_hours) = 'object'),
  constraint settings_social_array check (jsonb_typeof(social_links) = 'array'),
  constraint settings_announcement_dates check (
    announcement_starts_at is null or announcement_ends_at is null or announcement_ends_at > announcement_starts_at
  ),
  constraint settings_logo_valid check (public.valid_image(logo)),
  constraint settings_hero_image_valid check (public.valid_image(hero_image)),
  constraint settings_hero_video_valid check (public.valid_video(hero_video))
);

create table public.poles (
  id uuid primary key default gen_random_uuid(),
  slug text not null,
  position integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  kind text not null default 'autre',
  name text not null,
  tagline text not null default '',
  description text not null default '',
  cover_image jsonb,
  video jsonb,
  opening_hours jsonb,
  whatsapp_message text not null default '',
  capacity integer,
  event_types text[] not null default '{}',
  constraint poles_slug_unique unique (slug),
  constraint poles_kind_check check (kind in ('bar', 'restaurant', 'patisserie', 'fast-food', 'espace-de-fetes', 'autre')),
  constraint poles_hours_object check (opening_hours is null or jsonb_typeof(opening_hours) = 'object'),
  constraint poles_capacity_check check (capacity is null or capacity > 0),
  constraint poles_cover_valid check (public.valid_image(cover_image)),
  constraint poles_video_valid check (public.valid_video(video))
);

create table public.menu_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null,
  position integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  pole_id uuid not null references public.poles (id) on delete restrict,
  name text not null,
  constraint menu_categories_slug_unique unique (slug)
);

create table public.menu_items (
  id uuid primary key default gen_random_uuid(),
  slug text not null,
  position integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  category_id uuid not null references public.menu_categories (id) on delete restrict,
  name text not null,
  description text not null default '',
  prix_fcfa integer,
  image jsonb,
  tags text[] not null default '{}',
  is_available boolean not null default true,
  is_featured boolean not null default false,
  constraint menu_items_slug_unique unique (slug),
  constraint menu_items_price_check check (prix_fcfa is null or prix_fcfa >= 0),
  constraint menu_items_tags_check check (tags <@ array['nouveau', 'epice', 'vegetarien', 'maison', 'best-seller']::text[]),
  constraint menu_items_image_valid check (public.valid_image(image))
);

create table public.events (
  id uuid primary key default gen_random_uuid(),
  slug text not null,
  position integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  title text not null,
  subtitle text not null default '',
  starts_at timestamptz not null,
  ends_at timestamptz,
  venue_pole_id uuid references public.poles (id) on delete set null,
  venue_label text not null default '',
  poster jsonb,
  cover_image jsonb,
  description text not null default '',
  prix_entree_fcfa integer,
  booking_enabled boolean not null default true,
  booking_url text,
  video jsonb,
  constraint events_slug_unique unique (slug),
  constraint events_dates_check check (ends_at is null or ends_at > starts_at),
  constraint events_price_check check (prix_entree_fcfa is null or prix_entree_fcfa >= 0),
  constraint events_booking_url_check check (booking_url is null or booking_url ~* '^https?://'),
  constraint events_poster_valid check (public.valid_image(poster)),
  constraint events_cover_valid check (public.valid_image(cover_image)),
  constraint events_video_valid check (public.valid_video(video))
);

-- « À venir » ou « passé » est calculé, jamais saisi.
-- Sans heure de fin, l'événement est considéré terminé 6 h après son début.
-- Exposé par l'API comme colonne calculée : select=*,is_upcoming
create or replace function public.is_upcoming(e public.events)
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce(e.ends_at, e.starts_at + interval '6 hours') > pg_catalog.now();
$$;

create table public.event_media (
  id uuid primary key default gen_random_uuid(),
  slug text not null,
  position integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  event_id uuid not null references public.events (id) on delete cascade,
  type text not null,
  image jsonb,
  video jsonb,
  caption text not null default '',
  constraint event_media_slug_unique unique (slug),
  constraint event_media_type_check check (type in ('image', 'video')),
  constraint event_media_payload_check check (
    (type = 'image' and image is not null and video is null)
    or (type = 'video' and video is not null and image is null)
  ),
  constraint event_media_image_valid check (public.valid_image(image)),
  constraint event_media_video_valid check (public.valid_video(video))
);

create table public.gallery_items (
  id uuid primary key default gen_random_uuid(),
  slug text not null,
  position integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  type text not null,
  image jsonb,
  video jsonb,
  caption text not null default '',
  album text not null,
  pole_id uuid references public.poles (id) on delete set null,
  constraint gallery_items_slug_unique unique (slug),
  constraint gallery_items_type_check check (type in ('image', 'video')),
  constraint gallery_items_album_check check (album in ('ambiance', 'plats', 'patisserie', 'soirees', 'espace-de-fetes')),
  constraint gallery_items_payload_check check (
    (type = 'image' and image is not null and video is null)
    or (type = 'video' and video is not null and image is null)
  ),
  constraint gallery_items_image_valid check (public.valid_image(image)),
  constraint gallery_items_video_valid check (public.valid_video(video))
);

create table public.promotions (
  id uuid primary key default gen_random_uuid(),
  slug text not null,
  position integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  title text not null,
  body text not null default '',
  image jsonb,
  link_url text,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  placements text[] not null default '{accueil}',
  constraint promotions_slug_unique unique (slug),
  constraint promotions_dates_check check (ends_at > starts_at),
  constraint promotions_link_check check (link_url is null or link_url ~* '^(https?://|/)'),
  constraint promotions_placements_check check (
    cardinality(placements) >= 1
    and placements <@ array['bandeau', 'accueil', 'carte']::text[]
  ),
  constraint promotions_image_valid check (public.valid_image(image))
);

create table public.packages (
  id uuid primary key default gen_random_uuid(),
  slug text not null,
  position integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  name text not null,
  capacity_min integer,
  capacity_max integer,
  description text not null default '',
  includes text[] not null default '{}',
  prix_a_partir_de_fcfa integer,
  images jsonb not null default '[]'::jsonb,
  constraint packages_slug_unique unique (slug),
  constraint packages_capacity_check check (
    (capacity_min is null or capacity_min > 0)
    and (capacity_max is null or capacity_max > 0)
    and (capacity_min is null or capacity_max is null or capacity_max >= capacity_min)
  ),
  constraint packages_price_check check (prix_a_partir_de_fcfa is null or prix_a_partir_de_fcfa >= 0),
  constraint packages_images_valid check (public.valid_images(images))
);

-- Uniquement de vrais avis saisis par le client : non publiés par défaut.
create table public.testimonials (
  id uuid primary key default gen_random_uuid(),
  slug text not null,
  position integer not null default 0,
  is_published boolean not null default false,
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  author text not null,
  body text not null,
  rating integer,
  source text not null default '',
  constraint testimonials_slug_unique unique (slug),
  constraint testimonials_rating_check check (rating is null or rating between 1 and 5)
);

-- ===========================================================================
-- 4. Demandes reçues (pas de contenu public)
-- Aucun accès anon. Insertion uniquement par les fonctions serveur (clé service_role).
-- client_hash : empreinte anonyme (hachée côté serveur) pour limiter à 5 envois / heure.
-- ===========================================================================

create table public.reservation_requests (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  type text not null,
  status text not null default 'nouveau',
  name text not null,
  phone text not null,
  email text,
  requested_date date not null,
  requested_time time,
  party_size integer not null,
  package_id uuid references public.packages (id) on delete set null,
  event_id uuid references public.events (id) on delete set null,
  event_type text not null default '',
  budget text not null default '',
  message text not null default '',
  client_hash text not null default '',
  constraint reservation_requests_type_check check (type in ('table', 'espace-de-fetes', 'evenement')),
  constraint reservation_requests_status_check check (status in ('nouveau', 'confirme', 'refuse', 'termine')),
  constraint reservation_requests_name_check check (char_length(btrim(name)) between 2 and 120),
  constraint reservation_requests_phone_check check (char_length(btrim(phone)) between 6 and 30),
  constraint reservation_requests_email_check check (email is null or (char_length(email) <= 160 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$')),
  constraint reservation_requests_party_check check (party_size between 1 and 5000),
  constraint reservation_requests_lengths_check check (
    char_length(event_type) <= 120 and char_length(budget) <= 120 and char_length(message) <= 4000
  )
);

create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  status text not null default 'nouveau',
  name text not null,
  phone text,
  email text,
  subject text not null default '',
  message text not null,
  client_hash text not null default '',
  constraint contact_messages_status_check check (status in ('nouveau', 'traite')),
  constraint contact_messages_name_check check (char_length(btrim(name)) between 2 and 120),
  constraint contact_messages_reach_check check (num_nonnulls(phone, email) >= 1),
  constraint contact_messages_phone_check check (phone is null or char_length(btrim(phone)) between 6 and 30),
  constraint contact_messages_email_check check (email is null or (char_length(email) <= 160 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$')),
  constraint contact_messages_lengths_check check (
    char_length(subject) <= 160 and char_length(btrim(message)) between 2 and 4000
  )
);

-- Facultatif : mesure d'audience interne (onglet Visiteurs). Écriture par fonction serveur uniquement.
create table public.page_views (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default pg_catalog.now(),
  path text not null,
  referrer text not null default '',
  device text not null default 'inconnu',
  visitor_hash text not null default '',
  constraint page_views_path_check check (char_length(path) between 1 and 300),
  constraint page_views_device_check check (device in ('mobile', 'tablette', 'ordinateur', 'inconnu'))
);

-- ===========================================================================
-- 5. Triggers et index
-- ===========================================================================

do $$
declare
  content_table text;
begin
  foreach content_table in array array[
    'settings',
    'poles',
    'menu_categories',
    'menu_items',
    'events',
    'event_media',
    'gallery_items',
    'promotions',
    'packages',
    'testimonials'
  ]
  loop
    execute format(
      'create trigger %I before insert or update of slug on public.%I for each row execute function public.fill_slug()',
      content_table || '_fill_slug',
      content_table
    );
    execute format(
      'create trigger %I before update on public.%I for each row execute function public.set_updated_at()',
      content_table || '_set_updated_at',
      content_table
    );
    execute format(
      'create index %I on public.%I (is_published, position)',
      content_table || '_published_position_idx',
      content_table
    );
  end loop;
end;
$$;

create trigger reservation_requests_set_updated_at
  before update on public.reservation_requests
  for each row execute function public.set_updated_at();

create trigger contact_messages_set_updated_at
  before update on public.contact_messages
  for each row execute function public.set_updated_at();

create index menu_categories_pole_position_idx on public.menu_categories (pole_id, position);
create index menu_items_category_position_idx on public.menu_items (category_id, position);
create index menu_items_featured_idx on public.menu_items (is_featured) where is_featured;
create index events_starts_at_idx on public.events (starts_at);
create index events_venue_pole_idx on public.events (venue_pole_id);
create index event_media_event_position_idx on public.event_media (event_id, position);
create index gallery_items_album_position_idx on public.gallery_items (album, position);
create index gallery_items_pole_idx on public.gallery_items (pole_id);
create index promotions_dates_idx on public.promotions (starts_at, ends_at);
create index reservation_requests_status_created_idx on public.reservation_requests (status, created_at desc);
create index reservation_requests_date_idx on public.reservation_requests (requested_date);
create index reservation_requests_hash_created_idx on public.reservation_requests (client_hash, created_at);
create index reservation_requests_package_idx on public.reservation_requests (package_id);
create index reservation_requests_event_idx on public.reservation_requests (event_id);
create index contact_messages_status_created_idx on public.contact_messages (status, created_at desc);
create index contact_messages_hash_created_idx on public.contact_messages (client_hash, created_at);
create index page_views_created_idx on public.page_views (created_at desc);

-- ===========================================================================
-- 6. RLS — contenu : lecture publique de ce qui est publié, écriture admin
-- ===========================================================================

do $$
declare
  content_table text;
begin
  foreach content_table in array array[
    'settings',
    'poles',
    'menu_categories',
    'menu_items',
    'events',
    'event_media',
    'gallery_items',
    'packages',
    'testimonials'
  ]
  loop
    execute format('alter table public.%I enable row level security', content_table);

    execute format(
      'create policy %I on public.%I for select using (is_published or (select public.is_admin()))',
      content_table || '_select',
      content_table
    );
    execute format(
      'create policy %I on public.%I for insert to authenticated with check ((select public.is_admin()))',
      content_table || '_insert',
      content_table
    );
    execute format(
      'create policy %I on public.%I for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()))',
      content_table || '_update',
      content_table
    );
    execute format(
      'create policy %I on public.%I for delete to authenticated using ((select public.is_admin()))',
      content_table || '_delete',
      content_table
    );

    execute format('grant select on public.%I to anon, authenticated', content_table);
    execute format('grant insert, update, delete on public.%I to authenticated', content_table);
    execute format('revoke insert, update, delete, truncate on public.%I from anon', content_table);
  end loop;
end;
$$;

-- Promotions : le public ne voit que celles en cours (entre leurs dates).
alter table public.promotions enable row level security;

create policy promotions_select on public.promotions
  for select
  using (
    (is_published and starts_at <= pg_catalog.now() and ends_at > pg_catalog.now())
    or (select public.is_admin())
  );

create policy promotions_insert on public.promotions
  for insert to authenticated
  with check ((select public.is_admin()));

create policy promotions_update on public.promotions
  for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy promotions_delete on public.promotions
  for delete to authenticated
  using ((select public.is_admin()));

grant select on public.promotions to anon, authenticated;
grant insert, update, delete on public.promotions to authenticated;
revoke insert, update, delete, truncate on public.promotions from anon;

-- ===========================================================================
-- 7. RLS — demandes reçues : lecture, mise à jour et suppression réservées à l'admin.
-- Aucune policy d'insertion : seule la clé service_role (fonctions api/) insère.
-- ===========================================================================

alter table public.reservation_requests enable row level security;
alter table public.contact_messages enable row level security;
alter table public.page_views enable row level security;

revoke all on table public.reservation_requests from public, anon, authenticated;
revoke all on table public.contact_messages from public, anon, authenticated;
revoke all on table public.page_views from public, anon, authenticated;

create policy reservation_requests_select on public.reservation_requests
  for select to authenticated
  using ((select public.is_admin()));

create policy reservation_requests_update on public.reservation_requests
  for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy reservation_requests_delete on public.reservation_requests
  for delete to authenticated
  using ((select public.is_admin()));

create policy contact_messages_select on public.contact_messages
  for select to authenticated
  using ((select public.is_admin()));

create policy contact_messages_update on public.contact_messages
  for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy contact_messages_delete on public.contact_messages
  for delete to authenticated
  using ((select public.is_admin()));

create policy page_views_select on public.page_views
  for select to authenticated
  using ((select public.is_admin()));

grant select, update, delete on public.reservation_requests to authenticated;
grant select, update, delete on public.contact_messages to authenticated;
grant select on public.page_views to authenticated;

-- Clé serveur (fonctions api/ et script de seed) : droits explicites, indépendants
-- des droits par défaut du projet. service_role contourne la RLS.
grant select, insert, update, delete on table
  public.settings,
  public.poles,
  public.menu_categories,
  public.menu_items,
  public.events,
  public.event_media,
  public.gallery_items,
  public.promotions,
  public.packages,
  public.testimonials,
  public.reservation_requests,
  public.contact_messages,
  public.page_views
to service_role;

-- ===========================================================================
-- 8. Droits sur les fonctions
-- ===========================================================================

revoke all on function public.slugify(text) from public;
grant execute on function public.slugify(text) to authenticated, service_role;

revoke all on function public.fill_slug() from public;
revoke all on function public.set_updated_at() from public;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated, service_role;

grant execute on function public.valid_image(jsonb) to anon, authenticated, service_role;
grant execute on function public.valid_images(jsonb) to anon, authenticated, service_role;
grant execute on function public.valid_video(jsonb) to anon, authenticated, service_role;
grant execute on function public.is_upcoming(public.events) to anon, authenticated, service_role;

-- ===========================================================================
-- 9. Storage : bucket public « media », 10 Mo par fichier
-- Lecture par URL publique ; aucune policy de listage public ;
-- écriture et suppression réservées à l'admin, limitées à bucket_id = 'media'.
-- ===========================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'media',
  'media',
  true,
  10485760,
  array[
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/avif',
    'video/mp4',
    'application/pdf'
  ]
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy media_admin_select
  on storage.objects
  for select
  to authenticated
  using (bucket_id = 'media' and (select public.is_admin()));

create policy media_admin_insert
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'media' and (select public.is_admin()));

create policy media_admin_update
  on storage.objects
  for update
  to authenticated
  using (bucket_id = 'media' and (select public.is_admin()))
  with check (bucket_id = 'media' and (select public.is_admin()));

create policy media_admin_delete
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'media' and (select public.is_admin()));

-- ===========================================================================
-- 10. Ligne unique des réglages (vide : tout est saisi depuis l'admin)
-- ===========================================================================

insert into public.settings default values;
