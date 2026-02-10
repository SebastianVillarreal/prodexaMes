import { Injectable } from '@angular/core';
import { delay, map, Observable, of } from 'rxjs';
import { buildSeedData } from './seed';
import {
  BomHeader,
  BomLine,
  Downtime,
  InventoryMove,
  InventoryStock,
  MesSeed,
  NonConformity,
  ProductionOrder,
  QualityInspection,
  WorkOrder
} from '../models/mes.models';

interface DashboardKpis {
  oee: number;
  availability: number;
  performance: number;
  quality: number;
  goodPieces: number;
  scrap: number;
  lostHours: number;
  activeOrders: number;
  backlog: number;
  lowInventory: number;
}

interface QualityFilters {
  dateFrom?: string;
  dateTo?: string;
  lineId?: string;
  orderId?: string;
  productId?: string;
  shiftId?: string;
  status?: QualityInspection['decision'] | 'Todas';
}

@Injectable({ providedIn: 'root' })
export class FakeApiService {
  private readonly key = 'mes.db.v2';
  private db: MesSeed = this.load();

  getSeed(): Observable<MesSeed> {
    return of(this.db).pipe(delay(120));
  }

  getDashboardKpis(): Observable<DashboardKpis> {
    return of(this.db).pipe(
      map((db) => {
        const totalGood = db.orders.reduce((a, o) => a + o.goodQty, 0);
        const totalActual = db.orders.reduce((a, o) => a + o.actualQty, 0);
        const totalScrap = db.orders.reduce((a, o) => a + o.scrapQty, 0);
        const dtMin = db.downtimes.reduce((a, d) => a + d.minutes, 0);
        const availability = Math.max(0.62, 1 - dtMin / Math.max(1, db.orders.length * 8 * 60));
        const performance = Math.min(0.97, totalActual / Math.max(1, db.orders.reduce((a, o) => a + o.targetQty, 0)));
        const quality = totalGood / Math.max(1, totalActual);
        const lowInventory = db.inventoryStocks.filter((s) => s.stock < s.min).length;
        return {
          oee: availability * performance * quality,
          availability,
          performance,
          quality,
          goodPieces: totalGood,
          scrap: totalScrap,
          lostHours: Number((dtMin / 60).toFixed(1)),
          activeOrders: db.orders.filter((o) => o.status === 'En Proceso').length,
          backlog: db.orders.filter((o) => o.status === 'Planificada').length,
          lowInventory
        };
      }),
      delay(180)
    );
  }

  listOrders(): Observable<ProductionOrder[]> {
    return of([...this.db.orders]).pipe(delay(120));
  }

  getOrder(orderId: string): Observable<ProductionOrder | undefined> {
    return of(this.db.orders.find((o) => o.id === orderId)).pipe(delay(100));
  }

  saveOrder(order: ProductionOrder): Observable<ProductionOrder> {
    const idx = this.db.orders.findIndex((o) => o.id === order.id);
    if (idx >= 0) {
      this.db.orders[idx] = { ...this.db.orders[idx], ...order };
    } else {
      this.db.orders.unshift(order);
      if (!this.db.lots.some((l) => l.orderId === order.id)) {
        this.db.lots.unshift({
          id: order.lotId ?? `LOT${String(this.db.lots.length + 1).padStart(5, '0')}`,
          productId: order.productId,
          orderId: order.id,
          lineId: order.lineId,
          shiftId: order.shiftId,
          operatorId: this.db.operators[0]?.id ?? 'OP1',
          materialLotId: order.materialLots[0] ?? 'ML-NEW',
          createdAt: order.startAt,
          qualityStatus: 'Retenido'
        });
      }
    }
    this.persist();
    return of(order).pipe(delay(160));
  }

