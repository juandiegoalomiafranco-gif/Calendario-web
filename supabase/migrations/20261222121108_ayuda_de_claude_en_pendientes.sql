-- MyLife: ayuda de Claude en los pendientes.
-- La app escribe el pedido; una tarea programada de Claude lo resuelve y deja la respuesta.

alter table public.tasks
  -- Nulo = no se le pidió ayuda. Vacío = se le pidió sin explicación.
  add column if not exists claude_pedido text,
  add column if not exists claude_pedido_en timestamptz,
  add column if not exists claude_estado text
    check (claude_estado in ('en_cola', 'trabajando', 'listo', 'necesita_dato')),
  add column if not exists claude_respuesta text,
  add column if not exists claude_actualizado_en timestamptz;

/**
 * La app sube la fila entera en cada cambio, así que un dispositivo atrasado podría
 * borrar un pedido o una respuesta con solo marcar el pendiente como hecho. Por eso el
 * estado y la respuesta no se aceptan de la app, y un pedido solo cuenta si es más nuevo.
 * Va sin security definer: necesita ver el rol real en current_user.
 */
create or replace function public.tasks_encolar_claude()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user not in ('authenticated', 'anon') then
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.claude_estado := case when new.claude_pedido is not null then 'en_cola' end;
    new.claude_respuesta := null;
    new.claude_actualizado_en := null;
    return new;
  end if;

  new.claude_estado := old.claude_estado;
  new.claude_respuesta := old.claude_respuesta;
  new.claude_actualizado_en := old.claude_actualizado_en;

  if new.claude_pedido_en is null or new.claude_pedido_en <= old.claude_pedido_en then
    new.claude_pedido := old.claude_pedido;
    new.claude_pedido_en := old.claude_pedido_en;
  else
    new.claude_estado := case when new.claude_pedido is not null then 'en_cola' end;
  end if;
  return new;
end $$;

drop trigger if exists tasks_encolar_claude on public.tasks;
create trigger tasks_encolar_claude
  before insert or update on public.tasks
  for each row execute function public.tasks_encolar_claude();

/**
 * Reserva los pedidos en cola del dueño. Los que llevan 50 minutos «trabajando» son de
 * una corrida que se cayó, y se retoman.
 */
create or replace function public.claude_tomar_pendientes(p_limite int default 5)
returns table (
  id uuid, pedido_en timestamptz, titulo text, detalle text, pedido text,
  respuesta_anterior text, ambito text, area text, materia text, tipo text,
  urgencia text, fecha date
)
language sql
set search_path = ''
as $$
  update public.tasks t
  set claude_estado = 'trabajando', claude_actualizado_en = now()
  where t.id in (
    select c.id
    from public.tasks c
    join public.google_permitidos p on p.user_id = c.user_id
    where c.deleted_at is null
      and not c.done
      and c.claude_pedido is not null
      and (c.claude_estado = 'en_cola'
        or (c.claude_estado = 'trabajando'
          and c.claude_actualizado_en < now() - interval '50 minutes'))
    order by c.due_date nulls last, c.claude_pedido_en
    limit p_limite
    for update of c skip locked
  )
  returning t.id, t.claude_pedido_en, t.title, t.notes, t.claude_pedido,
    t.claude_respuesta, t.scope, t.area, t.class_code, t.kind, t.urgency, t.due_date;
$$;

/** Guarda la respuesta. Devuelve false si el pedido cambió mientras tanto. */
create or replace function public.claude_responder(
  p_id uuid, p_pedido_en timestamptz, p_estado text, p_respuesta text
)
returns boolean
language plpgsql
set search_path = ''
as $$
begin
  if p_estado not in ('listo', 'necesita_dato') or coalesce(trim(p_respuesta), '') = '' then
    raise exception 'claude_responder: estado o respuesta no válidos';
  end if;
  update public.tasks
  set claude_estado = p_estado, claude_respuesta = p_respuesta, claude_actualizado_en = now()
  where id = p_id and claude_pedido_en = p_pedido_en and claude_estado = 'trabajando';
  return found;
end $$;

revoke all on function public.tasks_encolar_claude() from public, anon, authenticated;
revoke all on function public.claude_tomar_pendientes(int) from public, anon, authenticated;
revoke all on function public.claude_responder(uuid, timestamptz, text, text)
  from public, anon, authenticated;
