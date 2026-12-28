---
name: shorts
description: Crea un Short de CoCo Party completo (vídeo, título, descripción, etiquetas, comentario y miniatura) y lo deja en el Taller para que se apruebe y se mande a YouTube. Úsala cuando se pida «hazme un Short», «otro reel», «más vídeos para YouTube» o ideas de Shorts.
---

# Un Short de CoCo Party, de la idea al Taller

El trabajo acaba cuando el Short sale en la pestaña **Reels** del Taller con todo hecho. Publicarlo lo decide siempre una persona desde ahí: nunca lo publiques tú.

## Lo primero: la fábrica de vídeos

Desde el 28 de diciembre de 2026 los vídeos se hacen en el repositorio privado **`MikelLopezGomez17/coco-party-videos`** (añádelo con `add_repo`), que graba partidas de verdad del juego, las monta y las deja en el Taller. Allí mandan `REGLAS.md` (normas del dueño del juego), `COMO.md` (los comandos) y `diario/DIARIO.md` (los cinco vídeos de cada día, los formatos y lo que ya está hecho). `diario/aprendido.md` dice qué está funcionando en el canal. Si algo de abajo no coincide con ese repositorio, **vale lo de allí**: por ejemplo, el cierre de 3 segundos con la fecha y «¡Síguenos!».

No copies a este repositorio, que es público, ni los programas, ni las voces, ni las visitas.

## Las reglas

1. **De 12 a 20 segundos**, con un minijuego y un chiste.
2. **El primer fotograma ya cuenta la situación**: un personaje grande con un problema y una frase de 3 a 6 palabras que se lee de un vistazo. Nada de logo, vista general del mapa ni pantalla vacía.
3. **Una situación humana y reconocible con un animal dentro** (la reseña de una estrella, llegar tarde, el grupo de clase). El juego es el sitio donde pasa, no el tema.
4. **No se explican las reglas ni las funciones.** Si el chiste necesita una regla, una frase.
5. **Remate al final**, y después el cierre de 3 segundos: fecha, plataformas y «¡Síguenos!».
6. **Personajes fijos**, para que la gente vuelva por ellos: Paco (capibara, siempre pierde y no se entera), Karen (cabra, se queja), Kevin (mapache, hace trampas y casi siempre gana), Nugget (pato, el protagonista: orgulloso y rencoroso).
7. **Título de 2 a 6 palabras** que deje a medias; nunca cuenta el final. Dos hashtags como mucho, en la descripción.
8. Si un formato funciona, se repite cambiando la situación, no el formato.

## De dónde salen

Los cinco Shorts más vistos de once canales, mirados el 28-12-2026. Se ordenan por «me gusta» de cada cien visitas y no por visitas: las marcas grandes pagan anuncios, y esos inflan las visitas pero no los «me gusta».

| Qué hacen | Ejemplo | Visitas | Me gusta | Dura |
|---|---|---|---|---|
| La mascota habla a cámara y contesta a la gente | Landfall (PEAK), «PEAK devs called players entitled» | 1,5 M | 7,0 % | 102 s |
| La premisa escrita en el primer fotograma | Cult of the Lamb, «Who let him cook?!» | 5,1 M | 5,3 % | 30 s |
| La mascota hace algo humano, por niveles | Duolingo, «duo levels» | 83,0 M | 3,1 % | 11 s |
| Título mínimo con intriga | Stumble Guys, «Meanwhile…» | 10,0 M | 2,9 % | 16 s |
| La mascota en una situación humana | Duolingo, el búho se opera | 43,8 M | 2,8 % | 29 s |
| Una escena rara que alguien «pilla» | Brawl Stars, «what is bro doing» | 20,4 M | 1,8 % | 19 s |

**No copiar por sus visitas**, porque gustan poco para lo vistos que están (probablemente llevan anuncios): Duolingo Español, chat de WhatsApp (14,1 M, 0,8 %); Clash Royale, el gorila que mira (88,4 M, 0,3 %).

**Lo que no funciona:** enseñar el producto. AirConsole también usa el móvil de mando y su mejor Short tiene 59.000 visitas.

Con NexLev conectado (`youtube_video_details`), vuelve a mirarlo una vez al mes: solo los cinco más vistos de cada canal. Por debajo del 1 % de «me gusta», desconfía. En el plan gratis no da los datos del canal propio: esos se miran en YouTube Studio.

## Los pasos

1. Propón tres ideas de una línea (situación, personaje, remate) y sigue con la elegida. Si se pide «hazlo tú», elige la mejor.
2. Haz el vídeo con la fábrica, con el juego de la última versión. `comprueba.py` tiene que acabar en TODO BIEN, y hay que mirar las hojas de fotogramas.
3. Haz la miniatura con `herramientas/portadas/` a 1080×1920: cara grande y 2 a 5 palabras.
4. En la rama `reels` (lo hace `node diario/sube.mjs`), sube `<id>-es.mp4`, `<id>-es-vista.mp4` (la ligera) y `<id>-es.jpg`, y añade el reel al principio de `reels.json`:

```json
{ "id": "cabra", "nm": "Había una cabra", "sub": "Pesadilla en la cocina",
  "es": { "v": 1, "peso": 14287186, "texto": "Texto de TikTok con sus hashtags",
    "yt": { "titulo": "Pidió hablar con el cocinero 🐐🍲",
      "descripcion": "Karen le puso una estrella. Paco, cinco.\n\nCoCo Party: el juego de fiesta donde tu móvil es el mando.\n\n#cocoparty #capibara",
      "etiquetas": ["coco party", "capibara", "juego de fiesta"],
      "comentario": "¿Cuántas estrellas le pones tú: una como Karen o cinco como Paco?" } } }
```

- No cambies la `v` de un reel que ya está: borra el visto bueno que se le dio. Solo sube si cambia su vídeo.
- Mira antes si la rama ha cambiado: puede haber otro chat subiendo.
- En la descripción, nada de «enlace en el perfil» ni direcciones: en los Shorts no se pueden tocar. Hasta que salga el juego: «Llega a mediados de enero. Suscríbete para no perdértelo».
- Si el formato no es «Situación de la vida real», ponlo en el reel con `"fmt"` (los que hay están en `FMT`, en `taller/pagina/reels.js`), y el personaje con `"pj"` si no se le nombra en la descripción. Con eso se compara qué gusta más.
- Si en el chat hay un resumen de «Mis cambios» con «CÓMO VAN», manda ese: repite lo que está por encima de la media con 3 vídeos o más, deja lo que está por debajo y no repitas lo descartado.
- Siempre en español y en inglés a la vez.
