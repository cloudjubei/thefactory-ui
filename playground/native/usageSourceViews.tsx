import { View } from 'react-native'
import type { ChatMessageLike } from '../../src/headless/utils/chatTypes'
import MessageRow from '../../src/native/compound/chat/MessageRow'
import type { NativeView } from './views'

const noop = () => {}

const API_USAGE: ChatMessageLike = {
  id: 'usage-api',
  role: 'assistant',
  model: 'gpt-5.5',
  content: 'An API turn names where its tokens were spent, on the usage chip.',
  usage: { promptTokens: 1200, completionTokens: 300, cost: 0.0102, source: 'api' },
}

const CLI_USAGE: ChatMessageLike = {
  id: 'usage-cli',
  role: 'assistant',
  model: 'cli-agent/claude-code/claude-sonnet-5',
  content: 'A CLI turn names the executor on its usage chip.',
  usage: {
    promptTokens: 5825,
    completionTokens: 860,
    cost: 0,
    billing: 'subscription',
    source: 'cli',
    cliTool: 'claude-code',
  },
}

const STORED_BEFORE_SOURCE: ChatMessageLike = {
  id: 'usage-before',
  role: 'assistant',
  model: 'gpt-5',
  content: 'A message stored before source was kept still shows only the charge.',
  usage: { promptTokens: 100, completionTokens: 20, cost: 0.001 },
}

const MESSAGES = [API_USAGE, CLI_USAGE, STORED_BEFORE_SOURCE]

/**
 * The per-message `$` chip with its API/CLI source, on mobile:
 * `?view=usage-source`.
 */
export const USAGE_SOURCE_VIEWS: readonly NativeView[] = [
  {
    id: 'usage-source',
    title: 'Usage chip, API or CLI',
    render: () => (
      <View style={{ padding: 16, gap: 24, width: 390, maxWidth: '100%' }}>
        {MESSAGES.map((msg, i) => (
          <MessageRow
            key={msg.id}
            msg={msg}
            globalIndex={i}
            totalMessages={MESSAGES.length}
            isThinking={false}
            isLast={i === MESSAGES.length - 1}
            prevUserMessagesLen={0}
            enhancedTotalLength={MESSAGES.length}
            onShowUsage={noop}
          />
        ))}
      </View>
    ),
  },
]
