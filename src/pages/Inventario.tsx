import { useState } from 'react'
import { Package, AlertTriangle, Plus, Search, ArrowUp } from 'lucide-react'
import { useInventario } from '../hooks/useInventario'

export default function Inventario() {
  const { inventario, alertas, loading, ajustarStock } = useInventario()
  const [busqueda, setBusqueda] = useState('')
  const [modalStock, setModalStock] = useState<{ epp_id: string; nombre: string } | null>(null)
  const [cantidadIngreso, setCantidadIngreso] = useState(1)
  const [guardando, setGuardando] = useState(false)

  const filtrado = inventario.filter((i) =>
    (i.epp as any)?.nombre?.toLowerCase().includes(busqueda.toLowerCase()) ||
    (i.epp as any)?.codigo?.toLowerCase().includes(busqueda.toLowerCase())
  )

  async function handleIngreso() {
    if (!modalStock) return
    setGuardando(true)
    try {
      await ajustarStock(modalStock.epp_id, cantidadIngreso, 'ingreso')
      setModalStock(null)
      setCantidadIngreso(1)
    } finally {
      setGuardando(false)
    }
  }

  const stockPorcentaje = (actual: number, maximo: number) => {
    if (maximo === 0) return 0
    return Math.min(100, Math.round((actual / maximo) * 100))
  }

  const colorBarra = (actual: number, minimo: number, maximo: number) => {
    if (actual <= minimo) return 'bg-red-500'
    if (actual <= minimo * 1.5) return 'bg-yellow-400'
    return 'bg-green-500'
  }

  return (
    <div className="space-y-5">
      {/* Alertas */}
      {alertas.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <AlertTriangle size={16} className="text-amber-600" />
            <p className="text-sm font-semibold text-amber-800">
              {alertas.length} item(s) con stock bajo el mínimo
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {alertas.map((a) => (
              <span key={a.id} className="text-xs bg-amber-100 text-amber-700 px-2.5 py-1 rounded-full">
                {(a.epp as any)?.nombre}: {a.stock_actual} / mín. {a.stock_minimo}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 max-w-sm">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar EPP..."
            className="w-full pl-9 pr-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
          />
        </div>
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <Package size={14} />
          <span>{inventario.length} items</span>
        </div>
      </div>

      {/* Tabla */}
      {loading ? (
        <div className="flex justify-center py-12">
          <div className="w-8 h-8 border-2 border-orange-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <div className="space-y-2">
          {filtrado.map((item) => {
            const epp = item.epp as any
            const pct = stockPorcentaje(item.stock_actual, item.stock_maximo)
            const color = colorBarra(item.stock_actual, item.stock_minimo, item.stock_maximo)
            const alerta = item.stock_actual <= item.stock_minimo

            return (
              <div
                key={item.id}
                className={`bg-white rounded-2xl border shadow-sm p-4 ${alerta ? 'border-red-200' : 'border-gray-100'}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-semibold text-gray-800 truncate">{epp?.nombre}</p>
                      <span className="text-xs text-gray-400">{epp?.codigo}</span>
                      {alerta && (
                        <span className="text-xs bg-red-100 text-red-600 px-2 py-0.5 rounded-full font-medium">
                          Stock bajo
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-gray-500 mt-0.5 capitalize">{epp?.categoria?.replace('_', ' ')}</p>

                    <div className="mt-3 space-y-1.5">
                      <div className="flex items-center justify-between text-xs text-gray-500">
                        <span>Stock actual</span>
                        <span className={`font-bold ${alerta ? 'text-red-600' : 'text-gray-700'}`}>
                          {item.stock_actual} / {item.stock_maximo} u.
                        </span>
                      </div>
                      <div className="w-full bg-gray-100 rounded-full h-2">
                        <div
                          className={`h-2 rounded-full transition-all ${color}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-xs text-gray-400">
                        <span>Mínimo: {item.stock_minimo}</span>
                        <span>{pct}%</span>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => setModalStock({ epp_id: item.epp_id, nombre: epp?.nombre })}
                    className="flex items-center gap-1.5 px-3 py-2 bg-orange-50 text-orange-600 hover:bg-orange-100 rounded-xl text-xs font-medium transition-colors shrink-0"
                  >
                    <ArrowUp size={13} />
                    Ingresar
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Modal ingreso stock */}
      {modalStock && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-2xl">
            <h3 className="text-base font-bold text-gray-800 mb-1">Ingresar stock</h3>
            <p className="text-sm text-gray-500 mb-4">{modalStock.nombre}</p>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Cantidad a ingresar</label>
                <input
                  type="number"
                  min={1}
                  value={cantidadIngreso}
                  onChange={(e) => setCantidadIngreso(parseInt(e.target.value) || 1)}
                  className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
                />
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => { setModalStock(null); setCantidadIngreso(1) }}
                  className="flex-1 py-2.5 border border-gray-300 rounded-xl text-sm text-gray-700 hover:bg-gray-50"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleIngreso}
                  disabled={guardando}
                  className="flex-1 py-2.5 bg-orange-500 text-white rounded-xl text-sm font-medium hover:bg-orange-600 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {guardando ? (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <Plus size={14} />
                  )}
                  {guardando ? 'Guardando...' : 'Ingresar'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
