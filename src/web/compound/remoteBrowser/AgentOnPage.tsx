import { useState } from 'react'
import {
  REMOTE_BROWSER_AGENT_DRAW_MS,
  REMOTE_BROWSER_AGENT_MOVE_MS,
  REMOTE_BROWSER_AGENT_TEXT,
} from '../../../headless/utils/remoteBrowserConstants'
import type {
  RemoteBrowserAgentMark,
  RemoteBrowserPoint,
} from '../../../headless/utils/remoteBrowserTypes'

export type AgentOnPageProps = {
  /** What the agent does on the page shown, from `agentActivityMark`; `null` while it does nothing. */
  mark: RemoteBrowserAgentMark | null
}

const AGENT = 'var(--status-running-bg)'
const PAD = 4

/**
 * The agent at work over its page: a labelled pointer in the agent's colour that moves to what it
 * acts on, an outline round it, and an area it marks outlined as it goes. The pointer stays where
 * it was for a step on the whole page and fades once the agent is done. Takes no pointer.
 */
export default function AgentOnPage({ mark }: AgentOnPageProps) {
  const [last, setLast] = useState<RemoteBrowserPoint | null>(null)
  const pointer = mark?.pointer ?? null
  if (pointer && (pointer.x !== last?.x || pointer.y !== last.y)) setLast(pointer)
  const at = pointer ?? last
  const box = mark?.box ?? null
  return (
    <div data-agent-on-page className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
      {box && mark?.action === 'marking' ? (
        <svg
          key={`${box.x},${box.y},${box.width},${box.height}`}
          data-agent-mark
          aria-hidden
          className="absolute overflow-visible"
          style={{ left: box.x, top: box.y, width: box.width, height: box.height }}
        >
          <rect
            x={1}
            y={1}
            width={Math.max(0, box.width - 2)}
            height={Math.max(0, box.height - 2)}
            rx={3}
            pathLength={1}
            strokeDasharray="1"
            strokeDashoffset={1}
            fill={`color-mix(in srgb, ${AGENT} 8%, transparent)`}
            stroke={AGENT}
            strokeWidth={2}
          >
            <animate
              attributeName="stroke-dashoffset"
              from="1"
              to="0"
              dur={`${REMOTE_BROWSER_AGENT_DRAW_MS}ms`}
              fill="freeze"
            />
          </rect>
        </svg>
      ) : box ? (
        <div
          data-agent-outline
          className="absolute rounded-md border-2 border-solid"
          style={{
            left: box.x - PAD,
            top: box.y - PAD,
            width: box.width + PAD * 2,
            height: box.height + PAD * 2,
            borderColor: AGENT,
            background: `color-mix(in srgb, ${AGENT} 10%, transparent)`,
            transition: `left ${REMOTE_BROWSER_AGENT_MOVE_MS}ms ease-out, top ${REMOTE_BROWSER_AGENT_MOVE_MS}ms ease-out, width ${REMOTE_BROWSER_AGENT_MOVE_MS}ms ease-out, height ${REMOTE_BROWSER_AGENT_MOVE_MS}ms ease-out`,
          }}
        />
      ) : null}
      {at ? (
        <div
          data-agent-pointer
          className="absolute"
          style={{
            left: at.x,
            top: at.y,
            opacity: mark ? 1 : 0,
            transition: `left ${REMOTE_BROWSER_AGENT_MOVE_MS}ms ease-in-out, top ${REMOTE_BROWSER_AGENT_MOVE_MS}ms ease-in-out, opacity 200ms`,
          }}
        >
          <svg
            aria-hidden
            width="18"
            height="20"
            viewBox="0 0 18 20"
            className="absolute -left-[2px] -top-[2px] drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]"
          >
            <path
              d="M2 2 L2 16 L6 12.5 L9 18.5 L11.5 17.3 L8.6 11.4 L14 11.4 Z"
              fill={AGENT}
              stroke="#fff"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
          </svg>
          <span
            className="absolute left-3 top-4 whitespace-nowrap rounded-full px-1.5 py-px text-[11px] font-semibold text-(--status-running-fg) shadow-[0_0_0_1.5px_#fff]"
            style={{ background: AGENT }}
          >
            {REMOTE_BROWSER_AGENT_TEXT.pointer}
          </span>
        </div>
      ) : null}
    </div>
  )
}
