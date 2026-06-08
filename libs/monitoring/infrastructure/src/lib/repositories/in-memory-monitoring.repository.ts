import { Injectable } from '@angular/core';
import {
  DashboardSnapshot,
  Machine,
  MonitoringRepository,
  PelletingLine,
  PelletingSnapshot
} from '@sunjin/monitoring/domain';
import { Observable, of } from 'rxjs';

const trend = (base: number, variance: number, length = 96): number[] =>
  Array.from({ length }, (_, index) => {
    const wave = Math.sin(index / 3) * variance;
    const pulse = index % 11 === 0 ? variance * 1.8 : 0;
    const saw = ((index * 7) % 13) - 6;
    return Number((base + wave + saw + pulse).toFixed(1));
  });

const machine = (
  id: string,
  name: string,
  asset: Machine['asset'],
  status: Machine['status'],
  temperature: number,
  ampere: number,
  tempBase = temperature * 0.48,
  tempVariance = 4
): Machine => ({
  id,
  name,
  asset,
  status,
  metrics: [
    { label: 'Temperature', value: temperature, unit: '°C', color: status === 'warning' ? 'red' : 'green' },
    { label: 'Ampere', value: ampere, unit: 'A', color: status === 'warning' ? 'red' : 'blue' }
  ],
  temperatureTrend: {
    label: 'Temperature',
    unit: '°C',
    upperLimit: 68,
    lowerLimit: 12,
    points: trend(tempBase, tempVariance)
  },
  ampereTrend: {
    label: 'Ampere',
    unit: 'A',
    upperLimit: status === 'warning' ? 23 : 34,
    lowerLimit: status === 'warning' ? 11 : 6,
    points: trend(ampere - 1.5, 1.8)
  }
});

const pelletingLines: PelletingLine[] = [
  {
    id: 'steam-press-line-1',
    name: 'Steam Press Line 1',
    status: 'running',
    machines: [
      machine('steam-press-1', 'Steam Press', 'steam-press', 'running', 82.4, 23.7, 36, 4),
      machine('pellet-press-1', 'Pellet Press', 'pellet-press', 'running', 76.1, 18.9, 35, 3),
      machine('cooler-1', 'Cooler', 'cooler', 'running', 34.6, 12.4, 35, 2)
    ]
  },
  {
    id: 'pellet-mill-line-2',
    name: 'Pellet Mill Line 2',
    status: 'warning',
    machines: [
      machine('steam-press-2', 'Steam Press', 'steam-press', 'running', 81.2, 22.1, 36, 4),
      machine('pellet-press-2', 'Pellet Press', 'pellet-press', 'warning', 87.2, 24.1, 54, 11),
      machine('cooler-2', 'Cooler', 'cooler', 'running', 36.8, 13.7, 36, 2)
    ]
  },
  {
    id: 'cooler-line-3',
    name: 'Cooler Line 3',
    status: 'running',
    machines: [
      machine('steam-press-3', 'Steam Press', 'steam-press', 'running', 81.2, 22.1, 36, 4),
      machine('pellet-press-3', 'Pellet Press', 'pellet-press', 'running', 75.3, 17.8, 35, 3),
      machine('cooler-3', 'Cooler', 'cooler', 'running', 33.1, 11.9, 35, 2)
    ]
  }
];

