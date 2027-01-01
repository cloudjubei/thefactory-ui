import { act, cleanup, render, screen, waitFor, within, fireEvent } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  GitCredentialsProvider,
  useGitCredentials,
} from '../../../headless/contexts/GitCredentialsContext'
import GitCredentialsSettings from './GitCredentialsSettings'
import {
  clearGitReauthorization,
  recordGitReauthorization,
} from '../../../headless/api/gitCredentialReauthorization'

const api = vi.hoisted(() => ({
  listGitCredentials: vi.fn(),
  createGitCredential: vi.fn(),
  updateGitCredential: vi.fn(),
  deleteGitCredential: vi.fn(),
  ws: { on: vi.fn(() => () => {}), onReconnect: vi.fn(() => () => {}) },
}))
vi.mock('../../../headless/api', async (original) => ({
  ...(await original<typeof import('../../../headless/api')>()),
  useApi: () => ({ ws: api.ws }),
}))
vi.mock('../../../headless/api/AuthContext', () => ({ useAuth: () => ({ token: 'app-token' }) }))
vi.mock('../../../headless/api/generated', async (original) => ({
  ...(await original<typeof import('../../../headless/api/generated')>()),
  ...api,
}))

const credentials = ['one', 'two'].map((id) => ({
  id,
  name: id,
  username: id,
  email: `${id}@example.com`,
  host: 'github.com',
  hasToken: true,
}))
const refused = (id: string) => ({
  response: { status: 401, data: { reason: 're-authorize', credentialId: id } },
})
let context: ReturnType<typeof useGitCredentials>
function Controls() {
  context = useGitCredentials()
  return <GitCredentialsSettings />
}

beforeEach(() => {
  vi.clearAllMocks()
  clearGitReauthorization()
  api.listGitCredentials.mockResolvedValue({ data: credentials })
  api.updateGitCredential.mockResolvedValue({ data: credentials[0] })
  api.deleteGitCredential.mockResolvedValue({})
})
afterEach(() => {
  cleanup()
  clearGitReauthorization()
})

describe('git credential re-authorization', () => {
  it('marks only the refused row, persists on refresh/metadata edits, and clears on token replacement', async () => {
    render(
      <GitCredentialsProvider>
        <Controls />
      </GitCredentialsProvider>,
    )
    await screen.findByText('one@example.com')
    act(() => {
      recordGitReauthorization(refused('one'))
      recordGitReauthorization(refused('one'))
    })
    expect(screen.getAllByRole('button', { name: 'Re-authorize' })).toHaveLength(1)
    expect(
      within(screen.getByText('two@example.com').parentElement!).queryByRole('alert'),
    ).toBeNull()
    await act(() => context.refresh())
    await act(() => context.updateCredentials('one', { name: 'renamed' }))
    expect(screen.getByRole('button', { name: 'Re-authorize' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Re-authorize' }))
    expect(screen.getByText('Re-authorize: one')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Sign in with GitHub' })).toBeTruthy()
    expect(screen.getByText(/select them in projects/)).toBeTruthy()
    await act(() => context.updateCredentials('one', { token: 'replacement' }))
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Re-authorize' })).toBeNull())
  })

  it('ignores unrelated/malformed responses and removes a deleted credential refusal', async () => {
    render(
      <GitCredentialsProvider>
        <Controls />
      </GitCredentialsProvider>,
    )
    await screen.findByText('one@example.com')
    act(() => {
      recordGitReauthorization({ response: { status: 401, data: { credentialId: 'one' } } })
      recordGitReauthorization({
        response: { status: 403, data: { reason: 're-authorize', credentialId: 'one' } },
      })
      recordGitReauthorization({ response: { status: 401, data: { reason: 're-authorize' } } })
    })
    expect(context.reauthorizeCredentialIds).toEqual([])
    act(() => recordGitReauthorization(refused('two')))
    await act(() => context.deleteCredentials('two'))
    expect(context.reauthorizeCredentialIds).toEqual([])
  })
})

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

function renderSettings() {
  render(
    <GitCredentialsProvider>
      <Controls />
    </GitCredentialsProvider>,
  )
  return screen.findByText('one@example.com')
}

async function renameOne(to: string) {
  fireEvent.click(screen.getAllByRole('button', { name: 'Edit' })[0]!)
  fireEvent.change(
    screen.getByDisplayValue('one@example.com').closest('form')!.querySelector('input')!,
    {
      target: { value: to },
    },
  )
  fireEvent.click(screen.getByRole('button', { name: 'Save' }))
}

describe('saving a git credential', () => {
  it('closes the form and shows the edit at once, before the backend answers', async () => {
    const saved = deferred<{ data: (typeof credentials)[number] }>()
    api.updateGitCredential.mockReturnValue(saved.promise)
    await renderSettings()
    await renameOne('renamed')
    expect(screen.queryByText('Edit: one')).toBeNull()
    expect(screen.getByText('renamed')).toBeTruthy()
    expect(api.updateGitCredential).toHaveBeenCalledWith(
      expect.objectContaining({
        path: { id: 'one' },
        body: expect.objectContaining({ name: 'renamed' }),
      }),
    )
    api.listGitCredentials.mockResolvedValue({
      data: [{ ...credentials[0]!, name: 'renamed' }, credentials[1]!],
    })
    await act(async () => saved.resolve({ data: { ...credentials[0]!, name: 'renamed' } }))
    expect(screen.getByText('renamed')).toBeTruthy()
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('puts a failed edit back with a short error, and Try again saves it again', async () => {
    const saved = deferred<never>()
    api.updateGitCredential.mockReturnValueOnce(saved.promise)
    await renderSettings()
    await renameOne('renamed')
    await act(async () => saved.reject(new Error('backend down')))
    expect(screen.queryByText('renamed')).toBeNull()
    expect(screen.getByText('one@example.com')).toBeTruthy()
    expect(screen.getByRole('alert').textContent).toContain('one was not saved.')
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(screen.getByText('renamed')).toBeTruthy()
    expect(screen.queryByRole('alert')).toBeNull()
    expect(api.updateGitCredential).toHaveBeenCalledTimes(2)
    expect(api.updateGitCredential.mock.calls[1]).toEqual(api.updateGitCredential.mock.calls[0])
  })

  it('lists a new credential at once and takes it off with a short error when it fails', async () => {
    const saved = deferred<never>()
    api.createGitCredential.mockReturnValueOnce(saved.promise)
    await renderSettings()
    const input = { name: 'three', username: 'three', email: 'three@example.com', token: 't' }
    let failure: Promise<unknown> = Promise.resolve()
    act(() => {
      failure = context.createCredentials(input).catch((err: unknown) => err)
    })
    expect(screen.getByText('three@example.com')).toBeTruthy()
    await act(async () => {
      saved.reject(new Error('backend down'))
      await failure
    })
    expect(screen.queryByText('three@example.com')).toBeNull()
    expect(screen.getByRole('alert').textContent).toContain('three was not saved.')
    api.createGitCredential.mockResolvedValueOnce({ data: { ...credentials[0]!, id: 'three' } })
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(screen.getByText('three@example.com')).toBeTruthy()
    expect(api.createGitCredential).toHaveBeenLastCalledWith(
      expect.objectContaining({ body: input }),
    )
  })
})
