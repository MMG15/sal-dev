import { useEffect, useState } from 'react'
import {
  Alert, Button, Chip, Group, Modal, NumberInput, Paper, Select,
  Stack, Text, TextInput, Textarea,
} from '@mantine/core'
import { IconAlertTriangle } from '@tabler/icons-react'
import { apiFetch } from '../../lib/api'

// Tipos, constantes y modales compartidos del módulo SSE / Rótulos

export interface SseResumen {
  idSse: number
  codigo: string | null
  codigoRpo: string | null
  area: string
  estado: string
  fecha: string
  importeDolares: number
  importePesos: number
  cliente: { nombre: string; apellido: string } | null
  empresa: { razonSocial: string } | null
  rotulos: { idRotulo: number; numeroUnico: string; estado: string }[]
}

export interface SseDetalle {
  idSse: number
  codigo: string | null
  codigoRpo: string | null
  area: string
  estado: string
  fecha: string
  formaPago: string | null
  importeDolares: number
  importePesos: number
  creadoPor: { nombre: string; apellido: string }
  cliente: {
    idCliente: number; nombre: string; apellido: string
    email: string | null; telefono: string | null
    empresa: { razonSocial: string } | null
  } | null
  empresa: { idEmpresa: number; razonSocial: string; email: string | null; telefono: string | null } | null
  presupuesto: {
    idPresupuesto: number; codigoRpo: string | null
    importeDolares: number; importePesos: number
    analisis: { nombre: string; area: string }[]
  } | null
  rotulos: {
    idRotulo: number; numeroUnico: string; descripcion: string | null
    estado: string; fechaAsignacion: string
    asignadoPor: { nombre: string; apellido: string }
    muestra: {
      idMuestra: number; tipo: string | null; estado: string
      observacion: string | null; fechaRecepcion: string
      recibidoPor: { nombre: string; apellido: string }
    } | null
    auditorias: {
      idAuditoria: number; campo: string; valorAnterior: string | null; valorNuevo: string | null
      motivo: string | null; fechaCambio: string
      usuario: { nombre: string; apellido: string }
    }[]
  }[]
}

export interface PresupuestoOpcion {
  idPresupuesto: number
  codigoRpo: string | null
  importeDolares: number
  consultaCodigo: string | null
  cliente: { nombre: string; apellido: string } | null
  empresa: { razonSocial: string } | null
}

export const ESTADOS_SSE = ['activa', 'analizando', 'completada', 'cerrada', 'rechazada']
export const AREAS = ['MIC', 'FQ', 'AMBAS']
export const AREAS_SELECCIONABLES = ['MIC', 'FQ']

export const CAMPO_AUDITORIA_LABEL: Record<string, string> = {
  numero_unico: 'el número',
  descripcion: 'la descripción',
  estado: 'el estado',
}

