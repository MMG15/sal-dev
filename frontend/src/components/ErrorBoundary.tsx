import { Component, type ErrorInfo, type ReactNode } from 'react'
import { Alert, Button, Code, Stack, Text, Title } from '@mantine/core'
import { IconAlertTriangle } from '@tabler/icons-react'

interface Props {
  children: ReactNode
}

interface State {
  error: Error | null
}

// Red de seguridad para toda la app: sin esto, cualquier excepción no controlada durante un
// render desmonta TODO el árbol de React y deja la pantalla en blanco, sin ningún rastro del
// error real en pantalla (solo queda en la consola del navegador, si el usuario la abre).
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Error no controlado:', error, info.componentStack)
  }

  render() {
    if (this.state.error) {
      return (
        <Stack p="xl" maw={720} mx="auto" mt="xl" gap="md">
          <Title order={3}>Se produjo un error inesperado</Title>
          <Alert color="red" variant="light" icon={<IconAlertTriangle size={18} />}>
            {this.state.error.message || 'Error desconocido.'}
          </Alert>
          <Text size="sm" c="dimmed">
            Copiá este detalle para reportarlo — ayuda a encontrar la causa exacta:
          </Text>
          <Code block style={{ whiteSpace: 'pre-wrap', maxHeight: 300, overflow: 'auto' }}>
            {this.state.error.stack ?? this.state.error.message}
          </Code>
          <Button onClick={() => { this.setState({ error: null }); window.location.reload() }}>
            Recargar la página
          </Button>
        </Stack>
      )
    }
    return this.props.children
  }
}
