import { Routes } from '@angular/router';
import { MonitoringShellComponent } from '@sunjin/monitoring/presentation';

export const routes: Routes = [
  {
    path: '',
    component: MonitoringShellComponent,
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () =>
          import('@sunjin/monitoring/presentation').then((m) => m.DashboardPageComponent)
      },
      {
        path: 'pelleting',
        loadComponent: () =>
          import('@sunjin/monitoring/presentation').then((m) => m.PelletingPageComponent)
      },
      {
        path: 'pelleting/:lineId',
        loadComponent: () =>
          import('@sunjin/monitoring/presentation').then((m) => m.LineDetailsPageComponent)
      },
      {
        path: 'settings/machine-alert-threshold',
        loadComponent: () =>
          import('@sunjin/monitoring/presentation').then(
            (m) => m.MachineSimulationSettingsPageComponent
          )
      }
    ]
  }
];
