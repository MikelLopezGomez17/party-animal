# cocopartygame.com en Cloudflare

La web y el juego (`docs/`) se sirven desde Cloudflare: los archivos son gratis y sin límite de visitas. Solo se paga el dominio, una vez al año. Cada cambio en `main` lo sube [`web.yml`](../.github/workflows/web.yml). Mientras falten los secretos del paso 3 no hace nada, y la web de GitHub sigue como siempre.

## Montarlo (una vez)

1. **Comprar el dominio.** Crea una cuenta en [Cloudflare](https://dash.cloudflare.com/sign-up), confirma el correo y compra `cocopartygame.com` en [Registrar dominios](https://dash.cloudflare.com/?to=/:account/registrar/register). Después llega otro correo para confirmar que eres el titular: hay que abrirlo, o el dominio se suspende. Deja puesta la renovación automática.
2. **Crear la llave para subir.** En Cloudflare, abre [«Account API tokens»](https://dash.cloudflare.com/?to=/:account/settings/api-tokens) → «Create token» → plantilla **Edit Cloudflare Workers**. En la parte de dominios, elige «Specified Domains» y solo `cocopartygame.com`. La llave se ve una única vez.
3. **Guardarla en GitHub.** En el repositorio, «Settings» → «Secrets and variables» → «Actions» → «New repository secret», dos veces:

   | Nombre | Valor |
   |---|---|
   | `CLOUDFLARE_API_TOKEN` | la llave del paso 2 |
   | `CLOUDFLARE_ACCOUNT_ID` | el «Account ID», que sale en la portada de «Workers & Pages» |

   La llave no se pega en ningún otro sitio: ni en un archivo, ni en un chat.
4. **Subirla.** En «Actions» → «Subir la web a cocopartygame.com» → «Run workflow», en `main`. El certificado y el DNS los pone Cloudflare; la primera vez puede tardar unos minutos.
5. **Dejar entrar con Google desde el dominio.** En la consola de Firebase, Authentication → Configuración → Dominios autorizados, añade `cocopartygame.com`. En Google Cloud, en el cliente web de OAuth, añade el URI de redireccionamiento `https://cocopartygame.com/google.html`.
6. **Mudarse.** Cuando `https://cocopartygame.com/index.html` abra el juego:

   ```bash
   node herramientas/dominio.mjs
   ```

   Mira que el dominio funcione, hace que la web de GitHub lleve a la nueva, que los QR y los enlaces salgan con ella y que los buscadores la puedan guardar. Después se saca versión y se sube a `main`.

La web de GitHub no se apaga: las apps ya instaladas y los enlaces antiguos siguen pasando por ella.

## Qué es cada archivo

- `wrangler.jsonc` y `web.js`: la web. Los archivos salen tal cual; `web.js` solo trabaja con las direcciones que no son un archivo (las carpetas y las que no existen).
- `www.jsonc` y `www.js`: `www.cocopartygame.com` lleva a `cocopartygame.com`.
- `docs/_headers`: las protecciones y cuánto se guarda cada cosa. `docs/404.html`: la página de «no existe».

## Probarla sin subirla

```bash
cd cloudflare && npx wrangler@4.177.0 dev --port 8787
```
