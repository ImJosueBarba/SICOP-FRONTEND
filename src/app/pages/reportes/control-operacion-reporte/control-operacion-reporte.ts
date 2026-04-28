import { Component, OnInit, inject, ViewEncapsulation } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-control-operacion-reporte',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './control-operacion-reporte.html',
  styleUrl: './control-operacion-reporte.css',
  encapsulation: ViewEncapsulation.None
})
export class ControlOperacionReporte implements OnInit {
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
      (r.fecha ?? '').includes(q) || (r.hora ?? '').toLowerCase().includes(q)
    );
  }

  get stats() {
    const r = this.registrosFiltrados;
    if (!r.length) return null;
    const vals = (f: string) => r.map((x: any) => +x[f]).filter(v => !isNaN(v) && v > 0);
    const avg  = (a: number[]) => a.length ? (a.reduce((x, y) => x + y, 0) / a.length).toFixed(2) : '-';
    const turbAC = vals('turbedad_ac');
    return {
      total:     r.length,
      avgTurbAC: avg(turbAC),
      maxTurbAC: turbAC.length ? Math.max(...turbAC).toFixed(2) : '-',
      avgTurbAT: avg(vals('turbedad_at')),
      avgCloro:  avg(vals('cloro_residual')),
    };
  }

  ngOnInit() {
    this.cargarRegistros();
  }

  cargarRegistros() {
    this.loading = true;
    this.error = null;
    
    let url = 'http://localhost:8000/api/control-operacion/';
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
    const fecha = this.fechaInicio || this.registros[0]?.fecha || new Date().toISOString().split('T')[0];
    this.http.get(`http://localhost:8000/api/control-operacion/exportar-excel/fecha/${fecha}`, { responseType: 'blob' })
      .subscribe({
        next: (blob: Blob) => {
          const a = document.createElement('a');
          a.href = window.URL.createObjectURL(blob);
          a.download = `Planta_LaEsperanza_ControlOperacion_${fecha}.xlsx`;
          a.click();
          window.URL.revokeObjectURL(a.href);
          this.exportando = false;
        },
        error: () => { alert('Error al exportar el archivo Excel'); this.exportando = false; }
      });
  }
}
