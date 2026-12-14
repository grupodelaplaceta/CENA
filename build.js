// Copia el sitio a dist/, pone la dirección pública en las etiquetas de WhatsApp y escribe config.js desde las variables de entorno.
const fs = require('fs'), path = require('path');
const out = path.join(__dirname, 'dist');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out);

const host = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
const site = (process.env.SITE_URL || (host ? 'https://' + host : '')).replace(/\/$/, '');

for (const f of ['index.html', 'compatibilidad.html']) {
  fs.writeFileSync(path.join(out, f), fs.readFileSync(path.join(__dirname, f), 'utf8').split('__SITE__').join(site));
}
for (const f of ['styles.css', 'cena.js', 'fondo.js', 'og.png']) {
  if (fs.existsSync(path.join(__dirname, f))) fs.copyFileSync(path.join(__dirname, f), path.join(out, f));
}
let cfg = fs.readFileSync(path.join(__dirname, 'config.js'), 'utf8');
const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
if (url && key) cfg = 'window.CENA_CONFIG = ' + JSON.stringify({ url, key }) + ';\n';
fs.writeFileSync(path.join(out, 'config.js'), cfg);
console.log('dist listo. Dirección pública:', site || '(vacía, usa SITE_URL para la imagen de WhatsApp)');
