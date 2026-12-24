import { Fragment } from 'react'
import { linkedTextParts } from '../../headless/utils/linkedTextUtils'

export type LinkedTextProps = {
  /** Words that may name web pages, such as a failed sign-in's reason. */
  text: string
}

/**
 * Text whose web pages are links, each named by the site it opens, opening in
 * the device's own browser: a failed sign-in that names the page to verify an
 * account on shows that page as a link the person presses. A link reads in the
 * accent's soft colour, which stays readable on an error alert, and its full
 * address shows on hover.
 */
export default function LinkedText({ text }: LinkedTextProps) {
  return (
    <>
      {linkedTextParts(text).map((part, index) =>
        part.kind === 'text' ? (
          <Fragment key={index}>{part.text}</Fragment>
        ) : (
          <a
            key={index}
            href={part.url}
            title={part.url}
            target="_blank"
            rel="noreferrer noopener"
            className="text-(--accent-soft-fg) underline"
          >
            {part.label}
          </a>
        ),
      )}
    </>
  )
}
