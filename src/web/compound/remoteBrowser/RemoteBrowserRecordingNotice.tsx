export type RemoteBrowserRecordingNoticeProps = {
  /** `remoteBrowserRecordingNotice(state.recording)`: given only once a recording stopped at its cap. */
  text: string
}

/** The pointing bar's line once a recording stopped by itself: `Stopped at 10:00, the longest a recording runs.` */
export default function RemoteBrowserRecordingNotice({ text }: RemoteBrowserRecordingNoticeProps) {
  return (
    <span role="status" className="min-w-0 text-[12px] text-(--color-red-700)">
      {text}
    </span>
  )
}
