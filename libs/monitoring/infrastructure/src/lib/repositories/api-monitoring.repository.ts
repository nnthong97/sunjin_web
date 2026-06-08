import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import {
  DashboardSnapshot,
  MonitoringRepository,
  PelletingLine,
  PelletingSnapshot
} from '@sunjin/monitoring/domain';
import { Observable } from 'rxjs';

@Injectable()
export class ApiMonitoringRepository extends MonitoringRepository {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/monitoring';

  override getDashboardSnapshot(): Observable<DashboardSnapshot> {
    return this.http.get<DashboardSnapshot>(`${this.baseUrl}/dashboard`);
  }

  override getPelletingSnapshot(): Observable<PelletingSnapshot> {
    return this.http.get<PelletingSnapshot>(`${this.baseUrl}/pelleting`);
  }

  override getPelletingLine(lineId: string): Observable<PelletingLine | undefined> {
    return this.http.get<PelletingLine>(
      `${this.baseUrl}/pelleting/lines/${encodeURIComponent(lineId)}`
    );
  }
}