  getOrderMaterialRequirement(orderId: string): Observable<Array<{ materialId: string; required: number; consumed: number; available: number; canConsume: boolean }>> {
    const order = this.db.orders.find((o) => o.id === orderId);
    if (!order || !order.bomHeaderId) return of([]);
    const lines = this.db.bomLines.filter((line) => line.bomHeaderId === order.bomHeaderId);
    const rows = lines.map((line) => {
      const required = Number((order.targetQty * line.qtyPerUnit * (1 + line.scrapPct / 100)).toFixed(2));
      const consumed = this.db.orderConsumptions
        .filter((c) => c.orderId === order.id && c.materialId === line.materialId)
        .reduce((acc, c) => acc + c.qty, 0);
      const available = this.getAvailableStock(line.materialId, 'MP');
      return {
        materialId: line.materialId,
        required,
        consumed: Number(consumed.toFixed(2)),
        available: Number(available.toFixed(2)),
        canConsume: available > 0
      };
    });
    return of(rows).pipe(delay(120));
  }

  validateOrderAvailability(productId: string, targetQty: number, bomHeaderId?: string): Observable<Array<{ materialId: string; required: number; available: number; ok: boolean }>> {
    const header = bomHeaderId
      ? this.db.bomHeaders.find((h) => h.id === bomHeaderId)
      : this.db.bomHeaders.find((h) => h.productId === productId && h.status === 'Activa');
    if (!header) return of([]);
    const rows = this.db.bomLines
      .filter((line) => line.bomHeaderId === header.id)
      .map((line) => {
        const required = Number((targetQty * line.qtyPerUnit * (1 + line.scrapPct / 100)).toFixed(2));
        const available = this.getAvailableStock(line.materialId, 'MP');
        return {
          materialId: line.materialId,
          required,
          available: Number(available.toFixed(2)),
          ok: available >= required
        };
      });
    return of(rows).pipe(delay(130));
  }

  consumeMaterialForOrder(input: { orderId: string; materialId: string; qty: number; warehouseFrom: string; toWip?: boolean; }): Observable<{ ok: boolean; message: string }> {
    const stock = this.findStock(input.materialId, 'MP', input.warehouseFrom);
    if (!stock) return of({ ok: false, message: 'No existe stock de origen' }).pipe(delay(120));
    if (stock.stock < input.qty) return of({ ok: false, message: 'Falta material' }).pipe(delay(120));

    stock.stock = Number((stock.stock - input.qty).toFixed(2));
    const order = this.db.orders.find((o) => o.id === input.orderId);
    const moveId = this.nextId('MOV', this.db.inventoryMoves.length + 1, 6);
    const move: InventoryMove = {
      id: moveId,
      itemId: input.materialId,
      itemType: 'MP',
      type: 'Salida',
      qty: Number(input.qty.toFixed(2)),
      warehouseFrom: input.warehouseFrom,
      warehouseTo: input.toWip ? 'WIP-01' : 'PT-01',
      orderId: input.orderId,
      lotId: order?.lotId,
      createdAt: new Date().toISOString(),
      note: 'Consumo manual desde orden'
    };
    this.db.inventoryMoves.unshift(move);
    this.db.orderConsumptions.unshift({
      id: this.nextId('CON', this.db.orderConsumptions.length + 1, 6),
      orderId: input.orderId,
      materialId: input.materialId,
      qty: move.qty,
      moveId: move.id,
      createdAt: move.createdAt
    });
    this.persist();
    return of({ ok: true, message: 'Consumo aplicado' }).pipe(delay(120));
  }

  listInventoryStocks(): Observable<InventoryStock[]> {
    return of([...this.db.inventoryStocks]).pipe(delay(120));
  }

  listInventoryMoves(): Observable<InventoryMove[]> {
    return of([...this.db.inventoryMoves]).pipe(delay(120));
  }

