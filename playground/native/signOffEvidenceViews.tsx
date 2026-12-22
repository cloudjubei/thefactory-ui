import { useState, type ReactNode } from 'react'
import { ScrollView, View } from 'react-native'
import {
  processParkAnswersView,
  signOffEvidenceSectionView,
  signOffEvidenceSettingsView,
} from 'thefactory-ui/headless'
import ParkAnswers from '../../src/native/compound/process/ParkAnswers'
import SignOffEvidenceSection from '../../src/native/compound/process/signoff/SignOffEvidenceSection'
import SignOffEvidenceSettingsPanel from '../../src/native/compound/settings/SignOffEvidenceSettingsPanel'
import {
  SIGN_OFF_EVIDENCE_CHOICES,
  SIGN_OFF_EVIDENCE_LISTINGS,
  SIGN_OFF_EVIDENCE_SETTING_STATES,
  type SignOffEvidenceSettingStateId,
  type SignOffEvidenceStateId,
} from '../scenes/signOffEvidenceFixtures'
import type { NativeView } from './views'

const noop = () => {}

const isListing = (id: string): id is SignOffEvidenceStateId => id in SIGN_OFF_EVIDENCE_LISTINGS
const isSetting = (id: string): id is SignOffEvidenceSettingStateId =>
  id in SIGN_OFF_EVIDENCE_SETTING_STATES

function EvidenceSignOff({ which }: { which: SignOffEvidenceStateId }) {
  const view = signOffEvidenceSectionView(SIGN_OFF_EVIDENCE_LISTINGS[which])!
  const [selected, setSelected] = useState<string | undefined>()
  const answers = processParkAnswersView(SIGN_OFF_EVIDENCE_CHOICES, undefined, selected, view.holds)
  return (
    <View style={{ gap: 16 }}>
      <SignOffEvidenceSection view={view} onReveal={noop} onOpen={noop} onCapture={noop} />
      <ParkAnswers view={answers} onSelect={setSelected} onSend={noop} />
    </View>
  )
}

function Board({ children }: { children: ReactNode }) {
  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 24 }}>
      <View style={{ width: 390, maxWidth: '100%', padding: 12 }}>{children}</View>
    </ScrollView>
  )
}

/**
 * Phone states of the sign-off Evidence section, at
 * `?view=sign-off-evidence&state=` (all-filed, one-missing, several-missing,
 * missing-blocks-approve), and of its setting, at
 * `?view=sign-off-evidence-setting&state=` (off, required, from-group,
 * group-required, folder-problem).
 */
export const SIGN_OFF_EVIDENCE_VIEWS: NativeView[] = [
  {
    id: 'sign-off-evidence',
    title: 'Sign-off evidence section',
    render: (address) => {
      const state = address.get('state') ?? 'one-missing'
      return (
        <Board>
          <EvidenceSignOff which={isListing(state) ? state : 'one-missing'} />
        </Board>
      )
    },
  },
  {
    id: 'sign-off-evidence-setting',
    title: 'Sign-off evidence setting',
    render: (address) => {
      const state = address.get('state') ?? 'required'
      return (
        <Board>
          <SignOffEvidenceSettingsPanel
            view={signOffEvidenceSettingsView(
              SIGN_OFF_EVIDENCE_SETTING_STATES[isSetting(state) ? state : 'required'],
            )}
            error={null}
            onChange={noop}
            onTypeFolder={noop}
            onSaveFolder={noop}
          />
        </Board>
      )
    },
  },
]
