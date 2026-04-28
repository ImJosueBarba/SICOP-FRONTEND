import { Component, OnInit, inject, ViewEncapsulation } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../auth/auth.service';

interface QuickAction {
  title: string;
  description: string;
  icon: string;
  route: string;
  color: string;
  roles: string[];
  badge?: string;  // etiqueta opcional (ej. "Excel")
}

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './home.html',
  styleUrl: './home.css',
  encapsulation: ViewEncapsulation.None
})
export class Home implements OnInit {
  private authService = inject(AuthService);
  
  currentUser: any = null;
  currentTime: string = '';
  
  quickActions: QuickAction[] = [
    // ── Formularios de registro ──────────────────────
    {
      title: 'Control de Operación',
      description: 'Registrar parámetros operacionales',
      icon: 'pi-cog',
      route: '/forms/control-operacion',
      color: 'blue',
      roles: ['OPERADOR']
    },
    {
      title: 'Producción por Filtros',
      description: 'Registro de producción diaria',
      icon: 'pi-filter',
      route: '/forms/produccion-filtros',
      color: 'green',
      roles: ['OPERADOR']
    },
    {
      title: 'Registro de Reactivos',
      description: 'Ingresos y egresos de reactivos',
      icon: 'pi-circle',
      route: '/forms/control-cloro',
      color: 'purple',
      roles: ['OPERADOR']
    },
    {
      title: 'Monitoreo Fisicoquímico',
      description: 'Análisis de parámetros de calidad',
      icon: 'pi-chart-bar',
      route: '/forms/monitoreo-fisicoquimico',
      color: 'orange',
      roles: ['OPERADOR']
    },
    {
      title: 'Consumo Diario',
      description: 'Registro diario de químicos',
      icon: 'pi-shopping-cart',
      route: '/forms/consumo-quimicos',
      color: 'indigo',
      roles: ['OPERADOR']
    },
    {
      title: 'Consumo Mensual',
      description: 'Consolidado mensual de consumos',
      icon: 'pi-calendar',
      route: '/forms/consumo-mensual',
      color: 'pink',
      roles: ['OPERADOR']
    },
    // ── Administrador ────────────────────────────────
    {
      title: 'Gestión de Usuarios',
      description: 'Administrar usuarios del sistema',
      icon: 'pi-users',
      route: '/admin',
      color: 'red',
      roles: ['ADMINISTRADOR']
    },
    {
      title: 'Logs de Auditoría',
      description: 'Historial de acciones del sistema',
      icon: 'pi-history',
      route: '/logs',
      color: 'teal',
      roles: ['ADMINISTRADOR']
    }
  ];

  // Acciones de reporte (exportar Excel) para el operador
  reporteActions: QuickAction[] = [
    {
      title: 'Reporte Operación',
      description: 'Exportar control de operación a Excel',
      icon: 'pi-file-excel',
      route: '/reportes/control-operacion',
      color: 'green',
      badge: 'Excel',
      roles: ['OPERADOR']
    },
    {
      title: 'Reporte Reactivos',
      description: 'Exportar registro de reactivos a Excel',
      icon: 'pi-file-excel',
      route: '/reportes/cloro-libre',
      color: 'teal',
      badge: 'Excel',
      roles: ['OPERADOR']
    },
    {
      title: 'Reporte Fisicoquímico',
      description: 'Exportar monitoreo fisicoquímico a Excel',
      icon: 'pi-file-excel',
      route: '/reportes/monitoreo-fisicoquimico',
      color: 'blue',
      badge: 'Excel',
      roles: ['OPERADOR']
    },
    {
      title: 'Reporte Filtros',
      description: 'Exportar producción por filtros a Excel',
      icon: 'pi-file-excel',
      route: '/reportes/produccion-filtros',
      color: 'purple',
      badge: 'Excel',
      roles: ['OPERADOR']
    },
    {
      title: 'Reporte Consumo Diario',
      description: 'Exportar consumo diario a Excel',
      icon: 'pi-file-excel',
      route: '/reportes/consumo-diario',
      color: 'indigo',
      badge: 'Excel',
      roles: ['OPERADOR']
    },
    {
      title: 'Reporte Consumo Mensual',
      description: 'Exportar consolidado mensual a Excel',
      icon: 'pi-file-excel',
      route: '/reportes/consumo-mensual',
      color: 'orange',
      badge: 'Excel',
      roles: ['OPERADOR']
    }
  ];

  ngOnInit() {
    this.authService.currentUser$.subscribe(user => {
      this.currentUser = user;
    });
    
    this.updateTime();
    setInterval(() => this.updateTime(), 1000);
  }

  updateTime() {
    const now = new Date();
    this.currentTime = now.toLocaleString('es-ES', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  hasAccess(roles: string[]): boolean {
    if (!this.currentUser) return false;
    // Use boolean flags (most reliable)
    if (roles.includes('OPERADOR') && this.currentUser.es_operador) return true;
    if (roles.includes('ADMINISTRADOR') && this.currentUser.es_administrador) return true;
    if (!this.currentUser.rol) return false;
    // Check categoria (case-insensitive)
    const cat = (this.currentUser.rol.categoria ?? '').toUpperCase().trim();
    if (cat && roles.some(r => r.toUpperCase() === cat)) return true;
    // Check rol.nombre as last fallback (e.g. 'Operador' -> 'OPERADOR')
    const nombre = (this.currentUser.rol.nombre ?? '').toUpperCase().trim();
    return nombre.length > 0 && roles.some(r => r.toUpperCase() === nombre);
  }

  getVisibleActions(): QuickAction[] {
    return this.quickActions.filter(action => this.hasAccess(action.roles));
  }

  getVisibleReportes(): QuickAction[] {
    return this.reporteActions.filter(action => this.hasAccess(action.roles));
  }
}
