import { inject, Injectable } from '@angular/core';
import { MonitoringRepository, PelletingSnapshot } from '@sunjin/monitoring/domain';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class GetPelletingSnapshotUseCase {
  private readonly repository = inject(MonitoringRepository);

  execute(): Observable<PelletingSnapshot> {
    return this.repository.getPelletingSnapshot();
  }
}
