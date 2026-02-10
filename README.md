# Prodexa MES (Angular Standalone)

Aplicacion MES de demo para gestion de planta con flujo operativo end-to-end usando datos simulados.

## Que hace este proyecto

Permite operar un escenario completo de manufactura:

1. Crear y gestionar ordenes de produccion.
2. Validar materiales con BOM/Recetas por version.
3. Consumir inventario por orden (MP/WIP/PT).
4. Registrar inspecciones de calidad, NC y liberar lote.
5. Registrar paros y generar/cerrar ordenes de trabajo de mantenimiento.
6. Visualizar KPIs y reportes historicos (OEE, Paros, Calidad, Inventario, Trazabilidad).

## Modulos incluidos

- `Dashboard`: KPIs OEE, causas de paro, MTTR/MTBF, alertas de inventario.
- `Ordenes`: CRUD de ordenes + validacion BOM + consumo + liberacion de lote.
- `Paros`: registro de eventos y accion para generar OT desde paros mecanicos/electricos.
- `Calidad`: bandeja de inspecciones, registro, no conformidades y cierre.
- `Inventarios`: existencias por almacen, movimientos, validaciones y alertas.
- `BOM/Recetas`: versionado, activacion y calculo de requerimientos.
- `Mantenimiento`: activos, backlog de OTs, plan preventivo y cierre con causa raiz.
- `Reportes`: filtros por planta/linea/turno/fechas + export CSV.
- `Trazabilidad`: busqueda por lote/orden con arbol tabulado.

## Stack tecnico

- Angular 20 (Standalone Components + Routing por feature)
- TypeScript estricto
- TailwindCSS
- Fake API local en memoria + persistencia en `localStorage`

## Datos simulados

El proyecto carga seed inicial desde:

- `src/app/data/seed.ts`

y lo persiste en `localStorage` con llave:

- `mes.db.v2`

Si quieres reiniciar la data de demo, borra esa llave del navegador.

## Ejecucion local

```bash
npm install
npm run start
```

Abrir en navegador:

- `http://localhost:4200`

Build de produccion:

```bash
npm run build
```

## Acceso

Pantalla de login sin backend real. Credenciales de ejemplo:

- Usuario: `operador1`
- Password: `1234`
- Rol: cualquiera de la lista

## Flujo demo sugerido

1. Ir a `Ordenes` y crear orden.
2. Validar disponibilidad BOM.
3. Consumir materiales.
4. Ir a `Calidad` y registrar inspeccion.
5. Cerrar NC si aplica y liberar lote.
6. Revisar `Reportes` y `Dashboard`.
7. Registrar paro en `Paros`.
8. Generar OT y cerrarla en `Mantenimiento`.
