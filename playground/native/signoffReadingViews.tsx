import { useEffect, useState, type ReactNode } from 'react'
import { Text, View } from 'react-native'
import { MemoryRouter } from 'react-router-dom'
import {
  FilesProvider,
  SIGNOFF_EVIDENCE_PICK_HINT,
  evidenceChipToggle,
  isEvidenceChipSelected,
  openEvidenceChip,
  reviewTabOrder,
  reviewTabs,
  signoffEvidenceChips,
  signoffFollowUpsView,
  useProjects,
} from 'thefactory-ui/headless'

import ReferenceRenderingProvider from '../../src/native/compound/ReferenceRenderingProvider'
import CheckChip from '../../src/native/compound/chips/CheckChip'
import StorySpecCard from '../../src/native/compound/process/signoff/StorySpecCard'
import { useNativeTheme } from '../../src/native/hooks/useNativeTheme'
import { Click } from '../scenes/clickOnce'
import { OnFixtures } from '../scenes/onFixtures'
import {
  SIGNOFF_READING_ASKED,
  SIGNOFF_READING_FOLLOW_UPS,
  SIGNOFF_READING_PROJECT_ID,
  SIGNOFF_READING_ROUTES,
  SIGNOFF_READING_STORY,
  SIGNOFF_READING_STORY_REF,
} from '../scenes/signoffReadingFixtures'
import type { NativeView } from './views'

const noop = () => {}

function InProject({ children }: { children: ReactNode }) {
  const { setActiveProjectId } = useProjects()
  useEffect(() => setActiveProjectId(SIGNOFF_READING_PROJECT_ID), [setActiveProjectId])
  return children
}

function Phone({ children }: { children: ReactNode }) {
  return (
    <OnFixtures routes={SIGNOFF_READING_ROUTES}>
      <FilesProvider>
        <MemoryRouter>
          <InProject>
            <ReferenceRenderingProvider projectId={SIGNOFF_READING_PROJECT_ID} onOpen={noop}>
              <View style={{ width: 390, maxWidth: '100%', gap: 12, padding: 12 }}>{children}</View>
            </ReferenceRenderingProvider>
          </InProject>
        </MemoryRouter>
      </FilesProvider>
    </OnFixtures>
  )
}

const FOLLOW_UPS_LINE = signoffFollowUpsView(
  SIGNOFF_READING_STORY_REF,
  SIGNOFF_READING_FOLLOW_UPS,
)?.summary

const CHIPS = signoffEvidenceChips(
  [],
  reviewTabs({
    screens: 0,
    walkthroughs: 0,
    reports: 1,
    testCount: 214,
    testChecks: 1,
    buildChecks: 1,
    codeReviews: 1,
    changedFiles: undefined,
  }),
  reviewTabOrder('report'),
)

function EvidenceChips() {
  const { theme } = useNativeTheme()
  const [chipKey, setChipKey] = useState<string | undefined>()
  const current = openEvidenceChip(CHIPS, chipKey)
  return (
    <View style={{ gap: 8 }}>
      <View accessibilityRole="tablist" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {CHIPS.map((chip) => (
          <CheckChip
            key={chip.key}
            row={chip.row}
            selected={isEvidenceChipSelected(chip, chipKey, CHIPS)}
            onPress={() => setChipKey((now) => evidenceChipToggle(chip.key, now, CHIPS))}
          />
        ))}
      </View>
      <Text style={{ fontSize: 12.5, color: current ? theme.text.secondary : theme.text.muted }}>
        {current ? current.row.label : SIGNOFF_EVIDENCE_PICK_HINT}
      </Text>
    </View>
  )
}

function SignoffReadingOrder({ state }: { state: string | null }) {
  if (state === 'evidence-none-picked') {
    return (
      <Phone>
        <EvidenceChips />
      </Phone>
    )
  }
  return (
    <Phone>
      <Click label={state === 'follow-ups-open' ? FOLLOW_UPS_LINE : undefined}>
        <StorySpecCard
          projectId={SIGNOFF_READING_PROJECT_ID}
          storyRef={SIGNOFF_READING_STORY_REF}
          title={SIGNOFF_READING_STORY.title}
          description={SIGNOFF_READING_STORY.description}
          features={SIGNOFF_READING_ASKED}
          followUps={SIGNOFF_READING_FOLLOW_UPS}
        />
      </Click>
    </Phone>
  )
}

/**
 * The sign-off in reading order, on a phone. `?view=signoff-reading-order` is the story
 * spec with its follow-ups line closed; `&state=follow-ups-open` opens it to the list;
 * `&state=evidence-none-picked` is the evidence chips with none picked and the hint.
 */
export const SIGNOFF_READING_VIEWS: NativeView[] = [
  {
    id: 'signoff-reading-order',
    title: 'Sign-off in reading order',
    render: (address) => <SignoffReadingOrder state={address.get('state')} />,
  },
]
