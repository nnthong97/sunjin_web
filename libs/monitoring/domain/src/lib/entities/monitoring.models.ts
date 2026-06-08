export type MachineStatus = 'running' | 'warning' | 'stopped';
export type ThemeMode = 'light' | 'dark';
export type MetricColor = 'green' | 'blue' | 'red';
export type ConsumableStatus = 'low' | 'out';

export interface ProductionProgress {
  producedTon: number;
  targetTon: number;
  currentPercent: number;
}

export interface ProcessLine {
  id: string;
  name: string;
  unitCount: number;
  status: MachineStatus;
}

export interface ProcessGroup {
  id: string;
  name: string;
  asset: MachineAsset;
  status: MachineStatus;
  lines: ProcessLine[];
}

export interface MachineMetric {
  label: string;
  value: number;
  unit: string;
  color: MetricColor;
}

export interface Machine {
  id: string;
  name: string;
  asset: MachineAsset;
  status: MachineStatus;
  metrics: MachineMetric[];
  temperatureTrend: TrendSeries;
  ampereTrend: TrendSeries;
}

export interface PelletingLine {
  id: string;
  name: string;
  status: MachineStatus;
  machines: Machine[];
}

export interface TrendSeries {
  unit: string;
  label: string;
  upperLimit: number;
  lowerLimit: number;
  points: number[];
}

export interface SensorReading {
  machineId: string;
  sensorId: string;
  label: string;
  value: number;
  unit: string;
  status: MachineStatus;
  upperLimit?: number;
  lowerLimit?: number;
  recordedAt: string;
}

export interface MachineSensorFrame {
  machineId: string;
  lineId: string;
  status: MachineStatus;
  readings: SensorReading[];
  recordedAt: string;
}

export interface LineTelemetryFrame {
  lineId: string;
  status: MachineStatus;
  machines: MachineSensorFrame[];
  recordedAt: string;
}

export interface DashboardTelemetryFrame {
  progress?: ProductionProgress;
  processGroups?: ProcessGroup[];
  quality?: QualitySummary;
  consumables?: Consumable[];
  alerts?: ActivityAlert[];
  recordedAt: string;
}

export interface QualitySummary {
  pass: number;
  pending: number;
  failed: number;
  failedBatches: FailedBatch[];
}

export interface FailedBatch {
  time: string;
  code: string;
  line: string;
  issue: string;
}

export interface Consumable {
  name: string;
  percent: number;
  status: ConsumableStatus;
}

export interface ActivityAlert {
  time: string;
  source: string;
  message: string;
}

export interface DashboardSnapshot {
  progress: ProductionProgress;
  processGroups: ProcessGroup[];
  quality: QualitySummary;
  consumables: Consumable[];
  alerts: ActivityAlert[];
}

export interface PelletingSnapshot {
  summary: {
    running: number;
    warning: number;
    stopped: number;
  };
  lines: PelletingLine[];
}

export type MachineAsset =
  | 'factory'
  | 'storage'
  | 'grinding'
  | 'coarse-mixing'
  | 'fine-mixing'
  | 'pelleting'
  | 'packing'
  | 'steam-press'
  | 'pellet-press'
  | 'cooler';
