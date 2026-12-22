/** What the playground reads when it is built or served against its fake backend. */
interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string
  readonly VITE_BEARER_TOKEN?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
