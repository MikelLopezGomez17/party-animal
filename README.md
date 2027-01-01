# CoCo Party

Juego de mesa de fiesta para 2 a 4 personas. Una pantalla (tablet, móvil u ordenador) hace de tablero y cada jugador usa su móvil como mando.

En la pantalla grande se crea la sala y sale un código QR: cada móvil lo apunta con la cámara y ya está dentro. También se puede escribir el código, de 5 letras y números. También se puede escanear desde el propio juego, con «Escanear QR». En Android, al apuntar al QR con la cámara del móvil se puede elegir entre abrir la app o seguir en el navegador.

## Jugar

| Dispositivo | Cómo |
|---|---|
| **Android** | Descarga [CoCoParty.apk](https://mikellopezgomez17.github.io/party-animal/CoCoParty.apk), ábrelo y acepta instalar apps de tu navegador |
| **iPhone y iPad** | Abre [la web del juego](https://mikellopezgomez17.github.io/party-animal/) en Safari, toca Compartir y luego «Añadir a pantalla de inicio» |
| **Ordenador** | Abre [la web del juego](https://mikellopezgomez17.github.io/party-animal/) y toca «Jugar» |

Su dirección será `cocopartygame.com`, servida desde Cloudflare. Cómo se monta: [`cloudflare/LEEME.md`](cloudflare/LEEME.md). Hasta entonces sigue en GitHub.

La dirección a secas enseña primero la web (`docs/web/`). Con el QR, instalado, en una tele o en [`index.html`](https://mikellopezgomez17.github.io/party-animal/index.html) se entra directo al juego.

## Actualizaciones

Al abrir el juego se comprueba si hay una versión nueva. Si la hay, sale un aviso con el botón «Actualizar» y se descarga solo lo que ha cambiado. En Android no hace falta volver a instalar la APK, salvo que cambie la app en sí; en ese caso el juego lo avisa.

## Qué hay aquí

- `docs/`: el juego. Es lo que enseña la web y lo que lleva dentro la app de Android.
- `docs/version.json`: la versión actual y la huella de cada archivo.
- `docs/net.js`: la sala que une la pantalla grande con los móviles.
- `docs/entreno.js`: el modo entrenamiento, para probar un minijuego suelto con bots.
- `docs/reloj.js`: el reloj de los minijuegos, que se puede parar. Todo lo que va por tiempo en un minijuego lo usa en lugar del reloj del navegador, y así la pausa lo para todo a la vez en la tablet y en los móviles.
- `docs/cuenta.js` y `docs/cuentaui.js`: las cuentas de los jugadores y su ventana.
- `docs/google.html` y `docs/google-app.html`: las páginas a las que vuelve Google al entrar con él, desde la web y desde las apps.
- `docs/app.js` y `docs/sw.js`: instalar, avisar y actualizar.
- `android/` y `apps/ios/`: las apps de Android y de iPhone, que llevan el juego dentro. Cómo se construyen: [`apps/LEEME.md`](apps/LEEME.md).
- `servidor/`: Cocotazos, compras, el pack y las cuentas, en Google Cloud. Cómo se monta: [`servidor/LEEME.md`](servidor/LEEME.md).
- `docs/pack.js`: el pack «Sin anuncios y todos los minijuegos».
- `docs/mudanza.js`: decide si al abrir la dirección sale la web o el juego, y llevará a la gente de la web de GitHub a la nuestra.
- `docs/web/`: la web, con sus apartados y el preregistro. Sus textos están en `herramientas/web/`.
- `cloudflare/`: cómo se sirve la web en `cocopartygame.com`.
- `herramientas/estreno.mjs`, `preregistro.mjs` y `dominio.mjs`: el día del estreno, la lista de correos y la mudanza al dominio.
- `docs/escala.js`: el tamaño de toda la interfaz: un número para los móviles y otro para las pantallas grandes. Los estilos se escriben en su medida de diseño y pasan por `PAz`.
- `docs/legal.js` y `docs/privacidad.html`: privacidad, condiciones y licencias. El correo de contacto se pone en `CONTACTO`, en `docs/legal.js`.
- `docs/anteriores/`: copias jugables de las dos versiones anteriores. Están en [la web del juego, en `anteriores/`](https://mikellopezgomez17.github.io/party-animal/anteriores/).
- `herramientas/version.mjs`: prepara una versión nueva.
- `herramientas/guarda.mjs`: guarda la copia de una versión que ya salió y borra la más antigua.
- `herramientas/reglas-firebase.json`: las reglas de seguridad de la base de datos (salas y cuentas).
- `herramientas/portadas/`: hace las portadas de los reels (TikTok y Shorts). Para una nueva basta con una foto en `fotos/` y los dos titulares en `portadas.json`; se explica al principio de `portadas.mjs`.

### Cómo van las salas

Los aparatos se encuentran en una base de datos de Firebase (Realtime Database, plan gratuito) y, si están en la misma wifi, abren además una conexión directa entre ellos, que es la rápida. Por la base de datos solo pasan mensajes cifrados con una clave larga al azar, distinta en cada sala, y se borran al salir.

- **Identidad:** cada aparato entra con una identidad anónima de Firebase (hay que tener activado «Anónimo» en Authentication, pestaña «Método de acceso»). Cada uno solo puede escribir en su propio sitio de la sala.
- **Código:** la clave de la sala solo se entrega a quien acierta el código (5 letras mayúsculas y números, casi 10 millones de combinaciones), y cada aparato puede probar 30 por hora.
- **Pase para la app:** la app de Android instalada solo admite 5 números al abrirla con un enlace. El navegador guarda el código en `pas/` con un número de un solo uso, que caduca en 3 minutos, y la app lo recoge.
- **Página:** `index.html`, `google.html` y `privacidad.html` llevan una protección (Content-Security-Policy) que solo deja ejecutar los archivos del juego. Por eso no puede haber código escrito dentro de las páginas.

La dirección de la base de datos está en `docs/net.js` (`NET.db`). No es un secreto: lo que protege los datos son las reglas de `herramientas/reglas-firebase.json`, que se pegan en la consola de Firebase, en Realtime Database, pestaña «Reglas».

### Jugar sin internet

Con la app, la pantalla que aloja la partida hace de servidor en su propia wifi: da el juego a los móviles que entran con el QR y pasa los mensajes, sin salir de casa. Vale cualquier wifi, tenga internet o no, y la red que comparta un móvil.

- **Quién hace qué:** el servidor está en `android/app/src/main/java/com/partyanimal/juego/Red.java` y, para el iPhone, en `apps/ios/Fuentes/Red.swift` (hacen lo mismo). El juego habla con él por `PAApp.red()` desde `docs/red.js`, y `docs/net.js` elige el camino: primero la red de casa y, si no, Firebase.
- **Direcciones:** escucha en el puerto 8765 (o uno de los nueve siguientes). Sin internet el QR es `http://192.168.1.34:8765/CÓDIGO`; con internet es la dirección de siempre con `&r=` y el sitio de la pantalla en la wifi.
- **Quién entra:** solo da archivos del juego, y solo habla con quien trae el código de la sala. Quien prueba muchos códigos tiene que esperar, y caben 12 móviles.
- **Cuentas:** quien entra con la app juega con su personaje y lo que gana se guarda en el móvil y se sube cuando vuelve internet. Quien entra con el navegador elige quién es entre los personajes que la pantalla recuerda.
- **Android y los datos móviles:** si un Android tiene los datos encendidos, su navegador puede salir por ellos y no encontrar una wifi sin internet. Se arregla apagándolos (con la app no pasa).

### Preregistro y estreno

Hasta que salga el juego, la web solo ofrece preregistrarse; al juego se entra por la app, con un QR o en `index.html`. Cada apuntado queda en `preregistro/<identidad anónima>` de la base de datos: correo, dónde va a jugar, idioma, si quiere probarlo antes y la fecha. Las reglas no dejan leer la lista a nadie, solo apuntarse y quitarse uno mismo, y tienen que estar pegadas en la consola de Firebase (`herramientas/reglas-firebase.json`) o el formulario avisa de que no se ha podido guardar.

- **Ver la lista:** en la consola, Realtime Database → Datos → `preregistro` → «Exportar JSON». Para pasarla a una hoja de cálculo, sin repetidos:

  ```bash
  node herramientas/preregistro.mjs ~/Descargas/lista.json ~/Descargas/lista.csv
  ```

  Con `--prueba` salen solo los que quieren probarlo antes. Esos archivos no van al repositorio, que es público.
- **El día del estreno** se cambia la web entera a «Jugar en la web», con la app y las tiendas, y se sube a `main`:

  ```bash
  node herramientas/estreno.mjs
  ```

- **Después** hay que borrar `preregistro` de la base de datos, como muy tarde a los dos meses: lo promete la privacidad (`docs/legal.js`).

### Cómo van las cuentas

Se crean con correo, usuario, contraseña y fecha de nacimiento. La contraseña solo la guarda Firebase Authentication, cifrada: no pasa por la base de datos ni la puede ver nadie. En la base de datos cada cuenta tiene su ficha en `usuarios/` (correo, usuario, fecha `AAAA-MM-DD`, alta y perfil del animal) y su nombre reservado en `nombres/`, para que no se repita. Las reglas solo dejan que cada uno lea y cambie su ficha.

Los Cocotazos y las compras van en `cartera/`. Las reglas no dejan ingresar más de 1.800 en 7 días, ni comprar dos cosas pagando una, ni llevarse nada gratis, y para comprar hay que tener el correo confirmado. Que cada misión se haya hecho de verdad solo lo podrá comprobar un servidor propio (3.0).

La clave web está en `docs/net.js` (`NET.key`). Tampoco es un secreto: solo dice de qué proyecto se trata. Si está vacía, el botón de la cuenta no sale.

Para crear una cuenta hay que tener 14 años. Se borra desde «Mi cuenta», después de confirmar la contraseña o de volver a entrar con Google: desaparecen la ficha, el nombre reservado y la cuenta de Firebase.

Sin cuenta se juega como invitado: solo se pone el nombre, y el animal y la ropa salen al azar en cada sala.

Quien ya tiene una cuenta con correo puede vincularle Google desde «Mi cuenta» y, a partir de ahí, entrar de las dos formas en la misma cuenta. Si entra directamente con un Google que tiene ese mismo correo, Firebase lo lleva a la misma cuenta, pero quita la contraseña si el correo no estaba verificado.

Para entrar con Google (`CUENTAS.google`) hace falta activar Google en Firebase Authentication, añadir la dirección de la web en «Dominios autorizados» y poner `CUENTAS.vuelta` como URI de redireccionamiento en el cliente web de Google Cloud. Google no deja entrar desde dentro de una app: la de Android abre el navegador, y `docs/google.html` le devuelve el permiso cifrado y de un solo uso por la base de datos.

### Sacar una versión nueva

1. Guarda la copia de la versión que hay ahora, con su número y su commit:

   ```bash
   node herramientas/guarda.mjs 1.0 abc1234
   ```

2. Cambia lo que haga falta en `docs/`.
3. Apunta la versión y las novedades que verán los jugadores:

   ```bash
   node herramientas/version.mjs 1.1 "Primera novedad" "Segunda novedad"
   ```

4. Sube los cambios a `main`. A los pocos minutos sale el aviso en todos los dispositivos.

### Compilar la app de Android

Solo hace falta si cambia algo de `android/`. Sube `versionCode` en `android/app/build.gradle`, compila con la firma de siempre (no está en el repositorio) y copia la app a `docs/`:

```bash
cd android && PA_FIRMA=/ruta/a/firma.properties gradle :app:assembleRelease
```

```bash
cp android/app/build/outputs/apk/release/app-release.apk docs/CoCoParty.apk
cp docs/CoCoParty.apk docs/PartyAnimal.apk   # el enlace antiguo sigue valiendo
```

Instalar la app nueva es opcional: las que ya están instaladas siguen actualizando el juego desde dentro. Lo que necesite la app nueva se ofrece en el propio juego. Solo si el juego dejara de funcionar en las antiguas se obligaría a descargarla, con `--app N --obligatoria`.

### El Taller

`taller/` es una app aparte, solo para revisar el juego: enseña todos los objetos, misiones, minijuegos y casillas y deja apuntar cambios. El juego no la usa ni la enlaza. Se rehace con cada versión:

```bash
node herramientas/taller.mjs "Qué hay de nuevo" --cambia ma:lava,mg:saco
```

La pestaña **Reels** (`taller/pagina/reels.js`) sirve para revisar los vídeos de Shorts y TikTok, aprobar el español y el inglés a la vez, ver cuándo salen y mirar qué funciona. Los vídeos y su lista, `reels.json`, están en la rama `reels`: para añadir uno se sube ahí y sale solo, sin rehacer el Taller.

- **YouTube.** Salen dos vídeos al día, y cada aprobado coge el siguiente hueco: español a las 14:00 e inglés a las 17:00, o español a las 20:00 e inglés a las 23:00 (`TANDA`, en `reels.js`). «Mandar a YouTube» abre `docs/reels/youtube.html`, que los sube desde el navegador, sin servidor, con su hora, título, descripción, etiquetas, idioma, aviso de IA, lista y miniatura; YouTube los hace públicos solo. La próxima vez que se abre, pone el comentario de los que ya han salido y termina lo que quedara a medias. No repite un vídeo que ya esté en el canal: lo reconoce por el título.
- **El recado.** Al terminar, esa página le deja al Taller qué ha subido y cómo va, cifrado, en `rec/` de la base de datos (`docs/reels/buzon.js`), el mismo buzón que usa el juego para entrar con Google.
- **TikTok.** Se sube a mano. `docs/reels/index.html` descarga el vídeo o la miniatura, o se lo pasa a la app de TikTok, porque el Taller no puede.
- **Resultados.** Las visitas, los me gusta y los comentarios de YouTube se leen cada 15 segundos con una clave de API que se pega en el propio Taller y se queda en ese móvil. El porcentaje visto, los compartidos y los suscriptores llegan con el recado y YouTube los da con 2 o 3 días de retraso. Los de TikTok se apuntan a mano. «Mis cambios» incluye el resumen, para hacer los siguientes vídeos con eso.
- **Para comparar**, un reel puede traer en `reels.json` su formato (`"fmt"`) y su personaje (`"pj"`). Si no, se sacan de `reels.js`.

Los textos salen del apartado `yt` de cada reel en `reels.json`; si falta, se sacan de su texto (`docs/reels/textos.js`). La primera vez pregunta el canal; después sube sin preguntar, pero únicamente desde ese Taller. Para conectar el canal, una sola vez y con la cuenta de Google que lo creó:

1. En [el modo Personal de Google Cloud](https://console.cloud.google.com/auth/overview/personal), elegir **Aplicación web** y poner este URI de redireccionamiento: `https://mikellopezgomez17.github.io/party-animal/reels/youtube.html`. El modo Personal solo deja entrar a quien lo crea y no pide verificación.
2. En ese mismo proyecto, habilitar [YouTube Data API v3](https://console.cloud.google.com/apis/library/youtube.googleapis.com) y, para el porcentaje visto y los suscriptores, [YouTube Analytics API](https://console.cloud.google.com/apis/library/youtubeanalytics.googleapis.com).
3. Copiar el **ID de cliente** en `CLIENTE`, en `docs/reels/youtube.html`. No es secreto; el «secreto de cliente» no hace falta y no se pone en ningún sitio.
4. Para el directo, crear en [Credenciales](https://console.cloud.google.com/apis/credentials) una **clave de API** que solo valga para YouTube Data API v3 y para `https://mikellopezgomez17.github.io/*`, y pegarla en Resultados. No va en el repositorio.

Si al entrar Google dice `client_user_mismatch`, el canal es de otra cuenta o de una cuenta de marca. Entonces hay que crear otro proyecto de tipo **Externo**, publicarlo «En producción» (en pruebas, el permiso caduca cada semana) y repetir los pasos 1 a 3 en él.

Cómo se hace un Short entero está en `.claude/skills/shorts/SKILL.md`.

Para quitarla basta con borrar `taller/`, `docs/taller/`, `docs/reels/` y `herramientas/taller.mjs`.

## Derechos

© CoCo Party. Todos los derechos reservados. El código está a la vista para que el juego se pueda abrir desde la web, pero no se puede copiar, vender ni publicar como propio.

## Licencias de terceros

Three.js (MIT, `docs/vendor/LICENCIA-three.txt`), Firebase (Apache 2.0, `docs/vendor/LICENCIA-firebase.txt`), QR Code Generator de Kazuhiko Arase (MIT, `docs/vendor/LICENCIA-qrcode.txt`), qr de Paul Miller (MIT, `docs/vendor/LICENCIA-lectorqr.txt`), y las tipografías Lilita One y Nunito (SIL Open Font License, `docs/fuentes/`).
