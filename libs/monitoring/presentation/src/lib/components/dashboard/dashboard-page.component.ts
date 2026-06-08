import { AsyncPipe, DecimalPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { GetDashboardSnapshotUseCase } from '@sunjin/monitoring/application';
import { DashboardSnapshot, DashboardTelemetryFrame, MachineStatus } from '@sunjin/monitoring/domain';
import { MonitoringStreamService } from '@sunjin/monitoring/infrastructure';
import { EMPTY, catchError, of, scan, shareReplay, startWith, switchMap } from 'rxjs';
import { SimulationSettingsService } from '../../services/simulation-settings.service';
import { MachineVisualComponent } from '../shared/machine-visual.component';
import { StatusBadgeComponent } from '../shared/status-badge.component';

@Component({
  selector: 'sj-dashboard-page',
  standalone: true,
  imports: [AsyncPipe, DecimalPipe, MachineVisualComponent, RouterLink, StatusBadgeComponent],
  template: `
    @if (settings$ | async) {}
    @if (snapshot$ | async; as snapshot) {
      <section class="hero hero-dashboard">
        <div>
          <h1>Production Progress Today</h1>
          <div class="hero-number">
            {{ snapshot.progress.producedTon | number: '1.1-1' }}
            <span>/ {{ snapshot.progress.targetTon | number: '1.1-1' }} ton</span>
          </div>
          <div class="progress-track"><span [style.width.%]="snapshot.progress.currentPercent"></span></div>
          <dl class="hero-stats">
            <div><dt>Current progress</dt><dd>{{ snapshot.progress.currentPercent | number: '1.1-1' }}%</dd></div>
            <div><dt>Remaining</dt><dd>{{ snapshot.progress.targetTon - snapshot.progress.producedTon | number: '1.1-1' }} ton</dd></div>
          </dl>
        </div>
        <div class="factory-hero"><sj-machine-visual asset="factory" /></div>
      </section>

      <h2>Production Process Overview</h2>
      <section class="process-grid">
        @for (group of snapshot.processGroups; track group.id) {
          <article class="process-card" [class.warning]="group.status === 'warning'">
            <sj-machine-visual [asset]="group.asset" />
            <h3>{{ group.name }} <sj-status-badge [status]="group.status" [label]="statusBadgeLabel(group.status)" /></h3>
            <div class="line-list">
              @for (line of group.lines; track line.id) {
                <a [routerLink]="group.id === 'pelleting' ? ['/pelleting', line.id] : null">
                  <span>{{ line.name }} ({{ line.unitCount }})</span>
                  <b [class.warn]="displayLineStatus(line.id, line.status) !== 'running'">{{ statusText(displayLineStatus(line.id, line.status)) }}</b>
                </a>
              }
            </div>
          </article>
        }
      </section>

      <section class="dashboard-panels">
        <article class="panel quality">
          <h3>Quality Summary Today</h3>
          <div class="donut-wrap">
            <div class="donut"></div>
            <span class="donut-label pass">Pass<br><b>{{ snapshot.quality.pass }}.0%</b></span>
            <span class="donut-label pending">Pending<br><b>{{ snapshot.quality.pending }}%</b></span>
            <span class="donut-label failed">Failed<br><b>{{ snapshot.quality.failed }}%</b></span>
          </div>
          <div class="panel-head">
            <strong>Recent Failed Batches</strong>
            <a>View all</a>
          </div>
          <div class="table-list compact">
            @for (batch of snapshot.quality.failedBatches; track batch.code) {
              <div><span>{{ batch.time }}</span><b>{{ batch.code }}</b><span>{{ batch.line }}</span><span>{{ batch.issue }}</span></div>
            }
          </div>
        </article>

        <article class="panel">
          <div class="panel-head"><h3>Consumable Status</h3><a>View all</a></div>
          <div class="consumables">
            @for (item of snapshot.consumables; track item.name) {
              <div>
                <span>{{ item.name }}</span>
                <meter min="0" max="100" [value]="item.percent"></meter>
                <b>{{ item.percent | number: '1.1-1' }}%</b>
                <em [class.out]="item.status === 'out'">{{ item.status === 'out' ? 'Out of Stock' : 'Low Stock' }}</em>
              </div>
            }
          </div>
        </article>

        <article class="panel">
          <div class="panel-head"><h3>Activity Alert</h3><a>View all</a></div>
          <div class="table-list alerts">
            @for (alert of snapshot.alerts; track alert.time + alert.source) {
              <div><span>{{ alert.time }}</span><b>{{ alert.source }}</b><span>{{ alert.message }}</span></div>
            }
          </div>
        </article>
      </section>
    }
  `
})
export class DashboardPageComponent {
  private readonly getSnapshot = inject(GetDashboardSnapshotUseCase);
  private readonly stream = inject(MonitoringStreamService);
  private readonly simulation = inject(SimulationSettingsService);

  readonly settings$ = this.simulation.load().pipe(
    catchError(() => of([])),
    shareReplay({ bufferSize: 1, refCount: true })
  );

  readonly snapshot$ = this.getSnapshot.execute().pipe(
    switchMap((snapshot) =>
      this.stream.dashboard().pipe(
        startWith(snapshot),
        scan((current, update) => mergeDashboardSnapshot(current, update), snapshot),
        catchError(() => EMPTY)
      )
    )
  );

  statusBadgeLabel = statusBadgeLabel;
  statusText = statusText;

  displayLineStatus(lineId: string, apiStatus: MachineStatus): MachineStatus {
    return this.simulation.displayLineStatus(lineId, apiStatus);
  }
}

function statusBadgeLabel(status: string): string {
  if (status === 'running') {
    return '✓';
  }

  return statusText(status);
}

function statusText(status: string): string {
  if (status === 'warning') {
    return 'WARNING';
  }

  if (status === 'stopped') {
    return 'STOPPED';
  }

  return 'Running';
}

function mergeDashboardSnapshot(
  current: DashboardSnapshot,
  update: DashboardSnapshot | DashboardTelemetryFrame
): DashboardSnapshot {
  return {
    ...current,
    ...update,
    progress: update.progress ?? current.progress,
    processGroups: update.processGroups ?? current.processGroups,
    quality: update.quality ?? current.quality,
    consumables: update.consumables ?? current.consumables,
    alerts: update.alerts ?? current.alerts
  };
}
