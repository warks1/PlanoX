# PlanoX — modelo geométrico objetivo

## Problema que debe resolver la siguiente fase

El prototipo actual almacena X1/Y1/X2/Y2 en unidades del lienzo SVG de 800 × 500. Esa representación sirve para validar interacción, pero no puede ser la fuente de verdad para fabricación: el zoom, tamaño de pantalla o ajuste visual de un archivo importado no deben alterar las dimensiones físicas.

## Decisión de arquitectura

Separar siempre tres espacios:

1. **Modelo (mundo):** coordenadas geométricas en milímetros, independientes de pantalla.
2. **Vista (pantalla):** transformación de cámara entre milímetros y píxeles; incluye zoom, desplazamiento y origen.
3. **Origen de importación:** unidad y transformación aplicadas al archivo original, con calibración explícita cuando falten unidades o escala.

El modelo geométrico es la fuente de verdad. Nunca guardar geometría de fabricación en coordenadas de pantalla.

## Tipos geométricos iniciales

- Línea: dos puntos (x, y).
- Rectángulo: dos esquinas o contorno de cuatro segmentos.
- Círculo: centro y radio.
- Arco: centro, radio, ángulo inicial y final, sentido.
- Polilínea: lista ordenada de vértices; bulge/segmentos curvos en fase posterior.
- Más adelante: spline, elipse y entidades de chapa paramétrica.

Cada entidad debe incluir ID estable, tipo, layerId, estilo y metadatos de procedencia.

## Transformaciones

- Conversión de unidades de origen a milímetros: in → 25,4; cm → 10; m → 1000; mm → 1.
- Conversión de mundo a pantalla: aplicar zoom y traslación de cámara; invertir eje Y solo en el adaptador de renderizado si el modelo usa Y positivo hacia arriba.
- Importación con unidad desconocida: mantener estado needsCalibration; no inferir que el ajuste al lienzo representa escala real.
- Calibración: el usuario selecciona una distancia conocida y proporciona su valor físico; guardar factor y procedencia de la calibración.

## Precisión y tolerancias

- No redondear las coordenadas internas al renderizar ni al editar.
- Redondear únicamente la presentación según precisión elegida.
- Definir tolerancias geométricas por operación y unidad (por ejemplo, cierre de contornos y duplicados); no usar una tolerancia universal sin contexto.
- Validar valores no finitos, radios negativos, segmentos degenerados y coordenadas fuera de límites razonables.

## Importación y exportación

- Preservar el archivo original y registrar formato, unidades declaradas, transformación y avisos.
- Mantener geometría importada en su unidad original hasta convertirla explícitamente al sistema interno.
- SVG/DXF de salida deben declarar unidades y escala; nunca exportar silenciosamente una vista ajustada como si fuera milímetros.
- Exportar capas y tipos de entidad compatibles; informar pérdidas cuando el formato destino no represente una entidad.

## Migración desde el prototipo

1. Crear tipos WorldPoint, WorldShape y ViewportTransform.
2. Introducir adaptadores worldToScreen y screenToWorld.
3. Migrar las figuras iniciales con dimensiones conocidas explícitamente definidas.
4. Mantener el importador DXF en coordenadas de origen y aplicar conversión de unidades.
5. Sustituir el ajuste automático al lienzo por zoom/encuadre de cámara, sin cambiar la geometría.
6. Actualizar cotas, selección, movimiento y exportación para operar exclusivamente sobre el modelo en mm.
7. Añadir fixtures DXF/SVG con dimensiones conocidas y pruebas de ida/vuelta.

## Regla de seguridad

PlanoX no debe presentar como listo para fabricar ningún plano cuya unidad, escala o geometría no hayan sido validadas. El postprocesado CNC y la simulación de máquina son fases separadas.


## Primer módulo geométrico añadido

Se ha creado `src/geometry.ts` con funciones puras para:
- Convertir unidades lineales habituales a milímetros y desde milímetros.
- Transformar puntos entre coordenadas de mundo (Y positiva hacia arriba) y pantalla SVG (Y positiva hacia abajo).
- Calcular límites de un conjunto de puntos y validar coordenadas finitas.
- Calcular un factor de calibración a partir de una distancia conocida.
- Interpretar códigos DXF INSUNITS frecuentes y devolver `null` cuando la unidad no se reconoce.

Este módulo todavía no está conectado al editor visual ni al importador para transformar las entidades actuales. Es la base matemática aislada; el lienzo actual continúa usando coordenadas internas de pantalla.
