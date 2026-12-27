#!/bin/bash
# Una «Apple» de mentira para las pruebas: raíz, intermedio y hoja, con las mismas marcas que exige la biblioteca de verdad.
set -e; mkdir -p "$1"; cd "$1"
for k in raiz medio hoja; do openssl ecparam -name prime256v1 -genkey -noout | openssl pkcs8 -topk8 -nocrypt -out $k.key; done
openssl req -x509 -new -key raiz.key -days 3650 -subj "/CN=Raiz de prueba" -addext "basicConstraints=critical,CA:TRUE" -outform der -out raiz.der
openssl x509 -inform der -in raiz.der -out raiz.pem
printf 'basicConstraints=critical,CA:TRUE\nkeyUsage=critical,keyCertSign\n1.2.840.113635.100.6.2.1=ASN1:NULL\n' > m.ext
printf 'basicConstraints=critical,CA:FALSE\n1.2.840.113635.100.6.11.1=ASN1:NULL\n' > h.ext
openssl req -new -key medio.key -subj "/CN=Medio de prueba" | openssl x509 -req -CA raiz.pem -CAkey raiz.key -CAcreateserial -days 3650 -extfile m.ext -out medio.pem
openssl req -new -key hoja.key -subj "/CN=Hoja de prueba" | openssl x509 -req -CA medio.pem -CAkey medio.key -CAcreateserial -days 3650 -extfile h.ext -outform der -out hoja.der
openssl x509 -in medio.pem -outform der -out medio.der
