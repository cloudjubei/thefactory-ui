import { FAKE_BACKEND_WS_TEXT_FRAME } from './fakeBackendConstants'
import {
  FAKE_BACKEND_WS_EIGHT_BYTE_LENGTH,
  FAKE_BACKEND_WS_TEXT_OPCODE,
  FAKE_BACKEND_WS_TWO_BYTE_LENGTH,
} from './fakeSocketFramesConstants'

/** One text message as a server frame, its length in as many bytes as it needs. */
export function textFrame(text: string): Buffer {
  const payload = Buffer.from(text)
  const length = payload.length
  if (length < FAKE_BACKEND_WS_TWO_BYTE_LENGTH)
    return Buffer.concat([Buffer.from([FAKE_BACKEND_WS_TEXT_FRAME, length]), payload])
  if (length < 0x10000) {
    const head = Buffer.from([FAKE_BACKEND_WS_TEXT_FRAME, FAKE_BACKEND_WS_TWO_BYTE_LENGTH, 0, 0])
    head.writeUInt16BE(length, 2)
    return Buffer.concat([head, payload])
  }
  const head = Buffer.alloc(10)
  head[0] = FAKE_BACKEND_WS_TEXT_FRAME
  head[1] = FAKE_BACKEND_WS_EIGHT_BYTE_LENGTH
  head.writeBigUInt64BE(BigInt(length), 2)
  return Buffer.concat([head, payload])
}

/** The text messages in what a client sent, unmasked; a frame cut short ends the reading. */
export function readClientTextFrames(chunk: Buffer): string[] {
  const texts: string[] = []
  let at = 0
  while (at + 2 <= chunk.length) {
    const opcode = (chunk[at] ?? 0) & 0x0f
    const second = chunk[at + 1] ?? 0
    const isMasked = (second & 0x80) !== 0
    let length = second & 0x7f
    let offset = at + 2
    if (length === FAKE_BACKEND_WS_TWO_BYTE_LENGTH) {
      if (offset + 2 > chunk.length) break
      length = chunk.readUInt16BE(offset)
      offset += 2
    } else if (length === FAKE_BACKEND_WS_EIGHT_BYTE_LENGTH) {
      if (offset + 8 > chunk.length) break
      length = Number(chunk.readBigUInt64BE(offset))
      offset += 8
    }
    const mask = isMasked ? chunk.subarray(offset, offset + 4) : null
    if (mask) offset += 4
    if (offset + length > chunk.length) break
    const payload = chunk.subarray(offset, offset + length)
    const text = mask ? Buffer.from(payload.map((byte, i) => byte ^ (mask[i % 4] ?? 0))) : payload
    if (opcode === FAKE_BACKEND_WS_TEXT_OPCODE) texts.push(text.toString('utf8'))
    at = offset + length
  }
  return texts
}
