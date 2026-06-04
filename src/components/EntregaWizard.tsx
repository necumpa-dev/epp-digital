import { useState } from 'react'
import { Check, ChevronRight, Search, Loader2, AlertCircle } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/AuthContext'
import { useTrabajadores } from '../hooks/useTrabajadores'
import { useInventario } from '../hooks/useInventario'
import CamaraCaptura from './CamaraCaptura'
import FirmaCanvas from './FirmaCanvas'
import type { Trabajador, WizardData, EPPCatalogo } from '../types'

interface Props {
  onComplete: (folio: string) => void
  onCancel: () => void
}

const TALLAS = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '38', '39', '40', '41', '42', '43', '44']

const PASOS = ['Trabajador', 'EPP', 'Evidencia', 'Confirmar']

export default function EntregaWizard({ onComplete, onCancel }: Props) {
  const { usuario } = useAuth()
  const { buscarPorDni, buscarPorNombre } = useTrabajadores()
  const { catalogo, inventario } = useInventario()

  const [paso, setPaso] = useState(0)
  const [guardando, setGuardando] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  // Búsqueda trabajador
  const [queryDni, setQueryDni] = useState('')
  const [sugerencias, setSugerencias] = useState<Trabajador[]>([])
  const [buscandoTrab, setBuscandoTrab] = useState(false)

  const [data, setData] = useState<WizardData>({
    step1: { trabajador: null },
    step2: { items: [] },
    step3: { fotoUrl: null, firmaUrl: null },
  })

  // === PASO 1: Buscar trabajador ===
  async function handleBuscar(q: string) {
    setQueryDni(q)
    if (q.length < 2) { setSugerencias([]); return }
    setBuscandoTrab(true)
    const res = await buscarPorNombre(q)
    setSugerencias(res)
    setBuscandoTrab(false)
  }

  async function handleBuscarDni() {
    if (queryDni.length !== 8) return
    setBuscandoTrab(true)
    const t = await buscarPorDni(queryDni)
    if (t) seleccionarTrabajador(t)
    else setErrorMsg('DNI no encontrado')
    setBuscandoTrab(false)
  }

  function seleccionarTrabajador(t: Trabajador) {
    setData((d) => ({ ...d, step1: { trabajador: t } }))
    setSugerencias([])
    setQueryDni(t.dni)
    setErrorMsg(null)
  }

  // === PASO 2: Seleccionar EPP ===
  function toggleEPP(epp: EPPCatalogo) {
    setData((d) => {
      const existe = d.step2.items.find((i) => i.epp.id === epp.id)
      if (existe) {
        return { ...d, step2: { items: d.step2.items.filter((i) => i.epp.id !== epp.id) } }
      }
      return { ...d, step2: { items: [...d.step2.items, { epp, cantidad: 1, talla: undefined }] } }
    })
  }

  function setCantidad(eppId: string, cantidad: number) {
    setData((d) => ({
      ...d,
      step2: { items: d.step2.items.map((i) => i.epp.id === eppId ? { ...i, cantidad } : i) },
    }))
  }

  function setTalla(eppId: string, talla: string) {
    setData((d) => ({
      ...d,
      step2: { items: d.step2.items.map((i) => i.epp.id === eppId ? { ...i, talla } : i) },
    }))
  }

  // === PASO 3: Evidencia ===
  function setFoto(url: string | null) {
    setData((d) => ({ ...d, step3: { ...d.step3, fotoUrl: url } }))
  }

  function setFirma(url: string | null) {
    setData((d) => ({ ...d, step3: { ...d.step3, firmaUrl: url } }))
  }

  // === PASO 4: Guardar ===
  async function guardar() {
    if (!data.step1.trabajador || !usuario) return
    setGuardando(true)
    setErrorMsg(null)

    try {
      let firma_url: string | undefined
      let foto_url: string | undefined

      // Subir firma a Storage
      if (data.step3.firmaUrl) {
        const res = await fetch(data.step3.firmaUrl)
        const blob = await res.blob()
        const path = `firmas/${Date.now()}.png`
        const { error: e1 } = await supabase.storage
          .from('epp-evidencias').upload(path, blob, { contentType: 'image/png' })
        if (!e1) {
          const { data: { publicUrl } } = supabase.storage.from('epp-evidencias').getPublicUrl(path)
          firma_url = publicUrl
        }
      }

      // Subir foto a Storage
      if (data.step3.fotoUrl) {
        const res = await fetch(data.step3.fotoUrl)
        const blob = await res.blob()
        const path = `fotos/${Date.now()}.jpg`
        const { error: e2 } = await supabase.storage
          .from('epp-evidencias').upload(path, blob, { contentType: 'image/jpeg' })
        if (!e2) {
          const { data: { publicUrl } } = supabase.storage.from('epp-evidencias').getPublicUrl(path)
          foto_url = publicUrl
        }
      }

      // Crear entrega
      const { data: entrega, error: e3 } = await supabase
        .from('entregas')
        .insert({
          trabajador_id: data.step1.trabajador.id,
          registrado_por: usuario.id,
          estado: 'firmado',
          firma_url,
          foto_url,
          fecha_entrega: new Date().toISOString(),
        })
        .select()
        .single()
      if (e3) throw new Error(e3.message)

      // Insertar detalle
      const detalles = data.step2.items.map((item) => ({
        entrega_id: (entrega as any).id,
        epp_id: item.epp.id,
        cantidad: item.cantidad,
        talla: item.talla,
      }))
      const { error: e4 } = await supabase.from('entrega_detalle').insert(detalles)
      if (e4) throw new Error(e4.message)

      onComplete((entrega as any).folio)
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : 'Error al guardar')
    } finally {
      setGuardando(false)
    }
  }

  const puedeAvanzar = () => {
    if (paso === 0) return !!data.step1.trabajador
    if (paso === 1) return data.step2.items.length > 0
    if (paso === 2) return !!data.step3.firmaUrl
    return true
  }

  const stockDisponible = (eppId: string) => {
    return inventario.find((i) => i.epp_id === eppId)?.stock_actual ?? 0
  }

  return (
    <div className="max-w-lg mx-auto">
      {/* Indicador de pasos */}
      <div className="flex items-center mb-6">
        {PASOS.map((nombre, i) => (
          <div key={i} className="flex items-center flex-1 last:flex-none">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
              i < paso ? 'bg-green-500 text-white' :
              i === paso ? 'bg-orange-500 text-white' :
              'bg-gray-200 text-gray-500'
            }`}>
              {i < paso ? <Check size={14} /> : i + 1}
            </div>
            <p className={`ml-2 text-xs font-medium hidden sm:block ${i === paso ? 'text-orange-600' : 'text-gray-400'}`}>
              {nombre}
            </p>
            {i < PASOS.length - 1 && (
              <div className={`flex-1 h-0.5 mx-2 ${i < paso ? 'bg-green-400' : 'bg-gray-200'}`} />
            )}
          </div>
        ))}
      </div>

      {errorMsg && (
        <div className="flex items-center gap-2 bg-red-50 text-red-700 px-4 py-3 rounded-xl mb-4 text-sm">
          <AlertCircle size={16} />
          {errorMsg}
        </div>
      )}

      {/* PASO 0: Trabajador */}
      {paso === 0 && (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-gray-800">Buscar trabajador</h2>
          <div className="relative">
            <input
              type="text"
              value={queryDni}
              onChange={(e) => handleBuscar(e.target.value)}
              placeholder="Escriba DNI o nombre..."
              className="w-full pl-4 pr-12 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-400 text-sm"
            />
            <button
              onClick={handleBuscarDni}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-orange-500"
            >
              {buscandoTrab ? <Loader2 size={18} className="animate-spin" /> : <Search size={18} />}
            </button>
          </div>

          {sugerencias.length > 0 && (
            <ul className="border border-gray-200 rounded-xl overflow-hidden shadow-sm">
              {sugerencias.map((t) => (
                <li key={t.id}>
                  <button
                    onClick={() => seleccionarTrabajador(t)}
                    className="w-full text-left px-4 py-3 hover:bg-orange-50 transition-colors border-b border-gray-100 last:border-0"
                  >
                    <p className="text-sm font-medium text-gray-800">{t.apellidos}, {t.nombres}</p>
                    <p className="text-xs text-gray-500">DNI: {t.dni} · {t.cargo}</p>
                  </button>
                </li>
              ))}
            </ul>
          )}

          {data.step1.trabajador && (
            <div className="bg-orange-50 border border-orange-200 rounded-xl p-4">
              <p className="text-sm font-semibold text-orange-800">
                {data.step1.trabajador.apellidos}, {data.step1.trabajador.nombres}
              </p>
              <p className="text-xs text-orange-600 mt-1">
                DNI: {data.step1.trabajador.dni} · {data.step1.trabajador.cargo} · {data.step1.trabajador.area?.nombre}
              </p>
            </div>
          )}
        </div>
      )}

      {/* PASO 1: Selección EPP */}
      {paso === 1 && (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-gray-800">Seleccionar EPP</h2>
          <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
            {catalogo.map((epp) => {
              const seleccionado = data.step2.items.find((i) => i.epp.id === epp.id)
              const stock = stockDisponible(epp.id)
              return (
                <div
                  key={epp.id}
                  className={`border rounded-xl p-3 transition-colors ${
                    seleccionado ? 'border-orange-400 bg-orange-50' : 'border-gray-200 bg-white'
                  } ${stock === 0 ? 'opacity-50' : ''}`}
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={!!seleccionado}
                      onChange={() => stock > 0 && toggleEPP(epp)}
                      disabled={stock === 0}
                      className="w-4 h-4 accent-orange-500"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-800 truncate">{epp.nombre}</p>
                      <p className="text-xs text-gray-500">{epp.codigo} · Stock: {stock}</p>
                    </div>
                  </div>
                  {seleccionado && (
                    <div className="mt-3 flex gap-2 pl-7">
                      <div>
                        <label className="text-xs text-gray-500 block mb-1">Cantidad</label>
                        <input
                          type="number"
                          min={1}
                          max={stock}
                          value={seleccionado.cantidad}
                          onChange={(e) => setCantidad(epp.id, parseInt(e.target.value) || 1)}
                          className="w-16 border border-gray-300 rounded-lg px-2 py-1 text-sm text-center"
                        />
                      </div>
                      {epp.tiene_talla && (
                        <div>
                          <label className="text-xs text-gray-500 block mb-1">Talla</label>
                          <select
                            value={seleccionado.talla ?? ''}
                            onChange={(e) => setTalla(epp.id, e.target.value)}
                            className="border border-gray-300 rounded-lg px-2 py-1 text-sm"
                          >
                            <option value="">-- talla --</option>
                            {TALLAS.map((t) => <option key={t}>{t}</option>)}
                          </select>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
          {data.step2.items.length > 0 && (
            <p className="text-sm text-orange-600 font-medium">
              {data.step2.items.length} ítem(s) seleccionado(s)
            </p>
          )}
        </div>
      )}

      {/* PASO 2: Evidencia */}
      {paso === 2 && (
        <div className="space-y-5">
          <h2 className="text-lg font-semibold text-gray-800">Foto y firma</h2>
          <div>
            <label className="text-sm font-medium text-gray-700 block mb-2">
              Foto del trabajador <span className="text-gray-400">(opcional)</span>
            </label>
            <CamaraCaptura onFoto={setFoto} fotoActual={data.step3.fotoUrl} />
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 block mb-2">
              Firma digital <span className="text-red-500">*</span>
            </label>
            <FirmaCanvas onFirma={setFirma} />
            {!data.step3.firmaUrl && (
              <p className="text-xs text-red-500 mt-1">La firma es obligatoria</p>
            )}
          </div>
        </div>
      )}

      {/* PASO 3: Confirmar */}
      {paso === 3 && (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-gray-800">Confirmar entrega</h2>
          <div className="bg-gray-50 rounded-xl p-4 space-y-3">
            <div>
              <p className="text-xs text-gray-500">Trabajador</p>
              <p className="text-sm font-semibold text-gray-800">
                {data.step1.trabajador?.apellidos}, {data.step1.trabajador?.nombres}
              </p>
              <p className="text-xs text-gray-500">
                DNI: {data.step1.trabajador?.dni} · {data.step1.trabajador?.cargo}
              </p>
            </div>
            <hr />
            <div>
              <p className="text-xs text-gray-500 mb-2">EPP a entregar</p>
              <ul className="space-y-1">
                {data.step2.items.map((item) => (
                  <li key={item.epp.id} className="text-sm text-gray-700 flex items-center justify-between">
                    <span>{item.epp.nombre}</span>
                    <span className="text-gray-500">
                      x{item.cantidad}{item.talla ? ` · ${item.talla}` : ''}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <hr />
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5">
                <div className={`w-2 h-2 rounded-full ${data.step3.fotoUrl ? 'bg-green-500' : 'bg-gray-300'}`} />
                <span className="text-xs text-gray-600">Foto</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className={`w-2 h-2 rounded-full ${data.step3.firmaUrl ? 'bg-green-500' : 'bg-red-500'}`} />
                <span className="text-xs text-gray-600">Firma</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Botones de navegación */}
      <div className="flex gap-3 mt-6">
        <button
          onClick={paso === 0 ? onCancel : () => setPaso((p) => p - 1)}
          className="flex-1 py-2.5 border border-gray-300 rounded-xl text-gray-700 text-sm font-medium hover:bg-gray-50 transition-colors"
        >
          {paso === 0 ? 'Cancelar' : 'Anterior'}
        </button>
        {paso < 3 ? (
          <button
            onClick={() => { setErrorMsg(null); setPaso((p) => p + 1) }}
            disabled={!puedeAvanzar()}
            className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-orange-500 text-white rounded-xl text-sm font-medium hover:bg-orange-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            Siguiente
            <ChevronRight size={16} />
          </button>
        ) : (
          <button
            onClick={guardar}
            disabled={guardando}
            className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-green-600 text-white rounded-xl text-sm font-medium hover:bg-green-700 disabled:opacity-50 transition-colors"
          >
            {guardando ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
            {guardando ? 'Guardando...' : 'Confirmar entrega'}
          </button>
        )}
      </div>
    </div>
  )
}
