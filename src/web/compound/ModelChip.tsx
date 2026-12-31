import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import type { ModelInfo } from '../../headless/api'
import type { ActivityCliModel } from '../../headless/contexts/LLMConfigsContext'
import {
  cliDotColor,
  cliLabel,
  shortCliModelLabel,
  type CliAuthWarning,
} from '../../headless/utils/cliRunner'
import { modelChipLabel } from '../../headless/utils/modelChip'
import {
  MODEL_CHIP_LOGIN,
  MODEL_CHIP_OFF,
  MODEL_CHIP_PICK_LOGIN,
  MODEL_CHIP_PRICE_UNKNOWN,
} from '../../headless/utils/modelChipConstants'
import type { ModelChipOff } from '../../headless/utils/modelChipTypes'
import { effortDefaultLabel, effortLevelLabel } from '../../headless/utils/modelEffort'
import { EFFORT_SWITCH_LABEL } from '../../headless/utils/modelEffortConstants'
import type { ModelEffortSwitch } from '../../headless/utils/modelEffortTypes'
import type { UsageModalModelPrice } from '../../headless/utils/usageBreakdownTypes'
import { useMenuKeys } from '../hooks/useMenuKeys'

export type ModelChipConfig = {
  id: string
  name?: string
  provider?: string
  model?: string
}

export type ModelChipMode = 'agentRun' | 'chat' | 'activity'

export type ModelChipProps = {
  provider?: string
  model?: string
  className?: string
  editable?: boolean
  mode?: ModelChipMode
  activeConfig: ModelChipConfig | null
  recents: ModelChipConfig[]
  configs: ModelChipConfig[]
  onPick: (id: string) => void
  onOpenSettings: () => void
  getPrice: (provider: string, model: string) => Promise<UsageModalModelPrice | undefined>
  /** When defined, surfaces the API/CLI toggle in the picker. `true` ⇒ chat is CLI-backed. */
  useCli?: boolean
  /** Flip the chat between API-backed (`false`) and CLI-backed (`true`). */
  onToggleUseCli?: (next: boolean) => void
  /** CLI tools the host has enabled; rendered as the CLI sub-selector. */
  enabledClis?: string[]
  /** The currently-selected CLI tool when `useCli` is true. */
  activeCli?: string | null
  /** Select which enabled CLI backs the chat. */
  onPickCli?: (cli: string) => void
  /** Models reported by the active CLI; rendered as the CLI model dropdown. */
  cliModels?: ModelInfo[]
  /** Select which CLI model backs the chat. */
  onPickCliModel?: (modelId: string) => void
  /** The stored logins of the active CLI; a dropdown under its model once there are several. */
  cliLogins?: { id: string; label: string }[]
  activeCliLogin?: string
  /** Select the login the chosen work runs on. */
  onPickCliLogin?: (credentialId: string) => void
  /** Recently-selected CLI agent+model picks; rendered as a quick-pick list in the CLI panel. */
  recentCliModels?: ActivityCliModel[]
  /** Apply a recents entry as the CLI selection. */
  onPickRecentCli?: (model: ActivityCliModel) => void
  /** Disable the CLI option (greys out the CLI segment) — e.g. an app whose activities run only on an API model. */
  cliDisabled?: boolean
  /** Hover callout explaining why CLI is unavailable; shown on the disabled CLI segment. */
  cliDisabledReason?: string
  /** Why the last API/CLI switch failed — rendered under the toggle so a dead-looking click explains itself. */
  cliSwitchError?: string | null
  /** When the selected CLI credential needs re-auth, flags the chip (warning glyph + a "Re-authenticate in Settings" menu entry). */
  authWarning?: CliAuthWarning
  /** A line the picker opens with — when a pick takes effect, say. */
  note?: string
  /** Opens with its picker showing, as a showcase state does. */
  defaultOpen?: boolean
  /** The selected model's effort switch; hidden when the model offers no levels. */
  effort?: ModelEffortSwitch
  /** A model for a job that may run on none: adds Off beside API and CLI. */
  off?: ModelChipOff
}

