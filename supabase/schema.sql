-- ============================================================================
-- WORLD OF WANOS - WEB RAIDEOS (WotLK 3.3.5a)
-- Esquema PostgreSQL + Políticas RLS para Supabase + Discord OAuth2
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. PERFILES DE USUARIO (sincronizados con auth.users + Discord)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  discord_id text unique,
  discord_username text not null default 'Aventurero',
  discord_global_name text,
  avatar_url text,
  guild_member boolean not null default false,
  discord_role_ids jsonb not null default '[]'::jsonb,
  app_role text not null default 'guest' check (app_role in ('admin', 'coronel', 'officer', 'raider', 'member', 'guest')),
  guild_rank_label text not null default 'Externo',
  is_maintainer boolean not null default false,
  synced_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. MAPEO DE ROLES DE DISCORD -> PRIVILEGIOS EN LA WEB
create table if not exists public.discord_role_mappings (
  discord_role_id text primary key,
  discord_role_name text not null,
  app_role text not null check (app_role in ('admin', 'coronel', 'officer', 'raider', 'member', 'guest')),
  guild_rank_label text not null,
  priority integer not null default 0,
  updated_at timestamptz not null default now()
);

-- 3. PERSONAJES Y CENSO DE HERMANDAD (Mains y Alters)
create table if not exists public.characters (
  id text primary key,
  owner_profile_id uuid references public.profiles(id) on delete set null,
  player_name text not null,
  char_name text not null,
  is_main boolean not null default false,
  is_guild boolean not null default true,
  guild_rank text not null default 'Miembro',
  class_key text not null,
  spec text not null,
  dual_spec text not null default '',
  role text not null check (role in ('tank', 'healer', 'ranged', 'melee')),
  gs integer,
  gs_raw text not null default '',
  dual_gs integer,
  notes text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3B. COMENTARIOS PRIVADOS DE OFICIALES Y MASTER POR PJ (solo lectura/escritura staff)
create table if not exists public.character_officer_notes (
  character_id text primary key references public.characters(id) on delete cascade,
  note text not null default '',
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);

-- 4. CALENDARIO DE RAIDS
create table if not exists public.raids (
  id text primary key,
  title text not null,
  instance_key text not null default 'icc25n',
  size integer not null default 25 check (size in (10, 25, 40)),
  raid_date timestamptz not null,
  min_gs integer not null default 5400,
  loot_rules text not null default 'SR > MS > OS · Prioridad Core',
  description text not null default '',
  coach_report text not null default '',
  lore_report text not null default '',
  status text not null default 'open' check (status in ('open', 'locked', 'completed', 'cancelled')),
  raidoff_reason text not null default '',
  raidoff_by_name text not null default '',
  raidoff_at timestamptz,
  allow_guests boolean not null default false,
  slots_config jsonb not null default '{"tank": 2, "healer": 5, "ranged": 9, "melee": 9}'::jsonb,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 5. INSCRIPCIONES Y COMPOSICIÓN DE BANDA (ROSTER + GRUPOS 5x5)
create table if not exists public.raid_signups (
  id text primary key,
  raid_id text not null references public.raids(id) on delete cascade,
  profile_id uuid references public.profiles(id) on delete set null,
  character_id text references public.characters(id) on delete set null,
  player_name text not null default '',
  char_name text not null,
  class_key text not null,
  spec text not null,
  role text not null check (role in ('tank', 'healer', 'ranged', 'melee')),
  gs integer,
  status text not null default 'confirmed' check (status in ('confirmed', 'tentative', 'bench', 'absent')),
  roster_bucket text not null default 'core' check (roster_bucket in ('core', 'bench', 'absent')),
  group_number integer not null default 1 check (group_number between 1 and 8),
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (raid_id, char_name)
);

-- Índices útiles
create index if not exists idx_characters_owner on public.characters(owner_profile_id);
create index if not exists idx_characters_player on public.characters(player_name);
create index if not exists idx_raids_date on public.raids(raid_date);
create index if not exists idx_signups_raid on public.raid_signups(raid_id);
create index if not exists idx_signups_profile on public.raid_signups(profile_id);

-- ============================================================================
-- FUNCIONES AUXILIARES DE AUTORIZACIÓN Y TRIGGERS
-- ============================================================================

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated on public.profiles;
create trigger trg_profiles_updated before update on public.profiles
for each row execute function public.touch_updated_at();

drop trigger if exists trg_characters_updated on public.characters;
create trigger trg_characters_updated before update on public.characters
for each row execute function public.touch_updated_at();

drop trigger if exists trg_officer_notes_updated on public.character_officer_notes;
create trigger trg_officer_notes_updated before update on public.character_officer_notes
for each row execute function public.touch_updated_at();

drop trigger if exists trg_raids_updated on public.raids;
create trigger trg_raids_updated before update on public.raids
for each row execute function public.touch_updated_at();

drop trigger if exists trg_signups_updated on public.raid_signups;
create trigger trg_signups_updated before update on public.raid_signups
for each row execute function public.touch_updated_at();

-- Crear perfil automáticamente cuando un usuario entra por primera vez con Discord
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  meta jsonb;
  d_id text;
  d_user text;
  d_name text;
  d_avatar text;
begin
  meta := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  d_id := coalesce(meta->>'provider_id', meta->>'sub');
  d_user := coalesce(meta->'custom_claims'->>'global_name', meta->>'full_name', meta->>'name', meta->>'user_name', 'Aventurero');
  d_name := coalesce(meta->>'name', meta->>'user_name', d_user);
  d_avatar := meta->>'avatar_url';

  insert into public.profiles (id, discord_id, discord_username, discord_global_name, avatar_url)
  values (new.id, d_id, d_name, d_user, d_avatar)
  on conflict (id) do update set
    discord_id = coalesce(excluded.discord_id, public.profiles.discord_id),
    discord_username = excluded.discord_username,
    discord_global_name = excluded.discord_global_name,
    avatar_url = coalesce(excluded.avatar_url, public.profiles.avatar_url);

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- Helpers de permisos para RLS
create or replace function public.current_app_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select app_role from public.profiles where id = auth.uid()),
    'guest'
  );
