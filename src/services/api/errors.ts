import type { ApiErrorDetail } from './types.ts'

export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly details: ApiErrorDetail[]

  constructor(status: number, code: string, message: string, details: ApiErrorDetail[] = []) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }
}

export function createApiError(status: number, payload: unknown): ApiError {
  if (isRecord(payload) && payload.success === false && isRecord(payload.error)) {
    const error = payload.error
    const code = typeof error.code === 'string' ? error.code : 'UNKNOWN_API_ERROR'
    const message = typeof error.message === 'string' ? error.message : `API request failed with status ${status}`
    const details = Array.isArray(error.details) ? error.details.filter(isApiErrorDetail) : []
    return new ApiError(status, code, message, details)
  }

  return new ApiError(status, 'INVALID_ERROR_RESPONSE', `API request failed with status ${status}; the server returned an invalid error response.`)
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isApiErrorDetail(value: unknown): value is ApiErrorDetail {
  if (!isRecord(value) || typeof value.message !== 'string') return false
  return (value.path === undefined || typeof value.path === 'string') &&
    (value.code === undefined || typeof value.code === 'string')
}