  saveInventoryMove(move: Omit<InventoryMove, 'id' | 'createdAt'>): Observable<{ ok: boolean; message: string }> {
    if (move.type === 'Salida') {
      if (!move.warehouseFrom) return of({ ok: false, message: 'Almacen origen requerido' });
      const from = this.findStock(move.itemId, move.itemType, move.warehouseFrom);
      if (!from) return of({ ok: false, message: 'Stock origen no encontrado' });
      if (from.stock < move.qty) return of({ ok: false, message: 'Stock insuficiente' });
      from.stock = Number((from.stock - move.qty).toFixed(2));
    }

    if (move.type === 'Entrada' || move.type === 'Ajuste') {
      const to = this.upsertStock(move.itemId, move.itemType, move.warehouseTo);
      const signedQty = move.type === 'Ajuste' ? move.qty : Math.abs(move.qty);
      to.stock = Number((to.stock + signedQty).toFixed(2));
    }

    if (move.type === 'Transferencia') {
      if (!move.warehouseFrom) return of({ ok: false, message: 'Almacen origen requerido' });
      const from = this.findStock(move.itemId, move.itemType, move.warehouseFrom);
      if (!from || from.stock < move.qty) return of({ ok: false, message: 'No hay stock para transferir' });
      const to = this.upsertStock(move.itemId, move.itemType, move.warehouseTo);
      from.stock = Number((from.stock - move.qty).toFixed(2));
      to.stock = Number((to.stock + move.qty).toFixed(2));
    }

    const created: InventoryMove = {
      ...move,
      id: this.nextId('MOV', this.db.inventoryMoves.length + 1, 6),
      createdAt: new Date().toISOString()
    };
    this.db.inventoryMoves.unshift(created);
    this.persist();
    return of({ ok: true, message: 'Movimiento registrado' }).pipe(delay(120));
  }

  listQualityInspections(filters?: QualityFilters): Observable<QualityInspection[]> {
    let rows = [...this.db.qualityInspections];
    if (filters) {
      rows = rows.filter((row) => {
        const dateOkFrom = !filters.dateFrom || row.createdAt.slice(0, 10) >= filters.dateFrom;
        const dateOkTo = !filters.dateTo || row.createdAt.slice(0, 10) <= filters.dateTo;
        const lineOk = !filters.lineId || row.lineId === filters.lineId;
        const orderOk = !filters.orderId || row.orderId.includes(filters.orderId);
        const productOk = !filters.productId || row.productId === filters.productId;
        const shiftOk = !filters.shiftId || row.shiftId === filters.shiftId;
        const statusOk = !filters.status || filters.status === 'Todas' || row.decision === filters.status;
        return dateOkFrom && dateOkTo && lineOk && orderOk && productOk && shiftOk && statusOk;
      });
    }
    return of(rows).pipe(delay(130));
  }

  registerInspection(payload: Omit<QualityInspection, 'id' | 'createdAt'> & { ncCause?: string; ncSeverity?: NonConformity['severity']; suggestedAction?: 'Retrabajo' | 'Scrap'; }): Observable<QualityInspection> {
    const created: QualityInspection = {
      ...payload,
      id: this.nextId('QINSP', this.db.qualityInspections.length + 1, 5),
      createdAt: new Date().toISOString()
    };
    this.db.qualityInspections.unshift(created);
    this.db.inspections.unshift({
      id: created.id,
      orderId: created.orderId,
      lotId: created.lotId,
      sampledQty: created.sampledQty,
      defects: created.defectsFound,
      rework: created.decision === 'Rechazada' ? Math.floor(created.defectsFound * 0.5) : 0,
      approved: created.decision === 'Aprobada',
      checklistScore: Math.round((Object.values(created.checklist).filter(Boolean).length / 5) * 100),
      createdAt: created.createdAt
    });

    const order = this.db.orders.find((o) => o.id === created.orderId);
    const lot = this.db.lots.find((l) => l.id === created.lotId);
    if (order) order.lotReleaseStatus = 'Retenido';
    if (lot) lot.qualityStatus = 'Retenido';

    if (created.decision === 'Rechazada') {
      const nc: NonConformity = {
        id: this.nextId('NC', this.db.nonConformities.length + 1, 5),
        inspectionId: created.id,
        orderId: created.orderId,
        lotId: created.lotId,
        cause: payload.ncCause ?? 'Desviacion de especificacion',
        severity: payload.ncSeverity ?? 'Media',
        status: 'Abierta',
        suggestedAction: payload.suggestedAction ?? 'Retrabajo',
        createdAt: created.createdAt
      };
      this.db.nonConformities.unshift(nc);
      if (nc.suggestedAction === 'Scrap' && order) {
        order.scrapQty += created.defectsFound;
        order.goodQty = Math.max(0, order.actualQty - order.scrapQty);
      }
    }
    this.persist();
    return of(created).pipe(delay(150));
  }

