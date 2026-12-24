-- Étape 9 — Avis visiteurs
-- review_submissions : table privée. Aucun accès anon.
-- Insertion uniquement par la clé serveur (fonction api/avis).
-- testimonials reste publique et sans aucune donnée de contact.

-- ---------------------------------------------------------------------------
-- 1. testimonials : contexte et origine, toujours sans coordonnées
-- ---------------------------------------------------------------------------

alter table public.testimonials
  add column visit_context text,
  add column source_type text not null default 'autre';

alter table public.testimonials
  add constraint testimonials_visit_context_check
    check (
      visit_context is null
      or visit_context in ('restaurant', 'bar', 'patisserie', 'fast-food', 'espace-de-fetes', 'evenement')
    ),
  add constraint testimonials_source_type_check
    check (source_type in ('site', 'google', 'sur-place', 'autre'));

-- ---------------------------------------------------------------------------
-- 2. settings : lien facultatif vers les avis Google
-- ---------------------------------------------------------------------------

alter table public.settings
  add column google_reviews_url text not null default '';

alter table public.settings
  add constraint settings_google_reviews_url_check
    check (google_reviews_url = '' or google_reviews_url ~* '^https://');

-- ---------------------------------------------------------------------------
-- 3. Demandes d'avis (privé)
-- ---------------------------------------------------------------------------

create table public.review_submissions (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  status text not null default 'en_attente',
  first_name text not null,
  rating integer not null,
  body text not null,
  visit_context text,
  email text,
  phone text,
  consent boolean not null,
  client_hash text not null default '',
  testimonial_id uuid references public.testimonials (id) on delete set null,
  constraint review_submissions_status_check
    check (status in ('en_attente', 'publie', 'refuse')),
  constraint review_submissions_first_name_check
    check (char_length(btrim(first_name)) between 2 and 40),
  constraint review_submissions_rating_check
    check (rating between 1 and 5),
  constraint review_submissions_body_check
    check (char_length(btrim(body)) between 10 and 1000),
  constraint review_submissions_visit_context_check
    check (
      visit_context is null
      or visit_context in ('restaurant', 'bar', 'patisserie', 'fast-food', 'espace-de-fetes', 'evenement')
    ),
  constraint review_submissions_email_check
    check (email is null or (char_length(email) <= 160 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$')),
  constraint review_submissions_phone_check
    check (phone is null or char_length(btrim(phone)) between 6 and 30),
  constraint review_submissions_consent_check
    check (consent)
);

create trigger review_submissions_set_updated_at
  before update on public.review_submissions
  for each row execute function public.set_updated_at();

create index review_submissions_status_created_idx
  on public.review_submissions (status, created_at desc);

create index review_submissions_hash_created_idx
  on public.review_submissions (client_hash, created_at);

create index review_submissions_testimonial_idx
  on public.review_submissions (testimonial_id);

-- ---------------------------------------------------------------------------
-- 4. RLS et droits, même modèle que reservation_requests
-- ---------------------------------------------------------------------------

alter table public.review_submissions enable row level security;

revoke all on table public.review_submissions from public, anon, authenticated;

create policy review_submissions_select on public.review_submissions
  for select to authenticated
  using ((select public.is_admin()));

create policy review_submissions_update on public.review_submissions
  for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy review_submissions_delete on public.review_submissions
  for delete to authenticated
  using ((select public.is_admin()));

grant select, update, delete on public.review_submissions to authenticated;
grant select, insert, update, delete on public.review_submissions to service_role;
