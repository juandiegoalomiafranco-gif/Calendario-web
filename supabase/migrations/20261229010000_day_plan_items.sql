-- SIN APLICAR todavía: espera el visto bueno de Juan Diego. Al aplicarla, renombrar el
-- archivo con la versión con la que quede registrada.
--
-- MyLife — Mi día: lo que Juan Diego decide hacer en un día concreto, con hora o sin
-- ella. Las clases y los eventos NO se copian aquí: salen de sus propias tablas y la
-- pantalla los junta.

create table if not exists public.day_plan_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  date date not null,
  title text not null,
  -- "15:30". Nula = «sin hora»: es para ese día, en cualquier momento.
  start_time text check (start_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  duration_min integer not null default 30 check (duration_min between 5 and 960),
  done boolean not null default false,
  -- El pendiente del que salió, si salió de uno. Sin clave foránea a propósito, como en
  -- debts: cada colección sube por separado y el pendiente podría llegar después.
  task_id uuid,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index if not exists day_plan_items_user_updated_idx
  on public.day_plan_items (user_id, updated_at);

alter table public.day_plan_items enable row level security;

drop policy if exists day_plan_items_own on public.day_plan_items;
create policy day_plan_items_own on public.day_plan_items
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

revoke all on public.day_plan_items from anon;
grant select, insert, update, delete on public.day_plan_items to authenticated;

-- Un solo reloj para resolver conflictos, igual que en las demás colecciones.
drop trigger if exists day_plan_items_touch_updated_at on public.day_plan_items;
create trigger day_plan_items_touch_updated_at before insert or update on public.day_plan_items
  for each row execute function public.touch_updated_at();

-- Para que el celular y el computador vean los cambios del otro sin recargar.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'day_plan_items'
  ) then
    alter publication supabase_realtime add table public.day_plan_items;
  end if;
end $$;
