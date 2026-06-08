import { Provider } from '@angular/core';
import { MonitoringRepository } from '@sunjin/monitoring/domain';
import { ApiMonitoringRepository } from './repositories/api-monitoring.repository';

export function provideMonitoringInfrastructure(): Provider[] {
  return [{ provide: MonitoringRepository, useClass: ApiMonitoringRepository }];
}
