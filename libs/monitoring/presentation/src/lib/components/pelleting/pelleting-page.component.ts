import { AsyncPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { GetPelletingSnapshotUseCase } from '@sunjin/monitoring/application';
import { Machine, MachineStatus, PelletingLine } from '@sunjin/monitoring/domain';
import { MonitoringStreamService } from '@sunjin/monitoring/infrastructure';
import { EMPTY, catchError, of, shareReplay, startWith, switchMap } from 'rxjs';
import { SimulationSettingsService } from '../../services/simulation-settings.service';
import { MachineVisualComponent } from '../shared/machine-visual.component';
import { StatusBadgeComponent } from '../shared/status-badge.component';

@Component({
  selector: 'sj-pelleting-page',
  standalone: true,
  imports: [AsyncPipe, MachineVisualComponent, RouterLink, StatusBadgeComponent],
  template: `
    @if (settings$ | async) {}
    @if (snapshot$ | async; as snapshot) {
      <p class="breadcrumb">Dashboard / <span>Pelleting</span></p>
      <section class="hero hero-pelleting">
        <div>
          <p>Pelleting</p>
          <h1>{{ statusHeadline(displaySummary(snapshot.lines)) }}</h1>
          <div class="status-bars"><span class="warning"></span><span></span><span></span></div>
          <dl class="hero-stats">
            <div><dt>Running</dt><dd>{{ displaySummary(snapshot.lines).running }}</dd></div>
            <div><dt>Warning</dt><dd>{{ displaySummary(snapshot.lines).warning }}</dd></div>
            <div><dt>Stop</dt><dd>{{ displaySummary(snapshot.lines).stopped }}</dd></div>
          </dl>
        </div>
        <div class="factory-hero pelleting-machine"><sj-machine-visual asset="pelleting" /></div>
      </section>

      <h2>Pelleting Lines</h2>
      <section class="line-grid">
        @for (line of snapshot.lines; track line.id) {
          <article class="line-card">
            <header>
              <a [routerLink]="['/pelleting', line.id]">{{ line.name }}</a>
              <sj-status-badge [status]="displayLineStatus(line)" />
            </header>
            <div class="machine-grid">
              @for (machine of line.machines; track machine.id) {
                <a class="machine-card" [class.warning]="displayMachineStatus(machine) === 'warning'" [routerLink]="['/pelleting', line.id]">
                  <sj-machine-visual [asset]="machine.asset" />
                  <h3>{{ machine.name }} <sj-status-badge [status]="displayMachineStatus(machine)" [label]="statusBadgeLabel(displayMachineStatus(machine))" /></h3>
                  @for (metric of machine.metrics; track metric.label) {
                    <p>{{ metric.label }}</p>
                    <strong [class]="metric.color">{{ metric.value }} {{ metric.unit }}</strong>
                  }
                </a>
              }
            </div>
          </article>
        }
      </section>
    }
  `
})
export class PelletingPageComponent {
  private readonly getSnapshot = inject(GetPelletingSnapshotUseCase);
  private readonly stream = inject(MonitoringStreamService);
  private readonly simulation = inject(SimulationSettingsService);

  readonly settings$ = this.simulation.load().pipe(
    catchError(() => of([])),
    shareReplay({ bufferSize: 1, refCount: true })
  );

  readonly snapshot$ = this.getSnapshot.execute().pipe(
    switchMap((snapshot) =>
      this.stream.pelleting().pipe(startWith(snapshot), catchError(() => EMPTY))
    )
  );

  statusBadgeLabel = statusBadgeLabel;
  statusHeadline = statusHeadline;

  displayMachineStatus(machine: Machine): MachineStatus {
    return this.simulation.displayMachineStatus(machine.id, machine.status);
  }

  displayLineStatus(line: PelletingLine): MachineStatus {
    return this.simulation.displayLineStatus(line.id, line.status);
  }

  displaySummary(lines: PelletingLine[]): { running: number; warning: number; stopped: number } {
    return lines.reduce(
      (summary, line) => {
        const status = this.displayLineStatus(line);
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

function statusHeadline(summary: { running: number; warning: number; stopped: number }): string {
  if (summary.warning > 0) {
    return 'Warning';
  }

  if (summary.stopped > 0) {
    return 'Stopped';
  }

  return 'Running';
}