$$;

create or replace function public.is_raid_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.current_app_role() in ('admin', 'coronel', 'officer');
$$;

create or replace function public.is_census_editor()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.current_app_role() in ('admin', 'coronel');
$$;

create or replace function public.is_guild_member()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.current_app_role() in ('admin', 'coronel', 'officer', 'raider', 'member');
$$;

-- Actualizar constraints y columnas si las tablas ya existían previamente
alter table public.profiles add column if not exists is_maintainer boolean not null default false;
alter table public.raids add column if not exists coach_report text not null default '';
alter table public.raids add column if not exists lore_report text not null default '';
alter table public.raids add column if not exists raidoff_reason text not null default '';
alter table public.raids add column if not exists raidoff_by_name text not null default '';
alter table public.raids add column if not exists raidoff_at timestamptz;
alter table public.profiles drop constraint if exists profiles_app_role_check;
alter table public.profiles add constraint profiles_app_role_check
  check (app_role in ('admin', 'coronel', 'officer', 'raider', 'member', 'guest'));

alter table public.discord_role_mappings drop constraint if exists discord_role_mappings_app_role_check;
alter table public.discord_role_mappings add constraint discord_role_mappings_app_role_check
  check (app_role in ('admin', 'coronel', 'officer', 'raider', 'member', 'guest'));

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.discord_role_mappings enable row level security;
alter table public.characters enable row level security;
alter table public.character_officer_notes enable row level security;
alter table public.raids enable row level security;
alter table public.raid_signups enable row level security;

-- PROFILES: cada usuario solo puede leer su propio perfil
drop policy if exists "profiles_select_all" on public.profiles;
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
for select using (auth.uid() = id);

-- DISCORD ROLE MAPPINGS
drop policy if exists "role_mappings_select_all" on public.discord_role_mappings;
create policy "role_mappings_select_all" on public.discord_role_mappings
for select using (true);

drop policy if exists "role_mappings_admin_write" on public.discord_role_mappings;
create policy "role_mappings_admin_write" on public.discord_role_mappings
for all using (public.current_app_role() = 'admin')
with check (public.current_app_role() = 'admin');

-- CHARACTERS:
-- Lectura: pública
-- Crear/Editar cualquier PJ: Admin y Coronel (Oficiales solo los suyos propios)
-- Eliminar cualquier PJ: Admin únicamente (miembros/oficiales/coroneles solo los suyos)
drop policy if exists "characters_select_all" on public.characters;
create policy "characters_select_all" on public.characters
for select using (true);

drop policy if exists "characters_insert_member_or_staff" on public.characters;
create policy "characters_insert_member_or_staff" on public.characters
for insert with check (
  public.is_census_editor()
  or (public.is_guild_member() and owner_profile_id = auth.uid())
);

