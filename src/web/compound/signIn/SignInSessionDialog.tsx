import { Modal } from '../../primitives/Modal'
import SignInSessionPanel, { type SignInSessionPanelProps } from './SignInSessionPanel'

export type SignInSessionDialogProps = Omit<SignInSessionPanelProps, 'className'>

const PANEL = {
  browser: 'sm:h-[min(820px,90vh)] sm:!max-w-[1100px]',
  prompt: 'sm:!max-w-lg',
} as const

/**
 * A sign-in shown over whatever the person was on: a recording site's live
 * page nearly fills the window on a desktop, a sign-in that finishes in the
 * browser is a small card; either fills a phone's screen. It closes only by
 * its Close button or by itself: a press beside it or Escape, both easy to
 * make while signing in, leave it open.
 */
export default function SignInSessionDialog(props: SignInSessionDialogProps) {
  return (
    <Modal
      isOpen
      onClose={props.onClose}
      hideHeader
      closeOnEsc={false}
      closeOnOverlayClick={false}
      contentClassName="!p-0 flex min-h-0 flex-col !overflow-hidden"
      panelClassName={`overflow-hidden ${PANEL[props.view.surface]} max-sm:h-dvh max-sm:max-h-dvh max-sm:rounded-none max-sm:border-0`}
    >
      <SignInSessionPanel {...props} />
    </Modal>
  )
}
