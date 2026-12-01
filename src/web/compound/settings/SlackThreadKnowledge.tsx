import {
  SLACK_THREAD_KNOWLEDGE_TEXT as TEXT,
  type SlackThreadAction,
  type SlackThreadKnowledgeView,
} from '../../../headless'
import Alert from '../../primitives/Alert'
import { Button } from '../../primitives/Button'
import Field from '../../primitives/Field'
import { Input } from '../../primitives/Input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../primitives/Select'

export type SlackThreadKnowledgeActions = {
  onLinkChange: (link: string) => void
  onProjectChange: (projectId: string) => void
  /** Keep the thread in the project's knowledge, with a story when `story`; a press while one is on its way does nothing. */
  onSave: (action: SlackThreadAction) => void
  /** Open the story made; without it, its title shows as text. */
  onOpenStory?: (projectId: string, storyId: string) => void
  onSignInAgain: () => void
}

export type SlackThreadKnowledgeProps = SlackThreadKnowledgeActions & {
  view: SlackThreadKnowledgeView
}

/**
 * A Slack thread brought in: its link, the group project to keep it in, and
 * Add to knowledge or Make a story. After a save it says where it went, with
 * the thread's link and the story; saving the same thread again updates it.
 */
export function SlackThreadKnowledge({
  view,
  onLinkChange,
  onProjectChange,
  onSave,
  onOpenStory,
  onSignInAgain,
}: SlackThreadKnowledgeProps) {
  const { saved } = view
  const story = saved?.story
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <p className="m-0 text-[12.5px] text-(--text-secondary)">{TEXT.intro}</p>
      <Field label={TEXT.link} hint={TEXT.linkHint} error={view.linkProblem}>
        <Input
          value={view.link}
          onChange={(e) => onLinkChange(e.target.value)}
          placeholder={TEXT.linkPlaceholder}
          autoComplete="off"
          spellCheck={false}
        />
      </Field>
      {view.noProjects ? (
        <p className="m-0 text-[12.5px] text-(--text-secondary)">{TEXT.noProjects}</p>
      ) : (
        <Field label={TEXT.project}>
          <Select value={view.projectId ?? ''} onValueChange={onProjectChange}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {view.projects.map((project) => (
                <SelectItem key={project.id} value={project.id}>
                  {project.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          variant="secondary"
          loading={view.saving === 'knowledge'}
          disabled={!view.canSave}
          onClick={() => onSave('knowledge')}
        >
          {TEXT.addToKnowledge}
        </Button>
        <Button
          size="sm"
          variant="secondary"
          loading={view.saving === 'story'}
          disabled={!view.canSave}
          onClick={() => onSave('story')}
        >
          {TEXT.makeStory}
        </Button>
      </div>
      {view.error ? (
        <Alert>
          <span className="flex flex-wrap items-center gap-2">
            <span className="min-w-0 break-words">{view.error}</span>
            {view.signInAgain ? (
              <Button size="sm" variant="secondary" onClick={onSignInAgain}>
                {TEXT.signInAgain}
              </Button>
            ) : null}
          </span>
        </Alert>
      ) : null}
      {saved ? (
        <div className="flex min-w-0 flex-col gap-1 rounded-md border border-(--border-subtle) px-3 py-2">
          <span className="text-[13px] font-medium">{saved.line}</span>
          <span className="flex min-w-0 flex-wrap items-center gap-x-2 text-[12px] text-(--text-secondary)">
            <span className="min-w-0 break-words">{saved.document}</span>
            {saved.permalink ? (
              <a
                href={saved.permalink}
                target="_blank"
                rel="noreferrer noopener"
                className="text-(--accent-primary) hover:underline"
              >
                {TEXT.openInSlack}
              </a>
            ) : null}
          </span>
          {story ? (
            <span className="flex min-w-0 flex-wrap items-center gap-x-1.5 text-[12px]">
              <span className="text-(--text-secondary)">{TEXT.story}:</span>
              {onOpenStory ? (
                <button
                  type="button"
                  className="min-w-0 text-left break-words text-(--accent-primary) hover:underline"
                  onClick={() => onOpenStory(story.projectId, story.storyId)}
                >
                  {story.title}
                </button>
              ) : (
                <span className="min-w-0 break-words">{story.title}</span>
              )}
            </span>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
