import * as XLSX from 'xlsx'
import type { Entrega, Inventario } from '../types'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'

export function exportarEntregasExcel(entregas: Entrega[], nombreArchivo = 'Entregas_EPP') {
  const rows = entregas.map((e) => ({
    Folio: e.folio,
    Fecha: format(new Date(e.fecha_entrega), 'dd/MM/yyyy HH:mm', { locale: es }),
    DNI: e.trabajador?.dni,
    Trabajador: `${e.trabajador?.apellidos}, ${e.trabajador?.nombres}`,
    Cargo: e.trabajador?.cargo,
    Área: (e.trabajador?.area as any)?.nombre,
    Estado: e.estado,
    EPP: e.detalle?.map((d) => `${d.epp?.nombre} x${d.cantidad}${d.talla ? ` (${d.talla})` : ''}`).join('; '),
    'Tiene Firma': e.firma_url ? 'Sí' : 'No',
    'Tiene Foto': e.foto_url ? 'Sí' : 'No',
    Observaciones: e.observaciones ?? '',
  }))

  const ws = XLSX.utils.json_to_sheet(rows)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Entregas')

  // Ajustar anchos de columna
  ws['!cols'] = [
    { wch: 18 }, { wch: 18 }, { wch: 10 }, { wch: 30 },
    { wch: 20 }, { wch: 18 }, { wch: 12 }, { wch: 60 },
    { wch: 12 }, { wch: 12 }, { wch: 30 },
  ]

  XLSX.writeFile(wb, `${nombreArchivo}.xlsx`)
}

export function exportarInventarioExcel(inventario: Inventario[]) {
  const rows = inventario.map((i) => ({
    Código: (i.epp as any)?.codigo,
    'Artículo EPP': (i.epp as any)?.nombre,
    Categoría: (i.epp as any)?.categoria?.replace('_', ' '),
    'Stock Actual': i.stock_actual,
    'Stock Mínimo': i.stock_minimo,
    'Stock Máximo': i.stock_maximo,
    Ubicación: i.ubicacion ?? '',
    Estado: i.stock_actual <= i.stock_minimo ? 'BAJO STOCK' : 'OK',
  }))

  const ws = XLSX.utils.json_to_sheet(rows)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Inventario')

  ws['!cols'] = [
    { wch: 12 }, { wch: 35 }, { wch: 15 },
    { wch: 14 }, { wch: 14 }, { wch: 14 }, { wch: 15 }, { wch: 12 },
  ]

  XLSX.writeFile(wb, `Inventario_EPP_${format(new Date(), 'yyyy-MM-dd')}.xlsx`)
}
