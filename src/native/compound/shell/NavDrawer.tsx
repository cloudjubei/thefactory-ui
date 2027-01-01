import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  Animated,
  BackHandler,
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from 'react-native'
import {
  nativeMotion,
  nativePalette,
  nativeRadii,
  nativeShadows,
  nativeSpace,
  nativeZIndex,
} from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import type { NavRowIndicator } from '../../../headless/utils/navIndicatorTypes'
import { navRowTitle } from '../../../headless/utils/navIndicator'
import { inkBadgeLook } from '../../../headless/utils/inkBadge'
import type { InkBadgeLook } from '../../../headless/utils/inkBadgeTypes'
import {
  DEFAULT_APP_SETTINGS,
  DEFAULT_NOTIFICATION_PREFS,
  type BadgeColor,
  type BadgeColorCategory,
} from '../../../headless/types/settings'
import { IconChevronDown, IconChevronRight, IconFolder, IconFolderOpen } from '../../icons'
import NavIndicator from './NavIndicator'
import { GROUP_REFERENCE_ONLY_COPY } from '../../../headless/utils/groupReferenceOnlyConstants'
import ToneBadge from '../chips/ToneBadge'

type BadgeColors = Readonly<Record<BadgeColorCategory, BadgeColor>>

export interface NavDrawerItem {
  key: string
  label: string
  /** Pre-resolved icon node — the host maps `NavIconKey` to its icon set. */
  icon?: ReactNode
  active?: boolean
  /** Trailing indicator, resolved by the headless `navRowIndicator` family. */
  indicator?: NavRowIndicator
  /** Stable handle for UI-test tooling (Android resource-id / iOS accessibilityIdentifier). */
  testID?: string
  /** A group member agents read but never change in its group: a Reference only chip by its name. */
  referenceOnly?: boolean
  onPress: () => void
}

export interface NavDrawerGroup {
  key: string
  label: string
  icon?: ReactNode
  active?: boolean
  /** Selecting the group itself (navigates to the group). */
  onPress: () => void
  /** Member projects; when non-empty the row becomes an expandable folder. */
  projects: NavDrawerItem[]
  /** Shown when the row is flat (SCOPE) or the folder is COLLAPSED —
   *  typically the rollup of the group + its member projects. */
  indicator?: NavRowIndicator
  /** Shown when an expandable folder is OPEN — typically the group's OWN
   *  state only (member projects show their own rows). */
  openIndicator?: NavRowIndicator
}

export interface NavDrawerProps {
  open: boolean
  onClose: () => void
  /** At the very top, above the brand — the Dev / Template switch of an open template. */
  topSlot?: ReactNode
  /** Brand / title shown at the top of the drawer. */
  title?: string
  /** Optional brand mark rendered left of the title (the app icon). */
  logo?: ReactNode
  /** The first row, above the nav section in every scope — the Assistant. */
  leadItem?: NavDrawerItem
  /** Pinned nav section (shell tabs or group tabs). */
  navItems?: NavDrawerItem[]
  /** Ungrouped projects, listed above the groups. */
  projects?: NavDrawerItem[]
  /** Project groups, rendered as expandable folders. */
  groups?: NavDrawerGroup[]
  /** Section label above the projects list. Default `"Projects"`. */
  projectsLabel?: string
  /** Optional action in the projects section header (e.g. a "Manage" button). */
  projectsHeaderAction?: ReactNode
  /** Shown when there are no projects and no groups. */
  projectsEmptyLabel?: string
  /** Pinned bottom row — typically Settings. */
  footerItem?: NavDrawerItem
  /** Per-category indicator colours (`settings.notifications.badgeColors`). */
  badgeColors?: BadgeColors
  /** The person's badge look (`inkBadgeLook(settings.userPreferences)`). */
  badgeLook?: InkBadgeLook
  /** Safe-area insets supplied by the host (avoids a safe-area dependency here). */
  topInset?: number
  bottomInset?: number
}

