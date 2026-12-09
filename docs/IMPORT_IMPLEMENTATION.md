# Estado de implementación de importación

## Disponible en el prototipo

- Selector de archivos desde el editor.
- Lectura de SVG en el navegador.
- Conversión inicial de elementos SVG básicos: `rect`, `line` y `circle`.
- Lectura inicial de DXF ASCII en la sección `ENTITIES`: `LINE`, `CIRCLE`, `ARC` (aproximado por segmentos) y `LWPOLYLINE` (segmentos rectos).
- Previsualización lógica de las entidades detectadas y confirmación explícita antes de incorporarlas al lienzo 2D.
- Mensaje de resultado y advertencia para comprobar unidades, escala y dimensiones.
- Los formatos no implementados se identifican sin alterar el documento actual.

## Pendiente

- SVG: rutas (`path`), transformaciones, grupos, estilos, arcos, texto, cotas y capas.
- DXF: soporte binario, capas, bloques, SPLINE, ELLIPSE, HATCH, TEXT/MTEXT, DIMENSION, XREF y bulges de polilíneas.
- DXF: conversión dimensional real y preservación de unidades/escala; el ajuste actual al lienzo es solo visual.
- PDF vectorial y PDF escaneado.
- DWG mediante SDK con licencia adecuada.
- STEP/IGES para geometría 3D.
- Previsualización gráfica aislada sobre el lienzo y selección individual de entidades antes de confirmar la importación.
- Pruebas automatizadas con archivos de muestra y validación de escala.

## Limitaciones importantes

Los importadores SVG y DXF son primeras implementaciones, no importadores CAD completos. DXF solo admite archivos de texto ASCII y un subconjunto de entidades; los arcos se aproximan mediante segmentos rectos y los bulges se notifican pero no se convierten. El ajuste al lienzo no garantiza escala física ni unidades correctas. No debe utilizarse como fuente directa de fabricación sin revisar y validar el plano.


## Detalle del primer lector DXF

- Convierte `LINE`, `CIRCLE`, `ARC` y `LWPOLYLINE` a primitivas editables del lienzo.
- Lee el código de unidades `$INSUNITS` cuando está presente y lo muestra como aviso informativo.
- Ajusta la geometría al espacio visible manteniendo proporciones; no aplica conversión fiable a milímetros ni calibra escala de fabricación.
- Informa de tipos de entidad no soportados. No procesa DXF binario ni garantiza compatibilidad con todas las variantes/exportadores.
- Antes de usar cualquier geometría en taller, comprobar cotas, escala, unidades, cierres y curvas en un CAD de referencia.


## Primeras herramientas de edición geométrica

- Selección individual de entidades desde el lienzo.
- Movimiento de la entidad seleccionada arrastrando con ratón, dedo o stylus.
- Resaltado visual de la selección.
- Eliminación de la entidad seleccionada desde el panel de propiedades.
- La selección y el movimiento operan sobre la geometría 2D interna, incluidas las entidades importadas que se hayan convertido.

Pendiente: selección múltiple, edición numérica de coordenadas y dimensiones, ajuste a rejilla, capas reales, deshacer/rehacer y pruebas automatizadas. La interacción actual es un primer editor de geometría, no un CAD paramétrico ni un sistema de cotas asociativas.


## Capas y edición numérica inicial

- Cada entidad pertenece a una capa identificada internamente.
- Capas iniciales: Geometría e Importados.
- Se puede crear una capa nueva, activarla para dibujar, ocultarla o bloquearla.
- El color de capa distingue visualmente las entidades.
- Una entidad seleccionada expone sus cuatro coordenadas internas (X1, Y1, X2, Y2) editables desde propiedades.
- Las coordenadas mostradas son unidades del lienzo SVG (800 × 500), NO milímetros ni una escala física calibrada. No deben utilizarse como cotas de fabricación.

Limitaciones pendientes: renombrar y borrar capas, mover entidades entre capas, gestión de orden/capas bloqueadas más completa, selección múltiple, cotas asociativas y sistema de unidades físicas. El historial deshacer/rehacer aún no está conectado.


## Exportación SVG inicial

- El botón de exportación genera un archivo SVG descargable con líneas, rectángulos y círculos.
- Agrupa las entidades por capa, conserva el nombre, color y visibilidad de cada capa.
- Incluye metadatos que advierten que las coordenadas exportadas son unidades del lienzo 800 × 500, no dimensiones físicas calibradas.
- No es todavía un DXF de fabricación ni un archivo CNC. Antes de usar cualquier geometría en taller hay que establecer escala/unidades reales y validar contornos.


