import { useRef, useState, useCallback } from 'react'
import { Camera, RefreshCw, CheckCircle } from 'lucide-react'

interface CamaraCapturaProps {
  onFoto: (dataUrl: string | null) => void
  fotoActual: string | null
}

export default function CamaraCaptura({ onFoto, fotoActual }: CamaraCapturaProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const [activa, setActiva] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const iniciarCamara = useCallback(async () => {
    try {
      setError(null)
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
      })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play()
      }
      setActiva(true)
    } catch {
      setError('No se pudo acceder a la cámara. Verifica los permisos.')
    }
  }, [])

  function detenerCamara() {
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
    setActiva(false)
  }

  function capturar() {
    if (!videoRef.current || !canvasRef.current) return
    const video = videoRef.current
    const canvas = canvasRef.current
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    canvas.getContext('2d')?.drawImage(video, 0, 0)
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85)
    onFoto(dataUrl)
    detenerCamara()
  }

  function reiniciar() {
    onFoto(null)
    iniciarCamara()
  }

  if (fotoActual) {
    return (
      <div className="space-y-3">
        <div className="relative rounded-xl overflow-hidden border border-gray-200">
          <img src={fotoActual} alt="Foto capturada" className="w-full object-cover max-h-56" />
          <div className="absolute top-2 right-2 bg-green-500 text-white rounded-full p-1">
            <CheckCircle size={16} />
          </div>
        </div>
        <button
          type="button"
          onClick={reiniciar}
          className="flex items-center gap-2 text-sm text-orange-600 hover:text-orange-700 font-medium"
        >
          <RefreshCw size={14} />
          Tomar otra foto
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {error && (
        <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">{error}</p>
      )}

      {activa ? (
        <div className="space-y-3">
          <div className="rounded-xl overflow-hidden border border-gray-200 bg-black">
            <video ref={videoRef} className="w-full max-h-56 object-cover" muted playsInline />
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={capturar}
              className="flex-1 flex items-center justify-center gap-2 bg-orange-500 text-white py-2.5 rounded-xl font-medium hover:bg-orange-600 transition-colors"
            >
              <Camera size={18} />
              Capturar
            </button>
            <button
              type="button"
              onClick={detenerCamara}
              className="px-4 py-2.5 border border-gray-300 rounded-xl text-gray-600 hover:bg-gray-50"
            >
              Cancelar
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={iniciarCamara}
          className="w-full flex flex-col items-center gap-3 border-2 border-dashed border-gray-300 rounded-xl py-8 hover:border-orange-400 hover:bg-orange-50 transition-colors group"
        >
          <div className="w-12 h-12 bg-gray-100 group-hover:bg-orange-100 rounded-full flex items-center justify-center transition-colors">
            <Camera size={24} className="text-gray-400 group-hover:text-orange-500" />
          </div>
          <span className="text-sm text-gray-500 group-hover:text-orange-600 font-medium">
            Tomar foto con cámara
          </span>
        </button>
      )}

      <canvas ref={canvasRef} className="hidden" />
    </div>
  )
}
