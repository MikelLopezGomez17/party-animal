# Party Animal

Juego de mesa de fiesta para 2 a 4 personas. Una pantalla (tablet, móvil u ordenador) hace de tablero y cada jugador usa su móvil como mando.

> Las salas para unir los móviles todavía no están en esta versión: por ahora se puede abrir el juego y ver partidas de bots.

## Jugar

| Dispositivo | Cómo |
|---|---|
| **Android** | Descarga [PartyAnimal.apk](https://mikellopezgomez17.github.io/party-animal/PartyAnimal.apk), ábrelo y acepta instalar apps de tu navegador |
| **iPhone y iPad** | Abre [la web del juego](https://mikellopezgomez17.github.io/party-animal/) en Safari, toca Compartir y luego «Añadir a pantalla de inicio» |
| **Ordenador** | Abre [la web del juego](https://mikellopezgomez17.github.io/party-animal/) |

## Actualizaciones

Al abrir el juego se comprueba si hay una versión nueva. Si la hay, sale un aviso con el botón «Actualizar» y se descarga solo lo que ha cambiado. En Android no hace falta volver a instalar la APK, salvo que cambie la app en sí; en ese caso el juego lo avisa.

## Qué hay aquí

- `docs/`: el juego. Es lo que enseña la web y lo que lleva dentro la app de Android.
- `docs/version.json`: la versión actual y la huella de cada archivo.
- `docs/app.js` y `docs/sw.js`: instalar, avisar y actualizar.
- `android/`: la app de Android, que abre el juego a pantalla completa.
- `herramientas/version.mjs`: prepara una versión nueva.

### Sacar una versión nueva

1. Cambia lo que haga falta en `docs/`.
2. Apunta la versión y las novedades que verán los jugadores:

   ```bash
   node herramientas/version.mjs 1.1 "Primera novedad" "Segunda novedad"
   ```

3. Sube los cambios a `main`. A los pocos minutos sale el aviso en todos los dispositivos.

### Compilar la app de Android

Solo hace falta si cambia algo de `android/`. Sube `versionCode` en `android/app/build.gradle`, compila con la firma de siempre (no está en el repositorio) y apunta el número con `--app`:

```bash
cd android && PA_FIRMA=/ruta/a/firma.properties gradle :app:assembleRelease
```

```bash
cp android/app/build/outputs/apk/release/app-release.apk docs/PartyAnimal.apk
```

```bash
node herramientas/version.mjs 1.2 "Hay una app nueva" --app 2
```

## Licencias de terceros

Three.js (MIT, `docs/vendor/LICENCIA-three.txt`), y las tipografías Lilita One y Nunito (SIL Open Font License, `docs/fuentes/`).