  listNonConformities(): Observable<NonConformity[]> {
    return of([...this.db.nonConformities]).pipe(delay(120));
  }

  closeNonConformity(id: string, correctiveAction: string, responsibleId: string): Observable<{ ok: boolean }> {
    const nc = this.db.nonConformities.find((item) => item.id === id);
    if (!nc) return of({ ok: false }).pipe(delay(120));
    nc.status = 'Cerrada';
    nc.correctiveAction = correctiveAction;
    nc.responsibleId = responsibleId;
    nc.closedAt = new Date().toISOString();
    this.persist();
    return of({ ok: true }).pipe(delay(120));
  }

  canReleaseOrderLot(orderId: string): Observable<{ canRelease: boolean; reason?: string }> {
    const order = this.db.orders.find((o) => o.id === orderId);
    if (!order?.lotId) return of({ canRelease: false, reason: 'Orden sin lote asociado' });
    const inspections = this.db.qualityInspections.filter((i) => i.orderId === orderId && i.lotId === order.lotId);
    if (!inspections.length) return of({ canRelease: false, reason: 'Sin inspecciones registradas' });
    if (inspections.some((i) => i.decision !== 'Aprobada')) return of({ canRelease: false, reason: 'Existen inspecciones rechazadas' });
    const openNc = this.db.nonConformities.some((nc) => nc.orderId === orderId && nc.status !== 'Cerrada');
    if (openNc) return of({ canRelease: false, reason: 'Hay no conformidades abiertas' });
    return of({ canRelease: true });
  }

  releaseLot(orderId: string): Observable<{ ok: boolean; message: string }> {
    const order = this.db.orders.find((o) => o.id === orderId);
    if (!order) return of({ ok: false, message: 'Orden no encontrada' });
    const validation = this.canReleaseSync(orderId);
    if (!validation.canRelease) return of({ ok: false, message: validation.reason ?? 'No se puede liberar' });
    order.lotReleaseStatus = 'Liberado';
    const lot = this.db.lots.find((l) => l.id === order.lotId);
    if (lot) lot.qualityStatus = 'Liberado';
    this.persist();
    return of({ ok: true, message: 'Lote liberado' }).pipe(delay(120));
  }

  listBomHeaders(): Observable<BomHeader[]> {
    return of([...this.db.bomHeaders]).pipe(delay(120));
  }

  listBomLines(): Observable<BomLine[]> {
    return of([...this.db.bomLines]).pipe(delay(120));
  }

  createBomVersion(payload: { productId: string; activate: boolean; lines: Array<{ materialId: string; qtyPerUnit: number; scrapPct: number }>; }): Observable<BomHeader> {
    const current = this.db.bomHeaders
      .filter((h) => h.productId === payload.productId)
      .sort((a, b) => b.version.localeCompare(a.version))[0];
    const nextVersionNumber = current ? Number(current.version.replace('v', '')) + 1 : 1;
    const header: BomHeader = {
      id: `BOMH-${payload.productId}-V${nextVersionNumber}`,
      productId: payload.productId,
      version: `v${nextVersionNumber}`,
      status: payload.activate ? 'Activa' : 'Inactiva',
      validFrom: new Date().toISOString(),
      createdAt: new Date().toISOString()
    };
    if (payload.activate) {
      this.db.bomHeaders
        .filter((h) => h.productId === payload.productId)
        .forEach((h) => { h.status = 'Inactiva'; });
    }
    this.db.bomHeaders.unshift(header);
    payload.lines.forEach((line, idx) => {
      this.db.bomLines.unshift({
        id: `BOML-${header.id}-${idx + 1}`,
        bomHeaderId: header.id,
        materialId: line.materialId,
        qtyPerUnit: line.qtyPerUnit,
        scrapPct: line.scrapPct
      });
    });
    this.persist();
    return of(header).pipe(delay(140));
  }

