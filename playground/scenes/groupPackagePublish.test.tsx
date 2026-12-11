// @vitest-environment jsdom
import { cleanup, render, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { GROUP_PACKAGE_PUBLISH_SCENES } from './groupPackagePublish'

afterEach(cleanup)

const show = (id: string) => {
  const state = GROUP_PACKAGE_PUBLISH_SCENES[0]!.states.find((s) => s.id === id)
  if (!state) throw new Error(`The package publish scene has no ${id} state`)
  return render(state.render())
}

describe('the publish between group legs', () => {
  it('shows the publish under way, and the legs waiting on its version', async () => {
    const view = show('publishing')
    await waitFor(() => expect(view.getByText('thefactory-ui@0.4.3')).toBeTruthy(), {
      timeout: 10000,
    })
    expect(view.getByText('Publishing')).toBeTruthy()
    expect(view.getByText('Merged · publishing')).toBeTruthy()
    expect(view.getAllByText('Waits for thefactory-ui@0.4.3 to be published.')).toHaveLength(2)
  }, 15000)

  it('asks for the confirm in place, with the deployment’s own publish step', async () => {
    const view = show('confirming')
    await waitFor(() => expect(view.getByText('Confirm to publish')).toBeTruthy(), {
      timeout: 10000,
    })
    expect(view.getByText(/nothing reaches npm before you do/)).toBeTruthy()
    expect(view.getAllByText(/thefactory-ui@0\.4\.3/).length).toBeGreaterThan(1)
  }, 15000)

  it('says what was published, and lets the waiting legs go', async () => {
    const view = show('published')
    await waitFor(
      () => expect(view.getByText('thefactory-ui@0.4.3 is on the registry.')).toBeTruthy(),
      { timeout: 10000 },
    )
    expect(view.queryByText('Waits for thefactory-ui@0.4.3 to be published.')).toBeNull()
  }, 15000)

  it('parks naming why, offering to publish again or carry on without it', async () => {
    const view = show('parked')
    await waitFor(() => expect(view.getByText('Publish again')).toBeTruthy(), { timeout: 10000 })
    expect(view.getByText('Carry on without publishing')).toBeTruthy()
    expect(view.getAllByText(/stopped before it published/).length).toBeGreaterThan(0)
    expect(view.getByText('Merged · not published')).toBeTruthy()
  }, 15000)
})
