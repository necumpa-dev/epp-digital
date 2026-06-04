import { useState, useEffect } from 'react'
import { ShoppingCart, Check, X, RefreshCw, AlertTriangle } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import type { OrdenReposicion } from '../types'

const estadoConfig: Record<string, { label: string; cls: string }> = {
  pendiente: { label: 'Pendiente', cls: 'bg-yellow-100 text-yellow-700' },
  aprobada: { label: 'Aprobada', cls: 'bg-blue-100 text-blue-700' },
  recibida: { label: 'Recibida', cls: 'bg-green-100 text-green-700' },
  cancelada: { label: 'Cancelada', cls: 'bg-red-100 text-red-700' },
}

export default function Ordenes() {
  const [ordenes, setOrdenes] = useState<OrdenReposicion[]>([])
  const [loading, setLoading] = useState(true)

  async function cargar() {
    setLoading(true)
    const { data } = await supabase
      .from('ordenes_reposicion')
      .select('*, epp:epp_catalogo(*)')
      .order('created_at', { ascending: false })
    setOrdenes((data as OrdenReposicion[]) ?? [])
    setLoading(false)
  }

  useEffect(() => { cargar() }, [])

  async function aprobar(id: string) {
    await supabase.from('ordenes_reposicion').update({ estado: 'aprobada' }).eq('id', id)
    cargar()
  }

  async function cancelar(id: string) {
    await supabase.from('ordenes_reposicion').update({ estado: 'cancelada' }).eq('id', id)
    cargar()
  }

  async function marcarRecibida(id: string, cantidad: number) {
    await supabase.from('ordenes_reposicion').update({
      estado: 'recibida',
      cantidad_recibida: cantidad,
      fecha_recepcion: new Date().toISOString(),
    }).eq('id', id)
    cargar()
  }

  const pendientes = ordenes.filter((o) => o.estado === 'pendiente')
  const resto = ordenes.filter((o) => o.estado !== 'pendiente')

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {pendientes.length > 0 && (
            <span className="text-xs bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded-full font-medium">
              {pendientes.length} pendientes
            </span>
          )}
        </div>
        <button onClick={cargar} className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-orange-500">
          <RefreshCw size={14} />
          Actualizar
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="w-8 h-8 border-2 border-orange-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : ordenes.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-gray-100">
          <ShoppingCart size={40} className="text-gray-200 mx-auto mb-3" />
          <p className="text-gray-500 text-sm">No hay órdenes de reposición</p>
          <p className="text-gray-400 text-xs mt-1">
            Se generan automáticamente cuando el stock baja del mínimo
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {[...pendientes, ...resto].map((orden) => {
            const cfg = estadoConfig[orden.estado]
            return (
              <div key={orden.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-semibold text-gray-800">
                        {(orden.epp as any)?.nombre}
                      </p>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${cfg.cls}`}>
                        {cfg.label}
                      </span>
                      {orden.generada_automatico && (
                        <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full">
                          Auto
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      Cantidad solicitada: <strong>{orden.cantidad_solicitada} u.</strong>
                      {orden.cantidad_recibida && ` · Recibido: ${orden.cantidad_recibida} u.`}
                    </p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {format(new Date(orden.created_at), "d MMM yyyy", { locale: es })}
                    </p>
                  </div>

                  {orden.estado === 'pendiente' && (
                    <div className="flex gap-2 shrink-0">
                      <button
                        onClick={() => aprobar(orden.id)}
                        className="flex items-center gap-1 px-3 py-1.5 bg-green-50 text-green-700 rounded-lg text-xs font-medium hover:bg-green-100"
                      >
                        <Check size={12} />
                        Aprobar
                      </button>
                      <button
                        onClick={() => cancelar(orden.id)}
                        className="flex items-center gap-1 px-3 py-1.5 bg-red-50 text-red-600 rounded-lg text-xs font-medium hover:bg-red-100"
                      >
                        <X size={12} />
                        Cancelar
                      </button>
                    </div>
                  )}

                  {orden.estado === 'aprobada' && (
                    <button
                      onClick={() => marcarRecibida(orden.id, orden.cantidad_solicitada)}
                      className="flex items-center gap-1 px-3 py-1.5 bg-blue-50 text-blue-700 rounded-lg text-xs font-medium hover:bg-blue-100 shrink-0"
                    >
                      <Check size={12} />
                      Marcar recibida
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
