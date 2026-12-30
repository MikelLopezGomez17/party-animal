# Prueba de los gráficos nuevos

No toca el juego: abre `docs/` en un navegador de pruebas y pone las mejoras encima del tablero de verdad.

1. `python3 -m http.server 8774 --directory docs`
2. `node foto.cjs a.png salida,lejos,cerca dia` hace las fotos de cómo está hoy.
3. `node foto.cjs p.png salida,lejos,cerca dia,tarde,noche prueba.js` hace las de la prueba. Con `MIDE=1` compara lo que pesa cada mejora.
4. `node junta.cjs` las junta con sus rótulos.

`prueba.js` lleva: luz de cada hora, color y brillo suave, sombras de contacto, faroles y luciérnagas, suelo con bordes pintados, rocas con vetas, hierba repartida con Poisson, hojas recortadas en las copas, agua con corriente y espuma, reflejo del lago y cielo con nubes y estrellas.

Peso medido en un ordenador sin tarjeta gráfica (solo vale para comparar): hoy 255 ms por imagen; luz, suelo, agua y cielo 437; con brillo y color 445; con hierba y hojas 669; con el reflejo del lago 1075.
