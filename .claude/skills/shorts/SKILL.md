---
name: shorts
description: Crea un Short de CoCo Party completo (vídeo, título, descripción, etiquetas, comentario y miniatura) y lo deja en el Taller para que se apruebe y se publique con un toque. Úsala cuando se pida «hazme un Short», «otro reel», «más vídeos para YouTube» o ideas de Shorts.
---

# Un Short de CoCo Party, de la idea al Taller

El trabajo acaba cuando el Short sale en la pestaña **Reels** del Taller con todo hecho. Publicarlo lo decide siempre una persona desde ahí: nunca lo publiques tú.

## Las reglas

1. **De 15 a 25 segundos**, con un minijuego y un chiste.
2. **El primer fotograma ya cuenta la situación**: un personaje grande con un problema y una frase de 3 a 6 palabras que se lee de un vistazo. Nada de logo, vista general del mapa ni pantalla vacía.
3. **Una situación humana y reconocible con un animal dentro** (la reseña de una estrella, llegar tarde, el grupo de clase). El juego es el sitio donde pasa, no el tema.
4. **No se explican las reglas ni las funciones.** Si el chiste necesita una regla, una frase.
5. **Remate en el último segundo y bucle**: el final enlaza con el principio. Sin logo ni «síguenos».
6. **Personajes fijos**, para que la gente vuelva por ellos: Paco (capibara, tranquilo y con suerte), Karen (cabra, se queja), Kevin (mapache, un caos), Nugget (pato, siempre pierde).
7. **Título de 2 a 6 palabras** que deje a medias; nunca cuenta el final. Dos hashtags como mucho, en la descripción.
8. Si un formato funciona, se repite cambiando la situación, no el formato.

## De dónde salen

Los cinco Shorts más vistos de once canales, mirados el 28-12-2026 (visitas redondeadas por YouTube; las marcas grandes pueden incluir anuncios):

| Qué hacen | Ejemplos |
|---|---|
| La mascota en una situación humana | Duolingo: «duo levels» 82 M, el búho operándose 43 M |
| La premisa escrita en el primer fotograma | Brawl Stars «what is bro doing» 20 M; Cult of the Lamb «Who let him cook?!» 5,1 M |
| Título mínimo con intriga | Stumble Guys «Meanwhile…» 10 M y «Jump Scare!» 10 M; Clash Royale «THAT. WAS. RUDE.» 88 M |
| Un formato de meme que ya se conoce | Clash Royale con el gorila que mira 88 M; Duolingo Español con un chat de WhatsApp 14 M |
| La mascota habla a cámara y contesta a la gente | Landfall (PEAK) 1,5 M |
| **Lo que no funciona:** enseñar el producto | AirConsole, que también usa el móvil de mando: su mejor Short tiene 59.000 |

Con NexLev conectado, vuelve a mirarlo una vez al mes: solo los cinco más vistos de cada canal, con «me gusta», comentarios y lo que se queda la gente.

## Los pasos

1. Propón tres ideas de una línea (situación, personaje, remate) y sigue con la elegida. Si se pide «hazlo tú», elige la mejor.
2. Haz el vídeo a 1080×1920 con el juego de la última versión. Comprueba que no se corta ninguna palabra y que el final enlaza con el principio.
3. Haz la miniatura con `herramientas/portadas/` a 1080×1920: cara grande y 2 a 5 palabras.
4. En la rama `reels`, sube `<id>-es.mp4`, `<id>-es-vista.mp4` (la ligera) y `<id>-es.jpg`, y añade el reel al principio de `reels.json`:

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
- Español primero; en inglés, cuando se pida.
