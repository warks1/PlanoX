# Modelo geométrico físico de PlanoX

## Objetivo

El modelo de fabricación utiliza milímetros como unidad canónica. El zoom, el tamaño del lienzo y la resolución de pantalla son transformaciones de visualización y nunca deben modificar las dimensiones físicas.

## Núcleo físico

`src/model.ts` define `CadDocument` y `CadShape` para líneas, rectángulos y círculos en mm. Incluye calibración uniforme mediante una distancia conocida y validación defensiva de documentos importados.

`src/model-edit.ts` incorpora operaciones inmutables sobre ese modelo:

- Desplazamiento de entidades por incrementos X/Y en mm.
- Edición de coordenadas numéricas en mm, con campos válidos según el tipo de entidad.
- Alta y borrado con validación de IDs, radios y coordenadas.
- Conservación del documento original: las operaciones devuelven un documento nuevo y validado.

Estas operaciones son el núcleo de edición física, no una conversión de coordenadas de pantalla.

## Transformación física ↔ vista

`src/geometry.ts` proporciona `worldToScreen` y `screenToWorld`. El sistema de mundo usa Y positivo hacia arriba; SVG usa Y positivo hacia abajo.

`src/model-viewport.ts` calcula una proyección uniforme que ajusta y centra el documento, transforma las entidades y escala los radios sin modificar el modelo en mm. Las transformaciones y operaciones físicas tienen pruebas unitarias independientes.

## Estado de integración con la interfaz

`src/PhysicalCadEditor.tsx` ya permite abrir y editar proyectos `.planox` v2 con `geometry.space = "mm"` sin convertir la geometría maestra a píxeles:

- Proyección mm → SVG y transformación inversa de puntero SVG → mm; zoom solo visual.
- Dibujo de líneas, rectángulos y círculos, selección y desplazamiento con ratón, dedo o stylus mediante Pointer Events.
- Edición numérica de coordenadas y radio en mm, borrado y medidas derivadas (longitud, ancho/alto y diámetro).
- Deshacer/rehacer para edición numérica, dibujo, borrado y desplazamiento.
- Guardado local v2 y exportación `.planox`; recuperación del último proyecto físico local al iniciar.

El editor legacy sigue existiendo para proyectos v1 y documentos `legacy-canvas`. Los dos espacios no se mezclan. La transformación de vista se fija a partir de la geometría inicial de la sesión para evitar que el encuadre cambie mientras se arrastra una entidad. El editor incorpora snap geométrico configurable en mm (1 mm por defecto), aplicable al posicionamiento mediante puntero durante dibujo y arrastre. El snap está separado de la rejilla SVG decorativa y puede desactivarse; la edición numérica directa no se redondea. Con Shift, las líneas se restringen al eje horizontal o vertical dominante y los rectángulos se convierten en cuadrados. El documento admite cotas asociativas opcionales y compatibles con proyectos físicos existentes: longitud de línea, ancho/alto de rectángulo y diámetro de círculo. Las cotas referencian IDs de entidades, derivan el valor directamente de la geometría y permiten editar el valor objetivo para modificar la geometría en mm. Al borrar una entidad, se eliminan sus cotas para evitar referencias huérfanas.

La integración acaba de incorporarse y requiere completar CI y pruebas manuales en navegador, tablet y dispositivos con stylus antes de considerarla validada para trabajo de taller.

## Importación y calibración

La calibración DXF permite seleccionar dos puntos mediante coordenadas originales DXF e introducir su distancia real en mm. El resultado se guarda como proyecto v2 físico. La selección gráfica de puntos sobre la previsualización todavía no está disponible.

La importación DXF visual al lienzo legacy y la importación SVG básica no constituyen geometría física calibrada. Cuando DXF no tiene unidades fiables, se exige calibración explícita. No se debe inferir escala desde el tamaño de previsualización.

## Siguientes pasos obligatorios

1. Añadir pruebas de integración de eventos del editor físico y persistencia local v2.
2. Completar restricciones geométricas (ángulos, tangencias y relaciones entre entidades) y pruebas de interacción del snap físico.
3. Ampliar las cotas asociativas con tolerancias, restricciones combinadas y comprobaciones dimensionales; validar la colocación gráfica y legibilidad de anotaciones.
4. Permitir edición segura de capas y selección múltiple en documentos físicos.
5. Añadir calibración interactiva por selección de dos puntos en la previsualización DXF.
6. Validar impresión A4 1:1, DXF y geometría con archivos de referencia antes de habilitar fabricación.

## Seguridad de fabricación

La calibración no sustituye la verificación de cotas en el plano original ni la prueba del archivo en el software de la máquina. No hay todavía postprocesadores CNC ni validación en máquinas reales. El prototipo no debe declarar una geometría como lista para CNC.
