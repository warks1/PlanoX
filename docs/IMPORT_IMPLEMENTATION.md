# Estado de implementación de importación

## Disponible en el prototipo

- Selector de archivos desde el editor.
- Lectura de SVG en el navegador.
- Conversión inicial de elementos SVG básicos: `rect`, `line` y `circle`.
- Incorporación de esas entidades al lienzo 2D.
- Mensaje de resultado y advertencia para comprobar unidades, escala y dimensiones.
- Los formatos no implementados se identifican sin alterar el documento actual.

## Pendiente

- SVG: rutas (`path`), transformaciones, grupos, estilos, arcos, texto, cotas y capas.
- DXF: lectura de entidades, capas, bloques, unidades y escala.
- PDF vectorial y PDF escaneado.
- DWG mediante SDK con licencia adecuada.
- STEP/IGES para geometría 3D.
- Previsualización aislada con selección de entidades antes de confirmar la importación.
- Pruebas automatizadas con archivos de muestra y validación de escala.

## Limitaciones importantes

La conversión SVG actual es una primera prueba funcional, no un importador CAD completo. Los atributos de transformación, viewBox complejo, unidades físicas y geometrías curvas no están resueltos todavía. No debe utilizarse como fuente directa de fabricación sin revisar y validar el plano.
