import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import type { DashboardMetrics } from '../types'
import { startOfWeek, format, subDays } from 'date-fns'
import { es } from 'date-fns/locale'

export function useDashboard() {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    load()
  }, [])

  async function load() {
    try {
      setLoading(true)
      const hoy = new Date()
      const inicioHoy = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate()).toISOString()
      const inicioSemana = startOfWeek(hoy, { weekStartsOn: 1 }).toISOString()

      const [
        { count: totalHoy },
        { count: totalSemana },
        { count: trabajadores },
        { data: inventarioBajo },
        { count: ordenesPendientes },
        { data: entregasSemana },
        { data: alertasStock },
      ] = await Promise.all([
        supabase.from('entregas').select('*', { count: 'exact', head: true })
          .gte('fecha_entrega', inicioHoy).eq('estado', 'firmado'),
        supabase.from('entregas').select('*', { count: 'exact', head: true })
          .gte('fecha_entrega', inicioSemana).eq('estado', 'firmado'),
        supabase.from('trabajadores').select('*', { count: 'exact', head: true })
          .eq('activo', true),
        supabase.from('inventario').select('*', { count: 'exact', head: true })
          .filter('stock_actual', 'lte', 'stock_minimo'),
        supabase.from('ordenes_reposicion').select('*', { count: 'exact', head: true })
          .eq('estado', 'pendiente'),
        supabase.from('entregas').select('fecha_entrega')
          .gte('fecha_entrega', subDays(hoy, 6).toISOString())
          .eq('estado', 'firmado'),
        supabase.from('inventario').select('*, epp:epp_catalogo(*)')
          .filter('stock_actual', 'lte', 'stock_minimo')
          .limit(5),
      ])

      // Agrupar entregas por día
      const porDia: Record<string, number> = {}
      for (let i = 6; i >= 0; i--) {
        const d = format(subDays(hoy, i), 'yyyy-MM-dd')
        porDia[d] = 0
      }
      entregasSemana?.forEach((e) => {
        const d = e.fecha_entrega.substring(0, 10)
        if (d in porDia) porDia[d]++
      })

      const entregasPorDia = Object.entries(porDia).map(([fecha, cantidad]) => ({
        fecha: format(new Date(fecha + 'T12:00:00'), 'EEE', { locale: es }),
        cantidad,
      }))

      setMetrics({
        totalEntregasHoy: totalHoy ?? 0,
        totalEntregasSemana: totalSemana ?? 0,
        trabajadoresActivos: trabajadores ?? 0,
        itemsBajoStock: inventarioBajo?.length ?? 0,
        ordenesPendientes: ordenesPendientes ?? 0,
        entregasPorDia,
        topEPP: [],
        alertasStock: (alertasStock as any) ?? [],
      })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error cargando métricas')
    } finally {
      setLoading(false)
    }
  }

  return { metrics, loading, error, reload: load }
}