const dashboard: DashboardSnapshot = {
  progress: { producedTon: 96, targetTon: 120, currentPercent: 80 },
  processGroups: [
    {
      id: 'storage',
      name: 'Storage',
      asset: 'storage',
      status: 'running',
      lines: [
        { id: 'silo-line-1', name: 'Silo Line 1', unitCount: 3, status: 'running' },
        { id: 'silo-line-2', name: 'Silo Line 2', unitCount: 3, status: 'running' },
        { id: 'silo-line-3', name: 'Silo Line 3', unitCount: 3, status: 'running' },
        { id: 'silo-line-4', name: 'Silo Line 4', unitCount: 2, status: 'running' }
      ]
    },
    {
      id: 'grinding',
      name: 'Grinding',
      asset: 'grinding',
      status: 'running',
      lines: [
        { id: 'grinder-line-1', name: 'Grinder Line 1', unitCount: 3, status: 'running' },
        { id: 'grinder-line-2', name: 'Grinder Line 2', unitCount: 3, status: 'running' },
        { id: 'grinder-line-3', name: 'Grinder Line 3', unitCount: 3, status: 'running' },
        { id: 'grinder-line-4', name: 'Grinder Line 4', unitCount: 3, status: 'running' }
      ]
    },
    {
      id: 'coarse-mixing',
      name: 'Coarse Mixing',
      asset: 'coarse-mixing',
      status: 'running',
      lines: [
        { id: 'mixer-line-1', name: 'Mixer Line 1', unitCount: 3, status: 'running' },
        { id: 'mixer-line-2', name: 'Mixer Line 2', unitCount: 3, status: 'running' },
        { id: 'mixer-line-3', name: 'Mixer Line 3', unitCount: 3, status: 'running' }
      ]
    },
    {
      id: 'fine-mixing',
      name: 'Fine Mixing',
      asset: 'fine-mixing',
      status: 'running',
      lines: [
        { id: 'mixer-line-4', name: 'Mixer Line 1', unitCount: 3, status: 'running' },
        { id: 'mixer-line-5', name: 'Mixer Line 2', unitCount: 3, status: 'running' },
        { id: 'mixer-line-6', name: 'Mixer Line 3', unitCount: 3, status: 'running' }
      ]
    },
    {
      id: 'pelleting',
      name: 'Pelleting',
      asset: 'pelleting',
      status: 'warning',
      lines: [
        { id: 'pellet-mill-line-2', name: 'Pellet Mill Line 2', unitCount: 2, status: 'warning' },
        { id: 'steam-press-line-1', name: 'Steam Press Line 1', unitCount: 1, status: 'running' },
        { id: 'cooler-line-3', name: 'Cooler Line 3', unitCount: 1, status: 'running' }
      ]
    },
    {
      id: 'packing',
      name: 'Packing',
      asset: 'packing',
      status: 'running',
      lines: [
        { id: 'packing-line-1', name: 'Packing Line 1', unitCount: 2, status: 'running' },
        { id: 'packing-line-2', name: 'Packing Line 2', unitCount: 2, status: 'running' },
        { id: 'packing-line-3', name: 'Packing Line 3', unitCount: 2, status: 'running' }
      ]
    }
  ],
  quality: {
    pass: 75,
    pending: 12.5,
    failed: 12.5,
    failedBatches: [
      { time: '14:35', code: 'B-260515-02', line: 'Pellet Mill Line 02', issue: 'Hardness Low' },
      { time: '12:12', code: 'B-260515-06', line: 'Pellet Mill Line 02', issue: 'PDI Low' },
      { time: '10:24', code: 'B-260515-07', line: 'Pellet Mill Line 03', issue: 'Hardness Low' }
    ]
  },
  consumables: [
    { name: 'Cutter Blade B', percent: 8, status: 'out' },
    { name: 'Pallet 010', percent: 9, status: 'out' },
    { name: 'V-Belt (872)', percent: 10, status: 'out' },
    { name: 'Air Filter', percent: 12, status: 'low' },
    { name: 'Grease NLGI 2', percent: 13, status: 'low' },
    { name: 'Grease NLGI 1', percent: 15, status: 'low' },
    { name: 'Pallet 101', percent: 15, status: 'low' }
  ],
  alerts: [
    { time: '14:35', source: 'Pellet Line 02', message: 'High temperature' },
    { time: '13:58', source: 'Grinding Line 03', message: 'Motor overload' },
    { time: '12:44', source: 'Boiler 01', message: 'Steam pressure low' },
    { time: '11:20', source: 'Pellet Line 01', message: 'Ampere spike detected' },
    { time: '10:29', source: 'Cooler Line 01', message: 'Outlet temperature high' },
    { time: '09:47', source: 'Mixer Line 02', message: 'Vibration abnormal' },
    { time: '08:55', source: 'Silo Line 04', message: 'Feed rate unstable' }
  ]
};

@Injectable()
export class InMemoryMonitoringRepository extends MonitoringRepository {
  override getDashboardSnapshot(): Observable<DashboardSnapshot> {
    return of(dashboard);
  }

  override getPelletingSnapshot(): Observable<PelletingSnapshot> {
    return of({
      summary: { running: 2, warning: 1, stopped: 0 },
      lines: pelletingLines
    });
  }

  override getPelletingLine(lineId: string): Observable<PelletingLine | undefined> {
    return of(pelletingLines.find((line) => line.id === lineId));
  }
}
