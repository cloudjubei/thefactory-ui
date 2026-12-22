import type {
  DeploymentRecipe,
  DeploymentSignInNeed,
  DeploymentStep,
  DeploymentVersionPick,
  ProcessDecisionClient,
} from 'thefactory-tools/types'
import type {
  DeploymentGroupRunRecord,
  DeploymentGroupStartBody,
  DeploymentGroupStarted,
  DeploymentPackageVersion,
  DeploymentRunRecord,
  DeploymentStartBody,
  DeploymentStepLog,
} from '../utils/deploymentTypes'
import { client } from './generated/client.gen'
import {
  answerDeploymentVersion as answerDeploymentVersionCall,
  getDeploymentPackage as getDeploymentPackageCall,
  revealDeploymentOutput as revealDeploymentOutputCall,
} from './generated/sdk.gen'

const JSON_HEADERS = { 'Content-Type': 'application/json' }

const projectBase = (projectId: string): string =>
  `/api/v1/projects/${encodeURIComponent(projectId)}`

const runBase = (runId: string): string => `/api/v1/deployments/${encodeURIComponent(runId)}`

async function post<T>(url: string, body: unknown): Promise<T> {
  const { data } = await client.post({ url, body, headers: JSON_HEADERS, throwOnError: true })
  return data as T
}

/** A project's recipe; null when it has none. Written by hand until the SDK is generated from these routes. */
export async function getDeploymentRecipe(projectId: string): Promise<DeploymentRecipe | null> {
  const { data } = await client.get({
    url: `${projectBase(projectId)}/deployment-recipe`,
    throwOnError: true,
  })
  return (data as { recipe: DeploymentRecipe | null }).recipe
}

/** Save a recipe's steps; a recipe that cannot run is refused (400) with every problem. */
export async function saveDeploymentRecipe(
  projectId: string,
  steps: DeploymentStep[],
): Promise<DeploymentRecipe> {
  const { data } = await client.put({
    url: `${projectBase(projectId)}/deployment-recipe`,
    body: { steps },
    headers: JSON_HEADERS,
    throwOnError: true,
  })
  return data as DeploymentRecipe
}

/** The package the project's publish puts out, as its package.json holds it now; null when it has none. */
export async function getDeploymentPackage(
  projectId: string,
): Promise<DeploymentPackageVersion | null> {
  const { data } = await getDeploymentPackageCall({ path: { projectId }, throwOnError: true })
  return (data as { package: DeploymentPackageVersion | null }).package
}

export async function listDeployments(projectId: string): Promise<DeploymentRunRecord[]> {
  const { data } = await client.get({
    url: `${projectBase(projectId)}/deployments`,
    throwOnError: true,
  })
  return (data as { runs: DeploymentRunRecord[] }).runs
}

export function startDeployment(
  projectId: string,
  body: DeploymentStartBody,
): Promise<DeploymentRunRecord> {
  return post(`${projectBase(projectId)}/deployments`, body)
}

/** The sign-in a start of the project with these skips would ask for first; null when it would start. */
export async function checkDeploymentSignIn(
  projectId: string,
  body: { skipStepIds?: string[] },
): Promise<DeploymentSignInNeed | null> {
  const out = await post<{ signIn: DeploymentSignInNeed | null }>(
    `${projectBase(projectId)}/deployments/sign-in-check`,
    body,
  )
  return out.signIn
}

/** The one sign-in a group start of these projects would ask for first; null when it would start. */
export async function checkGroupDeploymentSignIn(
  groupId: string,
  body: { projects: Array<{ projectId: string; skipStepIds?: string[] }> },
): Promise<DeploymentSignInNeed | null> {
  const out = await post<{ signIn: DeploymentSignInNeed | null }>(
    `/api/v1/groups/${encodeURIComponent(groupId)}/deployments/sign-in-check`,
    body,
  )
  return out.signIn
}

export async function getDeployment(runId: string): Promise<DeploymentRunRecord> {
  const { data } = await client.get({ url: runBase(runId), throwOnError: true })
  return data as DeploymentRunRecord
}

/** A step attempt's output from byte `from` on; the latest attempt when none is named. */
export async function getDeploymentStepLog(
  runId: string,
  stepId: string,
  query: { attempt?: number; from?: number } = {},
): Promise<DeploymentStepLog> {
  const { data } = await client.get({
    url: `${runBase(runId)}/steps/${encodeURIComponent(stepId)}/log`,
    query,
    throwOnError: true,
  })
  return data as DeploymentStepLog
}

/** Show a file a step built in Finder on the host Mac: only one the step recorded, while it is that build. */
export async function revealDeploymentOutput(
  runId: string,
  stepId: string,
  path: string,
): Promise<{ revealed: true }> {
  const { data } = await revealDeploymentOutputCall({
    path: { runId, stepId },
    body: { path },
    throwOnError: true,
  })
  return data
}

/** Answer a version ask: the versions to bump to, or none to build the current ones again. */
export async function answerDeploymentVersion(
  runId: string,
  body: { stepId: string; versions?: DeploymentVersionPick[]; decidedVia: ProcessDecisionClient },
): Promise<DeploymentRunRecord> {
  const { data } = await answerDeploymentVersionCall({ path: { runId }, body, throwOnError: true })
  return data as DeploymentRunRecord
}

/** Confirm the promotion the run waits on, naming the exact commit the person saw. */
export function confirmDeploymentStep(
  runId: string,
  body: { stepId: string; sha: string; decidedVia: ProcessDecisionClient },
): Promise<DeploymentRunRecord> {
  return post(`${runBase(runId)}/confirm`, body)
}

export function retryDeploymentStep(
  runId: string,
  body: { stepId: string; decidedVia: ProcessDecisionClient },
): Promise<DeploymentRunRecord> {
  return post(`${runBase(runId)}/retry`, body)
}

/** Carry on past a failed step: the first call only asks, a second for the same step carries on. */
export function skipDeploymentStep(
  runId: string,
  body: { stepId: string; decidedVia: ProcessDecisionClient },
): Promise<DeploymentRunRecord> {
  return post(`${runBase(runId)}/skip`, body)
}

export function stopDeployment(
  runId: string,
  body: { decidedVia: ProcessDecisionClient },
): Promise<DeploymentRunRecord> {
  return post(`${runBase(runId)}/stop`, body)
}

export async function listGroupDeployments(groupId: string): Promise<DeploymentGroupRunRecord[]> {
  const { data } = await client.get({
    url: `/api/v1/groups/${encodeURIComponent(groupId)}/deployments`,
    throwOnError: true,
  })
  return (data as { groupRuns: DeploymentGroupRunRecord[] }).groupRuns
}

/** Start the projects of a group that can start; the ones that cannot come back in `notStarted`. */
export function startGroupDeployment(
  groupId: string,
  body: DeploymentGroupStartBody,
): Promise<DeploymentGroupStarted> {
  return post(`/api/v1/groups/${encodeURIComponent(groupId)}/deployments`, body)
}

export async function getDeploymentGroupRun(
  groupRunId: string,
): Promise<{ groupRun: DeploymentGroupRunRecord; runs: DeploymentRunRecord[] }> {
  const { data } = await client.get({
    url: `/api/v1/deployment-group-runs/${encodeURIComponent(groupRunId)}`,
    throwOnError: true,
  })
  return data as { groupRun: DeploymentGroupRunRecord; runs: DeploymentRunRecord[] }
}
