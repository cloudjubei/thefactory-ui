import { CHAT_DRAFT_STORAGE_PREFIX } from './chatDraftConstants'

/** Per-device storage keys built from a project id or a chat key; a project rename moves every one. */
export const PROJECT_SETTINGS_STORAGE_PREFIX = 'thefactory.projectSettings.'
export const MERGE_PREFS_STORAGE_PREFIX = 'git.mergePrefs:'
export const APP_LAST_OPENED_STORAGE_PREFIX = 'app:last-opened:'
export const PROJECT_VIEW_STORAGE_PREFIX = 'project:view:'
export const APP_RUN_STRIP_DISMISSED_STORAGE_PREFIX = 'app:run-strip-dismissed:'
export const CHAT_LAST_READ_STORAGE_PREFIX = 'chat:last-read:'
export const CHATS_SEEN_STORAGE_KEY = 'thefactory.chatsSeen'

/** The keys that are a prefix followed by the project id. */
export const PROJECT_ID_KEY_PREFIXES = [
  PROJECT_SETTINGS_STORAGE_PREFIX,
  MERGE_PREFS_STORAGE_PREFIX,
  APP_LAST_OPENED_STORAGE_PREFIX,
  PROJECT_VIEW_STORAGE_PREFIX,
  APP_RUN_STRIP_DISMISSED_STORAGE_PREFIX,
] as const

/** The keys that are a prefix followed by a chat key. */
export const CHAT_KEY_PREFIXES = [CHAT_LAST_READ_STORAGE_PREFIX, CHAT_DRAFT_STORAGE_PREFIX] as const
