-- =====================================================================
-- Nestout — esquema de base de datos (Supabase / Postgres)
-- Todas las tablas tienen Row Level Security (RLS).
-- =====================================================================

-- ---------- Utilidades ----------
create or replace function public.es_correo_personal(p_email text)
returns boolean language sql immutable set search_path = public as $$
  select lower(split_part(coalesce(p_email, ''), '@', 2)) = any (array[
    'gmail.com','googlemail.com','hotmail.com','hotmail.es','hotmail.com.mx','outlook.com','outlook.es',
    'live.com','live.com.mx','msn.com','yahoo.com','yahoo.com.mx','yahoo.es','icloud.com','me.com',
    'aol.com','protonmail.com','proton.me','gmx.com','mail.com','prodigy.net.mx'
  ]);
$$;

create or replace function public.siguiente_vencimiento()
returns date language sql stable set search_path = public as $$
  select case when extract(month from current_date) < 7
    then make_date(extract(year from current_date)::int, 7, 31)
    else make_date(extract(year from current_date)::int + 1, 1, 31) end;
$$;

-- ---------- Perfiles ----------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nombre text not null check (char_length(nombre) between 2 and 80),
  alias text check (alias is null or char_length(alias) <= 30),
  dob date not null check (dob > '1940-01-01'),
  nivel text not null check (nivel in ('prepa','uni','egresado')),
  escuela text not null check (char_length(escuela) between 2 and 80),
  matricula text not null check (char_length(matricula) between 1 and 20),
  metodo text not null check (metodo in ('correo','credencial')),
  estado text not null default 'pendiente' check (estado in ('pendiente','verificado','rechazado')),
  vence date,
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin from public.profiles where id = auth.uid()), false);
$$;

create or replace function public.is_verified(p_uid uuid default auth.uid())
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles
    where id = p_uid and estado = 'verificado' and (vence is null or vence >= current_date));
$$;

create or replace function public.is_adult(p_uid uuid default auth.uid())
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles
    where id = p_uid and estado = 'verificado' and (vence is null or vence >= current_date)
      and dob <= (current_date - interval '18 years'));
$$;

-- Protege campos sensibles: nadie se verifica ni se hace admin a sí mismo.
create or replace function public.profiles_proteger()
returns trigger language plpgsql security definer set search_path = public, auth as $$
declare
  v_email text;
  v_privilegiado boolean := auth.uid() is null
    or coalesce(current_setting('nestout.sistema', true), '') = 'on'
    or public.is_admin();
begin
  if tg_op = 'INSERT' then
    if auth.uid() is not null then
      new.is_admin := false;
      select email into v_email from auth.users where id = new.id;
      if new.metodo = 'correo' and v_email is not null and not public.es_correo_personal(v_email) then
        new.estado := 'verificado';
        new.vence := public.siguiente_vencimiento();
      else
        new.metodo := 'credencial';
        new.estado := 'pendiente';
        new.vence := null;
      end if;
    end if;
  elsif tg_op = 'UPDATE' then
    new.id := old.id;
    if not v_privilegiado then
      new.is_admin := old.is_admin;
      new.estado := old.estado;
      new.vence := old.vence;
      new.dob := old.dob;
      new.metodo := old.metodo;
    elsif new.estado = 'verificado' and old.estado <> 'verificado' and new.vence is null then
      new.vence := public.siguiente_vencimiento();
    end if;
  end if;
  return new;
end $$;

create trigger profiles_proteger before insert or update on public.profiles
  for each row execute function public.profiles_proteger();

create policy "perfil: ver el propio o admin" on public.profiles for select
  using (id = auth.uid() or public.is_admin());
create policy "perfil: crear el propio" on public.profiles for insert
  with check (id = auth.uid());
create policy "perfil: editar el propio o admin" on public.profiles for update
  using (id = auth.uid() or public.is_admin()) with check (id = auth.uid() or public.is_admin());

-- Vista pública: solo nombre visible y escuela de estudiantes verificados.
create view public.perfiles_publicos with (security_invoker = false) as
  select id,
    coalesce(nullif(trim(alias), ''),
      split_part(trim(nombre), ' ', 1) ||
      case when split_part(trim(nombre), ' ', 2) <> '' then ' ' || left(split_part(trim(nombre), ' ', 2), 1) || '.' else '' end
    ) as nombre_publico,
    escuela, nivel
  from public.profiles
  where estado = 'verificado';
grant select on public.perfiles_publicos to anon, authenticated;

-- Renovar (correo institucional) y reenviar verificación (si fue rechazada).
create or replace function public.renovar_verificacion()
returns void language plpgsql security definer set search_path = public, auth as $$
declare v_email text;
begin
  select email into v_email from auth.users where id = auth.uid();
  perform set_config('nestout.sistema', 'on', true);
  update public.profiles set vence = public.siguiente_vencimiento()
    where id = auth.uid() and metodo = 'correo' and estado = 'verificado'
      and not public.es_correo_personal(v_email);
