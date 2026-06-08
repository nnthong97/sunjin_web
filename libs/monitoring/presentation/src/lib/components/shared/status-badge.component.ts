import { NgClass, TitleCasePipe } from '@angular/common';
import { Component, input } from '@angular/core';
import { MachineStatus } from '@sunjin/monitoring/domain';

@Component({
  selector: 'sj-status-badge',
  standalone: true,
  imports: [NgClass, TitleCasePipe],
  template: `
    <span class="status-badge" [ngClass]="status()">
      {{ label() || (status() | titlecase) }}
    </span>
  `
})
export class StatusBadgeComponent {
  readonly status = input.required<MachineStatus>();
  readonly label = input<string>();
}
