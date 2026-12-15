import { useState, useEffect, useCallback, useMemo, memo } from 'react'
import {
  ActionIcon, Alert, Badge, Button, Checkbox, Chip, Group, Modal, NumberInput,
  Paper, ScrollArea, Stack, Table, Text, TextInput, Title,
} from '@mantine/core'
import { IconEdit, IconPlus, IconTrash } from '@tabler/icons-react'
import { apiFetch } from '../../lib/api'

interface ItemAnalisis {
  idAnalisis: number
  codigo: string
  nombre: string
  area: string
  precioUsd: number
}

interface Paquete {
  idPaquete: number
  codigo: string | null
  nombre: string
  area: string
  tipoMuestra: string | null
  norma: string | null
  cantidadMuestra: string | null
  precioUsd: number
  activo: boolean
  analisis: ItemAnalisis[]
}

interface AnalisisCatalogo {
  idAnalisis: number
  codigo: string
  nombre: string
  area: string
  precioUsd: number
  activo: boolean
}

type FiltroArea = 'todas' | 'MIC' | 'FQ'

const COLOR_AREA: Record<string, string> = { MIC: 'blue', FQ: 'violet' }

// Aislado en su propio componente memoizado: sin esto, cada tecla escrita en cualquier campo
// del formulario (nombre, norma, etc.) volvía a renderizar esta lista entera (hasta ~40
// análisis con labels compuestas) en cada pulsación, aunque ninguno de sus datos hubiera
// cambiado en absoluto.
const ListaAnalisisPaquete = memo(function ListaAnalisisPaquete({
  catalogoDelArea, idsSeleccionados, area, onToggle,
}: {
  catalogoDelArea: AnalisisCatalogo[]
  idsSeleccionados: number[]
  area: string
  onToggle: (id: number) => void
}) {
  if (catalogoDelArea.length === 0) {
    return <Text size="sm" c="dimmed">No hay análisis activos cargados en el área {area}.</Text>
  }
  return (
    <Paper withBorder radius="md" p="sm">
      <ScrollArea.Autosize mah={240}>
        <Stack gap={4}>
          {catalogoDelArea.map(a => (
            <Checkbox
              key={a.idAnalisis}
              checked={idsSeleccionados.includes(a.idAnalisis)}
              onChange={() => onToggle(a.idAnalisis)}
              label={<Text size="sm"><Text span ff="monospace" c="dimmed" size="xs" mr={6}>{a.codigo}</Text>{a.nombre} <Text span c="dimmed" size="xs">(USD {a.precioUsd.toFixed(2)})</Text></Text>}
            />
          ))}
        </Stack>
      </ScrollArea.Autosize>
    </Paper>
  )
})

