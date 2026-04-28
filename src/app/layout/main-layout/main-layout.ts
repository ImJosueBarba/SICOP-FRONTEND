import { Component, OnInit, inject, signal, ViewChild, ViewEncapsulation } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs/operators';
import { Sidebar } from '../sidebar/sidebar';
import { Header } from '../header/header';

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [CommonModule, RouterModule, Sidebar, Header],
  templateUrl: './main-layout.html',
  styleUrl: './main-layout.css',
  encapsulation: ViewEncapsulation.None
})
export class MainLayout implements OnInit {
  @ViewChild(Sidebar) sidebar!: Sidebar;

  private router = inject(Router);

  sidebarOpen = signal(false);

  ngOnInit() {
    // Auto-close mobile sidebar after navigating to any route
    this.router.events
      .pipe(filter(e => e instanceof NavigationEnd))
      .subscribe(() => {
        if (window.innerWidth <= 1024) {
          this.sidebarOpen.set(false);
        }
      });
  }

  toggleSidebar() {
    if (window.innerWidth <= 1024) {
      this.sidebarOpen.update(val => !val);
    } else {
      if (this.sidebar) {
        this.sidebar.toggleSidebar();
      }
    }
  }

  toggleSidebarMobile() {
    this.sidebarOpen.update(val => !val);
  }

  get sidebarCollapsed() {
    return this.sidebar?.sidebarCollapsed() || false;
  }
}
