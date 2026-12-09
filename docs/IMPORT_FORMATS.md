# Importación, conversión y edición de archivos — PlanoX

## Objetivo
Que el usuario pueda abrir un plano que ya tiene, editarlo y guardarlo en el formato que necesite, sin obligarle a redibujarlo desde cero.

## Matriz de formatos y tratamiento

| Formato | Uso | Tratamiento previsto |
|---|---|---|
| DXF | CAD 2D / corte láser | Importación de entidades a geometría editable; conservar capas y unidades cuando existan |
| DWG | CAD 2D/3D | Importación/exportación mediante SDK o biblioteca compatible y licencia adecuada |
| SVG | Vector 2D | Importación directa de paths, líneas, círculos y textos compatibles |
| PDF vectorial | Planos e impresión | Extraer trazados y textos cuando sea posible; revisar escala |
| PDF escaneado | Plano escaneado | Colocar como imagen de fondo, calibrar escala y redibujar/vectorizar con asistencia |
| STEP | Modelos 3D | Importar sólidos para visualización y operaciones compatibles |
| IGES | Modelos 3D | Fase posterior; compatibilidad según kernel CAD |
| PNG/JPEG | Referencia visual | Fondo de referencia, calibración y trazado; no geometría CAD nativa |

## Flujo de importación
1. Seleccionar archivo desde dispositivo, nube o proyecto.
2. Detectar formato, unidades, escala, capas y versión cuando sea posible.
3. Mostrar previsualización antes de convertir.
4. Elegir unidades de trabajo y escala, con posibilidad de corregirlas.
5. Convertir a la representación geométrica interna de PlanoX.
6. Presentar un resumen con elementos importados, omitidos, sustituidos o aproximados.
7. Abrir en el editor para mover, copiar, borrar, acotar y modificar geometría compatible.
8. Guardar como proyecto PlanoX y/o exportar a otro formato.

## Reglas de seguridad y calidad
- Nunca sobrescribir el archivo original durante la importación.
- Mantener el original adjunto al proyecto como referencia de procedencia.
- Informar de pérdidas de datos, bloques explotados, fuentes sustituidas y entidades no soportadas.
- Validar dimensiones conocidas antes de fabricación.
- No convertir automáticamente un PDF escaneado en geometría exacta sin calibración y revisión humana.
- Las cotas importadas pueden ser anotaciones gráficas; comprobar si son asociativas a la geometría antes de editarlas como cotas paramétricas.

## Edición
La edición debe ser por entidad cuando el formato lo permita: seleccionar líneas, arcos, círculos, polilíneas, textos, cotas y bloques compatibles. Las entidades no convertibles se conservan como referencia bloqueada o se señalan en el informe.
