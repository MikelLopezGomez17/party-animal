# Las apps de CoCo Party

Lo que cambia de una versión a otra está en [`ajustes.properties`](ajustes.properties): versión, números de compilación, anuncios, dominio y huellas. Nada de eso es secreto. **Las llaves y contraseñas no se guardan nunca aquí.**

| | Google Play | App Store | La de la web |
| --- | --- | --- | --- |
| Carpeta | `android/` (versión `tienda`) | `apps/ios/` | `android/` (versión `casera`) |
| Identificador | `com.cocoparty.juego` | `com.cocoparty.juego` | `com.partyanimal.juego` |
| Compras y anuncios | sí | sí | no |

Las tres llevan el juego (`docs/`) dentro y se actualizan solas desde el dominio: solo hay que subir otra app a la tienda si cambia la app en sí.

## Android

```bash
cd android && PA_FIRMA=/ruta/firma.properties gradle bundleTiendaRelease
```

Sale `app/build/outputs/bundle/tiendaRelease/app-tienda-release.aab`, que es lo que se sube a Play Console. Antes de cada subida, `androidNumero` tiene que crecer.

## iPhone y iPad

No hace falta un Mac: `.github/workflows/ios.yml` la construye y la prueba en un Mac de GitHub cada vez que cambia algo de `apps/ios/`. El proyecto de Xcode se crea al vuelo (`prepara.sh` y `xcodegen`).

Para subirla a App Store hace falta la cuenta de Apple y una llave de App Store Connect, guardada como secreto de GitHub (nunca en un archivo).

## Antes de publicar

1. Poner los números de AdMob de verdad en `ajustes.properties` (los de ahora son los de prueba de Google).
2. Poner en `androidHuellas` la huella de la firma de Google Play y en `appleEquipo` el Team ID, y ejecutar `node herramientas/enlaces.mjs`.
3. Poner el número de la app de Apple en `servidor/lib/ajustes.js` (`APPLE_ID`).
4. Cuando ya se pueda descargar: `PLAY.en` y `APPLE.en` a `true` en `docs/sitio.js`, y `VENTA_WEB` en `docs/pack.js`.
