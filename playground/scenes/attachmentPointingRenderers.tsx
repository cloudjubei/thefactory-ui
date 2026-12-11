import type { ReactNode } from 'react'
import { appNoteToolRow } from '../../src/headless/utils/appNoteToolRows'
import { appNoteGroups } from '../../src/headless/utils/appNoteGroups'
import {
  attachmentFileNotes,
  attachmentVideoFlags,
  attachmentWhere,
} from '../../src/headless/utils/attachmentPointing'
import { attachmentTileOf } from '../../src/headless/utils/attachmentTile'
import { notesPanelView } from '../../src/headless/utils/notesPanel'
import {
  ATTACHMENT_SCENE_AGENT_MARK,
  ATTACHMENT_SCENE_APP_PLACE,
  ATTACHMENT_SCENE_FILES,
  ATTACHMENT_SCENE_MANY,
  ATTACHMENT_SCENE_PATHS,
  ATTACHMENT_SCENE_SAME_SECOND,
  attachmentSceneEdgePanel,
  attachmentSceneGroups,
  attachmentSceneHtmlPlace,
  attachmentSceneLongName,
  attachmentSceneOpening,
  attachmentScenePanel,
  type AttachmentSceneState,
} from './attachmentPointingFixtures'
import { renderAttachmentPointingWeb } from './attachmentPointingWeb'

/**
 * What the headless pieces give a state, as plain lines: what every renderer draws from. The web
 * view lane replaces a state's line list with the real components, case by case, in
 * `renderAttachmentPointingState`; this stays the fallback for a state not drawn yet.
 */
export function attachmentSceneLines(fixture: AttachmentSceneState): string[] {
  switch (fixture.scene) {
    case 'open': {
      const { view } = attachmentScenePanel(fixture.kind, fixture.show)
      return [
        ATTACHMENT_SCENE_FILES[fixture.kind].title,
        `${view.shown} · ${view.title} · ${view.count}`,
        ...view.sections.map(
          (section) =>
            `${section.title}: ${section.rows.map((row) => `${row.number}. ${row.label} — ${row.comment}`).join(' · ')}`,
        ),
        view.more ?? '',
      ]
    }
    case 'point': {
      const tile = attachmentTileOf(ATTACHMENT_SCENE_PATHS[fixture.kind], {
        pointing: fixture.step !== 'off',
        removable: fixture.step === 'off',
      })
      return [
        fixture.step,
        tile.name,
        tile.point?.title ?? '',
        tile.fullScreen.label,
        tile.remove?.label ?? '',
      ]
    }
    case 'grouped':
      return attachmentSceneGroups().map(
        (group) =>
          `${group.name} · ${group.count}: ${group.rows.map((row) => row.number).join(', ')}`,
      )
    case 'sent-note': {
      const opening = attachmentSceneOpening(fixture.note)
      if (!opening) return []
      const view = notesPanelView(opening.panel, {
        ...opening.panelNotes,
        phone: fixture.device === 'phone',
      })
      return [
        JSON.stringify(opening.open),
        `drawn: ${opening.notes.map((note) => note.id).join(', ')} · flashing ${opening.noteId}`,
        `${view.shown} · ${view.caption} · ${view.title}`,
        ...view.sections.map(
          (section) =>
            `${section.title}: ${section.rows
              .map(
                (row) =>
                  `${row.number}${row.id === view.selectedNoteId ? ' (selected)' : ''}. ${row.label}`,
              )
              .join(' · ')}`,
        ),
        view.more ?? '',
      ]
    }
    case 'agent-thread': {
      const { toolName, args, result } = ATTACHMENT_SCENE_AGENT_MARK
      const row = appNoteToolRow(toolName, args, fixture.row === 'done' ? result : undefined)
      const onApp = appNoteToolRow(
        'appNoteMark',
        { area: { ref: 'e88' }, comment: 'Long project names are cut off' },
        undefined,
        ATTACHMENT_SCENE_APP_PLACE,
      )
      return [
        `${row?.label} · ${row?.arg}`,
        fixture.row === 'waiting' ? `${onApp?.label} · ${onApp?.arg}` : '',
      ]
    }
    case 'html': {
      const place = attachmentSceneHtmlPlace(fixture.state)
      const left = place.left
      return [
        left ? (fixture.device === 'phone' ? left.phoneCaption : left.caption) : '',
        place.title,
        left?.where ?? attachmentWhere(ATTACHMENT_SCENE_FILES.html, {}),
        left?.back ?? '',
      ]
    }
    case 'edge': {
      if (fixture.case === 'same-second') {
        const notes = attachmentFileNotes(
          ATTACHMENT_SCENE_SAME_SECOND.filter((note) => note.author !== 'agent'),
          [ATTACHMENT_SCENE_SAME_SECOND.filter((note) => note.author === 'agent')],
          ATTACHMENT_SCENE_FILES.video.file,
        )
        return attachmentVideoFlags(notes, 30).map((flag) => `${flag.badge} · ${flag.label}`)
      }
      if (fixture.case === 'long-name') {
        const { tile, bar } = attachmentSceneLongName()
        return [tile.name, tile.point?.label ?? '', tile.fullScreen.label, bar.title, bar.where]
      }
      const view = attachmentSceneEdgePanel(fixture.case, fixture.device === 'phone')
      const groups =
        fixture.case === 'many'
          ? appNoteGroups(ATTACHMENT_SCENE_MANY).map(
              (group) =>
                `${group.name} · ${group.count}: ${group.rows.map((row) => row.number).join(', ')}`,
            )
          : []
      return [
        `${view.tab.label} · ${view.count} · ${view.title}`,
        view.empty ?? '',
        ...view.sections.map(
          (section) => `${section.title}: ${section.rows.map((row) => row.number).join(', ')}`,
        ),
        view.more ?? '',
        ...groups,
      ]
    }
    default:
      return [JSON.stringify(fixture)]
  }
}

function FixtureLines({ fixture }: { fixture: AttachmentSceneState }) {
  return (
    <ul className="m-4 flex max-w-[720px] flex-col gap-1 rounded-md border border-dashed border-(--border-default) p-3 text-[12px] text-(--text-secondary)">
      {attachmentSceneLines(fixture)
        .filter(Boolean)
        .map((line, index) => (
          <li key={index}>{line}</li>
        ))}
    </ul>
  )
}

/** Draws one state of pointing at attachments: the real web components, else the plain lines. */
export function renderAttachmentPointingState(fixture: AttachmentSceneState): ReactNode {
  return renderAttachmentPointingWeb(fixture) ?? <FixtureLines fixture={fixture} />
}