export function ModalNuevaSse({ onCreada, onCerrar }: {
  onCreada: (id: number) => void
  onCerrar: () => void
}) {
  const [presupuestos, setPresupuestos] = useState<PresupuestoOpcion[]>([])
  const [idPresupuesto, setIdPresupuesto] = useState<number | ''>('')
  const [areasSel, setAreasSel] = useState<string[]>(['MIC'])
  const [formaPago, setFormaPago] = useState('transferencia')
  // Se guardan como texto y arrancan vacíos (no en "0") para que el usuario pueda
  // escribir libremente sin que un cero inicial quede pegado a lo que va tipeando.
  const [importeDolares, setImporteDolares] = useState('')
  const [importePesos, setImportePesos] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    apiFetch('/api/presupuestos?estado=aceptado&porPagina=100')
      .then(r => r.json())
      .then(data => setPresupuestos(data.items ?? []))
  }, [])

  function onPresupuestoChange(id: number) {
    setIdPresupuesto(id)
    const p = presupuestos.find(x => x.idPresupuesto === id)
    if (p) {
      setImporteDolares(String(p.importeDolares))
    }
  }

  function toggleArea(a: string) {
    setAreasSel(prev => {
      if (prev.includes(a)) {
        // No permitir dejar el formulario sin ninguna área seleccionada
        return prev.length > 1 ? prev.filter(x => x !== a) : prev
      }
      return [...prev, a]
    })
  }

  async function guardar() {
    setGuardando(true)
    setError('')
    try {
      const area = areasSel.length === AREAS_SELECCIONABLES.length ? 'AMBAS' : areasSel[0]
      const res = await apiFetch('/api/sses', {
        method: 'POST',
        body: JSON.stringify({
          idPresupuesto: idPresupuesto !== '' ? idPresupuesto : null,
          idCliente: null,
          area,
          formaPago,
          importeDolares: parseFloat(importeDolares) || 0,
          importePesos: parseFloat(importePesos) || 0
        })
      })
      if (!res.ok) { setError('Error al crear la SSE.'); return }
      const data = await res.json()
      onCreada(data.idSse)
    } finally {
      setGuardando(false)
    }
  }

  const presupuestoSel = presupuestos.find(p => p.idPresupuesto === idPresupuesto)

  return (
    <Modal opened onClose={onCerrar} title="Nueva SSE" centered size="md">
      <Stack gap="md">
        <Select
          label="Presupuesto vinculado (opcional)"
          placeholder="Sin presupuesto"
          searchable clearable
          data={presupuestos.map(p => ({
            value: String(p.idPresupuesto),
            label: `${p.codigoRpo} — ${p.cliente ? `${p.cliente.nombre} ${p.cliente.apellido}` : p.empresa?.razonSocial ?? '?'}`,
          }))}
          value={idPresupuesto === '' ? null : String(idPresupuesto)}
          onChange={v => v ? onPresupuestoChange(Number(v)) : setIdPresupuesto('')}
        />

        {presupuestoSel && (
          <Text size="sm" c="teal.8" fw={600}>USD {presupuestoSel.importeDolares.toFixed(2)}</Text>
        )}

        <div>
          <Text size="sm" fw={500} mb={6}>Área (podés seleccionar ambas)</Text>
          <Group gap="xs">
            {AREAS_SELECCIONABLES.map(a => (
              <Chip key={a} checked={areasSel.includes(a)} onChange={() => toggleArea(a)} color={a === 'MIC' ? 'blue' : 'violet'}>
                {a}
              </Chip>
            ))}
          </Group>
        </div>

        <Select
          label="Forma de pago"
          data={[
            { value: 'transferencia', label: 'Transferencia bancaria' },
            { value: 'efectivo', label: 'Efectivo' },
            { value: 'cheque', label: 'Cheque' },
            { value: 'cuenta_corriente', label: 'Cuenta corriente' },
          ]}
          value={formaPago}
          onChange={v => setFormaPago(v ?? 'transferencia')}
          allowDeselect={false}
        />

        <Group grow>
          <NumberInput label="Importe USD" min={0} decimalScale={2} placeholder="0.00"
            value={importeDolares === '' ? '' : Number(importeDolares)}
            onChange={v => setImporteDolares(v === '' ? '' : String(v))} />
          <NumberInput label="Importe ARS" min={0} placeholder="0"
            value={importePesos === '' ? '' : Number(importePesos)}
            onChange={v => setImportePesos(v === '' ? '' : String(v))} />
        </Group>

        {error && <Alert color="red" variant="light">{error}</Alert>}

        <Group justify="flex-end">
          <Button variant="default" onClick={onCerrar} disabled={guardando}>Cancelar</Button>
          <Button onClick={guardar} loading={guardando}>Crear SSE</Button>
        </Group>
      </Stack>
    </Modal>
  )
}

// ─── Modal: Asignar Rótulo ────────────────────────────────────────────────────

