/** What the host saves to the person's device: base64 as the app sent it, or the bytes of a kept file. */
export type AppFileToSave = { name: string; mediaType: string } & (
  | { base64: string }
  | { blob: Blob }
)

/** Saves a file to the person's device; `false` when they chose not to, where the platform says so. */
export type SaveAppFile = (file: AppFileToSave) => Promise<boolean>
