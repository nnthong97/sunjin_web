import { AsyncPipe, NgClass } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { GetPelletingSnapshotUseCase } from '@sunjin/monitoring/application';
import { Machine, PelletingLine } from '@sunjin/monitoring/domain';
import { combineLatest, map, shareReplay } from 'rxjs';
import {
  SimulationSettingsService,
  ThresholdSimulationMode
} from '../../services/simulation-settings.service';
import { MachineVisualComponent } from '../shared/machine-visual.component';
import { StatusBadgeComponent } from '../shared/status-badge.component';

@Component({
  selector: 'sj-machine-simulation-settings-page',
  standalone: true,
  imports: [AsyncPipe, MachineVisualComponent, NgClass, RouterLink, StatusBadgeComponent],
  template: `
    @if (snapshot$ | async; as snapshot) {
      <p class="breadcrumb">Settings / <span>Machine Alert Threshold</span></p>
      <section class="settings-head">
        <div>
          <p>Simulation Control</p>
          <h1>Machine Sensors</h1>
        </div>
        <dl class="settings-summary">
          <div><dt>Lines</dt><dd>{{ snapshot.lines.length }}</dd></div>
          <div><dt>Machines</dt><dd>{{ machineCount(snapshot.lines) }}</dd></div>
          <div><dt>Active</dt><dd>{{ simulation.activeCount() }}</dd></div>
        </dl>
        <button class="secondary-action" type="button" (click)="resetAll()">Reset</button>
      </section>

      <section class="settings-grid">
        @for (line of snapshot.lines; track line.id) {
          <article class="settings-section">
            <header>
              <div>
                <h2>{{ line.name }}</h2>
                <span>{{ line.machines.length }} machines</span>
              </div>
              <a [routerLink]="['/pelleting', line.id]">View line</a>
            </header>

            <div class="simulation-list">
              @for (machine of line.machines; track machine.id) {
                <article class="simulation-row" [class.active]="isActive(machine.id)">
                  <div class="machine-meta">
                    <sj-machine-visual [asset]="machine.asset" />
                    <div>
                      <h3>{{ machine.name }}</h3>
                      <p>{{ machine.id }}</p>
                      <sj-status-badge [status]="simulationStatus(machine.id)" [label]="settingLabel(machine.id)" />
                    </div>
                  </div>

                  <label class="switch-control">
                    <span>Sensor</span>
                    <button
                      type="button"
                      class="switch"
                      [class.on]="isSensorOn(machine.id)"
                      [attr.aria-pressed]="isSensorOn(machine.id)"
                      [attr.aria-label]="isSensorOn(machine.id) ? 'Turn sensor off' : 'Turn sensor on'"
                      (click)="toggleSensor(machine.id)"
                    >
                      <span></span>
                    </button>
                    <b [class.off]="!isSensorOn(machine.id)">{{ isSensorOn(machine.id) ? 'On' : 'Off' }}</b>
                  </label>

                  <div class="threshold-control">
                    <span>Threshold</span>
                    <div class="segmented-control">
                      @for (mode of thresholdModes; track mode.value) {
                        <button
                          type="button"
                          [ngClass]="mode.value"
                          [class.active]="simulation.get(machine.id).thresholdMode === mode.value"
                          [attr.aria-pressed]="simulation.get(machine.id).thresholdMode === mode.value"
                          (click)="setThresholdMode(machine.id, mode.value)"
                        >
                          {{ mode.label }}
                        </button>
                      }
                    </div>
                  </div>

                  <div class="simulation-state" [ngClass]="simulation.get(machine.id).thresholdMode">
                    {{ stateText(machine) }}
                  </div>
                </article>
              }
            </div>
          </article>
        }
      </section>
    }
  `
})
export class MachineSimulationSettingsPageComponent {
  private readonly getSnapshot = inject(GetPelletingSnapshotUseCase);
  readonly simulation = inject(SimulationSettingsService);

  readonly snapshot$ = combineLatest([this.getSnapshot.execute(), this.simulation.load()]).pipe(
    map(([snapshot]) => snapshot),
    shareReplay({ bufferSize: 1, refCount: true })
  );
  readonly thresholdModes: Array<{ value: ThresholdSimulationMode; label: string }> = [
    { value: 'down', label: 'Down' },
    { value: 'normal', label: 'Normal' },
    { value: 'up', label: 'Up' }
  ];

  machineCount(lines: PelletingLine[]): number {
    return lines.reduce((count, line) => count + line.machines.length, 0);
  }

  isActive(machineId: string): boolean {
    const setting = this.simulation.get(machineId);
    return setting.sensorOff || setting.thresholdMode !== 'normal';
  }

  isSensorOn(machineId: string): boolean {
    return !this.simulation.get(machineId).sensorOff;
  }

  toggleSensor(machineId: string): void {
    this.simulation.toggleSensor(machineId).subscribe();
  }

  setThresholdMode(machineId: string, thresholdMode: ThresholdSimulationMode): void {
    this.simulation.setThresholdMode(machineId, thresholdMode).subscribe();
  }

  resetAll(): void {
    this.simulation.resetAll().subscribe();
  }

  stateText(machine: Machine): string {
    const setting = this.simulation.get(machine.id);
    if (setting.sensorOff) {
      return 'Sensor off';
    }

    if (setting.thresholdMode === 'up') {
      return 'Crossing high';
    }

    if (setting.thresholdMode === 'down') {
      return 'Crossing low';
    }

    return 'Normal';
  }

  simulationStatus(machineId: string): 'running' | 'warning' | 'stopped' {
    const setting = this.simulation.get(machineId);
    if (setting.sensorOff) {
      return 'stopped';
    }

    if (setting.thresholdMode !== 'normal') {
      return 'warning';
    }

    return 'running';
  }

  settingLabel(machineId: string): string {
    return this.stateText({ id: machineId } as Machine);
  }
}
