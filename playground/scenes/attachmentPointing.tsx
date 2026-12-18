import type { Scene, SceneState } from '../showcase/types'
import type {
  AttachmentSceneKind,
  AttachmentSceneShow,
  AttachmentSceneState,
} from './attachmentPointingFixtures'
import { renderAttachmentPointingState } from './attachmentPointingRenderers'
import {
  renderAttachmentPdfWeb,
  renderAttachmentPhonePointWeb,
  renderAttachmentPointAgainWeb,
  renderAttachmentRecordingPagesWeb,
} from './attachmentPointingWeb'

const KINDS: readonly [AttachmentSceneKind, string][] = [
  ['image', 'Image'],
  ['pdf', 'PDF'],
  ['md', 'Markdown'],
  ['code', 'Code'],
  ['html', 'HTML'],
  ['video', 'Video'],
]

const state = (
  id: string,
  title: string,
  description: string,
  fixture: AttachmentSceneState,
  overlay = false,
): SceneState => ({
  id,
  title,
  description,
  ...(overlay ? { overlay } : {}),
  render: () => renderAttachmentPointingState(fixture),
})

const SHOWS: readonly [AttachmentSceneShow, string, string][] = [
  [
    'beside',
    'Beside the chat',
    'The default: the viewer beside the chat, the pointing bar over the composer, the notes tab on the viewer’s right edge with the count.',
  ],
  [
    'full',
    'Full screen',
    'Full screen is the whole screen: no fixed panel, the notes behind the edge tab with the count. Full screen ⇄ Beside the chat sits left of Close.',
  ],
  [
    'revealed',
    'Notes revealed',
    'The pointer near the edge, or the tab: the panel slides over the file, Yours (editable) and Agent (its colour, read only); leaving it slides it away.',
  ],
  [
    'pinned',
    'Notes pinned',
    'Pinned: the panel takes its own space beside the file and stays; Unpin goes back to sliding in.',
  ],
]

