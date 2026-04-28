import { Component, OnInit, inject, ViewEncapsulation } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import * as ExcelJS from 'exceljs';

@Component({
  selector: 'app-consumo-mensual-reporte',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './consumo-mensual-reporte.html',
  styleUrl: './consumo-mensual-reporte.css',
  encapsulation: ViewEncapsulation.None
})
export class ConsumoMensualReporte implements OnInit {
  private http = inject(HttpClient);

  registros: any[] = [];
  loading = false;
  exportando = false;
  error: string | null = null;

  mesSeleccionado = '';
  anioSeleccionado = '';
  quimicoSeleccionado = '';
  textoBusqueda = '';

  get registrosFiltrados(): any[] {
    if (!this.textoBusqueda.trim()) return this.registros;
    const q = this.textoBusqueda.toLowerCase();
    return this.registros.filter(r =>
      (r.fecha ?? '').includes(q) ||
      (r.quimico?.nombre ?? '').toLowerCase().includes(q)
    );
  }

  get stats() {
    const r = this.registrosFiltrados;
    if (!r.length) return null;
    const vals = r.map((x: any) => +x['produccion_m3_dia']).filter(v => !isNaN(v) && v > 0);
    const total = vals.reduce((a, b) => a + b, 0);
    return {
      total:     r.length,
      totalProd: total.toFixed(1),
      avgProd:   vals.length ? (total / vals.length).toFixed(1) : '-',
    };
  }

  ngOnInit() {
    this.cargarRegistros();
  }

  cargarRegistros() {
    this.loading = true;
    this.error = null;
    
    let url = 'http://localhost:8000/api/consumo-mensual/';
    const params: string[] = [];
    
    if (this.mesSeleccionado) {
      params.push(`mes=${this.mesSeleccionado}`);
    }
    if (this.anioSeleccionado) {
      params.push(`anio=${this.anioSeleccionado}`);
    }
    if (this.quimicoSeleccionado) {
      params.push(`quimico=${this.quimicoSeleccionado}`);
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
    this.mesSeleccionado = '';
    this.anioSeleccionado = '';
    this.quimicoSeleccionado = '';
    this.textoBusqueda = '';
    this.cargarRegistros();
  }

  async exportarExcel() {
    if (!this.registros.length) { alert('No hay datos para exportar'); return; }
    this.exportando = true;
    try {
      const wb = new ExcelJS.Workbook();
      wb.creator = 'SICOP - Planta La Esperanza';
      wb.created = new Date();
      const ws = wb.addWorksheet('Consumo Mensual', {
        pageSetup: { paperSize: 9, orientation: 'landscape' }
      });
      ws.columns = [
        { header: 'Fecha',               key: 'fecha',             width: 13 },
        { header: 'Químico',             key: 'quimico',           width: 23 },
        { header: 'Mes',                 key: 'mes',               width: 9  },
        { header: 'Año',                 key: 'anio',              width: 9  },
        { header: 'Consumo (kg)',        key: 'consumo_kg',        width: 15 },
        { header: 'Ingreso (kg)',        key: 'ingreso_kg',        width: 15 },
        { header: 'Guía #',             key: 'guia_numero',       width: 12 },
        { header: 'Remanente (kg)',      key: 'remanente_kg',      width: 15 },
        { header: 'Producción (m³/día)', key: 'produccion_m3_dia', width: 20 },
      ];
      const hdr = ws.getRow(1);
      hdr.font      = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 };
      hdr.fill      = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0C4A6E' } };
      hdr.alignment = { vertical: 'middle', horizontal: 'center' };
      hdr.height    = 20;
      this.registros.forEach((reg, i) => {
        const row = ws.addRow({
          fecha: reg.fecha, quimico: reg.quimico?.nombre || reg.quimico_id,
          mes: reg.mes, anio: reg.anio, consumo_kg: reg.consumo_kg,
          ingreso_kg: reg.ingreso_kg, guia_numero: reg.guia_numero,
          remanente_kg: reg.remanente_kg, produccion_m3_dia: reg.produccion_m3_dia,
        });
        if (i % 2 === 1) row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEFF6FF' } };
      });
      const mes = this.mesSeleccionado.toString().padStart(2, '0') || (new Date().getMonth() + 1).toString().padStart(2, '0');
      const anio = this.anioSeleccionado || new Date().getFullYear().toString();
      const buffer = await wb.xlsx.writeBuffer();
      const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Planta_LaEsperanza_ConsumoMensual_${anio}-${mes}.xlsx`;
      a.click();
      window.URL.revokeObjectURL(url);
    } finally {
      this.exportando = false;
    }
  }
}
