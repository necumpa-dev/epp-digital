import { useRef } from 'react'
import SignatureCanvas from 'react-signature-canvas'
import { Trash2 } from 'lucide-react'

interface FirmaCanvasProps {
  onFirma: (dataUrl: string | null) => void
}

export default function FirmaCanvas({ onFirma }: FirmaCanvasProps) {
  const sigRef = useRef<SignatureCanvas>(null)

  function limpiar() {
    sigRef.current?.clear()
    onFirma(null)
  }

  function capturar() {
    if (sigRef.current?.isEmpty()) {
      onFirma(null)
      return
    }
    const url = sigRef.current?.getTrimmedCanvas().toDataURL('image/png') ?? null
    onFirma(url)
  }

  return (
    <div className="space-y-2">
      <div className="border-2 border-dashed border-gray-300 rounded-xl overflow-hidden bg-white">
        <SignatureCanvas
          ref={sigRef}
          penColor="#1e3a5f"
          canvasProps={{ className: 'w-full h-36 touch-none', style: { touchAction: 'none' } }}
          onEnd={capturar}
        />
      </div>
      <div className="flex items-center justify-between">
        <p className="text-xs text-gray-500">Firme en el recuadro con el dedo o lápiz</p>
        <button
          type="button"
          onClick={limpiar}
          className="flex items-center gap-1 text-xs text-red-600 hover:text-red-700 font-medium"
        >
          <Trash2 size={12} />
          Limpiar
        </button>
      </div>
    </div>
  )
}
