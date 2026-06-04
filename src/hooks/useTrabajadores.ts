import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import type { Trabajador } from '../types'

export function useTrabajadores() {
  const [trabajadores, setTrabajadores] = useState<Trabajador[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    const { data, error: err } = await supabase
      .from('trabajadores')
      .select('*, area:areas(*)')
      .eq('activo', true)
      .order('apellidos')
    if (err) setError(err.message)
    else setTrabajadores((data as Trabajador[]) ?? [])
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  async function buscarPorDni(dni: string): Promise<Trabajador | null> {
    const { data } = await supabase
      .from('trabajadores')
      .select('*, area:areas(*)')
      .eq('dni', dni)
      .eq('activo', true)
      .single()
    return (data as Trabajador | null)
  }

  async function buscarPorNombre(q: string): Promise<Trabajador[]> {
    const { data } = await supabase
      .from('trabajadores')
      .select('*, area:areas(*)')
      .or(`nombres.ilike.%${q}%,apellidos.ilike.%${q}%,dni.ilike.%${q}%`)
      .eq('activo', true)
      .limit(10)
    return (data as Trabajador[]) ?? []
  }

  async function crear(t: Omit<Trabajador, 'id' | 'created_at' | 'area'>) {
    const { error: err } = await supabase.from('trabajadores').insert(t)
    if (err) throw new Error(err.message)
    await load()
  }

  async function actualizar(id: string, t: Partial<Trabajador>) {
    const { error: err } = await supabase.from('trabajadores').update(t).eq('id', id)
    if (err) throw new Error(err.message)
    await load()
  }

  async function desactivar(id: string) {
    const { error: err } = await supabase
      .from('trabajadores')
      .update({ activo: false })
      .eq('id', id)
    if (err) throw new Error(err.message)
    await load()
  }

  return { trabajadores, loading, error, reload: load, buscarPorDni, buscarPorNombre, crear, actualizar, desactivar }
}
