import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({ createProject: vi.fn(), listOverseerAuthProviders: vi.fn() }))

vi.mock('../../headless/api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../headless/api')>()),
  ...api,
}))
vi.mock('../../headless', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../headless')>()),
  useOverseer: () => ({
    isLoaded: true,
    state: { setupCompleted: true, hasRemote: false },
    refresh: async () => {},
  }),
  useProjects: () => ({ projects: [], refresh: async () => {}, setActiveProjectId: () => {} }),
}))

import WelcomeView from './WelcomeView'

const answered = (status: number, data: unknown) =>
  Object.assign(new Error(`Request failed with status code ${status}`), {
    isAxiosError: true,
    response: { status, data },
  })

async function form(card: string): Promise<void> {
  api.listOverseerAuthProviders.mockResolvedValue({ data: { providers: [], githubFlows: [] } })
  render(<WelcomeView />)
  fireEvent.click(await screen.findByRole('button', { name: card }))
}

const fill = (label: RegExp, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } })

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe('a new project whose id is taken', () => {
  it('says so on the new project form, and creates once the id is free', async () => {
    await form('Set up…')
    fill(/^Project ID/, 'shop')
    fill(/^Title/, 'Shop')
    fill(/^Description/, 'A shop')
    api.createProject.mockRejectedValueOnce(answered(409, { error: 'Project shop already exists' }))
    fireEvent.submit(screen.getByLabelText(/^Title/).closest('form')!)
    expect(await screen.findByText('Project shop already exists')).toBeTruthy()
    api.createProject.mockResolvedValueOnce({ data: { id: 'shop-2' } })
    fill(/^Project ID/, 'shop-2')
    fireEvent.submit(screen.getByLabelText(/^Title/).closest('form')!)
    await waitFor(() => expect(screen.queryByText('Project shop already exists')).toBeNull())
    expect(api.createProject.mock.calls[1]?.[0]).toMatchObject({ body: { id: 'shop-2' } })
  })

  it('says so on the import form, where the id comes from the repository', async () => {
    await form('Import…')
    fill(/^Git repository URL/, 'https://github.com/org/till.git')
    fill(/^Title/, 'Till')
    fill(/^Description/, 'A till')
    api.createProject.mockRejectedValueOnce(answered(409, { error: 'Project till already exists' }))
    fireEvent.submit(screen.getByLabelText(/^Title/).closest('form')!)
    expect(await screen.findByText('Project till already exists')).toBeTruthy()
  })

  it('keeps the plain reason when the request never got an answer', async () => {
    await form('Set up…')
    fill(/^Project ID/, 'shop')
    fill(/^Title/, 'Shop')
    fill(/^Description/, 'A shop')
    api.createProject.mockRejectedValueOnce(new Error('The page is closing.'))
    fireEvent.submit(screen.getByLabelText(/^Title/).closest('form')!)
    expect(await screen.findByText('The page is closing.')).toBeTruthy()
  })
})
