import { useState } from 'react'
import { FileText, Download, Filter, Loader2 } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { descargarReportePDF } from '../components/ReporteSunafil'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import * as XLSX from 'xlsx'
import type { Entrega } from '../types'

export default function Reportes() {
  const [desde, setDesde] = useState(format(new Date(Date.now() - 30 * 86400000), 'yyyy-MM-dd'))
  const [hasta, setHasta] = useState(format(new Date(), 'yyyy-MM-dd'))
  const [cargando, setCargando] = useState(false)
  const [entregas, setEntregas] = useState<Entrega[]>([])
  const [buscado, setBuscado] = useState(false)

  async function buscar() {
    setCargando(true)
    const { data } = await supabase
      .from('entregas')
      .select(`*, trabajador:trabajadores(*, area:areas(*)), detalle:entrega_detalle(*, epp:epp_catalogo(*))`)
      .gte('fecha_entrega', `${desde}T00:00:00`)
      .lte('fecha_entrega', `${hasta}T23:59:59`)
      .eq('estado', 'firmado')
      .order('fecha_entrega', { ascending: false })
    setEntregas((data as Entrega[]) ?? [])
    setBuscado(true)
    setCargando(false)
  }

  async function exportarExcel() {
    const rows = entregas.map((e) => ({
      Folio: e.folio,
      Fecha: format(new Date(e.fecha_entrega), 'dd/MM/yyyy HH:mm', { locale: es }),
      DNI: e.trabajador?.dni,
      Apellidos: e.trabajador?.apellidos,
      Nombres: e.trabajador?.nombres,
      Cargo: e.trabajador?.cargo,
      Área: (e.trabajador?.area as any)?.nombre,
      EPP: e.detalle?.map((d) => `${d.epp?.nombre} x${d.cantidad}${d.talla ? ` (${d.talla})` : ''}`).join('; '),
      'Tiene Firma': e.firma_url ? 'Sí' : 'No',
      'Tiene Foto': e.foto_url ? 'Sí' : 'No',
    }))

    const ws = XLSX.utils.json_to_sheet(rows)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Entregas EPP')
    XLSX.writeFile(wb, `Reporte_EPP_${desde}_${hasta}.xlsx`)
  }

  async function descargarTodosPDF() {
    for (const e of entregas) {
      await descargarReportePDF(e)
    }
  }

  return (
    <div className="space-y-6">
      {/* Filtros */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
        <h2 className="text-sm font-semibold text-gray-700 mb-4 flex items-center gap-2">
          <Filter size={15} />
          Filtrar entregas
        </h2>
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label className="block text-xs text-gray-500 mb-1">Desde</label>
            <input
              type="date"
              value={desde}
              onChange={(e) => setDesde(e.target.value)}
              className="border border-gray-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">Hasta</label>
            <input
              type="date"
              value={hasta}
              onChange={(e) => setHasta(e.target.value)}
              className="border border-gray-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
            />
          </div>
          <button
            onClick={buscar}
            disabled={cargando}
            className="flex items-center gap-2 px-4 py-2 bg-orange-500 text-white rounded-xl text-sm font-medium hover:bg-orange-600 disabled:opacity-50"
          >
            {cargando ? <Loader2 size={15} className="animate-spin" /> : <Filter size={15} />}
            Buscar
          </button>
        </div>
      </div>

      {/* Resultados */}
      {buscado && (
        <>
          <div className="flex items-center justify-between flex-wrap gap-3">
            <p className="text-sm text-gray-600 font-medium">
              {entregas.length} entregas firmadas encontradas
            </p>
            {entregas.length > 0 && (
              <div className="flex gap-2">
                <button
                  onClick={exportarExcel}
                  className="flex items-center gap-2 px-3 py-2 border border-green-300 text-green-700 bg-green-50 rounded-xl text-sm font-medium hover:bg-green-100"
                >
                  <Download size={14} />
                  Excel
                </button>
                <button
                  onClick={descargarTodosPDF}
                  className="flex items-center gap-2 px-3 py-2 border border-red-300 text-red-700 bg-red-50 rounded-xl text-sm font-medium hover:bg-red-100"
                >
                  <FileText size={14} />
                  PDF individual
                </button>
              </div>
            )}
          </div>

          {entregas.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-2xl border border-gray-100">
              <FileText size={40} className="text-gray-200 mx-auto mb-3" />
              <p className="text-gray-500 text-sm">No hay entregas en ese período</p>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-100">
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Folio</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Trabajador</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide hidden md:table-cell">Fecha</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide hidden lg:table-cell">EPP</th>
                      <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">PDF</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {entregas.map((e) => (
                      <tr key={e.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-4 py-3 font-mono text-xs text-orange-600 font-medium">{e.folio}</td>
                        <td className="px-4 py-3">
                          <p className="text-sm font-medium text-gray-800">{e.trabajador?.apellidos}, {e.trabajador?.nombres}</p>
                          <p className="text-xs text-gray-500">DNI: {e.trabajador?.dni}</p>
                        </td>
                        <td className="px-4 py-3 text-xs text-gray-500 hidden md:table-cell whitespace-nowrap">
                          {format(new Date(e.fecha_entrega), 'dd/MM/yy HH:mm', { locale: es })}
                        </td>
                        <td className="px-4 py-3 hidden lg:table-cell">
                          <p className="text-xs text-gray-600 truncate max-w-xs">
                            {e.detalle?.map((d) => d.epp?.nombre).join(', ')}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            onClick={() => descargarReportePDF(e)}
                            className="text-red-500 hover:text-red-700 hover:bg-red-50 p-1.5 rounded-lg transition-colors"
                            title="Descargar PDF"
                          >
                            <FileText size={15} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