end $$;

create or replace function public.reenviar_verificacion()
returns void language plpgsql security definer set search_path = public as $$
begin
  perform set_config('nestout.sistema', 'on', true);
  update public.profiles set estado = 'pendiente', metodo = 'credencial'
    where id = auth.uid() and estado = 'rechazado';
end $$;

create or replace function public.borrar_mi_cuenta()
returns void language plpgsql security definer set search_path = public, auth as $$
begin
  if auth.uid() is null then raise exception 'Sin sesión'; end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke execute on function public.borrar_mi_cuenta() from anon, public;
revoke execute on function public.renovar_verificacion() from anon, public;
revoke execute on function public.reenviar_verificacion() from anon, public;
grant execute on function public.borrar_mi_cuenta() to authenticated;
grant execute on function public.renovar_verificacion() to authenticated;
grant execute on function public.reenviar_verificacion() to authenticated;

-- ---------- Cuartos ----------
create table public.cuartos (
  id uuid primary key default gen_random_uuid(),
  titulo text not null check (char_length(titulo) between 3 and 100),
  zona text not null,
  escuela text not null,
  minutos int check (minutos between 0 and 300),
  precio int not null check (precio between 0 and 100000),
  tipo text not null check (tipo in ('privado','compartido','depa')),
  amueblado boolean not null default false,
  sin_aval boolean not null default false,
  servicios text[] not null default '{}',
  verificado boolean not null default false,
  reglas text,
  hue int not null default 225,
  ejemplo boolean not null default false,
  activo boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.cuartos enable row level security;
create policy "cuartos: todos ven los activos" on public.cuartos for select using (activo or public.is_admin());
create policy "cuartos: admin crea" on public.cuartos for insert with check (public.is_admin());
create policy "cuartos: admin edita" on public.cuartos for update using (public.is_admin());
create policy "cuartos: admin borra" on public.cuartos for delete using (public.is_admin());

-- Contacto del arrendador: solo estudiantes verificados mayores de 18.
create table public.cuartos_contacto (
  cuarto_id uuid primary key references public.cuartos(id) on delete cascade,
  contacto text not null check (char_length(contacto) <= 120)
);
alter table public.cuartos_contacto enable row level security;
create policy "contacto: adultos verificados" on public.cuartos_contacto for select using (public.is_adult() or public.is_admin());
create policy "contacto: admin crea" on public.cuartos_contacto for insert with check (public.is_admin());
create policy "contacto: admin edita" on public.cuartos_contacto for update using (public.is_admin());
create policy "contacto: admin borra" on public.cuartos_contacto for delete using (public.is_admin());

create table public.resenas (
  id uuid primary key default gen_random_uuid(),
  cuarto_id uuid not null references public.cuartos(id) on delete cascade,
  autor_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  estrellas int not null check (estrellas between 1 and 5),
  texto text not null check (char_length(texto) between 3 and 600),
  created_at timestamptz not null default now(),
  unique (cuarto_id, autor_id)
);
alter table public.resenas enable row level security;
create policy "resenas: todos ven" on public.resenas for select using (true);
create policy "resenas: verificados escriben" on public.resenas for insert with check (autor_id = auth.uid() and public.is_verified());
create policy "resenas: autor o admin borra" on public.resenas for delete using (autor_id = auth.uid() or public.is_admin());

-- ---------- Roomies (solo mayores de 18) ----------
create table public.roomies (
  user_id uuid primary key default auth.uid() references public.profiles(id) on delete cascade,
  presupuesto int not null check (presupuesto between 300 and 100000),
  horario text not null check (horario in ('mañana','tarde','noche')),
  limpieza int not null check (limpieza between 1 and 3),
  fiestas int not null check (fiestas between 0 and 2),
  mascotas text not null check (mascotas in ('tengo','me gustan','no')),
  fuma boolean not null default false,
  busca text check (char_length(busca) <= 80),
  bio text check (char_length(bio) <= 300),
  visible boolean not null default true,
  updated_at timestamptz not null default now()
);
alter table public.roomies enable row level security;
create policy "roomies: ver el propio" on public.roomies for select using (user_id = auth.uid());
create policy "roomies: adulto crea el propio" on public.roomies for insert with check (user_id = auth.uid() and public.is_adult());
create policy "roomies: adulto edita el propio" on public.roomies for update using (user_id = auth.uid()) with check (user_id = auth.uid() and public.is_adult());
create policy "roomies: borrar el propio" on public.roomies for delete using (user_id = auth.uid());

create or replace function public.roomies_lista()
returns table (user_id uuid, nombre text, edad int, escuela text, presupuesto int, horario text, limpieza int,
               fiestas int, mascotas text, fuma boolean, busca text, bio text)
language sql stable security definer set search_path = public as $$
  select r.user_id, pp.nombre_publico, extract(year from age(p.dob))::int, p.escuela, r.presupuesto, r.horario,
         r.limpieza, r.fiestas, r.mascotas, r.fuma, r.busca, r.bio
  from public.roomies r
  join public.profiles p on p.id = r.user_id
  join public.perfiles_publicos pp on pp.id = r.user_id
  where public.is_adult() and public.is_adult(r.user_id) and r.visible and r.user_id <> auth.uid();
$$;

-- ---------- Muebles ----------
create table public.muebles (
  id uuid primary key default gen_random_uuid(),
  vendedor_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  titulo text not null check (char_length(titulo) between 3 and 80),
  precio int not null check (precio between 0 and 100000),
  categoria text not null check (categoria in ('Recámara','Estudio','Cocina','Sala','Otros')),
  estado text not null check (estado in ('Nuevo','Como nuevo','Buen estado','Con detalles')),
  activo boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.muebles enable row level security;
create policy "muebles: todos ven activos" on public.muebles for select using (activo or vendedor_id = auth.uid() or public.is_admin());
create policy "muebles: adultos publican" on public.muebles for insert with check (vendedor_id = auth.uid() and public.is_adult());
create policy "muebles: dueño o admin edita" on public.muebles for update using (vendedor_id = auth.uid() or public.is_admin());
create policy "muebles: dueño o admin borra" on public.muebles for delete using (vendedor_id = auth.uid() or public.is_admin());

-- ---------- Comunidad ----------
create table public.posts (
  id uuid primary key default gen_random_uuid(),
  autor_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  tag text not null check (tag in ('Presupuesto','Roomies','Muebles','Caseros','Admisión','Becas','Zonas')),
  titulo text not null check (char_length(titulo) between 3 and 120),
  texto text not null check (char_length(texto) between 3 and 2000),
  oculto boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.posts enable row level security;
create policy "posts: ver visibles" on public.posts for select using (not oculto or autor_id = auth.uid() or public.is_admin());
create policy "posts: verificados publican" on public.posts for insert with check (autor_id = auth.uid() and public.is_verified());
create policy "posts: admin modera" on public.posts for update using (public.is_admin());
create policy "posts: autor o admin borra" on public.posts for delete using (autor_id = auth.uid() or public.is_admin());

create table public.comentarios (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  autor_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  texto text not null check (char_length(texto) between 1 and 400),
  oculto boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.comentarios enable row level security;
create policy "comentarios: ver visibles" on public.comentarios for select using (not oculto or autor_id = auth.uid() or public.is_admin());
create policy "comentarios: verificados comentan" on public.comentarios for insert with check (autor_id = auth.uid() and public.is_verified());
create policy "comentarios: admin modera" on public.comentarios for update using (public.is_admin());
create policy "comentarios: autor o admin borra" on public.comentarios for delete using (autor_id = auth.uid() or public.is_admin());

create table public.likes (
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  primary key (post_id, user_id)
);
alter table public.likes enable row level security;
create policy "likes: ver los propios" on public.likes for select using (user_id = auth.uid());
create policy "likes: verificados dan like" on public.likes for insert with check (user_id = auth.uid() and public.is_verified());
create policy "likes: quitar el propio" on public.likes for delete using (user_id = auth.uid());

create or replace function public.posts_feed(p_tag text default null, p_limit int default 50)
returns table (id uuid, autor_id uuid, autor text, escuela text, tag text, titulo text, texto text,
               created_at timestamptz, likes bigint, me_gusta boolean, comentarios bigint, oculto boolean)
language sql stable security definer set search_path = public as $$
  select p.id, p.autor_id, coalesce(pp.nombre_publico, 'Estudiante'), coalesce(pp.escuela, ''), p.tag, p.titulo, p.texto,
         p.created_at,
         (select count(*) from public.likes l where l.post_id = p.id),
         exists (select 1 from public.likes l where l.post_id = p.id and l.user_id = auth.uid()),
         (select count(*) from public.comentarios c where c.post_id = p.id and not c.oculto),
         p.oculto
  from public.posts p
  left join public.perfiles_publicos pp on pp.id = p.autor_id
  where (not p.oculto or public.is_admin()) and (p_tag is null or p.tag = p_tag)
  order by p.created_at desc
  limit least(greatest(p_limit, 1), 100);
$$;

-- ---------- Mensajes (solo entre mayores de 18 verificados) ----------
create table public.conversaciones (
  id uuid primary key default gen_random_uuid(),
  a uuid not null references public.profiles(id) on delete cascade,
  b uuid not null references public.profiles(id) on delete cascade,
  contexto text not null default '' check (char_length(contexto) <= 120),
  created_at timestamptz not null default now(),
  check (a <> b)
);
alter table public.conversaciones enable row level security;
create policy "conversaciones: participantes ven" on public.conversaciones for select using (auth.uid() in (a, b));

create table public.mensajes (
  id bigint generated always as identity primary key,
  conversacion_id uuid not null references public.conversaciones(id) on delete cascade,
  autor_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  texto text not null check (char_length(texto) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index mensajes_conv_idx on public.mensajes (conversacion_id, created_at);
alter table public.mensajes enable row level security;
create policy "mensajes: participantes ven" on public.mensajes for select using (
  exists (select 1 from public.conversaciones c where c.id = conversacion_id and auth.uid() in (c.a, c.b)));
create policy "mensajes: participantes adultos escriben" on public.mensajes for insert with check (
  autor_id = auth.uid() and public.is_adult()
  and exists (select 1 from public.conversaciones c where c.id = conversacion_id and auth.uid() in (c.a, c.b)
              and public.is_adult(case when c.a = auth.uid() then c.b else c.a end)));

create or replace function public.iniciar_conversacion(p_otro uuid, p_contexto text)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_ctx text := left(coalesce(p_contexto, ''), 120);
begin
  if auth.uid() is null or p_otro = auth.uid() or not public.is_adult() or not public.is_adult(p_otro) then
    raise exception 'Mensajes no disponibles para esta cuenta' using errcode = '42501';
  end if;
  select id into v_id from public.conversaciones
    where ((a = auth.uid() and b = p_otro) or (a = p_otro and b = auth.uid())) and contexto = v_ctx;
  if v_id is null then
    insert into public.conversaciones (a, b, contexto) values (auth.uid(), p_otro, v_ctx) returning id into v_id;
  end if;
  return v_id;
end $$;
revoke execute on function public.iniciar_conversacion(uuid, text) from anon, public;
grant execute on function public.iniciar_conversacion(uuid, text) to authenticated;

create or replace function public.mis_conversaciones()
returns table (id uuid, otro uuid, otro_nombre text, contexto text, ultimo text, actualizado timestamptz)
language sql stable security definer set search_path = public as $$
  select c.id,
         case when c.a = auth.uid() then c.b else c.a end,
         coalesce(pp.nombre_publico, 'Estudiante'),
         c.contexto,
         (select m.texto from public.mensajes m where m.conversacion_id = c.id order by m.created_at desc limit 1),
         coalesce((select max(m.created_at) from public.mensajes m where m.conversacion_id = c.id), c.created_at)
  from public.conversaciones c
  left join public.perfiles_publicos pp on pp.id = case when c.a = auth.uid() then c.b else c.a end
  where auth.uid() in (c.a, c.b)
  order by 6 desc;
$$;

-- ---------- Reportes y aliados ----------
create table public.reportes (
  id uuid primary key default gen_random_uuid(),
  autor_id uuid default auth.uid() references public.profiles(id) on delete set null,
  tipo text not null check (tipo in ('post','comentario','cuarto','mueble','mensaje','perfil')),
  ref text not null check (char_length(ref) <= 80),
  motivo text check (char_length(motivo) <= 300),
  resuelto boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.reportes enable row level security;
create policy "reportes: usuarios con sesión reportan" on public.reportes for insert to authenticated with check (autor_id = auth.uid());
create policy "reportes: admin ve" on public.reportes for select using (public.is_admin());
create policy "reportes: admin resuelve" on public.reportes for update using (public.is_admin());

create table public.aliados (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (char_length(nombre) between 2 and 80),
  tipo text not null check (char_length(tipo) <= 40),
  contacto text not null check (char_length(contacto) between 3 and 80),
  zona text check (char_length(zona) <= 60),
  created_at timestamptz not null default now()
);
alter table public.aliados enable row level security;
create policy "aliados: cualquiera envía" on public.aliados for insert to anon, authenticated with check (true);
create policy "aliados: admin ve" on public.aliados for select using (public.is_admin());
create policy "aliados: admin borra" on public.aliados for delete using (public.is_admin());

-- ---------- Almacenamiento privado de credenciales ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('credenciales', 'credenciales', false, 5242880,
        array['image/jpeg','image/png','image/webp','image/heic','image/heif'])
on conflict (id) do nothing;

create policy "credenciales: subir a tu carpeta" on storage.objects for insert to authenticated
  with check (bucket_id = 'credenciales' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "credenciales: reemplazar las tuyas" on storage.objects for update to authenticated
  using (bucket_id = 'credenciales' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "credenciales: ver las tuyas o admin" on storage.objects for select to authenticated
  using (bucket_id = 'credenciales' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));
create policy "credenciales: borrar las tuyas o admin" on storage.objects for delete to authenticated
  using (bucket_id = 'credenciales' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));
