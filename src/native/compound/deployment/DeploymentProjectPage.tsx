import { useState, type ReactNode } from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'
import {
  DEPLOYMENT_ADD_STEP,
  DEPLOYMENT_CURRENT_HEADING,
  DEPLOYMENT_EDIT_RECIPE,
  DEPLOYMENT_EMPTY_RECIPE,
  DEPLOYMENT_HIDE_RECIPE,
  DEPLOYMENT_RECIPE_COUNT,
  DEPLOYMENT_RECIPE_HEADING,
  DEPLOYMENT_RECIPE_INTRO,
  DEPLOYMENT_SHOW_RECIPE,
  type LaunchModelChipSlot,
  type UseDeploymentRecipeDraft,
  type UseProjectDeployment,
} from '../../../headless'
import { nativeRadii } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import Alert from '../../primitives/Alert'
import { Button } from '../../primitives/Button'
import { Switch } from '../../primitives/Switch'
import DeploymentPastList from './DeploymentPastList'
import DeploymentRecipeEditor from './DeploymentRecipeEditor'
import DeploymentReleasePick from './DeploymentReleasePick'
import DeploymentRestart from './DeploymentRestart'
import DeploymentRunPanel from './DeploymentRunPanel'
import DeploymentSignInAsk from './DeploymentSignInAsk'
import DeploymentStepList from './DeploymentStepList'
import DeploymentStopDialog from './DeploymentStopDialog'

export type DeploymentProjectPageProps = {
  deployment: UseProjectDeployment
  draft: UseDeploymentRecipeDraft
  renderModelChip?: (slot: LaunchModelChipSlot) => ReactNode
  /** A past deployment, pushed as its own screen. */
  runId?: string
  onOpenRun: (runId: string) => void
}

/** Native peer of web's `DeploymentProjectPage`: design B's step list on a phone. */
export default function DeploymentProjectPage({
  deployment,
  draft,
  renderModelChip,
  runId,
  onOpenRun,
}: DeploymentProjectPageProps) {
  const { theme } = useNativeTheme()
  const [recipeShown, setRecipeShown] = useState(false)
  const { page } = deployment
  const opened = runId ? deployment.runView(runId) : undefined
  const stop = deployment.stopAsked
  const heading = (text: string) => (
    <Text style={{ fontSize: 15, fontWeight: '600', color: theme.text.primary }}>{text}</Text>
  )
  const editButton = !draft.editing ? (
    <Button variant="ghost" size="sm" onPress={draft.begin}>
      {page.hasRecipe ? DEPLOYMENT_EDIT_RECIPE : DEPLOYMENT_ADD_STEP}
    </Button>
  ) : null
  const recipeBody = draft.editing ? (
    <DeploymentRecipeEditor draft={draft} />
  ) : page.hasRecipe ? (
    <View style={{ gap: 12 }}>
      {page.signInAsk && !page.recipeFolded ? (
        <DeploymentSignInAsk {...page.signInAsk} onDismiss={deployment.dismissSignInAsk} />
      ) : null}
      <DeploymentStepList
        rows={page.recipe.steps}
        renderControl={(row) =>
          row.optional ? (
            <Switch
              checked={row.state !== 'skipped'}
              onCheckedChange={() => deployment.toggleSkip(row.id)}
              accessibilityLabel={row.title}
            />
          ) : (
            <View />
          )
        }
        renderBody={(row) =>
          page.recipe.release && row.id === page.recipe.release.stepId ? (
            <DeploymentReleasePick release={page.recipe.release} onChange={deployment.setRelease} />
          ) : null
        }
      />
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'flex-end',
          gap: 8,
        }}
      >
        {renderModelChip ? renderModelChip(deployment.modelChip) : null}
        {page.recipe.blocked ? (
          <Text style={{ fontSize: 12, color: theme.text.muted }}>{page.recipe.blocked}</Text>
        ) : null}
        <Button
          variant="run"
          disabled={!page.recipe.canStart}
          onPress={() => void deployment.start()}
        >
          {page.recipe.startLabel}
        </Button>
      </View>
    </View>
  ) : (
    <View
      style={{
        borderWidth: 1,
        borderStyle: 'dashed',
        borderColor: theme.border.default,
        borderRadius: nativeRadii[3],
        padding: 14,
      }}
    >
      <Text style={{ fontSize: 13, color: theme.text.muted }}>{DEPLOYMENT_EMPTY_RECIPE}</Text>
    </View>
  )

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ padding: 12, gap: 20 }}
    >
      {deployment.error ? (
        <Alert variant="error" onDismiss={deployment.dismissError}>
          {deployment.error}
        </Alert>
      ) : null}
      {runId ? (
        opened ? (
          <DeploymentRunPanel run={opened} actions={deployment} />
        ) : null
      ) : (
        <>
          {page.current ? (
            <View style={{ gap: 8 }}>
              {heading(DEPLOYMENT_CURRENT_HEADING)}
              <DeploymentRunPanel run={page.current} actions={deployment} />
              {page.restart ? (
                <DeploymentRestart
                  restart={page.restart}
                  modelChip={deployment.modelChip}
                  {...(renderModelChip ? { renderModelChip } : {})}
                  onToggleSkip={(stepId) =>
                    deployment.toggleRestartSkip(page.restart!.projectId, stepId)
                  }
                  onStart={() => void deployment.restart(page.restart!.runId)}
                />
              ) : null}
              {page.signInAsk && page.recipeFolded ? (
                <DeploymentSignInAsk {...page.signInAsk} onDismiss={deployment.dismissSignInAsk} />
              ) : null}
            </View>
          ) : null}
          {page.recipeFolded ? (
            <View
              style={{
                gap: 12,
                padding: 14,
                borderWidth: 1,
                borderColor: theme.border.subtle,
                borderRadius: nativeRadii[3],
                backgroundColor: theme.surface.raised,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setRecipeShown((shown) => !shown)}
                  style={{ flex: 1, flexDirection: 'row', justifyContent: 'space-between' }}
                >
                  <Text style={{ fontSize: 13, fontWeight: '600', color: theme.text.primary }}>
                    {DEPLOYMENT_RECIPE_COUNT(page.recipe.stepCount)}
                  </Text>
                  <Text style={{ fontSize: 11, color: theme.text.muted }}>
                    {recipeShown || draft.editing ? DEPLOYMENT_HIDE_RECIPE : DEPLOYMENT_SHOW_RECIPE}
                  </Text>
                </Pressable>
                {recipeShown ? editButton : null}
              </View>
              {recipeShown || draft.editing ? recipeBody : null}
            </View>
          ) : (
            <View style={{ gap: 8 }}>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                {heading(DEPLOYMENT_RECIPE_HEADING)}
                {editButton}
              </View>
              <Text style={{ fontSize: 12, color: theme.text.muted }}>
                {DEPLOYMENT_RECIPE_INTRO}
              </Text>
              {recipeBody}
            </View>
          )}
          <DeploymentPastList rows={page.past} onOpen={onOpenRun} />
        </>
      )}
      <DeploymentStopDialog
        asked={stop ? { title: stop.title, step: stop.progress, runId: stop.id } : undefined}
        onKeepGoing={deployment.cancelStop}
        onStop={(id) => void deployment.confirmStop(id)}
      />
    </ScrollView>
  )
}
