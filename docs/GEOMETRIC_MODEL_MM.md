# Modelo geométrico físico de PlanoX

## Objetivo

El modelo de fabricación debe utilizar milímetros como unidad canónica. El zoom, el tamaño del lienzo y la resolución de pantalla son transformaciones de visualización y nunca deben modificar las dimensiones físicas.

## Implementación inicial

`src/model.ts` introduce un primer núcleo geométrico independiente de React:

- `CadDocument` declara explícitamente la unidad `mm` y la versión de esquema.
- `CadShape` representa líneas, rectángulos y círculos con coordenadas físicas.
- `calibrateShapes` calcula una escala a partir de dos puntos de referencia y una distancia real conocida.
- El primer punto de referencia se convierte en el origen; se conserva la orientación de los ejes.
- Los radios de los círculos se convierten con el mismo factor de escala.
- `validateCadDocument` comprueba calibración, IDs, coordenadas y radios.
- `cadShapeToProjectShape` permite una conversión de compatibilidad hacia la representación visual antigua.

## Límites actuales

Este módulo todavía no está conectado al estado del editor ni al importador DXF/SVG. No cambia el comportamiento de la interfaz, el guardado .planox ni la exportación SVG existentes. Tampoco resuelve automáticamente rotación, sesgo, perspectiva, unidades ausentes o geometría deformada.

La calibración actual es una transformación uniforme de escala y traslación. Es adecuada como primer paso para dibujos planos cuya relación de aspecto ya sea correcta. No debe utilizarse para corregir escaneos inclinados o deformados.

## Siguiente integración obligatoria

1. Añadir estado de calibración al documento y persistirlo en un nuevo esquema versionado.
2. Mantener el modelo en mm como fuente única; derivar las coordenadas SVG de pantalla mediante una transformación de vista.
3. Importar DXF aplicando INSUNITS cuando sea válido y manteniendo el documento sin calibrar cuando falte la unidad.
4. Añadir calibración interactiva mediante dos puntos seleccionados y una distancia introducida por el usuario.
5. Mostrar dimensiones físicas y tolerancias; comprobar con archivos de referencia conocidos.
6. Evitar exportaciones de fabricación hasta que la escala esté validada.

## Seguridad de fabricación

La calibración no sustituye la verificación de cotas en el plano original ni la prueba del archivo en el software de la máquina. El prototipo no debe declarar una geometría como lista para CNC.