drop policy if exists "characters_update_owner_or_staff" on public.characters;
create policy "characters_update_owner_or_staff" on public.characters
for update using (
  public.is_census_editor()
  or (public.is_guild_member() and owner_profile_id = auth.uid())
)
with check (
  public.is_census_editor()
  or (public.is_guild_member() and owner_profile_id = auth.uid())
);

drop policy if exists "characters_delete_owner_or_admin" on public.characters;
drop policy if exists "characters_delete_owner_or_staff" on public.characters;
create policy "characters_delete_owner_or_admin" on public.characters
for delete using (
  public.current_app_role() = 'admin'
  or (public.is_guild_member() and owner_profile_id = auth.uid())
);

-- CHARACTER OFFICER NOTES: estrictamente legible y editable solo por Oficiales y Guild Master
drop policy if exists "officer_notes_staff_only" on public.character_officer_notes;
create policy "officer_notes_staff_only" on public.character_officer_notes
for all using (public.is_raid_staff())
with check (public.is_raid_staff());

-- RAIDS
drop policy if exists "raids_select_all" on public.raids;
create policy "raids_select_all" on public.raids
for select using (true);

drop policy if exists "raids_staff_write" on public.raids;
create policy "raids_staff_write" on public.raids
for all using (public.is_raid_staff())
with check (public.is_raid_staff());

create or replace function public.enforce_raidoff_permissions()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and old.status = 'cancelled' then
    if (
      new.status is distinct from old.status
      or new.raidoff_reason is distinct from old.raidoff_reason
      or new.raidoff_by_name is distinct from old.raidoff_by_name
      or new.raidoff_at is distinct from old.raidoff_at
    ) and not public.is_census_editor() then
      raise exception 'Solo Coroneles y Admin pueden modificar o revertir un Raid-Off ya establecido.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_raids_enforce_raidoff on public.raids;
create trigger trg_raids_enforce_raidoff
before update on public.raids
for each row execute function public.enforce_raidoff_permissions();

-- RAID SIGNUPS
drop policy if exists "signups_select_all" on public.raid_signups;
create policy "signups_select_all" on public.raid_signups
for select using (true);

drop policy if exists "signups_insert_member_or_staff" on public.raid_signups;
create policy "signups_insert_member_or_staff" on public.raid_signups
for insert with check (
  public.is_raid_staff()
  or (
    profile_id = auth.uid()
    and exists (
      select 1 from public.raids r
      where r.id = raid_id
        and r.status = 'open'
        and (public.is_guild_member() or r.allow_guests = true)
    )
  )
);

drop policy if exists "signups_update_owner_or_staff" on public.raid_signups;
create policy "signups_update_owner_or_staff" on public.raid_signups
for update using (
  public.is_raid_staff()
  or (
    profile_id = auth.uid()
    and exists (
      select 1 from public.raids r
      where r.id = raid_id and r.status = 'open'
    )
  )
)
with check (
  public.is_raid_staff()
  or (
    profile_id = auth.uid()
    and exists (
      select 1 from public.raids r
      where r.id = raid_id and r.status = 'open'
    )
  )
);

drop policy if exists "signups_delete_owner_or_staff" on public.raid_signups;
create policy "signups_delete_owner_or_staff" on public.raid_signups
for delete using (
  public.is_raid_staff()
  or (
    profile_id = auth.uid()
    and exists (
      select 1 from public.raids r
      where r.id = raid_id and r.status = 'open'
    )
  )
);

