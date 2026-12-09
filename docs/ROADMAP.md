# Hoja de ruta PlanoX

## Etapa 0 — Fundamentos (actual)
- [x] Repositorio y definición del producto.
- [x] Identidad visual clara azul/blanco.
- [x] Base React + TypeScript + Vite.
- [ ] Primer prototipo interactivo de dibujo.

## Etapa 1 — Editor 2D
- Herramientas de línea, rectángulo, círculo, arco y recorte.
- Rejilla, ajuste (snap), restricciones horizontales/verticales.
- Cotas asociativas y entrada numérica exacta.
- Deshacer/rehacer, selección múltiple y capas.
- Gestos táctiles: pan con dos dedos, zoom, selección y dibujo con uno.

## Etapa 2 — Chapa y plegado
- Catálogo editable de materiales y espesores.
- Radio interior, factor K y tabla de plegado.
- Cálculo de desarrollo configurable y verificable.
- Modelo 3D plegado y desplegado.
- Lista de operaciones y secuencia de plegado.

## Etapa 3 — Corte láser
- Geometría interior/exterior, lead-ins y marcado por capas.
- Comprobación de contornos abiertos y geometrías duplicadas.
- Nesting y estimación de aprovechamiento.
- Exportación DXF/SVG con escala y unidades explícitas.

## Etapa 4 — Planos y documentación
- Vistas ortogonales, isométrica, sección y detalle.
- Cotas generales, de fabricación y de plegado.
- Cajetín, revisiones, formatos A4/A3/A2 y escalas.
- PDF imprimible y plantillas por cliente.

## Etapa 5 — Multiplataforma y producción
- PWA instalable para validación móvil.
- Aplicaciones de escritorio y móviles empaquetadas.
- Sincronización, trabajo offline y control de versiones.
- Postprocesadores CNC específicos por máquina y pruebas en entorno seguro.

## Criterios de calidad
- Las cotas deben representar geometría real, no ser decoración.
- Las unidades y escala deben permanecer explícitas.
- No declarar un archivo como listo para máquina sin validar formato, tecnología y postprocesador.
- Probar entrada táctil con dedo y stylus en dispositivos reales.
