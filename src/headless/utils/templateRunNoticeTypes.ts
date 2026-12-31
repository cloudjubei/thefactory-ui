import type { ShellTabKey } from './shellNav'

/** What a notice opens: a project's tab. */
export type NoticeTarget = { projectId: string; tab: ShellTabKey }

/** What happened to a run, as someone who only sees the app is told it. */
export type TemplateRunMoment = 'needs-you' | 'stopped' | 'finished'

export type TemplateRunNotification = {
  title: string
  body: string
  tag: string
  open: NoticeTarget
}

/** The runs that finished since the last look, and the finished runs to look against next. */
export type FinishedRunCheck<T> = { arrived: T[]; marks: ReadonlySet<string> }
