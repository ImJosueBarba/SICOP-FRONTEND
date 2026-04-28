import { Component, OnInit, inject, ViewEncapsulation } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-produccion-filtros-reporte',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './produccion-filtros-reporte.html',
  styleUrl: './produccion-filtros-reporte.css',
  encapsulation: ViewEncapsulation.None
})
export class ProduccionFiltrosReporte implements OnInit {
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
      (r.fecha ?? '').includes(q) || (r.hora ?? '').includes(q)
    );
  }

  get stats() {
    const r = this.registrosFiltrados;
    if (!r.length) return null;
    const caudales = r.map((x: any) => +x['caudal_total']).filter(v => !isNaN(v) && v > 0);
    const avg = (a: number[]) => a.length ? (a.reduce((x, y) => x + y, 0) / a.length).toFixed(2) : '-';
    return {
      total:     r.length,
      avgCaudal: avg(caudales),
      maxCaudal: caudales.length ? Math.max(...caudales).toFixed(2) : '-',
      minCaudal: caudales.length ? Math.min(...caudales).toFixed(2) : '-',
    };
  }

  ngOnInit() {
    this.cargarRegistros();
  }

  cargarRegistros() {
    this.loading = true;
    this.error = null;
    
    let url = 'http://localhost:8000/api/produccion-filtros/';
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
    this.http.get(`http://localhost:8000/api/produccion-filtros/exportar-excel/fecha/${fecha}`, { responseType: 'blob' })
      .subscribe({
        next: (blob: Blob) => {
          const a = document.createElement('a');
          a.href = window.URL.createObjectURL(blob);
          a.download = `Planta_LaEsperanza_ProduccionFiltros_${fecha}.xlsx`;
          a.click();
          window.URL.revokeObjectURL(a.href);
          this.exportando = false;
        },
        error: () => { alert('Error al exportar el archivo Excel'); this.exportando = false; }
      });
  }
}