export function ModalRotulo({ idSse, onGuardado, onCerrar }: {
  idSse: number
  onGuardado: () => void
  onCerrar: () => void
}) {
  const [numeroUnico, setNumeroUnico] = useState('')
  const [descripcion, setDescripcion] = useState('')
  const [cantidad, setCantidad] = useState('1')
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')

  async function guardar() {
    setGuardando(true)
    setError('')
    try {
      const res = await apiFetch(`/api/sses/${idSse}/rotulo`, {
        method: 'POST',
        body: JSON.stringify({
          numeroUnico: numeroUnico.trim() || null,
          descripcion: descripcion || null,
          cantidad: parseInt(cantidad, 10) || 1
        })
      })
      if (!res.ok) {
        const d = await res.json().catch(() => ({}))
        setError(d.error ?? 'Error al asignar el rótulo.')
        return
      }
      onGuardado()
    } finally {
      setGuardando(false)
    }
  }

  return (
    <Modal opened onClose={onCerrar} title="Asignar rótulo interno" centered size="md">
      <Stack gap="md">
        <TextInput
          label="Número de rótulo"
          placeholder="AA-DDD-NNN (dejar vacío para auto-generar)"
          description="Si lo dejás vacío, se genera automáticamente con formato AA-DDD-NNN (año-día del año-correlativo diario)"
          value={numeroUnico}
          onChange={e => setNumeroUnico(e.currentTarget.value)}
        />

        <NumberInput
          label="Cantidad de muestras repetidas en este pedido"
          description="Si el pedido trae la misma muestra más de una vez, indicá cuántas: se generan todos los rótulos juntos, con el mismo número y una letra (-A, -B, -C...) para diferenciarlos."
          min={1} max={20}
          value={Number(cantidad) || 1}
          onChange={v => setCantidad(String(v))}
          disabled={!!numeroUnico.trim()}
        />

        <Textarea
          label="Descripción / observaciones"
          placeholder="Descripción de la muestra o notas del rótulo..."
          autosize minRows={3}
          value={descripcion}
          onChange={e => setDescripcion(e.currentTarget.value)}
        />

        {error && <Alert color="red" variant="light">{error}</Alert>}

        <Group justify="flex-end">
          <Button variant="default" onClick={onCerrar} disabled={guardando}>Cancelar</Button>
          <Button onClick={guardar} loading={guardando}>Asignar rótulo</Button>
        </Group>
      </Stack>
    </Modal>
  )
}

// ─── Modal: Corregir Rótulo (RF-13/RF-14: confirmación explícita + auditoría) ──

const ESTADOS_ROTULO = ['activo', 'anulado']

