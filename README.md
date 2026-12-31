# Última Parada

Simulador de autobuses en 3D para el navegador, pensado para iPhone en horizontal.

## Instalarlo en el iPhone

1. Abre la web del juego en Safari.
2. Pulsa Compartir y luego "Añadir a pantalla de inicio".
3. Ábrelo desde su icono.

Funciona sin conexión después de abrirlo una vez desde el icono. No necesita compilarse: son archivos estáticos.
Usa [three.js](https://threejs.org) (licencia MIT).

## Modelos

Los autobuses, coches, personas, árboles, mobiliario, fachadas, cabinas y manos están hechos con Blender por código, en `blender/`. Con `pip install bpy pillow`, cada script regenera sus archivos: `autobuses.py`, `coches.py`, `entorno.py`, `manos.py`, `cabinas.py`, `hojas.py` y `fachadas.py 0|1|2|t`.
