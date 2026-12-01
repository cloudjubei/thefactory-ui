import { Text, View } from 'react-native'
import { DEPLOYMENT_STEP_KINDS } from 'thefactory-tools/constants'
import type { DeploymentStepKind } from 'thefactory-tools/types'
import {
  DEPLOYMENT_ADD_STEP,
  DEPLOYMENT_CANCEL_EDIT,
  DEPLOYMENT_FLAG_CONFIRM,
  DEPLOYMENT_FLAG_FIX,
  DEPLOYMENT_FLAG_OPTIONAL,
  DEPLOYMENT_KIND_LABEL,
  DEPLOYMENT_MOVE_DOWN,
  DEPLOYMENT_MOVE_UP,
  DEPLOYMENT_REMOVE_STEP,
  DEPLOYMENT_SAVE_RECIPE,
  DEPLOYMENT_STEP_LABEL_FIELD,
  type UseDeploymentRecipeDraft,
} from '../../../headless'
import { nativeFontFamilies, nativeRadii } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { IconArrowDown, IconArrowUp, IconDelete } from '../../icons'
import { Button } from '../../primitives/Button'
import { Input } from '../../primitives/Input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../primitives/Select'
import { Switch } from '../../primitives/Switch'

export type DeploymentRecipeEditorProps = {
  draft: UseDeploymentRecipeDraft
}

/** Native peer of web's `DeploymentRecipeEditor`: the recipe's steps to edit in place. */
export default function DeploymentRecipeEditor({ draft }: DeploymentRecipeEditorProps) {
  const { theme, status } = useNativeTheme()
  const problems = (list: readonly string[]) =>
    list.length === 0 ? null : (
      <View style={{ gap: 2 }}>
        {list.map((p) => (
          <Text key={p} style={{ fontSize: 12, color: status.stuck.softFg }}>
            {p}
          </Text>
        ))}
      </View>
    )
  return (
    <View style={{ gap: 10 }}>
      {draft.steps.map((step, index) => (
        <View
          key={step.id}
          style={{
            gap: 8,
            padding: 12,
            borderWidth: 1,
            borderRadius: nativeRadii[3],
            borderColor: step.problems.length > 0 ? status.stuck.softBorder : theme.border.subtle,
            backgroundColor: theme.surface.raised,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Text style={{ fontSize: 11, color: theme.text.muted }}>{step.number}</Text>
            <View style={{ flex: 1 }}>
              <Select
                value={step.kind}
                onValueChange={(kind) => draft.setKind(index, kind as DeploymentStepKind)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DEPLOYMENT_STEP_KINDS.map((kind) => (
                    <SelectItem key={kind} value={kind}>
                      {DEPLOYMENT_KIND_LABEL[kind]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </View>
            <Button
              variant="ghost"
              size="icon"
              accessibilityLabel={DEPLOYMENT_MOVE_UP}
              disabled={index === 0}
              onPress={() => draft.move(index, -1)}
            >
              <IconArrowUp size={16} color={theme.text.secondary} />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              accessibilityLabel={DEPLOYMENT_MOVE_DOWN}
              disabled={index === draft.steps.length - 1}
              onPress={() => draft.move(index, 1)}
            >
              <IconArrowDown size={16} color={theme.text.secondary} />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              accessibilityLabel={DEPLOYMENT_REMOVE_STEP}
              onPress={() => draft.remove(index)}
            >
              <IconDelete size={16} color={theme.text.secondary} />
            </Button>
          </View>
          <Input
            size="sm"
            accessibilityLabel={DEPLOYMENT_STEP_LABEL_FIELD}
            placeholder={DEPLOYMENT_STEP_LABEL_FIELD}
            value={step.label}
            onChangeText={(text) => draft.setField(index, 'label', text)}
          />
          {step.fields.map((field) => (
            <View key={field.key} style={{ gap: 4 }}>
              <Text style={{ fontSize: 11, color: theme.text.muted }}>{field.label}</Text>
              <Input
                size="sm"
                placeholder={field.placeholder}
                value={field.value}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType={field.key === 'timeoutMinutes' ? 'number-pad' : 'default'}
                style={field.mono ? { fontFamily: nativeFontFamilies.mono } : undefined}
                onChangeText={(text) => draft.setField(index, field.key, text)}
              />
            </View>
          ))}
          <Switch
            checked={step.optional}
            onCheckedChange={(on) => draft.setFlag(index, 'optional', on)}
            label={DEPLOYMENT_FLAG_OPTIONAL}
          />
          {step.takesFixWithAgent ? (
            <Switch
              checked={step.fixWithAgent}
              onCheckedChange={(on) => draft.setFlag(index, 'fixWithAgent', on)}
              label={DEPLOYMENT_FLAG_FIX}
            />
          ) : null}
          {step.takesConfirm ? (
            <Switch
              checked={step.confirm}
              onCheckedChange={(on) => draft.setFlag(index, 'confirm', on)}
              label={DEPLOYMENT_FLAG_CONFIRM}
            />
          ) : null}
          {problems(step.problems)}
        </View>
      ))}
      {problems(draft.recipeProblems)}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
        <Button variant="ghost" size="sm" onPress={draft.add}>
          {DEPLOYMENT_ADD_STEP}
        </Button>
        <View style={{ flex: 1 }} />
        <Button variant="secondary" size="sm" disabled={draft.saving} onPress={draft.cancel}>
          {DEPLOYMENT_CANCEL_EDIT}
        </Button>
        <Button size="sm" loading={draft.saving} onPress={() => void draft.save()}>
          {DEPLOYMENT_SAVE_RECIPE}
        </Button>
      </View>
    </View>
  )
}