export function ModalCorregirRotulo({ idSse, idRotulo, rotulo, onGuardado, onCerrar }: {
  idSse: number
  idRotulo: number
  rotulo: { numeroUnico: string; descripcion: string | null; estado: string }
  onGuardado: () => void
  onCerrar: () => void
}) {
  const [paso, setPaso] = useState<'editar' | 'confirmar'>('editar')
  const [numeroUnico, setNumeroUnico] = useState(rotulo.numeroUnico)
  const [descripcion, setDescripcion] = useState(rotulo.descripcion ?? '')
  const [estado, setEstado] = useState(rotulo.estado)
  const [motivo, setMotivo] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')

  const cambios = [
    numeroUnico.trim() !== rotulo.numeroUnico && { campo: 'Número', antes: rotulo.numeroUnico, despues: numeroUnico.trim() },
    descripcion.trim() !== (rotulo.descripcion ?? '') && { campo: 'Descripción', antes: rotulo.descripcion || '—', despues: descripcion.trim() || '—' },
    estado !== rotulo.estado && { campo: 'Estado', antes: rotulo.estado, despues: estado },
  ].filter((c): c is { campo: string; antes: string; despues: string } => Boolean(c))

  function continuar() {
    setError('')
    if (cambios.length === 0) { setError('No hay cambios para guardar.'); return }
    if (!numeroUnico.trim()) { setError('El número de rótulo no puede quedar vacío.'); return }
    setPaso('confirmar')
  }

  async function confirmar() {
    setGuardando(true)
    setError('')
    try {
      const res = await apiFetch(`/api/sses/${idSse}/rotulos/${idRotulo}`, {
        method: 'PUT',
        body: JSON.stringify({
          numeroUnico: numeroUnico.trim(),
          descripcion: descripcion.trim() || null,
          estado,
          motivo: motivo.trim()
        })
      })
      if (!res.ok) {
        const d = await res.json().catch(() => ({}))
        setError(d.error ?? 'Error al guardar la corrección.')
        setPaso('editar')
        return
      }
      onGuardado()
    } finally {
      setGuardando(false)
    }
  }

  return (
    <Modal opened onClose={onCerrar} title="Corregir rótulo interno" centered size="md">
      {paso === 'editar' ? (
        <Stack gap="md">
          <Alert color="orange" variant="light" icon={<IconAlertTriangle size={18} />}>
            Esta es una operación crítica: un error en el número de rótulo puede generar inconsistencias en el historial. Todo cambio queda auditado.
          </Alert>

          <TextInput label="Número de rótulo" value={numeroUnico} onChange={e => setNumeroUnico(e.currentTarget.value)} />

          <Textarea
            label="Descripción / observaciones"
            autosize minRows={3}
            value={descripcion}
            onChange={e => setDescripcion(e.currentTarget.value)}
          />

          <Select
            label="Estado"
            data={ESTADOS_ROTULO}
            value={estado}
            onChange={v => setEstado(v ?? estado)}
            allowDeselect={false}
          />

          <Textarea
            label="Motivo de la corrección *"
            placeholder="Explicá por qué se corrige este rótulo..."
            autosize minRows={2}
            value={motivo}
            onChange={e => setMotivo(e.currentTarget.value)}
          />

          {error && <Alert color="red" variant="light">{error}</Alert>}

          <Group justify="flex-end">
            <Button variant="default" onClick={onCerrar}>Cancelar</Button>
            <Button onClick={continuar} disabled={!motivo.trim()}>Revisar cambios</Button>
          </Group>
        </Stack>
      ) : (
        <Stack gap="md">
          <Text size="sm" c="dimmed">Confirmá que estos cambios son correctos antes de guardarlos.</Text>
          <Stack gap="xs">
            {cambios.map(c => (
              <Paper key={c.campo} withBorder radius="md" p="sm">
                <Text size="xs" fw={700} tt="uppercase" c="dimmed">{c.campo}</Text>
                <Text size="sm"><s>{c.antes}</s> → <Text span fw={700}>{c.despues}</Text></Text>
              </Paper>
            ))}
          </Stack>
          <Text size="sm" fs="italic" c="dimmed">Motivo: "{motivo.trim()}"</Text>
          {error && <Alert color="red" variant="light">{error}</Alert>}
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setPaso('editar')} disabled={guardando}>Volver</Button>
            <Button color="red" onClick={confirmar} loading={guardando}>Confirmar cambio</Button>
          </Group>
        </Stack>
      )}
    </Modal>
  )
}

// ─── Modal: Asignar cliente y/o empresa ────────────────────────────────────────

export function ModalAsignarCliente({ idSse, idClienteActual, idEmpresaActual, onGuardado, onCerrar }: {
  idSse: number
  idClienteActual: number | null
  idEmpresaActual: number | null
  onGuardado: () => void
  onCerrar: () => void
}) {
  const [clientes, setClientes] = useState<{ idCliente: number; nombre: string; apellido: string }[]>([])
  const [empresas, setEmpresas] = useState<{ idEmpresa: number; razonSocial: string }[]>([])
  const [idCliente, setIdCliente] = useState<number | ''>(idClienteActual ?? '')
  const [idEmpresa, setIdEmpresa] = useState<number | ''>(idEmpresaActual ?? '')
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    apiFetch('/api/clientes').then(r => r.json()).then(setClientes).catch(() => {})
    apiFetch('/api/empresas').then(r => r.json()).then(setEmpresas).catch(() => {})
  }, [])

  async function guardar() {
    setGuardando(true)
    setError('')
    try {
      const res = await apiFetch(`/api/sses/${idSse}/cliente`, {
        method: 'PUT',
        body: JSON.stringify({
          idCliente: idCliente !== '' ? idCliente : null,
          idEmpresa: idEmpresa !== '' ? idEmpresa : null,
        })
      })
      if (!res.ok) {
        const d = await res.json().catch(() => ({}))
        setError(d.error ?? 'Error al asignar el cliente/empresa.')
        return
      }
      onGuardado()
    } finally {
      setGuardando(false)
    }
  }

  return (
    <Modal opened onClose={onCerrar} title="Asignar cliente / empresa" centered size="md">
      <Stack gap="md">
        <Select
          label="Cliente"
          placeholder="Sin cliente"
          searchable clearable
          data={clientes.map(c => ({ value: String(c.idCliente), label: `${c.apellido}, ${c.nombre}` }))}
          value={idCliente === '' ? null : String(idCliente)}
          onChange={v => setIdCliente(v ? Number(v) : '')}
        />

        <Select
          label="Empresa"
          placeholder="Sin empresa"
          searchable clearable
          data={empresas.map(e => ({ value: String(e.idEmpresa), label: e.razonSocial }))}
          value={idEmpresa === '' ? null : String(idEmpresa)}
          onChange={v => setIdEmpresa(v ? Number(v) : '')}
        />

        <Text size="sm" c="dimmed">
          Podés asignar cliente, empresa, o ambos. La SSE es un comprobante que le queda tanto al laboratorio como al cliente: asignalos para poder descargar el PDF con esos datos.
        </Text>

        {error && <Alert color="red" variant="light">{error}</Alert>}

        <Group justify="flex-end">
          <Button variant="default" onClick={onCerrar} disabled={guardando}>Cancelar</Button>
          <Button onClick={guardar} loading={guardando}>Guardar</Button>
        </Group>
      </Stack>
    </Modal>
  )
}

