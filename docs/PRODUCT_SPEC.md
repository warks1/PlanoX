# Especificación funcional — PlanoX

## Usuarios
Personal de oficina técnica, plegadores, operadores de láser y responsables de fabricación de empresas de metal.

## Modos de trabajo
### Corte láser
Geometría plana 2D, contorno exterior e interiores, agujeros, ranuras, cotas de fabricación, capas de corte/marcado y exportación vectorial.

### Plegadora
Pieza plegada, material, espesor, radio interior, ángulos, factor K, desarrollo, líneas de plegado, secuencia y representación 3D.

## Importación y edición de planos existentes
La importación y edición de planos de terceros es una función central del producto, no un simple visor.

- Abrir planos existentes, inspeccionarlos y editarlos dentro del espacio de trabajo de PlanoX.
- Formatos prioritarios 2D: DXF, DWG (mediante biblioteca compatible/licenciada), SVG y PDF.
- Formatos prioritarios 3D: STEP y, en una fase posterior, IGES.
- Admitir imágenes PNG/JPEG como referencia de fondo para calcar o redibujar; no presentarlas como geometría CAD editable automáticamente.
- Convertir/importar un archivo a un formato interno editable cuando el formato original no sea directamente editable.
- Mantener el archivo original intacto y trabajar sobre una copia/proyecto convertido, con opción de exportar al formato de destino.
- En PDF vectorial, intentar recuperar líneas, curvas y textos; en PDF escaneado, ofrecerlo como fondo y herramientas de escala/calibración y redibujado. La vectorización automática será asistida y requerirá revisión.
- En la medida que el formato lo permita, conservar capas, colores, tipos de línea, bloques, textos, cotas, unidades, escala y referencias.
- Mostrar un informe de importación: elementos convertidos, elementos no compatibles, fuentes sustituidas, escalas/unidades detectadas y advertencias.
- Permitir asignar o corregir unidades y escala antes de confirmar la conversión.
- Detectar geometría duplicada, contornos abiertos, entidades fuera de plano y elementos no soportados.
- No prometer conversión perfecta entre formatos con capacidades distintas; informar de pérdidas y permitir revisar antes de guardar.

## Interacción
- Ratón y teclado: selección precisa, atajos y entrada numérica.
- Pantalla táctil: dibujo y manipulación con dedo.
- Stylus: entrada de precisión y rechazo de palma cuando el dispositivo lo soporte.
- Pointer Events como abstracción común; distinguir pointerType (mouse, touch, pen).
- En táctil, reservar gesto de dos dedos para desplazar/zoom y un dedo para dibujar o seleccionar según herramienta activa.

## Plano técnico
Vistas 2D/3D seleccionables, acotación general y específica por proceso, material, espesor, referencia, revisión, escala y cajetín.

## Exportación
PDF para documentación; DXF/SVG para geometría 2D; STEP para intercambio 3D. DWG depende de librerías y licencias compatibles. Los formatos de máquina requieren postprocesadores específicos.

## No objetivos del primer prototipo
No se considera todavía un CAD paramétrico de producción, un solucionador completo de chapa, nesting industrial ni generación CNC universal. La importación y edición real de formatos CAD se implementará por etapas y dependerá de bibliotecas geométricas compatibles.
