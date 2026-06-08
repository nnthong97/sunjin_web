import { inject, Injectable } from '@angular/core';
import { DashboardSnapshot, MonitoringRepository } from '@sunjin/monitoring/domain';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class GetDashboardSnapshotUseCase {
  private readonly repository = inject(MonitoringRepository);

  execute(): Observable<DashboardSnapshot> {
    return this.repository.getDashboardSnapshot();
  }
}