-- 6. SOLICITUDES DE RECLAMACIÓN DE FICHAS DEL CENSO (Aprobadas por Coronel / Admin)
create table if not exists public.claim_requests (
  id text primary key,
  requester_profile_id uuid not null references public.profiles(id) on delete cascade,
  requester_discord_name text not null,
  requester_avatar_url text,
  player_name text not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create unique index if not exists idx_claim_unique_pending
on public.claim_requests(requester_profile_id, player_name)
where status = 'pending';

alter table public.claim_requests enable row level security;

drop policy if exists "claims_select_owner_or_editor" on public.claim_requests;
create policy "claims_select_owner_or_editor" on public.claim_requests
for select using (
  public.is_census_editor()
  or requester_profile_id = auth.uid()
);

drop policy if exists "claims_insert_member" on public.claim_requests;
create policy "claims_insert_member" on public.claim_requests
for insert with check (
  public.is_guild_member()
  and requester_profile_id = auth.uid()
  and status = 'pending'
);

drop policy if exists "claims_update_editor" on public.claim_requests;
create policy "claims_update_editor" on public.claim_requests
for update using (public.is_census_editor())
with check (public.is_census_editor());

drop policy if exists "claims_delete_owner_or_editor" on public.claim_requests;
create policy "claims_delete_owner_or_editor" on public.claim_requests
for delete using (
  public.is_census_editor()
  or (requester_profile_id = auth.uid() and status = 'pending')
);

-- Realtime
do $$
begin
  alter publication supabase_realtime add table public.claim_requests;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.raids;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.raid_signups;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.characters;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.character_officer_notes;
exception when duplicate_object then null;
end $$;

-- 7. REGISTROS IMPORTADOS DE MIZUS RAIDTRACKER (Asistencia real + Botín)
create table if not exists public.raid_logs (
  id text primary key,
  raid_id text references public.raids(id) on delete set null,
  raid_title text not null default '',
  zone_name text not null default '',
  realm text not null default '',
  size integer not null default 25 check (size in (10, 25, 40)),
  difficulty integer not null default 2,
  started_at timestamptz not null,
  ended_at timestamptz,
  boss_kills jsonb not null default '[]'::jsonb,
  attendees jsonb not null default '[]'::jsonb,
  loot_items jsonb not null default '[]'::jsonb,
  imported_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists idx_raid_logs_unique_raid
on public.raid_logs(raid_id)
where raid_id is not null;

create index if not exists idx_raid_logs_started on public.raid_logs(started_at desc);

drop trigger if exists trg_raid_logs_updated on public.raid_logs;
create trigger trg_raid_logs_updated before update on public.raid_logs
for each row execute function public.touch_updated_at();

alter table public.raid_logs enable row level security;

drop policy if exists "raid_logs_select_all" on public.raid_logs;
create policy "raid_logs_select_all" on public.raid_logs
for select using (true);

drop policy if exists "raid_logs_staff_write" on public.raid_logs;
create policy "raid_logs_staff_write" on public.raid_logs
for all using (public.is_raid_staff())
with check (public.is_raid_staff());

do $$
begin
  alter publication supabase_realtime add table public.raid_logs;
exception when duplicate_object then null;
end $$;

-- 8. COMENTARIOS PÚBLICOS EN RAIDS FINALIZADAS (COMPLETADAS O RAID-OFF)
create table if not exists public.raid_comments (
  id text primary key,
  raid_id text not null references public.raids(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  author_name text not null,
  author_avatar text,
  author_rank text not null default 'Miembro',
  comment text not null check (char_length(trim(comment)) > 0 and char_length(comment) <= 2000),
  created_at timestamptz not null default now()
);

create index if not exists idx_raid_comments_raid_created
on public.raid_comments(raid_id, created_at asc);

alter table public.raid_comments enable row level security;

drop policy if exists "raid_comments_select_all" on public.raid_comments;
create policy "raid_comments_select_all" on public.raid_comments
for select using (true);

drop policy if exists "raid_comments_insert_auth" on public.raid_comments;
create policy "raid_comments_insert_auth" on public.raid_comments
for insert with check (
  auth.uid() = profile_id
  and exists (
    select 1 from public.raids r
    where r.id = raid_id
      and r.status in ('completed', 'cancelled')
  )
);

drop policy if exists "raid_comments_delete_author_or_staff" on public.raid_comments;
create policy "raid_comments_delete_author_or_staff" on public.raid_comments
for delete using (
  auth.uid() = profile_id
  or public.is_raid_staff()
);

do $$
begin
  alter publication supabase_realtime add table public.raid_comments;
exception when duplicate_object then null;
end $$;

-- 9. ESTADÍSTICAS DE VISITAS (ESTRICTAMENTE VISIBLES SOLO PARA EL MANTENEDOR)
create table if not exists public.site_visits (
  id text primary key,
  session_key text not null unique,
  profile_id uuid references public.profiles(id) on delete set null,
  visitor_name text not null default 'Anónimo',
  app_role text not null default 'anon',
  country_code text not null default '',
  country_name text not null default 'Desconocido',
  geo_source text not null default '',
  timezone text not null default '',
  locale text not null default '',
  device_type text not null default 'PC',
  os_name text not null default '',
  browser_name text not null default '',
  screen_res text not null default '',
  referrer text not null default '',
  entry_path text not null default '',
  page_views integer not null default 1,
  visited_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);

create index if not exists idx_site_visits_visited_at on public.site_visits(visited_at desc);

alter table public.site_visits enable row level security;

drop policy if exists "site_visits_maintainer_select" on public.site_visits;
create policy "site_visits_maintainer_select" on public.site_visits
for select using (
  exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.is_maintainer = true
  )
);

drop policy if exists "site_visits_maintainer_delete" on public.site_visits;
create policy "site_visits_maintainer_delete" on public.site_visits
for delete using (
  exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.is_maintainer = true
  )
);

create or replace function public.log_site_visit(
  p_session_key text,
  p_country_code text default '',
  p_country_name text default 'Desconocido',
  p_geo_source text default '',
  p_timezone text default '',
  p_locale text default '',
  p_device_type text default 'PC',
  p_os_name text default '',
  p_browser_name text default '',
  p_screen_res text default '',
  p_referrer text default '',
  p_entry_path text default '',
  p_increment_view boolean default true
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_name text := 'Anónimo';
  v_role text := 'anon';
begin
  if coalesce(trim(p_session_key), '') = '' then
    return;
  end if;

  if v_uid is not null then
    select
      coalesce(nullif(trim(p.discord_global_name), ''), nullif(trim(p.discord_username), ''), 'Usuario Discord'),
      coalesce(nullif(trim(p.app_role), ''), 'guest')
    into v_name, v_role
    from public.profiles p
    where p.id = v_uid;
  end if;

  insert into public.site_visits (
    id, session_key, profile_id, visitor_name, app_role,
    country_code, country_name, geo_source, timezone, locale,
    device_type, os_name, browser_name, screen_res, referrer, entry_path,
    page_views, visited_at, last_seen_at
  ) values (
    'vis_' || replace(p_session_key, ' ', '_'),
    p_session_key,
    v_uid,
    coalesce(v_name, 'Anónimo'),
    coalesce(v_role, 'anon'),
    left(coalesce(p_country_code, ''), 16),
    left(coalesce(nullif(p_country_name, ''), 'Desconocido'), 80),
    left(coalesce(p_geo_source, ''), 32),
    left(coalesce(p_timezone, ''), 80),
    left(coalesce(p_locale, ''), 32),
    left(coalesce(p_device_type, 'PC'), 24),
    left(coalesce(p_os_name, ''), 40),
    left(coalesce(p_browser_name, ''), 40),
    left(coalesce(p_screen_res, ''), 32),
    left(coalesce(p_referrer, ''), 240),
    left(coalesce(p_entry_path, ''), 240),
    1,
    now(),
    now()
  )
  on conflict (session_key) do update set
    profile_id   = coalesce(excluded.profile_id, public.site_visits.profile_id),
    visitor_name = case
      when excluded.profile_id is not null then excluded.visitor_name
      else public.site_visits.visitor_name
    end,
    app_role     = case
      when excluded.profile_id is not null then excluded.app_role
      else public.site_visits.app_role
    end,
    country_code = case
      when nullif(excluded.country_code, '') is not null then excluded.country_code
      else public.site_visits.country_code
    end,
    country_name = case
      when nullif(excluded.country_code, '') is not null then excluded.country_name
      else public.site_visits.country_name
    end,
    geo_source   = case
      when nullif(excluded.country_code, '') is not null then excluded.geo_source
      else public.site_visits.geo_source
    end,
    page_views   = public.site_visits.page_views + (case when p_increment_view then 1 else 0 end),
    last_seen_at = now();
end;
$$;

grant execute on function public.log_site_visit(
  text, text, text, text, text, text, text, text, text, text, text, text, boolean
) to anon, authenticated;

-- Mapeo inicial de los 5 roles reales del servidor Discord de World of Wanos
insert into public.discord_role_mappings (discord_role_id, discord_role_name, app_role, guild_rank_label, priority)
values
  ('1471631342654718042', 'Admin',    'admin',   'Guild Master / Admin', 100),
  ('1471632110199771240', 'CORONEL',  'coronel', 'Coronel',               80),
  ('1494381832894943262', 'OFICIAL',  'officer', 'Oficial',               60),
  ('1545933041648795710', 'Miembro',  'member',  'Miembro',               30),
  ('1555830448767242241', 'Invitado', 'guest',   'Invitado',              10)
on conflict (discord_role_id) do update set
  discord_role_name = excluded.discord_role_name,
  app_role = excluded.app_role,
  guild_rank_label = excluded.guild_rank_label,
  priority = excluded.priority;
