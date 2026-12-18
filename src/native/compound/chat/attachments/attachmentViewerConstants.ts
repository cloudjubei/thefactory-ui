/** The one attachment tile: its width and the height of its picture. */
export const ATTACHMENT_TILE_SIZE = { width: 96, mediaHeight: 72 } as const

/** The larger picture in a tile's callout. */
export const ATTACHMENT_CALLOUT_PREVIEW_HEIGHT = 200

/** How much of a phone's width the notes slide over. */
export const NOTES_PANEL_PHONE_WIDTH_SHARE = 0.82

/** The notes tab's own column on the right edge: the file is laid out beside it, never under it. */
export const NOTES_TAB_WIDTH = 30

/** A text document's line, in the viewer's own rows. */
export const ATTACHMENT_LINE_HEIGHT = 20

/** The width of a line number's column. */
export const ATTACHMENT_LINE_NUMBER_WIDTH = 36

/** A page thumbnail in the Pages strip. */
export const ATTACHMENT_PAGE_THUMB = { width: 44, height: 56 } as const

/** The space between pages in the column of pages. */
export const ATTACHMENT_PAGE_GAP = 12

/** The column the note ticks sit in, by the scrollbar. */
export const ATTACHMENT_TICK_WIDTH = 6

/** The room a viewer keeps around a picture or a page. */
export const ATTACHMENT_VIEWER_GUTTER = 16

/** The scrubber's height, with room for its flags. */
export const ATTACHMENT_SCRUBBER_HEIGHT = 40

/** The room a scrubber flag is centred in on its moment, so a wide badge stays on one line. */
export const ATTACHMENT_FLAG_ROOM = 96

/** The dark round behind a button on a picture or a poster. */
export const ATTACHMENT_OVERLAY_BG = 'rgba(11,15,20,0.72)'

/** The column before a line's number its note badge sits in. */
export const ATTACHMENT_LINE_BADGE_WIDTH = 26

/** The spaces a tab stands for at the start of a line. */
export const ATTACHMENT_TAB_SPACES = 2

/** A match of Find drawn on a page: the one stepped to, and the others. */
export const ATTACHMENT_FIND_MATCH = {
  current: 'rgba(251,191,36,0.6)',
  other: 'rgba(252,211,77,0.35)',
} as const

/** How far each level of the PDF's outline steps in. */
export const ATTACHMENT_OUTLINE_INDENT = 12

/** The strip of pages visited under a recording's scrubber, with its gap. */
export const ATTACHMENT_PAGE_STRIP_HEIGHT = 28
