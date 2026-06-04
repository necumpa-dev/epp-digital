import { useState, useRef } from 'react'
import { Search, Plus, UserCheck, UserX, Upload, X } from 'lucide-react'
import { useTrabajadores } from '../hooks/useTrabajadores'
import { supabase } from '../lib/supabase'
import * as XLSX from 'xlsx'
import type { Trabajador } from '../types'

const AREAS_DEFAULT = ['Operaciones', 'Logística', 'Seguridad', 'Administración', 'Ingeniería']

interface FormData {
  dni: string; nombres: string; apellidos: string
  cargo: string; area_nombre: string
  talla_casco: string; talla_chaleco: string; talla_zapatos: string
}

const FORM_DEFAULT: FormData = {
  dni: '', nombres: '', apellidos: '', cargo: '',
  area_nombre: AREAS_DEFAULT[0], talla_casco: 'M',
  talla_chaleco: 'M', talla_zapatos: '42',
}

export default function Trabajadores() {
  const { trabajadores, loading, crear, actualizar, desactivar, reload } = useTrabajadores()
  const [busqueda, setBusqueda] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editando, setEditando] = useState<Trabajador | null>(null)
  const [form, setForm] = useState<FormData>(FORM_DEFAULT)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const filtrados = trabajadores.filter((t) =>
    `${t.nombres} ${t.apellidos} ${t.dni} ${t.cargo}`.toLowerCase().includes(busqueda.toLowerCase())
  )

  function abrirNuevo() {
    setEditando(null)
    setForm(FORM_DEFAULT)
    setError(null)
    setModalOpen(true)
  }

  function abrirEditar(t: Trabajador) {
    setEditando(t)
    setForm({
      dni: t.dni, nombres: t.nombres, apellidos: t.apellidos,
      cargo: t.cargo, area_nombre: (t.area as any)?.nombre ?? '',
      talla_casco: t.talla_casco ?? 'M',
      talla_chaleco: t.talla_chaleco ?? 'M',
      talla_zapatos: t.talla_zapatos ?? '42',
    })
    setError(null)
    setModalOpen(true)
  }

  async function getOrCreateArea(nombre: string): Promise<string> {
    const { data } = await supabase.from('areas').select('id').ilike('nombre', nombre).single()
    if (data) return data.id
    const { data: nuevo } = await supabase
      .from('areas').insert({ nombre, codigo: nombre.substring(0, 3).toUpperCase() })
      .select('id').single()
    return (nuevo as any).id
  }

  async function handleGuardar() {
    setGuardando(true)
    setError(null)
    try {
      const area_id = await getOrCreateArea(form.area_nombre)
      const payload = {
        dni: form.dni, nombres: form.nombres, apellidos: form.apellidos,
        cargo: form.cargo, area_id, activo: true,
        talla_casco: form.talla_casco,
        talla_chaleco: form.talla_chaleco,
        talla_zapatos: form.talla_zapatos,
      }
      if (editando) await actualizar(editando.id, payload)
      else await crear(payload)
      setModalOpen(false)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error al guardar')
    } finally {
      setGuardando(false)
    }
  }

  async function handleImportarExcel(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const data = await file.arrayBuffer()
    const wb = XLSX.read(data)
    const ws = wb.Sheets[wb.SheetNames[0]]
    const rows = XLSX.utils.sheet_to_json<any>(ws)
    for (const row of rows) {
      try {
        const area_id = await getOrCreateArea(row.area_nombre ?? row.area ?? 'General')
        await supabase.from('trabajadores').upsert({
          dni: String(row.dni),
          nombres: row.nombres,
          apellidos: row.apellidos,
          cargo: row.cargo ?? 'Operario',
          area_id,
          activo: true,
        }, { onConflict: 'dni' })
      } catch { /* continúa con el siguiente */ }
    }
    reload()
    if (fileRef.current) fileRef.current.value = ''
    alert(`${rows.length} trabajadores importados/actualizados`)
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 max-w-sm">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar trabajador..."
            className="w-full pl-9 pr-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
          />
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => fileRef.current?.click()}
            className="flex items-center gap-2 px-3 py-2.5 border border-gray-300 text-gray-700 rounded-xl text-sm hover:bg-gray-50"
          >
            <Upload size={14} />
            Excel
          </button>
          <input ref={fileRef} type="file" accept=".xlsx,.xls" onChange={handleImportarExcel} className="hidden" />
          <button
            onClick={abrirNuevo}
            className="flex items-center gap-2 px-4 py-2.5 bg-orange-500 text-white rounded-xl text-sm font-medium hover:bg-orange-600 transition-colors"
          >
            <Plus size={16} />
            Nuevo
          </button>
        </div>
      </div>

      <p className="text-xs text-gray-500">{trabajadores.length} trabajadores activos</p>

      {/* Lista */}
      {loading ? (
        <div className="flex justify-center py-12">
          <div className="w-8 h-8 border-2 border-orange-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filtrados.map((t) => (
            <div key={t.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 hover:shadow-md transition-shadow">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center text-orange-700 font-bold text-sm shrink-0">
                  {t.nombres.charAt(0)}{t.apellidos.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-gray-800 truncate">
                    {t.apellidos}, {t.nombres}
                  </p>
                  <p className="text-xs text-gray-500">{t.cargo}</p>
                  <p className="text-xs text-gray-400">{(t.area as any)?.nombre}</p>
                  <p className="text-xs font-mono text-gray-600 mt-1">DNI: {t.dni}</p>
                </div>
              </div>
              <div className="flex gap-2 mt-3 pt-3 border-t border-gray-100">
                <button
                  onClick={() => abrirEditar(t)}
                  className="flex-1 text-xs text-blue-600 hover:bg-blue-50 py-1.5 rounded-lg font-medium transition-colors"
                >
                  Editar
                </button>
                <button
                  onClick={() => desactivar(t.id)}
                  className="flex items-center gap-1 text-xs text-red-500 hover:bg-red-50 px-3 py-1.5 rounded-lg transition-colors"
                >
                  <UserX size={12} />
                  Dar de baja
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal crear/editar */}
      {modalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-base font-bold text-gray-800">
                {editando ? 'Editar trabajador' : 'Nuevo trabajador'}
              </h3>
              <button onClick={() => setModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X size={20} />
              </button>
            </div>

            {error && (
              <div className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-xl mb-4">{error}</div>
            )}

            <div className="space-y-3">
              {([
                ['dni', 'DNI', 'text', '8 dígitos'],
                ['apellidos', 'Apellidos', 'text', 'Apellido Apellido'],
                ['nombres', 'Nombres', 'text', 'Nombre Nombre'],
                ['cargo', 'Cargo', 'text', 'Ej: Operario de obra'],
              ] as [keyof FormData, string, string, string][]).map(([key, label, type, placeholder]) => (
                <div key={key}>
                  <label className="block text-xs font-medium text-gray-700 mb-1">{label}</label>
                  <input
                    type={type}
                    value={form[key]}
                    onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
                    placeholder={placeholder}
                    className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
                  />
                </div>
              ))}

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Área</label>
                <select
                  value={form.area_nombre}
                  onChange={(e) => setForm((f) => ({ ...f, area_nombre: e.target.value }))}
                  className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
                >
                  {AREAS_DEFAULT.map((a) => <option key={a}>{a}</option>)}
                </select>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {([
                  ['talla_casco', 'Talla casco'],
                  ['talla_chaleco', 'Talla chaleco'],
                  ['talla_zapatos', 'Talla zapatos'],
                ] as [keyof FormData, string][]).map(([key, label]) => (
                  <div key={key}>
                    <label className="block text-xs font-medium text-gray-700 mb-1">{label}</label>
                    <input
                      type="text"
                      value={form[key]}
                      onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
                      className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setModalOpen(false)}
                className="flex-1 py-2.5 border border-gray-300 rounded-xl text-sm text-gray-700"
              >
                Cancelar
              </button>
              <button
                onClick={handleGuardar}
                disabled={guardando}
                className="flex-1 py-2.5 bg-orange-500 text-white rounded-xl text-sm font-medium hover:bg-orange-600 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {guardando && <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />}
                {guardando ? 'Guardando...' : (editando ? 'Actualizar' : 'Crear')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
