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
- [x] Planificador de mosaico A4 1:1: orientación, márgenes, solape, cobertura geométrica y bloqueo de documentos no calibrados.
- [x] Calibración DXF mediante dos puntos originales y distancia conocida, con exportación de proyecto v2 en mm desde el diálogo de importación.
- [ ] Selección gráfica de puntos de calibración en la previsualización DXF.
- [ ] Pruebas automáticas de integración de eventos del editor físico v2 y recuperación local.
- [ ] Generación de PDF con páginas mosaico, marcas de unión y regla de comprobación.
- [ ] Pruebas de regresión de importación/exportación.

## Pruebas dimensionales y de impresión (pendientes)

- [ ] Comprobar que todas las cotas se calculan desde geometría en mm y no desde coordenadas SVG/píxeles.
- [ ] Cambiar una geometría y verificar que sus cotas asociativas se actualizan correctamente.
- [ ] Verificar distancias, radios, diámetros y ángulos con valores de referencia conocidos.
- [ ] Verificar precisión decimal y redondeo sin alterar la geometría maestra.
- [ ] Detectar cotas incompatibles/redundantes y geometría no calibrada.
- [ ] Comprobar el encaje 1:1 en A4 en ambas orientaciones, incluidos márgenes y área imprimible.
- [ ] Comprobar el solape y la alineación del mosaico montando las hojas impresas.
- [ ] Rechazar 1:1 si las unidades no están calibradas; no aplicar reducción automática.
- [ ] Verificar que PDF/impresión conserva tamaño real al 100 % y que la regla de control mide 100 mm.
- [ ] Probar impresoras/controladores distintos y documentar desviaciones de escala.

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

## Pruebas manuales del editor físico v2 (pendientes)

- [ ] Abrir un proyecto v2 calibrado en mm desde el diálogo de importación.
- [ ] Dibujar línea, rectángulo y círculo; verificar coordenadas y radio en mm.
- [ ] Mover entidades con ratón, dedo y stylus y comprobar que el modelo conserva las medidas.
- [ ] Cambiar el zoom durante la edición y verificar que no cambia ninguna dimensión física.
- [ ] Editar X1/Y1/X2/Y2, centro y radio; comprobar medidas derivadas.
- [ ] Deshacer/rehacer dibujo, movimiento, edición numérica y borrado.
- [ ] Cancelar un gesto de arrastre y verificar que la geometría vuelve al estado anterior.
- [ ] Guardar en almacenamiento local, recargar la aplicación y comprobar que se recupera el proyecto v2.
- [ ] Exportar el archivo .planox, volver a importarlo y comparar coordenadas y radios con el original.
- [ ] Verificar que un proyecto legacy no se interpreta ni se etiqueta automáticamente como mm.

## Criterios de aceptación y seguridad

- La compilación correcta no demuestra por sí sola precisión geométrica ni compatibilidad de fabricación.
- Las coordenadas internas del prototipo no son milímetros calibrados.
- Los archivos importados ajustados al lienzo deben calibrarse antes de utilizar cotas.
- No enviar archivos a una máquina sin validar escala, unidades, geometría, tecnología y postprocesador.
- Registrar navegador, sistema operativo, dispositivo de entrada y archivo de prueba utilizado.

## Estado

Las pruebas manuales anteriores, incluidas las del editor físico v2, están pendientes de ejecución. GitHub Actions (ejecución 48264570328, commit 86d75d1) ha superado auditoría de dependencias, 76 pruebas unitarias, type-check y build. Las pruebas unitarias cubren el modelo físico, la calibración DXF, el esquema v2 y el planificador A4; no sustituyen las pruebas de interacción del nuevo editor. Las pruebas manuales y de integración del editor físico siguen pendientes. La validación física de impresoras sigue pendiente.
