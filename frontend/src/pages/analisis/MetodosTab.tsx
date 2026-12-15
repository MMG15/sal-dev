import { useState, useEffect, useCallback } from 'react'
import { ActionIcon, Alert, Badge, Button, Chip, Group, Modal, Paper, Stack, Table, Text, TextInput, Textarea, Title } from '@mantine/core'
import { IconEdit, IconPlus, IconTrash } from '@tabler/icons-react'
import { apiFetch } from '../../lib/api'

interface Metodo {
  idMetodo: number
  nombre: string
  descripcion: string | null
  area: string
  activo: boolean
}

type FiltroArea = 'todas' | 'MIC' | 'FQ' | 'AMBAS'

const AREA_LABEL: Record<string, string> = { MIC: 'MIC', FQ: 'FQ', AMBAS: 'Ambas' }
const COLOR_AREA: Record<string, string> = { MIC: 'blue', FQ: 'violet', AMBAS: 'grape' }

export default function MetodosTab() {
  const [metodos, setMetodos] = useState<Metodo[]>([])
  const [cargando, setCargando] = useState(true)
  const [errorCarga, setErrorCarga] = useState('')
  const [filtroArea, setFiltroArea] = useState<FiltroArea>('todas')

  const [modal, setModal] = useState<{ tipo: 'crear' | 'editar'; item?: Metodo } | null>(null)
  const [confirmEliminar, setConfirmEliminar] = useState<Metodo | null>(null)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')

  const [form, setForm] = useState({ nombre: '', descripcion: '', area: 'MIC' })

  const cargar = useCallback(async () => {
    setCargando(true)
    setErrorCarga('')
    try {
      const res = await apiFetch('/api/analisis/metodos/todos')
      if (!res.ok) {
        setMetodos([])
        setErrorCarga(`No se pudieron cargar los métodos (error ${res.status}).`)
        return
      }
      setMetodos(await res.json())
    } catch {
      setMetodos([])
      setErrorCarga('No se pudo conectar con el servidor.')
    } finally {
      setCargando(false)
    }
  }, [])

  useEffect(() => { cargar() }, [cargar])

  const listaFiltrada = filtroArea === 'todas' ? metodos : metodos.filter(m => m.area === filtroArea)

  function abrirCrear() {
    setForm({ nombre: '', descripcion: '', area: 'MIC' })
    setError('')
    setModal({ tipo: 'crear' })
  }

  function abrirEditar(m: Metodo) {
    setForm({ nombre: m.nombre, descripcion: m.descripcion ?? '', area: m.area })
    setError('')
    setModal({ tipo: 'editar', item: m })
  }

  async function guardar() {
    setError('')
    if (!form.nombre.trim()) {
      setError('El nombre del método es obligatorio.')
      return
    }
    setGuardando(true)
    try {
      const body = {
        nombre: form.nombre.trim(),
        descripcion: form.descripcion.trim() || null,
        area: form.area,
      }
      const isEditar = modal?.tipo === 'editar'
      const res = await apiFetch(
        isEditar ? `/api/analisis/metodos/${modal!.item!.idMetodo}` : '/api/analisis/metodos',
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

  async function toggleActivo(m: Metodo) {
    await apiFetch(`/api/analisis/metodos/${m.idMetodo}/activo`, { method: 'PATCH' })
    await cargar()
  }

  async function eliminar(m: Metodo) {
    const res = await apiFetch(`/api/analisis/metodos/${m.idMetodo}`, { method: 'DELETE' })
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
          <Title order={3} fw={600}>Métodos</Title>
          <Text c="dimmed" size="sm">Norma, equipo y condiciones con las que se hace un análisis — se cargan una vez y se referencian desde el catálogo y desde los presupuestos.</Text>
        </div>
        <Button leftSection={<IconPlus size={16} />} onClick={abrirCrear}>Nuevo método</Button>
      </Group>

      <Chip.Group value={filtroArea} onChange={v => setFiltroArea((v as FiltroArea) || 'todas')}>
        <Group gap={6}>
          <Chip value="todas" variant="filled">Todas las áreas</Chip>
          <Chip value="MIC" variant="filled" color="blue">MIC</Chip>
          <Chip value="FQ" variant="filled" color="violet">FQ</Chip>
          <Chip value="AMBAS" variant="filled" color="grape">Ambas</Chip>
        </Group>
      </Chip.Group>

      {errorCarga && <Alert color="red" variant="light">{errorCarga}</Alert>}

      {cargando ? (
        <Text c="dimmed">Cargando…</Text>
      ) : listaFiltrada.length === 0 ? (
        <Text c="dimmed">Todavía no hay métodos cargados.</Text>
      ) : (
        <Paper withBorder radius="md" style={{ overflowX: 'auto' }}>
          <Table verticalSpacing="sm" horizontalSpacing="md" highlightOnHover styles={{ th: { fontSize: 13, fontWeight: 600 } }}>
            <Table.Thead style={{ background: 'var(--mantine-color-gray-0)' }}>
              <Table.Tr>
                <Table.Th>Nombre</Table.Th>
                <Table.Th>Área</Table.Th>
                <Table.Th>Descripción</Table.Th>
                <Table.Th>Estado</Table.Th>
                <Table.Th ta="right">Acciones</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {listaFiltrada.map(m => (
                <Table.Tr key={m.idMetodo} style={{ opacity: m.activo ? 1 : 0.55 }}>
                  <Table.Td fw={500} fz="sm">{m.nombre}</Table.Td>
                  <Table.Td><Badge size="sm" color={COLOR_AREA[m.area]}>{AREA_LABEL[m.area] ?? m.area}</Badge></Table.Td>
                  <Table.Td><Text size="sm" c={m.descripcion ? undefined : 'dimmed'} lineClamp={2}>{m.descripcion ?? '—'}</Text></Table.Td>
                  <Table.Td>
                    <Badge
                      component="button"
                      onClick={() => toggleActivo(m)}
                      color={m.activo ? 'teal' : 'gray'}
                      variant={m.activo ? 'light' : 'outline'}
                      style={{ cursor: 'pointer' }}
                      title={m.activo ? 'Clic para desactivar' : 'Clic para activar'}
                    >
                      {m.activo ? 'Activo' : 'Inactivo'}
                    </Badge>
                  </Table.Td>
                  <Table.Td>
                    <Group gap={4} justify="flex-end" wrap="nowrap">
                      <ActionIcon variant="subtle" onClick={() => abrirEditar(m)} aria-label="Editar"><IconEdit size={16} /></ActionIcon>
                      <ActionIcon variant="subtle" color="red" onClick={() => setConfirmEliminar(m)} aria-label="Eliminar"><IconTrash size={16} /></ActionIcon>
                    </Group>
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Paper>
      )}

      {modal && (
        <Modal opened onClose={() => setModal(null)} title={modal.tipo === 'crear' ? 'Nuevo método' : 'Editar método'} centered size="md">
          <Stack gap="md">
            <TextInput
              label="Nombre *"
              placeholder="Ej: Método APHA 9215B"
              value={form.nombre}
              onChange={e => { const v = e.currentTarget.value; setForm(f => ({ ...f, nombre: v })) }}
            />

            <div>
              <Text size="sm" fw={500} mb={6}>Área *</Text>
              <Chip.Group value={form.area} onChange={v => setForm(f => ({ ...f, area: (v as string) || 'MIC' }))}>
                <Group gap={6}>
                  <Chip value="MIC" color="blue">MIC</Chip>
                  <Chip value="FQ" color="violet">FQ</Chip>
                  <Chip value="AMBAS" color="grape">Ambas</Chip>
                </Group>
              </Chip.Group>
            </div>

            <Textarea
              label="Descripción (norma, equipo, sensibilidad, condiciones)"
              placeholder="Ej: Norma + equipo + sensibilidad + rango + condiciones especiales"
              autosize minRows={4}
              value={form.descripcion}
              onChange={e => { const v = e.currentTarget.value; setForm(f => ({ ...f, descripcion: v })) }}
            />

            {error && <Alert color="red" variant="light">{error}</Alert>}

            <Group justify="flex-end">
              <Button variant="default" onClick={() => setModal(null)}>Cancelar</Button>
              <Button onClick={guardar} loading={guardando}>{modal.tipo === 'crear' ? 'Crear método' : 'Guardar cambios'}</Button>
            </Group>
          </Stack>
        </Modal>
      )}

      {confirmEliminar && (
        <Modal opened onClose={() => setConfirmEliminar(null)} title="Confirmar eliminación" centered size="sm">
          <Stack gap="md">
            <Text size="sm">¿Eliminar el método <Text span fw={700}>{confirmEliminar.nombre}</Text>?</Text>
            <Alert color="orange" variant="light">
              Solo se puede eliminar si no está en uso en ningún análisis o presupuesto. Si ya fue usado, desactivalo en su lugar.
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
