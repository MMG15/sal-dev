import { useEffect, useState, useCallback, useMemo } from 'react'
import {
  ActionIcon, Alert, Badge, Button, Checkbox, Chip, Group, Modal, NumberInput,
  Paper, Select, Stack, Table, Tabs, Text, TextInput, Textarea, Title,
} from '@mantine/core'
import { IconEdit, IconFlask, IconPlus, IconSearch, IconTrash } from '@tabler/icons-react'
import { apiFetch } from '../../lib/api'
import PaquetesTab from './PaquetesTab'
import GruposTab from './GruposTab'
import MetodosTab from './MetodosTab'

interface AnalisisItem {
  idAnalisis: number
  codigo: string
  nombre: string
  area: string
  precioUsd: number
  unidad: string | null
  rangoMin: number | null
  rangoMax: number | null
  valorEsperado: string | null
  metodo: { idMetodo: number; nombre: string; area: string } | null
  tercerizado: boolean
  activo: boolean
  grupo: { idGrupo: number; codigoAgrupador: string; area: string }
  limiteDeteccion: string | null
  referenciaNormativa: string | null
  criterioAceptacion: string | null
}

interface GrupoOpcion {
  idGrupo: number
  codigoAgrupador: string
  area: string
}

interface MetodoOpcion {
  idMetodo: number
  nombre: string
  descripcion: string | null
  area: string
}

type FiltroArea = 'todas' | 'MIC' | 'FQ'
type FiltroEstado = 'todos' | 'activos' | 'inactivos'

const COLOR_AREA: Record<string, string> = { MIC: 'blue', FQ: 'violet' }

export default function AnalisisPage() {
  const [pestana, setPestana] = useState<string | null>('catalogo')

  return (
    <Stack gap="lg" p="xl" h="100%" style={{ overflowY: 'auto' }}>
      <Group gap={10}>
        <IconFlask size={26} />
        <Title order={2} fw={600}>Análisis</Title>
      </Group>

      <Tabs value={pestana} onChange={setPestana} keepMounted={false}>
        <Tabs.List>
          <Tabs.Tab value="catalogo">Catálogo</Tabs.Tab>
          <Tabs.Tab value="paquetes">Paquetes</Tabs.Tab>
          <Tabs.Tab value="categorias">Matriz</Tabs.Tab>
          <Tabs.Tab value="metodos">Métodos</Tabs.Tab>
        </Tabs.List>

        <Tabs.Panel value="catalogo" pt="lg"><CatalogoAnalisisTab /></Tabs.Panel>
        <Tabs.Panel value="paquetes" pt="lg"><PaquetesTab /></Tabs.Panel>
        <Tabs.Panel value="categorias" pt="lg"><GruposTab /></Tabs.Panel>
        <Tabs.Panel value="metodos" pt="lg"><MetodosTab /></Tabs.Panel>
      </Tabs>
    </Stack>
  )
}

