/** Every word of a group's reference-only switches, badge and save error. */
export const GROUP_REFERENCE_ONLY_COPY = {
  heading: 'Projects',
  intro: 'Agents can read a reference-only project but never change it in this group.',
  label: 'Reference only',
  switchLabel: (title: string): string => `Reference only: ${title}`,
  notSaved: (title: string): string => `Reference only was not saved for ${title}.`,
  tryAgain: 'Try again',
} as const
