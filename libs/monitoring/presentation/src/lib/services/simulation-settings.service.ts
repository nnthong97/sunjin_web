import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { MachineStatus } from '@sunjin/monitoring/domain';
import { Observable, tap } from 'rxjs';

export type ThresholdSimulationMode = 'normal' | 'down' | 'up';

export interface MachineSimulationSettings {
  machineId: string;
  machineName: string;
  lineId: string;
  sensorOff: boolean;
  thresholdMode: ThresholdSimulationMode;
}

export interface UpdateMachineSimulationSettingsRequest {
  sensorOff?: boolean;
  thresholdMode?: ThresholdSimulationMode;
}

const defaultSettings = (machineId: string): MachineSimulationSettings => ({
  machineId,
  machineName: machineId,
  lineId: '',
  sensorOff: false,
  thresholdMode: 'normal'
});

@Injectable({ providedIn: 'root' })
export class SimulationSettingsService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/monitoring/settings/machines';
  private readonly settings = signal<Record<string, MachineSimulationSettings>>({});

  readonly activeCount = computed(() =>
    Object.values(this.settings()).filter(
      (setting) => setting.sensorOff || setting.thresholdMode !== 'normal'
    ).length
  );

  get(machineId: string): MachineSimulationSettings {
    return this.settings()[machineId] ?? defaultSettings(machineId);
  }

  displayMachineStatus(machineId: string, apiStatus: MachineStatus): MachineStatus {
    const setting = this.settings()[machineId];
    if (!setting) {
      return apiStatus;
    }

    if (setting.sensorOff) {
      return 'stopped';
    }

    if (setting.thresholdMode !== 'normal') {
      return 'warning';
    }

    return apiStatus === 'stopped' ? 'running' : apiStatus;
  }

  displayLineStatus(lineId: string, apiStatus: MachineStatus): MachineStatus {
    const lineSettings = Object.values(this.settings()).filter((setting) => setting.lineId === lineId);
    if (lineSettings.length === 0) {
      return apiStatus;
    }

    if (lineSettings.some((setting) => setting.thresholdMode !== 'normal')) {
      return 'warning';
    }

    if (lineSettings.every((setting) => setting.sensorOff)) {
      return 'stopped';
    }

    return apiStatus === 'stopped' ? 'running' : apiStatus;
  }

  load(): Observable<MachineSimulationSettings[]> {
    return this.http.get<MachineSimulationSettings[]>(this.baseUrl).pipe(
      tap((settings) => {
        this.settings.set(
          Object.fromEntries(settings.map((setting) => [setting.machineId, setting]))
        );
      })
    );
  }

  toggleSensor(machineId: string): Observable<MachineSimulationSettings> {
    const current = this.get(machineId);
    return this.patch(machineId, { sensorOff: !current.sensorOff });
  }

  setThresholdMode(
    machineId: string,
    thresholdMode: ThresholdSimulationMode
  ): Observable<MachineSimulationSettings> {
    return this.patch(machineId, { thresholdMode });
  }

  resetAll(): Observable<MachineSimulationSettings[]> {
    const activeSettings = Object.values(this.settings()).filter(
      (setting) => setting.sensorOff || setting.thresholdMode !== 'normal'
    );

    if (activeSettings.length === 0) {
      return this.load();
    }

    return new Observable<MachineSimulationSettings[]>((subscriber) => {
      const results: MachineSimulationSettings[] = [];
      let completed = 0;

      activeSettings.forEach((setting) => {
        this.patch(setting.machineId, { sensorOff: false, thresholdMode: 'normal' }).subscribe({
          next: (updated) => results.push(updated),
          error: (error) => subscriber.error(error),
          complete: () => {
            completed += 1;
            if (completed === activeSettings.length) {
              subscriber.next(results);
              subscriber.complete();
            }
          }
        });
      });
    });
  }

  private patch(
    machineId: string,
    request: UpdateMachineSimulationSettingsRequest
  ): Observable<MachineSimulationSettings> {
    return this.http
      .patch<MachineSimulationSettings>(`${this.baseUrl}/${encodeURIComponent(machineId)}`, request)
      .pipe(tap((setting) => this.update(setting)));
  }

  private update(setting: MachineSimulationSettings): void {
    this.settings.update((settings) => ({ ...settings, [setting.machineId]: setting }));
  }
}
