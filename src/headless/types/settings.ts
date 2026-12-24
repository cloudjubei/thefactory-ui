// Client-side persisted-settings types shared across web, desktop, and mobile.
// Values live in `localStorage` / MMKV / `safeStorage` (per platform),
// adapter-wrapped via `useStorageBackedState`. Extend conservatively — only
// add fields when a real screen needs them.

import type { StoryStatus } from '../utils/status'
import type { StoryListSorting } from '../utils/storiesOptions'
import type { GroupStoryListView } from '../utils/groupStoryTypes'
import type { Theme } from '../hooks/useResolvedTheme'
import type { ChatBadgeCountMode } from '../hooks/useBadgeCountsCore'
import type { AgentMessagesDisplay, ChatNotifyLevels } from '../utils/chatNotifyTypes'
import {
  DEFAULT_AGENT_MESSAGES_DISPLAY,
  DEFAULT_CHAT_NOTIFY_LEVELS,
} from '../utils/chatNotifyConstants'

// `Theme` and `ChatBadgeCountMode` are owned by the hooks that consume them;
// re-export here so `AppSettings` can reference them without making consumers
// import from two places.
export type { ChatBadgeCountMode, StoryListSorting, Theme }

export const AVAILABLE_THEMES: readonly Theme[] = ['light', 'dark', 'system'] as const

export type ShortcutsModifier = 'meta' | 'ctrl'

export type ShortcutsConfig = {
  commandMenu: string
  newStory: string
  help: string
  /** Record the screen and open a new Assistant chat about what went wrong; fires in text fields too. */
  reportIssue: string
}

export const DEFAULT_SHORTCUTS: ShortcutsConfig = {
  commandMenu: 'Mod+K',
  newStory: 'Mod+N',
  help: 'Mod+/',
  reportIssue: 'Mod+Alt+Shift+F',
}

export type StoriesViewMode = 'list' | 'board'
export type StoriesListSorting = StoryListSorting
export type StoriesListStatusFilter = 'all' | 'not-done' | StoryStatus

/** Syntax-highlight theme for `<Code>` blocks (tool args / results etc.). */
export type CodeBlockTheme = 'light' | 'dark'
export const CODE_BLOCK_THEMES: readonly CodeBlockTheme[] = ['light', 'dark'] as const

/** How a project or group row adds up what waits on the person. */
export type BadgeMode = 'total' | 'stacked' | 'top' | 'dots'
export const BADGE_MODES: readonly BadgeMode[] = ['total', 'stacked', 'top', 'dots'] as const

/** How a one-total badge mixes its channels' colours. */
export type BadgeStyle = 'splatter' | 'watercolour' | 'ring' | 'stripes' | 'pie'
export const BADGE_STYLES: readonly BadgeStyle[] = [
  'splatter',
  'watercolour',
  'ring',
  'stripes',
  'pie',
] as const

/** How a badge shows that something is running. */
export type BadgeMotion = 'orbit' | 'splash' | 'float' | 'comet' | 'pulse' | 'spinner'
export const BADGE_MOTIONS: readonly BadgeMotion[] = [
  'orbit',
  'splash',
  'float',
  'comet',
  'pulse',
  'spinner',
] as const

export type UserPreferences = {
  /** Last project the user was viewing; used to restore selection on boot. */
  lastActiveProjectId?: string
  /** Whether the left navigation is collapsed. */
  sidebarCollapsed?: boolean
  /** Which physical key `Mod` resolves to (⌘ on macOS, Ctrl elsewhere by default). */
  shortcutsModifier: ShortcutsModifier
  /** Per-action keyboard shortcut combos, customisable in Settings. */
  shortcuts: ShortcutsConfig
  /** Stories list display mode. */
  storiesViewMode: StoriesViewMode
  /** Stories list ordering. */
  storiesListViewSorting: StoriesListSorting
  /** Stories list status filter. `all` shows everything; `not-done` hides done items. */
  storiesListViewStatusFilter: StoriesListStatusFilter
  /** A group's Stories tab: its status and run filters, order and layout, the same for every group. */
  groupStoriesListView?: GroupStoryListView
  /** The groups whose Tickets tab shows only the person's own tickets (Mine), by group id. */
  groupTicketsOnlyMine?: Record<string, boolean>
  /** The CLI agent cards open in Settings, by CLI id; every other card is collapsed. */
  openCliAgentCards?: Record<string, boolean>
  /**
   * Syntax-highlight theme applied to `<Code>` blocks (tool call args /
   * results, dynamic context, etc.). Independent of the overall app
   * theme — defaults to `'light'` so the code is readable against the
   * default light app theme.
   */
  codeBlockTheme: CodeBlockTheme
  /**
   * Show the model's extended-thinking steps in a CLI agent run. On by default.
   */
  cliShowThinking?: boolean
  /**
   * Debug mode: reveal the per-run DIAGNOSTICS (flight recorder) on the process
   * pipeline and run surfaces. Capture is always-on server-side; this only
   * controls whether a viewer sees the Debug surfaces. Off by default.
   */
  showRunDiagnostics?: boolean
  /**
   * Adds the Developer section — system prompt, costs, dynamic context, debug —
   * to every chat's settings menu. Off by default.
   */
  showDeveloperTools?: boolean
  /** How a sidebar row adds up what waits on the person. */
  badgeMode: BadgeMode
  /** How a one-total badge mixes its channels' colours. */
  badgeStyle: BadgeStyle
  /** How a badge shows that something is running. */
  badgeMotion: BadgeMotion
}