  activateBom(headerId: string): Observable<{ ok: boolean }> {
    const target = this.db.bomHeaders.find((h) => h.id === headerId);
    if (!target) return of({ ok: false });
    this.db.bomHeaders
      .filter((h) => h.productId === target.productId)
      .forEach((h) => { h.status = h.id === headerId ? 'Activa' : 'Inactiva'; });
    this.persist();
    return of({ ok: true }).pipe(delay(120));
  }

  listDowntimes(): Observable<Downtime[]> {
    return of([...this.db.downtimes]).pipe(delay(120));
  }

  addDowntime(entry: Omit<Downtime, 'id' | 'lineId' | 'startAt' | 'endAt' | 'economicImpact' | 'causeDetail'> & { causeGroup: Downtime['causeGroup']; }): Observable<Downtime> {
    const order = this.db.orders.find((o) => o.id === entry.orderId) ?? this.db.orders[0];
    const now = new Date();
    const created: Downtime = {
      id: this.nextId('DT', this.db.downtimes.length + 1, 5),
      lineId: order.lineId,
      orderId: entry.orderId,
      causeGroup: entry.causeGroup,
      causeDetail: `Registro manual ${entry.causeGroup}`,
      startAt: now.toISOString(),
      endAt: new Date(now.getTime() + entry.minutes * 60000).toISOString(),
      minutes: entry.minutes,
      economicImpact: Number((entry.minutes * 85).toFixed(2)),
      assetId: entry.assetId
    };
    this.db.downtimes.unshift(created);
    this.persist();
    return of(created).pipe(delay(130));
  }

  listAssets() {
    return of([...this.db.assets]).pipe(delay(120));
  }

  listWorkOrders(): Observable<WorkOrder[]> {
    return of([...this.db.workOrders]).pipe(delay(120));
  }

  createWorkOrder(payload: Omit<WorkOrder, 'id' | 'createdAt' | 'closedAt'>): Observable<WorkOrder> {
    const created: WorkOrder = {
      ...payload,
      id: this.nextId('WO', this.db.workOrders.length + 1, 5),
      createdAt: new Date().toISOString()
    };
    this.db.workOrders.unshift(created);
    this.persist();
    return of(created).pipe(delay(120));
  }

  generateWorkOrderFromDowntime(downtimeId: string): Observable<WorkOrder | null> {
    const downtime = this.db.downtimes.find((d) => d.id === downtimeId);
    if (!downtime?.assetId) return of(null);
    const created: WorkOrder = {
      id: this.nextId('WO', this.db.workOrders.length + 1, 5),
      assetId: downtime.assetId,
      type: downtime.causeGroup === 'Mecanico' || downtime.causeGroup === 'Electrico' ? 'Correctivo' : 'Preventivo',
      priority: 'Alta',
      status: 'Abierta',
      description: `OT generada por paro ${downtime.id}`,
      downtimeId: downtime.id,
      createdAt: new Date().toISOString()
    };
    this.db.workOrders.unshift(created);
    this.persist();
    return of(created).pipe(delay(120));
  }

