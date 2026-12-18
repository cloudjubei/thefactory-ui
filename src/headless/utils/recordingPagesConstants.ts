export const RECORDING_PAGES_TEXT = {
  strip: 'Pages visited',
  blockTitle: (name: string, address: string) => `${name} · ${address}`,
  goTo: (name: string) => `Go to ${name}`,
} as const
