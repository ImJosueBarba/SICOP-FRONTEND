import { Component, OnInit, inject, ViewEncapsulation } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-cloro-libre-reporte',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './cloro-libre-reporte.html',
  styleUrl: './cloro-libre-reporte.css',
  encapsulation: ViewEncapsulation.None
})
export class CloroLibreReporte implements OnInit {
  private http = inject(HttpClient);

  registros: any[] = [];
  loading = false;
  exportando = false;
  error: string | null = null;

  fechaInicio = '';
  fechaFin = '';
  textoBusqueda = '';

  get registrosFiltrados(): any[] {
    if (!this.textoBusqueda.trim()) return this.registros;
    const q = this.textoBusqueda.toLowerCase();
    return this.registros.filter(r =>
      (r.fecha_mes ?? '').includes(q) ||
      (r.documento_soporte ?? '').toLowerCase().includes(q) ||
      (r.proveedor_solicitante ?? '').toLowerCase().includes(q) ||
      (r.especificacion ?? '').toLowerCase().includes(q)
    );
  }

  get stats() {
    const r = this.registrosFiltrados;
    if (!r.length) return null;
    const sum = (f: string) => r.reduce((a: number, x: any) => a + (+x[f] || 0), 0);
    return {
      total:         r.length,
      totalEntradas: sum('cantidad_entra').toFixed(2),
      totalSalidas:  sum('cantidad_sale').toFixed(2),
    };
  }

  ngOnInit() {
    this.cargarRegistros();
  }

  cargarRegistros() {
    this.loading = true;
    this.error = null;
    
    let url = 'http://localhost:8000/api/control-cloro/';
    const params: string[] = [];
    
    if (this.fechaInicio) {
      params.push(`fecha_inicio=${this.fechaInicio}`);
    }
    if (this.fechaFin) {
      params.push(`fecha_fin=${this.fechaFin}`);
    }
    
    if (params.length > 0) {
      url += '?' + params.join('&');
    }

    this.http.get<any[]>(url).subscribe({
      next: (data) => {
        this.registros = data;
        this.loading = false;
      },
      error: (err) => {
        this.error = 'Error al cargar los registros';
        console.error(err);
        this.loading = false;
      }
    });
  }

  filtrar() {
    this.cargarRegistros();
  }

  limpiarFiltros() {
    this.fechaInicio = '';
    this.fechaFin = '';
    this.textoBusqueda = '';
    this.cargarRegistros();
  }

  exportarExcel() {
    if (!this.registros.length) { alert('No hay datos para exportar'); return; }
    this.exportando = true;
    const mes = this.fechaInicio ? this.fechaInicio.substring(0, 7) : new Date().toISOString().substring(0, 7);
    this.http.get(`http://localhost:8000/api/control-cloro/exportar-excel/mes/${mes}`, { responseType: 'blob' })
      .subscribe({
        next: (blob: Blob) => {
          const a = document.createElement('a');
          a.href = window.URL.createObjectURL(blob);
          a.download = `Planta_LaEsperanza_Reactivos_${mes}.xlsx`;
          a.click();
          window.URL.revokeObjectURL(a.href);
          this.exportando = false;
        },
        error: () => { alert('Error al exportar el archivo Excel'); this.exportando = false; }
      });
  }
}
