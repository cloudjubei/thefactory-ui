/**
 * Configures the generated hey-api client and installs the request/response
 * interceptors. Safe to call multiple times under React StrictMode double-
 * mounts: any prior interceptors are ejected before new ones are installed.
 *
 * Authorization is owned end-to-end by the request interceptor: the bearer
 * header is set on every outgoing request, and any axios `auth` field is
 * stripped so the xhr adapter never synthesises a Basic header from a
 * function value (which would otherwise produce `Authorization: Basic
 * btoa(':')` and overwrite the bearer we want). It also names the app on every
 * request (`FACTORY_CLIENT_HEADER`), for the backend's request log.
 */
import type { AxiosError, AxiosResponse, InternalAxiosRequestConfig } from 'axios'
import { FACTORY_CLIENT_HEADER } from 'thefactory-tools/constants'
import { client } from './generated/client.gen'
import type { ConfigureBackendClientOptions } from './ApiContext'
import { readBackendStarting } from './backendStartup'
import {
  clearGitReauthorization,
  isGitReauthorizationResponse,
  recordGitReauthorization,
} from './gitCredentialReauthorization'
import { recordingTaps } from './RecordingTaps'
import { headersOf } from '../utils/recorderUtils'

let activeRequestInterceptorId: number | null = null
let activeResponseInterceptorId: number | null = null

const requestStartedAt = new WeakMap<object, number>()

function tapExchange(
  config: InternalAxiosRequestConfig | undefined,
  response: AxiosResponse | undefined,
  failure: string | undefined,
): void {
  if (!config || !recordingTaps.listening()) return
  const at = Date.now()
  const startedAt = requestStartedAt.get(config)
  recordingTaps.emit({
    kind: 'http',
    at: startedAt ?? at,
    method: (config.method ?? 'get').toUpperCase(),
    url: client.instance.getUri(config),
    ...(response ? { status: response.status } : {}),
    ...(startedAt !== undefined ? { durationMs: at - startedAt } : {}),
    ...(failure && !response ? { failure } : {}),
    ...(headersOf(config.headers) ? { requestHeaders: headersOf(config.headers) } : {}),
    ...(response && headersOf(response.headers)
      ? { responseHeaders: headersOf(response.headers) }
      : {}),
    ...(config.data !== undefined ? { requestBody: config.data } : {}),
    ...(response && response.data !== undefined ? { responseBody: response.data } : {}),
  })
}

export function configureBackendClient({
  baseUrl,
  getToken,
  onUnauthorized,
  onAuthorized,
  onStarting,
  client: app,
}: ConfigureBackendClientOptions): () => void {
  client.setConfig({
    baseURL: baseUrl.replace(/\/+$/, ''),
  })

  ejectActiveInterceptors()
  clearGitReauthorization()

  activeRequestInterceptorId = client.instance.interceptors.request.use(
    (config: InternalAxiosRequestConfig) => {
      if ('auth' in config) {
        delete (config as { auth?: unknown }).auth
      }
      const token = getToken()
      if (token) {
        config.headers.set('Authorization', `Bearer ${token}`)
      }
      config.headers.set(FACTORY_CLIENT_HEADER, app)
      if (recordingTaps.listening()) requestStartedAt.set(config, Date.now())
      return config
    },
  )

  activeResponseInterceptorId = client.instance.interceptors.response.use(
    (response) => {
      tapExchange(response.config, response, undefined)
      onAuthorized()
      return response
    },
    (error: AxiosError) => {
      tapExchange(error.config, error.response, error.message)
      if (isGitReauthorizationResponse(error)) recordGitReauthorization(error)
      else if (error.response?.status === 401) onUnauthorized()
      const starting = readBackendStarting(error)
      if (starting) onStarting(starting)
      return Promise.reject(error)
    },
  )

  return ejectActiveInterceptors
}

function ejectActiveInterceptors(): void {
  if (activeRequestInterceptorId !== null) {
    client.instance.interceptors.request.eject(activeRequestInterceptorId)
    activeRequestInterceptorId = null
  }
  if (activeResponseInterceptorId !== null) {
    client.instance.interceptors.response.eject(activeResponseInterceptorId)
    activeResponseInterceptorId = null
  }
}
