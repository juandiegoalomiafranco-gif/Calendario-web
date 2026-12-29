# Ayuda de Claude en los pendientes

**Para qué:** al crear un pendiente, Juan Diego marca si Claude le puede ayudar y le
explica qué hay que hacer. Claude lo estudia solo, con todo su contexto, y deja el
trabajo adelantado dentro del pendiente.

## Decisiones aprobadas

- **Tu Claude con tus conexiones** (elegida): una tarea programada de su cuenta de
  Claude lee la cola en Supabase, busca en Gmail, Drive, Notion, Calendar y Airtable, y escribe la
  respuesta. Usa su plan; tarda hasta una hora, de 6:00 a 21:30.
- **Claude dentro de MyLife** (descartada): una Edge Function con la API responde al
  momento, pero solo ve lo que hay en la app y se paga aparte.
- Los pendientes ya creados se abren al tocarlos, se editan y también se le pueden pasar.
- Claude solo prepara: no envía, no borra, no cambia archivos, no marca nada como hecho.
- En lo que se califica da guía, esquema y correcciones, no el trabajo final.
- Solo se atiende la cuenta del dueño (`google_permitidos`).

## Cómo

- `tasks` gana `claude_pedido` y `claude_pedido_en` (los escribe la app) y
  `claude_estado`, `claude_respuesta` y `claude_actualizado_en` (solo el servidor).
- Estados: `en_cola` → `trabajando` → `listo` o `necesita_dato`.
- Un trigger pone en cola cuando llega un pedido más nuevo, y descarta los más viejos: así
  un dispositivo atrasado no borra un pedido ni una respuesta.
- `claude_tomar_pendientes()` reserva la cola y `claude_responder()` guarda, solo si el
  pedido no cambió mientras tanto. La app no puede llamar a ninguna de las dos.
- La respuesta es HTML con las etiquetas de `sanitizeHtml`; se muestra saneada.

## Qué comprobar

1. Repetir el mismo texto («Pedir otra versión») vuelve a poner en cola.
2. Marcar como hecho desde un dispositivo atrasado no pierde la respuesta.
3. Cambiar el pedido mientras Claude trabaja descarta la respuesta vieja.
4. Una corrida que se cae a medias se retoma en la siguiente.
5. HTML peligroso en la respuesta no se ejecuta.