const DEFAULT_BADGE_LOOK = inkBadgeLook(DEFAULT_APP_SETTINGS.userPreferences)

const MAX_WIDTH = 320
const WIDTH_FRACTION = 0.86

/**
 * Left-sliding navigation drawer — the native peer of the web `Sidebar`. The
 * structural model (`SHELL_TAB_DEFS`, `splitGroupsAndProjects`, …) lives in
 * `thefactory-ui/headless`; this component is pure presentation and receives
 * pre-resolved rows + callbacks from the host.
 */
export default function NavDrawer({
  open,
  onClose,
  topSlot,
  title,
  logo,
  leadItem,
  navItems,
  projects,
  groups,
  projectsLabel = 'Projects',
  projectsHeaderAction,
  projectsEmptyLabel = 'No projects yet.',
  footerItem,
  badgeColors = DEFAULT_NOTIFICATION_PREFS.badgeColors,
  badgeLook = DEFAULT_BADGE_LOOK,
  topInset = 0,
  bottomInset = 0,
}: NavDrawerProps) {
  const { theme } = useNativeTheme()
  const { width: screenWidth } = useWindowDimensions()
  const panelWidth = Math.min(MAX_WIDTH, Math.round(screenWidth * WIDTH_FRACTION))
  const anim = useRef(new Animated.Value(0)).current
  // Two-step mount: the drawer stays rendered through its close animation so
  // it slides out smoothly. An RNModal unmounts on `visible=false` and
  // vanishes in a single frame (the flash); an in-tree overlay also avoids
  // the native modal present/dismiss cost that stutters against a screen
  // push. Mirrors web `Sidebar`'s `drawerRender` / `drawerShown` pair.
  const [rendered, setRendered] = useState(open)

  useEffect(() => {
    if (open) setRendered(true)
  }, [open])

  useEffect(() => {
    if (!rendered) return
    Animated.timing(anim, {
      toValue: open ? 1 : 0,
      duration: open ? nativeMotion.normal : nativeMotion.fast,
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished && !open) setRendered(false)
    })
  }, [open, rendered, anim])

  // Android hardware back closes the drawer instead of popping a screen.
  useEffect(() => {
    if (!rendered) return
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!open) return false
      onClose()
      return true
    })
    return () => sub.remove()
  }, [rendered, open, onClose])

  const hasProjects = (projects?.length ?? 0) > 0 || (groups?.length ?? 0) > 0

  if (!rendered) return null

  return (
    <View
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: nativeZIndex.modal,
      }}
    >
      <Animated.View
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: '#000',
          opacity: anim.interpolate({ inputRange: [0, 1], outputRange: [0, 0.45] }),
        }}
      />
      <Pressable
        accessibilityLabel="Dismiss menu"
        onPress={onClose}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
      />
      <Animated.View
        style={{
          width: panelWidth,
          height: '100%',
          backgroundColor: theme.surface.base,
          borderRightWidth: 1,
          borderRightColor: theme.border.subtle,
          ...nativeShadows[3],
          transform: [
            {
              translateX: anim.interpolate({
                inputRange: [0, 1],
                outputRange: [-panelWidth, 0],
              }),
            },
          ],
        }}
      >
        {topSlot ? (
          <View
            style={{ paddingTop: topInset + nativeSpace[3], paddingHorizontal: nativeSpace[4] }}
          >
            {topSlot}
          </View>
        ) : null}
        <View
          style={{
            paddingTop: (topSlot ? 0 : topInset) + nativeSpace[3],
            paddingBottom: nativeSpace[3],
            paddingHorizontal: nativeSpace[4],
            borderBottomWidth: 1,
            borderBottomColor: theme.border.subtle,
            flexDirection: 'row',
            alignItems: 'center',
            gap: nativeSpace[3],
          }}
        >
          {logo}
          <Text
            numberOfLines={1}
            style={{
              flex: 1,
              fontSize: 17,
              fontWeight: '700',
              color: theme.text.primary,
            }}
          >
            {title ?? 'Overseer'}
          </Text>
        </View>

        {leadItem ? (
          <View style={{ paddingHorizontal: nativeSpace[2], paddingTop: nativeSpace[2] }}>
            <Row item={leadItem} badgeColors={badgeColors} look={badgeLook} />
          </View>
        ) : null}
        {leadItem && (navItems?.length ?? 0) > 0 ? <Divider /> : null}

        {/* Fixed nav section — only the projects list below scrolls, matching
            web's `Sidebar` (nav rows `shrink-0`, projects `overflow-auto`). */}
        {navItems && navItems.length > 0 ? (
          <View style={{ paddingHorizontal: nativeSpace[2], paddingTop: nativeSpace[2] }}>
            {navItems.map((item) => (
              <Row key={item.key} item={item} badgeColors={badgeColors} look={badgeLook} />
            ))}
          </View>
        ) : null}

        {leadItem || (navItems?.length ?? 0) > 0 ? <Divider /> : null}

        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: nativeSpace[4],
            paddingTop: leadItem || (navItems?.length ?? 0) > 0 ? nativeSpace[1] : nativeSpace[3],
            paddingBottom: nativeSpace[1],
          }}
        >
          <Text
            style={{
              fontSize: 11,
              fontWeight: '600',
              letterSpacing: 0.6,
              textTransform: 'uppercase',
              color: theme.text.muted,
            }}
          >
            {projectsLabel}
          </Text>
          {projectsHeaderAction}
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{
            paddingHorizontal: nativeSpace[2],
            paddingBottom: nativeSpace[2],
          }}
          showsVerticalScrollIndicator={false}
        >
          {!hasProjects ? (
            <Text
              style={{
                paddingHorizontal: nativeSpace[2],
                paddingVertical: nativeSpace[2],
                fontSize: 14,
                color: theme.text.muted,
              }}
            >
              {projectsEmptyLabel}
            </Text>
          ) : null}
          {projects?.map((item) => (
            <Row key={item.key} item={item} badgeColors={badgeColors} look={badgeLook} />
          ))}
          {groups?.map((group) => (
            <GroupFolder key={group.key} group={group} badgeColors={badgeColors} look={badgeLook} />
          ))}
        </ScrollView>

        {footerItem ? (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              paddingHorizontal: nativeSpace[2],
              paddingTop: nativeSpace[1],
              paddingBottom: bottomInset + nativeSpace[1],
              borderTopWidth: 1,
              borderTopColor: theme.border.subtle,
            }}
          >
            <View style={{ flex: 1 }}>
              <Row item={footerItem} badgeColors={badgeColors} look={badgeLook} />
            </View>
          </View>
        ) : null}
      </Animated.View>
    </View>
  )
}

