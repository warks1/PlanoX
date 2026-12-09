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

## Plano técnico y precisión dimensional
Las cotas y medidas son información de fabricación y deben derivarse siempre de la geometría física maestra en milímetros; nunca deben ser textos decorativos ni calcularse desde píxeles o coordenadas de pantalla.

- Mantener una única fuente geométrica en mm y conversiones explícitas entre espacio físico, vista y papel.
- Cotas asociativas: actualizar valor y posición al modificar la geometría; distinguir cotas conducidas (medición) y cotas controladas (restricciones), sin permitir contradicciones silenciosas.
- Entrada numérica con unidades explícitas, precisión decimal configurable y reglas de redondeo documentadas. No redondear la geometría interna para mostrar una cota más cómoda.
- Verificar cierres, radios, diámetros, ángulos, distancias, paralelismo/perpendicularidad y tolerancias cuando correspondan; señalar cotas redundantes, incompatibles o fuera de tolerancia.
- Mostrar unidad, escala, tolerancia y estado de calibración. Los planos importados sin unidades fiables no pueden presentarse como dimensionalmente verificados hasta calibrarlos.
- Antes de imprimir o exportar, ejecutar una comprobación de cotas, escala, límites de página, unidades y geometría; mostrar errores y advertencias concretos.

## Impresión a escala real en A4
Además de los planos técnicos habituales, ofrecer una impresión de plantilla física de la pieza a escala 1:1 cuando toda la geometría que se debe representar quepa en el área imprimible de una hoja DIN A4 (210 × 297 mm), teniendo en cuenta márgenes, orientación y espacio requerido por marcas o referencias.

- Ofrecer una salida separada de plantilla 1:1, sin cajetín ni cotas que tapen el contorno; permitir incluir referencias mínimas de identificación y orientación.
- Calcular el encaje con el área imprimible configurada, no asumir que la impresora puede imprimir hasta el borde.
- En el diálogo de impresión, fijar tamaño de papel A4, escala 100 % / tamaño real y desactivar opciones del controlador como «ajustar a página» o «encoger páginas grandes».
- Mostrar una previsualización con dimensiones físicas y aviso explícito si el controlador o el visor puede reescalar.
- Incluir una línea/regla de comprobación (por ejemplo, 100 mm) para verificar la escala con una regla después de imprimir.
- Si la pieza no cabe a 1:1, no reducirla silenciosamente: informar de las dimensiones que exceden el área imprimible y ofrecer el plano técnico a escala reducida o una futura impresión mosaico en varias hojas.
- La escala 1:2 u otras escalas reducidas pueden ofrecerse como planos de referencia, pero nunca etiquetarse como plantilla 1:1.
- La impresión 1:1 solo se considerará válida después de comprobar el PDF generado y la escala real de impresión; la configuración de software por sí sola no garantiza el comportamiento del controlador o impresora.

## Exportación
PDF para documentación; DXF/SVG para geometría 2D; STEP para intercambio 3D. DWG depende de librerías y licencias compatibles. Los formatos de máquina requieren postprocesadores específicos.

## No objetivos del primer prototipo
No se considera todavía un CAD paramétrico de producción, un solucionador completo de chapa, nesting industrial ni generación CNC universal. La importación y edición real de formatos CAD se implementará por etapas y dependerá de bibliotecas geométricas compatibles.
