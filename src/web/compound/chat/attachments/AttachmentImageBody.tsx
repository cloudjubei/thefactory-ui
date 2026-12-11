import { useEffect, useState } from 'react'
import type { AttachmentPointing } from '../../../../headless/hooks/useAttachmentPointing'
import type { AttachmentWhereInput } from '../../../../headless/utils/attachmentPointingTypes'
import { fitFrame } from '../../../../headless/utils/remoteBrowser'
import { useElementSize } from '../signoff/useElementSize'
import AttachmentMarkLayer from './AttachmentMarkLayer'

export type AttachmentImageBodyProps = {
  pointing: AttachmentPointing
  url: string
  /** The where line beside the note box. */
  where: string
  onWhere: (input: AttachmentWhereInput) => void
}

/** An attached picture, whole and centred, with its notes drawn on it and Mark or Capture over it. */
export default function AttachmentImageBody({
  pointing,
  url,
  where,
  onWhere,
}: AttachmentImageBodyProps) {
  const [stage, setStage] = useState<HTMLDivElement | null>(null)
  const room = useElementSize(stage)
  const [natural, setNatural] = useState<{ width: number; height: number } | null>(null)
  const fit =
    room && natural
      ? fitFrame({ width: room.w, height: room.h }, natural)
      : { x: 0, y: 0, width: 0, height: 0 }
  useEffect(() => {
    if (natural) onWhere({ size: natural })
  }, [natural, onWhere])
  return (
    <div className="relative min-h-0 flex-1 overflow-hidden bg-(--surface-muted)">
      <div ref={setStage} className="absolute inset-4">
        <img
          src={url}
          alt={pointing.attachment.title}
          draggable={false}
          onLoad={({ currentTarget: image }) =>
            setNatural({ width: image.naturalWidth, height: image.naturalHeight })
          }
          className="absolute select-none shadow-(--shadow-2)"
          style={
            fit.width > 0
              ? { left: fit.x, top: fit.y, width: fit.width, height: fit.height }
              : { visibility: 'hidden' }
          }
        />
        {natural && fit.width > 0 ? (
          <div
            className="absolute"
            style={{ left: fit.x, top: fit.y, width: fit.width, height: fit.height }}
          >
            <AttachmentMarkLayer
              pointing={pointing}
              shown={{
                drawnWidth: fit.width,
                drawnHeight: fit.height,
                naturalWidth: natural.width,
                naturalHeight: natural.height,
              }}
              place={pointing.place}
              where={where}
            />
          </div>
        ) : null}
      </div>
    </div>
  )
}
