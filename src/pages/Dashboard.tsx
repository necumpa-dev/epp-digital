import { useDashboard } from '../hooks/useDashboard'
import { useAuth } from '../lib/AuthContext'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts'
import {
  Package, Users, ClipboardCheck, AlertTriangle,
  ShoppingCart, RefreshCw, TrendingUp,
} from 'lucide-react'
import { Link } from 'react-router-dom'

function StatCard({
  label, value, icon: Icon, color, sub, to,
}: {
  label: string; value: number | string; icon: any; color: string; sub?: string; to?: string
}) {
  const content = (
    <div className={`bg-white rounded-2xl p-5 border border-gray-100 shadow-sm hover:shadow-md transition-shadow`}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs text-gray-500 font-medium uppercase tracking-wide">{label}</p>
          <p className={`text-3xl font-bold mt-1 ${color}`}>{value}</p>
          {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
        </div>
        <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${color.replace('text-', 'bg-').replace('600', '100').replace('700', '100')}`}>
          <Icon size={22} className={color} />
        </div>
      </div>
    </div>
  )
  return to ? <Link to={to}>{content}</Link> : content
}

export default function Dashboard() {
  const { usuario } = useAuth()
  const { metrics, loading, reload } = useDashboard()

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="w-8 h-8 border-3 border-orange-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm text-gray-500">Cargando métricas...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Bienvenida */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">
            Bienvenido, {usuario?.nombre?.split(' ')[0]}
          </h1>
          <p className="text-gray-500 text-sm mt-0.5">
            {new Date().toLocaleDateString('es-PE', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </p>
        </div>
        <button
          onClick={reload}
          className="flex items-center gap-2 text-sm text-gray-500 hover:text-orange-600 px-3 py-1.5 rounded-lg hover:bg-orange-50 transition-colors"
        >
          <RefreshCw size={14} />
          Actualizar
        </button>
      </div>

      {/* Alertas de stock */}
      {metrics && metrics.alertasStock.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-4">
          <div className="flex items-center gap-2 mb-3">
            <AlertTriangle size={18} className="text-red-600" />
            <p className="text-sm font-semibold text-red-700">
              Alerta de stock bajo ({metrics.alertasStock.length} items)
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {metrics.alertasStock.map((inv: any) => (
              <span key={inv.id} className="text-xs bg-red-100 text-red-700 px-2.5 py-1 rounded-full font-medium">
                {inv.epp?.nombre ?? 'EPP'}: {inv.stock_actual} u.
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Stats grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Entregas hoy"
          value={metrics?.totalEntregasHoy ?? 0}
          icon={ClipboardCheck}
          color="text-green-600"
          sub="entregas firmadas"
          to="/entregas"
        />
        <StatCard
          label="Esta semana"
          value={metrics?.totalEntregasSemana ?? 0}
          icon={TrendingUp}
          color="text-blue-600"
          sub="últimos 7 días"
          to="/entregas"
        />
        <StatCard
          label="Trabajadores"
          value={metrics?.trabajadoresActivos ?? 0}
          icon={Users}
          color="text-purple-600"
          sub="activos en sistema"
          to="/trabajadores"
        />
        <StatCard
          label="Stock bajo"
          value={metrics?.itemsBajoStock ?? 0}
          icon={Package}
          color="text-orange-600"
          sub="items bajo mínimo"
          to="/inventario"
        />
      </div>

      {/* Gráfico + Órdenes */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Gráfico semanal */}
        <div className="lg:col-span-2 bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-gray-700">Entregas — últimos 7 días</h2>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={metrics?.entregasPorDia ?? []} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="fecha" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
              <Tooltip
                contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                formatter={(val) => [`${val} entregas`, 'Total']}
              />
              <Bar dataKey="cantidad" fill="#f97316" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Órdenes pendientes */}
        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <ShoppingCart size={18} className="text-orange-500" />
            <h2 className="text-sm font-semibold text-gray-700">Órdenes de reposición</h2>
          </div>
          <div className="text-center py-6">
            <p className="text-5xl font-bold text-orange-500">{metrics?.ordenesPendientes ?? 0}</p>
            <p className="text-sm text-gray-500 mt-2">pendientes de aprobación</p>
          </div>
          <Link
            to="/ordenes"
            className="block text-center text-sm text-orange-600 font-medium hover:text-orange-700 mt-2"
          >
            Ver órdenes →
          </Link>
        </div>
      </div>

      {/* Acciones rápidas */}
      <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
        <h2 className="text-sm font-semibold text-gray-700 mb-4">Acciones rápidas</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Link
            to="/entregas/nueva"
            className="flex flex-col items-center gap-2 p-4 bg-orange-50 hover:bg-orange-100 rounded-xl transition-colors group"
          >
            <div className="w-10 h-10 bg-orange-500 rounded-xl flex items-center justify-center group-hover:scale-105 transition-transform">
              <ClipboardCheck size={20} className="text-white" />
            </div>
            <span className="text-xs font-medium text-orange-700 text-center">Nueva entrega</span>
          </Link>
          <Link
            to="/inventario"
            className="flex flex-col items-center gap-2 p-4 bg-blue-50 hover:bg-blue-100 rounded-xl transition-colors group"
          >
            <div className="w-10 h-10 bg-blue-500 rounded-xl flex items-center justify-center group-hover:scale-105 transition-transform">
              <Package size={20} className="text-white" />
            </div>
            <span className="text-xs font-medium text-blue-700 text-center">Ver inventario</span>
          </Link>
          <Link
            to="/reportes"
            className="flex flex-col items-center gap-2 p-4 bg-green-50 hover:bg-green-100 rounded-xl transition-colors group"
          >
            <div className="w-10 h-10 bg-green-500 rounded-xl flex items-center justify-center group-hover:scale-105 transition-transform">
              <TrendingUp size={20} className="text-white" />
            </div>
            <span className="text-xs font-medium text-green-700 text-center">Reportes</span>
          </Link>
          <Link
            to="/trabajadores"
            className="flex flex-col items-center gap-2 p-4 bg-purple-50 hover:bg-purple-100 rounded-xl transition-colors group"
          >
            <div className="w-10 h-10 bg-purple-500 rounded-xl flex items-center justify-center group-hover:scale-105 transition-transform">
              <Users size={20} className="text-white" />
            </div>
            <span className="text-xs font-medium text-purple-700 text-center">Trabajadores</span>
          </Link>
        </div>
      </div>
    </div>
  )
}
