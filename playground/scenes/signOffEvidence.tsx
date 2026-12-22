import { useState } from 'react'
import {
  processParkAnswersView,
  signOffEvidenceSectionView,
  signOffEvidenceSettingsView,
} from 'thefactory-ui/headless'
import { SignOffEvidenceSection, SignOffEvidenceSettingsPanel } from 'thefactory-ui/web'
import ToneBadge from '../../src/web/compound/chips/ToneBadge'
import ParkAnswers from '../../src/web/compound/process/ParkAnswers'
import RunNeedsYouCard from '../../src/web/compound/process/RunNeedsYouCard'
import type { Scene } from '../showcase/types'
import {
  SIGN_OFF_EVIDENCE_CHOICES,
  SIGN_OFF_EVIDENCE_LISTINGS,
  SIGN_OFF_EVIDENCE_SETTING_STATES,
  type SignOffEvidenceSettingStateId,
  type SignOffEvidenceStateId,
} from './signOffEvidenceFixtures'

const noop = () => {}

function EvidenceSignOff({ which }: { which: SignOffEvidenceStateId }) {
  const view = signOffEvidenceSectionView(SIGN_OFF_EVIDENCE_LISTINGS[which])!
  const [selected, setSelected] = useState<string | undefined>()
  const answers = processParkAnswersView(SIGN_OFF_EVIDENCE_CHOICES, undefined, selected, view.holds)
  return (
    <div className="flex max-w-[860px] flex-col pb-4">
      <RunNeedsYouCard tone="review" where={<ToneBadge tone="done">Proven · 3/3</ToneBadge>}>
        <div className="text-[17px] font-semibold leading-snug text-(--text-primary)">
          Actions Widget V1 for Android
        </div>
        <SignOffEvidenceSection view={view} onReveal={noop} onOpen={noop} onCapture={noop} />
        <ParkAnswers view={answers} onSelect={setSelected} onSend={noop} />
      </RunNeedsYouCard>
    </div>
  )
}

function EvidenceSetting({ which }: { which: SignOffEvidenceSettingStateId }) {
  return (
    <div className="w-[720px] max-w-full p-4">
      <SignOffEvidenceSettingsPanel
        view={signOffEvidenceSettingsView(SIGN_OFF_EVIDENCE_SETTING_STATES[which])}
        error={null}
        onChange={noop}
        onTypeFolder={noop}
        onSaveFolder={noop}
      />
    </div>
  )
}

/**
 * The Evidence section a sign-off shows when its project's "Sign-off evidence"
 * is Required (design A, the checklist), and the setting itself.
 */
export const SIGN_OFF_EVIDENCE_SCENES: Scene[] = [
  {
    id: 'sign-off-evidence',
    title: 'Sign-off evidence section',
    component: 'SignOffEvidenceSection · RunSignoffEvidence · ParkAnswers',
    group: 'Process',
    description:
      'Design A, the checklist. After the chips and Needs you: Evidence, how many of the promised items were filed, and Show in Finder for their folder. One row per item the plan promised: Filed with Open, Missing with Capture again. A missing item is named under the list; Approve still works unless the project says a missing item blocks it. Shown only when the project requires sign-off evidence.',
    states: [
      {
        id: 'all-filed',
        title: 'All filed',
        description: 'Every promised item filed: no line under the list, Approve in front.',
        render: () => <EvidenceSignOff which="all-filed" />,
      },
      {
        id: 'one-missing',
        title: 'One missing',
        description:
          'One item not filed: Missing with Capture again, and the line says Approve still works and the hand-over lists it.',
        render: () => <EvidenceSignOff which="one-missing" />,
      },
      {
        id: 'several-missing',
        title: 'Several missing',
        description: 'The line names each missing item, in the plural.',
        render: () => <EvidenceSignOff which="several-missing" />,
      },
      {
        id: 'missing-blocks-approve',
        title: 'A missing item blocks Approve',
        description:
          'The project says a missing item blocks Approve: Approve is held, with the line as its reason, and the next answer leads.',
        render: () => <EvidenceSignOff which="missing-blocks-approve" />,
      },
    ],
  },
  {
    id: 'sign-off-evidence-setting',
    title: 'Sign-off evidence setting',
    component: 'SignOffEvidenceSettings · SignOffEvidenceSettingsPanel',
    group: 'Settings',
    description:
      'Project and group Settings: Off (the default) or Required. While Required: the folder the files go to, whether the plan must list them (on), and whether a missing item blocks Approve (off). A project takes each field its main group sets unless it sets its own.',
    states: [
      {
        id: 'off',
        title: 'Off',
        description: 'The default: no Evidence section on the sign-off.',
        render: () => <EvidenceSetting which="off" />,
      },
      {
        id: 'required',
        title: 'Required',
        render: () => <EvidenceSetting which="required" />,
      },
      {
        id: 'from-group',
        title: 'Required by the group',
        description: 'The project states nothing; its main group turns it on.',
        render: () => <EvidenceSetting which="from-group" />,
      },
      {
        id: 'group-required',
        title: 'Group, Required, a missing item blocks Approve',
        render: () => <EvidenceSetting which="group-required" />,
      },
      {
        id: 'folder-problem',
        title: 'A folder that cannot be kept',
        render: () => <EvidenceSetting which="folder-problem" />,
      },
    ],
  },
]
