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
- `validateCadDocument` comprueba calibración, IDs, coordenadas, radios y datos externos mal formados sin asumir que el JSON importado ya cumple los tipos de TypeScript.
- `cadShapeToProjectShape` permite una conversión de compatibilidad hacia la representación visual antigua.

## Transformación física → lienzo

`src/model-viewport.ts` añade una proyección independiente del editor:

- Calcula límites físicos, ajusta el documento al área disponible con escala uniforme y centra la geometría.
- Convierte coordenadas del mundo (Y positivo hacia arriba) a SVG (Y positivo hacia abajo).
- Escala los radios con el mismo factor que las coordenadas.
- No modifica el documento CAD en mm y valida dimensiones/márgenes del lienzo.
- Incluye tratamiento de documentos vacíos y geometría puntual para evitar divisiones por cero.

Esta capa es un puente probado entre modelo y representación, pero todavía no está conectada al estado React de `App.tsx`. Las entidades que el editor crea y modifica siguen usando coordenadas internas del lienzo.

## Límites actuales

El modelo todavía no es la fuente única del estado del editor ni está integrado en el guardado .planox. La importación DXF sigue creando geometría visual ajustada al lienzo; el conversor DXF físico es un módulo aislado. La importación SVG tampoco aplica unidades físicas. La transformación de vista no calibra por sí sola dibujos con escala desconocida.

La calibración actual es una transformación uniforme de escala y traslación. Es adecuada como primer paso para dibujos planos cuya relación de aspecto ya sea correcta. No debe utilizarse para corregir escaneos inclinados o deformados.

## Siguiente integración obligatoria

1. Mantener el modelo en mm como fuente única; derivar las coordenadas SVG de pantalla mediante la transformación de vista.
2. Persistir geometría física y estado de calibración en un esquema .planox versionado, manteniendo migración de proyectos anteriores.
3. Importar DXF aplicando INSUNITS cuando sea válido y manteniendo el documento sin calibrar cuando falte la unidad.
4. Añadir calibración interactiva mediante dos puntos seleccionados y una distancia introducida por el usuario.
5. Mostrar dimensiones físicas y tolerancias; comprobar con archivos de referencia conocidos.
6. Evitar exportaciones de fabricación hasta que la escala esté validada.

## Seguridad de fabricación

La calibración no sustituye la verificación de cotas en el plano original ni la prueba del archivo en el software de la máquina. El prototipo no debe declarar una geometría como lista para CNC.
