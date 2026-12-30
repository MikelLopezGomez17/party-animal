# El servidor de CoCo Party

Una sola puerta, `/api/<qué>`, que corre en Google Cloud (Firebase Functions, Bélgica). Lleva lo que no se puede dejar en manos del móvil: Cocotazos, compras, el pack, altas y bajas de cuentas. Las salas van aparte, directas por la base de datos.

- `lib/cartera.js`: el juego manda lo que ha pasado y aquí se calculan los Cocotazos con las mismas reglas (`misiones.js`).
- `lib/pack.js` y `lib/tiendas.js`: comprueba cada recibo con Google o con la firma de Apple, reparte los dos aparatos y presta el pack a la pantalla de la sala.
- `lib/monedas.js`: los seis packs de Cocotazos que se pagan con dinero (`docs/packs.js` dice cuántos da cada uno). Cada recibo suma una sola vez y, si se devuelve el dinero, se quitan.
- `lib/cuentas.js`: crear la ficha (edad y nombres ofensivos incluidos) y borrarla.
- `lib/limpieza.js`: limpieza de cada noche y el freno que desconecta la tarjeta si el gasto llega al tope.
- `reglas.json`: qué puede leer y escribir cada uno en la base de datos.

## Montarlo por primera vez

En [Cloud Shell](https://shell.cloud.google.com), con la cuenta dueña del proyecto y el plan Blaze activado:

```bash
curl -fsSL https://raw.githubusercontent.com/mikellopezgomez17/party-animal/main/herramientas/monta.sh -o monta.sh && bash monta.sh
```

Al terminar dice un número: va en `nubeNumero`, en `apps/ajustes.properties`. Desde entonces, cada versión que llega a `main` se sube sola (`.github/workflows/sube.yml`), sin contraseñas guardadas.

## Probarlo

Con los emuladores de Firebase en marcha (`firebase emulators:start --project demo-pa`):

```bash
APPLE_PRUEBA=/ruta/raiz.der node servidor/pruebas/todo.mjs
```

`APPLE_PRUEBA` es un certificado de mentira que hace de Apple en las pruebas (con su llave al lado, `raiz.key`). Tiene que ser el mismo con el que se arrancan los emuladores.
