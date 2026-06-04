import {
  Document, Page, Text, View, StyleSheet, Image, pdf,
} from '@react-pdf/renderer'
import type { Entrega } from '../types'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'

const s = StyleSheet.create({
  page: { padding: 40, fontFamily: 'Helvetica', fontSize: 10, color: '#1a1a1a' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, paddingBottom: 16, borderBottom: '2 solid #f97316' },
  title: { fontSize: 18, fontFamily: 'Helvetica-Bold', color: '#f97316' },
  subtitle: { fontSize: 9, color: '#666', marginTop: 2 },
  folio: { fontSize: 11, fontFamily: 'Helvetica-Bold', color: '#1e3a5f', textAlign: 'right' },
  section: { marginBottom: 16 },
  sectionTitle: { fontSize: 10, fontFamily: 'Helvetica-Bold', color: '#f97316', marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.5 },
  row: { flexDirection: 'row', marginBottom: 6 },
  label: { width: 120, color: '#666', fontSize: 9 },
  value: { flex: 1, fontFamily: 'Helvetica-Bold', fontSize: 9 },
  table: { marginTop: 4 },
  tableHeader: { flexDirection: 'row', backgroundColor: '#f97316', padding: '5 8', borderRadius: 4 },
  tableRow: { flexDirection: 'row', padding: '5 8', borderBottom: '0.5 solid #e5e7eb' },
  colEpp: { flex: 3, color: '#fff', fontFamily: 'Helvetica-Bold', fontSize: 9 },
  colCant: { flex: 1, color: '#fff', fontFamily: 'Helvetica-Bold', fontSize: 9, textAlign: 'center' },
  colTalla: { flex: 1, color: '#fff', fontFamily: 'Helvetica-Bold', fontSize: 9, textAlign: 'center' },
  colEppVal: { flex: 3, fontSize: 9 },
  colCantVal: { flex: 1, textAlign: 'center', fontSize: 9 },
  colTallaVal: { flex: 1, textAlign: 'center', fontSize: 9 },
  evidenceRow: { flexDirection: 'row', gap: 16, marginTop: 8 },
  evidenceBox: { flex: 1 },
  evidenceLabel: { fontSize: 9, color: '#666', marginBottom: 4, fontFamily: 'Helvetica-Bold' },
  image: { width: '100%', height: 120, borderRadius: 6, objectFit: 'cover', border: '0.5 solid #e5e7eb' },
  firma: { width: '100%', height: 80, objectFit: 'contain', border: '0.5 solid #e5e7eb', borderRadius: 4 },
  legal: { marginTop: 20, fontSize: 7, color: '#888', textAlign: 'center', lineHeight: 1.5 },
  badge: { backgroundColor: '#dcfce7', padding: '3 8', borderRadius: 10, alignSelf: 'flex-start' },
  badgeText: { fontSize: 8, color: '#16a34a', fontFamily: 'Helvetica-Bold' },
})

function ReportePDF({ entrega }: { entrega: Entrega }) {
  const fecha = format(new Date(entrega.fecha_entrega), "d 'de' MMMM 'de' yyyy, HH:mm", { locale: es })
  return (
    <Document title={`Entrega EPP - ${entrega.folio}`}>
      <Page size="A4" style={s.page}>
        {/* Header */}
        <View style={s.header}>
          <View>
            <Text style={s.title}>EPP Digital</Text>
            <Text style={s.subtitle}>Registro de Entrega de Equipos de Protección Personal</Text>
            <Text style={s.subtitle}>Ley N° 29783 — D.S. 005-2012-TR</Text>
          </View>
          <View>
            <Text style={s.folio}>{entrega.folio}</Text>
            <Text style={{ fontSize: 8, color: '#888', textAlign: 'right', marginTop: 2 }}>{fecha}</Text>
            <View style={{ ...s.badge, marginTop: 6, alignSelf: 'flex-end' }}>
              <Text style={s.badgeText}>● FIRMADO</Text>
            </View>
          </View>
        </View>

        {/* Datos trabajador */}
        <View style={s.section}>
          <Text style={s.sectionTitle}>Datos del Trabajador</Text>
          <View style={s.row}>
            <Text style={s.label}>Apellidos y nombres:</Text>
            <Text style={s.value}>{entrega.trabajador?.apellidos}, {entrega.trabajador?.nombres}</Text>
          </View>
          <View style={s.row}>
            <Text style={s.label}>DNI:</Text>
            <Text style={s.value}>{entrega.trabajador?.dni}</Text>
          </View>
          <View style={s.row}>
            <Text style={s.label}>Cargo:</Text>
            <Text style={s.value}>{entrega.trabajador?.cargo}</Text>
          </View>
          <View style={s.row}>
            <Text style={s.label}>Área:</Text>
            <Text style={s.value}>{entrega.trabajador?.area?.nombre ?? '—'}</Text>
          </View>
          <View style={s.row}>
            <Text style={s.label}>Fecha de entrega:</Text>
            <Text style={s.value}>{fecha} (Hora Lima)</Text>
          </View>
        </View>

        {/* Tabla EPP */}
        <View style={s.section}>
          <Text style={s.sectionTitle}>Equipos de Protección Personal Entregados</Text>
          <View style={s.table}>
            <View style={s.tableHeader}>
              <Text style={s.colEpp}>Artículo EPP</Text>
              <Text style={s.colCant}>Cant.</Text>
              <Text style={s.colTalla}>Talla</Text>
            </View>
            {entrega.detalle?.map((d) => (
              <View key={d.id} style={s.tableRow}>
                <Text style={s.colEppVal}>{d.epp?.nombre}</Text>
                <Text style={s.colCantVal}>{d.cantidad}</Text>
                <Text style={s.colTallaVal}>{d.talla ?? '—'}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Evidencias */}
        <View style={s.section}>
          <Text style={s.sectionTitle}>Evidencias</Text>
          <View style={s.evidenceRow}>
            <View style={s.evidenceBox}>
              <Text style={s.evidenceLabel}>Foto del trabajador</Text>
              {entrega.foto_url ? (
                <Image src={entrega.foto_url} style={s.image} />
              ) : (
                <View style={{ ...s.image, backgroundColor: '#f3f4f6', justifyContent: 'center', alignItems: 'center' }}>
                  <Text style={{ fontSize: 8, color: '#9ca3af' }}>Sin foto registrada</Text>
                </View>
              )}
            </View>
            <View style={s.evidenceBox}>
              <Text style={s.evidenceLabel}>Firma digital del trabajador</Text>
              {entrega.firma_url ? (
                <Image src={entrega.firma_url} style={s.firma} />
              ) : (
                <View style={{ ...s.firma, backgroundColor: '#f3f4f6', justifyContent: 'center', alignItems: 'center' }}>
                  <Text style={{ fontSize: 8, color: '#9ca3af' }}>Sin firma</Text>
                </View>
              )}
            </View>
          </View>
        </View>

        {/* Pie legal */}
        <Text style={s.legal}>
          Documento generado por EPP Digital | Conforme a Ley N° 29783 — Ley de Seguridad y Salud en el Trabajo y su reglamento D.S. 005-2012-TR.{'\n'}
          El trabajador declara haber recibido los EPP en buen estado y se compromete a usarlos correctamente durante sus labores.
        </Text>
      </Page>
    </Document>
  )
}

export async function descargarReportePDF(entrega: Entrega) {
  const blob = await pdf(<ReportePDF entrega={entrega} />).toBlob()
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${entrega.folio}.pdf`
  a.click()
  URL.revokeObjectURL(url)
}

export default ReportePDF
