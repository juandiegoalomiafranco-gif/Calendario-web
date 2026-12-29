-- SIN APLICAR todavía: espera el visto bueno de Juan Diego. Al aplicarla, renombrar el
-- archivo con la versión con la que quede registrada.
--
-- MyLife — leer la memoria desde la app, sin abrir el esquema `memoria`.
--
-- El esquema sigue privado: no se expone en la API, no cambian sus permisos, sus
-- políticas ni sus tablas, y el conector memoria-mcp no se entera. Lo único que se añade
-- son tres funciones de SOLO LECTURA en `public`, que son la única puerta:
--
--  - `security definer`: corren con los permisos de su dueño (postgres), que ya puede
--    leer `memoria`. Por eso no hace falta dar ningún permiso nuevo sobre el esquema.
--  - Comprueban que quien llama sea el DUEÑO. No basta con tener sesión: escribir un
--    código cualquiera en la pantalla de entrada crea una cuenta nueva, y esa cuenta
--    también es `authenticated`. Se usa la lista que ya existe para eso con Google
--    (`google_permitidos`), que la app no puede ni leer ni cambiar.
--  - `search_path` vacío y nombres completos: nadie puede colar otra tabla por delante.
--  - `anon` no puede ejecutarlas.
--
-- Para quitarlo todo:
--   drop function public.memoria_grafo(), public.memoria_nota(uuid), public.memoria_buscar(text);

-- El mapa: títulos, etiquetas y enlaces. Sin el contenido, que se pide nota a nota.
-- Devuelve un solo jsonb porque la API corta las listas en 1000 filas.
create or replace function public.memoria_grafo()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.google_permitidos p where p.user_id = (select auth.uid())
  ) then
    raise exception 'no_permitido' using errcode = '42501';
  end if;

  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', d.id,
      'titulo', d.titulo,
      'area', d.area,
      'tipo', d.tipo,
      'estado', d.estado,
      'ruta', d.ruta,
      'etiquetas', d.etiquetas,
      'enlaces', d.enlaces,
      'actualizado_en', d.actualizado_en
    ) order by d.titulo)
    from memoria.documentos d
    where d.borrado_en is null
  ), '[]'::jsonb);
end $$;

-- El texto de una nota, solo cuando se abre.
create or replace function public.memoria_nota(p_id uuid)
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.google_permitidos p where p.user_id = (select auth.uid())
  ) then
    raise exception 'no_permitido' using errcode = '42501';
  end if;

  return (
    select d.contenido from memoria.documentos d
    where d.id = p_id and d.borrado_en is null
  );
end $$;

-- Buscar dentro del texto, sin distinguir tildes ni mayúsculas. Devuelve solo los ids:
-- los títulos ya los tiene la app.
create or replace function public.memoria_buscar(p_texto text)
returns uuid[]
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_texto text := translate(lower(btrim(p_texto)), 'áéíóúüñ', 'aeiouun');
begin
  if not exists (
    select 1 from public.google_permitidos p where p.user_id = (select auth.uid())
  ) then
    raise exception 'no_permitido' using errcode = '42501';
  end if;

  if v_texto is null or length(v_texto) < 3 then
    return '{}';
  end if;

  return coalesce((
    select array_agg(d.id) from memoria.documentos d
    where d.borrado_en is null
      and strpos(translate(lower(d.contenido), 'áéíóúüñ', 'aeiouun'), v_texto) > 0
  ), '{}');
end $$;

revoke all on function public.memoria_grafo() from public, anon;
revoke all on function public.memoria_nota(uuid) from public, anon;
revoke all on function public.memoria_buscar(text) from public, anon;
grant execute on function public.memoria_grafo() to authenticated;
grant execute on function public.memoria_nota(uuid) to authenticated;
grant execute on function public.memoria_buscar(text) to authenticated;
