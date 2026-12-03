# Material de partida para quien diseña

Lo genera `pnpm novena:mapas` (spec 07 §4) y no se edita a mano, salvo `plano.png`. Las carpetas son las mismas que las de la carpeta compartida con quien diseña: se sube cada archivo a la carpeta con el mismo nombre.

- `01-tiles/greybox.png`: los bloques de colores que usa el `.tmx` de partida.
- `09-mapas/<mapa>/<mapa>.tmx`: el mapa de partida, con el tamaño, las capas de la guía de arte y el plano armado con bloques de colores. Se abre en Tiled.
- `09-mapas/<mapa>/plano.png`: el plano de la guía de arte §7 (zonas, personajes y leyenda). No lo genera el script: se agrega a mano y se actualiza si cambia el mapa.

Cuando quien diseña entrega su mapa, su `.json` va a `public/novena/mapas/` y los PNG de sus tilesets a `public/novena/tiles/`. Después hay que correr `pnpm test:novena`.
