import { SIGNOFF_DETAILS_COPY } from './signoffDetailsConstants'
import type {
  SignoffDetailsInput,
  SignoffDetailsRow,
  SignoffDetailsSection,
  SignoffDetailsView,
} from './signoffDetailsTypes'
import { TICKET_POST_TEXT } from './ticketPostConstants'

const { separator } = SIGNOFF_DETAILS_COPY

function acceptedWords(section: SignoffDetailsSection): string[] {
  if (section.standing !== 'passed' && section.standing !== 'accepted') return []
  return [
    ...(section.standing === 'accepted' ? [SIGNOFF_DETAILS_COPY.withoutVerify(section.name)] : []),
    ...(section.mode === 'dry' ? [SIGNOFF_DETAILS_COPY.verifiedDry(section.name)] : []),
  ]
}

/**
 * The sign-off card's one folded Details section, under the answers: the files
 * outside the features' scope, what was accepted without its proof (sections
 * carried past Verify or verified dry, and each merge accepted dropping
 * changes), adding a file or proof, then what approving posts to tickets —
 * each a folded row with its line. `undefined` when none is there. Pure.
 */
export function signoffDetailsView(input: SignoffDetailsInput): SignoffDetailsView | undefined {
  const rows: (SignoffDetailsRow & { word: string })[] = []
  if (input.outsideScope.length > 0) {
    rows.push({
      key: 'scope',
      title: SIGNOFF_DETAILS_COPY.scopeTitle,
      summary: SIGNOFF_DETAILS_COPY.files(input.outsideScope.length),
      word: SIGNOFF_DETAILS_COPY.scopeWord(input.outsideScope.length),
    })
  }
  const accepted = [
    ...input.sections.flatMap(acceptedWords),
    ...input.dropped.map((d) => SIGNOFF_DETAILS_COPY.dropped(d.files.length, d.mergeSha)),
  ]
  if (accepted.length > 0) {
    rows.push({
      key: 'accepted',
      title: SIGNOFF_DETAILS_COPY.acceptedTitle,
      summary: accepted.join(separator),
      word: SIGNOFF_DETAILS_COPY.acceptedWord,
    })
  }
  if (input.filesAndProof) {
    rows.push({
      key: 'files',
      title: SIGNOFF_DETAILS_COPY.filesTitle,
      summary: SIGNOFF_DETAILS_COPY.addFiles,
      word: SIGNOFF_DETAILS_COPY.filesWord,
    })
  }
  if (input.ticket) {
    rows.push({
      key: 'ticket',
      title: TICKET_POST_TEXT.heading,
      summary: input.ticket,
      word: SIGNOFF_DETAILS_COPY.ticketWord,
    })
  }
  if (rows.length === 0) return undefined
  return {
    title: SIGNOFF_DETAILS_COPY.title,
    summary: rows.map((r) => r.word).join(separator),
    rows: rows.map(({ key, title, summary }) => ({ key, title, summary })),
  }
}
