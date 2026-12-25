import { CHOOSER_CANCEL_LABEL, MERGE_LABEL } from './approveNotePressesConstants'

/** Stands in for the merge chooser of both platforms: one way to bring the work in, and back. */
export default function MergeChooser({
  onChoose,
  onCancel,
}: {
  onChoose: (decision: { mode: 'merge' }) => void
  onCancel: () => void
}) {
  return (
    <>
      <button onClick={() => onChoose({ mode: 'merge' })}>{MERGE_LABEL}</button>
      <button onClick={onCancel}>{CHOOSER_CANCEL_LABEL}</button>
    </>
  )
}
