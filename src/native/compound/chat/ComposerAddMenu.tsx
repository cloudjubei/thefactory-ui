import { useState, type ReactNode } from 'react'
import { Pressable, Text, View } from 'react-native'
import { appPointingChoices } from '../../../headless/utils/appNotes'
import { APP_POINTING_TEXT } from '../../../headless/utils/appNotesConstants'
import type { AppPointingProject } from '../../../headless/utils/appNotesTypes'
import { nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { IconAttach, IconChevronLeft, IconGlobe, IconMonitor, IconPlus } from '../../icons'
import BottomSheet from '../../primitives/BottomSheet'

export interface ComposerAddMenuProps {
  onAttachFile?: () => void
  /** With `projects`, called with the project the person chose. */
  onPointAtApp?: (projectId?: string) => void
  appName?: string
  onOpenWebsite?: (projectId?: string) => void
  /** A group or Overseer chat's projects: each pointing entry asks which one first, unless there is only one. */
  projects?: readonly AppPointingProject[]
}

type Kind = 'app' | 'website'

/**
 * The composer's + : a sheet with Attach a file, Point at the app and Open a website; in a group or
 * Overseer chat, which project, in the same sheet. Native peer of web's `ComposerAddMenu`.
 */
export default function ComposerAddMenu({
  onAttachFile,
  onPointAtApp,
  appName,
  onOpenWebsite,
  projects,
}: ComposerAddMenuProps) {
  const { theme } = useNativeTheme()
  const [open, setOpen] = useState(false)
  const [choosing, setChoosing] = useState<Kind | null>(null)
  const choices = appPointingChoices(projects, appName)
  const close = () => {
    setOpen(false)
    setChoosing(null)
  }
  const item = (
    icon: ReactNode,
    label: string,
    hint: string | undefined,
    onPress?: () => void,
    key: string = label,
  ) => (
    <Pressable
      key={key}
      accessibilityRole="menuitem"
      accessibilityLabel={label}
      disabled={!onPress}
      onPress={onPress}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: nativeSpace[5],
        minHeight: 48,
        paddingHorizontal: nativeSpace[4],
        opacity: onPress ? 1 : 0.4,
      }}
    >
      {icon}
      <View>
        <Text style={{ fontSize: 15, fontWeight: hint ? '600' : '400', color: theme.text.primary }}>
          {label}
        </Text>
        {hint ? <Text style={{ fontSize: 12, color: theme.text.muted }}>{hint}</Text> : null}
      </View>
    </Pressable>
  )
  const choose = (action?: () => void) =>
    action
      ? () => {
          close()
          action()
        }
      : undefined
  const start = (kind: Kind, action?: (projectId?: string) => void) => {
    if (!action) return undefined
    const offered = kind === 'app' ? choices.app : choices.website
    if (!offered) return choose(() => action())
    const only = offered.length === 1 ? offered[0] : undefined
    return only ? choose(() => action(only.id)) : () => setChoosing(kind)
  }
  const pointAtApp = choices.app?.length === 0 ? undefined : onPointAtApp
  const openWebsite = choices.website?.length === 0 ? undefined : onOpenWebsite
  const chosen = choosing === 'app' ? onPointAtApp : onOpenWebsite
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={APP_POINTING_TEXT.add}
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(true)}
        style={{
          width: 44,
          height: 44,
          borderRadius: 10,
          borderWidth: 1,
          borderColor: theme.border.default,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: theme.surface.raised,
        }}
      >
        <IconPlus size={18} color={theme.text.secondary} />
      </Pressable>
      <BottomSheet isOpen={open} onClose={close}>
        {choosing ? (
          <View accessibilityRole="menu" style={{ paddingBottom: nativeSpace[6] }}>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: nativeSpace[3],
                paddingHorizontal: nativeSpace[3],
                paddingBottom: nativeSpace[3],
              }}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={APP_POINTING_TEXT.back}
                onPress={() => setChoosing(null)}
                style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
              >
                <IconChevronLeft size={20} color={theme.text.secondary} />
              </Pressable>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 16, fontWeight: '600', color: theme.text.primary }}>
                  {APP_POINTING_TEXT.chooseProject}
                </Text>
                <Text style={{ fontSize: 12, color: theme.text.muted }}>
                  {APP_POINTING_TEXT.chooseProjectHint}
                </Text>
              </View>
            </View>
            {(choosing === 'app' ? choices.app : choices.website)?.map((project) =>
              item(
                null,
                choosing === 'app' ? APP_POINTING_TEXT.appOf(project.title) : project.title,
                undefined,
                choose(() => chosen?.(project.id)),
                project.id,
              ),
            )}
          </View>
        ) : (
          <View accessibilityRole="menu" style={{ paddingBottom: nativeSpace[6] }}>
            {item(
              <IconAttach size={18} />,
              APP_POINTING_TEXT.attachFile,
              undefined,
              choose(onAttachFile),
            )}
            {pointAtApp
              ? item(
                  <IconMonitor size={18} />,
                  APP_POINTING_TEXT.pointAtApp,
                  APP_POINTING_TEXT.pointAtAppHint(choices.appName),
                  start('app', pointAtApp),
                )
              : null}
            {openWebsite
              ? item(
                  <IconGlobe size={18} />,
                  APP_POINTING_TEXT.openWebsite,
                  APP_POINTING_TEXT.openWebsiteHint,
                  start('website', openWebsite),
                )
              : null}
          </View>
        )}
      </BottomSheet>
    </>
  )
}
