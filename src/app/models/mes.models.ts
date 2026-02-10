export type UserRole = 'Operador' | 'Supervisor' | 'Calidad' | 'Mantenimiento' | 'Gerencia';
export type LineStatus = 'RUN' | 'IDLE' | 'DOWN' | 'SETUP';
export type OrderStatus = 'Planificada' | 'En Proceso' | 'Pausada' | 'Terminada' | 'Cancelada';
export type QualityInspectionStatus = 'Pendiente' | 'Aprobada' | 'Rechazada';
export type NcSeverity = 'Baja' | 'Media' | 'Alta' | 'Critica';
export type NcStatus = 'Abierta' | 'En Proceso' | 'Cerrada';
export type InventoryItemType = 'MP' | 'WIP' | 'PT';
export type InventoryMoveType = 'Entrada' | 'Salida' | 'Ajuste' | 'Transferencia';
export type BomStatus = 'Activa' | 'Inactiva';
export type WorkOrderType = 'Preventivo' | 'Correctivo';
export type WorkOrderPriority = 'Baja' | 'Media' | 'Alta' | 'Critica';
export type WorkOrderStatus = 'Abierta' | 'Asignada' | 'En Proceso' | 'Cerrada';

export interface Plant {
  id: string;
  name: string;
}

export interface Line {
  id: string;
  plantId: string;
  name: string;
  status: LineStatus;
}

export interface Shift {
  id: string;
  name: string;
  start: string;
  end: string;
}

export interface UserContext {
  shiftId: string;
  lineId: string;
  station: string;
}

export interface User {
  id: string;
  name: string;
  role: UserRole;
  token?: string;
  context: UserContext;
}

export interface Operator {
  id: string;
  name: string;
  shiftId: string;
  lineId: string;
  efficiency: number;
}

export interface Technician {
  id: string;
  name: string;
  specialty: 'Mecanico' | 'Electrico' | 'Automatizacion';
}

export interface Product {
  id: string;
  code: string;
  name: string;
  cycleTimeSec: number;
}

export interface Material {
  id: string;
  code: string;
  description: string;
  uom: 'kg' | 'pcs' | 'm';
  stock: number;
}

export interface ProductionOrder {
  id: string;
  productId: string;
  lineId: string;
  shiftId: string;
  status: OrderStatus;
  targetQty: number;
  actualQty: number;
  goodQty: number;
  scrapQty: number;
  startAt: string;
  endAt?: string;
  materialLots: string[];
  lotId?: string;
  bomHeaderId?: string;
  bomVersion?: string;
  lotReleaseStatus?: 'Liberado' | 'Retenido';
}

export interface Downtime {
  id: string;
  lineId: string;
  orderId: string;
  causeGroup: 'Mecanico' | 'Electrico' | 'Material' | 'Calidad' | 'Operador' | 'Logistica' | 'Setup';
  causeDetail: string;
  startAt: string;
  endAt: string;
  minutes: number;
  economicImpact: number;
  assetId?: string;
}

export interface Inspection {
  id: string;
  orderId: string;
  lotId: string;
  sampledQty: number;
  defects: number;
  rework: number;
  approved: boolean;
  checklistScore: number;
  createdAt: string;
}

export interface QualityInspection {
  id: string;
  orderId: string;
  lotId: string;
  lineId: string;
  productId: string;
  shiftId: string;
  operatorId: string;
  sampledQty: number;
  checkedQty: number;
  defectsFound: number;
  checklist: {
    medidas: boolean;
    etiqueta: boolean;
    sellado: boolean;
    peso: boolean;
    apariencia: boolean;
  };
  decision: QualityInspectionStatus;
  createdAt: string;
}

export interface NonConformity {
  id: string;
  inspectionId: string;
  orderId: string;
  lotId: string;
  cause: string;
  severity: NcSeverity;
  status: NcStatus;
  suggestedAction: 'Retrabajo' | 'Scrap';
  correctiveAction?: string;
  responsibleId?: string;
  createdAt: string;
  closedAt?: string;
}

export interface Lot {
  id: string;
  productId: string;
  orderId: string;
  lineId: string;
  shiftId: string;
  operatorId: string;
  materialLotId: string;
  createdAt: string;
  qualityStatus?: 'Liberado' | 'Retenido';
}

export interface BomItem {
  id: string;
  productId: string;
  version: string;
  materialId: string;
  qtyPerUnit: number;
  scrapFactor: number;
}

export interface BomHeader {
  id: string;
  productId: string;
  version: string;
  status: BomStatus;
  validFrom: string;
  createdAt: string;
}

export interface BomLine {
  id: string;
  bomHeaderId: string;
  materialId: string;
  qtyPerUnit: number;
  scrapPct: number;
}

export interface MaintenanceTask {
  id: string;
  machine: string;
  type: 'Preventivo' | 'Correctivo';
  status: 'Pendiente' | 'En Proceso' | 'Cerrado';
  linkedDowntimeId?: string;
  technicianId: string;
  dueDate: string;
}

export interface Asset {
  id: string;
  name: string;
  lineId: string;
  criticality: 'Baja' | 'Media' | 'Alta';
  status: 'Disponible' | 'Intervenido' | 'Falla';
  lastInterventionAt?: string;
}

export interface WorkOrder {
  id: string;
  assetId: string;
  type: WorkOrderType;
  priority: WorkOrderPriority;
  status: WorkOrderStatus;
  description: string;
  assignedToId?: string;
  downtimeId?: string;
  rootCause?: string;
  actions?: string;
  spentMinutes?: number;
  spareParts?: string;
  createdAt: string;
  closedAt?: string;
}

export interface PreventivePlan {
  id: string;
  assetId: string;
  frequency: 'Semanal' | 'Mensual';
  nextDate: string;
  taskTemplate: string;
  active: boolean;
}

export interface InventoryStock {
  id: string;
  itemId: string;
  itemType: InventoryItemType;
  warehouse: string;
  stock: number;
  min: number;
  max: number;
}

export interface InventoryMove {
  id: string;
  itemId: string;
  itemType: InventoryItemType;
  type: InventoryMoveType;
  qty: number;
  warehouseFrom?: string;
  warehouseTo: string;
  orderId?: string;
  lotId?: string;
  createdAt: string;
  note?: string;
}

export interface OrderMaterialConsumption {
  id: string;
  orderId: string;
  materialId: string;
  qty: number;
  moveId: string;
  createdAt: string;
}

export interface MesSeed {
  plants: Plant[];
  lines: Line[];
  shifts: Shift[];
  products: Product[];
  materials: Material[];
  orders: ProductionOrder[];
  downtimes: Downtime[];
  inspections: Inspection[];
  qualityInspections: QualityInspection[];
  nonConformities: NonConformity[];
  lots: Lot[];
  operators: Operator[];
  technicians: Technician[];
  bom: BomItem[];
  bomHeaders: BomHeader[];
  bomLines: BomLine[];
  maintenance: MaintenanceTask[];
  assets: Asset[];
  workOrders: WorkOrder[];
  preventivePlan: PreventivePlan[];
  inventoryStocks: InventoryStock[];
  inventoryMoves: InventoryMove[];
  orderConsumptions: OrderMaterialConsumption[];
}
