import { useMemo } from 'react'
import { useApi } from '../api/ApiContext'
import { slackOAuthRedirectUrl } from '../utils/colleagueReviewSource'
import { recordingSitesOffered } from '../utils/connectionKinds'
import { useRecordingSites } from './useRecordingSites'

export type NewConnectionSources = {
  /** The recording sites there are; undefined while they are read. */
  sites: { id: string; name: string }[] | undefined
  /** Where Slack sends the person back to, to register with their Slack app. */
  slackRedirectUrl: string
}

/** What the New connection form offers from the backend: its recording sites and Slack's return address. */
export function useNewConnectionSources(): NewConnectionSources {
  const { view } = useRecordingSites()
  const { apiBaseUrl } = useApi()
  return useMemo(
    () => ({
      sites: recordingSitesOffered(view),
      slackRedirectUrl: slackOAuthRedirectUrl(apiBaseUrl),
    }),
    [view, apiBaseUrl],
  )
}
