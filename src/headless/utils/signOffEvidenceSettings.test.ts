import { describe, expect, it } from 'vitest'
import { DEFAULT_SIGN_OFF_EVIDENCE_SETTINGS } from 'thefactory-tools/constants'
import { SIGN_OFF_EVIDENCE_SETTINGS_COPY } from './signOffEvidenceSettingsConstants'
import {
  readSignOffEvidenceSettings,
  signOffEvidenceSettingsView,
  withSignOffEvidenceChange,
  withSignOffEvidenceSettings,
} from './signOffEvidenceSettings'

const project = { kind: 'project' as const, projectId: 'p1' }
const group = { kind: 'group' as const, groupId: 'g1' }

describe('readSignOffEvidenceSettings', () => {
  it('reads a setting it can keep, and nothing else', () => {
    expect(readSignOffEvidenceSettings({ signOffEvidence: { mode: 'required' } })).toEqual({
      mode: 'required',
    })
    expect(readSignOffEvidenceSettings({ signOffEvidence: { mode: 'on' } })).toBeUndefined()
    expect(readSignOffEvidenceSettings(undefined)).toBeUndefined()
  })
})

describe('withSignOffEvidenceSettings', () => {
  it('puts the setting into the metadata, and drops the key when it is empty', () => {
    expect(withSignOffEvidenceSettings({ icon: 'x' }, { mode: 'required' })).toEqual({
      icon: 'x',
      signOffEvidence: { mode: 'required' },
    })
    expect(
      withSignOffEvidenceSettings({ icon: 'x', signOffEvidence: { mode: 'off' } }, {}),
    ).toEqual({
      icon: 'x',
    })
  })
})

describe('withSignOffEvidenceChange', () => {
  it('states only what changed over what is saved, so the rest still comes from the group', () => {
    expect(withSignOffEvidenceChange({ folder: '~/E' }, { mode: 'required' })).toEqual({
      folder: '~/E',
      mode: 'required',
    })
    expect(withSignOffEvidenceChange(undefined, { missingBlocksApprove: true })).toEqual({
      missingBlocksApprove: true,
    })
  })
})

describe('signOffEvidenceSettingsView', () => {
  it('shows Off with the defaults when nothing sets it', () => {
    expect(signOffEvidenceSettingsView({ owner: project, saved: undefined })).toEqual({
      intro: SIGN_OFF_EVIDENCE_SETTINGS_COPY.intro,
      mode: 'off',
      modeOptions: [
        { value: 'off', label: 'Off' },
        { value: 'required', label: 'Required' },
      ],
      folder: DEFAULT_SIGN_OFF_EVIDENCE_SETTINGS.folder,
      folderDirty: false,
      planMustList: true,
      missingBlocksApprove: false,
      offLine: SIGN_OFF_EVIDENCE_SETTINGS_COPY.offLine,
    })
  })

  it('shows what a project takes from its main group, and says so while it states nothing', () => {
    const view = signOffEvidenceSettingsView({
      owner: project,
      saved: undefined,
      mainGroup: {
        title: 'Covision',
        type: 'MAIN',
        signOffEvidence: { mode: 'required', folder: '~/C/{story}' },
      },
    })
    expect(view).toMatchObject({ mode: 'required', folder: '~/C/{story}', source: 'From Covision' })
    expect(
      signOffEvidenceSettingsView({
        owner: project,
        saved: { mode: 'off' },
        mainGroup: { title: 'Covision', type: 'MAIN', signOffEvidence: { mode: 'required' } },
      }),
    ).not.toHaveProperty('source')
  })

  it("reads a group's own, with the group's words", () => {
    expect(
      signOffEvidenceSettingsView({
        owner: group,
        saved: { mode: 'required', missingBlocksApprove: true },
      }),
    ).toMatchObject({
      intro: SIGN_OFF_EVIDENCE_SETTINGS_COPY.groupIntro,
      mode: 'required',
      missingBlocksApprove: true,
    })
  })

  it('shows the folder as typed, with why it cannot be kept', () => {
    expect(
      signOffEvidenceSettingsView({
        owner: group,
        saved: undefined,
        folderDraft: 'evidence/{story}',
      }),
    ).toMatchObject({
      folder: 'evidence/{story}',
      folderDirty: true,
      folderProblem: 'Must start with ~/ or /',
    })
  })
})