export default function PaquetesTab() {
  const [paquetes, setPaquetes] = useState<Paquete[]>([])
  const [catalogo, setCatalogo] = useState<AnalisisCatalogo[]>([])
  const [cargando, setCargando] = useState(true)
  const [errorCarga, setErrorCarga] = useState('')
  const [filtroArea, setFiltroArea] = useState<FiltroArea>('todas')

  const [modal, setModal] = useState<{ tipo: 'crear' | 'editar'; item?: Paquete } | null>(null)
  const [confirmEliminar, setConfirmEliminar] = useState<Paquete | null>(null)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')

  const [form, setForm] = useState({
    codigoNumero: '' as number | '',
    nombre: '', area: 'MIC', tipoMuestra: '', norma: '', cantidadMuestra: '', precioUsd: '' as number | '',
  })
  const [idsSeleccionados, setIdsSeleccionados] = useState<number[]>([])

  const cargar = useCallback(async () => {
    setCargando(true)
    setErrorCarga('')
    try {
      const [resP, resA] = await Promise.all([
        apiFetch('/api/analisis/paquetes/todos'),
        apiFetch('/api/analisis/todos'),
      ])
      if (!resP.ok || !resA.ok) {
        setPaquetes([])
        setCatalogo([])
        setErrorCarga(`No se pudieron cargar los paquetes (error ${resP.ok ? resA.status : resP.status}).`)
        return
      }
      setPaquetes(await resP.json())
      setCatalogo(await resA.json())
    } catch {
      setPaquetes([])
      setCatalogo([])
      setErrorCarga('No se pudo conectar con el servidor.')
    } finally {
      setCargando(false)
    }
  }, [])

  useEffect(() => { cargar() }, [cargar])

  const listaFiltrada = filtroArea === 'todas' ? paquetes : paquetes.filter(p => p.area === filtroArea)
  const catalogoDelArea = useMemo(
    () => catalogo.filter(a => a.activo && a.area === form.area),
    [catalogo, form.area]
  )

  function abrirCrear() {
    setForm({ codigoNumero: '', nombre: '', area: 'MIC', tipoMuestra: '', norma: '', cantidadMuestra: '', precioUsd: '' })
    setIdsSeleccionados([])
    setError('')
    setModal({ tipo: 'crear' })
  }

  function abrirEditar(p: Paquete) {
    const numeroExistente = p.codigo ? Number(p.codigo.replace('*', '')) : ''
    setForm({
      codigoNumero: Number.isNaN(numeroExistente) ? '' : numeroExistente,
      nombre: p.nombre,
      area: p.area,
      tipoMuestra: p.tipoMuestra ?? '',
      norma: p.norma ?? '',
      cantidadMuestra: p.cantidadMuestra ?? '',
      precioUsd: p.precioUsd,
    })
    setIdsSeleccionados(p.analisis.map(a => a.idAnalisis))
    setError('')
    setModal({ tipo: 'editar', item: p })
  }

  const toggleSeleccion = useCallback((id: number) => {
    setIdsSeleccionados(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])
  }, [])

  async function guardar() {
    setError('')
    if (!form.nombre.trim() || form.precioUsd === '') {
      setError('Completá nombre y precio.')
      return
    }
    if (idsSeleccionados.length === 0) {
      setError('Seleccioná al menos un análisis para incluir en el paquete.')
      return
    }
    setGuardando(true)
    try {
      const body = {
        codigo: form.codigoNumero === '' ? null : `*${form.codigoNumero}`,
        nombre: form.nombre.trim(),
        area: form.area,
        tipoMuestra: form.tipoMuestra.trim() || null,
        norma: form.norma.trim() || null,
        cantidadMuestra: form.cantidadMuestra.trim() || null,
        precioUsd: Number(form.precioUsd),
        idsAnalisis: idsSeleccionados,
      }
      const isEditar = modal?.tipo === 'editar'
      const res = await apiFetch(
        isEditar ? `/api/analisis/paquetes/${modal!.item!.idPaquete}` : '/api/analisis/paquetes',
        { method: isEditar ? 'PUT' : 'POST', body: JSON.stringify(body) }
      )
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setError(data.error ?? 'Error al guardar.')
        return
      }
      setModal(null)
      await cargar()
    } finally {
      setGuardando(false)
    }
  }

  async function toggleActivo(p: Paquete) {
    await apiFetch(`/api/analisis/paquetes/${p.idPaquete}/activo`, { method: 'PATCH' })
    await cargar()
  }

  async function eliminar(p: Paquete) {
    const res = await apiFetch(`/api/analisis/paquetes/${p.idPaquete}`, { method: 'DELETE' })
    if (!res.ok) {
      const data = await res.json().catch(() => ({}))
      alert(data.error ?? 'No se pudo eliminar.')
      return
    }
    setConfirmEliminar(null)
    await cargar()
  }

  return (
    <Stack gap="md">
      <Group justify="space-between" align="flex-start">
        <div>
          <Title order={3} fw={600}>Paquetes</Title>
          <Text c="dimmed" size="sm">Combos de análisis vendidos como unidad, con precio propio bonificado — se reutilizan en cualquier presupuesto.</Text>
        </div>
        <Button leftSection={<IconPlus size={16} />} onClick={abrirCrear}>Nuevo paquete</Button>
      </Group>

      <Chip.Group value={filtroArea} onChange={v => setFiltroArea((v as FiltroArea) || 'todas')}>
        <Group gap={6}>
          <Chip value="todas" variant="filled">Todas las áreas</Chip>
          <Chip value="MIC" variant="filled" color="blue">MIC</Chip>
          <Chip value="FQ" variant="filled" color="violet">FQ</Chip>
        </Group>
      </Chip.Group>

      {errorCarga && <Alert color="red" variant="light">{errorCarga}</Alert>}

      {cargando ? (
        <Text c="dimmed">Cargando…</Text>
      ) : listaFiltrada.length === 0 ? (
        <Text c="dimmed">Todavía no hay paquetes cargados.</Text>
      ) : (
        <Paper withBorder radius="md" style={{ overflowX: 'auto' }}>
          <Table verticalSpacing="sm" horizontalSpacing="md" highlightOnHover styles={{ th: { fontSize: 13, fontWeight: 600 } }}>
            <Table.Thead style={{ background: 'var(--mantine-color-gray-0)' }}>
              <Table.Tr>
                <Table.Th>Código</Table.Th>
                <Table.Th>Nombre</Table.Th>
                <Table.Th>Área</Table.Th>
                <Table.Th>Tipo de muestra</Table.Th>
                <Table.Th>Análisis incluidos</Table.Th>
                <Table.Th ta="right">Precio USD</Table.Th>
                <Table.Th>Estado</Table.Th>
                <Table.Th ta="right">Acciones</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {listaFiltrada.map(p => (
                <Table.Tr key={p.idPaquete} style={{ opacity: p.activo ? 1 : 0.55 }}>
                  <Table.Td>
                    <Text size="sm" ff="monospace" c={p.codigo ? undefined : 'dimmed'}>{p.codigo ?? '—'}</Text>
                  </Table.Td>
                  <Table.Td>
                    <Text size="sm" fw={500}>{p.nombre}</Text>
                    {p.norma && <Text size="xs" c="dimmed">{p.norma}</Text>}
                  </Table.Td>
                  <Table.Td><Badge size="sm" color={COLOR_AREA[p.area]}>{p.area}</Badge></Table.Td>
                  <Table.Td><Text size="sm" c={p.tipoMuestra ? undefined : 'dimmed'}>{p.tipoMuestra ?? '—'}</Text></Table.Td>
                  <Table.Td title={p.analisis.map(a => a.nombre).join(', ')}>
                    <Text size="sm" c="dimmed">{p.analisis.length} análisis</Text>
                  </Table.Td>
                  <Table.Td ta="right" ff="monospace" fz="sm">USD {Number(p.precioUsd).toFixed(2)}</Table.Td>
                  <Table.Td>
                    <Badge
                      component="button"
                      onClick={() => toggleActivo(p)}
                      color={p.activo ? 'teal' : 'gray'}
                      variant={p.activo ? 'light' : 'outline'}
                      style={{ cursor: 'pointer' }}
                      title={p.activo ? 'Clic para desactivar' : 'Clic para activar'}
                    >
                      {p.activo ? 'Activo' : 'Inactivo'}
                    </Badge>
                  </Table.Td>
                  <Table.Td>
                    <Group gap={4} justify="flex-end" wrap="nowrap">
                      <ActionIcon variant="subtle" onClick={() => abrirEditar(p)} aria-label="Editar"><IconEdit size={16} /></ActionIcon>
                      <ActionIcon variant="subtle" color="red" onClick={() => setConfirmEliminar(p)} aria-label="Eliminar"><IconTrash size={16} /></ActionIcon>
                    </Group>
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Paper>
      )}

      {modal && (
        <Modal opened onClose={() => setModal(null)} title={modal.tipo === 'crear' ? 'Nuevo paquete' : 'Editar paquete'} size="lg" centered>
          <Stack gap="md">
            <div>
              <Text size="sm" fw={500} mb={6}>Área *</Text>
              <Chip.Group value={form.area} onChange={v => { setForm(f => ({ ...f, area: (v as string) || 'MIC' })); setIdsSeleccionados([]) }}>
                <Group gap={6}>
                  <Chip value="MIC" color="blue">MIC</Chip>
                  <Chip value="FQ" color="violet">FQ</Chip>
                </Group>
              </Chip.Group>
            </div>

            <Group grow align="flex-start">
              <TextInput
                label="Nombre *"
                placeholder="Ej: Determinaciones microbiológicas en agua potable"
                value={form.nombre}
                onChange={e => { const v = e.currentTarget.value; setForm(f => ({ ...f, nombre: v })) }}
              />
              <NumberInput
                label="Código del paquete"
                description="Opcional. Se arma solo como * + número."
                leftSection={<Text size="sm" c="dimmed">*</Text>}
                min={1}
                placeholder="36"
                value={form.codigoNumero}
                onChange={v => setForm(f => ({ ...f, codigoNumero: v === '' ? '' : Number(v) }))}
                hideControls
              />
            </Group>

            <Group grow>
              <TextInput label="Tipo de muestra" placeholder="Ej: Agua, Alimentos" value={form.tipoMuestra} onChange={e => { const v = e.currentTarget.value; setForm(f => ({ ...f, tipoMuestra: v })) }} />
              <NumberInput label="Precio del paquete (USD) *" min={0} decimalScale={2} placeholder="0.00" value={form.precioUsd} onChange={v => setForm(f => ({ ...f, precioUsd: v === '' ? '' : Number(v) }))} />
            </Group>

            <TextInput label="Norma / referencia" placeholder="Ej: C.A.A. art. N° 982" value={form.norma} onChange={e => { const v = e.currentTarget.value; setForm(f => ({ ...f, norma: v })) }} />

            <TextInput label="Cantidad de muestra requerida" placeholder="Ej: 400mL en envase estéril" value={form.cantidadMuestra} onChange={e => { const v = e.currentTarget.value; setForm(f => ({ ...f, cantidadMuestra: v })) }} />

            <div>
              <Text size="sm" fw={500} mb={6}>Análisis incluidos * ({idsSeleccionados.length} seleccionados)</Text>
              <ListaAnalisisPaquete
                catalogoDelArea={catalogoDelArea}
                idsSeleccionados={idsSeleccionados}
                area={form.area}
                onToggle={toggleSeleccion}
              />
            </div>

            {error && <Alert color="red" variant="light">{error}</Alert>}

            <Group justify="flex-end">
              <Button variant="default" onClick={() => setModal(null)}>Cancelar</Button>
              <Button onClick={guardar} loading={guardando}>{modal.tipo === 'crear' ? 'Crear paquete' : 'Guardar cambios'}</Button>
            </Group>
          </Stack>
        </Modal>
      )}

      {confirmEliminar && (
        <Modal opened onClose={() => setConfirmEliminar(null)} title="Confirmar eliminación" centered size="sm">
          <Stack gap="md">
            <Text size="sm">¿Eliminar el paquete <Text span fw={700}>{confirmEliminar.nombre}</Text>?</Text>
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
