# Formato nativo PlanoX: esquema v2

## Por qué se introduce

La versión 1 guardaba las coordenadas internas del lienzo como números sin unidad física. Esos valores no pueden interpretarse de forma segura como milímetros: dependen del sistema visual del prototipo y de las importaciones que se ajustaron al lienzo.

La versión 2 hace explícito el espacio geométrico del documento para impedir que una coordenada visual se confunda con una medida de fabricación.

## Estructura conceptual

Un proyecto v2 conserva capas, capa activa, material y espesor, y contiene una de estas dos geometrías:

- `legacy-canvas`: entidades heredadas de un proyecto v1. Sus coordenadas se preservan exactamente, pero no se consideran mm ni están listas para fabricación.
- `mm`: un `CadDocument` físico con unidad explícita, versión de modelo y calibración validada.

Un documento físico debe pasar `validateCadDocument`; además, todas sus entidades deben referenciar capas existentes. No se admite un espacio de coordenadas desconocido.

## Migración desde v1

`migratePlanoXProjectV1` copia entidades, capas y metadatos de v1 al contenedor v2 `legacy-canvas`. No cambia números, no estima una escala y no declara el documento calibrado.

Para convertir geometría heredada a mm se necesitará un paso posterior de calibración con dos puntos y una distancia real conocida. La migración de formato por sí sola no realiza esa calibración.

## Creación de proyectos físicos

`createPhysicalPlanoXProject` permite crear un v2 con geometría mm ya calibrada y validada. Si el documento, sus capas o sus metadatos no son válidos, la creación falla.

## Lectura y escritura del formato

- `parsePlanoXProject` acepta JSON v1 o v2 y devuelve siempre un proyecto v2 validado.
- `serializePlanoXProject` solo serializa proyectos v2 que pasan la validación completa.
- JSON mal formado, versiones desconocidas, capas inconsistentes o geometría física no calibrada se rechazan con error.

## Estado de integración

El esquema v2, la migración y sus pruebas están implementados como módulo independiente. El editor React sigue guardando y abriendo actualmente el esquema v1. No se debe cambiar manualmente la versión de un archivo antiguo: la adopción del v2 en la interfaz requiere integrar y probar el flujo de abrir, guardar, deshacer/rehacer e importación.

## Seguridad de fabricación

Un proyecto `legacy-canvas` no es una geometría física calibrada. Incluso un proyecto `mm` requiere comprobar cotas, material, espesor, tolerancias, tecnología y compatibilidad de máquina antes de cualquier uso de fabricación.
