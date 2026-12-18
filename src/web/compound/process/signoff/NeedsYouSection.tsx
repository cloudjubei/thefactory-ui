import { runNeedsYouView, useRunNeedsYou, type NeedsYouSectionView } from '../../../../headless'
import Markdown from '../../Markdown'
import NeedsYouCards, { OpenDecisionLine } from './NeedsYouCards'
import SignoffSection from './SignoffSection'

export type NeedsYouSectionProps = {
  section: NeedsYouSectionView
}

/**
 * The report's "Needs you" section. At a run's sign-off its items are cards to
 * discuss or settle, and the header says how many decisions are left; anywhere
 * else they are the report's plain list. While the run waits on the person,
 * the decision it waits for leads.
 */
export default function NeedsYouSection({ section }: NeedsYouSectionProps) {
  const actions = useRunNeedsYou()
  if (actions) {
    const view = runNeedsYouView(
      section.body,
      actions.resolutions,
      actions.projectId,
      section.decision,
    )
    return (
      <SignoffSection
        title={section.title}
        summary={view.summary}
        defaultOpen={section.open}
        attention={view.attention}
      >
        <NeedsYouCards view={view} actions={actions} />
      </SignoffSection>
    )
  }
  return (
    <SignoffSection
      title={section.title}
      summary={section.summary}
      defaultOpen={section.open}
      attention={section.attention}
    >
      {section.decision ? <OpenDecisionLine decision={section.decision} /> : null}
      {section.body.length > 0 ? (
        <ul className="m-0 flex list-disc flex-col gap-1.5 pl-4 text-[13px] text-(--text-secondary)">
          {section.body.map((d) => (
            <li key={d}>
              <Markdown text={d} inline />
            </li>
          ))}
        </ul>
      ) : section.decision ? null : (
        <span className="text-[13px] text-(--text-secondary)">Nothing is left for you.</span>
      )}
    </SignoffSection>
  )
}
