-- Academia WP · Comunidad
-- Pegá todo este archivo en Supabase > SQL Editor > New query y tocá "Run".

create extension if not exists pgcrypto;

-- Perfiles (sección "Presentate")
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  nombre text not null check (char_length(nombre) between 1 and 60),
  edad int check (edad between 5 and 99),
  prof text check (char_length(prof) <= 80),
  nivel text check (char_length(nivel) <= 40),
  bio text check (char_length(bio) <= 600),
  cont text check (char_length(cont) <= 100),
  created_at timestamptz not null default now()
);

-- Administradores (pueden moderar: borrar tips, respuestas y partidos)
create table if not exists public.admins (
  usuario uuid primary key references auth.users on delete cascade
);
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from public.admins where usuario = auth.uid()) $$;

-- Tips, experiencias y preguntas
create table if not exists public.tips (
  id uuid primary key default gen_random_uuid(),
  autor uuid not null default auth.uid() references public.profiles on delete cascade,
  tipo text not null check (tipo in ('Tip','Experiencia','Pregunta')),
  tit text not null check (char_length(tit) between 1 and 100),
  txt text not null check (char_length(txt) between 1 and 2000),
  created_at timestamptz not null default now()
);
create table if not exists public.tip_likes (
  tip uuid references public.tips on delete cascade,
  usuario uuid default auth.uid() references public.profiles on delete cascade,
  primary key (tip, usuario)
);
create table if not exists public.replies (
  id uuid primary key default gen_random_uuid(),
  tip uuid not null references public.tips on delete cascade,
  autor uuid not null default auth.uid() references public.profiles on delete cascade,
  txt text not null check (char_length(txt) between 1 and 1000),
  created_at timestamptz not null default now()
);

-- Partidos (2 vs 2). a1 es quien carga el resultado.
create table if not exists public.matches (
  id uuid primary key default gen_random_uuid(),
  autor uuid not null default auth.uid() references public.profiles on delete cascade,
  a1 uuid not null references public.profiles on delete cascade,
  a2 uuid not null references public.profiles on delete cascade,
  b1 uuid not null references public.profiles on delete cascade,
  b2 uuid not null references public.profiles on delete cascade,
  fmt text not null check (fmt in ('1','3')),
  sets jsonb not null,
  fecha date not null,
  created_at timestamptz not null default now(),
  check (a1 = autor),
  check (a1 <> a2 and a1 <> b1 and a1 <> b2 and a2 <> b1 and a2 <> b2 and b1 <> b2)
);
-- Confirmación o rechazo de cada rival
create table if not exists public.match_votes (
  partido uuid references public.matches on delete cascade,
  usuario uuid default auth.uid() references public.profiles on delete cascade,
  ok boolean not null,
  created_at timestamptz not null default now(),
  primary key (partido, usuario)
);

-- Seguridad: cada uno escribe solo lo suyo; los usuarios con sesión leen todo.
alter table public.profiles enable row level security;
alter table public.admins enable row level security;
alter table public.tips enable row level security;
alter table public.tip_likes enable row level security;
alter table public.replies enable row level security;
alter table public.matches enable row level security;
alter table public.match_votes enable row level security;

create policy "leer perfiles" on public.profiles for select to authenticated using (true);
create policy "crear mi perfil" on public.profiles for insert to authenticated with check (id = auth.uid());
create policy "editar mi perfil" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy "ver admins" on public.admins for select to authenticated using (true);

create policy "leer tips" on public.tips for select to authenticated using (true);
create policy "crear tip" on public.tips for insert to authenticated with check (autor = auth.uid());
create policy "borrar tip" on public.tips for delete to authenticated using (autor = auth.uid() or public.is_admin());

create policy "leer likes" on public.tip_likes for select to authenticated using (true);
create policy "dar like" on public.tip_likes for insert to authenticated
  with check (usuario = auth.uid() and not exists (select 1 from public.tips t where t.id = tip and t.autor = auth.uid()));
create policy "quitar like" on public.tip_likes for delete to authenticated using (usuario = auth.uid());

create policy "leer respuestas" on public.replies for select to authenticated using (true);
create policy "responder" on public.replies for insert to authenticated with check (autor = auth.uid());
create policy "borrar respuesta" on public.replies for delete to authenticated using (autor = auth.uid() or public.is_admin());

create policy "leer partidos" on public.matches for select to authenticated using (true);
create policy "cargar partido" on public.matches for insert to authenticated with check (autor = auth.uid());
create policy "borrar partido" on public.matches for delete to authenticated using (
  public.is_admin() or (autor = auth.uid() and not (
    (select count(*) from public.match_votes v where v.partido = id and v.ok) = 2)));

create policy "leer votos" on public.match_votes for select to authenticated using (true);
create policy "votar como rival" on public.match_votes for insert to authenticated with check (
  usuario = auth.uid() and exists (select 1 from public.matches m where m.id = partido and auth.uid() in (m.b1, m.b2)));
create policy "moderar votos" on public.match_votes for delete to authenticated using (public.is_admin());

-- Permisos de la API (los proyectos nuevos no los dan solos)
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.profiles, public.tips, public.tip_likes, public.replies, public.matches, public.match_votes to authenticated;
grant select on public.admins to authenticated;
grant execute on function public.is_admin() to authenticated;

-- Actualización en vivo
alter publication supabase_realtime add table public.profiles, public.tips, public.tip_likes, public.replies, public.matches, public.match_votes;
