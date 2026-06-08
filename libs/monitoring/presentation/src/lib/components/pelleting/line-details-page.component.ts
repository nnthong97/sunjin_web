import { AsyncPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { GetPelletingLineUseCase } from '@sunjin/monitoring/application';
import {
  LineTelemetryFrame,
  Machine,
  MachineMetric,
  MachineStatus,
  MachineSensorFrame,
  PelletingLine,
  SensorReading,
  TrendSeries
} from '@sunjin/monitoring/domain';
import { MonitoringStreamService } from '@sunjin/monitoring/infrastructure';
import { EMPTY, catchError, map, of, scan, shareReplay, startWith, switchMap } from 'rxjs';
import { SimulationSettingsService } from '../../services/simulation-settings.service';
import { MachineVisualComponent } from '../shared/machine-visual.component';
import { StatusBadgeComponent } from '../shared/status-badge.component';
import { TrendChartComponent } from '../shared/trend-chart.component';

@Component({
  selector: 'sj-line-details-page',
  standalone: true,
  imports: [AsyncPipe, MachineVisualComponent, StatusBadgeComponent, TrendChartComponent],
  template: `
    @if (settings$ | async) {}
    @if (line$ | async; as line) {
      <p class="breadcrumb">Dashboard / Pelleting / <span>{{ line.name }}</span></p>
      <section class="hero hero-pelleting">
        <div>
          <p>Pelleting</p>
          <h1>{{ line.name }}</h1>
          <div class="status-bars"><span class="warning"></span><span></span><span></span></div>
          <dl class="hero-stats">
            <div><dt>Running</dt><dd>{{ statusSummary(line).running }}</dd></div>
            <div><dt>Warning</dt><dd>{{ statusSummary(line).warning }}</dd></div>
            <div><dt>Stop</dt><dd>{{ statusSummary(line).stopped }}</dd></div>
          </dl>
        </div>
        <div class="factory-hero pelleting-machine"><sj-machine-visual asset="pelleting" /></div>
      </section>

      <h2>Pelleting Lines</h2>
      <section class="details-list">
        @for (machine of line.machines; track machine.id) {
          <article class="detail-row" [class.warning]="displayMachineStatus(machine) === 'warning'">
            <aside>
              <h3>{{ machine.name }} <sj-status-badge [status]="displayMachineStatus(machine)" [label]="statusBadgeLabel(displayMachineStatus(machine))" /></h3>
              <sj-machine-visual [asset]="machine.asset" />
              @if (!isSensorOff(machine.id)) {
                @for (metric of machine.metrics; track metric.label) {
                  <p>{{ metric.label }}</p>
                  <strong [class]="metric.color">{{ metric.value }} {{ metric.unit }}</strong>
                }
              } @else {
                <p>Sensor state</p>
                <strong class="red">Stopped</strong>
              }
            </aside>
            @if (!isSensorOff(machine.id)) {
              <sj-trend-chart [title]="'Temperature Trend (°C)'" [series]="machine.temperatureTrend" />
              <sj-trend-chart [title]="'Ampere Trend (A)'" [series]="machine.ampereTrend" />
            } @else {
              <div class="sensor-off-panel">
                <strong>Temperature chart unavailable</strong>
                <span>Sensor is off</span>
              </div>
              <div class="sensor-off-panel">
                <strong>Ampere chart unavailable</strong>
                <span>Sensor is off</span>
              </div>
            }
          </article>
        }
      </section>
    }
  `
})
export class LineDetailsPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly getLine = inject(GetPelletingLineUseCase);
  private readonly stream = inject(MonitoringStreamService);
  private readonly simulation = inject(SimulationSettingsService);

  readonly settings$ = this.simulation.load().pipe(
    catchError(() => of([])),
    shareReplay({ bufferSize: 1, refCount: true })
  );

  readonly line$ = this.route.paramMap.pipe(
    map((params) => params.get('lineId') ?? 'pellet-mill-line-2'),
    switchMap((lineId) =>
      this.getLine.execute(lineId).pipe(
        switchMap((line) => {
          if (!line) {
            return of(undefined);
          }

          return this.stream.pelletingLine(lineId).pipe(
            startWith(line),
            scan((current, update) => mergeLineTelemetry(current, update), line),
            catchError(() => EMPTY)
          );
        })
      )
    )
  );

  statusBadgeLabel = statusBadgeLabel;

  isSensorOff(machineId: string): boolean {
    return this.simulation.get(machineId).sensorOff;
  }

  displayMachineStatus(machine: Machine): MachineStatus {
    return this.simulation.displayMachineStatus(machine.id, machine.status);
  }

  statusSummary(line: PelletingLine): { running: number; warning: number; stopped: number } {
    return line.machines.reduce(
      (summary, machine) => {
        const status = this.displayMachineStatus(machine);
        return { ...summary, [status]: summary[status] + 1 };
      },
      { running: 0, warning: 0, stopped: 0 }
    );
  }
}

function statusBadgeLabel(status: string): string {
  if (status === 'running') {
    return '✓';
  }

  if (status === 'warning') {
    return 'WARNING';
  }

  return 'STOPPED';
}

function mergeLineTelemetry(
  current: PelletingLine,
  update: PelletingLine | LineTelemetryFrame
): PelletingLine {
  if ('machines' in update && update.machines.every((machine) => 'metrics' in machine)) {
    return update as PelletingLine;
  }

  const telemetry = update as LineTelemetryFrame;
  const frames = new Map(telemetry.machines.map((machine) => [machine.machineId, machine]));

  return {
    ...current,
    status: telemetry.status,
    machines: current.machines.map((machine) => {
      const frame = frames.get(machine.id);
      return frame ? mergeMachineFrame(machine, frame) : machine;
    })
  };
}

function mergeMachineFrame(machine: Machine, frame: MachineSensorFrame): Machine {
  return {
    ...machine,
    status: frame.status,
    metrics: machine.metrics.map((metric) => mergeMetric(metric, frame.readings)),
    temperatureTrend: appendReading(machine.temperatureTrend, frame.readings, 'Temperature', 'temp'),
    ampereTrend: appendReading(machine.ampereTrend, frame.readings, 'Ampere', 'amp')
  };
}

function mergeMetric(metric: MachineMetric, readings: SensorReading[]): MachineMetric {
  const reading = findReading(readings, metric.label, metric.label.toLowerCase());
  if (!reading) {
    return metric;
  }

  return {
    ...metric,
    value: reading.value,
    unit: reading.unit,
    color: reading.status === 'warning' ? 'red' : metric.color
  };
}

function appendReading(
  trend: TrendSeries,
  readings: SensorReading[],
  label: string,
  sensorPrefix: string
): TrendSeries {
  const reading = findReading(readings, label, sensorPrefix);
  if (!reading) {
    return trend;
  }

  return {
    ...trend,
    upperLimit: reading.upperLimit ?? trend.upperLimit,
    lowerLimit: reading.lowerLimit ?? trend.lowerLimit,
    points: [...trend.points, reading.value].slice(-96)
  };
}

function findReading(
  readings: SensorReading[],
  label: string,
  sensorPrefix: string
): SensorReading | undefined {
  const normalizedLabel = label.toLowerCase();
  return readings.find(
    (reading) =>
      reading.label.toLowerCase() === normalizedLabel ||
      reading.sensorId.toLowerCase().startsWith(sensorPrefix)
  );
}
