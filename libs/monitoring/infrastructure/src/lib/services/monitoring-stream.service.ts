import { Injectable, NgZone, inject } from '@angular/core';
import {
  DashboardSnapshot,
  DashboardTelemetryFrame,
  LineTelemetryFrame,
  MachineSensorFrame,
  PelletingSnapshot
} from '@sunjin/monitoring/domain';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class MonitoringStreamService {
  private readonly zone = inject(NgZone);
  private readonly baseUrl = '/api/monitoring/stream';

  dashboard(): Observable<DashboardSnapshot | DashboardTelemetryFrame> {
    return this.listen<DashboardSnapshot | DashboardTelemetryFrame>(`${this.baseUrl}/dashboard`, [
      'dashboard.snapshot',
      'dashboard.update'
    ]);
  }

  pelleting(): Observable<PelletingSnapshot> {
    return this.listen<PelletingSnapshot>(`${this.baseUrl}/pelleting`, [
      'pelleting.snapshot',
      'pelleting.update'
    ]);
  }

  machineSensors(machineId: string): Observable<MachineSensorFrame> {
    return this.listen<MachineSensorFrame>(
      `${this.baseUrl}/machines/${encodeURIComponent(machineId)}/sensors`,
      ['machine.sensors']
    );
  }

  pelletingLine(lineId: string): Observable<LineTelemetryFrame> {
    return this.listen<LineTelemetryFrame>(
      `${this.baseUrl}/pelleting/lines/${encodeURIComponent(lineId)}`,
      ['line.telemetry']
    );
  }

  private listen<T>(url: string, eventNames: string[]): Observable<T> {
    return new Observable<T>((subscriber) => {
      const source = new EventSource(url);

      const onMessage = (event: MessageEvent<string>) => {
        this.zone.run(() => subscriber.next(JSON.parse(event.data) as T));
      };

      const onError = () => {
        // EventSource reconnects automatically. Keep the observable alive so
        // routed pages do not disappear during transient stream interruptions.
      };

      eventNames.forEach((eventName) => source.addEventListener(eventName, onMessage));
      source.addEventListener('error', onError);

      return () => {
        eventNames.forEach((eventName) => source.removeEventListener(eventName, onMessage));
        source.removeEventListener('error', onError);
        source.close();
      };
    });
  }
}
