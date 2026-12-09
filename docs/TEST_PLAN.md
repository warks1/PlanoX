# PlanoX — plan de pruebas del prototipo

Este documento separa las pruebas de compilación de la validación funcional en navegador y dispositivos reales.

## Validación automática

- [x] TypeScript y compilación Vite mediante GitHub Actions.
- [x] Pruebas unitarias de conversiones de unidades, transformaciones de vista, límites y calibración geométrica.
- [x] Pruebas unitarias iniciales del parser DXF ASCII (LINE, CIRCLE, ARC, LWPOLYLINE, unidades y entidades no soportadas).
- [x] Pruebas unitarias del núcleo de calibración física (escala uniforme, radios, validación y errores).
- [x] Conversión aislada de DXF a mm cuando INSUNITS es conocido (milímetros y pulgadas).
- [x] Proyección mm → lienzo con pruebas de escala, inversión del eje Y, centrado y validación de geometría.
- [x] Esquema PlanoX v2 con pruebas de migración v1 sin asignar unidades implícitas y validación de documentos físicos.
- [ ] Integración de la conversión DXF a coordenadas físicas dentro del editor.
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

Las pruebas manuales anteriores están pendientes de ejecución. La batería actual contiene 55 pruebas unitarias distribuidas entre geometría, modelo físico, conversión DXF, parser DXF, proyección del lienzo, proyectos v1/v2 y SVG. La ejecución CI #157 ha superado instalación, auditoría de seguridad, pruebas y compilación, incluyendo el lector/escritor v1-v2. La validación de cambios documentales posteriores y las pruebas manuales siguen pendientes. Las pruebas manuales siguen pendientes.