/** Every decided state of pointing at attachments (story 80c30be6, round 3), on fixed data. */
export const ATTACHMENT_POINTING_SCENES: Scene[] = [
  {
    id: 'attachment-open',
    title: 'A file beside the chat and full screen',
    component: 'AttachmentViewer · AttachmentNotesPanel · AppPointingBar',
    group: 'Chat',
    wide: true,
    description:
      'Decision eafbbdaa: a file opens beside the chat by default, with Full screen ⇄ Beside the chat left of Close on every viewer, and full screen is truly full. The header gives the file’s size after its name (“· 412 KB”). One notes panel for every kind of file, behind an edge tab “Notes · N” on the right: the pointer near the edge or a click slides it over; Pin makes it take space. The phone is always full screen (native view attachment-open).',
    states: KINDS.flatMap(([kind, name]) =>
      SHOWS.map(([show, title, description]) =>
        state(`${kind}-${show}`, `${name} · ${title}`, description, { scene: 'open', kind, show }),
      ),
    ),
  },
  {
    id: 'attachment-point-at-it',
    title: 'Point at it',
    component: 'AttachmentTile · AttachmentCallout · AttachmentViewer',
    group: 'Chat',
    wide: true,
    description:
      'Decision 028b34a9: Point at it never moves you (full screen stays full screen, beside stays beside). It is in each viewer’s own buttons and in the attachment tile’s hover callout, before Full screen; from the callout it opens the file beside the chat, pointing. A host with pointing off omits the one pointing prop: no Point at it anywhere. Opening a file already open keeps its viewer and moves it where asked (pointing if either asked); a composer note on it only goes to the note. Point at it on a sent message’s notes turns to the file’s own notes where it stands, so every new mark shows.',
    states: (
      [
        ['image', 'Image'],
        ['video', 'Video'],
        ['pdf', 'PDF'],
        ['html', 'HTML'],
      ] as const
    ).flatMap(([kind, name]) => [
      state(
        `${kind}-hover`,
        `${name} · Hover callout`,
        'The tile’s callout: a larger preview, the name, Point at it, Full screen, and Remove where the host allows it.',
        { scene: 'point', kind, step: 'hover' },
      ),
      state(
        `${kind}-beside`,
        `${name} · From the callout`,
        'Point at it from the callout: beside the chat, pointing, the first mode ready.',
        { scene: 'point', kind, step: 'beside' },
      ),
      state(
        `${kind}-full`,
        `${name} · Full screen`,
        'Full screen from the callout or the header: the file alone, Point at it in the header.',
        { scene: 'point', kind, step: 'full' },
      ),
      state(
        `${kind}-full-pressed`,
        `${name} · Pressed in full screen`,
        'Still full screen, now pointing: the bar docks under the header, the notes behind the edge tab.',
        { scene: 'point', kind, step: 'full-pressed' },
      ),
      {
        id: `${kind}-phone`,
        title: `${name} · On a phone`,
        description:
          'A narrow window: the file covers the chat and Point at it docks the bar under the file, its modes as a dock with Chat · notes, which shows the chat and the composer’s rows; a row’s eye goes back to the file. No pin, no Full screen.',
        render: () => renderAttachmentPhonePointWeb(kind),
      },
      state(
        `${kind}-off`,
        `${name} · Pointing off`,
        'Sign-off and other hosts leave the pointing prop out: no Point at it in the callout or its full screen.',
        { scene: 'point', kind, step: 'off' },
      ),
    ]),
  },
  {
    id: 'attachment-notes-grouped',
    title: 'Notes grouped by file',
    component: 'AppNoteGroups · AppNoteRows · SentAppNotes',
    group: 'Chat',
    wide: true,
    description:
      'Decision e7af4d45: notes are grouped per file in the composer, on sent messages and on the agent’s messages; numbers stay in the order made (a note never renumbers, a group may read 1, 4). No file switcher anywhere: a row’s eye shows its note, a sent row opens it.',
    states: [
      state(
        'composer',
        'Composer, pointing',
        'Four notes on three files: signup-run.mp4 · 2 notes (1, 4), checkout-error.png · 1 note (2), signup-run-fixed.mp4 · 1 note (3). The list scrolls inside; its foot fades while more notes sit below.',
        { scene: 'grouped', show: 'composer' },
      ),
      state(
        'composer-end',
        'Composer, scrolled to the end',
        'More notes than the list has room for: it scrolls inside, its foot faded while more sit below; scrolled down, the last group (signup-run-fixed.mp4 · 1 note, 3) shows and the fade goes.',
        { scene: 'grouped', show: 'composer-end' },
      ),
      state(
        'sent',
        'Sent message',
        'The same groups under the sent message; each row opens its note.',
        { scene: 'grouped', show: 'sent' },
      ),
      state(
        'agent',
        'With the agent’s reply',
        'The agent’s notes under its reply, grouped the same way, numbered among its own, in its colour.',
        { scene: 'grouped', show: 'agent' },
      ),
    ],
  },
  {
    id: 'attachment-documents',
    title: 'Documents',
    component: 'AttachmentViewer (pages, lines)',
    group: 'Chat',
    wide: true,
    description:
      'Decision c1f9175c: documents scroll, with a sidebar toggle and the sidebar shown at first: a PDF’s Pages thumbnails with their note counts, a Markdown file’s Outline; code and text have no sidebar. Note ticks sit by the scrollbar. CSV and TSV stay text documents.',
    states: [
      state(
        'pdf-pages',
        'PDF · Pages',
        'Pages thumbnails with counts, shown at first; ticks by the scrollbar.',
        { scene: 'document', kind: 'pdf', sidebar: true },
      ),
      state(
        'pdf-no-sidebar',
        'PDF · sidebar hidden',
        'The sidebar toggled off: the pages take the width.',
        { scene: 'document', kind: 'pdf', sidebar: false },
      ),
      state('md-outline', 'Markdown · Outline', 'The Outline of its headings, shown at first.', {
        scene: 'document',
        kind: 'md',
        sidebar: true,
      }),
      state('code', 'Code', 'Numbered lines, no sidebar, the noted lines highlighted and ticked.', {
        scene: 'document',
        kind: 'code',
        sidebar: false,
      }),
      state('csv', 'CSV as text', 'A CSV file is a text document: lines, no table.', {
        scene: 'document',
        kind: 'csv',
        sidebar: false,
      }),
    ],
  },
  {
    id: 'attachment-pdf-viewer',
    title: 'The PDF page viewer',
    component: 'PdfPageViewer',
    group: 'Chat',
    wide: true,
    description:
      'Decision 22d6e6f9: the plain PDF preview switches to the page viewer, which keeps the browser viewer’s tools: find, select and copy text, zoom, the page box, the outline, rotate, links, print and download. It loses form filling and two pages side by side.',
    states: [
      state(
        'find',
        'Find',
        'Find in document: matches highlighted on the pages and counted; Enter steps through them.',
        { scene: 'pdf-viewer', tool: 'find' },
      ),
      state('zoom', 'Zoom', '− and +, Fit width; notes stay on their spot at any zoom.', {
        scene: 'pdf-viewer',
        tool: 'zoom',
      }),
      state('page', 'Go to a page', 'The page box in the strip: Page 3 of 4.', {
        scene: 'pdf-viewer',
        tool: 'page',
      }),
      state('outline', 'Outline', 'The sidebar switched to the PDF’s own outline.', {
        scene: 'pdf-viewer',
        tool: 'outline',
      }),
      state('rotate', 'Rotate', 'A quarter turn; notes turn with the page.', {
        scene: 'pdf-viewer',
        tool: 'rotate',
      }),
      {
        id: 'links',
        title: 'Links',
        description:
          'The PDF’s own links laid over the page: one goes to page 3, one opens acme.dev outside. Print sends the file to the system’s print dialog and Download saves it, both from the app’s own copy, never leaving the app.',
        render: () => renderAttachmentPdfWeb('links'),
      },
      {
        id: 'beside-pinned',
        title: 'Beside the chat, notes pinned',
        description:
          'Narrow beside the chat with the notes pinned: the strip wraps onto a second row, so the page box, Rotate, Print and Download stay in reach.',
        render: () => renderAttachmentPdfWeb('beside-pinned'),
      },
    ],
  },
  {
    id: 'attachment-sent-note',
    title: 'Opening a sent note',
    component: 'AttachmentViewer · AttachmentNotesPanel',
    group: 'Chat',
    wide: true,
    description:
      'Decision 9d3158b3: a sent note opens its file beside the chat at that spot, only that message’s notes drawn, this one flashing, and the notes panel pinned on “Notes from this message” with the note selected; the clicked row is marked in the chat. A note on Overseer or the app, or on a website no project holds (made after an attached file’s link left it, in a group chat), opens its picture in the image viewer with the same panel. The agent’s notes open the same way.',
    states: (
      [
        ['overseer', 'Overseer pick (picture only)'],
        ['app', 'App area (picture only)'],
        ['image', 'Image area'],
        ['website', 'Website with no project (picture only)'],
        ['pdf', 'PDF area'],
        ['video', 'Video moment'],
        ['code', 'Code lines'],
        ['agent', 'Agent’s note'],
      ] as const
    ).map(([note, title]) =>
      state(note, title, `Clicked: ${title}.`, { scene: 'sent-note', note, device: 'desk' }),
    ),
  },
  {
    id: 'attachment-agent-thread',
    title: 'The agent’s pointing in the thread',
    component: 'ToolCallCard · SentAppNotes',
    group: 'Chat',
    wide: true,
    description:
      'Decision 57d987fd: a short tool row (Mark an area · note 1 · pricing-spec.pdf, its time, View result; no comment; approvals stay on the row), and the notes once under the reply, grouped by file, clickable.',
    states: [
      state('done', 'Done', 'The row, the reply, its note under it with its picture.', {
        scene: 'agent-thread',
        row: 'done',
      }),
      state(
        'waiting',
        'Waiting for your OK',
        'One row, Mark an area · pricing-spec.pdf, waiting with its allow switch on the row; the note appears once made.',
        { scene: 'agent-thread', row: 'waiting' },
      ),
      state(
        'open-page',
        'Open the page',
        'The agent’s Open the page rows: running, it names the page open beside the chat (its place); once done, the page it opened, read from the result: a website by its address (acme.dev/signup), an attached HTML file by its name (welcome-v2.html).',
        { scene: 'agent-thread', row: 'open-page' },
      ),
    ],
  },
  {
    id: 'attachment-agent-points',
    title: 'The agent points at a file',
    component: 'AttachmentViewer (agent activity)',
    group: 'Chat',
    wide: true,
    description:
      'Reference boards a0f1adc2 and 837c5e99: the agent opens a file beside the chat and points at it, its box shown for a beat in its colour, the viewer following its page or moment.',
    states: (
      [
        ['pdf', 'PDF'],
        ['video', 'Video'],
        ['html', 'HTML'],
      ] as const
    ).map(([kind, title]) =>
      state(kind, title, `The agent marking on the ${title}.`, { scene: 'agent-points', kind }),
    ),
  },
  {
    id: 'attachment-html',
    title: 'An attached HTML file',
    component: 'AttachmentViewer (HTML)',
    group: 'Chat',
    wide: true,
    description:
      'An attached HTML file runs in a sandbox and may follow links. On the file a note is on the file; after it left the file a note is on that page. “Run scripts in attached HTML files” is on by default.',
    states: [
      state('on-file', 'On the file', 'Pointing at the file itself.', {
        scene: 'html',
        state: 'on-file',
        device: 'desk',
      }),
      state(
        'left',
        'Left the file',
        'A link was followed: the header reads “Left the file · now acme.dev/signup”, the bar points at that address (where: Website · left welcome-v2.html), notes made there are website notes on it, and Back to the file loads the file again. Part 4 (Q5, option 1): Pick is not offered there (Mark and Capture are), “Open here in the in-app browser” sits under Back to the file and opens that address beside the chat with Pick; Pick comes back once the frame is on the file.',
        { scene: 'html', state: 'left', device: 'desk' },
      ),
      state(
        'left-unknown',
        'Left for a page with no address',
        'The file went to a page that says nothing of where it is: the header reads “Left the file”, the bar “Pointing at another page”, notes made there are website notes with no address, and Back to the file loads the file again. With no address there is no Open here.',
        { scene: 'html', state: 'left-unknown', device: 'desk' },
      ),
      state(
        'scripts-off',
        'Scripts off',
        'The setting off: the file’s own scripts do not run. The switch lives once in Settings › Web search, under Browser (WebSearchSettings, on web and desktop), and in the phone’s Web search settings.',
        {
          scene: 'html',
          state: 'scripts-off',
          device: 'desk',
        },
      ),
    ],
  },
  {
    id: 'attachment-edge-cases',
    title: 'Empty, long names and many notes',
    component: 'AttachmentNotesPanel · AttachmentTile · AttachmentCallout · AppPointingBar',
    group: 'Chat',
    wide: true,
    description:
      'The cases a file’s notes and names stretch to: a file with no notes yet, a name longer than the tile, the callout and the pointing bar have room for (each truncates it, the whole name on hover), many notes across files, each group keeping the numbers made (1, 4, 7), and several notes at one second of a video.',
    states: [
      state(
        'empty',
        'No notes yet',
        'The panel of a file with no notes: “No notes on this file yet.”, the tab reading 0.',
        { scene: 'edge', case: 'empty', device: 'desk' },
      ),
      state(
        'long-name',
        'A long file name',
        'The tile, its callout’s Point at it and the bar’s title truncate the name; the where line stays whole.',
        { scene: 'edge', case: 'long-name', device: 'desk' },
      ),
      state(
        'many',
        'Many notes across files',
        'Nine notes made in turn on a video, a picture and a PDF: the video’s panel lists 1, 4, 7 and says six are on other files; the groups read 1, 4, 7 · 2, 5, 8 · 3, 6, 9.',
        { scene: 'edge', case: 'many', device: 'desk' },
      ),
      state(
        'same-second',
        'Notes at the same second',
        'Three notes at 0:13 (two yours, one the agent’s) share one flag reading “1 +2”, named “3 notes at 0:13”; each press of the flag shows the next of them in turn (1, 2, then the agent’s 1): the flag then reads the note shown and its turn (“2 · 2/3”, in the agent’s colour for the agent’s), and its row is selected in the notes panel.',
        { scene: 'edge', case: 'same-second', device: 'desk' },
      ),
    ],
  },
  {
    id: 'attachment-tile',
    title: 'The standard attachment tile',
    component: 'AttachmentTile · AttachmentCallout',
    group: 'Chat',
    wide: true,
    description:
      'Chat attachments, sent and in the composer, adopt sign-off’s tile and hover callout as the one standard attachment component. A PDF tile shows its first page, on the tile and in the callout (the phone’s from the backend’s page picture); a video shows the poster its digest made, on web and the phone alike. A video or a sound plays in its callout, as sign-off’s tile did, muted at first with a mute button in its corner: a press on it pauses it and plays it again, and Full screen (with the whole player) stays its own button.',
    states: [
      state('sent', 'On a sent message', 'Point at it and Full screen.', {
        scene: 'tile',
        place: 'sent',
      }),
      state('composer', 'In the composer', 'Point at it, Full screen and Remove.', {
        scene: 'tile',
        place: 'composer',
      }),
      state(
        'signoff',
        'In sign-off',
        'Pointing off: Full screen only; Remove is on the sign-off’s attachment list.',
        {
          scene: 'tile',
          place: 'signoff',
        },
      ),
      state(
        'playing',
        'Playing in the callout',
        'The video plays in its callout over its poster, muted at first so browsers let it start; the corner button sounds it and mutes it again without pausing. A press anywhere else pauses it and plays it again. Scrubbing and volume stay in Full screen; Point at it, Full screen and Remove stay their own buttons.',
        { scene: 'tile', place: 'composer', playing: true },
      ),
    ],
  },
  {
    id: 'attachment-part4',
    title: 'Pages visited and pointing again',
    component: 'AttachmentVideoBody · RecordingPageStrip · AttachmentNotesPanel · AppPageNotes',
    group: 'Chat',
    wide: true,
    description:
      'Part 4 (story 07df64fc), on fake data. A recording of the in-app browser shows the pages it visited; a file opened from a sent note can be pointed at again, the notes already sent shown faded beside the new ones.',
    states: [
      {
        id: 'recording-pages',
        title: 'Pages visited',
        description:
          'Decision Q2 B+C: a strip under the scrubber, one block a page visited as long as the visit, the page showing now bold; a block goes to where the visit began. The notes list has a line where each page began, and a moment note says its page: “Mark · Pricing”. No notes are made for page changes.',
        render: renderAttachmentRecordingPagesWeb,
      },
      {
        id: 'point-again',
        title: 'Pointing again from a sent note',
        description:
          'Decision Q7 A: Point at it on a file opened from a sent note. The new note is numbered from 1 under Yours and goes to the composer, sent as a new message. The notes already sent on the file sit faded and read only under Earlier, each saying whose message and when (“Pick · your message 14:02”), and their marks are dimmed on the file. Nothing is added to the old message.',
        render: renderAttachmentPointAgainWeb,
      },
    ],
  },
]
