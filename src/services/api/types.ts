export interface ApiSuccessResponse<T> {
  success: true
  data: T
  meta: Record<string, unknown>
}

export interface ApiErrorDetail {
  path?: string
  message: string
  code?: string
}

export interface ApiErrorResponse {
  success: false
  error: {
    code: string
    message: string
    details: ApiErrorDetail[]
  }
}

export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse

export type ApiMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

export interface ApiRequestOptions<TBody = unknown> {
  method?: ApiMethod
  body?: TBody
  headers?: HeadersInit
  ifMatch?: string
  ifNoneMatch?: string
  csrfToken?: string
  signal?: AbortSignal
}

export interface ApiResult<T> {
  data: T | null
  meta: Record<string, unknown> | null
  etag: string | null
  notModified: boolean
}
