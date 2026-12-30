import type { BranchCleanUp, BranchCleanUpInput, BranchCleanUpResult } from 'thefactory-tools/types'
import { confirmBranchCleanUp as postConfirm, getBranchCleanUp } from './generated/sdk.gen'

/** What a project's branch clean-up would delete now, and what it keeps. */
export async function readBranchCleanUp(projectId: string): Promise<BranchCleanUp> {
  const { data } = await getBranchCleanUp({ path: { projectId }, throwOnError: true })
  return data
}

/** Confirm a project's list: each branch is deleted only while it is still at the commit listed. */
export async function confirmBranchCleanUp(
  projectId: string,
  body: BranchCleanUpInput,
): Promise<BranchCleanUpResult> {
  const { data } = await postConfirm({ path: { projectId }, body, throwOnError: true })
  return data
}
