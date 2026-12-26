import BottomSheet from '../../primitives/BottomSheet'
import SupervisorDrawer, { type SupervisorDrawerProps } from './SupervisorDrawer'

export type SupervisorSheetProps = Omit<SupervisorDrawerProps, 'closing'> & {
  isOpen: boolean
}

/** The supervisor drawer in a slide-up sheet, as the project chat's sheet holds the chat. */
export default function SupervisorSheet({ isOpen, onClose, ...drawer }: SupervisorSheetProps) {
  return (
    <BottomSheet isOpen={isOpen} onClose={onClose} maxHeightFraction={0.95} fillHeight>
      <SupervisorDrawer {...drawer} onClose={onClose} closing={!isOpen} />
    </BottomSheet>
  )
}
