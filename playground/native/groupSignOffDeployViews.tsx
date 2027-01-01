import { useState } from 'react'
import { ScrollView, View } from 'react-native'
import { groupSignOffScreen, type GroupSignOffDecision } from 'thefactory-ui/headless'
import GroupSignOff from '../../src/native/compound/process/signoff/GroupSignOff'
import { useNativeTheme } from '../../src/native/hooks/useNativeTheme'
import {
  DEPLOY_OUTPUT_ACTIONS,
  afterApproval,
  beforeApproval,
  deployBoardState,
  deployNameOf,
  type DeployProgress,
  type DeployRecipes,
} from '../scenes/groupSignOffDeployFixtures'
import type { NativeView } from './views'

function Board({
  recipes,
  approved,
  progress,
}: {
  recipes: DeployRecipes
  approved?: Pick<GroupSignOffDecision, 'deployLegIds'>
  progress?: DeployProgress
}) {
  const { theme } = useNativeTheme()
  const [decided, setDecided] = useState(approved)
  const view = decided ? afterApproval(recipes, decided, progress) : beforeApproval(recipes)
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.surface.base }}
      contentContainerStyle={{ paddingBottom: 24 }}
    >
      <View style={{ width: 390, maxWidth: '100%', padding: 12, gap: 12 }}>
        <GroupSignOff
          screen={groupSignOffScreen(view, deployBoardState(), deployNameOf)}
          outputs={[]}
          outputActions={DEPLOY_OUTPUT_ACTIONS}
          onDecide={async (decision) => {
            if (decision.choice !== 'approve') return false
            setDecided({
              ...(decision.deployLegIds ? { deployLegIds: decision.deployLegIds } : {}),
            })
            return true
          }}
          onRetry={async () => false}
          onOpenRun={() => undefined}
          onOpenDeployments={() => undefined}
          renderEvidence={() => null}
        />
      </View>
    </ScrollView>
  )
}

const BOTH = { deployLegIds: ['acme-be', 'acme-ios'] }

/**
 * The deploy tick on a group sign-off, on a phone. `?state=before` has the
 * tick off; Approve follows on with what was ticked. `after` is approved with
 * the tick on and shows Deploying under the pull requests; `after-waiting`,
 * `after-deployed`, `after-failed` and `after-mixed` show each repo's deploy
 * as it stands, a failure with its reason; `after-unticked`
 * was approved without; `no-recipe` shows no tick.
 */
export const GROUP_SIGN_OFF_DEPLOY_VIEWS: NativeView[] = [
  {
    id: 'group-sign-off-deploy',
    title: 'Deploy the latest build from the sign-off',
    render: (address) => {
      const state = address.get('state') ?? 'before'
      if (state === 'after') return <Board key={state} recipes="two" approved={BOTH} />
      if (
        state === 'after-waiting' ||
        state === 'after-deployed' ||
        state === 'after-failed' ||
        state === 'after-mixed'
      ) {
        const progress = state.slice('after-'.length) as DeployProgress
        return <Board key={state} recipes="two" approved={BOTH} progress={progress} />
      }
      if (state === 'after-unticked') return <Board key={state} recipes="two" approved={{}} />
      if (state === 'no-recipe') return <Board key={state} recipes="none" />
      return <Board key="before" recipes="two" />
    },
  },
]
