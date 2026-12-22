import type {
  MachineToolsListing,
  MachineToolsOwner,
  MachineToolUpdate,
} from 'thefactory-tools/types'
import { client } from './generated/client.gen'

const ownerPath = (owner: MachineToolsOwner) =>
  owner.kind === 'project'
    ? `/api/v1/projects/${encodeURIComponent(owner.projectId)}/machine-tools`
    : `/api/v1/groups/${encodeURIComponent(owner.groupId)}/machine-tools`

/** The tools a project or group needs on this Mac. Written by hand until the SDK is generated from this route. */
export async function readMachineTools(owner: MachineToolsOwner): Promise<MachineToolsListing> {
  const { data } = await client.get({ url: ownerPath(owner), throwOnError: true })
  return data as MachineToolsListing
}

/** Start updating one tool, on the person's click. Written by hand until the SDK is generated. */
export async function startMachineToolUpdate(
  owner: MachineToolsOwner,
  toolId: string,
): Promise<MachineToolUpdate> {
  const { data } = await client.post({
    url: `${ownerPath(owner)}/${encodeURIComponent(toolId)}/update`,
    throwOnError: true,
  })
  return data as MachineToolUpdate
}

/** Open the App Store page of a waiting update again. Written by hand until the SDK is generated. */
export async function openMachineToolStoreAgain(updateId: string): Promise<MachineToolUpdate> {
  const { data } = await client.post({
    url: `/api/v1/machine-tool-updates/${encodeURIComponent(updateId)}/open-store`,
    throwOnError: true,
  })
  return data as MachineToolUpdate
}
