import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { Plus, Search, FileText, CheckCircle, Clock, XCircle, ChevronRight } from 'lucide-react'
import { useEntregas } from '../hooks/useEntregas'
import EntregaWizard from '../components/EntregaWizard'
import { descargarReportePDF } from '../components/ReporteSunafil'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import type { EstadoEntrega, Entrega } from '../types'

const estadoBadge: Record<EstadoEntrega, { label: string; icon: any; cls: string }> = {
  firmado: { label: 'Firmado', icon: CheckCircle, cls: 'bg-green-100 text-green-700' },
  pendiente: { label: 'Pendiente', icon: Clock, cls: 'bg-yellow-100 text-yellow-700' },
  anulado: { label: 'Anulado', icon: XCircle, cls: 'bg-red-100 text-red-700' },
}

export default function Entregas() {
  const navigate = useNavigate()
  const location = useLocation()
  const isNueva = location.pathname.endsWith('/nueva')
  const { entregas, loading, reload, obtenerPorId } = useEntregas()
  const [busqueda, setBusqueda] = useState('')
  const [folioExito, setFolioExito] = useState<string | null>(null)

  const filtradas = entregas.filter((e) =>
    e.folio?.toLowerCase().includes(busqueda.toLowerCase()) ||
    e.trabajador?.nombres?.toLowerCase().includes(busqueda.toLowerCase()) ||
    e.trabajador?.apellidos?.toLowerCase().includes(busqueda.toLowerCase()) ||
    e.trabajador?.dni?.includes(busqueda)
  )

  async function handleDescargar(entrega: Entrega) {
    const completa = await obtenerPorId(entrega.id)
    if (completa) await descargarReportePDF(completa)
  }

  function handleComplete(folio: string) {
    setFolioExito(folio)
    reload()
    navigate('/entregas')
  }

  if (isNueva) {
    return (
      <div className="max-w-lg mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-xl font-bold text-gray-800">Nueva entrega</h1>
        </div>
        <EntregaWizard onComplete={handleComplete} onCancel={() => navigate('/entregas')} />
      </div>
    )
  }

  return (
    <div className="space-y-5">
      {/* Éxito */}
      {folioExito && (
        <div className="bg-green-50 border border-green-200 rounded-2xl p-4 flex items-center gap-3">
          <CheckCircle size={20} className="text-green-600 shrink-0" />
          <div className="flex-1">
            <p className="text-sm font-semibold text-green-800">Entrega registrada exitosamente</p>
            <p className="text-xs text-green-600">Folio: {folioExito}</p>
          </div>
          <button onClick={() => setFolioExito(null)} className="text-green-500 hover:text-green-700 text-lg font-bold">×</button>
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="relative flex-1 max-w-sm">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar por DNI, nombre o folio..."
            className="w-full pl-9 pr-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
          />
        </div>
        <button
          onClick={() => navigate('/entregas/nueva')}
          className="flex items-center gap-2 px-4 py-2.5 bg-orange-500 text-white rounded-xl text-sm font-medium hover:bg-orange-600 transition-colors"
        >
          <Plus size={16} />
          Nueva entrega
        </button>
      </div>

      {/* Lista */}
      {loading ? (
        <div className="flex justify-center py-12">
          <div className="w-8 h-8 border-2 border-orange-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : filtradas.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-gray-100">
          <FileText size={40} className="text-gray-200 mx-auto mb-3" />
          <p className="text-gray-500 text-sm">No hay entregas registradas</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtradas.map((e) => {
            const badge = estadoBadge[e.estado]
            const Icon = badge.icon
            return (
              <div key={e.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex items-center gap-4 hover:shadow-md transition-shadow">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-sm font-bold text-gray-800">{e.folio}</p>
                    <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full font-medium ${badge.cls}`}>
                      <Icon size={10} />
                      {badge.label}
                    </span>
                  </div>
                  <p className="text-sm text-gray-700 mt-0.5 truncate">
                    {e.trabajador?.apellidos}, {e.trabajador?.nombres}
                  </p>
                  <p className="text-xs text-gray-400">
                    DNI: {e.trabajador?.dni} ·{' '}
                    {format(new Date(e.fecha_entrega), "d MMM yyyy, HH:mm", { locale: es })}
                  </p>
                  {e.detalle && e.detalle.length > 0 && (
                    <p className="text-xs text-gray-500 mt-1 truncate">
                      {e.detalle.map((d) => d.epp?.nombre).join(', ')}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {e.estado === 'firmado' && (
                    <button
                      onClick={() => handleDescargar(e)}
                      title="Descargar PDF SUNAFIL"
                      className="p-2 text-gray-400 hover:text-orange-500 hover:bg-orange-50 rounded-lg transition-colors"
                    >
                      <FileText size={16} />
                    </button>
                  )}
                  <ChevronRight size={16} className="text-gray-300" />
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