## Precisión y cotas: estado real

Las cifras de coordenadas editables en el panel son coordenadas del lienzo SVG, no milímetros. Se han retirado las cotas de ejemplo que parecían medidas reales y los controles de unidad/longitud que todavía no tenían efecto geométrico. Las cotas asociativas, la calibración física, el sistema mm/in y las restricciones geométricas siguen pendientes. No utilizar el prototipo para liberar planos de fabricación.


## Guardado local del proyecto

- El botón Guardar proyecto almacena el documento actual en el almacenamiento local del navegador.
- Se guardan entidades 2D, capas, capa activa, material y espesor de referencia.
- Al abrir la aplicación se intenta recuperar el último documento guardado.
- Se valida la estructura básica de los datos antes de cargarlos; si el almacenamiento falla o contiene datos inválidos, se conserva un documento nuevo.
- El guardado es local a ese navegador/dispositivo. No existe todavía sincronización en la nube, gestión de varios proyectos ni control de versiones.


### Ajuste SVG de coordenadas

El importador SVG básico ahora interpreta el origen y las dimensiones del atributo viewBox, conserva la proporción del dibujo al encajarlo en el lienzo y centra el resultado. Continúan sin procesarse transformaciones SVG, grupos con estilos heredados, paths, curvas complejas, símbolos, texto y unidades físicas CSS; por ello la importación sigue siendo parcial y visual.


### Validación del lector DXF

El parser inicial ahora exige coordenadas completas y finitas para LINE, CIRCLE y ARC, y omite polilíneas con vértices incompletos. Los elementos defectuosos se informan como no interpretados en vez de convertirse silenciosamente en geometría con coordenadas cero. Las pruebas automáticas cubren estos casos.


## Interacción táctil de selección

Las entidades 2D disponen de una zona de selección invisible más amplia que su trazo visible para facilitar la selección con dedo y stylus en pantallas pequeñas. La precisión del movimiento sigue limitada a las coordenadas del lienzo; el ajuste fino y el zoom de cámara todavía están pendientes.


## Exportador SVG aislado y probado

La serialización SVG se ha extraído a `src/svg.ts`. Genera grupos por capa, conserva visibilidad y color, escapa caracteres XML en nombres y atributos, y rechaza coordenadas no finitas. La exportación sigue declarando explícitamente que las coordenadas son unidades del lienzo, no milímetros. Hay pruebas unitarias para líneas, rectángulos, círculos, capas y validación de coordenadas.


## Atajos de teclado del editor

- `V`: herramienta Seleccionar.
- `L`: herramienta Línea.
- `R`: herramienta Rectángulo.
- `C`: herramienta Círculo.
- `Supr` / `Backspace`: eliminar la entidad seleccionada.
- `Esc`: cancelar el dibujo actual y limpiar la selección.
- `Ctrl/Cmd + Z`: deshacer.
- `Ctrl/Cmd + Shift + Z` o `Ctrl/Cmd + Y`: rehacer.

Los atajos se ignoran cuando el foco está en un campo de texto, para no interferir con la edición numérica.


## Zoom del lienzo

Los controles +/− modifican el zoom visual alrededor del centro del área de dibujo, sin reescribir las coordenadas de las entidades. La conversión de puntero compensa el zoom para que dibujar, seleccionar y arrastrar sigan operando sobre las coordenadas originales del lienzo. El zoom también se puede cambiar con la rueda del ratón y restablecer al 100% desde la barra de herramientas. Todavía no hay desplazamiento panorámico (pan), zoom centrado en el cursor ni gesto pinch táctil.


## Ajuste opcional a rejilla

El editor permite activar el ajuste de los puntos inicial y final de dibujo a la rejilla menor de 20 unidades internas. Se aplica a líneas, rectángulos y círculos; la selección y el movimiento libre no se fuerzan a la rejilla. Estas unidades siguen siendo unidades de lienzo, no milímetros.


La conversión de puntero a coordenadas utiliza la matriz de transformación real del SVG cuando está disponible. Esto compensa las bandas de ajuste de aspecto y las dimensiones responsivas del lienzo, además del zoom aplicado al dibujo.


En la previsualización DXF se muestra ahora el factor de conversión de las unidades INSUNITS reconocidas a milímetros. El factor es informativo: todavía no se aplica a la geometría importada, que continúa ajustándose visualmente al lienzo. La interfaz lo indica expresamente para evitar confundir detección de unidades con calibración real.