function providerDotClasses(p?: string) {
  const key = String(p || '').toLowerCase()
  switch (key) {
    case 'openai':
      return 'bg-blue-500'
    case 'anthropic':
      return 'bg-orange-500'
    case 'gemini':
    case 'google':
      return 'bg-green-500'
    case 'xai':
      return 'bg-black'
    case 'groq':
      return 'bg-pink-500'
    case 'together':
      return 'bg-emerald-500'
    case 'azure':
      return 'bg-sky-600'
    case 'ollama':
    case 'local':
      return 'bg-neutral-500'
    case 'custom':
      return 'bg-purple-500'
    default:
      return 'bg-pink-500'
  }
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n))
}

function formatUSD(n?: number) {
  if (n == null || Number.isNaN(n)) return '—'
  const fixed = n.toFixed(4)
  const trimmed = fixed.replace(/\.0+$/, '').replace(/(\.\d*?)0+$/, '$1')
  return `$${trimmed}`
}

function computePosition(
  anchor: HTMLElement,
  panel: HTMLElement | null,
  gap = 8,
): { top: number; left: number; minWidth: number; side: 'top' | 'bottom' } {
  const ar = anchor.getBoundingClientRect()
  const scrollX = window.scrollX || window.pageXOffset
  const scrollY = window.scrollY || window.pageYOffset
  const viewportW = window.innerWidth
  const viewportH = window.innerHeight

  const panelW = panel ? panel.offsetWidth : Math.max(180, ar.width)
  const panelH = panel ? panel.offsetHeight : 180

  const spaceBelow = viewportH - ar.bottom
  const side: 'top' | 'bottom' = spaceBelow < panelH + gap ? 'top' : 'bottom'

  let top: number
  if (side === 'bottom') {
    top = ar.bottom + scrollY + gap
  } else {
    top = ar.top + scrollY - panelH - gap
  }

  const padding = 12

  let left: number
  if (ar.left + panelW > viewportW - padding) {
    left = ar.right - panelW + scrollX
  } else {
    left = ar.left + scrollX
  }

  const maxLeft = scrollX + viewportW - panelW - padding
  const minLeft = scrollX + padding
  left = clamp(left, minLeft, maxLeft)

  const minTop = scrollY + padding
  const maxTop = scrollY + viewportH - panelH - padding
  top = clamp(top, minTop, maxTop)

  return { top, left, minWidth: ar.width, side }
}