export type NotificationCategory =
  | 'chat'
  | 'tests'
  | 'git'
  | 'activity'
  | 'cross-project'
  | 'processes'
  /** What the projects keep on this machine went above the warning threshold. */
  | 'storage'

/** Subset of `NotificationCategory` whose badge colour the user can pick. */
export type BadgeColorCategory = NotificationCategory

export const BADGE_COLOR_CATEGORIES: readonly BadgeColorCategory[] = [
  'chat',
  'tests',
  'git',
  'activity',
  'cross-project',
  'processes',
  'storage',
] as const

/** Type-guard: narrows a `NotificationCategory` to one that carries a badge colour. */
export function isBadgeColorCategory(c: NotificationCategory): c is BadgeColorCategory {
  return (BADGE_COLOR_CATEGORIES as readonly NotificationCategory[]).includes(c)
}

export type BadgeColor = 'red' | 'blue' | 'green' | 'orange' | 'purple'

export const BADGE_COLORS: readonly BadgeColor[] = [
  'red',
  'blue',
  'green',
  'orange',
  'purple',
] as const

export type NotificationPrefs = {
  /** Show OS notifications when the tab is hidden. Requires user permission. */
  osNotificationsEnabled: boolean
  /** Per-category enablement; missing categories default to true. */
  categories: Record<NotificationCategory, boolean>
  /** Per-category badge enablement (sidebar / favicon dots). */
  badgesEnabled: Record<NotificationCategory, boolean>
  /** Per-category badge colour. */
  badgeColors: Record<BadgeColorCategory, BadgeColor>
  /** Whether chat badges count chats with unread messages or total unread messages. */
  chatBadgeCountMode: ChatBadgeCountMode
  /** Sub-toggles for the `git` category. */
  gitBadgeSubToggles: { incoming_commits: boolean; uncommitted_changes: boolean }
  /** Auto-dismiss after this many seconds. `0` means persistent. */
  displayDurationSeconds: 3 | 5 | 10 | 0
  /** Whether to play a short sound on notify. */
  soundsEnabled: boolean
  /** How much of each kind of chat reaches the person; a chat can set its own. */
  chatNotifyLevels: ChatNotifyLevels
  /** How the agents' own exchange shows in a conversation. */
  agentMessages: AgentMessagesDisplay
}

export const DEFAULT_NOTIFICATION_PREFS: NotificationPrefs = {
  osNotificationsEnabled: false,
  categories: {
    chat: true,
    tests: true,
    git: true,
    activity: true,
    'cross-project': true,
    processes: true,
    storage: true,
  },
  badgesEnabled: {
    chat: true,
    tests: true,
    git: true,
    activity: true,
    'cross-project': true,
    processes: true,
    storage: true,
  },
  badgeColors: {
    chat: 'blue',
    tests: 'green',
    git: 'orange',
    activity: 'purple',
    'cross-project': 'blue',
    processes: 'green',
    storage: 'orange',
  },
  chatBadgeCountMode: 'chats_with_unread',
  gitBadgeSubToggles: { incoming_commits: true, uncommitted_changes: true },
  displayDurationSeconds: 5,
  soundsEnabled: false,
  chatNotifyLevels: DEFAULT_CHAT_NOTIFY_LEVELS,
  agentMessages: DEFAULT_AGENT_MESSAGES_DISPLAY,
}

export type AppSettings = {
  /** "system" follows the OS via `prefers-color-scheme` (or platform equivalent). */
  theme: Theme
  userPreferences: UserPreferences
  notifications: NotificationPrefs
}

// `shortcutsModifier` defaults to `'ctrl'` here because the headless layer
// can't sniff platform. Consumers that want the mac-aware default
// (`thefactory-ui/web`'s `AppSettingsProviderConnected`) compose
// `DEFAULT_APP_SETTINGS` with a local override.
export const DEFAULT_APP_SETTINGS: AppSettings = {
  theme: 'system',
  userPreferences: {
    sidebarCollapsed: false,
    shortcutsModifier: 'ctrl',
    shortcuts: DEFAULT_SHORTCUTS,
    storiesViewMode: 'list',
    storiesListViewSorting: 'index_asc',
    storiesListViewStatusFilter: 'all',
    codeBlockTheme: 'light',
    cliShowThinking: true,
    showRunDiagnostics: false,
    showDeveloperTools: false,
    badgeMode: 'total',
    badgeStyle: 'splatter',
    badgeMotion: 'orbit',
  },
  notifications: DEFAULT_NOTIFICATION_PREFS,
}

export type ProjectSettings = {
  notifications: {
    /** Per-category enablement scoped to one project. Missing keys fall through to the global default (true). */
    categories: Partial<NotificationPrefs['categories']>
  }
}

export const DEFAULT_PROJECT_SETTINGS: ProjectSettings = {
  notifications: { categories: {} },
}