function CatalogoAnalisisTab() {
  const [analisis, setAnalisis] = useState<AnalisisItem[]>([])
  const [grupos, setGrupos] = useState<GrupoOpcion[]>([])
  const [metodos, setMetodos] = useState<MetodoOpcion[]>([])
  const [cargando, setCargando] = useState(true)
  const [busqueda, setBusqueda] = useState('')
  const [filtroArea, setFiltroArea] = useState<FiltroArea>('todas')
  const [filtroEstado, setFiltroEstado] = useState<FiltroEstado>('todos')

  const [modal, setModal] = useState<{ tipo: 'crear' | 'editar'; item?: AnalisisItem } | null>(null)
  const [confirmEliminar, setConfirmEliminar] = useState<AnalisisItem | null>(null)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')
  const [errorCarga, setErrorCarga] = useState('')

  const [form, setForm] = useState({
    idGrupo: 0,
    nuevoGrupo: '',
    codigo: '',
    nombre: '',
    area: 'MIC',
    precioUsd: '' as number | '',
    unidad: '',
    rangoMin: '' as number | '',
    rangoMax: '' as number | '',
    valorEsperado: '',
    idMetodo: 0,
    tercerizado: false,
    limiteDeteccion: '',
    referenciaNormativa: '',
    criterioAceptacion: '',
  })
  const [tipoReferencia, setTipoReferencia] = useState<'ninguno' | 'rango' | 'esperado'>('ninguno')

  const cargar = useCallback(async () => {
    setCargando(true)
    setErrorCarga('')
    try {
      const [resA, resG, resM] = await Promise.all([
        apiFetch('/api/analisis/todos'),
        apiFetch('/api/analisis/grupos'),
        apiFetch('/api/analisis/metodos'),
      ])
      if (!resA.ok || !resG.ok || !resM.ok) {
        setAnalisis([])
        setGrupos([])
        setMetodos([])
        setErrorCarga(`No se pudo cargar el catálogo (error ${resA.ok ? (resG.ok ? resM.status : resG.status) : resA.status}).`)
        return
      }
      setAnalisis(await resA.json())
      setGrupos(await resG.json())
      setMetodos(await resM.json())
    } catch {
      setAnalisis([])
      setGrupos([])
      setMetodos([])
      setErrorCarga('No se pudo conectar con el servidor.')
    } finally {
      setCargando(false)
    }
  }, [])

  useEffect(() => { cargar() }, [cargar])

  const listaFiltrada = useMemo(() => {
    const texto = busqueda.trim().toLowerCase()
    return analisis.filter(a => {
      if (filtroArea !== 'todas' && a.area !== filtroArea) return false
      if (filtroEstado === 'activos' && !a.activo) return false
      if (filtroEstado === 'inactivos' && a.activo) return false
      if (texto && !`${a.codigo} ${a.nombre} ${a.grupo.codigoAgrupador}`.toLowerCase().includes(texto)) return false
      return true
    })
  }, [analisis, busqueda, filtroArea, filtroEstado])

  function abrirCrear() {
    setForm({ idGrupo: 0, nuevoGrupo: '', codigo: '', nombre: '', area: 'MIC', precioUsd: '', unidad: '', rangoMin: '', rangoMax: '', valorEsperado: '', idMetodo: 0, tercerizado: false, limiteDeteccion: '', referenciaNormativa: '', criterioAceptacion: '' })
    setTipoReferencia('ninguno')
    setError('')
    setModal({ tipo: 'crear' })
  }

  function abrirEditar(item: AnalisisItem) {
    setForm({
      idGrupo: item.grupo.idGrupo,
      nuevoGrupo: '',
      codigo: item.codigo,
      nombre: item.nombre,
      area: item.area,
      precioUsd: item.precioUsd,
      unidad: item.unidad ?? '',
      rangoMin: item.rangoMin ?? '',
      rangoMax: item.rangoMax ?? '',
      valorEsperado: item.valorEsperado ?? '',
      idMetodo: item.metodo?.idMetodo ?? 0,
      tercerizado: item.tercerizado,
      limiteDeteccion: item.limiteDeteccion ?? '',
      referenciaNormativa: item.referenciaNormativa ?? '',
      criterioAceptacion: item.criterioAceptacion ?? '',
    })
    setTipoReferencia(item.valorEsperado ? 'esperado' : (item.rangoMin != null || item.rangoMax != null) ? 'rango' : 'ninguno')
    setError('')
    setModal({ tipo: 'editar', item })
  }

  async function guardar() {
    setError('')
    if (!form.codigo.trim() || !form.nombre.trim() || form.precioUsd === '') {
      setError('Completá todos los campos obligatorios.')
      return
    }
    if (form.idGrupo === 0 && !form.nuevoGrupo.trim()) {
      setError('Seleccioná una matriz o escribí el nombre de la nueva.')
      return
    }
    setGuardando(true)
    try {
      const body = {
        idGrupo: form.idGrupo,
        nuevoGrupo: form.nuevoGrupo || null,
        codigo: form.codigo,
        nombre: form.nombre,
        area: form.area,
        precioUsd: Number(form.precioUsd),
        unidad: form.unidad.trim() || null,
        rangoMin: tipoReferencia === 'rango' && form.rangoMin !== '' ? Number(form.rangoMin) : null,
        rangoMax: tipoReferencia === 'rango' && form.rangoMax !== '' ? Number(form.rangoMax) : null,
        valorEsperado: tipoReferencia === 'esperado' ? form.valorEsperado.trim() || null : null,
        idMetodo: form.idMetodo || null,
        tercerizado: form.tercerizado,
        limiteDeteccion: form.limiteDeteccion.trim() || null,
        referenciaNormativa: form.referenciaNormativa.trim() || null,
        criterioAceptacion: form.criterioAceptacion.trim() || null,
      }
      const isEditar = modal?.tipo === 'editar'
      const res = await apiFetch(
        isEditar ? `/api/analisis/${modal!.item!.idAnalisis}` : '/api/analisis',
        { method: isEditar ? 'PUT' : 'POST', body: JSON.stringify(body) }
      )
      if (!res.ok) {
        const data = await res.json()
        setError(data.error ?? 'Error al guardar.')
        return
      }
      setModal(null)
      await cargar()
    } finally {
      setGuardando(false)
    }
  }

  async function toggleActivo(item: AnalisisItem) {
    await apiFetch(`/api/analisis/${item.idAnalisis}/activo`, { method: 'PATCH' })
    await cargar()
  }

  async function eliminar(item: AnalisisItem) {
    const res = await apiFetch(`/api/analisis/${item.idAnalisis}`, { method: 'DELETE' })
    if (!res.ok) {
      const data = await res.json()
      alert(data.error ?? 'No se pudo eliminar.')
      return
    }
    setConfirmEliminar(null)
    await cargar()
  }

  const gruposFiltrados = grupos.filter(g => g.area === form.area)
  const metodosFiltrados = metodos.filter(m => m.area === form.area || m.area === 'AMBAS')
  const totalActivos = analisis.filter(a => a.activo).length

  return (
    <Stack gap="md">
      <Group justify="space-between" align="flex-start">
        <div>
          <Title order={3} fw={600}>Catálogo de análisis</Title>
          <Text c="dimmed" size="sm">{cargando ? 'Cargando…' : `${totalActivos} activos de ${analisis.length} en total`}</Text>
        </div>
        <Button leftSection={<IconPlus size={16} />} onClick={abrirCrear}>Nuevo análisis</Button>
      </Group>

      <Group>
        <Chip.Group value={filtroArea} onChange={v => setFiltroArea((v as FiltroArea) || 'todas')}>
          <Group gap={6}>
            <Chip value="todas" variant="filled">Todas las áreas</Chip>
            <Chip value="MIC" variant="filled" color="blue">MIC</Chip>
            <Chip value="FQ" variant="filled" color="violet">FQ</Chip>
          </Group>
        </Chip.Group>
        <TextInput
          style={{ flex: 1 }}
          leftSection={<IconSearch size={16} />}
          placeholder="Buscar por código, nombre o matriz..."
          value={busqueda}
          onChange={e => setBusqueda(e.currentTarget.value)}
        />
        <Select
          w={180}
          data={[
            { value: 'todos', label: 'Todos los estados' },
            { value: 'activos', label: 'Solo activos' },
            { value: 'inactivos', label: 'Solo inactivos' },
          ]}
          value={filtroEstado}
          onChange={v => setFiltroEstado((v as FiltroEstado) || 'todos')}
          allowDeselect={false}
        />
      </Group>

      {errorCarga && <Alert color="red" variant="light">{errorCarga}</Alert>}

      {cargando ? (
        <Text c="dimmed">Cargando...</Text>
      ) : listaFiltrada.length === 0 ? (
        <Text c="dimmed">
          {busqueda || filtroArea !== 'todas' || filtroEstado !== 'todos' ? 'Sin resultados para ese filtro.' : 'Todavía no hay análisis cargados.'}
        </Text>
      ) : (
        <Paper withBorder radius="md" style={{ overflowX: 'auto' }}>
          <Table verticalSpacing="sm" horizontalSpacing="md" highlightOnHover styles={{ th: { fontSize: 13, fontWeight: 600 } }}>
            <Table.Thead style={{ background: 'var(--mantine-color-gray-0)' }}>
              <Table.Tr>
                <Table.Th>Código</Table.Th>
                <Table.Th>Nombre</Table.Th>
                <Table.Th>Área</Table.Th>
                <Table.Th>Matriz</Table.Th>
                <Table.Th ta="right">Precio USD</Table.Th>
                <Table.Th>Referencia</Table.Th>
                <Table.Th>Estado</Table.Th>
                <Table.Th ta="right">Acciones</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {listaFiltrada.map(a => (
                <Table.Tr key={a.idAnalisis} style={{ opacity: a.activo ? 1 : 0.55 }}>
                  <Table.Td ff="monospace" fz="sm">{a.codigo}</Table.Td>
                  <Table.Td title={a.metodo?.nombre ?? undefined}>
                    <Text size="sm" fw={500} span>{a.nombre}</Text>
                    {a.tercerizado && <Badge ml={6} size="xs" color="orange" variant="light">Tercerizado</Badge>}
                  </Table.Td>
                  <Table.Td><Badge size="sm" color={COLOR_AREA[a.area]}>{a.area}</Badge></Table.Td>
                  <Table.Td><Text size="sm" c="dimmed">{a.grupo.codigoAgrupador}</Text></Table.Td>
                  <Table.Td ta="right" ff="monospace" fz="sm">USD {Number(a.precioUsd).toFixed(2)}</Table.Td>
                  <Table.Td>
                    <Text size="xs" c="dimmed">
                      {a.valorEsperado
                        ? a.valorEsperado
                        : a.rangoMin != null || a.rangoMax != null
                          ? `${a.rangoMin ?? '—'} a ${a.rangoMax ?? '—'} ${a.unidad ?? ''}`
                          : '—'}
                    </Text>
                  </Table.Td>
                  <Table.Td>
                    <Badge
                      component="button"
                      onClick={() => toggleActivo(a)}
                      color={a.activo ? 'teal' : 'gray'}
                      variant={a.activo ? 'light' : 'outline'}
                      style={{ cursor: 'pointer' }}
                      title={a.activo ? 'Clic para desactivar' : 'Clic para activar'}
                    >
                      {a.activo ? 'Activo' : 'Inactivo'}
                    </Badge>
                  </Table.Td>
                  <Table.Td>
                    <Group gap={4} justify="flex-end" wrap="nowrap">
                      <ActionIcon variant="subtle" onClick={() => abrirEditar(a)} aria-label="Editar"><IconEdit size={16} /></ActionIcon>
                      <ActionIcon variant="subtle" color="red" onClick={() => setConfirmEliminar(a)} aria-label="Eliminar"><IconTrash size={16} /></ActionIcon>
                    </Group>
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Paper>
      )}

      {/* Modal crear / editar */}
      {modal && (
        <Modal opened onClose={() => setModal(null)} title={modal.tipo === 'crear' ? 'Nuevo análisis' : 'Editar análisis'} size="lg" centered>
          <Stack gap="md">
            <div>
              <Text size="sm" fw={500} mb={6}>Área *</Text>
              <Chip.Group value={form.area} onChange={v => setForm(f => ({ ...f, area: (v as string) || 'MIC', idGrupo: 0 }))}>
                <Group gap={6}>
                  <Chip value="MIC" color="blue">MIC</Chip>
                  <Chip value="FQ" color="violet">FQ</Chip>
                </Group>
              </Chip.Group>
            </div>

            <Select
              label="Matriz *"
              placeholder="— Nueva matriz —"
              data={gruposFiltrados.map(g => ({ value: String(g.idGrupo), label: g.codigoAgrupador }))}
              value={form.idGrupo === 0 ? null : String(form.idGrupo)}
              onChange={v => setForm(f => ({ ...f, idGrupo: v ? Number(v) : 0, nuevoGrupo: '' }))}
              clearable
            />

            {form.idGrupo === 0 && (
              <TextInput
                label="Nombre de la nueva matriz *"
                placeholder="Ej: Agua mineral"
                value={form.nuevoGrupo}
                onChange={e => { const v = e.currentTarget.value; setForm(f => ({ ...f, nuevoGrupo: v })) }}
              />
            )}

            <Group grow>
              <TextInput label="Código *" placeholder="Ej: MIC-001" value={form.codigo} onChange={e => { const v = e.currentTarget.value; setForm(f => ({ ...f, codigo: v })) }} />
              <NumberInput label="Precio USD *" min={0} decimalScale={2} placeholder="0.00" value={form.precioUsd} onChange={v => setForm(f => ({ ...f, precioUsd: v === '' ? '' : Number(v) }))} />
            </Group>

            <TextInput label="Nombre *" placeholder="Ej: Recuento total en placa" value={form.nombre} onChange={e => { const v = e.currentTarget.value; setForm(f => ({ ...f, nombre: v })) }} />

            <TextInput label="Unidad de medida" placeholder="Ej: mg/kg, UFC/g, %" value={form.unidad} onChange={e => { const v = e.currentTarget.value; setForm(f => ({ ...f, unidad: v })) }} />

            <Select
              label="Método / norma técnica"
              placeholder="Sin método asignado"
              description='Los métodos se cargan desde la pestaña "Métodos" de este catálogo.'
              data={metodosFiltrados.map(m => ({ value: String(m.idMetodo), label: m.nombre }))}
              value={form.idMetodo === 0 ? null : String(form.idMetodo)}
              onChange={v => setForm(f => ({ ...f, idMetodo: v ? Number(v) : 0 }))}
              clearable
            />

            <TextInput
              label="Límite de detección del método"
              placeholder="Ej: 1 ufc/mL"
              value={form.limiteDeteccion}
              onChange={e => { const v = e.currentTarget.value; setForm(f => ({ ...f, limiteDeteccion: v })) }}
            />

            <Textarea
              label="Referencia normativa (artículo / resolución)"
              placeholder="Ej: Artículo 982: Agua Potable seg. CAA - Resolución Conjunta SCS y SAByDR N° 22/2021"
              autosize minRows={2}
              value={form.referenciaNormativa}
              onChange={e => { const v = e.currentTarget.value; setForm(f => ({ ...f, referenciaNormativa: v })) }}
            />

            <Textarea
              label="Criterio de aceptación"
              description="Esta información se imprime tal cual en el informe de resultados, debajo de cada análisis."
              placeholder="Ej: n=1, c=0, m=500UFC/ml. En caso de superar el límite, se exige higienización y nuevo recuento."
              autosize minRows={2}
              value={form.criterioAceptacion}
              onChange={e => { const v = e.currentTarget.value; setForm(f => ({ ...f, criterioAceptacion: v })) }}
            />

            <Checkbox
              label="Es un análisis tercerizado (se manda a hacer a un laboratorio externo)"
              checked={form.tercerizado}
              onChange={e => setForm(f => ({ ...f, tercerizado: e.currentTarget.checked }))}
            />

            <div>
              <Text size="sm" fw={500} mb={6}>Valor de referencia (opcional)</Text>
              <Chip.Group value={tipoReferencia} onChange={v => setTipoReferencia((v as typeof tipoReferencia) || 'ninguno')}>
                <Group gap={6}>
                  <Chip value="ninguno">Sin referencia</Chip>
                  <Chip value="rango">Rango numérico</Chip>
                  <Chip value="esperado">Valor esperado (cualitativo)</Chip>
                </Group>
              </Chip.Group>
            </div>

            {tipoReferencia === 'rango' && (
              <Group grow>
                <NumberInput label="Mínimo" decimalScale={2} value={form.rangoMin} onChange={v => setForm(f => ({ ...f, rangoMin: v === '' ? '' : Number(v) }))} />
                <NumberInput label="Máximo" decimalScale={2} value={form.rangoMax} onChange={v => setForm(f => ({ ...f, rangoMax: v === '' ? '' : Number(v) }))} />
              </Group>
            )}

            {tipoReferencia === 'esperado' && (
              <TextInput label="Valor esperado" placeholder="Ej: Ausencia, Negativo" value={form.valorEsperado} onChange={e => { const v = e.currentTarget.value; setForm(f => ({ ...f, valorEsperado: v })) }} />
            )}

            {error && <Alert color="red" variant="light">{error}</Alert>}

            <Group justify="flex-end">
              <Button variant="default" onClick={() => setModal(null)}>Cancelar</Button>
              <Button onClick={guardar} loading={guardando}>{modal.tipo === 'crear' ? 'Crear análisis' : 'Guardar cambios'}</Button>
            </Group>
          </Stack>
        </Modal>
      )}

      {/* Confirmar eliminación */}
      {confirmEliminar && (
        <Modal opened onClose={() => setConfirmEliminar(null)} title="Confirmar eliminación" centered size="sm">
          <Stack gap="md">
            <Text size="sm">¿Eliminar el análisis <Text span fw={700}>{confirmEliminar.codigo} — {confirmEliminar.nombre}</Text>?</Text>
            <Alert color="orange" variant="light">
              Solo se puede eliminar si no está incluido en ningún presupuesto. Si ya fue usado, desactivalo en su lugar.
            </Alert>
            <Group justify="flex-end">
              <Button variant="default" onClick={() => setConfirmEliminar(null)}>Cancelar</Button>
              <Button color="red" onClick={() => eliminar(confirmEliminar)}>Eliminar definitivamente</Button>
            </Group>
          </Stack>
        </Modal>
      )}
    </Stack>
  )
}
