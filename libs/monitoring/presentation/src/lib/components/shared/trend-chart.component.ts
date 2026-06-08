import { Component, computed, input } from '@angular/core';
import { TrendSeries } from '@sunjin/monitoring/domain';

@Component({
  selector: 'sj-trend-chart',
  standalone: true,
  template: `
    <div class="chart-head">
      <strong>{{ title() }}</strong>
      <span><i class="line main"></i>{{ series().label }}</span>
      <span><i class="line upper"></i>Upper limit</span>
      <span><i class="line lower"></i>Lower limit</span>
    </div>
    <svg class="trend-chart" viewBox="0 0 720 250" preserveAspectRatio="none">
      <g class="grid">
        @for (x of gridX; track x) {
          <line [attr.x1]="x" y1="20" [attr.x2]="x" y2="220" />
        }
        @for (y of gridY; track y) {
          <line x1="42" [attr.y1]="y" x2="700" [attr.y2]="y" />
        }
      </g>
      <line class="limit upper" x1="42" [attr.y1]="limitY(series().upperLimit)" x2="700" [attr.y2]="limitY(series().upperLimit)" />
      <line class="limit lower" x1="42" [attr.y1]="limitY(series().lowerLimit)" x2="700" [attr.y2]="limitY(series().lowerLimit)" />
      <polyline class="series" [attr.points]="points()" />
      @for (tick of axisTicks; track tick.label) {
        <text class="axis-label" [attr.x]="tick.x" y="238">{{ tick.label }}</text>
      }
    </svg>
  `
})
export class TrendChartComponent {
  readonly series = input.required<TrendSeries>();
  readonly title = input.required<string>();
  readonly gridX = [42, 152, 262, 372, 482, 592, 700];
  readonly gridY = [20, 70, 120, 170, 220];
  readonly axisTicks = [
    { label: '0', x: 42 },
    { label: '4', x: 152 },
    { label: '8', x: 262 },
    { label: '12', x: 372 },
    { label: '16', x: 482 },
    { label: '20', x: 592 },
    { label: '24', x: 700 }
  ];

  readonly points = computed(() => {
    const values = this.series().points;
    const max = Math.max(this.series().upperLimit + 12, ...values);
    const min = Math.min(0, this.series().lowerLimit - 8, ...values);
    return values
      .map((value, index) => {
        const x = 42 + (index / (values.length - 1)) * 658;
        const y = 220 - ((value - min) / (max - min)) * 200;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  });

  limitY(value: number): number {
    const values = this.series().points;
    const max = Math.max(this.series().upperLimit + 12, ...values);
    const min = Math.min(0, this.series().lowerLimit - 8, ...values);
    return 220 - ((value - min) / (max - min)) * 200;
  }
}
