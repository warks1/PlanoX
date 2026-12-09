# PlanoX

Software CAD/CAM multiplataforma para diseño de chapa metálica, corte láser y plegado.

## Visión
PlanoX reúne en una interfaz moderna y clara las herramientas para dibujar piezas 2D, editar planos importados, preparar geometría de corte láser, diseñar piezas plegadas, visualizar modelos 3D y generar planos técnicos listos para revisión e impresión.

## Decisiones de producto
- **Marca:** PlanoX.
- **Interfaz:** tema claro, blanco/gris con azul eléctrico.
- **Plataformas objetivo:** Windows, macOS, Android, iPhone y iPad.
- **Áreas principales:** corte láser y plegadora, con la misma prioridad.
- **Entrada:** ratón/teclado, pantalla táctil, dedo y lápiz digital (Apple Pencil, S Pen y stylus compatibles).
- **Edición de archivos existentes:** importar, convertir y editar planos 2D/3D.
- **Formatos prioritarios:** DXF, DWG (según biblioteca/licencia), SVG, PDF, STEP y posteriormente IGES; PNG/JPEG como referencia.
- **Unidades iniciales:** milímetros.
- **Salidas previstas:** PDF, DXF, SVG, STEP y, según compatibilidad/licencias, DWG.

## MVP — estado del prototipo
Implementado inicialmente:
- Espacio de trabajo responsive.
- Dibujo 2D de líneas, rectángulos y círculos con ratón, touch y pen.
- Selección, movimiento y borrado de entidades.
- Capas básicas con crear, activar, ocultar y bloquear.
- Edición de coordenadas internas del lienzo.
- Deshacer/rehacer básico para cambios geométricos.
- Guardado y recuperación local del proyecto en el navegador.
- Exportación e importación de proyectos portátiles `.planox` con validación de estructura.
- Núcleo geométrico físico en mm con calibración, validación y operaciones de edición inmutables.
- Editor físico inicial para proyectos `.planox` v2 calibrados: dibujo, selección, movimiento, edición numérica, medidas derivadas, deshacer/rehacer y zoom independiente de la escala física.
- Guardado local y exportación de proyectos físicos v2; recuperación del último proyecto físico guardado al iniciar.
- Importación parcial de SVG básico y DXF ASCII.
- Exportación SVG vectorial agrupada por capas.

Pendiente:
- Cotas asociativas, restricciones geométricas, snapping con rejilla física y selección múltiple.
- Pruebas manuales del editor físico con cotas asociativas editables con ratón, pantallas táctiles y stylus.
- Calibración gráfica DXF y comprobaciones dimensionales antes de fabricación.
- Importación completa de SVG/DXF y formatos DWG, PDF y STEP.
- Motor geométrico CAD, modelo 3D paramétrico y funciones reales de plegado/láser.
- Exportación DXF de fabricación, PDF técnico, postprocesadores CNC y validación de máquina.

## Calidad y pruebas
La auditoría de dependencias, la compilación y las pruebas unitarias se ejecutan en GitHub Actions. La última ejecución de código (48264570328) superó 76 pruebas, auditoría de dependencias, type-check y build. El editor legacy sigue utilizando coordenadas internas de lienzo; el editor físico v2 trabaja en mm solo cuando el proyecto está calibrado. Las pruebas manuales en navegador, táctil y stylus siguen pendientes.

## Arquitectura inicial
El primer prototipo se construye como aplicación web con React, TypeScript y Vite. Esta base permite validar la experiencia en escritorio y móvil; más adelante se podrá empaquetar para escritorio y móvil y conectar un motor geométrico CAD y exportadores industriales.

## Consideraciones de importación y fabricación
La conversión entre formatos puede perder información cuando los formatos no comparten las mismas capacidades. PlanoX conservará el original, mostrará un informe de importación y permitirá revisar unidades, escala y entidades no compatibles. Un DXF geométrico no equivale por sí solo a un programa CNC listo para cualquier máquina: la generación de código requerirá postprocesadores específicos y validación en taller.

## Desarrollo
Consulta `docs/ROADMAP.md`, `docs/PRODUCT_SPEC.md`, `docs/IMPORT_FORMATS.md`, `docs/GEOMETRIC_MODEL_MM.md` y `docs/TEST_PLAN.md`.
