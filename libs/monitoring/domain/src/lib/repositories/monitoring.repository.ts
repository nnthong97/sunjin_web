import { Observable } from 'rxjs';
import { DashboardSnapshot, PelletingLine, PelletingSnapshot } from '../entities/monitoring.models';

export abstract class MonitoringRepository {
  abstract getDashboardSnapshot(): Observable<DashboardSnapshot>;
  abstract getPelletingSnapshot(): Observable<PelletingSnapshot>;
  abstract getPelletingLine(lineId: string): Observable<PelletingLine | undefined>;
}
