# Web de Oleaf

Página estática con lista de espera en cinco versiones: inglés (`/`), inglés de Estados Unidos (`/us/`), español (`/es/`), árabe (`/ar/`) y chino simplificado (`/zh/`). Funciona como Worker de Cloudflare, sin servicios externos ni cookies.

## Uso diario

```bash
npm install
npm run dev      # construye y abre http://localhost:8787
npm test
```

- **Textos:** `src/content.mjs`, todos los idiomas juntos. Cada versión tiene sus propios platos (los dibujos están en `src/plates.mjs`).
- **Chino:** si cambias un texto en chino, ejecuta después `node tools/font-zh.mjs`; la letra solo incluye los caracteres que se usan y la construcción se para si falta alguno.
- **Origen:** no nombres Sierra Mágina ni Jaén mientras el aceite no tenga la denominación de origen.
- **Preguntas frecuentes, títulos y descripciones para buscadores:** `src/faq.mjs`.
- **Correo de contacto de la página legal:** `contactEmail`, al principio de `src/content.mjs`. Sin él no se puede construir la versión definitiva.
- **Colores y tamaños:** principio de `src/styles.css`.
- **Botella, aceituna y olivares en 3D:** `src/scene.js`. Si cambias algo, regenera las imágenes fijas con `node tools/posters.mjs` mientras `npm run dev` está abierto (necesita Playwright y Pillow).
- **Vídeos:** `src/video/`, sin sonido.

## Publicar

| Orden | Qué publica |
|---|---|
| `npm run deploy` | La web real: https://oleaf.es y www |
| `npm run deploy:prueba` | Una web de prueba aparte, con su propia lista y oculta a los buscadores |

La dirección real está en `wrangler.toml`; no hay que indicarla al publicar.

## Estado

- **Publicada el 24/12/2026** en oleaf.es y www, con el commit `add399c`.
- **Dominio:** registrado en DonDominio, con los servidores de nombres en Cloudflare. «Usar siempre HTTPS» está activado.
- **Correo:** sigue en el servidor antiguo. No lo apagues ni cambies los registros `MX`, `mail` ni `webmail` hasta mover los buzones.

## Ver los correos guardados

```bash
npx wrangler kv key list --binding OLEAF_ESPERA --remote
npx wrangler kv key get 'clave-de-la-lista' --binding OLEAF_ESPERA --remote
```

Cada envío se guarda aparte, con una clave `correo/fecha-código`. El valor lleva el correo, la fecha, el idioma y el tipo: `casa` o `negocio` (con empresa, país, WhatsApp o WeChat y mensaje). Se borra solo a los dos años. Usa siempre comillas simples.

## Borrar los datos de alguien cuando lo pida

Busca todas sus claves y borra cada una:

```bash
npx wrangler kv key list --binding OLEAF_ESPERA --remote --prefix 'correo@ejemplo.com/'
npx wrangler kv key delete 'clave-de-la-lista' --binding OLEAF_ESPERA --remote
```

## Anuncios (SEM)

Enlaza cada anuncio a la versión de su país y añade el nombre de la campaña:

`https://oleaf.es/ar/?utm_source=google&utm_medium=cpc&utm_campaign=emiratos#list`

El nombre de la campaña se guarda con el correo, en `campana`. No usa cookies.

## Buscadores

Al publicar la web real se generan solos `sitemap.xml`, `robots.txt`, `llms.txt` y las etiquetas de idioma. Después hay que dar de alta `https://oleaf.es` en Google Search Console y en Bing Webmaster Tools y enviarles `sitemap.xml`.
