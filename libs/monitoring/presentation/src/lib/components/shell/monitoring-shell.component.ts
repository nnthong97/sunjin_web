import { NgClass } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { ThemeService } from '../../services/theme.service';

@Component({
  selector: 'sj-monitoring-shell',
  standalone: true,
  imports: [NgClass, RouterLink, RouterLinkActive, RouterOutlet],
  template: `
    <div class="app-frame" [ngClass]="theme.mode()">
      <aside class="sidebar">
        <a class="brand" routerLink="/">Sunjin</a>
        <nav>
          <a routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">
            <span class="nav-icon">▥</span>Dashboard
          </a>
          <a><span class="nav-icon">□</span>Reports</a>
          <a><span class="nav-icon">▣</span>Quality Control</a>
          <a><span class="nav-icon">☷</span>Users</a>
          <a><span class="nav-icon">⌂</span>Storage</a>
          <a class="sub">Inventory</a>
          <a class="sub">Process Item Consumption</a>
          <a routerLink="/settings/machine-alert-threshold" routerLinkActive="active">
            <span class="nav-icon">⚙</span>Settings
          </a>
          <a class="sub" routerLink="/settings/machine-alert-threshold" routerLinkActive="active">
            Machine Alert Threshold
          </a>
          <a class="sub">Inventory Low Threshold</a>
          <a class="sub">Alert Recipients</a>
          <a class="sub">System Service Status</a>
        </nav>
      </aside>

      <section class="workspace">
        <header class="topbar">
          <div></div>
          <div class="top-actions">
            <button class="flag" type="button" aria-label="Language">🇺🇸 <span>EN</span></button>
            <button class="icon-button" type="button" aria-label="Notifications">⌁</button>
            <button class="theme-toggle" type="button" (click)="theme.toggle()">
              {{ theme.mode() === 'light' ? 'Dark' : 'Light' }}
            </button>
            <span>Administrator</span>
            <span class="avatar"></span>
          </div>
        </header>
        <main>
          <router-outlet />
        </main>
      </section>
    </div>
  `
})
export class MonitoringShellComponent {
  readonly theme = inject(ThemeService);
}
