import { inject, Injectable } from '@angular/core';
import { MonitoringRepository, PelletingLine } from '@sunjin/monitoring/domain';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class GetPelletingLineUseCase {
  private readonly repository = inject(MonitoringRepository);

  execute(lineId: string): Observable<PelletingLine | undefined> {
    return this.repository.getPelletingLine(lineId);
  }
}
