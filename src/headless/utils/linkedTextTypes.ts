/** One piece of text that may name web pages: its words as they stand, or a page to open, named by its site. */
export type LinkedTextPart =
  | { kind: 'text'; text: string }
  | { kind: 'link'; url: string; label: string }
