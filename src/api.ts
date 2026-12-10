export class ApiError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export const SIDEBAR_NOTIFICATIONS_CHANGED_EVENT =
  'estoque:sidebar-notifications-changed'

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  let response: Response
  try {
    response = await fetch(`/api${path}`, {
      ...init,
      credentials: 'same-origin',
      headers: {
        ...(init.body ? { 'Content-Type': 'application/json' } : {}),
        ...init.headers,
      },
    })
  } catch {
    throw new ApiError('Não foi possível conectar ao servidor. Confira se a API está em execução e tente novamente.', 0)
  }

  if (response.status === 204) return undefined as T

  const body = await response.json().catch(() => ({}))
  if (!response.ok) throw new ApiError(body.message || 'Falha ao comunicar com o servidor.', response.status)
  return body as T
}
