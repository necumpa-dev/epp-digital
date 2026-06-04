import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import type { Entrega } from '../types'

export function useEntregas(limit = 50) {
  const [entregas, setEntregas] = useState<Entrega[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    const { data, error: err } = await supabase
      .from('entregas')
      .select(`
        *,
        trabajador:trabajadores(*, area:areas(*)),
        detalle:entrega_detalle(*, epp:epp_catalogo(*))
      `)
      .order('created_at', { ascending: false })
      .limit(limit)
    if (err) setError(err.message)
    else setEntregas((data as Entrega[]) ?? [])
    setLoading(false)
  }, [limit])

  useEffect(() => { load() }, [load])

  async function obtenerPorId(id: string): Promise<Entrega | null> {
    const { data } = await supabase
      .from('entregas')
      .select(`
        *,
        trabajador:trabajadores(*, area:areas(*)),
        detalle:entrega_detalle(*, epp:epp_catalogo(*))
      `)
      .eq('id', id)
      .single()
    return (data as Entrega | null)
  }

  async function obtenerPorFolio(folio: string): Promise<Entrega | null> {
    const { data } = await supabase
      .from('entregas')
      .select(`
        *,
        trabajador:trabajadores(*, area:areas(*)),
        detalle:entrega_detalle(*, epp:epp_catalogo(*))
      `)
      .eq('folio', folio)
      .single()
    return (data as Entrega | null)
  }

  async function anular(id: string, motivo: string) {
    const { error: err } = await supabase
      .from('entregas')
      .update({ estado: 'anulado', observaciones: motivo })
      .eq('id', id)
    if (err) throw new Error(err.message)
    await load()
  }

  return { entregas, loading, error, reload: load, obtenerPorId, obtenerPorFolio, anular }
}
