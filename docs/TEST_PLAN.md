# PlanoX — plan de pruebas del prototipo

Este documento separa las pruebas de compilación de la validación funcional en navegador y dispositivos reales.

## Validación automática

- [x] TypeScript y compilación Vite mediante GitHub Actions.
- [x] Pruebas unitarias de conversiones de unidades, transformaciones de vista, límites y calibración geométrica.
- [x] Pruebas unitarias iniciales del parser DXF ASCII (LINE, CIRCLE, ARC, LWPOLYLINE, unidades y entidades no soportadas).
- [ ] Pruebas de conversión de geometría DXF a coordenadas físicas y de calibración.
- [ ] Pruebas de regresión de importación/exportación.

## Pruebas manuales del editor 2D

- [ ] Dibujar línea, rectángulo y círculo con ratón.
- [ ] Repetir el dibujo con pantalla táctil y stylus.
- [ ] Seleccionar una entidad y moverla; comprobar que no se deforma.
- [ ] Modificar X1, Y1, X2 e Y2 y comprobar el cambio visual.
- [ ] Eliminar una entidad seleccionada.
- [ ] Crear una capa, activarla y dibujar una entidad nueva.
- [ ] Ocultar una capa y comprobar que sus entidades no se muestran.
- [ ] Bloquear una capa y comprobar que sus entidades no se pueden mover ni editar por selección.
- [ ] Deshacer y rehacer dibujo, movimiento, edición de coordenadas y borrado.
- [ ] Importar un SVG básico con rectángulos, líneas y círculos.
- [ ] Importar un DXF ASCII con LINE, CIRCLE, ARC y LWPOLYLINE.
- [ ] Confirmar que la importación requiere confirmación antes de añadir entidades.
- [ ] Exportar SVG y comprobar grupos, colores y visibilidad de capas.
- [ ] Abrir el SVG exportado en otro visor y comprobar que XML/geometría son válidos.

## Criterios de aceptación y seguridad

- La compilación correcta no demuestra por sí sola precisión geométrica ni compatibilidad de fabricación.
- Las coordenadas internas del prototipo no son milímetros calibrados.
- Los archivos importados ajustados al lienzo deben calibrarse antes de utilizar cotas.
- No enviar archivos a una máquina sin validar escala, unidades, geometría, tecnología y postprocesador.
- Registrar navegador, sistema operativo, dispositivo de entrada y archivo de prueba utilizado.

## Estado

Las pruebas manuales anteriores están pendientes de ejecución. Las pruebas unitarias geométricas y del parser se ejecutan en CI mediante Vitest (33 casos en la batería actual). La compilación de TypeScript/Vite se ha completado correctamente en GitHub Actions para el commit de código `64c0168`.
