import { describe, expect, it } from 'vitest'
import { renameActiveProjectSelection, resolveActiveProjectSelection } from './activeProject'

const project = (id: string, updatedAt?: string, createdAt?: string) => ({
  id,
  ...(updatedAt ? { updatedAt } : {}),
  ...(createdAt ? { createdAt } : {}),
})

describe('resolveActiveProjectSelection', () => {
  const projects = [
    project('old', '2026-01-01T00:00:00Z'),
    project('newest', '2026-10-07T00:00:00Z'),
    project('created-only', undefined, '2026-05-01T00:00:00Z'),
  ]

  it('keeps a current id that is still a project, as the same selection', () => {
    const selection = { id: 'old' }
    expect(resolveActiveProjectSelection(selection, projects)).toBe(selection)
  })

  it('falls back to the most recently updated project when there is none', () => {
    expect(resolveActiveProjectSelection({ id: undefined }, projects)).toEqual({ id: 'newest' })
  })

  it('falls back when the current id is no longer a project, remembering it', () => {
    expect(resolveActiveProjectSelection({ id: 'gone' }, projects)).toEqual({
      id: 'newest',
      missingId: 'gone',
    })
  })

  it('returns to the remembered project once it is listed again', () => {
    expect(resolveActiveProjectSelection({ id: 'newest', missingId: 'old' }, projects)).toEqual({
      id: 'old',
    })
  })

  it('keeps waiting for the remembered project while the fallback is listed', () => {
    const selection = { id: 'newest', missingId: 'gone' }
    expect(resolveActiveProjectSelection(selection, projects)).toBe(selection)
  })

  it('remembers the first missing project, not a fallback that went missing too', () => {
    expect(
      resolveActiveProjectSelection({ id: 'fallback', missingId: 'chosen' }, projects),
    ).toEqual({ id: 'newest', missingId: 'chosen' })
  })

  it('orders by createdAt when a project was never updated, and undated last', () => {
    expect(
      resolveActiveProjectSelection({ id: undefined }, [project('undated'), projects[2]]),
    ).toEqual({ id: 'created-only' })
  })

  it('returns the same selection while nothing is listed yet', () => {
    const selection = { id: undefined, missingId: 'old' }
    expect(resolveActiveProjectSelection(selection, [])).toBe(selection)
    const empty = { id: undefined }
    expect(resolveActiveProjectSelection(empty, [])).toBe(empty)
  })

  it('is undefined when there are no projects', () => {
    expect(resolveActiveProjectSelection({ id: 'old' }, [])).toEqual({
      id: undefined,
      missingId: 'old',
    })
  })
})

describe('renameActiveProjectSelection', () => {
  const rename = { fromId: 'old-app', toId: 'new-app' }

  it('moves the current id', () => {
    expect(renameActiveProjectSelection({ id: 'old-app' }, rename)).toEqual({ id: 'new-app' })
  })

  it('moves the remembered id after a fallback already replaced the current one', () => {
    expect(renameActiveProjectSelection({ id: 'other', missingId: 'old-app' }, rename)).toEqual({
      id: 'other',
      missingId: 'new-app',
    })
  })

  it('returns the same selection when neither id is the renamed project', () => {
    const selection = { id: 'other', missingId: 'gone' }
    expect(renameActiveProjectSelection(selection, rename)).toBe(selection)
    const plain = { id: undefined }
    expect(renameActiveProjectSelection(plain, rename)).toBe(plain)
  })
})