function Divider() {
  const { theme } = useNativeTheme()
  return (
    <View
      style={{
        height: 1,
        backgroundColor: theme.border.subtle,
        marginVertical: nativeSpace[2],
        marginHorizontal: nativeSpace[4],
      }}
    />
  )
}

function Row({
  item,
  badgeColors,
  look,
  indent = false,
  trailing,
}: {
  item: NavDrawerItem
  badgeColors: BadgeColors
  look: InkBadgeLook
  indent?: boolean
  trailing?: ReactNode
}) {
  const { theme } = useNativeTheme()
  return (
    <Pressable
      onPress={item.onPress}
      testID={item.testID}
      accessibilityRole="button"
      accessibilityLabel={navRowTitle(item.label, item.indicator ?? { kind: 'none' })}
      accessibilityState={{ selected: !!item.active }}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: nativeSpace[3],
        minHeight: 44,
        paddingVertical: nativeSpace[2],
        paddingRight: nativeSpace[2],
        paddingLeft: indent ? nativeSpace[10] : nativeSpace[3],
        borderRadius: nativeRadii[2],
        backgroundColor: item.active
          ? nativePalette.brand[50]
          : pressed
            ? theme.surface.hover
            : 'transparent',
      })}
    >
      <View style={{ width: 22, alignItems: 'center' }}>{item.icon}</View>
      <Text
        numberOfLines={1}
        style={{
          flex: 1,
          fontSize: 15,
          fontWeight: item.active ? '600' : '400',
          color: item.active ? nativePalette.brand[700] : theme.text.primary,
        }}
      >
        {item.label}
      </Text>
      {item.referenceOnly ? (
        <ToneBadge tone="empty" label={GROUP_REFERENCE_ONLY_COPY.label} />
      ) : null}
      {item.indicator ? (
        <NavIndicator indicator={item.indicator} badgeColors={badgeColors} look={look} />
      ) : null}
      {trailing}
    </Pressable>
  )
}

