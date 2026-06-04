import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import type { Inventario, EPPCatalogo } from '../types'

export function useInventario() {
  const [inventario, setInventario] = useState<Inventario[]>([])
  const [catalogo, setCatalogo] = useState<EPPCatalogo[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    const [{ data: inv, error: e1 }, { data: cat, error: e2 }] = await Promise.all([
      supabase.from('inventario').select('*, epp:epp_catalogo(*)').order('epp(nombre)'),
      supabase.from('epp_catalogo').select('*').eq('activo', true).order('nombre'),
    ])
    if (e1) setError(e1.message)
    else if (e2) setError(e2.message)
    else {
      setInventario((inv as Inventario[]) ?? [])
      setCatalogo((cat as EPPCatalogo[]) ?? [])
    }
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  async function ajustarStock(epp_id: string, cantidad: number, tipo: 'ingreso' | 'ajuste') {
    const item = inventario.find((i) => i.epp_id === epp_id)
    if (!item) throw new Error('Item no encontrado')

    const nuevo = tipo === 'ingreso' ? item.stock_actual + cantidad : cantidad

    const { error: err } = await supabase
      .from('inventario')
      .update({ stock_actual: nuevo })
      .eq('epp_id', epp_id)
    if (err) throw new Error(err.message)
    await load()
  }

  const alertas = inventario.filter((i) => i.stock_actual <= i.stock_minimo)

  return { inventario, catalogo, alertas, loading, error, reload: load, ajustarStock }
}