## Archivo nativo portátil PlanoX

- Se puede exportar el documento como archivo `.planox` (JSON versionado) con entidades, capas, capa activa, material y espesor de referencia.
- El archivo `.planox` se puede volver a importar desde el selector de archivos.
- Antes de abrirlo se valida la estructura y se muestra cuántas entidades y capas contiene.
- La acción de abrir sustituye el documento que está en pantalla; el usuario debe confirmar explícitamente.
- La recuperación automática desde el almacenamiento local sigue disponible por separado.
- No se incluyen todavía imágenes de referencia, historial de deshacer, preferencias de vista ni adjuntos externos en el archivo portátil.


La validación de archivos `.planox` comprueba versión, entidades, identificadores únicos, referencias a capas, capa activa, espesor y colores hexadecimales seguros antes de permitir la sustitución del proyecto abierto.


Las propiedades de una entidad seleccionada permiten cambiarla de capa. El cambio se registra en el historial geométrico y queda reflejado en la exportación SVG por grupos.


## Conversión física DXF aislada (no conectada a la interfaz)

Se ha añadido `src/dxf-physical.ts` con `dxfToCadDocument`:

- Convierte coordenadas de líneas y círculos directamente a milímetros usando el factor de `$INSUNITS`.
- Admite todos los códigos de unidad que reconoce la función central `dxfInsUnitsToMillimeters`.
- Genera entidades en el modelo físico `CadDocument`, con identificadores y capa asignada.
- Rechaza códigos ausentes, cero o desconocidos. No estima ni inventa la escala.
- Comprueba coordenadas y radios para evitar propagar valores no finitos o inválidos.
- Dispone de pruebas unitarias para milímetros, pulgadas, unidades ausentes/desconocidas y datos inválidos.

**Importante:** este conversor está aislado y probado en código, pero todavía no está conectado al flujo de importación de `App.tsx`. La interfaz sigue ajustando el DXF al lienzo en coordenadas visuales. No mezclar todavía las coordenadas físicas convertidas con las coordenadas de pantalla. La siguiente integración debe introducir una transformación explícita entre modelo en mm y vista SVG, y migrar el guardado del proyecto de forma versionada.


## Calibración explícita de DXF sin INSUNITS (módulo aislado)

`dxfToUncalibratedShapes` permite extraer líneas y círculos en las coordenadas originales del DXF cuando el archivo no declara unidades o estas no son fiables:

- Preserva las coordenadas originales sin convertirlas a mm ni ajustarlas al lienzo.
- Rechaza coordenadas no finitas, radios inválidos, identificadores fuera del rango seguro y capas inválidas.
- La geometría resultante se puede pasar a `calibrateShapes` con dos puntos de referencia y una distancia real conocida.
- La calibración aplica una escala uniforme y traslada el primer punto al origen. No corrige rotación, perspectiva ni deformación.
- El usuario debe verificar la distancia de referencia y otras cotas del plano original.

El diálogo de importación de `App.tsx` ya ofrece campos para introducir las coordenadas originales de los dos puntos y la distancia real en mm. Al confirmar, descarga un proyecto nativo PlanoX v2 con geometría física calibrada. La selección gráfica de puntos directamente sobre una previsualización todavía está pendiente, y el editor principal aún no abre/edita geometría v2.


### Conversión DXF calibrada por dos puntos (módulo aislado)

Se ha añadido `src/dxf-calibration.ts` con `calibrateDxfToMillimeters`:

- Recibe dos puntos en coordenadas originales DXF y la distancia real conocida en mm.
- Calcula una escala uniforme y genera un `CadDocument` calibrado en mm.
- No depende de `$INSUNITS` cuando el usuario aporta una referencia física fiable.
- Rechaza puntos coincidentes, distancias no positivas, valores no finitos y DXF sin geometría compatible.
- Las pruebas verifican una línea de 100 unidades convertida a 250 mm y el escalado del radio de un círculo.

El módulo está probado pero aún no está conectado al diálogo de importación ni al editor. No se debe confundir este conversor con una calibración visual interactiva ya disponible en la aplicación.


### Reconocimiento de proyectos físicos v2 en la importación

El selector `.planox` reconoce y valida también el esquema v2. Si el proyecto contiene geometría `space: mm`, la interfaz informa de que está calibrada y valida su estructura, pero no la abre en el lienzo antiguo. La apertura y edición directa de documentos v2 queda bloqueada explícitamente hasta integrar el modelo físico con la transformación de vista; así se evita reinterpretar milímetros como píxeles.
