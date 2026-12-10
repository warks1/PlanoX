# Hoja de ruta PlanoX

## Etapa 0 — Fundamentos (actual)
- [x] Repositorio y definición del producto.
- [x] Identidad visual clara azul/blanco.
- [x] Base React + TypeScript + Vite.
- [x] Primer prototipo interactivo de dibujo (alcance limitado; no CAD industrial).

## Etapa 1 — Editor 2D e importación esencial
- [x] Herramientas iniciales de línea, rectángulo y círculo.
- [x] Selección individual, movimiento por arrastre y eliminación de entidades.
- [ ] Herramientas de arco nativo y recorte.
- [x] Ajuste opcional a rejilla menor de 20 unidades internas.
- [x] Zoom con botones y rueda del ratón, sin alterar coordenadas.
- [x] Restricción horizontal/vertical de líneas con Shift y cuadrados con Shift en el editor físico.
- [x] Snap geométrico configurable en mm para dibujo y arrastre; entrada numérica conserva precisión sin redondeo.
- [x] Cotas asociativas en mm para longitud de línea, ancho/alto de rectángulo y diámetro de círculo; edición de la cota modifica la geometría y la medida se recalcula al cambiar la entidad.
- [x] Representación gráfica inicial de cotas con líneas, auxiliares, flechas y etiquetas; pendiente normalización ISO completa, tolerancias y colocación manual.
- [ ] Tolerancias dimensionales, restricciones combinadas y detección de contradicciones.
- [ ] Comprobaciones dimensionales antes de guardar/exportar/imprimir; nunca usar píxeles como fuente de cotas.
- [x] Capas básicas: crear, activar, ocultar, bloquear y asignar entidades.
- [x] Gestión inicial de capas en el editor físico: crear, renombrar, cambiar color/visibilidad/bloqueo y eliminar únicamente capas vacías; los cambios se incluyen en el archivo `.planox` exportado.
- [x] Deshacer/rehacer básico para cambios geométricos.
- [x] Guardado local y archivo portátil .planox con validación.
- [x] Selección múltiple con Shift+clic y desplazamiento conjunto en mm; respeta entidades bloqueadas, capas e historial undo/redo.
- [x] Edición numérica de coordenadas internas X1/Y1/X2/Y2 (unidades de lienzo).
- [x] Núcleo geométrico inicial en mm con calibración uniforme y validación.
- [x] Editor físico v2 inicial: dibujo, selección, movimiento y edición numérica en mm.
- [x] Transformación explícita mm ↔ SVG y zoom visual independiente de las dimensiones.
- [x] Historial undo/redo y eliminación para el editor físico inicial.
- [x] Apertura de proyectos físicos v2, guardado local y exportación `.planox`.
- [x] Conversión aislada de DXF a geometría física en mm cuando INSUNITS es conocido (no integrada en el editor).
- [x] Proyección física mm → lienzo con escala uniforme, inversión de Y y ajuste a área visible; conectada al editor físico v2.
- [x] Esquema nativo v2 con espacio geométrico explícito y migración segura v1 → legacy-canvas (módulo aislado).
- [x] Extracción de coordenadas DXF originales para calibración manual cuando INSUNITS falta.
- [x] Calibración DXF mediante dos puntos y distancia real en mm; exportación desde el diálogo de importación a proyecto físico PlanoX v2.
- [ ] Selección gráfica de los dos puntos directamente sobre una previsualización DXF.
- [x] Integración inicial del esquema v2 y el modelo en mm como fuente única del editor físico; quedan pendientes las herramientas CAD avanzadas.
- [x] Importación inicial parcial SVG básico y DXF ASCII con previsualización.
- [ ] Completar importación SVG/DXF, curvas, bloques, transformaciones, unidades y preservación de capas originales.
- Importar PDF vectorial como geometría cuando sea posible; PDF escaneado e imágenes como fondo calibrable.
- Informe de importación, detección de unidades/escala y avisos de elementos no compatibles.
- [x] Selección y dibujo con dedo/stylus; zonas de selección ampliadas.
- [ ] Gestos táctiles: pan con dos dedos y zoom pinch.

## Etapa 2 — Chapa y plegado
- Catálogo editable de materiales y espesores.
- Radio interior, factor K y tabla de plegado.
- Cálculo de desarrollo configurable y verificable.
- Modelo 3D plegado y desplegado.
- Lista de operaciones y secuencia de plegado.
- Aplicar operaciones de chapa a geometría importada compatible.

## Etapa 3 — Corte láser y formatos CAD avanzados
- Geometría interior/exterior, lead-ins y marcado por capas.
- Comprobación de contornos abiertos y geometrías duplicadas.
- Nesting y estimación de aprovechamiento.
- [x] Exportación SVG básica por capas (unidades internas de lienzo; sin calibración física).
- [x] Exportación/importación del formato nativo .planox v1 y esquema físico v2.
- [ ] Exportación DXF con escala y unidades físicas explícitas.
- Importación/exportación DWG con biblioteca y licencias adecuadas.
- Importación STEP (y posteriormente IGES) para referencia y edición 3D compatible.

## Etapa 4 — Planos y documentación
- Vistas ortogonales, isométricas, sección y detalle.
- Cotas generales, de fabricación y de plegado.
- Cajetín, revisiones, formatos A4/A3/A2 y escalas.
- [x] Planificador geométrico de páginas A4 a escala 1:1 con orientación, márgenes, solape y mosaico; pendiente de conectarlo al PDF/impresión.
- [ ] Generar páginas PDF 1:1 desde las ventanas físicas del planificador, con marcas de unión, identificación y regla de comprobación.
- [ ] Previsualización de impresión con márgenes, orientación, escala 100 % y aviso contra «ajustar a página».
- [ ] Bloquear impresión 1:1 si no hay calibración física fiable; no aplicar reducción automática.
- [ ] Validar PDF exportado y medir regla de control impresa en distintas impresoras/controladores.

## Etapa 5 — Multiplataforma y producción
- PWA instalable para validación móvil.
- Aplicaciones de escritorio y móviles empaquetadas.
- Sincronización, trabajo offline y control de versiones.
- Postprocesadores CNC específicos por máquina y pruebas en entorno seguro.

## Criterios de calidad
- Las cotas deben representar geometría real, no ser decoración.
- Las unidades y escala deben permanecer explícitas.
- La importación debe conservar el original y reportar pérdidas o entidades no compatibles.
- No declarar un archivo como listo para máquina sin validar formato, tecnología y postprocesador.
- Probar entrada táctil con dedo y stylus en dispositivos reales.
