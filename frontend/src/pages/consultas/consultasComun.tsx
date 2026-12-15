import { useEffect, useState, type ReactNode } from 'react'
import {
  Accordion, ActionIcon, Alert, Anchor, Badge, Button, Checkbox, Group, Modal, NumberInput,
  Paper, ScrollArea, SegmentedControl, Select, Stack, Text, TextInput, Textarea,
} from '@mantine/core'
import { IconAtom2, IconMicroscope, IconPackage, IconReceipt2, IconSearch, IconX } from '@tabler/icons-react'
import { apiFetch } from '../../lib/api'
import styles from './ConsultasPage.module.css'

// ─── Tipos ────────────────────────────────────────────────────────────────────

export interface ConsultaResumen {
  idConsulta: number
  codigo: string | null
  canal: string
  estado: string
  descripcion: string | null
  fecha: string
  createdAt: string
  cliente: { idCliente: number; nombre: string; apellido: string; email: string | null } | null
  empresa: { idEmpresa: number; razonSocial: string } | null
  responsable: { idUsuario: number; nombre: string; apellido: string } | null
  tienePresupuesto: boolean
  estadoPresupuesto: string | null
  diasSinResponder: number
  pendiente: boolean
}

export interface ItemPresupuesto {
  id: number
  idAnalisis: number
  precioUsdSnapshot: number
  codigo: string
  nombre: string
  area: string
  grupoNombre: string
}

export interface ItemPaquetePresupuesto {
  id: number
  idPaquete: number
  precioUsdSnapshot: number
  nombre: string
  area: string
  analisisIncluidos: string[]
}

export interface PresupuestoDetalle {
  idPresupuesto: number
  codigoRpo: string | null
  estado: string
  importeDolares: number
  importePesos: number
  cotizacion: number
  adicionalAsesoramiento: number
  tipoAsesoramiento: string | null
  mostrarMoneda: string
  fecha: string
  items: ItemPresupuesto[]
  paquetes: ItemPaquetePresupuesto[]
}

export interface ConsultaDetalle {
  idConsulta: number
  codigo: string | null
  canal: string
  estado: string
  descripcion: string | null
  fecha: string
  createdAt: string
  cliente: {
    idCliente: number; nombre: string; apellido: string
    email: string | null; telefono: string | null
    empresa: { idEmpresa: number; razonSocial: string } | null
  } | null
  empresa: { idEmpresa: number; razonSocial: string } | null
  responsable: { idUsuario: number; nombre: string; apellido: string } | null
  presupuesto: PresupuestoDetalle | null
}

export interface GrupoAnalisis {
  idGrupo: number
  codigoAgrupador: string
  descripcion: string | null
  area: string
  items: { idAnalisis: number; codigo: string; nombre: string; area: string; precioUsd: number }[]
}

export interface PaqueteCatalogo {
  idPaquete: number
  codigo: string | null
  nombre: string
  area: string
  tipoMuestra: string | null
  norma: string | null
  cantidadMuestra: string | null
  precioUsd: number
  analisis: { idAnalisis: number; codigo: string; nombre: string; area: string; precioUsd: number }[]
}

// ─── Constantes ───────────────────────────────────────────────────────────────

/** Debe coincidir con DiasParaPendiente en ConsultasController.cs */
export const DIAS_PENDIENTE = 2

/** Roles con acceso al módulo Presupuestos (debe coincidir con modulos.ts y con
 * el [Authorize(Roles=...)] de PresupuestosController) — determina si se puede
 * armar un presupuesto desde acá adentro. */
export const ROLES_PRESUPUESTOS = ['ROL-01', 'ROL-02', 'ROL-03']

export const TIPOS_ASESORAMIENTO: { value: string; label: string }[] = [
  { value: 'consulta', label: 'Solo consulta' },
  { value: 'terreno', label: 'Visita de terreno' },
  { value: 'proceso_completo', label: 'Proceso completo (consulta + muestreo + entrega)' },
]

