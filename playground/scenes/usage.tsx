import { useState } from 'react'
import type { UsageRange } from 'thefactory-tools/types'
import {
  usageBreakdownOptions,
  usageEffectiveScope,
  usagePageView,
  usageScopeOptions,
} from 'thefactory-ui/headless'
import type {
  UsageModalCostAggregate,
  UsageModalMessage,
} from '../../src/headless/utils/usageBreakdownTypes'
import type { UsageBreakdownBy, UsageScopeChoice } from '../../src/headless/utils/usagePageTypes'
import type { ModelSpend } from 'thefactory-tools/types'
import { UsageModal } from '../../src/web/compound/UsageModal'
import UsageSettingsView from '../../src/web/compound/settings/UsageSettingsView'
import type { Scene } from '../showcase/types'
import {
  USAGE_EMPTY_VIEW,
  USAGE_PAGE_STATES,
  USAGE_PROJECT_TITLES,
  USAGE_TARGETS,
  usageFixtureView,
  type UsagePageState,
} from './usagePageFixtures'

const noop = () => {}

/** Settings › Usage on fixed views: the switches work, each scope reads its own view. */
function UsagePage({ state }: { state: UsagePageState }) {
  const targets = state.empty ? {} : USAGE_TARGETS
  const [choice, setChoice] = useState<UsageScopeChoice>(state.scope)
  const [range, setRange] = useState<UsageRange>(state.range)
  const [by, setBy] = useState<UsageBreakdownBy>(state.by)
  const scope = usageEffectiveScope(choice, targets)
  const view = state.empty ? USAGE_EMPTY_VIEW : usageFixtureView(scope, range)
  return (
    <div className="w-full max-w-[1060px] rounded-xl border border-(--border-subtle) bg-(--surface-raised) px-6 py-5">
      <UsageSettingsView
        page={usagePageView(view, by, USAGE_PROJECT_TITLES)}
        scopeOptions={usageScopeOptions(targets)}
        scope={scope}
        onScopeChange={setChoice}
        range={range}
        onRangeChange={setRange}
        byOptions={usageBreakdownOptions(scope)}
        onByChange={setBy}
        computing={state.computing ?? false}
        onOpenClis={noop}
        defaultUnpricedOpen={state.unpricedOpen}
      />
    </div>
  )
}

const ledger: UsageModalCostAggregate = {
  chatKey: 'PROJECT:thefactory-ui',
  totalCostUSD: 3.4125,
  totalPromptTokens: 93_100,
  totalCompletionTokens: 25_200,
  totalCachedReadInputTokens: 508_000,
  totalCacheWriteInputTokens: 61_200,
  totalUnpricedTokens: 12_400,
  totalIncludedTokens: 177_300,
  totalListCostUSD: 3.8225,
  breakdown: {
    'anthropic:claude-opus-5': {
      provider: 'anthropic',
      model: 'claude-opus-5',
      billing: 'metered',
      costUSD: 3.4125,
      promptTokens: 42_100,
      completionTokens: 18_900,
      cachedReadInputTokens: 388_000,
      cacheWriteInputTokens: 61_200,
      count: 14,
      listCostUSD: 3.4125,
    },
    'cursor:composer-2.5 (subscription)': {
      provider: 'cursor',
      model: 'composer-2.5',
      label: 'Composer 2.5',
      billing: 'subscription',
      costUSD: 0,
      promptTokens: 51_000,
      completionTokens: 6_300,
      cachedReadInputTokens: 120_000,
      cacheWriteInputTokens: 0,
      count: 9,
      includedTokens: 177_300,
      listCostUSD: 0.41,
      unlistedTokens: 12_400,
      tokensNotReported: true,
      tokenFieldsNotReported: ['cacheRead', 'cacheWrite'],
    },
  },
}

const cliRow = (over: Partial<ModelSpend>): ModelSpend => ({
  provider: 'anthropic',
  model: 'claude-sonnet-5',
  billing: 'metered',
  inputTokens: 1_850,
  outputTokens: 940,
  cacheReadTokens: 42_000,
  cacheWriteTokens: 0,
  costUsd: 0.031,
  listCostUsd: 0.031,
  ...over,
})

