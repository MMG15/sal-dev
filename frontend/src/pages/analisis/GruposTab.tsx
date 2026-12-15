import { useState, useEffect, useCallback } from 'react'
import { Alert, Badge, Button, Group, Modal, Paper, Select, Stack, Table, Text, TextInput, Title } from '@mantine/core'
import { IconEdit, IconPlus } from '@tabler/icons-react'
import { apiFetch } from '../../lib/api'

interface Grupo {
  idGrupo: number
  codigoAgrupador: string
  descripcion: string | null
  area: string
  tipoMuestra: string | null
  norma: string | null
  cantidadMuestra: string | null
}

const COLOR_AREA: Record<string, string> = { MIC: 'blue', FQ: 'violet' }

export default function GruposTab() {
  const [grupos, setGrupos] = useState<Grupo[]>([])
  const [cargando, setCargando] = useState(true)
  const [errorCarga, setErrorCarga] = useState('')

  const [editando, setEditando] = useState<Grupo | null>(null)
  const [form, setForm] = useState({ tipoMuestra: '', norma: '', cantidadMuestra: '' })
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')

  const [creando, setCreando] = useState(false)
  const [formNueva, setFormNueva] = useState({ codigoAgrupador: '', area: 'MIC', tipoMuestra: '', norma: '', cantidadMuestra: '' })
  const [guardandoNueva, setGuardandoNueva] = useState(false)
  const [errorNueva, setErrorNueva] = useState('')

  const cargar = useCallback(async () => {
    setCargando(true)
    setErrorCarga('')
    try {
      const res = await apiFetch('/api/analisis/grupos')
      if (!res.ok) {
        setGrupos([])
        setErrorCarga(`No se pudieron cargar las matrices (error ${res.status}).`)
        return
      }
      setGrupos(await res.json())
    } catch {
      setGrupos([])
      setErrorCarga('No se pudo conectar con el servidor.')
    } finally {
      setCargando(false)
    }
  }, [])

  useEffect(() => { cargar() }, [cargar])

  function abrirEditar(g: Grupo) {
    setForm({ tipoMuestra: g.tipoMuestra ?? '', norma: g.norma ?? '', cantidadMuestra: g.cantidadMuestra ?? '' })
    setError('')
    setEditando(g)
  }

  function abrirNueva() {
    setFormNueva({ codigoAgrupador: '', area: 'MIC', tipoMuestra: '', norma: '', cantidadMuestra: '' })
    setErrorNueva('')
    setCreando(true)
  }

  async function guardarNueva() {
    if (!formNueva.codigoAgrupador.trim()) { setErrorNueva('El nombre de la matriz es obligatorio.'); return }
    setErrorNueva('')
    setGuardandoNueva(true)
    try {
      const res = await apiFetch('/api/analisis/grupos', {
        method: 'POST',
        body: JSON.stringify({
          codigoAgrupador: formNueva.codigoAgrupador.trim(),
          area: formNueva.area,
          tipoMuestra: formNueva.tipoMuestra.trim() || null,
          norma: formNueva.norma.trim() || null,
          cantidadMuestra: formNueva.cantidadMuestra.trim() || null,
        }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setErrorNueva(data.error ?? 'Error al crear la matriz.')
        return
      }
      setCreando(false)
      await cargar()
    } finally {
      setGuardandoNueva(false)
    }
  }

  async function guardar() {
    if (!editando) return
    setError('')
    setGuardando(true)
    try {
      const res = await apiFetch(`/api/analisis/grupos/${editando.idGrupo}`, {
        method: 'PUT',
        body: JSON.stringify({
          tipoMuestra: form.tipoMuestra.trim() || null,
          norma: form.norma.trim() || null,
          cantidadMuestra: form.cantidadMuestra.trim() || null,
        }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setError(data.error ?? 'Error al guardar.')
        return
      }
      setEditando(null)
      await cargar()
    } finally {
      setGuardando(false)
    }
  }

  return (
    <Stack gap="md">
      <Group justify="space-between" align="flex-start">
        <div>
          <Title order={3} fw={600}>Matrices de análisis</Title>
          <Text c="dimmed" size="sm">Agrupan análisis relacionados (ej. "Microbiológicos de agua"). Acá se completa qué norma rigen, el tipo de muestra y la cantidad requerida.</Text>
        </div>
        <Button leftSection={<IconPlus size={16} />} onClick={abrirNueva}>Nueva matriz</Button>
      </Group>

      {errorCarga && <Alert color="red" variant="light">{errorCarga}</Alert>}

      {cargando ? (
        <Text c="dimmed">Cargando…</Text>
      ) : grupos.length === 0 ? (
        <Text c="dimmed">Todavía no hay matrices cargadas.</Text>
      ) : (
        <Paper withBorder radius="md" style={{ overflowX: 'auto' }}>
          <Table verticalSpacing="sm" horizontalSpacing="md" highlightOnHover styles={{ th: { fontSize: 13, fontWeight: 600 } }}>
            <Table.Thead style={{ background: 'var(--mantine-color-gray-0)' }}>
              <Table.Tr>
                <Table.Th>Matriz</Table.Th>
                <Table.Th>Área</Table.Th>
                <Table.Th>Tipo de muestra</Table.Th>
                <Table.Th>Norma</Table.Th>
                <Table.Th>Cantidad de muestra</Table.Th>
                <Table.Th ta="right">Acciones</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {grupos.map(g => (
                <Table.Tr key={g.idGrupo}>
                  <Table.Td fw={500}>{g.codigoAgrupador}</Table.Td>
                  <Table.Td><Badge size="sm" color={COLOR_AREA[g.area]}>{g.area}</Badge></Table.Td>
                  <Table.Td><Text size="sm" c={g.tipoMuestra ? undefined : 'dimmed'}>{g.tipoMuestra ?? '—'}</Text></Table.Td>
                  <Table.Td><Text size="sm" c={g.norma ? undefined : 'dimmed'}>{g.norma ?? '—'}</Text></Table.Td>
                  <Table.Td><Text size="sm" c={g.cantidadMuestra ? undefined : 'dimmed'}>{g.cantidadMuestra ?? '—'}</Text></Table.Td>
                  <Table.Td ta="right">
                    <Button size="xs" variant="subtle" leftSection={<IconEdit size={14} />} onClick={() => abrirEditar(g)}>Editar</Button>
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Paper>
      )}

      {creando && (
        <Modal opened onClose={() => setCreando(false)} title="Nueva matriz" centered size="md">
          <Stack gap="md">
            <TextInput
              label="Matriz *"
              placeholder="Ej: Composición proximal"
              value={formNueva.codigoAgrupador}
              onChange={e => { const v = e.currentTarget.value; setFormNueva(f => ({ ...f, codigoAgrupador: v })) }}
            />
            <Select
              label="Área *"
              data={[{ value: 'MIC', label: 'MIC' }, { value: 'FQ', label: 'FQ' }]}
              value={formNueva.area}
              onChange={v => setFormNueva(f => ({ ...f, area: v ?? 'MIC' }))}
              allowDeselect={false}
            />
            <TextInput
              label="Tipo de muestra"
              placeholder="Ej: Agua, Alimentos, Ambiente"
              value={formNueva.tipoMuestra}
              onChange={e => { const v = e.currentTarget.value; setFormNueva(f => ({ ...f, tipoMuestra: v })) }}
            />
            <TextInput
              label="Norma / referencia"
              placeholder="Ej: C.A.A. art. N° 982"
              value={formNueva.norma}
              onChange={e => { const v = e.currentTarget.value; setFormNueva(f => ({ ...f, norma: v })) }}
            />
            <TextInput
              label="Cantidad de muestra requerida"
              placeholder="Ej: 400mL en envase estéril"
              value={formNueva.cantidadMuestra}
              onChange={e => { const v = e.currentTarget.value; setFormNueva(f => ({ ...f, cantidadMuestra: v })) }}
            />
            {errorNueva && <Alert color="red" variant="light">{errorNueva}</Alert>}
            <Group justify="flex-end">
              <Button variant="default" onClick={() => setCreando(false)}>Cancelar</Button>
              <Button onClick={guardarNueva} loading={guardandoNueva}>Crear matriz</Button>
            </Group>
          </Stack>
        </Modal>
      )}

      {editando && (
        <Modal opened onClose={() => setEditando(null)} title={`Editar matriz — ${editando.codigoAgrupador}`} centered size="md">
          <Stack gap="md">
            <TextInput
              label="Tipo de muestra"
              placeholder="Ej: Agua, Alimentos, Ambiente"
              value={form.tipoMuestra}
              onChange={e => { const v = e.currentTarget.value; setForm(f => ({ ...f, tipoMuestra: v })) }}
            />
            <TextInput
              label="Norma / referencia"
              placeholder="Ej: C.A.A. art. N° 982"
              value={form.norma}
              onChange={e => { const v = e.currentTarget.value; setForm(f => ({ ...f, norma: v })) }}
            />
            <TextInput
              label="Cantidad de muestra requerida"
              placeholder="Ej: 400mL en envase estéril"
              value={form.cantidadMuestra}
              onChange={e => { const v = e.currentTarget.value; setForm(f => ({ ...f, cantidadMuestra: v })) }}
            />
            {error && <Alert color="red" variant="light">{error}</Alert>}
            <Group justify="flex-end">
              <Button variant="default" onClick={() => setEditando(null)}>Cancelar</Button>
              <Button onClick={guardar} loading={guardando}>Guardar cambios</Button>
            </Group>
          </Stack>
        </Modal>
      )}
    </Stack>
  )
}