  closeWorkOrder(payload: { id: string; rootCause: string; actions: string; spentMinutes: number; spareParts?: string; }): Observable<{ ok: boolean }> {
    const wo = this.db.workOrders.find((item) => item.id === payload.id);
    if (!wo) return of({ ok: false });
    wo.status = 'Cerrada';
    wo.rootCause = payload.rootCause;
    wo.actions = payload.actions;
    wo.spentMinutes = payload.spentMinutes;
    wo.spareParts = payload.spareParts;
    wo.closedAt = new Date().toISOString();
    const asset = this.db.assets.find((a) => a.id === wo.assetId);
    if (asset) {
      asset.lastInterventionAt = wo.closedAt;
      asset.status = 'Disponible';
    }
    this.persist();
    return of({ ok: true }).pipe(delay(120));
  }

  runPreventivePlanGeneration(): Observable<number> {
    let generated = 0;
    for (const plan of this.db.preventivePlan) {
      if (!plan.active) continue;
      const next = new Date(plan.nextDate).getTime();
      if (next > Date.now() + 24 * 60 * 60 * 1000) continue;
      const exists = this.db.workOrders.some((wo) => wo.assetId === plan.assetId && wo.description.includes(plan.taskTemplate) && wo.status !== 'Cerrada');
      if (exists) continue;
      this.db.workOrders.unshift({
        id: this.nextId('WO', this.db.workOrders.length + 1, 5),
        assetId: plan.assetId,
        type: 'Preventivo',
        priority: 'Media',
        status: 'Abierta',
        description: `Plan preventivo: ${plan.taskTemplate}`,
        createdAt: new Date().toISOString()
      });
      generated += 1;
      const days = plan.frequency === 'Semanal' ? 7 : 30;
      plan.nextDate = new Date(next + days * 24 * 60 * 60 * 1000).toISOString();
    }
    this.persist();
    return of(generated).pipe(delay(120));
  }

  private canReleaseSync(orderId: string): { canRelease: boolean; reason?: string } {
    const order = this.db.orders.find((o) => o.id === orderId);
    if (!order?.lotId) return { canRelease: false, reason: 'Orden sin lote asociado' };
    const inspections = this.db.qualityInspections.filter((i) => i.orderId === orderId && i.lotId === order.lotId);
    if (!inspections.length) return { canRelease: false, reason: 'Sin inspecciones registradas' };
    if (inspections.some((i) => i.decision !== 'Aprobada')) return { canRelease: false, reason: 'Existen inspecciones rechazadas' };
    const openNc = this.db.nonConformities.some((nc) => nc.orderId === orderId && nc.status !== 'Cerrada');
    if (openNc) return { canRelease: false, reason: 'Hay no conformidades abiertas' };
    return { canRelease: true };
  }

  private findStock(itemId: string, itemType: InventoryStock['itemType'], warehouse: string): InventoryStock | undefined {
    return this.db.inventoryStocks.find((s) => s.itemId === itemId && s.itemType === itemType && s.warehouse === warehouse);
  }

  private upsertStock(itemId: string, itemType: InventoryStock['itemType'], warehouse: string): InventoryStock {
    const existing = this.findStock(itemId, itemType, warehouse);
    if (existing) return existing;
    const created: InventoryStock = {
      id: `STK-${itemId}-${warehouse}`,
      itemId,
      itemType,
      warehouse,
      stock: 0,
      min: 10,
      max: 3000
    };
    this.db.inventoryStocks.push(created);
    return created;
  }

  private getAvailableStock(materialId: string, itemType: InventoryStock['itemType']): number {
    return this.db.inventoryStocks
      .filter((s) => s.itemId === materialId && s.itemType === itemType)
      .reduce((acc, s) => acc + s.stock, 0);
  }

  private load(): MesSeed {
    const raw = localStorage.getItem(this.key);
    if (raw) return JSON.parse(raw) as MesSeed;
    const seed = buildSeedData();
    localStorage.setItem(this.key, JSON.stringify(seed));
    return seed;
  }

  private persist(): void {
    localStorage.setItem(this.key, JSON.stringify(this.db));
  }

  private nextId(prefix: string, next: number, pad: number): string {
    return `${prefix}${String(next).padStart(pad, '0')}`;
  }
}
