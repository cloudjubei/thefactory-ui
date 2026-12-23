import type { CliTool, ListCliImageVersionsResponse } from '../../headless/api/generated/types.gen'
import { FAKE_AT } from './stamps'

type CliImageRow = ListCliImageVersionsResponse['images'][number]

/**
 * Settings → CLI agents on the fake backend, once settled:
 * - Claude Code is behind (1.0.0 → 1.1.0). Update starts after
 *   {@link FAKE_CLI_IMAGE_START_DELAY_MS}, then the build succeeds.
 * - Cursor Agent is behind (1.0.0 → 1.1.0). Update starts, then the build fails
 *   at Verify version; the previous image stays.
 * - Codex is not built. Update's start request fails; the row stays Not built.
 * - Antigravity is not built. Update starts, then the build succeeds.
 */
export const FAKE_CLI_IMAGE_START_DELAY_MS = 3000

/** Gap between fake `cli:image-update` events, short and fixed so every run matches. */
export const FAKE_CLI_IMAGE_STEP_DELAY_MS = 400

export const FAKE_CLI_IMAGE_START_FAILED = 'The image build could not be started.'

export const FAKE_CLI_IMAGE_BUILD_FAILED = 'The new image did not report version 1.1.0.'

export const FAKE_CLI_IMAGES: ListCliImageVersionsResponse = {
  docker: 'ok',
  images: [
    {
      cli: 'claude-code',
      image: 'fake/claude-code',
      installed: '1.0.0',
      latest: '1.1.0',
      latestCheckedAt: FAKE_AT,
      state: 'update-available',
    },
    {
      cli: 'cursor-agent',
      image: 'fake/cursor-agent',
      installed: '1.0.0',
      latest: '1.1.0',
      latestCheckedAt: FAKE_AT,
      state: 'update-available',
    },
    {
      cli: 'codex',
      image: 'fake/codex',
      latest: '1.1.0',
      latestCheckedAt: FAKE_AT,
      state: 'not-built',
    },
    {
      cli: 'antigravity',
      image: 'fake/antigravity',
      latest: '1.0.0',
      latestCheckedAt: FAKE_AT,
      state: 'not-built',
    },
  ],
}

export type FakeCliImageOutcome = 'succeed' | 'fail-build' | 'fail-start'

export const FAKE_CLI_IMAGE_OUTCOME: Record<string, FakeCliImageOutcome> = {
  'claude-code': 'succeed',
  'cursor-agent': 'fail-build',
  codex: 'fail-start',
  antigravity: 'succeed',
}

export function fakeCliImageRow(cli: CliTool): CliImageRow | undefined {
  return FAKE_CLI_IMAGES.images.find((row) => row.cli === cli)
}
