/**
 * What the app hands the shared views so they can copy and paste: its
 * clipboard. Left out, a view offers no Copy and its text stays selectable,
 * and offers no Paste.
 */
export type ClipboardHost = {
  copyText?: (text: string) => Promise<void>
  readText?: () => Promise<string>
}
