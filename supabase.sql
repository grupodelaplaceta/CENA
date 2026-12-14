-- Cena de Navidad en el Francolí. Pega esto entero en Supabase, SQL Editor, y ejecútalo una vez.
-- Las tablas no se pueden leer ni escribir directamente con la clave pública: todo pasa por las funciones de abajo,
-- que exigen la contraseña. Teléfono, alergias y vídeo no salen nunca por la lista pública.

create table if not exists public.cena_inscripciones (
  id uuid primary key,
  name text not null check (char_length(name) between 1 and 40),
  phone text not null check (char_length(phone) between 9 and 20),
  kind text not null default 'placeta' check (kind in ('placeta','invitado')),
  invited_by text not null default '' check (char_length(invited_by) <= 40),
  days text[] not null check (cardinality(days) >= 1 and days <@ array['sab','dom','lun','mar']),
  guests text not null default '0' check (guests in ('0','1','2','3','4','?')),
  cam text not null default 'si' check (cam in ('si','igual','no')),
  gcam text not null default '' check (gcam in ('','no-se','si','algunos')),
  alg text not null default '' check (char_length(alg) <= 300),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.cena_config (
  clave text primary key,
  valor text not null
);

alter table public.cena_inscripciones enable row level security;
alter table public.cena_config enable row level security;
revoke all on public.cena_inscripciones from anon, authenticated;
revoke all on public.cena_config from anon, authenticated;

-- Contraseña (se guarda su hash, sin distinguir mayúsculas). Para cambiarla, vuelve a ejecutar este insert con otra.
insert into public.cena_config (clave, valor)
values ('password_hash', encode(sha256(convert_to(upper('NOSPILLEBAILANDO'), 'UTF8')), 'hex'))
on conflict (clave) do update set valor = excluded.valor;

create or replace function public.cena_ok(p_pass text)
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.cena_config
    where clave = 'password_hash'
      and valor = encode(sha256(convert_to(upper(btrim(coalesce(p_pass, ''))), 'UTF8')), 'hex')
  );
$$;

create or replace function public.cena_acceso(p_pass text)
returns boolean
language sql stable security definer set search_path = public as $$
  select public.cena_ok(p_pass);
$$;

-- Lista pública: sin teléfono, alergias ni vídeo, y sin el id (que es la llave para editar).
create or replace function public.cena_list(p_pass text)
returns table (name text, kind text, invited_by text, days text[], guests text)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.cena_ok(p_pass) then raise exception 'no_autorizado' using errcode = '28000'; end if;
  return query
    select i.name, i.kind, i.invited_by, i.days, i.guests
    from public.cena_inscripciones i
    order by i.created_at;
end $$;

-- Tu propia inscripción, con tu id.
create or replace function public.cena_get(p_pass text, p_id uuid)
returns table (name text, phone text, kind text, invited_by text, days text[], guests text, cam text, gcam text, alg text)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.cena_ok(p_pass) then raise exception 'no_autorizado' using errcode = '28000'; end if;
  return query
    select i.name, i.phone, i.kind, i.invited_by, i.days, i.guests, i.cam, i.gcam, i.alg
    from public.cena_inscripciones i
    where i.id = p_id;
end $$;

create or replace function public.cena_save(
  p_pass text, p_id uuid, p_name text, p_phone text, p_kind text, p_by text,
  p_days text[], p_guests text, p_cam text, p_gcam text, p_alg text
) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_kind text := case when p_kind = 'invitado' then 'invitado' else 'placeta' end;
  v_by text := case when p_kind = 'invitado' then left(btrim(coalesce(p_by, '')), 40) else '' end;
  v_guests text := case when p_guests in ('0','1','2','3','4','?') then p_guests else '0' end;
begin
  if not public.cena_ok(p_pass) then raise exception 'no_autorizado' using errcode = '28000'; end if;
  if p_id is null then raise exception 'falta_id'; end if;
  if char_length(btrim(coalesce(p_name, ''))) = 0 then raise exception 'falta_nombre'; end if;
  if v_kind = 'invitado' and v_by = '' then raise exception 'falta_quien_invita'; end if;
  if not exists (select 1 from public.cena_inscripciones where id = p_id)
     and (select count(*) from public.cena_inscripciones) >= 300 then
    raise exception 'lista_completa';
  end if;

  insert into public.cena_inscripciones as t
    (id, name, phone, kind, invited_by, days, guests, cam, gcam, alg)
  values (
    p_id, left(btrim(p_name), 40), left(btrim(coalesce(p_phone, '')), 20), v_kind, v_by, p_days, v_guests,
    case when p_cam in ('si','igual','no') then p_cam else 'si' end,
    case when v_guests = '0' then '' when p_gcam in ('no-se','si','algunos') then p_gcam else 'no-se' end,
    left(btrim(coalesce(p_alg, '')), 300)
  )
  on conflict (id) do update set
    name = excluded.name, phone = excluded.phone, kind = excluded.kind, invited_by = excluded.invited_by,
    days = excluded.days, guests = excluded.guests, cam = excluded.cam, gcam = excluded.gcam, alg = excluded.alg,
    updated_at = now();
end $$;

create or replace function public.cena_delete(p_pass text, p_id uuid)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.cena_ok(p_pass) then raise exception 'no_autorizado' using errcode = '28000'; end if;
  delete from public.cena_inscripciones where id = p_id;
end $$;

-- Solo estas funciones son llamables con la clave pública.
revoke all on function public.cena_ok(text) from public, anon, authenticated;
revoke all on function public.cena_acceso(text) from public;
revoke all on function public.cena_list(text) from public;
revoke all on function public.cena_get(text, uuid) from public;
revoke all on function public.cena_save(text, uuid, text, text, text, text, text[], text, text, text, text) from public;
revoke all on function public.cena_delete(text, uuid) from public;
grant execute on function public.cena_acceso(text) to anon, authenticated;
grant execute on function public.cena_list(text) to anon, authenticated;
grant execute on function public.cena_get(text, uuid) to anon, authenticated;
grant execute on function public.cena_save(text, uuid, text, text, text, text, text[], text, text, text, text) to anon, authenticated;
grant execute on function public.cena_delete(text, uuid) to anon, authenticated;
