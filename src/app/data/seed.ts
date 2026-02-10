import {
  Asset,
  BomHeader,
  BomItem,
  BomLine,
  Downtime,
  Inspection,
  InventoryMove,
  InventoryStock,
  Line,
  Lot,
  MaintenanceTask,
  Material,
  MesSeed,
  NonConformity,
  Operator,
  OrderMaterialConsumption,
  Plant,
  PreventivePlan,
  Product,
  ProductionOrder,
  QualityInspection,
  Shift,
  Technician,
  WorkOrder
} from '../models/mes.models';

function seededRandom(seed: number): () => number {
  let value = seed;
  return () => {
    value = (value * 9301 + 49297) % 233280;
    return value / 233280;
  };
}

function pick<T>(arr: readonly T[], rnd: () => number): T {
  return arr[Math.floor(rnd() * arr.length)];
}

export function buildSeedData(): MesSeed {
  const rnd = seededRandom(20260210);
  const nowMs = new Date('2026-02-10T08:00:00Z').getTime();

  const plants: Plant[] = [
    { id: 'P1', name: 'Planta Norte' },
    { id: 'P2', name: 'Planta Sur' }
  ];

  const lines: Line[] = Array.from({ length: 6 }, (_, i) => ({
    id: `L${i + 1}`,
    plantId: i < 3 ? 'P1' : 'P2',
    name: `Linea ${i + 1}`,
    status: (['RUN', 'IDLE', 'DOWN', 'SETUP'] as const)[Math.floor(rnd() * 4)]
  }));

  const shifts: Shift[] = [
    { id: 'S1', name: 'Turno A', start: '06:00', end: '14:00' },
    { id: 'S2', name: 'Turno B', start: '14:00', end: '22:00' },
    { id: 'S3', name: 'Turno C', start: '22:00', end: '06:00' }
  ];

  const products: Product[] = Array.from({ length: 24 }, (_, i) => ({
    id: `PRD${i + 1}`,
    code: `P-${(i + 1).toString().padStart(3, '0')}`,
    name: `Producto ${i + 1}`,
    cycleTimeSec: 28 + Math.floor(rnd() * 60)
  }));

  const materials: Material[] = Array.from({ length: 36 }, (_, i) => ({
    id: `MAT${i + 1}`,
    code: `M-${(i + 1).toString().padStart(3, '0')}`,
    description: `Material ${i + 1}`,
    uom: (['kg', 'pcs', 'm'] as const)[Math.floor(rnd() * 3)],
    stock: 500 + Math.floor(rnd() * 4000)
  }));

  const operators: Operator[] = Array.from({ length: 18 }, (_, i) => ({
    id: `OP${i + 1}`,
    name: `Operador ${i + 1}`,
    shiftId: shifts[i % shifts.length].id,
    lineId: lines[i % lines.length].id,
    efficiency: Number((0.72 + rnd() * 0.22).toFixed(2))
  }));

  const technicians: Technician[] = Array.from({ length: 9 }, (_, i) => ({
    id: `TEC${i + 1}`,
    name: `Tecnico ${i + 1}`,
    specialty: (['Mecanico', 'Electrico', 'Automatizacion'] as const)[i % 3]
  }));

  const bomHeaders: BomHeader[] = [];
  const bomLines: BomLine[] = [];
  for (const product of products) {
    const v1Id = `BOMH-${product.id}-V1`;
    const v2Id = `BOMH-${product.id}-V2`;
    const hasV2 = Number(product.id.replace('PRD', '')) % 3 === 0;
    bomHeaders.push({
      id: v1Id,
      productId: product.id,
      version: 'v1',
      status: hasV2 ? 'Inactiva' : 'Activa',
      validFrom: new Date(nowMs - 45 * 24 * 60 * 60 * 1000).toISOString(),
      createdAt: new Date(nowMs - 50 * 24 * 60 * 60 * 1000).toISOString()
    });
    if (hasV2) {
      bomHeaders.push({
        id: v2Id,
        productId: product.id,
        version: 'v2',
        status: 'Activa',
        validFrom: new Date(nowMs - 10 * 24 * 60 * 60 * 1000).toISOString(),
        createdAt: new Date(nowMs - 12 * 24 * 60 * 60 * 1000).toISOString()
      });
    }

    const baseComponents = 3 + (Number(product.id.replace('PRD', '')) % 3);
    for (let i = 0; i < baseComponents; i += 1) {
      const mat = materials[(Number(product.id.replace('PRD', '')) * 2 + i) % materials.length];
      bomLines.push({
        id: `BOML-${v1Id}-${i + 1}`,
        bomHeaderId: v1Id,
        materialId: mat.id,
        qtyPerUnit: Number((0.12 + rnd() * 1.1).toFixed(3)),
        scrapPct: Number((1.5 + rnd() * 3.5).toFixed(2))
      });
      if (hasV2) {
        bomLines.push({
          id: `BOML-${v2Id}-${i + 1}`,
          bomHeaderId: v2Id,
          materialId: mat.id,
          qtyPerUnit: Number((0.1 + rnd() * 1.2).toFixed(3)),
          scrapPct: Number((1 + rnd() * 3.2).toFixed(2))
        });
      }
    }
  }

  const orders: ProductionOrder[] = Array.from({ length: 42 }, (_, i) => {
    const product = pick(products, rnd);
    const line = pick(lines, rnd);
    const shift = pick(shifts, rnd);
    const startMs = nowMs - (42 - i) * 5 * 60 * 60 * 1000;
    const statusPool: ProductionOrder['status'][] = ['Terminada', 'Terminada', 'En Proceso', 'Pausada', 'Planificada'];
    const status = i < 30 ? 'Terminada' : pick(statusPool, rnd);
    const targetQty = 500 + Math.floor(rnd() * 900);
    const actualQty = status === 'Planificada' ? 0 : Math.floor(targetQty * (0.7 + rnd() * 0.28));
    const scrapQty = Math.floor(actualQty * (0.01 + rnd() * 0.05));
    const activeBom = bomHeaders.find((b) => b.productId === product.id && b.status === 'Activa');
    const lotId = `LOT${(i + 1).toString().padStart(5, '0')}`;
    return {
      id: `ORD${(i + 1).toString().padStart(4, '0')}`,
      productId: product.id,
      lineId: line.id,
      shiftId: shift.id,
      status,
      targetQty,
      actualQty,
      goodQty: Math.max(0, actualQty - scrapQty),
      scrapQty,
      startAt: new Date(startMs).toISOString(),
      endAt: status === 'Terminada' ? new Date(startMs + (4 + rnd() * 3) * 60 * 60 * 1000).toISOString() : undefined,
      materialLots: [`ML-${3000 + i}`, `ML-${5000 + i}`],
      lotId,
      bomHeaderId: activeBom?.id,
      bomVersion: activeBom?.version,
      lotReleaseStatus: 'Retenido'
    };
  });

  const lots: Lot[] = orders.map((order, i) => {
    const op = operators[(i * 3) % operators.length];
    return {
      id: order.lotId ?? `LOT${(i + 1).toString().padStart(5, '0')}`,
      productId: order.productId,
      orderId: order.id,
      lineId: order.lineId,
      shiftId: order.shiftId,
      operatorId: op.id,
      materialLotId: order.materialLots[0],
      createdAt: new Date(new Date(order.startAt).getTime() + 35 * 60000).toISOString(),
      qualityStatus: 'Retenido'
    };
  });

  const inventoryStocks: InventoryStock[] = [];
  const warehouses = ['MP-01', 'MP-02', 'WIP-01', 'PT-01'];
  for (const mat of materials) {
    inventoryStocks.push({
      id: `STK-${mat.id}-MP01`,
      itemId: mat.id,
      itemType: 'MP',
      warehouse: 'MP-01',
      stock: 120 + Math.floor(rnd() * 900),
      min: 150,
      max: 1300
    });
    inventoryStocks.push({
      id: `STK-${mat.id}-MP02`,
      itemId: mat.id,
      itemType: 'MP',
      warehouse: 'MP-02',
      stock: 80 + Math.floor(rnd() * 500),
      min: 120,
      max: 900
    });
  }
  for (const product of products) {
    inventoryStocks.push({
      id: `STK-${product.id}-WIP01`,
      itemId: product.id,
      itemType: 'WIP',
      warehouse: 'WIP-01',
      stock: 10 + Math.floor(rnd() * 70),
      min: 20,
      max: 180
    });
    inventoryStocks.push({
      id: `STK-${product.id}-PT01`,
      itemId: product.id,
      itemType: 'PT',
      warehouse: 'PT-01',
      stock: 15 + Math.floor(rnd() * 120),
      min: 25,
      max: 280
    });
  }

  const inventoryMoves: InventoryMove[] = [];
  let moveCounter = 1;
  for (const order of orders.slice(0, 30)) {
    const orderBomLines = bomLines.filter((line) => line.bomHeaderId === order.bomHeaderId).slice(0, 2);
    for (const line of orderBomLines) {
      const qty = Number((order.actualQty * line.qtyPerUnit * (1 + line.scrapPct / 100) * 0.6).toFixed(2));
      inventoryMoves.push({
        id: `MOV${String(moveCounter).padStart(6, '0')}`,
        itemId: line.materialId,
        itemType: 'MP',
        type: 'Salida',
        qty,
        warehouseFrom: 'MP-01',
        warehouseTo: 'WIP-01',
        orderId: order.id,
        lotId: order.lotId,
        createdAt: new Date(new Date(order.startAt).getTime() + 70 * 60000).toISOString(),
        note: 'Consumo inicial'
      });
      moveCounter += 1;
    }
  }
  for (let i = 0; i < 60; i += 1) {
    const material = pick(materials, rnd);
    inventoryMoves.push({
      id: `MOV${String(moveCounter).padStart(6, '0')}`,
      itemId: material.id,
      itemType: 'MP',
      type: pick(['Entrada', 'Ajuste', 'Transferencia'], rnd),
      qty: 20 + Math.floor(rnd() * 120),
      warehouseFrom: pick(warehouses, rnd),
      warehouseTo: pick(warehouses, rnd),
      createdAt: new Date(nowMs - (i + 1) * 3 * 60 * 60 * 1000).toISOString(),
      note: 'Movimiento de almacen'
    });
    moveCounter += 1;
  }

  const orderConsumptions: OrderMaterialConsumption[] = inventoryMoves
    .filter((m) => m.type === 'Salida' && m.orderId)
    .map((move, idx) => ({
      id: `CON${String(idx + 1).padStart(6, '0')}`,
      orderId: move.orderId ?? '',
      materialId: move.itemId,
      qty: move.qty,
      moveId: move.id,
      createdAt: move.createdAt
    }));

  const qualityInspections: QualityInspection[] = [];
  const nonConformities: NonConformity[] = [];
  let ncCounter = 1;
  for (let i = 0; i < orders.length; i += 1) {
    const order = orders[i];
    const lot = lots[i];
    const op = operators.find((o) => o.lineId === order.lineId && o.shiftId === order.shiftId) ?? operators[0];
    const sampledQty = 25 + Math.floor(rnd() * 35);
    const defectsFound = Math.floor(sampledQty * rnd() * 0.14);
    const decision: QualityInspection['decision'] = defectsFound > sampledQty * 0.08 ? 'Rechazada' : 'Aprobada';
    const inspection: QualityInspection = {
      id: `QINSP${String(i + 1).padStart(5, '0')}`,
      orderId: order.id,
      lotId: lot.id,
      lineId: order.lineId,
      productId: order.productId,
      shiftId: order.shiftId,
      operatorId: op.id,
      sampledQty,
      checkedQty: sampledQty,
      defectsFound,
      checklist: {
        medidas: rnd() > 0.1,
        etiqueta: rnd() > 0.08,
        sellado: rnd() > 0.1,
        peso: rnd() > 0.07,
        apariencia: rnd() > 0.09
      },
      decision,
      createdAt: new Date(new Date(order.startAt).getTime() + 2 * 60 * 60 * 1000).toISOString()
    };
    qualityInspections.push(inspection);

    if (decision === 'Rechazada') {
      const suggestedAction = rnd() > 0.5 ? 'Retrabajo' : 'Scrap';
      nonConformities.push({
        id: `NC${String(ncCounter).padStart(5, '0')}`,
        inspectionId: inspection.id,
        orderId: order.id,
        lotId: lot.id,
        cause: pick(['Peso fuera de rango', 'Fallo de sellado', 'Etiqueta incorrecta', 'Apariencia'], rnd),
        severity: pick(['Baja', 'Media', 'Alta', 'Critica'] as const, rnd),
        status: pick(['Abierta', 'En Proceso'] as const, rnd),
        suggestedAction,
        createdAt: inspection.createdAt
      });
      ncCounter += 1;
      if (suggestedAction === 'Scrap') {
        order.scrapQty += defectsFound;
        order.goodQty = Math.max(0, order.actualQty - order.scrapQty);
      }
    }
  }

  for (const order of orders) {
    const lot = lots.find((l) => l.id === order.lotId);
    const hasReject = qualityInspections.some((q) => q.orderId === order.id && q.decision === 'Rechazada');
    const hasOpenNc = nonConformities.some((nc) => nc.orderId === order.id && nc.status !== 'Cerrada');
    const released = !hasReject && !hasOpenNc;
    order.lotReleaseStatus = released ? 'Liberado' : 'Retenido';
    if (lot) lot.qualityStatus = order.lotReleaseStatus;
  }

  const assets: Asset[] = lines.flatMap((line, i) => ([
    {
      id: `AST${i + 1}A`,
      name: `${line.name} - Envasadora`,
      lineId: line.id,
      criticality: 'Alta',
      status: pick(['Disponible', 'Intervenido', 'Falla'] as const, rnd),
      lastInterventionAt: new Date(nowMs - (i + 1) * 20 * 60 * 60 * 1000).toISOString()
    },
    {
      id: `AST${i + 1}B`,
      name: `${line.name} - Etiquetadora`,
      lineId: line.id,
      criticality: pick(['Media', 'Alta'] as const, rnd),
      status: pick(['Disponible', 'Intervenido'] as const, rnd),
      lastInterventionAt: new Date(nowMs - (i + 1) * 14 * 60 * 60 * 1000).toISOString()
    }
  ]));

  const downtimes: Downtime[] = Array.from({ length: 180 }, (_, i) => {
    const order = pick(orders, rnd);
    const causeGroup = pick(['Mecanico', 'Electrico', 'Material', 'Calidad', 'Operador', 'Logistica', 'Setup'] as const, rnd);
    const minutes = 6 + Math.floor(rnd() * 65);
    const startMs = new Date(order.startAt).getTime() + Math.floor(rnd() * 4 * 60 * 60 * 1000);
    const lineAssets = assets.filter((a) => a.lineId === order.lineId);
    const asset = lineAssets.length ? pick(lineAssets, rnd) : undefined;
    return {
      id: `DT${String(i + 1).padStart(5, '0')}`,
      lineId: order.lineId,
      orderId: order.id,
      causeGroup,
      causeDetail: `Evento ${causeGroup}`,
      startAt: new Date(startMs).toISOString(),
      endAt: new Date(startMs + minutes * 60 * 1000).toISOString(),
      minutes,
      economicImpact: Number((minutes * (60 + rnd() * 90)).toFixed(2)),
      assetId: asset?.id
    };
  });

  const workOrders: WorkOrder[] = Array.from({ length: 84 }, (_, i) => {
    const downtime = i < downtimes.length ? downtimes[i] : undefined;
    const asset = downtime?.assetId ? assets.find((a) => a.id === downtime.assetId) : pick(assets, rnd);
    const status = pick(['Abierta', 'Asignada', 'En Proceso', 'Cerrada'] as const, rnd);
    return {
      id: `WO${String(i + 1).padStart(5, '0')}`,
      assetId: asset?.id ?? assets[0].id,
      type: i % 3 === 0 ? 'Correctivo' : 'Preventivo',
      priority: pick(['Baja', 'Media', 'Alta', 'Critica'] as const, rnd),
      status,
      description: i % 3 === 0 ? 'Atender falla reportada' : 'Rutina preventiva',
      assignedToId: technicians[i % technicians.length].id,
      downtimeId: downtime?.id,
      rootCause: status === 'Cerrada' ? 'Desgaste normal de componente' : undefined,
      actions: status === 'Cerrada' ? 'Cambio de componente y calibracion' : undefined,
      spentMinutes: status === 'Cerrada' ? 20 + Math.floor(rnd() * 140) : undefined,
      spareParts: status === 'Cerrada' ? 'Kit sello / rodamiento' : undefined,
      createdAt: new Date(nowMs - (i + 1) * 9 * 60 * 60 * 1000).toISOString(),
      closedAt: status === 'Cerrada' ? new Date(nowMs - i * 8 * 60 * 60 * 1000).toISOString() : undefined
    };
  });

  const preventivePlan: PreventivePlan[] = assets.map((asset, i) => ({
    id: `PP${String(i + 1).padStart(4, '0')}`,
    assetId: asset.id,
    frequency: i % 2 === 0 ? 'Semanal' : 'Mensual',
    nextDate: new Date(nowMs + (2 + i % 10) * 24 * 60 * 60 * 1000).toISOString(),
    taskTemplate: i % 2 === 0 ? 'Lubricacion y ajustes de seguridad' : 'Inspeccion profunda y calibracion',
    active: true
  }));

  const inspections: Inspection[] = qualityInspections.map((qi) => ({
    id: qi.id,
    orderId: qi.orderId,
    lotId: qi.lotId,
    sampledQty: qi.sampledQty,
    defects: qi.defectsFound,
    rework: qi.decision === 'Rechazada' ? Math.floor(qi.defectsFound * 0.4) : 0,
    approved: qi.decision === 'Aprobada',
    checklistScore: Math.round((Object.values(qi.checklist).filter(Boolean).length / 5) * 100),
    createdAt: qi.createdAt
  }));

  const bom: BomItem[] = bomLines.map((line) => {
    const header = bomHeaders.find((h) => h.id === line.bomHeaderId);
    return {
      id: line.id,
      productId: header?.productId ?? products[0].id,
      version: header?.version ?? 'v1',
      materialId: line.materialId,
      qtyPerUnit: line.qtyPerUnit,
      scrapFactor: Number((line.scrapPct / 100).toFixed(4))
    };
  });

  const maintenance: MaintenanceTask[] = workOrders.map((wo, i) => {
    const asset = assets.find((a) => a.id === wo.assetId);
    return {
      id: `MT${String(i + 1).padStart(4, '0')}`,
      machine: asset?.name ?? `Equipo ${i + 1}`,
      type: wo.type,
      status: wo.status === 'Cerrada' ? 'Cerrado' : wo.status === 'En Proceso' ? 'En Proceso' : 'Pendiente',
      linkedDowntimeId: wo.downtimeId,
      technicianId: wo.assignedToId ?? technicians[0].id,
      dueDate: wo.createdAt
    };
  });

  return {
    plants,
    lines,
    shifts,
    products,
    materials,
    orders,
    downtimes,
    inspections,
    qualityInspections,
    nonConformities,
    lots,
    operators,
    technicians,
    bom,
    bomHeaders,
    bomLines,
    maintenance,
    assets,
    workOrders,
    preventivePlan,
    inventoryStocks,
    inventoryMoves,
    orderConsumptions
  };
}