// ─── Modal: Registrar Muestra ─────────────────────────────────────────────────

const CONDICIONES_MUESTRA: { value: string; label: string }[] = [
  { value: 'apta', label: 'En condiciones' },
  { value: 'no_apta_procesar', label: 'No en condiciones, pero el cliente pide procesarla igual' },
  { value: 'rechazada', label: 'No en condiciones — se rechaza' },
]

export function ModalMuestra({ idSse, idRotulo, onGuardado, onCerrar }: {
  idSse: number
  idRotulo: number
  onGuardado: () => void
  onCerrar: () => void
}) {
  const [tipo, setTipo] = useState('')
  const [observacion, setObservacion] = useState('')
  const [condicion, setCondicion] = useState('apta')
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')

  async function guardar() {
    setGuardando(true)
    setError('')
    if (condicion !== 'apta' && !observacion.trim()) {
      setError('Indicá el motivo en las observaciones.')
      setGuardando(false)
      return
    }
    try {
      const res = await apiFetch(`/api/sses/${idSse}/rotulos/${idRotulo}/muestra`, {
        method: 'POST',
        body: JSON.stringify({ tipo: tipo || null, observacion: observacion || null, condicion })
      })
      if (!res.ok) {
        const d = await res.json().catch(() => ({}))
        setError(d.error ?? 'Error al registrar la muestra.')
        return
      }
      onGuardado()
    } finally {
      setGuardando(false)
    }
  }

  return (
    <Modal opened onClose={onCerrar} title="Registrar muestra" centered size="md">
      <Stack gap="md">
        <TextInput
          label="Tipo de muestra"
          placeholder="Ej: Alimento sólido, Agua potable, Cosmético..."
          value={tipo}
          onChange={e => setTipo(e.currentTarget.value)}
        />

        <Select
          label="Condición de la muestra"
          data={CONDICIONES_MUESTRA}
          value={condicion}
          onChange={v => setCondicion(v ?? 'apta')}
          allowDeselect={false}
        />
        {condicion === 'rechazada' && (
          <Alert color="red" variant="light" icon={<IconAlertTriangle size={18} />}>
            Al rechazarla, esta muestra queda cerrada como rechazada y no continúa el proceso de análisis.
          </Alert>
        )}

        <Textarea
          label={`Observaciones${condicion !== 'apta' ? ' *' : ''}`}
          placeholder="Condición de llegada, temperatura, cantidad, etc."
          autosize minRows={3}
          value={observacion}
          onChange={e => setObservacion(e.currentTarget.value)}
        />

        {error && <Alert color="red" variant="light">{error}</Alert>}

        <Group justify="flex-end">
          <Button variant="default" onClick={onCerrar} disabled={guardando}>Cancelar</Button>
          <Button color={condicion === 'rechazada' ? 'red' : undefined} onClick={guardar} loading={guardando}>
            {condicion === 'rechazada' ? 'Rechazar muestra' : 'Registrar muestra'}
          </Button>
        </Group>
      </Stack>
    </Modal>
  )
}
