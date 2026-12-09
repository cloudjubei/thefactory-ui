import { redactRecording } from 'thefactory-tools/utils'
import { REPORT_ISSUE_OUTER_HTML_MAX } from '../../headless/utils/reportIssueConstants'

const LABEL_INPUT_TYPES = new Set(['button', 'submit', 'reset', 'image'])

function maskInputs(root: Element): void {
  const fields = [root, ...root.querySelectorAll('input, textarea')]
  for (const field of fields) {
    if (field instanceof HTMLTextAreaElement) field.textContent = ''
    else if (field instanceof HTMLInputElement && !LABEL_INPUT_TYPES.has(field.type))
      field.removeAttribute('value')
  }
}

/**
 * A picked element of Overseer as its note keeps it: its markup with every typed value left out
 * (inputs and text areas, as a recording masks them; a button's label stays), tokens redacted, and
 * cut to the most a pick keeps. The page itself is not touched.
 */
export function overseerPickMarkup(element: Element, max = REPORT_ISSUE_OUTER_HTML_MAX): string {
  const copy = element.cloneNode(true) as Element
  maskInputs(copy)
  return redactRecording(copy.outerHTML).slice(0, max)
}
