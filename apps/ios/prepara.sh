#!/bin/bash
# Deja listo lo que necesita el proyecto de Xcode: los valores de apps/ajustes.properties y el juego (docs) dentro. Después: xcodegen generate
set -euo pipefail
cd "$(dirname "$0")"
v() { grep -E "^$1=" ../ajustes.properties | head -1 | cut -d= -f2-; }
cat > Ajustes.xcconfig <<X
COCO_VERSION = $(v version)
COCO_NUMERO = ${NUMERO:-$(v iosNumero)}
COCO_EQUIPO = $(v appleEquipo)
COCO_DOMINIO = $(v dominio)
COCO_PRODUCTO = $(v producto)
COCO_ADMOB_APP = $(v admobIosApp)
COCO_ADMOB_ANUNCIO = $(v admobIosAnuncio)
X
rm -rf juego
rsync -a --exclude='*.apk' --exclude=sw.js --exclude=.nojekyll --exclude=.assetsignore --exclude=/_headers --exclude=/404.html --exclude=/robots.txt --exclude=/sitemap.xml --exclude=anteriores --exclude=taller --exclude=reels --exclude=/web --exclude=.well-known ../../docs/ juego/
echo "Listo: $(find juego -type f | wc -l | tr -d ' ') archivos del juego dentro"
