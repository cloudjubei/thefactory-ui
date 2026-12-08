import { describe, expect, it } from 'vitest'
import {
  openTicketLabel,
  ticketProviderName,
  ticketProviderOf,
  ticketProviderOrDefault,
  ticketReadFailedLine,
  ticketRefKey,
} from './ticketProvider'

describe('ticketProviderOf', () => {
  it.each([
    ['jira', 'jira'],
    ['azure-devops', 'azure-devops'],
    ['github', undefined],
    ['', undefined],
    ['toString', undefined],
    [undefined, undefined],
    [42, undefined],
    [{ provider: 'jira' }, undefined],
  ])('reads %j as %j', (value, expected) => {
    expect(ticketProviderOf(value)).toBe(expected)
  })
})

describe('ticketProviderOrDefault', () => {
  it('keeps a known provider', () => {
    expect(ticketProviderOrDefault('azure-devops')).toBe('azure-devops')
  })

  it.each([undefined, null, 'github', ''])('reads %j as Jira, as the backend does', (value) => {
    expect(ticketProviderOrDefault(value)).toBe('jira')
  })
})

describe('provider words', () => {
  it('names each provider', () => {
    expect(ticketProviderName('jira')).toBe('Jira')
    expect(ticketProviderName('azure-devops')).toBe('Azure DevOps')
  })

  it('opens a ticket in its own system', () => {
    expect(openTicketLabel('jira')).toBe('Open in Jira')
    expect(openTicketLabel('azure-devops')).toBe('Open in Azure DevOps')
  })

  it('says where a ticket could not be read from', () => {
    expect(ticketReadFailedLine('jira')).toBe('Could not read the ticket from Jira.')
    expect(ticketReadFailedLine('azure-devops')).toBe(
      'Could not read the ticket from Azure DevOps.',
    )
  })
})

describe('ticketRefKey', () => {
  it.each([
    [{ provider: 'azure-devops', externalId: 'acme/4241' }, '4241'],
    [{ provider: 'azure-devops', externalId: 'my%2Forg/7' }, '7'],
    [{ provider: 'azure-devops', externalId: '4241' }, '4241'],
    [{ provider: 'azure-devops', externalId: 'acme/' }, 'acme/'],
    [{ provider: 'jira', externalId: 'ENG-12' }, 'ENG-12'],
    [{ provider: 'github', externalId: 'acme/web#3' }, 'acme/web#3'],
  ])('reads %j as %s', (ref, expected) => {
    expect(ticketRefKey(ref)).toBe(expected)
  })
})
