# Mi Generador IA — Setup

Web personal de generación de imágenes con IA (Illustrious XL vía Replicate), con sistema de energía diaria tipo SeaArt.

## Archivos

- `index.html` → el frontend. Se sube a GitHub Pages.
- `worker.js` → el backend intermediario. Se sube a Cloudflare Workers (no a GitHub).

## Paso 1 — Crear cuenta en Replicate

1. Entrá a https://replicate.com y creá una cuenta.
2. Andá a https://replicate.com/account/api-tokens y generá un token.
3. Cargá algo de crédito (es pago por uso, centavos por imagen).

## Paso 2 — Desplegar el Worker en Cloudflare

1. Creá cuenta gratis en https://workers.cloudflare.com
2. Creá un nuevo Worker y pegá el contenido de `worker.js`.
3. En **Settings → Variables**, agregá dos "Secrets" (no variables normales, para que no queden visibles):
   - `REPLICATE_API_TOKEN` → el token que generaste en el paso 1.
   - `ACCESS_KEY` → inventá una clave (ej: `miClaveSecreta123`). Es la que vas a escribir en la web para poder generar imágenes.
4. Guardá y desplegá. Cloudflare te da una URL tipo `https://tu-worker.tu-usuario.workers.dev`.

## Paso 3 — Configurar el frontend

1. Abrí `index.html`.
2. Buscá la línea:
   ```js
   const WORKER_URL = "https://TU-WORKER.TU-USUARIO.workers.dev";
   ```
3. Reemplazá por la URL real de tu Worker (paso 2).
4. Guardá.

## Paso 4 — Subir a GitHub Pages

1. Subí `index.html` a tu repositorio de GitHub (podés borrar `worker.js` del repo si querés, ya que ese vive en Cloudflare, no en GitHub Pages — o dejarlo solo de respaldo).
2. En el repositorio: **Settings → Pages → Branch** → elegí la rama y la carpeta donde está `index.html`.
3. GitHub te da una URL tipo `https://tuusuario.github.io/turepo/`.

## Paso 5 — Usar la web

1. Entrá a tu URL de GitHub Pages.
2. Te va a pedir la "clave de acceso" → poné la misma que configuraste como `ACCESS_KEY` en el Worker.
3. Escribí tu prompt, negative prompt, elegí formato y cantidad, opcionalmente un LoRA (pegá el link de Civitai/HuggingFace) y una imagen de referencia.
4. Tocá "Generar".

## Sistema de energía

- Arranca en 300 por día.
- Cada imagen generada cuesta 6 de energía.
- Se resetea sola a las 24hs (contadas desde el último reseteo), guardado en el navegador (`localStorage`).
- Si limpiás los datos del navegador o cambiás de dispositivo, se reinicia el contador.

## Notas importantes

- **Seguridad de la clave de acceso**: es una protección básica pensada para que no cualquiera que encuentre tu URL de GitHub Pages pueda gastar tu crédito de Replicate. No es a prueba de atacantes avanzados, pero alcanza para uso personal.
- **Modelo y versión**: el Worker usa la versión de `drawhisper/illustrious-xl` vigente al momento de armar esto. Si en el futuro sale una versión nueva, actualizá el valor `MODEL_VERSION` en `worker.js` (lo encontrás en la página del modelo en Replicate, pestaña "Versions").
- **Costo**: cada generación consume crédito real de tu cuenta de Replicate. Revisá precios en https://replicate.com/pricing.
- **LoRAs**: podés pegar cualquier link de Civitai o HuggingFace en el campo correspondiente. Si el LoRA es privado o requiere token, habría que agregar soporte para `civitai_api_token` o `hf_api_token` en el Worker (avisame si lo necesitás).

## Si necesitás modificar algo

Volvé a subir el archivo correspondiente (`index.html` o `worker.js`) reemplazando el anterior, tanto en GitHub como en Cloudflare según corresponda.
