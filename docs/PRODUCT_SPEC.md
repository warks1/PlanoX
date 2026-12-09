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

## Impresión A4 a escala 1:1 y mosaico
PlanoX ofrecerá una impresión de plantilla física a tamaño real. El papel será DIN A4 (210 × 297 mm), con orientación automática o seleccionable y un área imprimible configurable según los márgenes reales de la impresora.

- Si la pieza completa cabe en el área imprimible de una hoja, se prepara una plantilla 1:1 de una sola página.
- Si no cabe, se divide en un mosaico de varias hojas A4 manteniendo escala 1:1 en todas ellas. Nunca se reduce la pieza para hacerla caber.
- El planificador calcula filas, columnas, orden de lectura, ventanas físicas en mm y un solape configurable entre hojas para facilitar el montaje.
- Cada hoja deberá incluir identificación del trabajo, posición en el mosaico, marcas de registro/unión y referencias de orientación; el contorno no debe quedar tapado.
- La previsualización indicará dimensiones reales, orientación, márgenes, número de hojas y solape. El usuario podrá revisar el mosaico antes de imprimir.
- La impresión debe usar tamaño real / 100 % y desactivar «ajustar a página», «encoger páginas grandes» y cualquier reescalado automático del visor/controlador.
- Incluir una regla de comprobación (por ejemplo, 100 mm) para medir después de imprimir y detectar reescalado del controlador.
- La impresión 1:1 se bloqueará si el documento no está calibrado o sus unidades físicas no son fiables.
- La geometría maestra no se modifica al preparar páginas; solo se calculan ventanas de impresión en mm.
- La escala 1:2 u otras escalas reducidas pueden ofrecerse como plano de referencia, pero nunca etiquetarse como plantilla 1:1.
- La configuración de software no garantiza por sí sola el tamaño físico final: se debe verificar el PDF y medir la regla de control impresa.

## Exportación
PDF para documentación; DXF/SVG para geometría 2D; STEP para intercambio 3D. DWG depende de librerías y licencias compatibles. Los formatos de máquina requieren postprocesadores específicos.

## No objetivos del primer prototipo
No se considera todavía un CAD paramétrico de producción, un solucionador completo de chapa, nesting industrial ni generación CNC universal. La importación y edición real de formatos CAD se implementará por etapas y dependerá de bibliotecas geométricas compatibles.
