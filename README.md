# PlanoX

Software CAD/CAM multiplataforma para diseño de chapa metálica, corte láser y plegado.

## Visión
PlanoX reúne en una interfaz moderna y clara las herramientas para dibujar piezas 2D, preparar geometría de corte láser, diseñar piezas plegadas, visualizar modelos 3D y generar planos técnicos listos para revisión e impresión.

## Decisiones de producto
- **Marca:** PlanoX.
- **Interfaz:** tema claro, blanco/gris con azul eléctrico.
- **Plataformas objetivo:** Windows, macOS, Android, iPhone y iPad.
- **Áreas principales:** corte láser y plegadora, con la misma prioridad.
- **Entrada:** ratón/teclado, pantalla táctil, dedo y lápiz digital (Apple Pencil, S Pen y stylus compatibles).
- **Unidades iniciales:** milímetros.
- **Salidas previstas:** PDF, DXF, SVG, STEP y, según compatibilidad/licencias, DWG.

## MVP
1. Espacio de trabajo responsive.
2. Dibujo 2D con líneas, rectángulos y círculos.
3. Entrada de geometría con puntero unificado (ratón, touch y pen).
4. Medidas numéricas y cotas básicas.
5. Selector de flujo: corte láser / plegadora.
6. Panel de material y espesor.
7. Vista previa de pieza y composición de plano.
8. Base para impresión y exportación.

## Arquitectura inicial
El primer prototipo se construye como aplicación web con React, TypeScript y Vite. Esta base permite validar la experiencia en escritorio y móvil; más adelante se podrá empaquetar para escritorio y móvil y conectar un motor geométrico CAD y exportadores industriales.

## Consideraciones de fabricación
Un DXF geométrico no equivale por sí solo a un programa CNC listo para cualquier máquina. La generación de código de máquina requerirá postprocesadores específicos por fabricante, modelo y configuración, además de validación en taller.

## Desarrollo
Consulta `docs/ROADMAP.md` y `docs/PRODUCT_SPEC.md`.