function GroupFolder({
  group,
  badgeColors,
  look,
}: {
  group: NavDrawerGroup
  badgeColors: BadgeColors
  look: InkBadgeLook
}) {
  const { theme } = useNativeTheme()
  const [open, setOpen] = useState(() => group.projects.some((p) => p.active))

  // SCOPE groups (and any group with no member projects) are flat rows — no
  // expander, nothing to expand into.
  if (group.projects.length === 0) {
    return (
      <Row
        item={{
          key: group.key,
          label: group.label,
          icon: group.icon,
          active: group.active,
          onPress: group.onPress,
          indicator: group.indicator,
        }}
        badgeColors={badgeColors}
        look={look}
      />
    )
  }

  const toggle = () => setOpen((v) => !v)
  const headerIndicator = open ? group.openIndicator : group.indicator
  return (
    <View>
      {/* The folder icon and the right-hand chevron both toggle open/closed;
          the label selects (navigates to) the group. */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          minHeight: 44,
          borderRadius: nativeRadii[2],
          backgroundColor: group.active ? nativePalette.brand[50] : 'transparent',
        }}
      >
        <Pressable
          onPress={toggle}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel={open ? `Collapse ${group.label}` : `Expand ${group.label}`}
          style={{
            paddingLeft: nativeSpace[3],
            paddingRight: nativeSpace[2],
            paddingVertical: nativeSpace[2],
          }}
        >
          {open ? (
            <IconFolderOpen size={22} color={theme.text.secondary} />
          ) : (
            <IconFolder size={22} color={theme.text.secondary} />
          )}
        </Pressable>
        <Pressable
          onPress={group.onPress}
          accessibilityRole="button"
          accessibilityLabel={navRowTitle(group.label, headerIndicator ?? { kind: 'none' })}
          accessibilityState={{ selected: !!group.active }}
          style={{ flex: 1, paddingVertical: nativeSpace[2] }}
        >
          <Text
            numberOfLines={1}
            style={{
              fontSize: 15,
              fontWeight: group.active ? '600' : '400',
              color: group.active ? nativePalette.brand[700] : theme.text.primary,
            }}
          >
            {group.label}
          </Text>
        </Pressable>
        {headerIndicator && headerIndicator.kind !== 'none' ? (
          <View style={{ paddingHorizontal: nativeSpace[1] }}>
            <NavIndicator indicator={headerIndicator} badgeColors={badgeColors} look={look} />
          </View>
        ) : null}
        <Pressable
          onPress={toggle}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel={open ? `Collapse ${group.label}` : `Expand ${group.label}`}
          style={{ paddingHorizontal: nativeSpace[3], paddingVertical: nativeSpace[2] }}
        >
          {open ? (
            <IconChevronDown size={16} color={theme.text.muted} />
          ) : (
            <IconChevronRight size={16} color={theme.text.muted} />
          )}
        </Pressable>
      </View>
      {open
        ? group.projects.map((project) => (
            <Row key={project.key} item={project} badgeColors={badgeColors} look={look} indent />
          ))
        : null}
    </View>
  )
}