export const TIPO_ASESORAMIENTO_LABEL: Record<string, string> =
  Object.fromEntries(TIPOS_ASESORAMIENTO.map(t => [t.value, t.label]))

export const ESTADOS_CONSULTA = ['recibida', 'respondida', 'aceptada', 'tercerizada', 'eliminada']

export const BADGE_ESTADO: Record<string, string> = {
  recibida: styles.badgeRecibida,
  respondida: styles.badgeRespondida,
  aceptada: styles.badgeAceptada,
  aceptado: styles.badgeAceptada,
  tercerizada: styles.badgeTercerizada,
  eliminada: styles.badgeRechazada,
  rechazado: styles.badgeRechazada,
  borrador: styles.badgeBorrador,
  enviado: styles.badgeEnviado,
}

/* Transiciones manuales de estado disponibles desde el panel de detalle */
export const TRANSICIONES_CONSULTA: Record<string, { label: string; siguienteEstado: string }[]> = {
  recibida: [
    { label: 'Marcar como respondida', siguienteEstado: 'respondida' },
    { label: 'Tercerizar', siguienteEstado: 'tercerizada' },
    { label: 'Eliminar', siguienteEstado: 'eliminada' },
  ],
  respondida: [
    { label: 'Tercerizar', siguienteEstado: 'tercerizada' },
    { label: 'Eliminar', siguienteEstado: 'eliminada' },
  ],
  aceptada: [],
  tercerizada: [{ label: 'Reabrir como recibida', siguienteEstado: 'recibida' }],
  eliminada: [{ label: 'Reabrir como recibida', siguienteEstado: 'recibida' }],
}

// ─── Modal: Nueva consulta ────────────────────────────────────────────────────

const CANALES_CONSULTA = [
  { value: 'mail', label: 'Mail' },
  { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'telefono', label: 'Teléfono' },
  { value: 'presencial', label: 'Presencial' },
]

export function NuevaConsultaModal({ onCreada, onCerrar }: {
  onCreada: (id: number) => void
  onCerrar: () => void
}) {
  const [canal, setCanal] = useState('mail')
  const [descripcion, setDescripcion] = useState('')
  const [idCliente, setIdCliente] = useState<string | null>(null)
  const [idEmpresa, setIdEmpresa] = useState<string | null>(null)
  const [clientes, setClientes] = useState<{ idCliente: number; nombre: string; apellido: string; idEmpresa: number | null }[]>([])
  const [empresas, setEmpresas] = useState<{ idEmpresa: number; razonSocial: string }[]>([])
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    apiFetch('/api/clientes').then(r => r.json()).then(setClientes)
    apiFetch('/api/empresas').then(r => r.json()).then(setEmpresas)
  }, [])

  function onClienteChange(value: string | null) {
    setIdCliente(value)
    if (!value) return
    // Si el cliente tiene una empresa asociada, la preseleccionamos (se puede cambiar igual)
    const c = clientes.find(x => x.idCliente === Number(value))
    if (c?.idEmpresa) setIdEmpresa(String(c.idEmpresa))
  }

  async function guardar() {
    setGuardando(true)
    setError('')
    try {
      const res = await apiFetch('/api/consultas', {
        method: 'POST',
        body: JSON.stringify({
          canal,
          descripcion: descripcion || null,
          idCliente: idCliente ? Number(idCliente) : null,
          idEmpresa: idEmpresa ? Number(idEmpresa) : null,
        })
      })
      if (!res.ok) { setError('Error al crear la consulta'); return }
      const data = await res.json()
      onCreada(data.idConsulta)
    } finally {
      setGuardando(false)
    }
  }

  return (
    <Modal opened onClose={onCerrar} title="Nueva consulta" centered size="md">
      <Stack gap="md">
        <Select label="Canal de ingreso" data={CANALES_CONSULTA} value={canal} onChange={v => setCanal(v ?? 'mail')} allowDeselect={false} />
        <Select
          label="Cliente"
          placeholder="Sin cliente asignado"
          searchable clearable
          data={clientes.map(c => ({ value: String(c.idCliente), label: `${c.apellido}, ${c.nombre}` }))}
          value={idCliente}
          onChange={onClienteChange}
        />
        <Select
          label="Empresa responsable"
          placeholder="Sin empresa asignada"
          searchable clearable
          data={empresas.map(e => ({ value: String(e.idEmpresa), label: e.razonSocial }))}
          value={idEmpresa}
          onChange={setIdEmpresa}
        />
        <Textarea
          label="Descripción / notas iniciales"
          placeholder="Describí la solicitud del cliente..."
          autosize minRows={4}
          value={descripcion}
          onChange={e => setDescripcion(e.currentTarget.value)}
        />
        {error && <Alert color="red" variant="light">{error}</Alert>}
        <Group justify="flex-end">
          <Button variant="default" onClick={onCerrar} disabled={guardando}>Cancelar</Button>
          <Button onClick={guardar} loading={guardando}>Crear consulta</Button>
        </Group>
      </Stack>
    </Modal>
  )
}

