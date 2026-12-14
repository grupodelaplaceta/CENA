# Cena de Navidad en el Francolí

Sitio estático para Vercel con Supabase como base de datos. No usa nada de Claude.

- `/` landing con formulario, botón de compartir invitación y vista previa para WhatsApp
- `/compatibilidad` estadística de días, día más óptimo, dinero y quiénes vienen

## Puesta en marcha

1. **Supabase**: abre el SQL Editor del proyecto, pega `supabase.sql` entero y ejecútalo una vez.
   Crea las tablas, la contraseña y las funciones. La clave pública no puede leer ni escribir las tablas directamente, solo llamar a esas funciones.
2. **Vercel**: sube esta carpeta a un repositorio e impórtala como proyecto. Ya trae `vercel.json` (build `node build.js`, salida `dist`).
3. **Variables de entorno en Vercel** (opcional, `config.js` ya trae las mismas por defecto):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - `SITE_URL` solo si quieres otra dirección que la que da Vercel para la imagen de WhatsApp.
4. Despliega. Para ver el resultado en local: `node build.js` y sirve la carpeta `dist`.

## Dónde ver los datos

En Supabase, Table Editor, tabla `cena_inscripciones`: nombre, teléfono, quién invita, días, invitados y alergias. Las columnas `cam` y `gcam` ya no se usan.
Teléfono y alergias no salen nunca por la lista pública.

## Contraseña

`NOSPILLEBAILANDO` (da igual mayúsculas o minúsculas). Se pide al entrar y las funciones de Supabase también la exigen.
Para cambiarla, vuelve a ejecutar el `insert ... on conflict` de `supabase.sql` con otra, y cámbiala en `index.html` (botón de compartir y etiquetas de WhatsApp) y en `og.png`.
Como aparece en el mensaje de WhatsApp y en la vista previa, la tiene quien reciba el enlace.

## Compartir

El botón "Compartir invitación" abre el menú de compartir del móvil o, si no existe, WhatsApp Web. El mensaje es:
"Estás invitado a la cena de Navidad del grupo de la placeta. Entra con el código NOSPILLEBAILANDO" y el enlace.
La imagen de la vista previa es `og.png` (1200x630). WhatsApp guarda las vistas previas en caché: si cambias la imagen y no se actualiza, prueba con otro enlace con un parámetro, por ejemplo `/?v=2`.

## Cómo se identifica cada persona

No hay cuentas. El navegador genera un id aleatorio (`localStorage`, clave `cena_id`) que es la llave de su inscripción.
Quien abra la página desde el mismo navegador puede editarla o borrarla. Desde otro dispositivo se crearía una inscripción nueva.

## Vídeo de fondo

`fondo.js` pone dos vídeos de YouTube de fondo, uno tras otro y en bucle: `-UFxsloxapc` desde el segundo 20 e `iUmWdUgtVes` del segundo 15 al 1:15.
Van sin controles, sin poder tocarlos ni pausarlos, y tapados con una capa oscura. Empiezan sin sonido (los navegadores no permiten otra cosa) y el botón de abajo a la derecha lo activa.
Si un vídeo no permite incrustarse, se salta al siguiente; si ninguno, queda el fondo morado. Con "reducir movimiento" en el sistema no se cargan.
La lista de vídeos y sus tiempos están al principio de `fondo.js`.

## Precios

Están en `cena.js` (función `lines`), con IVA, de Makro.