const messages: UsageModalMessage[] = [
  {
    role: 'assistant',
    usage: {
      promptTokens: 1_850,
      completionTokens: 940,
      byModel: [
        cliRow({
          tokenFields: { cacheWrite: 'unavailable' },
          incompleteReasons: ['cache-not-reported', 'interrupted'],
        }),
      ],
    },
  },
  {
    role: 'assistant',
    usage: {
      promptTokens: 2_400,
      completionTokens: 0,
      byModel: [
        cliRow({
          model: 'claude-haiku-5',
          inputTokens: 2_400,
          outputTokens: 0,
          cacheReadTokens: 0,
          costUsd: undefined,
          listCostUsd: undefined,
          outputTokensNotReported: true,
          tokenFields: { output: 'unavailable', input: 'derived' },
        }),
      ],
    },
  },
]

const apiTurn: UsageModalMessage = {
  role: 'assistant',
  model: { provider: 'openai', model: 'gpt-5.5' },
  usage: {
    promptTokens: 3_200,
    completionTokens: 410,
    cost: 0.0094,
    tokenFields: { cacheRead: 'unavailable', cacheWrite: 'unavailable' },
    incompleteReasons: ['cache-not-reported'],
  },
}

const knownApiTurn: UsageModalMessage = {
  role: 'assistant',
  model: { provider: 'openai', model: 'gpt-5.5' },
  usage: { promptTokens: 3_200, completionTokens: 410, cost: 0.0094 },
}

const planTurn: UsageModalMessage = {
  role: 'assistant',
  usage: {
    promptTokens: 5_100,
    completionTokens: 720,
    billing: 'subscription',
    cost: 0,
    byModel: [
      cliRow({
        provider: 'cursor',
        model: 'composer-2.5',
        label: 'Composer 2.5',
        billing: 'subscription',
        inputTokens: 5_100,
        outputTokens: 720,
        cacheReadTokens: 48_000,
        costUsd: 0,
        listCostUsd: 0.0061,
      }),
    ],
  },
}

const { cost: _cost, ...unpricedUsage } = apiTurn.usage!

const unpricedTurn: UsageModalMessage = { ...apiTurn, usage: unpricedUsage }

const noPrice = async () => undefined

export const USAGE_SCENES: Scene[] = [
  {
    id: 'usage-settings',
    title: 'Usage',
    component: 'UsageSettingsView',
    group: 'Settings',
    kind: 'screen',
    wide: true,
    description:
      'Settings › Usage: every LLM call over a scope and range. Tiles for spent, billed per token, plans, included in plans (≈ list price) and calls; the plan chips; why some calls have no price; one table broken down by what it was, project, model & CLI, or over time.',
    states: USAGE_PAGE_STATES.map((state) => ({
      id: state.id,
      title: state.title,
      description: state.description,
      render: () => <UsagePage state={state} />,
    })),
  },
  {
    id: 'usage-modal-provenance',
    title: 'Usage modal: charge and missing counts',
    component: 'UsageModal',
    group: 'Chat',
    description:
      'The usage modal’s Charge column says how sure each charge is; a Charged figure that is not known reads $?, never $0, and the lines under a row say why and name what its counts lack — a cache count never reported, an output never reported, an estimate.',
    states: [
      {
        id: 'api-turn',
        title: 'An API turn’s known charge',
        overlay: true,
        description:
          'The look-alike the $? states differ from: a stated charge in dollars, no reason under the row.',
        render: () => (
          <UsageModal isOpen onClose={() => {}} messages={[knownApiTurn]} getPrice={noPrice} />
        ),
      },
      {
        id: 'plan-and-api',
        title: 'A plan’s charge and an API turn’s gaps',
        overlay: true,
        description:
          'A plan turn reads $?, never $0, with “On your Cursor subscription” under its row; an API turn that never reported its cache counts is short and its charge unknown.',
        render: () => (
          <UsageModal isOpen onClose={() => {}} messages={[planTurn, apiTurn]} getPrice={noPrice} />
        ),
      },
      {
        id: 'no-known-price',
        title: 'A turn with no known price',
        overlay: true,
        description:
          'A metered turn with no stored charge and no price reads $?, with “No known price for 3,610 tokens” under its row.',
        render: () => (
          <UsageModal isOpen onClose={() => {}} messages={[unpricedTurn]} getPrice={noPrice} />
        ),
      },
      {
        id: 'charge-and-gaps',
        title: 'Charge status and missing counts',
        overlay: true,
        render: () => (
          <UsageModal
            isOpen
            onClose={() => {}}
            messages={messages}
            chatKey={ledger.chatKey}
            getPrice={noPrice}
            getCost={async () => ledger}
          />
        ),
      },
    ],
  },
]
