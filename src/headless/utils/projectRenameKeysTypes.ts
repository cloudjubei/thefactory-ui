export type ProjectRename = {
  fromId: string
  toId: string
}

export type StorageKeyMove = {
  from: string
  to: string
}

/** Told of each project rename the device moves its state for. */
export type ProjectRenameListener = (rename: ProjectRename) => void