// ─── Modal: Presupuesto ───────────────────────────────────────────────────────

const ICONO_AREA: Record<string, ReactNode> = {
  MIC: <IconMicroscope size={18} color="var(--mantine-color-blue-6)" />,
  FQ: <IconAtom2 size={18} color="var(--mantine-color-violet-6)" />,
}

const COLOR_AREA: Record<string, string> = { MIC: 'blue', FQ: 'violet' }

export function PresupuestoModal({ consulta, onGuardado, onCerrar }: {
  consulta: ConsultaDetalle
  onGuardado: () => void
  onCerrar: () => void
}) {
  const [grupos, setGrupos] = useState<GrupoAnalisis[]>([])
  const [paquetes, setPaquetes] = useState<PaqueteCatalogo[]>([])
  const [seleccionados, setSeleccionados] = useState<Set<number>>(new Set())
  const [paquetesSeleccionados, setPaquetesSeleccionados] = useState<Set<number>>(new Set())
  const [cotizacion, setCotizacion] = useState<number | ''>(consulta.presupuesto?.cotizacion ?? 1300)
  const [adicional, setAdicional] = useState<number | ''>(consulta.presupuesto?.adicionalAsesoramiento || '')
  const cotizacionNum = Number(cotizacion) || 1
  const adicionalNum = Number(adicional) || 0
  const [tipoAsesoramiento, setTipoAsesoramiento] = useState(consulta.presupuesto?.tipoAsesoramiento ?? 'consulta')
  const [mostrarMoneda, setMostrarMoneda] = useState(consulta.presupuesto?.mostrarMoneda ?? 'ambos')
  const [cargando, setCargando] = useState(true)
  const [guardando, setGuardando] = useState(false)
  const [filtroArea, setFiltroArea] = useState<'todos' | 'MIC' | 'FQ'>('todos')
  const [busqueda, setBusqueda] = useState('')

  useEffect(() => {
    Promise.all([
      apiFetch('/api/analisis').then(r => r.json()),
      apiFetch('/api/analisis/paquetes').then(r => r.json()),
    ]).then(([gruposData, paquetesData]: [GrupoAnalisis[], PaqueteCatalogo[]]) => {
      setGrupos(gruposData)
      setPaquetes(paquetesData)
      if (consulta.presupuesto) {
        setSeleccionados(new Set(consulta.presupuesto.items.map(i => i.idAnalisis)))
        setPaquetesSeleccionados(new Set(consulta.presupuesto.paquetes.map(p => p.idPaquete)))
      }
      setCargando(false)
    })
  }, [consulta.presupuesto])

  function toggleAnalisis(idAnalisis: number) {
    setSeleccionados(prev => {
      const next = new Set(prev)
      if (next.has(idAnalisis)) next.delete(idAnalisis)
      else next.add(idAnalisis)
      return next
    })
  }

  function togglePaquete(idPaquete: number) {
    setPaquetesSeleccionados(prev => {
      const next = new Set(prev)
      if (next.has(idPaquete)) next.delete(idPaquete)
      else next.add(idPaquete)
      return next
    })
  }

  const analisisMap = grupos.flatMap(g => g.items).reduce<Record<number, GrupoAnalisis['items'][0]>>((acc, a) => {
    acc[a.idAnalisis] = a
    return acc
  }, {})

  const paquetesMap = paquetes.reduce<Record<number, PaqueteCatalogo>>((acc, p) => {
    acc[p.idPaquete] = p
    return acc
  }, {})

  const subtotalAnalisis = Array.from(seleccionados).reduce((sum, id) => sum + (analisisMap[id]?.precioUsd ?? 0), 0)
  const subtotalPaquetes = Array.from(paquetesSeleccionados).reduce((sum, id) => sum + (paquetesMap[id]?.precioUsd ?? 0), 0)
  const ahorroTotalPaquetes = Array.from(paquetesSeleccionados).reduce((sum, id) => {
    const p = paquetesMap[id]
    if (!p) return sum
    return sum + (p.analisis.reduce((s, a) => s + a.precioUsd, 0) - p.precioUsd)
  }, 0)
  const totalUsd = subtotalAnalisis + subtotalPaquetes + adicionalNum
  const totalArs = totalUsd * cotizacionNum

  const texto = busqueda.trim().toLowerCase()

  const gruposFiltrados = grupos
    .filter(g => filtroArea === 'todos' || g.area === filtroArea)
    .map(g => ({
      ...g,
      items: texto ? g.items.filter(i => `${i.codigo} ${i.nombre}`.toLowerCase().includes(texto)) : g.items,
    }))
    .filter(g => g.items.length > 0)

  const paquetesFiltrados = paquetes
    .filter(p => filtroArea === 'todos' || p.area === filtroArea)
    .filter(p => !texto || `${p.nombre} ${p.analisis.map(a => `${a.codigo} ${a.nombre}`).join(' ')}`.toLowerCase().includes(texto))

  async function guardar() {
    setGuardando(true)
    try {
      const res = await apiFetch('/api/presupuestos', {
        method: 'POST',
        body: JSON.stringify({
          idConsulta: consulta.idConsulta,
          items: Array.from(seleccionados).map(id => ({ idAnalisis: id })),
          paquetes: Array.from(paquetesSeleccionados).map(id => ({ idPaquete: id })),
          cotizacion: cotizacionNum,
          adicionalAsesoramiento: adicionalNum,
          tipoAsesoramiento: adicionalNum > 0 ? tipoAsesoramiento : null,
          mostrarMoneda,
        })
      })
      if (res.ok) onGuardado()
    } finally {
      setGuardando(false)
    }
  }

  const hayResultados = gruposFiltrados.length > 0 || paquetesFiltrados.length > 0
  const accordionDefault = ['paquetes', ...grupos.map(g => String(g.idGrupo))]

  return (
    <Modal
      opened
      onClose={onCerrar}
      centered
      size={1500}
      title={<Group gap={8}><IconReceipt2 size={20} /><Text fw={700} size="lg">Presupuesto — {consulta.codigo}</Text></Group>}
      styles={{
        content: { height: '92vh', display: 'flex', flexDirection: 'column' },
        body: { flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', padding: 0 },
      }}
    >
      <Group justify="flex-end" px="lg" py={6} style={{ flexShrink: 0, borderBottom: '1px solid var(--mantine-color-gray-3)' }}>
        <Anchor href="/analisis" target="_blank" size="sm">Editar catálogo de análisis ↗</Anchor>
      </Group>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 440px', flex: 1, minHeight: 0 }}>
        {/* Selector de análisis */}
        <div style={{ display: 'flex', flexDirection: 'column', minHeight: 0, borderRight: '1px solid var(--mantine-color-gray-3)' }}>
          <Group p="md" gap="sm" style={{ flexShrink: 0, borderBottom: '1px solid var(--mantine-color-gray-3)' }}>
            <SegmentedControl
              value={filtroArea}
              onChange={v => setFiltroArea(v as 'todos' | 'MIC' | 'FQ')}
              data={[{ label: 'Todos', value: 'todos' }, { label: 'MIC', value: 'MIC' }, { label: 'FQ', value: 'FQ' }]}
            />
            <TextInput
              style={{ flex: 1 }}
              leftSection={<IconSearch size={16} />}
              placeholder="Buscar por código o nombre..."
              value={busqueda}
              onChange={e => setBusqueda(e.currentTarget.value)}
            />
          </Group>

          <ScrollArea style={{ flex: 1 }} p="md">
            {cargando ? (
              <Text c="dimmed">Cargando análisis...</Text>
            ) : !hayResultados ? (
              <Text c="dimmed" ta="center" mt="xl">
                {texto ? `Sin resultados para "${busqueda.trim()}".` : 'Sin análisis cargados en el sistema.'}
              </Text>
            ) : (
              <Accordion multiple defaultValue={accordionDefault} variant="separated" radius="md">
                {paquetesFiltrados.length > 0 && (
                  <Accordion.Item value="paquetes">
                    <Accordion.Control icon={<IconPackage size={18} color="var(--mantine-color-yellow-7)" />}>
                      <Group justify="space-between" pr="sm">
                        <Text fw={600}>Paquetes</Text>
                        <Badge color="yellow.7" variant="light">{paquetesFiltrados.length}</Badge>
                      </Group>
                    </Accordion.Control>
                    <Accordion.Panel>
                      <Stack gap={6}>
                        {paquetesFiltrados.map(p => {
                          const totalIndividual = p.analisis.reduce((s, a) => s + a.precioUsd, 0)
                          const ahorro = totalIndividual - p.precioUsd
                          return (
                            <Checkbox
                              key={p.idPaquete}
                              checked={paquetesSeleccionados.has(p.idPaquete)}
                              onChange={() => togglePaquete(p.idPaquete)}
                              label={
                                <div>
                                  <Group gap={6} wrap="nowrap">
                                    <Text size="sm" fw={700} ff="monospace" c="dimmed">{p.codigo ?? p.area}</Text>
                                    <Text size="sm" fw={500}>{p.nombre}</Text>
                                    <Text size="sm" c="dimmed" ff="monospace" ml="auto">USD {p.precioUsd.toFixed(2)}</Text>
                                  </Group>
                                  <Text size="xs" c="dimmed" mt={2}>Incluye: {p.analisis.map(a => a.nombre).join(', ')}</Text>
                                  <Text size="xs" mt={2}>
                                    <Text span c="dimmed">Valor por separado: USD {totalIndividual.toFixed(2)}</Text>
                                    {ahorro > 0 && <Text span c="teal.7" fw={600}> · Ahorro por paquete: USD {ahorro.toFixed(2)}</Text>}
                                  </Text>
                                </div>
                              }
                              styles={{ body: { width: '100%' }, labelWrapper: { width: '100%' } }}
                            />
                          )
                        })}
                      </Stack>
                    </Accordion.Panel>
                  </Accordion.Item>
                )}

                {gruposFiltrados.map(grupo => (
                  <Accordion.Item key={grupo.idGrupo} value={String(grupo.idGrupo)}>
                    <Accordion.Control icon={ICONO_AREA[grupo.area]}>
                      <Group justify="space-between" pr="sm">
                        <Group gap={8}>
                          <Badge size="sm" color={COLOR_AREA[grupo.area]}>{grupo.area}</Badge>
                          <Text fw={600}>{grupo.codigoAgrupador}</Text>
                        </Group>
                        <Badge variant="light" color="gray">{grupo.items.length}</Badge>
                      </Group>
                    </Accordion.Control>
                    <Accordion.Panel>
                      <Stack gap={4}>
                        {grupo.items.map(item => (
                          <Checkbox
                            key={item.idAnalisis}
                            checked={seleccionados.has(item.idAnalisis)}
                            onChange={() => toggleAnalisis(item.idAnalisis)}
                            label={
                              <Group justify="space-between" wrap="nowrap" style={{ width: '100%' }}>
                                <Text size="sm">
                                  <Text span ff="monospace" c="dimmed" size="xs" mr={6}>{item.codigo}</Text>
                                  {item.nombre}
                                </Text>
                                <Text size="sm" c="dimmed" ff="monospace">USD {item.precioUsd.toFixed(2)}</Text>
                              </Group>
                            }
                            styles={{ body: { width: '100%' }, labelWrapper: { width: '100%' } }}
                          />
                        ))}
                      </Stack>
                    </Accordion.Panel>
                  </Accordion.Item>
                ))}
              </Accordion>
            )}
          </ScrollArea>
        </div>

        {/* Resumen y cotización */}
        <div style={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}>
        <ScrollArea style={{ flex: 1 }} p="md">
          <Stack gap="md">
            <Paper withBorder radius="md" p="md">
              <Text fw={700} size="sm" tt="uppercase" c="dimmed" mb="sm">Seleccionados</Text>
              <ScrollArea.Autosize mah={260}>
                {seleccionados.size === 0 && paquetesSeleccionados.size === 0 ? (
                  <Text c="dimmed" size="sm">Seleccioná análisis o paquetes de la lista</Text>
                ) : (
                  <Stack gap={0}>
                    {Array.from(paquetesSeleccionados).map(id => {
                      const p = paquetesMap[id]
                      if (!p) return null
                      const totalIndividual = p.analisis.reduce((s, a) => s + a.precioUsd, 0)
                      const ahorro = totalIndividual - p.precioUsd
                      return (
                        <div key={`paquete-${id}`} style={{ borderBottom: '1px solid var(--mantine-color-gray-2)' }}>
                          <Group justify="space-between" wrap="nowrap" py={6}>
                            <Group gap={6} wrap="nowrap">
                              <ActionIcon variant="subtle" color="gray" size="sm" onClick={() => togglePaquete(id)} aria-label="Quitar"><IconX size={14} /></ActionIcon>
                              <Text size="sm" fw={700} ff="monospace" c="dimmed">{p.codigo ?? p.area}</Text>
                              <Text size="sm">{p.nombre} <Text span c="dimmed" size="xs">(paquete)</Text></Text>
                            </Group>
                            <Text size="sm" ff="monospace" c="dimmed">USD {p.precioUsd.toFixed(2)}</Text>
                          </Group>
                          {ahorro > 0 && (
                            <Text size="xs" c="teal.7" fw={600} pl={32} pb={6}>
                              Valor por separado USD {totalIndividual.toFixed(2)} · Ahorro USD {ahorro.toFixed(2)}
                            </Text>
                          )}
                        </div>
                      )
                    })}
                    {Array.from(seleccionados).map(id => {
                      const a = analisisMap[id]
                      if (!a) return null
                      return (
                        <Group key={id} justify="space-between" wrap="nowrap" py={6} style={{ borderBottom: '1px solid var(--mantine-color-gray-2)' }}>
                          <Group gap={6} wrap="nowrap">
                            <ActionIcon variant="subtle" color="gray" size="sm" onClick={() => toggleAnalisis(id)} aria-label="Quitar"><IconX size={14} /></ActionIcon>
                            <Text size="sm">{a.nombre}</Text>
                          </Group>
                          <Text size="sm" ff="monospace" c="dimmed">USD {a.precioUsd.toFixed(2)}</Text>
                        </Group>
                      )
                    })}
                  </Stack>
                )}
              </ScrollArea.Autosize>
            </Paper>

            <Paper withBorder radius="md" p="md">
              <Text fw={700} size="sm" tt="uppercase" c="dimmed" mb="sm">Cotización y condiciones</Text>
              <Stack gap="sm">
                <Group grow>
                  <NumberInput
                    label="Adicional asesoramiento (USD)"
                    value={adicional}
                    onChange={v => setAdicional(v === '' ? '' : Number(v))}
                    min={0} decimalScale={2} placeholder="0.00"
                  />
                  <NumberInput
                    label="Cotización USD → ARS"
                    value={cotizacion}
                    onChange={v => setCotizacion(v === '' ? '' : Number(v))}
                    min={1}
                  />
                </Group>

                {adicionalNum > 0 && (
                  <Select
                    label="Tipo de asesoramiento"
                    data={TIPOS_ASESORAMIENTO}
                    value={tipoAsesoramiento}
                    onChange={v => setTipoAsesoramiento(v ?? 'consulta')}
                    allowDeselect={false}
                  />
                )}

                <Select
                  label="Valor a mostrar en el PDF"
                  data={[
                    { value: 'ambos', label: 'Pesos y dólares' },
                    { value: 'usd', label: 'Solo dólares' },
                    { value: 'ars', label: 'Solo pesos' },
                  ]}
                  value={mostrarMoneda}
                  onChange={v => setMostrarMoneda(v ?? 'ambos')}
                  allowDeselect={false}
                />
              </Stack>
            </Paper>

            <Paper withBorder radius="md" p="md" bg="teal.0">
              <Text fw={700} size="sm" tt="uppercase" c="dimmed" mb="sm">Totales</Text>
              <Stack gap={6}>
                {subtotalPaquetes > 0 && (
                  <Group justify="space-between"><Text size="sm" c="dimmed">Subtotal paquetes</Text><Text size="sm" fw={600} ff="monospace">USD {subtotalPaquetes.toFixed(2)}</Text></Group>
                )}
                {ahorroTotalPaquetes > 0 && (
                  <Group justify="space-between"><Text size="sm" c="teal.7">Ahorro por paquetes</Text><Text size="sm" fw={600} ff="monospace" c="teal.7">− USD {ahorroTotalPaquetes.toFixed(2)}</Text></Group>
                )}
                <Group justify="space-between"><Text size="sm" c="dimmed">Subtotal análisis sueltos</Text><Text size="sm" fw={600} ff="monospace">USD {subtotalAnalisis.toFixed(2)}</Text></Group>
                {adicionalNum > 0 && (
                  <Group justify="space-between">
                    <Text size="sm" c="dimmed">Asesoramiento · {TIPO_ASESORAMIENTO_LABEL[tipoAsesoramiento] ?? tipoAsesoramiento}</Text>
                    <Text size="sm" fw={600} ff="monospace">USD {adicionalNum.toFixed(2)}</Text>
                  </Group>
                )}
                <Group justify="space-between" pt={6} style={{ borderTop: '1px solid var(--mantine-color-teal-3)' }}>
                  <Text fw={700}>Total USD</Text><Text fw={700} ff="monospace" c="teal.8">USD {totalUsd.toFixed(2)}</Text>
                </Group>
                <Group justify="space-between">
                  <Text fw={700}>Total ARS</Text><Text fw={700} ff="monospace" c="teal.8">$ {totalArs.toFixed(2)}</Text>
                </Group>
              </Stack>
            </Paper>
          </Stack>
        </ScrollArea>
        <div style={{ flexShrink: 0, padding: 16, borderTop: '1px solid var(--mantine-color-gray-3)' }}>
          <Button
            fullWidth size="md"
            onClick={guardar}
            loading={guardando}
            disabled={seleccionados.size === 0 && paquetesSeleccionados.size === 0}
          >
            Guardar presupuesto
          </Button>
        </div>
        </div>
      </div>
    </Modal>
  )
}
