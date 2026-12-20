import { ApiError, createApiError } from './errors.ts'
import type { ApiRequestOptions, ApiSuccessResponse } from './types.ts'

function getBaseUrl(): string {
  const configuredBaseUrl = import.meta.env.VITE_API_BASE_URL
  if (configuredBaseUrl === undefined) {
    throw new ApiError(0, 'API_CONFIGURATION_ERROR', 'VITE_API_BASE_URL is not configured. Set it in .env.local (see .env.example) and restart the Vite dev server.')
  }
  const baseUrl = configuredBaseUrl.trim()
  if (baseUrl === '') return ''

  let parsed: URL
  try { parsed = new URL(baseUrl) } catch {
    throw new ApiError(0, 'API_CONFIGURATION_ERROR', 'VITE_API_BASE_URL must be empty or a valid absolute HTTP(S) URL.')
  }
  if ((parsed.protocol !== 'http:' && parsed.protocol !== 'https:') || parsed.username || parsed.password || parsed.search || parsed.hash) {
    throw new ApiError(0, 'API_CONFIGURATION_ERROR', 'VITE_API_BASE_URL must be empty or a valid absolute HTTP(S) URL without credentials, query, or fragment.')
  }
  return baseUrl.replace(/\/+$/, '')
}

function resolveRequestUrl(baseUrl: string, path: string): string {
  if (!path || /^[a-z][a-z\d+.-]*:/i.test(path) || path.startsWith('//') || path.includes('\\')) {
    throw new ApiError(0, 'API_REQUEST_URL_ERROR', 'API request paths must be relative paths, not absolute URLs.')
  }
  const normalizedPath = path.replace(/^\/+/, '')
  if (normalizedPath.split(/[/?#]/, 1)[0] === '..') {
    throw new ApiError(0, 'API_REQUEST_URL_ERROR', 'API request paths cannot escape the configured API base URL.')
  }
  if (baseUrl === '') return `/${normalizedPath}`

  const parsedBase = new URL(baseUrl)
  const resolved = new URL(normalizedPath, `${baseUrl}/`)
  if (resolved.origin !== parsedBase.origin || !resolved.pathname.startsWith(`${parsedBase.pathname.replace(/\/$/, '')}/`)) {
    throw new ApiError(0, 'API_REQUEST_URL_ERROR', 'API request path must stay within the configured API base URL.')
  }
  return resolved.toString()
}

export function getApiUrl(path: string): string {
  return resolveRequestUrl(getBaseUrl(), path)
}

export async function apiRequest<TResponse, TBody = unknown>(
  path: string,
  options: ApiRequestOptions<TBody> = {},
): Promise<{ data: TResponse | null; meta: Record<string, unknown> | null; etag: string | null; notModified: boolean }> {
  const url = getApiUrl(path)
  const headers = new Headers(options.headers)
  headers.set('Accept', 'application/json')

  const hasBody = options.body !== undefined
  if (hasBody) headers.set('Content-Type', 'application/json')
  if (options.ifMatch !== undefined) headers.set('If-Match', options.ifMatch)
  if (options.ifNoneMatch !== undefined) headers.set('If-None-Match', options.ifNoneMatch)
  if (options.csrfToken !== undefined) headers.set('X-CSRF-Token', options.csrfToken)

  const response = await fetch(url, {
    method: options.method ?? 'GET',
    credentials: 'include',
    headers,
    ...(hasBody ? { body: JSON.stringify(options.body) } : {}),
    ...(options.signal ? { signal: options.signal } : {}),
  })

  const etag = response.headers.get('ETag')
  if (response.status === 304) return { data: null, meta: null, etag, notModified: true }

  let payload: unknown
  try {
    payload = await response.json()
  } catch {
    if (!response.ok) throw createApiError(response.status, null)
    throw new ApiError(response.status, 'INVALID_RESPONSE', 'The API returned a successful response that was not valid JSON.')
  }

  if (!response.ok) throw createApiError(response.status, payload)
  if (!isSuccessResponse<TResponse>(payload)) {
    throw new ApiError(response.status, 'INVALID_RESPONSE', 'The API returned a response that did not match the expected success envelope.')
  }

  return { data: payload.data, meta: payload.meta, etag, notModified: false }
}

function isSuccessResponse<T>(value: unknown): value is ApiSuccessResponse<T> {
  return typeof value === 'object' && value !== null && !Array.isArray(value) &&
    'success' in value && value.success === true && 'data' in value &&
    'meta' in value && typeof value.meta === 'object' && value.meta !== null && !Array.isArray(value.meta)
}