function useOutsideClick(refs: React.RefObject<HTMLElement | null>[], onOutside: () => void) {
  useEffect(() => {
    function onDoc(e: MouseEvent) {
      const t = e.target as Node
      const inside = refs.some((r) => r.current && r.current.contains(t))
      if (!inside) onOutside()
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [refs, onOutside])
}

function EffortRow({ effort }: { effort: ModelEffortSwitch }) {
  const options = [undefined, ...effort.levels]
  return (
    <div className="px-2 pt-2 pb-1" role="radiogroup" aria-label={EFFORT_SWITCH_LABEL}>
      <div className="mb-1 text-[10px] uppercase tracking-wide text-[var(--text-secondary)]">
        {EFFORT_SWITCH_LABEL}
      </div>
      <div className="flex flex-wrap gap-1">
        {options.map((level) => {
          const checked = level === effort.value
          return (
            <button
              key={level ?? 'default'}
              type="button"
              role="radio"
              aria-checked={checked}
              className={[
                'rounded-md px-2 py-0.5 text-[11px] font-medium',
                checked
                  ? 'bg-[color-mix(in_srgb,var(--accent-primary)_16%,transparent)] text-[var(--text-primary)]'
                  : 'text-[var(--text-secondary)] hover:bg-[color-mix(in_srgb,var(--accent-primary)_8%,transparent)]',
              ].join(' ')}
              onClick={(e) => {
                e.stopPropagation()
                if (!checked) effort.onPick(level)
              }}
            >
              {level ? effortLevelLabel(level) : effortDefaultLabel(effort.defaultValue)}
            </button>
          )
        })}
      </div>
    </div>
  )
}

const FIELD_LABEL_CLASS =
  'mb-1 block text-[10px] uppercase tracking-wide text-[var(--text-secondary)]'
const FIELD_CLASS =
  'w-full rounded-md border border-[var(--border-default)] bg-[var(--surface-overlay)] px-2 py-1 text-[12px] text-[var(--text-primary)]'

function LoginRow({
  logins,
  value,
  onPick,
}: {
  logins: readonly { id: string; label: string }[]
  value: string | undefined
  onPick: (credentialId: string) => void
}) {
  return (
    <div className="px-2 pt-2 pb-1">
      <label className={FIELD_LABEL_CLASS}>
        {MODEL_CHIP_LOGIN}
        <select
          className={`${FIELD_CLASS} mt-1 normal-case tracking-normal`}
          value={value ?? ''}
          onChange={(e) => {
            if (e.target.value) onPick(e.target.value)
          }}
          onMouseDown={(e) => e.stopPropagation()}
        >
          {value === undefined ? (
            <option value="" disabled>
              {MODEL_CHIP_PICK_LOGIN}
            </option>
          ) : null}
          {logins.map((login) => (
            <option key={login.id} value={login.id}>
              {login.label}
            </option>
          ))}
        </select>
      </label>
    </div>
  )
}

type PriceRecord = {
  inputPerMTokensUSD: number
  outputPerMTokensUSD: number
  cacheReadInputPerMTokensUSD?: number
}

function Picker({
  anchorEl,
  onClose,
  selectedConfigId,
  onPickConfigId,
  recents,
  onOpenSettings,
  getPrice,
  useCli,
  onToggleUseCli,
  enabledClis,
  activeCli,
  onPickCli,
  cliModels,
  selectedCliModelId,
  onPickCliModel,
  cliLogins,
  activeCliLogin,
  onPickCliLogin,
  recentCliModels,
  onPickRecentCli,
  cliDisabled,
  cliDisabledReason,
  cliSwitchError,
  authWarning,
  note,
  effort,
  off,
}: {
  anchorEl: HTMLElement
  onClose: () => void
  selectedConfigId?: string
  onPickConfigId: (configId: string) => void
  recents: ModelChipConfig[]
  onOpenSettings: () => void
  getPrice: (provider: string, model: string) => Promise<UsageModalModelPrice | undefined>
  useCli?: boolean
  onToggleUseCli?: (next: boolean) => void
  enabledClis?: string[]
  activeCli?: string | null
  onPickCli?: (cli: string) => void
  cliModels?: ModelInfo[]
  selectedCliModelId?: string
  onPickCliModel?: (modelId: string) => void
  cliLogins?: { id: string; label: string }[]
  activeCliLogin?: string
  onPickCliLogin?: (credentialId: string) => void
  recentCliModels?: ActivityCliModel[]
  onPickRecentCli?: (model: ActivityCliModel) => void
  cliDisabled?: boolean
  cliDisabledReason?: string
  cliSwitchError?: string | null
  authWarning?: CliAuthWarning
  note?: string
  effort?: ModelEffortSwitch
  off?: ModelChipOff
}) {
  const offSelected = !!off?.selected
  const panelRef = useRef<HTMLDivElement | null>(null)
  const [coords, setCoords] = useState<{
    top: number
    left: number
    minWidth: number
    side: 'top' | 'bottom'
  } | null>(null)
  const [pricesByKey, setPricesByKey] = useState<Record<string, PriceRecord | null | undefined>>({})

  useLayoutEffect(() => {
    const update = () => setCoords(computePosition(anchorEl, panelRef.current))
    update()
    window.addEventListener('resize', update)
    window.addEventListener('scroll', update, true)

    // Re-measure once the panel has actually mounted (its width is known)
    // so the viewport-clamp in `computePosition` runs against the real
    // panel size instead of the default fallback. Also observe future
    // size changes (price strings load async + grow the menu).
    let ro: ResizeObserver | null = null
    const rafId = requestAnimationFrame(() => {
      update()
      if (panelRef.current && typeof ResizeObserver !== 'undefined') {
        ro = new ResizeObserver(() => update())
        ro.observe(panelRef.current)
      }
    })

    return () => {
      cancelAnimationFrame(rafId)
      ro?.disconnect()
      window.removeEventListener('resize', update)
      window.removeEventListener('scroll', update, true)
    }
  }, [anchorEl])

  useOutsideClick([panelRef], onClose)
  const onMenuKeyDown = useMenuKeys(panelRef, anchorEl, coords !== null)

  useEffect(() => {
    let cancelled = false

    const run = async () => {
      const next: Record<string, PriceRecord | null> = {}
      const items = recents
        .map((cfg) => ({ provider: cfg.provider, model: cfg.model }))
        .filter((x) => x.provider && x.model) as { provider: string; model: string }[]

      const uniqKeys = Array.from(new Set(items.map((x) => `${x.provider}::${x.model}`)))

      await Promise.all(
        uniqKeys.map(async (key) => {
          const [provider, model] = key.split('::')
          try {
            const rec = await getPrice(provider, model)
            next[key] = rec
              ? {
                  inputPerMTokensUSD: rec.inputPerMTokensUSD,
                  outputPerMTokensUSD: rec.outputPerMTokensUSD,
                  cacheReadInputPerMTokensUSD: rec.cacheReadInputPerMTokensUSD,
                }
              : null
          } catch {
            next[key] = null
          }
        }),
      )

      if (cancelled) return
      setPricesByKey(next)
    }

    void run()
    return () => {
      cancelled = true
    }
  }, [recents, getPrice])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!panelRef.current || e.key !== 'Escape') return
      e.preventDefault()
      e.stopPropagation()
      onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  if (!coords) return null

  return createPortal(
    <div
      ref={panelRef}
      className={`standard-picker standard-picker--${coords.side}`}
      role="menu"
      aria-label="Select LLM Configuration"
      style={{
        top: coords.top,
        left: coords.left,
        minWidth: Math.max(180, coords.minWidth + 8),
        position: 'absolute',
      }}
      onKeyDown={onMenuKeyDown}
      onClick={(e) => {
        e.stopPropagation()
      }}
      onMouseDown={(e) => {
        e.stopPropagation()
        e.preventDefault()
      }}
    >
      {note && (
        <div className="max-w-[260px] px-3 pt-1 pb-2 text-[11px] leading-snug text-[var(--text-secondary)]">
          {note}
        </div>
      )}
      {onToggleUseCli && (
        <div className="flex items-center gap-1 px-2 pt-1 pb-2" role="group" aria-label="Backend">
          {off && (
            <button
              type="button"
              role="radio"
              aria-checked={offSelected}
              className={[
                'flex-1 rounded-md px-2 py-1 text-[11px] font-medium',
                offSelected
                  ? 'bg-[color-mix(in_srgb,var(--accent-primary)_16%,transparent)] text-[var(--text-primary)]'
                  : 'text-[var(--text-secondary)] hover:bg-[color-mix(in_srgb,var(--accent-primary)_8%,transparent)]',
              ].join(' ')}
              onClick={(e) => {
                e.stopPropagation()
                if (!offSelected) off.onPick()
              }}
            >
              {MODEL_CHIP_OFF}
            </button>
          )}
          <button
            type="button"
            role="radio"
            aria-checked={!offSelected && !useCli}
            className={[
              'flex-1 rounded-md px-2 py-1 text-[11px] font-medium',
              !offSelected && !useCli
                ? 'bg-[color-mix(in_srgb,var(--accent-primary)_16%,transparent)] text-[var(--text-primary)]'
                : 'text-[var(--text-secondary)] hover:bg-[color-mix(in_srgb,var(--accent-primary)_8%,transparent)]',
            ].join(' ')}
            onClick={(e) => {
              e.stopPropagation()
              if (offSelected || useCli) onToggleUseCli(false)
            }}
          >
            API
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={!offSelected && !!useCli}
            disabled={cliDisabled}
            title={cliDisabled ? cliDisabledReason : undefined}
            className={[
              'flex-1 rounded-md px-2 py-1 text-[11px] font-medium',
              cliDisabled
                ? 'cursor-not-allowed text-[var(--text-tertiary)] opacity-50'
                : !offSelected && useCli
                  ? 'bg-[color-mix(in_srgb,var(--accent-primary)_16%,transparent)] text-[var(--text-primary)]'
                  : 'text-[var(--text-secondary)] hover:bg-[color-mix(in_srgb,var(--accent-primary)_8%,transparent)]',
            ].join(' ')}
            onClick={(e) => {
              e.stopPropagation()
              if (cliDisabled) return
              if (offSelected || !useCli) onToggleUseCli(true)
            }}
          >
            CLI
          </button>
        </div>
      )}
      {cliDisabled && cliDisabledReason && (
        <div className="px-3 pb-2 -mt-1 text-[10px] leading-snug text-[var(--text-tertiary)]">
          {cliDisabledReason}
        </div>
      )}
      {cliSwitchError && (
        <div className="px-3 pb-2 -mt-1 text-[10px] leading-snug text-[var(--status-stuck-soft-fg)]">
          {cliSwitchError}
        </div>
      )}
      {!offSelected && useCli && (
        <div className="flex flex-col">
          {(recentCliModels ?? []).length > 0 && (
            <>
              <div className="px-3 pt-1 pb-0.5 text-[10px] uppercase tracking-wide text-[var(--text-secondary)]">
                Recent
              </div>
              {(recentCliModels ?? []).map((rm) => {
                const isActive = rm.cli === activeCli && rm.modelId === selectedCliModelId
                return (
                  <button
                    key={`${rm.cli}:${rm.modelId ?? ''}`}
                    type="button"
                    role="menuitemradio"
                    aria-checked={isActive}
                    className="standard-picker__item"
                    onClick={(e) => {
                      e.stopPropagation()
                      onPickRecentCli?.(rm)
                    }}
                  >
                    <span
                      className="inline-block w-1.5 h-1.5 rounded-full mr-2"
                      style={{ backgroundColor: cliDotColor(rm.cli) }}
                      aria-hidden
                    />
                    <span className="standard-picker__label truncate text-[12px]">
                      {cliLabel(rm.cli)}
                      {rm.modelId ? ` · ${shortCliModelLabel(rm.modelId)}` : ''}
                    </span>
                  </button>
                )
              })}
              <div className="my-1 border-t border-[var(--border-default)]" />
            </>
          )}
          {(enabledClis ?? []).map((cli) => {
            const isActive = cli === activeCli
            return (
              <button
                key={cli}
                type="button"
                role="menuitemradio"
                aria-checked={isActive}
                className="standard-picker__item"
                onClick={(e) => {
                  e.stopPropagation()
                  onPickCli?.(cli)
                }}
              >
                <span
                  className="inline-block w-1.5 h-1.5 rounded-full mr-2"
                  style={{ backgroundColor: cliDotColor(cli) }}
                  aria-hidden
                />
                <span className="standard-picker__label truncate text-[12px] font-medium">
                  {cliLabel(cli)}
                </span>
              </button>
            )
          })}
          {(enabledClis ?? []).length === 0 && (
            <div className="px-3 py-2 text-[11px] text-[var(--text-secondary)]">
              No CLI agents enabled.
            </div>
          )}
          <div className="px-2 pt-2 pb-1">
            <label className={FIELD_LABEL_CLASS}>Model</label>
            <select
              className={FIELD_CLASS}
              value={selectedCliModelId ?? ''}
              disabled={!cliModels || cliModels.length === 0}
              onChange={(e) => {
                e.stopPropagation()
                if (e.target.value) onPickCliModel?.(e.target.value)
              }}
              onClick={(e) => e.stopPropagation()}
              // The panel's onMouseDown calls preventDefault() (keeps focus for
              // the button items); that also blocks a native <select> from
              // opening. Stop the event before it reaches the panel handler.
              onMouseDown={(e) => e.stopPropagation()}
            >
              <option value="" disabled>
                {cliModels && cliModels.length > 0 ? 'Select a model…' : 'No models reported'}
              </option>
              {(cliModels ?? []).map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
          {onPickCliLogin && cliLogins && cliLogins.length > 1 && (
            <LoginRow logins={cliLogins} value={activeCliLogin} onPick={onPickCliLogin} />
          )}
          {effort && effort.levels.length > 0 && <EffortRow effort={effort} />}
          {authWarning?.needsReauth && (
            <button
              role="menuitem"
              className="standard-picker__item"
              title={authWarning.message ?? 'This CLI credential needs re-authentication.'}
              onClick={(e) => {
                e.stopPropagation()
                onOpenSettings()
                onClose()
              }}
            >
              <span className="standard-picker__label text-red-500">
                ⚠ Re-authenticate in Settings…
              </span>
            </button>
          )}
          <button
            role="menuitem"
            className="standard-picker__item"
            onClick={(e) => {
              e.stopPropagation()
              onOpenSettings()
              onClose()
            }}
          >
            <span className="standard-picker__label">Manage CLI agents…</span>
          </button>
        </div>
      )}
      {!offSelected &&
        !useCli &&
        recents.map((cfg) => {
          const isActive = cfg.id === selectedConfigId
          const dot = providerDotClasses(cfg.provider)
          const priceKey = cfg.provider && cfg.model ? `${cfg.provider}::${cfg.model}` : undefined
          const p = priceKey ? pricesByKey[priceKey] : undefined
          const priceLine = p
            ? [
                `In ${formatUSD(p.inputPerMTokensUSD)}`,
                `Out ${formatUSD(p.outputPerMTokensUSD)}`,
                ...(p.cacheReadInputPerMTokensUSD != null
                  ? [`Cache ${formatUSD(p.cacheReadInputPerMTokensUSD)}`]
                  : []),
              ].join(' · ')
            : MODEL_CHIP_PRICE_UNKNOWN

          return (
            <button
              key={cfg.id}
              role="menuitemradio"
              aria-checked={isActive}
              className="standard-picker__item"
              onClick={(e) => {
                e.stopPropagation()
                onPickConfigId(cfg.id)
                onClose()
              }}
            >
              <span
                className={['inline-block w-1.5 h-1.5 rounded-full mr-2', dot].join(' ')}
                aria-hidden
              />
              <span className="standard-picker__label flex min-w-0 flex-col leading-tight">
                <span className="truncate text-[12px] font-medium">{cfg.name || 'Untitled'}</span>
                <span className="truncate text-[11px] text-[var(--text-secondary)]">
                  {cfg.model || '—'}
                </span>
                <span className="truncate text-[10px] text-[var(--text-secondary)]">
                  {priceLine}
                </span>
              </span>
            </button>
          )
        })}
      {!offSelected && !useCli && effort && effort.levels.length > 0 && (
        <EffortRow effort={effort} />
      )}
      {!offSelected && !useCli && (
        <button
          role="menuitem"
          className="standard-picker__item"
          onClick={(e) => {
            e.stopPropagation()
            onOpenSettings()
            onClose()
          }}
        >
          <span className="standard-picker__label">Manage LLM Configurations…</span>
        </button>
      )}
    </div>,
    document.body,
  )
}

export function ModelChip({
  provider,
  model,
  className,
  editable = false,
  mode = 'agentRun',
  activeConfig,
  recents,
  configs,
  onPick,
  onOpenSettings,
  getPrice,
  useCli,
  onToggleUseCli,
  enabledClis,
  activeCli,
  onPickCli,
  cliModels,
  onPickCliModel,
  cliLogins,
  activeCliLogin,
  onPickCliLogin,
  recentCliModels,
  onPickRecentCli,
  cliDisabled,
  cliDisabledReason,
  cliSwitchError,
  authWarning,
  note,
  defaultOpen = false,
  effort,
  off,
}: ModelChipProps) {
  const [anchor, setAnchor] = useState<HTMLSpanElement | null>(null)
  const [open, setOpen] = useState(defaultOpen)
  const offSelected = !!off?.selected
  const needsReauth = !offSelected && !!useCli && !!authWarning?.needsReauth

  const cliEnabled = onToggleUseCli != null

  const label = modelChipLabel({
    ...(provider !== undefined ? { provider } : {}),
    ...(model !== undefined ? { model } : {}),
    activeConfig,
    ...(useCli !== undefined ? { useCli } : {}),
    activeCli: activeCli ?? null,
    ...(cliModels !== undefined ? { cliModels } : {}),
    ...(editable !== undefined ? { editable } : {}),
    ...(needsReauth ? { reauthMessage: authWarning?.message ?? '' } : {}),
    ...(offSelected ? { off: true } : {}),
  })
  const title = label.title

  if (editable && !off && !cliEnabled && !useCli && (!configs || configs.length === 0)) {
    return (
      <button
        type="button"
        className={`btn-secondary no-drag ${className || ''}`}
        onClick={() => onOpenSettings()}
        title="No LLMs configured. Open Settings to add one."
        aria-label="Configure LLMs"
      >
        Configure LLM…
      </button>
    )
  }

  const chipEl = (
    <span
      ref={setAnchor}
      className={[
        'inline-flex items-center gap-1 rounded-full border px-2 py-1 text-xs',
        ' text-neutral-800  dark:text-neutral-200',
        mode === 'activity'
          ? 'bg-blue-500/20 border-blue-600 dark:border-blue-700  dark:bg-blue-800/60 '
          : mode === 'chat'
            ? 'bg-teal-500/20 border-teal-600 dark:border-teal-700  dark:bg-teal-800/60 '
            : 'bg-neutral-100 border-neutral-200 dark:border-neutral-700  dark:bg-neutral-800/60 ',
        editable ? 'cursor-pointer hover:bg-neutral-100/80 dark:hover:bg-neutral-800' : '',
        needsReauth ? 'ring-1 ring-red-500' : '',
        'no-drag',
        className || '',
      ].join(' ')}
      title={title}
      aria-label={title}
      role={editable ? 'button' : 'note'}
      {...(editable
        ? {
            tabIndex: 0,
            'aria-haspopup': 'menu' as const,
            'aria-expanded': open,
            onKeyDown: (e: React.KeyboardEvent) => {
              if (e.key !== 'Enter' && e.key !== ' ') return
              e.preventDefault()
              e.stopPropagation()
              setOpen((o) => !o)
            },
          }
        : {})}
      onClick={(e) => {
        if (!editable) return
        e.stopPropagation()
        setOpen((o) => !o)
      }}
      onMouseDown={(e) => {
        if (!editable) return
        e.stopPropagation()
      }}
    >
      <span className="flex flex-col items-center gap-0.5 shrink-0">
        {cliEnabled && !offSelected && (
          <span
            className={[
              'rounded-sm px-1 text-[9px] font-semibold uppercase tracking-wide',
              useCli
                ? 'bg-violet-500/20 text-violet-700 dark:text-violet-300'
                : 'bg-neutral-500/15 text-neutral-600 dark:text-neutral-300',
            ].join(' ')}
          >
            {useCli ? 'CLI' : 'API'}
          </span>
        )}
        {!offSelected && (
          <span
            aria-hidden
            className={[
              'inline-block w-1.5 h-1.5 rounded-full',
              useCli ? '' : providerDotClasses(activeConfig?.provider),
            ].join(' ')}
            style={useCli ? { backgroundColor: cliDotColor(activeCli) } : undefined}
          />
        )}
        {needsReauth && (
          <span
            aria-hidden
            className="inline-flex items-center justify-center w-3 h-3 rounded-full bg-red-500 text-white text-[8px] font-bold leading-none"
          >
            !
          </span>
        )}
      </span>
      <span className="flex min-w-0 max-w-[160px] flex-col px-1 text-center leading-tight">
        {label.provider && (
          <span className="block w-full truncate text-[10px] uppercase tracking-wide text-neutral-700 dark:text-neutral-300">
            {label.provider}
          </span>
        )}
        {label.model && (
          <span className="block w-full truncate text-xs font-medium">{label.model}</span>
        )}
      </span>
    </span>
  )

  return (
    <>
      {chipEl}
      {editable && open && anchor && (
        <Picker
          anchorEl={anchor}
          onClose={() => setOpen(false)}
          selectedConfigId={activeConfig?.id}
          onPickConfigId={onPick}
          recents={recents}
          onOpenSettings={onOpenSettings}
          getPrice={getPrice}
          useCli={useCli}
          onToggleUseCli={onToggleUseCli}
          enabledClis={enabledClis}
          activeCli={activeCli}
          onPickCli={onPickCli}
          cliModels={cliModels}
          selectedCliModelId={model}
          onPickCliModel={onPickCliModel}
          cliLogins={cliLogins}
          activeCliLogin={activeCliLogin}
          onPickCliLogin={onPickCliLogin}
          recentCliModels={recentCliModels}
          onPickRecentCli={onPickRecentCli}
          cliDisabled={cliDisabled}
          cliDisabledReason={cliDisabledReason}
          cliSwitchError={cliSwitchError}
          authWarning={authWarning}
          note={note}
          effort={effort}
          off={off}
        />
      )}
    </>
  )
}

export default ModelChip
