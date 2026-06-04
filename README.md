# 🪖 EPP Digital

Sistema de gestión de Equipos de Protección Personal (EPP) para empresas de construcción y manufactura. Construido con React + TypeScript, Supabase y desplegado en Vercel.

[![Deploy](https://img.shields.io/badge/Vercel-Production-black?logo=vercel)](https://epp-digital.vercel.app)
[![React](https://img.shields.io/badge/React-18-61dafb?logo=react)](https://reactjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6-3178c6?logo=typescript)](https://typescriptlang.org)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3ecf8e?logo=supabase)](https://supabase.com)
[![Vite](https://img.shields.io/badge/Vite-6-646cff?logo=vite)](https://vitejs.dev)

## ✨ Funcionalidades

| Módulo | Descripción |
|--------|-------------|
| 🔐 **Autenticación** | Login con roles: admin, supervisor, almacenero |
| 📊 **Dashboard** | KPIs en tiempo real, gráfico de entregas por semana |
| ✍️ **Entregas** | Registro con firma digital, foto del trabajador, folio automático |
| 📦 **Inventario** | Stock en tiempo real, alertas automáticas de stock bajo |
| 👷 **Trabajadores** | CRUD completo, búsqueda por DNI/nombre |
| 📄 **Reportes** | PDF estilo SUNAFIL para inspecciones laborales |
| 🛒 **Órdenes** | Reposición automática cuando el stock baja del mínimo |
| 📱 **PWA** | Funciona offline, instalable en celular como app nativa |

## 🚀 Demo en producción

**URL:** [https://epp-digital.vercel.app](https://epp-digital.vercel.app)

## 🛠️ Stack tecnológico

- **Frontend:** React 18 + TypeScript + Tailwind CSS v4
- **Build:** Vite 6 + vite-plugin-pwa (Workbox)
- **Base de datos:** Supabase (PostgreSQL + Auth + Storage)
- **Despliegue:** Vercel (CDN global, HTTPS automático)
- **PDF:** @react-pdf/renderer
- **Gráficos:** Recharts
- **Excel:** SheetJS (xlsx)
- **Firma digital:** react-signature-canvas
- **Íconos:** Lucide React

## 📋 Requisitos previos

- Node.js v20 o superior
- Cuenta en [Supabase](https://supabase.com) (gratuita)
- Cuenta en [Vercel](https://vercel.com) (gratuita)

## ⚡ Instalación local

```bash
# 1. Clonar el repositorio
git clone https://github.com/TU_USUARIO/epp-digital.git
cd epp-digital

# 2. Instalar dependencias
npm install

# 3. Configurar variables de entorno
cp .env.example .env.local
# Editar .env.local con tus credenciales de Supabase

# 4. Ejecutar en desarrollo
npm run dev
# → http://localhost:5173
```

## 🗄️ Configuración de la base de datos

1. Crear un nuevo proyecto en [Supabase](https://supabase.com)
2. Copiar la **Project URL** y **anon public key** en `.env.local`
3. Ejecutar `schema.sql` en **SQL Editor** del dashboard de Supabase
4. Crear tu usuario admin:

```sql
-- Ejecutar en Supabase SQL Editor (después de crear cuenta en Auth)
INSERT INTO public.usuarios (id, nombre, email, rol)
VALUES (
  (SELECT id FROM auth.users WHERE email = 'tu@email.com'),
  'Tu Nombre',
  'tu@email.com',
  'admin'
);
```

## 🔑 Variables de entorno

Crear `.env.local` en la raíz (ver `.env.example`):

```env
VITE_SUPABASE_URL=https://TU_PROYECTO.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOi...
VITE_API_URL=https://TU_PROYECTO.supabase.co/functions/v1/epp
```

> ⚠️ **Nunca subas `.env.local` a GitHub.** Está incluido en `.gitignore`.

## 🏗️ Comandos disponibles

```bash
npm run dev       # Servidor de desarrollo con hot reload
npm run build     # Build de producción (compila TypeScript + Vite)
npm run preview   # Preview del build de producción en local
npm run lint      # Linting con ESLint
```

## 🚢 Despliegue en Vercel

```bash
# Instalar Vercel CLI
npm install -g vercel

# Deploy preview
vercel

# Deploy a producción
vercel --prod
```

## 🗂️ Estructura del proyecto

```
epp-digital/
├── docs/
│   ├── GUIA_EPP_DIGITAL.html          # Guía interactiva del curso
│   ├── plantilla_trabajadores.xlsx    # Plantilla de carga masiva
│   └── plantilla_inventario_epp.xlsx  # Plantilla de inventario
├── public/
│   └── icons/                         # Íconos PWA
├── src/
│   ├── components/
│   │   ├── CamaraCaptura.tsx          # Captura de foto con cámara
│   │   ├── EntregaWizard.tsx          # Wizard de nueva entrega
│   │   ├── FirmaCanvas.tsx            # Pad de firma digital
│   │   ├── Layout.tsx                 # Shell de la aplicación
│   │   └── ReporteSunafil.tsx         # Generador de PDF
│   ├── hooks/
│   │   ├── useDashboard.ts
│   │   ├── useEntregas.ts
│   │   ├── useInventario.ts
│   │   └── useTrabajadores.ts
│   ├── lib/
│   │   ├── AuthContext.tsx             # Contexto de autenticación
│   │   └── supabase.ts                # Cliente Supabase
│   ├── pages/
│   │   ├── Dashboard.tsx
│   │   ├── Entregas.tsx
│   │   ├── Inventario.tsx
│   │   ├── Login.tsx
│   │   ├── Ordenes.tsx
│   │   ├── Reportes.tsx
│   │   └── Trabajadores.tsx
│   ├── types/index.ts                 # Tipos TypeScript globales
│   └── utils/
│       ├── exportarExcel.ts
│       └── offline.ts
├── schema.sql                         # Schema PostgreSQL completo
├── .env.example                       # Plantilla de variables de entorno
├── vite.config.ts                     # Configuración Vite + PWA + chunks
└── vercel.json                        # Configuración de rutas Vercel
```

## 👥 Roles y permisos

| Módulo | Admin | Supervisor | Almacenero |
|--------|:-----:|:----------:|:----------:|
| Dashboard | ✅ | ✅ | ✅ |
| Entregas | ✅ | ✅ | ✅ |
| Inventario | ✅ | ✅ | ✅ |
| Trabajadores | ✅ | ✅ | ❌ |
| Reportes SUNAFIL | ✅ | ✅ | ❌ |
| Órdenes reposición | ✅ | ✅ | ❌ |

## 📊 Plantillas de importación

En la carpeta `docs/` encontrarás:

- **`plantilla_trabajadores.xlsx`** — Columnas: `dni`, `nombres`, `apellidos`, `cargo`, `area_nombre`, `fecha_ingreso`, `activo`
- **`plantilla_inventario_epp.xlsx`** — Columnas: `codigo_epp`, `nombre`, `stock_actual`, `stock_minimo`, `stock_maximo`, `vida_util_dias`

## 💰 Costos de operación

| Servicio | Plan | Costo |
|----------|------|-------|
| GitHub | Free | $0/mes |
| Supabase | Free tier | $0/mes |
| Vercel | Hobby | $0/mes |
| **Total** | | **$0/mes** |

Supabase Free incluye: 500 MB de base de datos, 50 000 usuarios autenticados, 5 GB de almacenamiento de archivos.

## 📖 Documentación completa

Ver `docs/GUIA_EPP_DIGITAL.html` — guía interactiva con analogías del restaurante, comandos copiables, checkboxes de progreso y manual del almacenero.

## ⚖️ Cumplimiento legal

La app genera reportes compatibles con los requerimientos de **SUNAFIL** (Perú) para la fiscalización de entrega de EPP según la Ley N° 29783 de Seguridad y Salud en el Trabajo.

---

Construido con 🤖 [Claude Code](https://claude.ai/code) — Curso de Procesos de Distribución
