# Web de Oleaf

Página estática en inglés (`/`) y español (`/es/`), con lista de espera. Funciona como Worker de Cloudflare, sin servicios externos ni cookies.

## Uso diario

```bash
npm install
npm run dev      # construye y abre http://localhost:8787
npm test
```

- **Textos:** `src/content.mjs`, los dos idiomas juntos.
- **Sección de Sierra Mágina:** está desactivada porque el aceite no tiene la denominación de origen. Solo se activa (`SHOW_ORIGIN = true`, en ese mismo archivo) si algún día se certifica.
- **Colores y tamaños:** principio de `src/styles.css`.
- **Botella, aceituna y olivares en 3D:** `src/scene.js`. Si cambias algo, regenera las imágenes fijas con `node tools/posters.mjs` mientras `npm run dev` está abierto (necesita Playwright y Pillow).
- **Vídeos:** `src/video/`, sin sonido.

## Publicar

```bash
npx wrangler deploy
```

La primera vez crea solo el almacén `OLEAF_ESPERA`. Sin más, la web sale en modo prueba: los buscadores no la indexan. Para la versión definitiva hay que indicar la dirección final:

```bash
SITE_URL=https://direccion-final npx wrangler deploy
```

## Ver los correos guardados

```bash
npx wrangler kv key list --binding OLEAF_ESPERA --remote
npx wrangler kv key get "correo@ejemplo.com" --binding OLEAF_ESPERA --remote
```

Cada clave es un correo. El valor lleva la fecha, el idioma y el tipo: `casa` o `negocio` (con empresa, país y mensaje).

## Borrar un correo cuando alguien lo pida

```bash
npx wrangler kv key delete "correo@ejemplo.com" --binding OLEAF_ESPERA --remote
```
