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

El núcleo físico y sus operaciones están implementados y probados como módulos independientes. **Todavía no están conectados al estado React de `App.tsx`**: el lienzo actual continúa dibujando, seleccionando, moviendo y guardando entidades legacy en coordenadas internas de lienzo. Por tanto, las cotas del panel actual no deben interpretarse como medidas físicas.

Los proyectos `.planox` v2 distinguen explícitamente `geometry.space = "mm"` de `legacy-canvas`. La importación valida un proyecto físico v2, pero la interfaz aún no permite abrirlo para editarlo. La migración v1 conserva las coordenadas antiguas sin asignarles milímetros por suposición.

## Importación y calibración

La calibración DXF permite seleccionar dos puntos mediante coordenadas originales DXF e introducir su distancia real en mm. El resultado se guarda como proyecto v2 físico. La selección gráfica de puntos sobre la previsualización todavía no está disponible.

La importación DXF visual al lienzo legacy y la importación SVG básica no constituyen geometría física calibrada. Cuando DXF no tiene unidades fiables, se exige calibración explícita. No se debe inferir escala desde el tamaño de previsualización.

## Siguientes pasos obligatorios

1. Conectar `CadDocument` al estado React como fuente única cuando el proyecto sea físico.
2. Proyectar desde mm al SVG y convertir cada puntero de pantalla a mundo usando la transformación inversa.
3. Mantener historial undo/redo sobre documentos físicos completos.
4. Abrir/guardar proyectos v2 sin convertir mm a coordenadas legacy.
5. Mostrar coordenadas y cotas calculadas directamente desde el modelo físico.
6. Añadir calibración interactiva por selección de dos puntos.
7. Validar impresión A4 1:1, DXF y geometría con archivos de referencia antes de habilitar fabricación.

## Seguridad de fabricación

La calibración no sustituye la verificación de cotas en el plano original ni la prueba del archivo en el software de la máquina. No hay todavía postprocesadores CNC ni validación en máquinas reales. El prototipo no debe declarar una geometría como lista para CNC.
