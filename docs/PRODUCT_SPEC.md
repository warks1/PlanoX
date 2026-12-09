# Especificación funcional — PlanoX

## Usuarios
Personal de oficina técnica, plegadores, operadores de láser y responsables de fabricación de empresas de metal.

## Modos de trabajo
### Corte láser
Geometría plana 2D, contorno exterior e interiores, agujeros, ranuras, cotas de fabricación, capas de corte/marcado y exportación vectorial.

### Plegadora
Pieza plegada, material, espesor, radio interior, ángulos, factor K, desarrollo, líneas de plegado, secuencia y representación 3D.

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
No se considera todavía un CAD paramétrico de producción, un solucionador completo de chapa, nesting industrial ni generación CNC universal.
